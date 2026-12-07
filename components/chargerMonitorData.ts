/* ==========================================================================
   系统监控 · 充电桩监控 —— 拓扑、枪状态与统计数据
   --------------------------------------------------------------------------
   页面两块：
     实时监控 —— 一张三层拓扑：充电桩群 → 各充电桩 → 各充电枪。每层一张卡片，
                 指标取「上一个整 1min 刻度内最新一笔遥测」。
     数据分析 —— 分时启动次数饼图、功率趋势双轴图、按时段颗粒度的统计表。

   口径依据《【监控中心】【系统监控】【充电桩监控】充电站设备运行数据监控》：
     · 实时功率 / 需求功率只统计 GunSta = 3（充电中）的枪，非充电状态记 NULL
     · 功率达成率 = 实时功率 / 需求功率，算不出来展示 --
     · 今日充电量 / 今日放电量按设备层级各自统计
     · 数值四舍五入保留两位小数，不足两位不补 0

   曲线用确定性种子生成：同一天刷新多次结果一致，方便截图和演示。
   ========================================================================== */

export type GunState = 0 | 1 | 2 | 3 | 10;

/** 枪状态文案。3 = 充电中，10 = 放电中，其余为空闲 / 故障 / 离线 */
export const GUN_STATE_TEXT: Record<GunState, string> = {
  0: '离线',
  1: '空闲',
  2: '故障',
  3: '充电中',
  10: '放电中',
};

export const GUN_STATE_TONE: Record<GunState, { text: string; bg: string; border: string }> = {
  0: { text: '#94A3B8', bg: '#F1F5F9', border: '#E2E8F0' },
  1: { text: '#16A34A', bg: '#F0FDF4', border: '#BBF7D0' },
  2: { text: '#DC2626', bg: '#FEF2F2', border: '#FECACA' },
  3: { text: '#16A34A', bg: '#F0FDF4', border: '#BBF7D0' },
  10: { text: '#2563EB', bg: '#EFF6FF', border: '#BFDBFE' },
};

/** 运行状态图例，和光伏监控的提示条保持一套 */
export const STATE_LEGEND: { key: GunState; label: string; color: string }[] = [
  { key: 1, label: '空闲', color: '#22C55E' },
  { key: 3, label: '充电中', color: '#16A34A' },
  { key: 10, label: '放电中', color: '#3B82F6' },
  { key: 2, label: '故障', color: '#EF4444' },
  { key: 0, label: '离线', color: '#94A3B8' },
];

export interface Gun {
  id: string;
  name: string;
  state: GunState;
  /** 以下实时值：充电中 / 放电中才有数，否则为 null（页面展示 --） */
  soc: number | null;
  outP: number | null;
  needP: number | null;
  needV: number | null;
  needA: number | null;
  outV: number | null;
  outA: number | null;
  chgE: number | null;
}

export interface Pile {
  id: string;
  name: string;
  guns: Gun[];
  todayChargeE: number | null;
  todayDischargeE: number | null;
}

export interface PileGroup {
  todayChargeE: number | null;
  todayDischargeE: number | null;
}

export const SITE = { name: '示范场站', ratedKw: 480 };

const gun = (id: string, name: string, state: GunState, v: Partial<Gun> = {}): Gun => ({
  id,
  name,
  state,
  soc: null,
  outP: null,
  needP: null,
  needV: null,
  needA: null,
  outV: null,
  outA: null,
  chgE: null,
  ...v,
});

/** 实时快照。两层设备各自的今日电量由后端按层级统计，这里给演示值 */
export const PILES: Pile[] = [
  {
    id: 'p1',
    name: 'V2G充电桩1#',
    todayChargeE: 186.42,
    todayDischargeE: 32.15,
    guns: [
      gun('g11', 'V2G充电枪1#', 3, {
        soc: 62,
        outP: 45.2,
        needP: 48,
        needV: 402.5,
        needA: 119.5,
        outV: 401.8,
        outA: 112.5,
        chgE: 18.6,
      }),
      gun('g12', 'V2G充电枪2#', 10, {
        soc: 78,
        outP: -30,
        needP: null,
        needV: null,
        needA: null,
        outV: 398.2,
        outA: -75.3,
        chgE: null,
      }),
    ],
  },
  {
    id: 'p2',
    name: 'V2G充电桩2#',
    todayChargeE: 96.3,
    todayDischargeE: null,
    guns: [
      gun('g21', 'V2G充电枪3#', 1),
      gun('g22', 'V2G充电枪4#', 1),
    ],
  },
  {
    id: 'p3',
    name: 'V2G充电桩3#',
    todayChargeE: 14.08,
    todayDischargeE: null,
    guns: [
      gun('g31', 'V2G充电枪5#', 2),
      gun('g32', 'V2G充电枪6#', 0),
    ],
  },
];

export const PILE_GROUP: PileGroup = {
  todayChargeE: 296.8,
  todayDischargeE: 32.15,
};

