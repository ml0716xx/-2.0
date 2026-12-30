/* ==========================================================================
   电价配置 · 数据层（对齐生产口径）
   --------------------------------------------------------------------------
   · 分时类型 5 档：尖峰 / 高峰 / 平段 / 低谷 / 深谷
   · 每个版本按「适用日期区间」管理（startDate ~ endDate），24 小时分时 + 五档电价
   · 趋势曲线为 15 分钟粒度（96 点）：实际结算电价（绿实线） / 预测结算电价（蓝虚线）
   ========================================================================== */

export type TouType = '尖峰' | '高峰' | '平段' | '低谷' | '深谷';

export const TOU_TYPES: TouType[] = ['尖峰', '高峰', '平段', '低谷', '深谷'];

/** 分时类型徽标配色（与收益报表 / 充电桩监控分时口径一致） */
export const TOU_TYPE_CLS: Record<TouType, string> = {
  尖峰: 'bg-ds-danger-soft text-ds-danger-text border-[var(--ds-danger-border)]',
  高峰: 'bg-ds-warning-soft text-ds-warning-text border-[var(--ds-warning-border)]',
  平段: 'bg-[var(--ds-primary-soft)] text-ds-primary-text border-[var(--ds-primary-border)]',
  低谷: 'bg-ds-info-soft text-ds-info-text border-[var(--ds-info-border)]',
  深谷: 'bg-ds-secondary-soft text-ds-secondary-text border-[var(--ds-secondary-border)]',
};

export interface TouVersion {
  id: string;
  /** 适用日期区间（含首尾） */
  startDate: string;
  endDate: string;
  /** 24 小时分时，下标 = 小时 */
  hours: TouType[];
  /** 五档电价 元/kWh */
  prices: Record<TouType, number>;
  updatedAt: string;
}

export interface TouRow {
  type: TouType;
  /** 如 07:00~09:00、19:00~21:00 */
  ranges: string;
  price: number;
}

/* ------------------------------ 构造工具 ------------------------------ */

/** 用「[起, 止, 类型]」段落构造 24 小时分时表，保证长度恒为 24 */
const seg = (list: Array<[number, number, TouType]>): TouType[] => {
  const out: TouType[] = Array(24).fill('平段');
  for (const [from, to, t] of list) {
    for (let h = from; h < to; h += 1) out[h] = t;
  }
  return out;
};

const fmtHour = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** 某分时类型在 24 小时里的时段文案，多段用「、」连接，如 07:00~09:00、19:00~21:00 */
export const typeRangesText = (hours: TouType[], type: TouType): string => {
  const segs: Array<[number, number]> = [];
  hours.forEach((t, h) => {
    if (t !== type) return;
    const last = segs[segs.length - 1];
    if (last && last[1] === h) last[1] = h + 1;
    else segs.push([h, h + 1]);
  });
  return segs.map(([a, b]) => `${fmtHour(a)}~${fmtHour(b)}`).join('、');
};

/** 把 24 小时拆成表格行：固定顺序 尖峰→高峰→平段→低谷→深谷，只保留出现过的类型 */
export const buildRows = (v: TouVersion): TouRow[] =>
  TOU_TYPES.filter((t) => v.hours.includes(t)).map((t) => ({
    type: t,
    ranges: typeRangesText(v.hours, t),
    price: v.prices[t],
  }));

/* ------------------------------ 种子数据 ------------------------------ */

export const INITIAL_TOU_VERSIONS: TouVersion[] = [
  {
    id: 'tou_2026_12',
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    hours: seg([
      [0, 2, '平段'],
      [2, 6, '低谷'],
      [6, 7, '平段'],
      [7, 9, '高峰'],
      [9, 10, '平段'],
      [10, 11, '低谷'],
      [11, 14, '深谷'],
      [14, 15, '低谷'],
      [15, 16, '平段'],
      [16, 19, '尖峰'],
      [19, 21, '高峰'],
      [21, 24, '平段'],
    ]),
    prices: { 尖峰: 1.1969, 高峰: 1.0429, 平段: 0.6831, 低谷: 0.3234, 深谷: 0.2207 },
    updatedAt: '2026-11-30 23:00:42',
  },
  {
    id: 'tou_2026_11',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    hours: seg([
      [0, 9, '平段'],
      [9, 11, '低谷'],
      [11, 14, '深谷'],
      [14, 15, '低谷'],
      [15, 16, '平段'],
      [16, 17, '高峰'],
      [17, 20, '尖峰'],
      [20, 22, '高峰'],
      [22, 24, '平段'],
    ]),
    prices: { 尖峰: 1.1264, 高峰: 0.984, 平段: 0.6511, 低谷: 0.3186, 深谷: 0.2235 },
    updatedAt: '2026-10-31 23:00:44',
  },
  {
    id: 'tou_2026_07',
    startDate: '2026-07-01',
    endDate: '2026-07-31',
    hours: seg([
      [0, 9, '平段'],
      [9, 11, '低谷'],
      [11, 14, '深谷'],
      [14, 15, '低谷'],
      [15, 16, '平段'],
      [16, 17, '高峰'],
      [17, 20, '尖峰'],
      [20, 22, '高峰'],
      [22, 24, '平段'],
    ]),
    prices: { 尖峰: 1.0736, 高峰: 0.942, 平段: 0.621, 低谷: 0.304, 深谷: 0.208 },
    updatedAt: '2026-06-30 23:00:00',
  },
];

