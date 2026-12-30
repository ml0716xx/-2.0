/* ==========================================================================
   电费账单电价提取 · 大模型 + skill 解析适配层（原型）
   --------------------------------------------------------------------------
   前端原型用分阶段流水线模拟「大模型 + 电费账单电价提取 skill」的调用过程；
   接入后端时，把 analyzeElectricityBill 内部替换为真实 API 调用即可，
   入参 File、出参 BillAnalysisResult 保持不变。
   支持 48 点（30 分钟粒度）与 24 点（60 分钟粒度，部分省份按小时发布）。
   CSV 账单会按时间/电价/分时类型列真实提取；PDF/图片走示例账单模板。
   ========================================================================== */

import { BillPricePeriod, TouType } from './tariffData';

export type Granularity = 24 | 48;

export interface AnalysisStage {
  key: string;
  label: string;
  detail: string;
}

export const ANALYSIS_STAGES: AnalysisStage[] = [
  {
    key: 'read',
    label: '账单文件解析',
    detail: '识别 PDF / 图片 / 表格中的计费周期、时段与电价字段',
  },
  {
    key: 'skill',
    label: 'skill：电费账单分时电价提取',
    detail: '按电价类型归并峰谷时段，定位适用月份与结算口径',
  },
  {
    key: 'llm',
    label: '大模型校验并生成分时电价点',
    detail: '按账单发布粒度对齐，校验时段边界与电价数值',
  },
];

export interface BillAnalysisResult {
  billMonth: string;
  granularity: Granularity;
  /** 24 或 48 点电价 */
  points: number[];
  /** 每点对应的分时类型（未识别出类型时为 null） */
  labels: Array<TouType | null>;
  periods: BillPricePeriod[];
  skillName: string;
  confidence: number;
  /** 是否从 CSV 文件中真实提取到电价数值 */
  fromFile: boolean;
  sourceNote: string;
}

const round4 = (n: number) => Math.round(n * 10000) / 10000;
const pad2 = (n: number) => String(n).padStart(2, '0');
const fmtHour = (m: number) => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
const TOU_SET: TouType[] = ['尖峰', '高峰', '平段', '低谷', '深谷'];

/** 示例账单分时（24 小时） */
const SAMPLE_SEGMENTS: Array<[number, number, TouType, number]> = [
  [0, 8, '平段', 0.6831],
  [8, 12, '高峰', 1.0429],
  [12, 17, '平段', 0.6831],
  [17, 21, '尖峰', 1.1969],
  [21, 24, '低谷', 0.3234],
];

const samplePoints = (g: Granularity): { points: number[]; labels: TouType[] } => {
  const stepMin = 1440 / g;
  const points: number[] = [];
  const labels: TouType[] = [];
  for (let i = 0; i < g; i += 1) {
    const hour = (i * stepMin) / 60;
    const seg = SAMPLE_SEGMENTS.find(([a, b]) => hour >= a && hour < b) ?? SAMPLE_SEGMENTS[0];
    points.push(seg[3]);
    labels.push(seg[2]);
  }
  return { points, labels };
};

/** 从 24/48 点电价反推峰谷时段：有分时类型按类型合并，否则按价格档位聚类 */
export const derivePeriods = (
  points: number[],
  labels?: Array<TouType | null>
): BillPricePeriod[] => {
  const count = points.length;
  const step = 1440 / count;
  const hasLabels = labels?.length === count && labels.some(Boolean);
  const uniq = [...new Set(points.map(round4))].sort((a, b) => a - b);
  const levels: TouType[] = uniq.length >= 5
    ? ['深谷', '低谷', '平段', '高峰', '尖峰']
    : uniq.length === 4
      ? ['低谷', '平段', '高峰', '尖峰']
      : uniq.length === 3
        ? ['低谷', '平段', '高峰']
        : ['平段'];
  const rank = new Map(uniq.map((v, idx) => [v, levels[Math.min(idx, levels.length - 1)]]));
  const effective: TouType[] = points.map((p, i) =>
    hasLabels && labels?.[i] ? labels[i] : rank.get(round4(p)) ?? '平段'
  );

  type Acc = { type: TouType; start: number; end: number; sum: number; count: number };
  const acc: Acc[] = [];
  effective.forEach((type, i) => {
    const last = acc[acc.length - 1];
    if (last && last.type === type) {
      last.end = i + 1;
      last.sum += points[i];
      last.count += 1;
    } else {
      acc.push({ type, start: i, end: i + 1, sum: points[i], count: 1 });
    }
  });
  return acc.map((s) => ({
    type: s.type,
    ranges: `${fmtHour(s.start * step)}~${fmtHour(s.end * step)}`,
    price: round4(s.sum / s.count),
  }));
};

const fillGaps = <T,>(values: Array<T | null>, fallback: T): T[] =>
  values.map((v, i) => {
    if (v !== null) return v;
    for (let d = 1; d < values.length; d += 1) {
      if (values[i - d] !== null) return values[i - d]!;
      if (values[i + d] !== null) return values[i + d]!;
    }
    return fallback;
  });

