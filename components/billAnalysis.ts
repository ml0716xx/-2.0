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

/** 尝试从 CSV 提取分时电价：格式 时间[,电价][,分时类型]，自动识别 24 / 48 点 */
const parseCsv = async (
  file: File
): Promise<{ granularity: Granularity; points: number[]; labels: Array<TouType | null> } | null> => {
  if (!/\.(csv|txt)$/i.test(file.name)) return null;
  try {
    const text = await file.text();
    const byHourP: Array<number | null> = Array(24).fill(null);
    const byHourL: Array<TouType | null> = Array(24).fill(null);
    const byHalfP: Array<number | null> = Array(48).fill(null);
    const byHalfL: Array<TouType | null> = Array(48).fill(null);
    let hourRows = 0;
    let halfRows = 0;

    for (const raw of text.split(/\r?\n/)) {
      const cells = raw.split(/[,\t;]+/).map((s) => s.trim()).filter(Boolean);
      if (cells.length < 2) continue;
      const timeCell = cells.find((c) => /^\d{1,2}:\d{2}/.test(c));
      if (!timeCell) continue;
      const m = timeCell.match(/^(\d{1,2}):(\d{2})/);
      if (!m) continue;
      const [hh, mm] = [Number(m[1]), Number(m[2])];
      const priceCell = cells.find((c) => /^\d+(\.\d+)?$/.test(c) && c !== timeCell);
      if (!priceCell) continue;
      const price = Number(priceCell);
      if (!(price > 0 && price < 20)) continue;
      const typeCell = cells.find((c) => (TOU_SET as string[]).includes(c)) as TouType | undefined;
      const minute = hh * 60 + mm;
      if (minute >= 1440) continue;
      if (mm === 0 && hh >= 0 && hh < 24) {
        byHourP[hh] = round4(price);
        byHourL[hh] = typeCell ?? null;
        hourRows += 1;
      }
      const slot = Math.floor(minute / 30);
      byHalfP[slot] = round4(price);
      byHalfL[slot] = typeCell ?? null;
      halfRows += 1;
    }

    // 仅整点行且达到 18 小时以上 → 按 24 点（60 分钟粒度）处理
    if (hourRows >= 18 && hourRows === halfRows) {
      return {
        granularity: 24,
        points: fillGaps(byHourP, 0.5),
        labels: fillGaps(byHourL, null),
      };
    }
    if (halfRows >= 24) {
      return {
        granularity: 48,
        points: fillGaps(byHalfP, 0.5),
        labels: fillGaps(byHalfL, null),
      };
    }
    return null;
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
  const parsed = file ? await parseCsv(file) : null;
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
      ? `已从账单文件提取时间—电价明细，按 ${g} 点（${stepText}粒度）对齐`
      : `已按账单模板解析 ${g} 点电价（${stepText}粒度，原型演示：接入后端大模型后自动解析 PDF / 图片）`,
  };
};