/* ------------------------------ 查询 ------------------------------ */

/** 按起始日期倒序 */
export const sortVersionsDesc = (list: TouVersion[]) =>
  [...list].sort((a, b) => (a.startDate < b.startDate ? 1 : a.startDate > b.startDate ? -1 : 0));

/** 某天生效的版本：startDate <= 当天 <= endDate */
export const versionForDate = (versions: TouVersion[], date: string): TouVersion | null =>
  versions.find((v) => v.startDate <= date && date <= v.endDate) ?? null;

/* ------------------------------ 趋势曲线（15 分钟粒度） ------------------------------ */

export interface PriceCurvePoint {
  /** 0~95，15 分钟一格 */
  i: number;
  /** HH:MM */
  time: string;
  actual: number;
  forecast: number;
  /** 来自真实电费账单的分时结算电价（按 24/48 点展开），仅参考分时模式有值 */
  real?: number;
  /** false 表示该日期无参考分时版本，仅展示真实电价线 */
  hasReference?: boolean;
}

/** 从真实电费账单解析出的用户结算电价 */
export interface BillPricePeriod {
  type: TouType;
  /** 如 07:00~09:00、19:00~21:00 */
  ranges: string;
  price: number;
}

export interface SettlementBill {
  id: string;
  fileName: string;
  billMonth: string;
  analyzedAt: string;
  /** 点数：48 = 30 分钟粒度，24 = 60 分钟粒度（部分省份按小时发布） */
  granularity: 24 | 48;
  /** 电价数组，索引 i = 00:00 + i*(1440/granularity) min */
  points: number[];
  /** 识别出的峰谷时段 */
  periods: BillPricePeriod[];
  /** 解析 skill 名称 */
  skillName: string;
  confidence: number;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** 槽位 → HH:MM */
export const slotTime = (i: number) => `${pad2(Math.floor(i / 4))}:${pad2((i % 4) * 15)}`;

/** 槽位 → 15:15-15:30 这样的时段文案（结束可到 24:00） */
export const slotRangeText = (i: number) => `${slotTime(i)}-${slotTime(i + 1)}`;

/** 24 / 48 点槽位 → 00:00-00:30 或 00:00-01:00 这样的时段文案（结束可到 24:00） */
export const slotPointRangeText = (count: 24 | 48, i: number): string => {
  const step = 1440 / count;
  const from = i * step;
  const to = from + step;
  const fmt = (m: number) => (m >= 1440 ? '24:00' : `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`);
  return `${fmt(from)}-${fmt(to)}`;
};

/** 线性插值锚点表：[[小时, 价格], ...] */
const interp = (anchors: Array<[number, number]>, hour: number): number => {
  for (let k = 1; k < anchors.length; k += 1) {
    const [h0, p0] = anchors[k - 1];
    const [h1, p1] = anchors[k];
    if (hour <= h1) return p0 + ((p1 - p0) * (hour - h0)) / (h1 - h0 || 1);
  }
  return anchors[anchors.length - 1][1];
};

/** 电网购电 · 市场化电价曲线锚点（元/kWh） */
const MARKET_ANCHORS: Array<[number, number]> = [
  [0, 0.37], [2, 0.36], [4, 0.42], [6, 0.5], [7, 0.5], [8, 0.53], [9, 0.52], [10, 0.48],
  [11, 0.4], [12, 0.34], [13, 0.37], [14, 0.4], [15, 0.62], [16, 0.8], [16.5, 0.86],
  [17, 0.62], [18, 0.52], [19, 0.5], [20, 0.47], [21, 0.45], [22, 0.41], [24, 0.39],
];

/** 光伏售电 · 预测电价曲线锚点 */
const PV_ANCHORS: Array<[number, number]> = [
  [0, 0.39], [2, 0.38], [4, 0.4], [6, 0.44], [7, 0.48], [8, 0.5], [8.5, 0.5017], [9, 0.46],
  [10, 0.44], [11, 0.43], [12, 0.42], [14, 0.41], [15, 0.416], [16, 0.4], [18, 0.41],
  [20, 0.43], [22, 0.4], [23, 0.36], [24, 0.3476],
];

const round4 = (n: number) => Math.round(n * 10000) / 10000;

/** 市场化 / 光伏售电曲线：锚点插值 + 细波动，模拟 15 分钟粒度结算价与预测价 */
const buildMarketCurve = (anchors: Array<[number, number]>): PriceCurvePoint[] => {
  const out: PriceCurvePoint[] = [];
  for (let i = 0; i < 96; i += 1) {
    const min = i * 15;
    const hour = min / 60;
    const base = interp(anchors, hour);
    const actual = base + 0.008 * Math.sin(min * 0.11) + 0.004 * Math.sin(min * 0.31);
    const forecast = base + 0.03 * Math.sin(min * 0.07 + 1.3) + 0.012 * Math.cos(min * 0.19);
    out.push({
      i,
      time: slotTime(i),
      actual: round4(Math.max(0.05, actual)),
      forecast: round4(Math.max(0.05, forecast)),
    });
  }
  return out;
};

export type CurveMode = 'fixed' | 'market';

/**
 * 生成趋势曲线：
 * · fixed：参考分时电价，按版本 24 小时分时电价阶梯展开到 15 分钟；无版本返回 null
 *   若已上传并确认真实电费账单，在每条曲线点上附加 real（24/48 点按粒度展开），
 *   供「参考分时电价」视图叠加真实电价曲线
 * · market：市场化电价（电网购电）或预测电价（光伏售电），恒有数据
 */
export const buildPriceCurve = (
  versions: TouVersion[],
  date: string,
  mode: CurveMode,
  tab: 'grid' | 'pv',
  settlement?: SettlementBill | null
): PriceCurvePoint[] | null => {
  if (tab === 'pv') return buildMarketCurve(PV_ANCHORS);
  if (mode === 'market') return buildMarketCurve(MARKET_ANCHORS);
  const v = versionForDate(versions, date);
  // 该日期无参考分时版本时：若有对应月份的用户结算电价，仍输出真实电价曲线
  if (!v && !settlement) return null;
  const out: PriceCurvePoint[] = [];
  for (let i = 0; i < 96; i += 1) {
    const min = i * 15;
    const base = v ? v.prices[v.hours[Math.floor(min / 60)]] : 0;
    const real = settlement?.points?.[Math.floor(i / (96 / settlement.points.length))];
    out.push({
      i,
      time: slotTime(i),
      actual: v ? round4(base + 0.004 * Math.sin(min * 0.13)) : 0,
      forecast: v ? round4(base + 0.015 * Math.sin(min * 0.09 + 0.8)) : 0,
      ...(real !== undefined ? { real: round4(real) } : {}),
      hasReference: !!v,
    });
  }
  return out;
};

/* ------------------------------ 价格详情统计 ------------------------------ */

export interface PriceStat {
  /** 15 分钟时段，如 15:15-15:30 */
  range: string;
  price: number;
}

export interface PriceSummary {
  current: PriceStat;
  max: PriceStat;
  min: PriceStat;
}

/** 曲线主值：无参考分时版本时取真实电价 */
const curvePrimary = (p: PriceCurvePoint): number =>
  p.hasReference === false && p.real !== undefined ? p.real : p.actual;

/** 从曲线计算 当前时段 / 今日最高 / 今日最低（按实际结算电价/真实电价） */
export const summarizeCurve = (curve: PriceCurvePoint[], now: Date): PriceSummary => {
  const slot = Math.min(95, Math.floor((now.getHours() * 60 + now.getMinutes()) / 15));
  let maxI = 0;
  let minI = 0;
  curve.forEach((p, idx) => {
    if (curvePrimary(p) > curvePrimary(curve[maxI])) maxI = idx;
    if (curvePrimary(p) < curvePrimary(curve[minI])) minI = idx;
  });
  return {
    current: { range: slotRangeText(slot), price: curvePrimary(curve[slot]) },
    max: { range: slotRangeText(maxI), price: curvePrimary(curve[maxI]) },
    min: { range: slotRangeText(minI), price: curvePrimary(curve[minI]) },
  };
};

/* ------------------------------ 保存校验 ------------------------------ */

export interface TouDraft {
  id?: string;
  startDate: string;
  endDate: string;
  hours: Array<TouType | null>;
  prices: Record<TouType, number>;
}

export const validateDraft = (d: TouDraft, versions: TouVersion[]): string | null => {
  if (!d.startDate || !d.endDate) return '请选择适用日期';
  if (d.startDate > d.endDate) return '开始日期不能晚于结束日期';
  if (d.hours.some((h) => !h)) return '24 小时分时未配置完整';
  if (TOU_TYPES.some((t) => !(Number(d.prices[t]) > 0))) return '五档电价需填写大于 0 的数值';
  const overlap = versions.find(
    (v) => v.id !== d.id && v.startDate <= d.endDate && d.startDate <= v.endDate
  );
  if (overlap) return `适用日期与已有配置（${overlap.startDate}~${overlap.endDate}）重叠`;
  return null;
};