/** 从 CSV / PDF 提取的文本行中解析分时电价：支持「时刻,电价,类型」与「起止时段 类型 电价」 */
const parseBillText = (
  text: string
): { granularity: Granularity; points: number[]; labels: Array<TouType | null> } | null => {
  const byHourP: Array<number | null> = Array(24).fill(null);
  const byHourL: Array<TouType | null> = Array(24).fill(null);
  const byHalfP: Array<number | null> = Array(48).fill(null);
  const byHalfL: Array<TouType | null> = Array(48).fill(null);
  let hourRows = 0;
  let halfRows = 0;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const times = [...line.matchAll(/(\d{1,2})[:：](\d{2})/g)].map((m) => Number(m[1]) * 60 + Number(m[2]));
    if (!times.length) continue;
    const priceStr = (line.match(/\d+\.\d{1,4}/g) ?? []).find((s) => {
      const n = Number(s);
      return n > 0 && n < 20;
    });
    if (!priceStr) continue;
    const price = round4(Number(priceStr));
    const type = (line.match(/(尖峰|高峰|平段|低谷|深谷)/)?.[0] as TouType | undefined) ?? null;
    const [start, ...rest] = times;
    const end = rest.find((t) => t > start);

    if (end !== undefined) {
      // 时段区间（如 08:00-12:00 高峰 1.0429），展开到每个半小时槽位
      for (let m = start; m < Math.min(end, 1440); m += 30) {
        const slot = Math.floor(m / 30);
        byHalfP[slot] = price;
        byHalfL[slot] = type;
        halfRows += 1;
      }
      if (start % 60 === 0 && end % 60 === 0) {
        for (let m = start; m < Math.min(end, 1440); m += 60) {
          const h = m / 60;
          byHourP[h] = price;
          byHourL[h] = type;
          hourRows += 1;
        }
      }
      continue;
    }

    if (start >= 1440) continue;
    if (start % 60 === 0) {
      const h = start / 60;
      byHourP[h] = price;
      byHourL[h] = type;
      hourRows += 1;
    }
    const slot = Math.floor(start / 30);
    byHalfP[slot] = price;
    byHalfL[slot] = type;
    halfRows += 1;
  }

  // 仅整点行且达到 18 小时以上 → 按 24 点（60 分钟粒度）处理
  if (hourRows >= 18 && hourRows === halfRows) {
    return { granularity: 24, points: fillGaps(byHourP, 0.5), labels: fillGaps(byHourL, null) };
  }
  if (halfRows >= 24) {
    return { granularity: 48, points: fillGaps(byHalfP, 0.5), labels: fillGaps(byHalfL, null) };
  }
  return null;
};

/** 使用 pdfjs-dist 在浏览器内提取 PDF 文本层（按行重组） */
const extractPdfText = async (file: File): Promise<string> => {
  const [pdfjs, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const parts: string[] = [];
  for (let p = 1; p <= doc.numPages; p += 1) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const lines = new Map<number, string[]>();
    content.items.forEach((item) => {
      if (!('str' in item)) return;
      const y = Math.round(item.transform[5]);
      const arr = lines.get(y) ?? [];
      arr.push(item.str);
      lines.set(y, arr);
    });
    parts.push([...lines.entries()].sort((a, b) => b[0] - a[0]).map(([, arr]) => arr.join(' ')).join('\n'));
  }
  await doc.destroy();
  return parts.join('\n');
};

/** 从 CSV / TXT / PDF 账单中提取分时电价 */
const parseBillFile = async (
  file: File
): Promise<{ granularity: Granularity; points: number[]; labels: Array<TouType | null> } | null> => {
  try {
    const text = /\.pdf$/i.test(file.name) ? await extractPdfText(file) : await file.text();
    return parseBillText(text);
  } catch {
    return null;
  }
};

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** 分阶段执行大模型 + skill 解析流水线 */
export const analyzeElectricityBill = async (
  file: File | null,
  onStage: (index: number, status: 'running' | 'done') => void,
  granularity: Granularity = 48
): Promise<BillAnalysisResult> => {
  const parsed = file ? await parseBillFile(file) : null;
  for (let i = 0; i < ANALYSIS_STAGES.length; i += 1) {
    onStage(i, 'running');
    await wait(520);
    onStage(i, 'done');
  }
  const g = parsed?.granularity ?? granularity;
  const sample = samplePoints(g);
  const points = parsed?.points ?? sample.points;
  const labels = parsed?.labels ?? sample.labels;
  const periods = derivePeriods(points, labels);
  const now = new Date();
  const m = file?.name.match(/(20\d{2})[-_年]?(1[0-2]|0?[1-9])/);
  const billMonth = m
    ? `${m[1]}-${pad2(Number(m[2]))}`
    : `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
  const stepText = g === 24 ? '60 分钟' : '30 分钟';

  return {
    billMonth,
    granularity: g,
    points,
    labels,
    periods,
    confidence: parsed ? 98 : 96,
    skillName: '电费账单电价提取 skill',
    fromFile: !!parsed,
    sourceNote: parsed
      ? `已从${/pdf$/i.test(file?.name ?? '') ? 'PDF' : '账单文件'}提取时间—电价明细，按 ${g} 点（${stepText}粒度）对齐`
      : `未在账单中识别到可解析的分时电价文本，已按模板解析 ${g} 点（${stepText}粒度；扫描件/图片需接入后端大模型 OCR）`,
  };
};
