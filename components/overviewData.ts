/* ==========================================================================
   微网总览 · 三页共用数据源（单站总览 / 站点概览 / 监控大屏）
   --------------------------------------------------------------------------
   目的：三个页面展示的是同一个站点，充电量 / 放电量 / 收益必须互相对得上，
   所以数字只在这里定义一次，页面只读。

   基线取自线上截图（孚瑞克森 1# 站，光伏 + 储能，无充电桩）：
     今日  总收益 314.11 元 · 光伏发电 1,623.7 kWh · 储能放电 305 kWh · 储能充电 1,033 kWh
     累计  总收益 79.06 万元 · 光伏发电 157.29 万 kWh · 储能放电 33.93 万 kWh · 储能充电 36.9 万 kWh
   充电站按《收益报表》口径补入（线上为 0）：
     日均充电 2,251.5 kWh · 放电 694.3 kWh · 充电收益 769.12 元 · 放电收益 700.99 元
   总收益 = 光伏 + 储能 + 充电收益 + 放电收益，充电站并入后今日 / 累计都相应抬高。
   ========================================================================== */

export type Period = 'today' | 'total';

/* ---------- 顶栏指标 ---------- */

export interface Metric {
  label: string;
  /** 今日值 */
  today: number;
  /** 累计值（单位可能和今日不同，见 unitToday / unitTotal） */
  total: number;
  unitToday: string;
  unitTotal: string;
  /** 两位小数，千分位；累计用万做单位时先除 */
  fmt: (v: number) => string;
}

/** 千分位 + 固定两位小数，和线上 1,623.7 / 79.06 的风格一致 */
export const thousands = (v: number, digits = 2): string =>
  v.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const METRICS: Record<'revenue' | 'pv' | 'essDis' | 'essChg' | 'evChg' | 'evDis', Metric> = {
  revenue: { label: '总收益', today: 1784.22, total: 95.08, unitToday: '元', unitTotal: '万元', fmt: (v) => thousands(v, 2) },
  pv: { label: '光伏发电量', today: 1623.7, total: 157.29, unitToday: 'kWh', unitTotal: '万kWh', fmt: (v) => thousands(v, 2) },
  essDis: { label: '储能放电量', today: 305.0, total: 33.93, unitToday: 'kWh', unitTotal: '万kWh', fmt: (v) => thousands(v, 2) },
  essChg: { label: '储能充电量', today: 1033.0, total: 36.9, unitToday: 'kWh', unitTotal: '万kWh', fmt: (v) => thousands(v, 2) },
  evChg: { label: '充电站充电量', today: 2251.5, total: 24.53, unitToday: 'kWh', unitTotal: '万kWh', fmt: (v) => thousands(v, 2) },
  evDis: { label: '充电站放电量', today: 694.3, total: 7.57, unitToday: 'kWh', unitTotal: '万kWh', fmt: (v) => thousands(v, 2) },
};

/* ---------- 收益构成 ---------- */

export interface RevenueParts {
  /** 光伏收益 = 上网 + 自用 */
  pv: number;
  /** 储能收益（峰谷价差，可能为负） */
  ess: number;
  /** 充电收益 = 售电收入 − 购电成本 */
  evCharge: number;
  /** 放电收益 = 放电量 × 反送电结算价 */
  evDischarge: number;
}

export const REVENUE: Record<Period, RevenueParts> = {
  // 今日：光伏 381.91 + 2600.24 为 8/1 口径，这里按线上 314.11 元的量级压缩到日内真实水平
  today: { pv: 154.12, ess: 159.99, evCharge: 769.12, evDischarge: 700.99 },
  // 累计：万元。光伏 52.31 + 储能 26.75 = 79.06（与线上一致），充电站并入后 95.08
  total: { pv: 52.31, ess: 26.75, evCharge: 8.38, evDischarge: 7.64 },
};

export const revenueSum = (p: Period): number => {
  const r = REVENUE[p];
  return r.pv + r.ess + r.evCharge + r.evDischarge;
};

/* ---------- 设备信息 ---------- */

export const DEVICE_INFO: { label: string; value: string; unit: string }[] = [
  { label: '光伏装机容量', value: '1.6', unit: 'MWp' },
  { label: '储能装机容量', value: '1.04', unit: 'MWh' },
  { label: '直流充电桩数量', value: '2', unit: '台' },
  { label: '交流充电桩数量', value: '0', unit: '台' },
  { label: '逆变器数量', value: '1', unit: '台' },
  { label: '储能数量', value: '4', unit: '台' },
];

