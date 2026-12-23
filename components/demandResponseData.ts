/* ==========================================================================
   需求响应 · 类型与示意数据
   --------------------------------------------------------------------------
   迁自 ml0716xx/xunidianchang 的 types.ts + data.ts，合并为单文件。
   口径：约定式削峰需求响应 = 手动计划 + VPP 调度邀约 两条线。

   改动说明（相对源项目）：
     · 去掉 SystemNotification（当前原型通知走 Header 自己的体系，不在这里落库）
     · 站点直接用本文件内的 DrSite，不耦合 App 级 sites state
     · 时间线整体前移到 2026-07，与策略运行报告（2026-07 账期）对齐
   ========================================================================== */

export enum VppStatus {
  PENDING_CONFIRM = '待确认',
  CONFIRMING = '确认中',
  AGREED = '已同意',
  REJECTED = '已拒绝',
  EXPIRED = '已过期',
  EXECUTING = '执行中',
  COMPLETED = '已完成',
}

export enum DrPlanType {
  MANUAL = '手动创建',
  VPP = 'VPP自动创建',
}

export type DrPlanStatus = '待执行' | '执行中' | '已完成';

/** 参与需求响应的站点。电表户号是 VPP 调度的硬前置，缺失时不能同意邀约 */
export interface DrSite {
  id: string;
  name: string;
  /** 电表户号。空串 = 未维护 */
  meterNo: string;
  /** 站点规模 kW */
  capacity: number;
  /** 当前负荷 kW */
  currentLoad: number;
  /** 储能 SOC % */
  storageSoc: number;
  address: string;
  currentActiveStrategy: string;
}

export interface IntervalDeclaration {
  /** 15 分钟粒度时段，如 14:00-14:15 */
  timeslot: string;
  capacity: number;
  price: number;
}

export interface VppInvitation {
  id: string;
  /** 虚拟电厂来源 */
  source: string;
  planName: string;
  /** YYYY-MM-DD */
  responseDate: string;
  /** HH:mm-HH:mm，多段用逗号分隔 */
  responsePeriod: string;
  /** 目标响应容量 kW */
  targetCapacity: number;
  /** 补贴单价 元/kWh，同时是报价上限 */
  subsidyPrice: number;
  /** 预估 / 参考收益 元 */
  refRevenue: number;
  /** 截止确认时间 */
  expiryTime: string;
  status: VppStatus;
  actualCapacity?: number;
  efficiency?: number;
  settlementRevenue?: number;
  remark?: string;
  createTime: string;
  /** 同意后填的平均申报容量 kW */
  declaredCapacity?: number;
  /** 同意后填的平均申报报价 元/kWh */
  declaredPrice?: number;
  /** 分段报价报量明细 */
  intervalDeclarations?: IntervalDeclaration[];
}

export interface DrPlan {
  id: string;
  name: string;
  type: DrPlanType;
  responseDate: string;
  responsePeriod: string;
  targetCapacity: number;
  baselineAvgLoad: number;
  baselineMaxLoad: number;
  status: DrPlanStatus;
  actualCapacity?: number;
  avgLoad?: number;
  maxLoad?: number;
  efficiency?: number;
  /** 参考收益（元），创建/邀约时按目标容量估算 */
  profit?: number;
  /** 实际收益（元），完成后按实际响应效果结算；未出结果时为 undefined */
  actualProfit?: number;
  vppInvitationId?: string;
  meterNo?: string;
}

/* ------------------------------- 站点 ------------------------------- */

/**
 * 与全局 Header 的站点下拉保持同一套（站点 #0241 / #0242 / #0243）。
 * 页内不再单独放站点选择，站点跟随 Header。
 */
export const DR_SITES: DrSite[] = [
  {
    id: 'site_0241',
    name: '站点 #0241 (上海总部)',
    meterNo: '9510048231',
    capacity: 500,
    currentLoad: 215.4,
    storageSoc: 45,
    address: '上海市奉贤区',
    currentActiveStrategy: '天盈AI智控版 1',
  },
  {
    id: 'site_0242',
    name: '站点 #0242 (杭州分部)',
    meterNo: '9510048232',
    capacity: 800,
    currentLoad: 412.8,
    storageSoc: 62,
    address: '浙江省杭州市滨江区',
    currentActiveStrategy: '天盈AI智控版 1',
  },
  {
    // 故意留空户号，用来演示「未维护电表户号时无法同意邀约」
    id: 'site_0243',
    name: '站点 #0243 (苏州工厂)',
    meterNo: '',
    capacity: 1200,
    currentLoad: 780.2,
    storageSoc: 82,
    address: '江苏省苏州市吴中区',
    currentActiveStrategy: '未应用策略',
  },
];

/** 项目默认站点：与全局 Header 的默认站点一致 */
export const DEFAULT_DR_SITE = DR_SITES[0];

/* ---------------------------- VPP 邀约 ---------------------------- */

