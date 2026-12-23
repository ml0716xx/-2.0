/* ==========================================================================
   电价配置 · 数据层
   --------------------------------------------------------------------------
   对齐生产口径：
     · 分时类型固定 5 档：尖峰 / 高峰 / 平段 / 低谷 / 深谷
     · 每套电价按「生效日期」存一版 24 小时逐小时配置（0 点 ~ 23 点，共 24 格）
     · 图表与右侧「当前电价详情」均按所选日期取对应版本，逐小时阶梯展示
   ========================================================================== */

export type TouType = '尖峰' | '高峰' | '平段' | '低谷' | '深谷';

export const TOU_TYPES: TouType[] = ['尖峰', '高峰', '平段', '低谷', '深谷'];

/** 分时类型配色：与收益报表 / 充电桩监控的分时口径保持一致 */
export const TOU_TYPE_CLS: Record<TouType, string> = {
  尖峰: 'bg-ds-danger-soft text-ds-danger-text border-[var(--ds-danger-border)]',
  高峰: 'bg-ds-warning-soft text-ds-warning-text border-[var(--ds-warning-border)]',
  平段: 'bg-ds-info-soft text-ds-info-text border-[var(--ds-info-border)]',
  低谷: 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)] border-[var(--ds-primary-border)]',
  深谷: 'bg-ds-secondary-soft text-ds-secondary-text border-[var(--ds-secondary-border)]',
};

/** 分时类型在 24 小时网格里的底色（用于选区可视化，比 Tag 更浅） */
export const TOU_CELL_CLS: Record<TouType, string> = {
  尖峰: 'bg-ds-danger-soft',
  高峰: 'bg-ds-warning-soft',
  平段: 'bg-ds-info-soft',
  低谷: 'bg-[var(--ds-primary-soft)]',
  深谷: 'bg-ds-secondary-soft',
};

export interface TouVersion {
  /** 生效日期 YYYY-MM-DD */
  effectDate: string;
  /** 24 格，下标 = 小时，值为该小时的分时类型 */
  hours: TouType[];
  /** 各档电价 元/kWh */
  prices: Record<TouType, number>;
  /** 最后修改时间 */
  updatedAt: string;
}

export interface TouStat {
  label: string;
  timeRange: string;
  price: number;
}

/** 合并后的连续时段 */
export interface TouSegment {
  type: TouType;
  from: number;
  to: number;
}

/* ---------------------------- 种子数据 ---------------------------- */

/** 生产示例：2026-12-01 ~ 12-31 生效版本 */
export const SEED_HOURS_1201: TouType[] = [
  // 0-7 低谷
  '低谷', '低谷', '低谷', '低谷', '低谷', '低谷', '低谷', '低谷',
  // 8-9 平段，10-11 高峰
  '平段', '平段', '高峰', '高峰',
  // 12-18 尖峰
  '尖峰', '尖峰', '尖峰', '尖峰', '尖峰', '尖峰', '尖峰',
  // 19-22 高峰，23 低谷
  '高峰', '高峰', '高峰', '高峰', '低谷',
];

/** 生产示例：2026-11-01 ~ 11-30 生效版本 */
export const SEED_HOURS_1101: TouType[] = [
  '低谷', '低谷', '低谷', '低谷', '低谷', '低谷', '低谷', '低谷',
  '平段', '平段', '平段', '平段',
  '高峰', '高峰', '高峰', '高峰', '高峰', '高峰', '高峰',
  '尖峰', '尖峰', '尖峰', '尖峰',
  '低谷',
];

/** 生产示例：2026-07-01 ~ 07-31 生效版本（含深谷） */
export const SEED_HOURS_0701: TouType[] = [
  '低谷', '低谷', '低谷', '低谷', '低谷', '低谷',
  '深谷', '深谷',
  '平段', '平段', '平段', '平段',
  '尖峰', '尖峰', '尖峰', '尖峰',
  '平段', '平段',
  '高峰', '高峰', '高峰', '高峰', '高峰',
  '低谷',
];