/** 求和：参与计算的值全为 null 时结果为 null（页面展示 --） */
const sumOr = (vals: (number | null)[]): number | null => {
  const hits = vals.filter((v): v is number => v !== null);
  return hits.length ? hits.reduce((a, b) => a + b, 0) : null;
};

/** 充电中的枪才计入实时功率与需求功率 */
export function pilePower(p: Pile): { outP: number | null; needP: number | null } {
  const on = p.guns.filter((g) => g.state === 3);
  return { outP: sumOr(on.map((g) => g.outP)), needP: sumOr(on.map((g) => g.needP)) };
}

export function groupPower(piles: Pile[] = PILES): { outP: number | null; needP: number | null } {
  const all = piles.flatMap((p) => p.guns.filter((g) => g.state === 3));
  return { outP: sumOr(all.map((g) => g.outP)), needP: sumOr(all.map((g) => g.needP)) };
}

/** 功率达成率 = 实时功率 / 需求功率。除数为 0 或缺数时为 null */
export function achieveRate(outP: number | null, needP: number | null): number | null {
  if (outP === null || needP === null || needP === 0) return null;
  return (outP / needP) * 100;
}

/** 两位小数，不足不补 0；null / undefined 展示 -- */
export const fmt2 = (v: number | null | undefined): string =>
  v === null || v === undefined || Number.isNaN(v) ? '--' : String(Number(v.toFixed(2)));

/* ---------- 历史曲线 ---------- */

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const noise = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

/** 一天的分钟数：24h × 60 */
export const DAY_MINUTES = 1440;

const pad = (n: number) => String(n).padStart(2, '0');

export const minuteLabel = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

export interface HistoryRow {
  /** 分钟序号 0 ~ 1439 */
  m: number;
  t: string;
  outP: number | null;
  needP: number | null;
  rate: number | null;
  /** 1min 区间内由非 3 切到 3 的次数，用来在缩略轴上标出启动点 */
  starts: number;
}

interface Session {
  from: number;
  to: number;
  outP: number;
  needP: number;
  /** 稳定的种子，让同一时段内的功率抖动可复现 */
  seed: string;
}

/**
 * 各枪一天的充电时段（分钟）。种子不同形状略有差异，但都有谷 / 峰 / 平 / 尖四波，
 * 起点落在 TOU_PERIODS 对应时段内，这样分时饼图四段都有量
 */
const sessionsFor = (key: string): Session[] => {
  const r = (i: number) => noise(hash(key) + i * 7);
  const base: [number, number][] = [
    [0 * 60 + 30, 2 * 60 + 30], // 谷段
    [8 * 60 + 10, 9 * 60 + 40], // 峰段
    [13 * 60 + 10, 14 * 60 + 40], // 平段
    [19 * 60 + 20, 20 * 60 + 30], // 尖峰
  ];
  return base.map(([a, b], i) => {
    const from = a + Math.round(r(i) * 40);
    const to = from + Math.round((b - a) * (0.6 + r(i + 3) * 0.5));
    return { from, to, outP: 30 + r(i + 6) * 30, needP: 36 + r(i + 9) * 30, seed: `${key}-${i}` };
  });
};

/** 按 1min 粒度生成某一天的曲线。trend > 0 时整体功率略高，用来区分不同日期 */
export function buildDayHistory(date: string): HistoryRow[] {
  const key = `${date}`;
  const trend = (hash(key) % 100) / 100;
  // 每把枪有多个时段，flatMap 把所有枪的时段摊平成一维
  const sessions: Session[] = PILES.flatMap((p) =>
    p.guns.flatMap((g) => sessionsFor(`${key}-${g.id}`)),
  );
  const out: HistoryRow[] = [];
  for (let m = 0; m < DAY_MINUTES; m += 1) {
    let outP = 0;
    let needP = 0;
    let active = 0;
    let starts = 0;
    sessions.forEach((s) => {
      if (m >= s.from && m <= s.to) {
        const ramp = Math.min(1, (m - s.from + 1) / 3);
        const wob = 1 + (noise(hash(s.seed) + m) - 0.5) * 0.08;
        outP += s.outP * ramp * wob * (0.85 + trend * 0.3);
        needP += s.needP * (0.85 + trend * 0.3);
        active += 1;
      }
      if (m === s.from) starts += 1;
    });
    out.push({
      m,
      t: minuteLabel(m),
      outP: active ? outP : null,
      needP: active ? needP : null,
      rate: active && needP ? (outP / needP) * 100 : null,
      starts,
    });
  }
  return out;
}

/* ---------- 数据分析 ---------- */

export type Granularity = 15 | 30 | 60;