export const INITIAL_VPP_INVITATIONS: VppInvitation[] = [
  {
    id: 'VPP-2026-003',
    source: '南方电网 VPP',
    planName: '南方电网 VPP_2026-07-09_14:00-16:00',
    responseDate: '2026-07-09',
    responsePeriod: '14:00-16:00',
    targetCapacity: 50,
    subsidyPrice: 1.5,
    refRevenue: 150,
    expiryTime: '2026-07-08 22:00',
    status: VppStatus.PENDING_CONFIRM,
    remark: '迎峰度夏高等级削峰调峰响应邀约，请按需求执行。',
    createTime: '2026-07-08 10:00',
  },
  {
    id: 'VPP-2026-004',
    source: '华东电力调峰 VPP',
    planName: '华东电力调峰 VPP_2026-07-12_多时段响应邀约',
    responseDate: '2026-07-12',
    responsePeriod: '09:00-09:30, 09:45-10:15, 10:30-11:00, 11:15-11:45, 12:00-12:30',
    targetCapacity: 100,
    subsidyPrice: 1.8,
    refRevenue: 450,
    expiryTime: '2026-07-11 18:00',
    status: VppStatus.PENDING_CONFIRM,
    remark: '夏季高峰网荷协同负荷控制响应邀约。',
    createTime: '2026-07-08 11:30',
  },
  {
    id: 'VPP-2026-001',
    source: '南方电网 VPP',
    planName: '南方电网 VPP_2026-06-27_00:40-23:01',
    responseDate: '2026-06-27',
    responsePeriod: '00:40-23:01',
    targetCapacity: 25,
    subsidyPrice: 1.2,
    refRevenue: 670.5,
    expiryTime: '2026-06-26 12:00',
    status: VppStatus.COMPLETED,
    actualCapacity: 22.5,
    efficiency: 90,
    settlementRevenue: 603.45,
    remark: '历史削峰邀约数据',
    createTime: '2026-06-25 08:00',
  },
  {
    id: 'VPP-2026-002',
    source: '华东电力调峰 VPP',
    planName: '华东电力调峰 VPP_2026-07-04_14:00-16:00',
    responseDate: '2026-07-04',
    responsePeriod: '14:00-16:00',
    targetCapacity: 40,
    subsidyPrice: 1.6,
    refRevenue: 128,
    expiryTime: '2026-07-03 12:00',
    status: VppStatus.COMPLETED,
    actualCapacity: 42,
    efficiency: 105,
    settlementRevenue: 134.4,
    remark: '上期已同意的 VPP 邀约，现已顺利执行并核算完毕。',
    createTime: '2026-07-02 09:00',
  },
  {
    id: 'VPP-2026-099',
    source: '国网湖北电力 VPP',
    planName: '国网湖北电力 VPP_2026-07-07_15:00-17:00',
    responseDate: '2026-07-07',
    responsePeriod: '15:00-17:00',
    targetCapacity: 60,
    subsidyPrice: 1.4,
    refRevenue: 168,
    expiryTime: '2026-07-06 18:00',
    status: VppStatus.EXPIRED,
    remark: '超时未确认，系统自动过期处理',
    createTime: '2026-07-05 14:00',
  },
];

/* ---------------------------- DR 计划 ---------------------------- */

export const INITIAL_DR_PLANS: DrPlan[] = [
  {
    id: 'plan_01',
    name: '测试名称长度01',
    type: DrPlanType.MANUAL,
    responseDate: '2026-06-27',
    responsePeriod: '00:40-23:01',
    targetCapacity: 25,
    baselineAvgLoad: 222,
    baselineMaxLoad: 345,
    profit: 670.5,
    actualProfit: 603.45,
    status: '已完成',
    vppInvitationId: 'VPP-2026-001',
  },
  {
    id: 'plan_02',
    name: '华东电力调峰 VPP_2026-07-04_14:00-16:00',
    type: DrPlanType.VPP,
    responseDate: '2026-07-04',
    responsePeriod: '14:00-16:00',
    targetCapacity: 40,
    baselineAvgLoad: 280,
    baselineMaxLoad: 390,
    actualCapacity: 42,
    avgLoad: 238,
    maxLoad: 270,
    efficiency: 105,
    profit: 134.4,
    actualProfit: 134.4,
    status: '已完成',
    vppInvitationId: 'VPP-2026-002',
    meterNo: '9510048231',
  },
  {
    id: 'plan_03',
    name: '迎峰度夏自主削峰响应计划01',
    type: DrPlanType.MANUAL,
    responseDate: '2026-07-15',
    responsePeriod: '10:00-11:30',
    targetCapacity: 80,
    baselineAvgLoad: 310,
    baselineMaxLoad: 420,
    status: '待执行',
  },
];

/* ---------------------------- 状态样式 ---------------------------- */

export const VPP_STATUS_CLS: Record<VppStatus, string> = {
  [VppStatus.PENDING_CONFIRM]: 'bg-ds-warning-soft text-ds-warning-text border-[var(--ds-warning-border)]',
  [VppStatus.CONFIRMING]: 'bg-ds-info-soft text-ds-info-text border-[var(--ds-info-border)]',
  [VppStatus.AGREED]: 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)] border-[var(--ds-primary-border)]',
  [VppStatus.REJECTED]: 'bg-ds-subtle text-ds-text-secondary border-ds-border',
  [VppStatus.EXPIRED]: 'bg-ds-danger-soft text-ds-danger-text border-[var(--ds-danger-border)]',
  [VppStatus.EXECUTING]: 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)] border-[var(--ds-primary-border)]',
  [VppStatus.COMPLETED]: 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)] border-[var(--ds-primary-border)]',
};

export const PLAN_TYPE_CLS: Record<DrPlanType, string> = {
  [DrPlanType.VPP]: 'bg-ds-danger-soft text-ds-danger-text border-rose-100',
  [DrPlanType.MANUAL]: 'bg-ds-info-soft text-ds-info-text border-blue-100',
};

export const PLAN_STATUS_CLS: Record<DrPlanStatus, string> = {
  待执行: 'bg-ds-warning-soft text-ds-warning-text border-[var(--ds-warning-border)]',
  执行中: 'bg-ds-info-soft text-ds-info-text border-[var(--ds-info-border)]',
  已完成: 'bg-ds-subtle text-ds-text-secondary border-ds-border',
};