/* ---------- 社会贡献 ---------- */

export const SOCIAL: { label: string; value: string; unit: string; icon: 'co2' | 'tree' | 'coal'; from: string }[] = [
  { label: '等效减排', value: '1101.04', unit: '吨', icon: 'co2', from: '光伏发电 + 储能 + V2G 反送' },
  { label: '等效植树', value: '1484', unit: '棵', icon: 'tree', from: '按 0.74 吨 CO₂ / 棵 · 年折算' },
  { label: '等效节煤', value: '566.25', unit: '吨', icon: 'coal', from: '按 0.305 kg 标煤 / kWh 折算' },
];

/* ---------- 实时功率（大屏 / 概览用） ---------- */

export const LIVE = {
  pv: { power: 195.31, todayKwh: 1623.7, totalKwhWan: 157.29 },
  grid: { upstream: 0, downstream: 1.07, todayUp: 17.22, todayDown: 156.21 },
  ess: { power: 78.2, soc: 93, charging: 0, todayChg: 305, todayDis: 1033, totalChgWan: 33.93, totalDisWan: 36.9 },
  // 充电站：4 枪 60kW 双向。此刻 2 枪充电 2 枪放电
  ev: { charging: 96.4, discharging: 58.7, todayChg: 2251.5, todayDis: 694.3, totalChgWan: 24.53, totalDisWan: 7.57, guns: 4 },
  load: { power: 119.69, todayKwh: 2343.6 },
};

/* ---------- 曲线（30 天，确定性生成，刷新不变） ---------- */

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

export interface DayPoint {
  /** MM-DD */
  d: string;
  pvRev: number;
  essRev: number;
  evChargeRev: number;
  evDisRev: number;
  /** 电量 kWh */
  gridDown: number;
  pvGen: number;
  essDis: number;
  essChg: number;
  evChg: number;
  evDis: number;
}

/** 截止昨日往前的 30 天 */
export const DAYS_30: DayPoint[] = Array.from({ length: 30 }, (_, i) => {
  const date = new Date(Date.now() - (30 - i) * 86400000);
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  const r = (n: number) => noise(hash(key) + n * 7);
  const d = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return {
    d,
    pvRev: 150 + r(1) * 40,
    essRev: 120 + r(2) * 80,
    evChargeRev: 700 + r(3) * 140,
    evDisRev: 620 + r(4) * 160,
    gridDown: 3500 + r(5) * 1800,
    pvGen: 1400 + r(6) * 400,
    essDis: 260 + r(7) * 90,
    essChg: 900 + r(8) * 260,
    evChg: 2000 + r(9) * 500,
    evDis: 580 + r(10) * 220,
  };
});

/** 今日 1h 粒度 24 点，用于大屏「今日曲线」「今日储能」 */
export const HOURS_24: { h: string; pv: number; ess: number; grid: number; load: number; evChg: number; evDis: number; soc: number }[] =
  Array.from({ length: 24 }, (_, h) => {
    const r = (n: number) => noise(hash(`h${h}`) + n * 7);
    // 光伏：6~18 点有出力，正午最高
    const pv = h >= 6 && h <= 18 ? Math.max(0, Math.sin(((h - 6) / 12) * Math.PI) * 1400) * (0.85 + r(1) * 0.3) : 0;
    // 储能：谷段 0-7 充、峰段 8-11 / 19-21 放
    const charging = h < 7 || h === 23;
    const ess = charging ? 180 + r(2) * 120 : h >= 8 && h <= 10 ? -(120 + r(3) * 100) : h >= 19 && h <= 21 ? -(150 + r(4) * 120) : 0;
    const load = 900 + r(5) * 400 + (h >= 9 && h <= 18 ? 500 : 0);
    const grid = load - pv + Math.max(0, ess);
    // 充电站：全天有充，V2G 在 10 点 / 20 点前后放
    const evChg = 80 + r(6) * 120 + (h >= 8 && h <= 20 ? 100 : 0);
    const evDis = h === 10 || h === 20 || h === 21 ? 150 + r(7) * 100 : 0;
    const soc = charging ? Math.min(100, 40 + h * 8) : h >= 19 ? 95 - (h - 19) * 15 : 85 + r(8) * 8;
    return { h: `${String(h).padStart(2, '0')}:00`, pv, ess, grid, load, evChg, evDis, soc };
  });
