/* ==========================================================================
   策略运行报告 · 模拟配置所需的公共参数与首笔 SOC
   --------------------------------------------------------------------------
   原型示意数据。真实环境由「策略配置 · 公共配置」按月落库：
     · 同一个月可能有多条修改记录，策略配置默认取该月最早的一条；
     · 推送给大数据的当月初始 SOC 取当月第一笔 SOC 采样，不用上月月末值。
   数值与现有公共配置的默认值对齐：超容 1200 kW、超限 470 kW、
   SOC 上限 98% / 下限 5.1%。
   ========================================================================== */

export interface CommonParamRecord {
  /** 账期月份，格式 YYYY-MM */
  month: string;
  /** 该条公共参数的保存时间，YYYY-MM-DD HH:mm */
  at: string;
  /** 超容阈值（kW） */
  overCapacity: number;
  /** 超限阈值（kW） */
  overLimit: number;
  /** SOC 上限（%） */
  socUpper: number;
  /** SOC 下限（%） */
  socLower: number;
}

/** 示意历史：每个月保留两条，取数时按 at 取当月最早一条 */
export const COMMON_PARAM_HISTORY: CommonParamRecord[] = [
  { month: '2026-07', at: '2026-07-01 08:30', overCapacity: 1200, overLimit: 470, socUpper: 98, socLower: 5.1 },
  { month: '2026-07', at: '2026-07-16 14:20', overCapacity: 1200, overLimit: 485, socUpper: 98, socLower: 5.1 },
  { month: '2026-08', at: '2026-08-01 09:05', overCapacity: 1200, overLimit: 470, socUpper: 98, socLower: 5.1 },
  { month: '2026-08', at: '2026-08-18 10:40', overCapacity: 1250, overLimit: 480, socUpper: 96, socLower: 6 },
  { month: '2026-09', at: '2026-09-01 08:10', overCapacity: 1200, overLimit: 470, socUpper: 98, socLower: 5.1 },
];

/** 取当月最早一条公共参数；没有记录时回退到默认口径 */
export function getEarliestCommonParams(month: string): CommonParamRecord {
  const rows = COMMON_PARAM_HISTORY.filter(r => r.month === month)
    .sort((a, b) => a.at.localeCompare(b.at));
  return rows[0] ?? {
    month,
    at: '默认口径',
    overCapacity: 1200,
    overLimit: 470,
    socUpper: 98,
    socLower: 5.1,
  };
}

/** 当月第一笔 SOC 采样：推送给大数据作为当月初始 SOC */
export interface MonthFirstSoc {
  month: string;
  at: string;
  soc: number;
}

export const MONTH_FIRST_SOC: MonthFirstSoc[] = [
  { month: '2026-07', at: '2026-07-01 00:00', soc: 15.0 },
  { month: '2026-08', at: '2026-08-01 00:00', soc: 18.4 },
  { month: '2026-09', at: '2026-09-01 00:00', soc: 12.6 },
];

/** 取当月第一笔 SOC；没有记录时返回空，界面显式提示「无采样」 */
export function getMonthFirstSoc(month: string): MonthFirstSoc | null {
  return MONTH_FIRST_SOC.find(r => r.month === month) ?? null;
}
