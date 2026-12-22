/* ==========================================================================
   策略运行报告 · 异常日
   --------------------------------------------------------------------------
   异常日 = 当天站点数据不完整或运行受外部干预，仿真回测的输入不可信。
   这类日期策略配置里**照样可以勾选**，只是要让人一眼看出「这天有问题」。

   真实环境由大数据侧回传，按站点 + 账期月份落库。原型先用固定模拟数据。
   口径与其它示意数据对齐：
     · 月份 2026-07，31 天
     · 7 月 1 日为周三（4/5/11/12/18/19/25/26 为周末）
   ========================================================================== */

/** 异常类型。只用于 hover 说明文案，**不参与标识配色**（异常日全站统一一个标识） */
export type AbnormalKind = 'offline' | 'manual' | 'missing';

export interface AbnormalDay {
  /** 账期月份，格式 YYYY-MM */
  month: string;
  /** 当月第几天，1 起 */
  day: number;
  kind: AbnormalKind;
  /** 给人看的原因 */
  reason: string;
  /** 异常持续时长（小时），用于 hover 说明 */
  hours: number;
}

/**
 * 异常日统一标识。
 * 领导明确：异常日不区分类型，全站用同一个标识。配置页日期格角标、图例、报告页 X 轴刻度全部取这两个值。
 * 色值沿用现有告警红，与「已被其它策略占用」的 rose 系区分开。
 */
export const ABNORMAL_COLOR = '#C0392B';
export const ABNORMAL_LABEL = '异常';

const ABNORMAL_KIND_LABEL: Record<AbnormalKind, string> = {
  /** 通讯中断：EMS / 网关掉线，采集断档 */
  offline: '通讯中断',
  /** 人工干预：现场手动改了策略或旁路了 AI */
  manual: '人工干预',
  /** 数据缺失：负荷 / 光伏 / 电价等输入有缺口 */
  missing: '数据缺失',
};

/** 拼 hover 说明：「异常日 · 人工干预：现场手动旁路 AI（持续 9 小时）」 */
export function describeAbnormalDay(d: AbnormalDay): string {
  return `异常日 · ${ABNORMAL_KIND_LABEL[d.kind]}：${d.reason}（持续 ${d.hours} 小时）`;
}

/** 原型示意数据：全月挑 4 天，三种类型都覆盖到，方便看效果 */
export const ABNORMAL_DAYS: AbnormalDay[] = [
  { month: '2026-07', day: 6, kind: 'offline', reason: 'EMS 网关掉线，采集断档', hours: 6.5 },
  { month: '2026-07', day: 12, kind: 'manual', reason: '现场手动旁路 AI，切至本地策略', hours: 9.0 },
  { month: '2026-07', day: 19, kind: 'missing', reason: '光伏出力与负荷数据缺口', hours: 4.0 },
  { month: '2026-07', day: 27, kind: 'offline', reason: '充电桩数据缺失', hours: 2.5 },
];

/** 取某月的全部异常日，按日期升序 */
export function getAbnormalDays(month: string): AbnormalDay[] {
  return ABNORMAL_DAYS.filter(d => d.month === month).sort((a, b) => a.day - b.day);
}

/** 取某月异常日的日期集合，用于 O(1) 判定 */
export function getAbnormalDaySet(month: string): Set<number> {
  return new Set(getAbnormalDays(month).map(d => d.day));
}

/** 查某一天是否异常；正常日返回 null */
export function findAbnormalDay(month: string, day: number): AbnormalDay | null {
  return ABNORMAL_DAYS.find(d => d.month === month && d.day === day) ?? null;
}