/** 分时时段：跟电价配置一致。尖 / 峰 / 平 / 谷 */
export const TOU_PERIODS: { key: string; label: string; color: string; from: number; to: number }[] = [
  { key: 'sharp', label: '尖峰', color: '#F97316', from: 19 * 60, to: 21 * 60 },
  { key: 'peak', label: '峰段', color: '#22C55E', from: 8 * 60, to: 11 * 60 },
  { key: 'flat', label: '平段', color: '#3B82F6', from: 13 * 60, to: 17 * 60 },
  { key: 'valley', label: '谷段', color: '#06B6D4', from: 23 * 60, to: 7 * 60 },
];

/** 落在哪个分时时段，用于统计启动次数。尖峰平谷之间没被电价配置覆盖的空隙归平段 */
export const touOf = (m: number): string => {
  const hit = TOU_PERIODS.find((p) => {
    if (p.from < p.to) return m >= p.from && m < p.to;
    return m >= p.from || m < p.to;
  });
  return hit ? hit.key : 'flat';
};

export interface StartStat {
  key: string;
  label: string;
  color: string;
  value: number;
}

/** 启动充电次数分时统计：统计周期内每天、每把枪「由非 3 切到 3」的次数按分时归类 */
export function buildStartStats(range: string[]): { total: number; list: StartStat[] } {
  const acc: Record<string, number> = { sharp: 0, peak: 0, flat: 0, valley: 0 };
  range.forEach((d) => {
    buildDayHistory(d).forEach((row) => {
      acc[touOf(row.m)] += row.starts;
    });
  });
  const list = TOU_PERIODS.map((p) => ({ key: p.key, label: p.label, color: p.color, value: acc[p.key] }));
  return { total: list.reduce((a, b) => a + b.value, 0), list };
}

export interface TrendRow {
  t: string;
  label: string;
  outP: number | null;
  needP: number | null;
  rate: number | null;
  /** 峰额比 = 输出功率 / 站点额定功率 */
  peakRatio: number | null;
}

/** 统计周期的功率趋势。多天时按 15min 抽稀，单日保持 1min */
export function buildTrend(range: string[]): TrendRow[] {
  const step = range.length > 1 ? 15 : 1;
  const rows: TrendRow[] = [];
  range.forEach((d) => {
    buildDayHistory(d).forEach((r) => {
      if (r.m % step !== 0) return;
      rows.push({
        t: `${d.slice(5)} ${r.t}`,
        label: `${d} ${r.t}`,
        outP: r.outP,
        needP: r.needP,
        rate: r.rate,
        peakRatio: r.outP === null ? null : (r.outP / SITE.ratedKw) * 100,
      });
    });
  });
  return rows;
}

export interface StatRow {
  label: string;
  from: number;
  to: number;
  starts: number;
  stops: number;
  maxPeakRatio: number | null;
  maxNeedP: number | null;
  minNeedP: number | null;
  maxOutP: number | null;
  minOutP: number | null;
}

/**
 * 充电数据统计：按时段颗粒度切一天，统计每格的启动 / 停止次数与功率极值。
 * NULL 不参与极值统计，整格都没数则展示 --。
 */
export function buildStats(range: string[], gran: Granularity): StatRow[] {
  const days = range.map((d) => buildDayHistory(d));
  const rows: StatRow[] = [];
  for (let from = 0; from < DAY_MINUTES; from += gran) {
    const to = from + gran;
    let starts = 0;
    let stops = 0;
    const ratios: number[] = [];
    const needPs: number[] = [];
    const outPs: number[] = [];
    days.forEach((day) => {
      for (let m = from; m < to; m += 1) {
        const cur = day[m];
        const prev = m > 0 ? day[m - 1] : cur;
        if (prev.outP === null && cur.outP !== null) starts += 1;
        if (prev.outP !== null && cur.outP === null) stops += 1;
        if (cur.rate !== null) ratios.push(cur.rate);
        if (cur.needP !== null) needPs.push(cur.needP);
        if (cur.outP !== null) outPs.push(cur.outP);
      }
    });
    const max = (a: number[]) => (a.length ? Math.max(...a) : null);
    const min = (a: number[]) => (a.length ? Math.min(...a) : null);
    rows.push({
      label: `${minuteLabel(from)}~${minuteLabel(to)}`,
      from,
      to,
      starts,
      stops,
      maxPeakRatio: max(ratios),
      maxNeedP: max(needPs),
      minNeedP: min(needPs),
      maxOutP: max(outPs),
      minOutP: min(outPs),
    });
  }
  return rows;
}

/* ---------- 时间工具 ---------- */

export const ymd = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 统计周期最长 31 天，且不能选当日及以后 */
export const MAX_RANGE_DAYS = 31;

export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86400000) + 1;

/** 把起止日期展开成逐日的数组 */
export function eachDay(from: string, to: string): string[] {
  const n = daysBetween(from, to);
  const base = new Date(`${from}T00:00:00`);
  return Array.from({ length: Math.max(0, n) }, (_, i) => ymd(new Date(base.getTime() + i * 86400000)));
}