export const INITIAL_TOU_VERSIONS: TouVersion[] = [
  {
    effectDate: '2026-12-01',
    hours: SEED_HOURS_1201,
    prices: { 尖峰: 1.1868, 高峰: 1.0423, 平段: 0.6661, 低谷: 0.3234, 深谷: 0.2207 },
    updatedAt: '2026-11-30 23:00:42',
  },
  {
    effectDate: '2026-11-01',
    hours: SEED_HOURS_1101,
    prices: { 尖峰: 1.1964, 高峰: 1.0511, 平段: 0.6711, 低谷: 0.3255, 深谷: 0.2235 },
    updatedAt: '2026-10-31 23:00:04',
  },
  {
    effectDate: '2026-07-01',
    hours: SEED_HOURS_0701,
    prices: { 尖峰: 1.2126, 高峰: 1.0584, 平段: 0.6801, 低谷: 0.3298, 深谷: 0.2296 },
    updatedAt: '2026-06-30 22:00:00',
  },
];

/* ---------------------------- 工具函数 ---------------------------- */

const pad2 = (n: number) => String(n).padStart(2, '0');

const fmtHour = (h: number) => `${pad2(h)}:00`;

/** 按生效日期倒序：最新版本在最前 */
export const sortVersionsDesc = (list: TouVersion[]) =>
  [...list].sort((a, b) => (a.effectDate < b.effectDate ? 1 : a.effectDate > b.effectDate ? -1 : 0));

/**
 * 取某天生效的电价版本：生效日期 <= 当天，且取其中最近的一版。
 * 早于最早一版生效日期时返回 null（当天没有电价数据）。
 */
export const versionForDate = (versions: TouVersion[], date: string): TouVersion | null => {
  if (!date) return null;
  const hit = sortVersionsDesc(versions).find((v) => v.effectDate <= date);
  return hit ?? null;
};

/** 把 24 格连续同类型的小时合并成时段段 */
export const mergeHours = (hours: TouType[]): TouSegment[] => {
  const out: TouSegment[] = [];
  hours.forEach((t, h) => {
    const last = out[out.length - 1];
    if (last && last.type === t) last.to = h + 1;
    else out.push({ type: t, from: h, to: h + 1 });
  });
  return out;
};

/** 时段范围文案，如 08:00-10:00 */
export const rangeText = (from: number, to: number) => `${fmtHour(from)}-${fmtHour(to)}`;

/** 某分时类型在当天出现的时段范围（多段用「、」拼接），未出现返回 -- */
export const typeRanges = (hours: TouType[], type: TouType) => {
  const mine = mergeHours(hours).filter((s) => s.type === type);
  return mine.length ? mine.map((s) => rangeText(s.from, s.to)).join('、') : '--';
};

/** 图表点：每小时两个点（起/止），形成标准阶梯 */
export interface PricePoint {
  /** 0~24，直接当数值型 X 轴 */
  hour: number;
  price: number;
  touType: TouType;
}

/** 生成 24 小时电价阶梯曲线 */
export const buildPriceStep = (version: TouVersion | null): PricePoint[] => {
  const pts: PricePoint[] = [];
  if (!version) return pts;
  for (let h = 0; h < 24; h += 1) {
    const t = version.hours[h];
    pts.push({ hour: h, price: version.prices[t], touType: t });
    pts.push({ hour: h + 1, price: version.prices[t], touType: t });
  }
  return pts;
};

/** 取某小时的分时类型 */
export const touAt = (version: TouVersion, hour: number): TouType => version.hours[hour] ?? '平段';

/* ---------------------------- 校验 ---------------------------- */

/** 保存前校验：24 格必填、电价需为数值 */
export const validateVersion = (v: TouVersion): string | null => {
  if (v.hours.length !== 24 || v.hours.some((h) => !h)) return '24 小时分时配置不完整';
  if (TOU_TYPES.some((t) => Number.isNaN(Number(v.prices[t])))) return '电价需为有效数值';
  return null;
};
