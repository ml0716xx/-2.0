import { Button } from '../design-system/components';
/* ==========================================================================
   需求响应 · 主页面
   --------------------------------------------------------------------------
   迁自 ml0716xx/xunidianchang 的 DemandResponse.tsx，迁入「微网管理」菜单。
   两个子 tab：
     · 需求响应计划列表：手动创建削峰计划（两步表单）+ VPP 自动派生计划
     · VPP 调度邀约管理：对虚拟电厂邀约做分段报价报量 / 拒绝 / 模拟回调

   改动说明（相对源项目）：
     · 站点用本模块自己的 DR_SITES，不耦合 App 级 sites
     · 去掉 setNotifications / setStrategyGroups：通知走 Header 自己的体系，
       策略副本下发在当前原型里没有对应落点，只保留 DR 计划的生成
     · window.confirm → DrConfirm；toast → DrToast（右上角）
     · tab 改成当前原型的「绿下划线」口径
   ========================================================================== */

import React, { useMemo, useState } from 'react';
import { Plus, Search, RotateCcw } from 'lucide-react';
import { Tabs } from '../design-system/components/Tabs';
import { Badge } from '../design-system/components/Feedback';
import {
  VppInvitation,
  DrPlan,
  DrPlanType,
  VppStatus,
  DrSite,
  DR_SITES,
  DEFAULT_DR_SITE,
  INITIAL_VPP_INVITATIONS,
  INITIAL_DR_PLANS,
  VPP_STATUS_CLS,
  PLAN_TYPE_CLS,
  PLAN_STATUS_CLS,
} from './demandResponseData';
import {
  DrToast,
  DrConfirm,
  Tag,
  BTN_PRIMARY,
  BTN_SECONDARY,
  BTN_LINK,
  INPUT,
  SELECT,
  LABEL,
  TH,
  TD,
  TD_NUM,
  TABLE_HEAD,
  TABLE_ROW,
  ToastType,
  splitPeriods,
  isTimeOverlapping,
  generate15MinIntervals,
  periodHours,
  displayTimeslot,
} from './demandResponseUI';
import {
  PlanFormState,
  emptyPlanForm,
  PlanFormModal,
  PlanDetailModal,
  IntervalDecl,
  VppActionModal,
  PeriodsModal,
  CallbackIcon,
} from './DemandResponseModals';

/* ------------------------------ 工具 ------------------------------ */


/** 和源项目一致：打开「参与」时把目标容量平均分到每个 15 分钟段，尾段补差 */
const buildIntervalDecls = (vpp: VppInvitation): IntervalDecl[] => {
  const slots = generate15MinIntervals(vpp.responsePeriod);
  const count = slots.length || 1;
  const avgCap = parseFloat((vpp.targetCapacity / count).toFixed(2));
  return slots.map((t, idx) => {
    let initialCap = avgCap;
    if (idx === count - 1) {
      initialCap = parseFloat((vpp.targetCapacity - avgCap * (count - 1)).toFixed(2));
    }
    const maxCap = parseFloat((avgCap * 1.5).toFixed(2));
    return { timeslot: t, capacity: initialCap.toString(), price: vpp.subsidyPrice.toString(), maxCapacity: maxCap };
  });
};

/** 列表里「响应时段」单元格：单时段直接显示；多时段在格内平铺，超出 4 个折叠成 +N */
const MAX_VISIBLE_PERIODS = 4;

const PeriodsCell: React.FC<{ periods: string[]; onClick: () => void }> = ({ periods, onClick }) => {
  if (periods.length === 1) {
    return <span className="font-mono font-semibold text-[var(--ds-primary-text)]">{periods[0]}</span>;
  }
  const visible = periods.slice(0, MAX_VISIBLE_PERIODS);
  const rest = periods.length - visible.length;
  return (
    <button
      onClick={onClick}
      className="inline-flex flex-wrap items-center gap-1 text-left cursor-pointer group"
      title={`共 ${periods.length} 个时段：${periods.join('、')}（点击查看明细）`}
    >
      {visible.map((p) => (
        <span
          key={p}
          className="font-mono text-ds-caption font-semibold text-[var(--ds-primary-text)] bg-[var(--ds-primary-soft)] border border-[var(--ds-primary-border)] px-1.5 py-0.5 rounded-ds-control group-hover:bg-[var(--ds-primary-soft)] transition-colors"
        >
          {p}
        </span>
      ))}
      {rest > 0 && (
        <span className="font-mono text-ds-caption font-semibold text-[var(--ds-text-secondary)] bg-[var(--ds-bg-subtle)] border border-[var(--ds-border-subtle)] px-1.5 py-0.5 rounded-ds-control">+{rest}</span>
      )}
    </button>
  );
};

const SECTION_CARD = 'bg-ds-surface rounded-ds-card border border-ds-border shadow-ds-1';

/* ------------------------------ 页面 ------------------------------ */

interface DemandResponsePageProps {
  /** 全局当前站点名，由 App 从 Header 下发。缺省为项目默认站点 */
  siteName?: string;
}

const DemandResponsePage: React.FC<DemandResponsePageProps> = ({ siteName = DEFAULT_DR_SITE.name }) => {
  /* ---------- 子 tab ---------- */
  const [subTab, setSubTab] = useState<'plans' | 'vpp'>('plans');

  /* ---------- 站点：跟随全局 Header，按名字查数据层 ---------- */
  const selectedSite = useMemo<DrSite>(() => DR_SITES.find((s) => s.name === siteName) ?? DEFAULT_DR_SITE, [siteName]);

  /* ---------- 数据 ---------- */
  const [vppInvitations, setVppInvitations] = useState<VppInvitation[]>(INITIAL_VPP_INVITATIONS);
  const [drPlans, setDrPlans] = useState<DrPlan[]>(INITIAL_DR_PLANS);

  /* ---------- 筛选 ---------- */
  const [searchPlanName, setSearchPlanName] = useState('');
  const [searchDateStart, setSearchDateStart] = useState('');
  const [searchDateEnd, setSearchDateEnd] = useState('');
  const [filterVppStatus, setFilterVppStatus] = useState('全部');

  /* ---------- 弹窗 ---------- */
  const [planForm, setPlanForm] = useState<PlanFormState>(emptyPlanForm);
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [planDetail, setPlanDetail] = useState<DrPlan | null>(null);
  const [vppToConfirm, setVppToConfirm] = useState<VppInvitation | null>(null);
  const [intervals, setIntervals] = useState<IntervalDecl[]>([]);
  const [periodsToShow, setPeriodsToShow] = useState<{ id: string; planName: string; date: string; periods: string[] } | null>(null);

  /* ---------- 反馈 ---------- */
  const [toast, setToast] = useState<{ type: ToastType; text: string } | null>(null);
  const [confirmBox, setConfirmBox] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);

  const triggerToast = (text: string, type: ToastType = 'success') => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const pendingCount = useMemo(() => vppInvitations.filter((v) => v.status === VppStatus.PENDING_CONFIRM).length, [vppInvitations]);

  const filteredPlans = useMemo(
    () =>
      drPlans.filter((plan) => {
        if (searchPlanName && !plan.name.toLowerCase().includes(searchPlanName.toLowerCase())) return false;
        if (searchDateStart && plan.responseDate < searchDateStart) return false;
        if (searchDateEnd && plan.responseDate > searchDateEnd) return false;
        return true;
      }),
    [drPlans, searchPlanName, searchDateStart, searchDateEnd]
  );

  const filteredInvitations = useMemo(
    () => vppInvitations.filter((vpp) => filterVppStatus === '全部' || vpp.status === filterVppStatus),
    [vppInvitations, filterVppStatus]
  );

  /* ---------- 新增计划（两步） ---------- */

  const handlePlanNextStep = () => {
    if (!planForm.name || !planForm.responseDate || planForm.periods.length === 0 || !planForm.capacity || !planForm.price) {
      setPlanForm((f) => ({ ...f, error: '请完整填写所有必填字段 (*)，并设置有效的响应时段' }));
      return;
    }
    setPlanForm((f) => ({ ...f, error: '', step: 2 }));
  };

  const handleSaveManualPlan = () => {
    if (planForm.periods.length === 0) {
      triggerToast('请设置有效的响应时段（结束需晚于开始）！', 'error');
      return;
    }
    const responsePeriod = planForm.periods.join(', ');
    const payload: DrPlan = {
      id: 'plan_' + Date.now(),
      name: planForm.name,
      type: DrPlanType.MANUAL,
      responseDate: planForm.responseDate,
      responsePeriod,
      targetCapacity: parseFloat(planForm.capacity),
      // 示意基线负荷：真实环境来自基线核算模块
      baselineAvgLoad: 180.0,
      baselineMaxLoad: 240.0,
      status: '待执行',
      meterNo: selectedSite.meterNo || undefined,
    };

    const hasOverlap = drPlans.some(
      (p) => p.responseDate === payload.responseDate && p.status !== '已完成' && isTimeOverlapping(p.responsePeriod, responsePeriod)
    );
    if (hasOverlap) {
      triggerToast('该时段与已生效的需求响应计划存在时间重叠，无法创建！', 'error');
      return;
    }

    setDrPlans([payload, ...drPlans]);
    setShowPlanForm(false);
    setPlanForm(emptyPlanForm());
    triggerToast(`成功手动制定削峰需求响应计划: ${payload.name}`);
  };

  /* ---------- 删除计划 ---------- */

  const handleDeletePlan = (id: string) => {
    const target = drPlans.find((p) => p.id === id);
    if (!target) return;
    if (target.type === DrPlanType.VPP) {
      triggerToast('VPP自动创建的需求响应计划不可编辑和删除，以确保虚拟电厂侧调度完整性', 'error');
      return;
    }
    setConfirmBox({
      title: '删除需求响应计划',
      message: `确定要删除需求响应计划「${target.name}」吗？该操作不可逆。`,
      onConfirm: () => {
        setDrPlans((prev) => prev.filter((p) => p.id !== id));
        setConfirmBox(null);
        triggerToast('计划已删除');
      },
    });
  };

  /* ---------- VPP 邀约：打开「参与」 ---------- */

  const openVppAction = (vpp: VppInvitation) => {
    setVppToConfirm(vpp);
    setIntervals(buildIntervalDecls(vpp));
  };

  /* ---------- VPP 邀约：确认参与（分段报价报量） ---------- */

  const handleVppActionConfirm = () => {
    if (!vppToConfirm) return;
    const vpp = vppToConfirm;

    // 1. 户号校验：电表户号是 VPP 调度的硬前置
    const meterNoCheck = selectedSite.meterNo ? selectedSite.meterNo.trim() : '';
    if (!meterNoCheck) {
      triggerToast(
        `电表户号无效或该站点 [${selectedSite.name}] 未配置电表户号！无法参与虚拟电厂调度。请前往「站点管理」配置该站点的电表户号。`,
        'error'
      );
      return;
    }

    // 2. 逐段校验：报量报价成对填写、正数、不超限价、不超该段上限
    for (let i = 0; i < intervals.length; i++) {
      const item = intervals[i];
      const capTrim = item.capacity.trim();
      const prcTrim = item.price.trim();
      const hasCap = capTrim !== '';
      const hasPrc = prcTrim !== '';

      if (hasCap && !hasPrc) {
        triggerToast(`时段 [${displayTimeslot(item.timeslot)}] 已填写报量，必须填写报价！`, 'error');
        return;
      }
      if (!hasCap && hasPrc) {
        triggerToast(`时段 [${displayTimeslot(item.timeslot)}] 已填写报价，必须填写报量！`, 'error');
        return;
      }
      if (hasCap && hasPrc) {
        const capVal = parseFloat(capTrim);
        const prcVal = parseFloat(prcTrim);
        if (isNaN(capVal) || capVal <= 0) {
          triggerToast(`时段 [${displayTimeslot(item.timeslot)}] 的可参与容量请输入大于0的有效数值！`, 'error');
          return;
        }
        if (isNaN(prcVal) || prcVal <= 0) {
          triggerToast(`时段 [${displayTimeslot(item.timeslot)}] 的申报价请输入大于0的有效数值！`, 'error');
          return;
        }
        if (prcVal > vpp.subsidyPrice) {
          triggerToast(`时段 [${displayTimeslot(item.timeslot)}] 的报价不能高于最高限价 ￥${vpp.subsidyPrice.toFixed(2)} 元/kWh！`, 'error');
          return;
        }
        if (item.maxCapacity && capVal > item.maxCapacity) {
          triggerToast(
            `时段 [${displayTimeslot(item.timeslot)}] 的报量 (${capVal} kW) 超过了该时段的报量上限 (${item.maxCapacity} kW)！`,
            'error'
          );
          return;
        }
      }
    }

    const filledIntervals = intervals.filter((item) => item.capacity.trim() !== '' && item.price.trim() !== '');
    if (filledIntervals.length === 0) {
      triggerToast('请至少填写一个时段的报量与报价！', 'error');
      return;
    }

    // 3. 总报量不能超过总响应容量
    const sumCap = filledIntervals.reduce((sum, item) => sum + parseFloat(item.capacity), 0);
    if (sumCap > vpp.targetCapacity) {
      triggerToast(`所有时段的申报量总和 (${sumCap.toFixed(2)} kW) 超过了总响应容量 (${vpp.targetCapacity.toFixed(2)} kW)！`, 'error');
      return;
    }

    const avgCap = sumCap / filledIntervals.length;
    const avgPrc = filledIntervals.reduce((sum, item) => sum + parseFloat(item.price), 0) / filledIntervals.length;
    const finalIntervals = filledIntervals.map((item) => ({
      timeslot: item.timeslot,
      capacity: parseFloat(item.capacity),
      price: parseFloat(item.price),
    }));

    // 4. 冲突检测：同一站点同一响应时段最多一个 DR 执行，VPP 与手动计划互斥
    const hasConflict = drPlans.some(
      (p) => p.responseDate === vpp.responseDate && p.status !== '已完成' && isTimeOverlapping(p.responsePeriod, vpp.responsePeriod)
    );
    if (hasConflict) {
      triggerToast(
        `该时段 [${vpp.responseDate} ${vpp.responsePeriod}] 已存在手动创建的需求响应计划或已有其他 VPP 需求响应任务，无法创建策略任务！`,
        'error'
      );
      return;
    }

    // 5. 进入「确认中」，等待电厂回调
    setVppInvitations((prev) =>
      prev.map((item) =>
        item.id === vpp.id
          ? { ...item, status: VppStatus.CONFIRMING, declaredCapacity: avgCap, declaredPrice: avgPrc, intervalDeclarations: finalIntervals }
          : item
      )
    );
    triggerToast('报价报量提交成功！邀约状态已变更为「确认中」，请在下方列表中点击「模拟回调成功」模拟电厂回调并下发排程！');
    setVppToConfirm(null);
  };

  /* ---------- VPP 邀约：拒绝 ---------- */

  const handleVppReject = () => {
    if (!vppToConfirm) return;
    const vpp = vppToConfirm;
    setVppInvitations((prev) => prev.map((item) => (item.id === vpp.id ? { ...item, status: VppStatus.REJECTED } : item)));
    triggerToast('已成功拒绝需求响应调度邀约', 'warning');
    setVppToConfirm(null);
  };

  /* ---------- VPP 邀约：模拟回调成功 ---------- */

  const handleVppCallbackMock = (vpp: VppInvitation) => {
    const meterNoCheck = selectedSite.meterNo ? selectedSite.meterNo.trim() : '';
    if (!meterNoCheck) {
      triggerToast(`电表户号无效或该站点 [${selectedSite.name}] 未配置电表户号！无法进行回调确认。`, 'error');
      return;
    }

    // 收益：有分段明细按每段 15 分钟电量 × 报价；否则用平均申报值 × 总时长
    let finalRevenue = 0;
    if (vpp.intervalDeclarations && vpp.intervalDeclarations.length > 0) {
      finalRevenue = vpp.intervalDeclarations.reduce((sum, item) => sum + item.capacity * item.price * 0.25, 0);
    } else {
      finalRevenue = (vpp.declaredCapacity || vpp.targetCapacity) * (vpp.declaredPrice || vpp.subsidyPrice) * periodHours(vpp.responsePeriod);
    }
    const finalCapacity = vpp.declaredCapacity || vpp.targetCapacity;
    const finalPrice = vpp.declaredPrice || vpp.subsidyPrice;

    const hasConflict = drPlans.some(
      (p) => p.responseDate === vpp.responseDate && p.status !== '已完成' && isTimeOverlapping(p.responsePeriod, vpp.responsePeriod)
    );
    if (hasConflict) {
      triggerToast(
        `该时段 [${vpp.responseDate} ${vpp.responsePeriod}] 已存在手动创建的需求响应计划或已有其他 VPP 需求响应任务，无法创建策略任务！`,
        'error'
      );
      return;
    }

    // 派生 VPP 类型的 DR 计划
    const newDrPlan: DrPlan = {
      id: 'plan_' + Date.now(),
      name: vpp.planName,
      type: DrPlanType.VPP,
      responseDate: vpp.responseDate,
      responsePeriod: vpp.responsePeriod,
      targetCapacity: finalCapacity,
      baselineAvgLoad: 285.0,
      baselineMaxLoad: 360.0,
      status: '待执行',
      vppInvitationId: vpp.id,
      meterNo: meterNoCheck,
      profit: finalRevenue,
    };
    setDrPlans([newDrPlan, ...drPlans]);

    setVppInvitations((prev) =>
      prev.map((item) => (item.id === vpp.id ? { ...item, status: VppStatus.AGREED, refRevenue: finalRevenue } : item))
    );
    triggerToast('虚拟电厂回调响应确认成功！已根据您的报量报价完成原策略时段分割与VPP策略编排！');
  };

  /* ---------- VPP 邀约：响应结束后 VPP 结算返回 ---------- */

  const handleVppSettlement = (vpp: VppInvitation) => {
    // 实际收益以响应结束后 VPP 返回的结算值为准，不由本地按容量/效率推算
    const settlement = vpp.settlementRevenue ?? Number((vpp.refRevenue * 0.96).toFixed(2));
    setDrPlans((prev) =>
      prev.map((p) =>
        p.vppInvitationId === vpp.id
          ? {
              ...p,
              status: '已完成',
              actualProfit: settlement,
              actualCapacity: vpp.actualCapacity ?? p.actualCapacity,
              efficiency: vpp.efficiency ?? p.efficiency,
            }
          : p
      )
    );
    setVppInvitations((prev) =>
      prev.map((item) => (item.id === vpp.id ? { ...item, status: VppStatus.COMPLETED, settlementRevenue: settlement } : item))
    );
    triggerToast(`响应已结束，VPP 返回实际结算收益 ￥${settlement.toFixed(2)}，已回填至需求响应计划`, 'success');
  };

  /* ---------- 重置 ---------- */

  const handleResetFilters = () => {
    setSearchPlanName('');
    setSearchDateStart('');
    setSearchDateEnd('');
    triggerToast('搜索过滤项已重置');
  };

  const handleResetAll = () => {
    setVppInvitations(INITIAL_VPP_INVITATIONS);
    setDrPlans(INITIAL_DR_PLANS);
    triggerToast('已将所有 VPP 调度邀约操作与需求响应计划重置回初始状态');
  };

  /* ============================== 渲染 ============================== */

  return (
    <div className="w-full bg-[var(--ds-bg-subtle)] flex flex-col min-h-[calc(100vh-130px)] space-y-3 font-sans pb-4">
      {/* Tab 栏：复用公共 Tabs。站点跟随全局 Header，这里只做只读展示 */}
      <Tabs
        className={`${SECTION_CARD} px-4 !border-0`}
        value={subTab}
        onChange={(k) => setSubTab(k as 'plans' | 'vpp')}
        items={[
          { key: 'plans', label: '需求响应计划列表' },
          { key: 'vpp', label: 'VPP 调度邀约管理', badge: pendingCount > 0 ? <Badge tone="danger" pill>{pendingCount}</Badge> : undefined },
        ]}
        right={
          <div className="flex items-center gap-2 text-ds-secondary shrink-0">
            <Badge tone="primary" pill>{selectedSite.name}</Badge>
            <span className={`font-mono font-semibold ${selectedSite.meterNo ? 'text-ds-secondary-text' : 'text-ds-danger-text'}`}>
              {selectedSite.meterNo || '【未配置电表户号】'}
            </span>
          </div>
        }
      />

      {/* ============ Tab 1：需求响应计划列表 ============ */}
      {subTab === 'plans' && (
        <>
          {/* 筛选条 */}
          <div className={`${SECTION_CARD} p-4 flex flex-wrap items-center gap-3 text-ds-secondary`}>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--ds-text-tertiary)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchPlanName}
                onChange={(e) => setSearchPlanName(e.target.value)}
                placeholder="搜索计划名称"
                className={INPUT + ' pl-8 w-52'}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className={LABEL}>响应日期</span>
              <input type="date" value={searchDateStart} onChange={(e) => setSearchDateStart(e.target.value)} className={INPUT + ' w-36'} />
              <span className="text-[#c7c7cc]">~</span>
              <input type="date" value={searchDateEnd} onChange={(e) => setSearchDateEnd(e.target.value)} className={INPUT + ' w-36'} />
            </div>
            <button onClick={handleResetFilters} className={BTN_SECONDARY}>
              <RotateCcw className="w-3.5 h-3.5" />
              重置
            </button>
            <div className="ml-auto flex items-center gap-3">
              <span className="text-[var(--ds-text-tertiary)]">
                共 <strong className="text-[var(--ds-text-primary)]">{filteredPlans.length}</strong> 条
              </span>
              <button
                onClick={() => {
                  setPlanForm(emptyPlanForm());
                  setShowPlanForm(true);
                }}
                className={BTN_PRIMARY}
              >
                <Plus className="w-3.5 h-3.5" />
                新增计划
              </button>
            </div>
          </div>

          {/* 计划表 */}
          <div className={`${SECTION_CARD} overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className={TABLE_HEAD}>
                  <tr>
                    <th className={TH + ' text-center'}>序号</th>
                    <th className={TH}>计划名称</th>
                    <th className={TH}>创建类型</th>
                    <th className={TH}>响应日期</th>
                    <th className={TH}>响应时段</th>
                    <th className={TH + ' text-right'}>目标响应容量 (kW)</th>
                    <th className={TH + ' text-right'}>基线平均负荷 (kW)</th>
                    <th className={TH + ' text-right'}>基线最大负荷 (kW)</th>
                    <th className={TH + ' text-right'}>实际响应容量 (kW)</th>
                    <th className={TH + ' text-right'}>响应平均负荷 (kW)</th>
                    <th className={TH + ' text-right'}>响应最大负荷 (kW)</th>
                    <th className={TH + ' text-right'}>响应效率 (%)</th>
                    <th className={TH + ' text-right'}>参考收益 (元)</th>
                    <th className={TH + ' text-right'} title="响应结束后由 VPP 返回的结算收益">实际收益 (元)</th>
                    <th className={TH + ' text-center'}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlans.length === 0 ? (
                    <tr>
                      <td colSpan={15} className="py-12 text-center text-ds-secondary text-[var(--ds-text-tertiary)]">
                        没有匹配的需求响应计划
                      </td>
                    </tr>
                  ) : (
                    filteredPlans.map((plan, idx) => {
                      const periods = splitPeriods(plan.responsePeriod);
                      const isVpp = plan.type === DrPlanType.VPP;
                      return (
                        <tr key={plan.id} className={TABLE_ROW}>
                          <td className={TD + ' text-center text-[var(--ds-text-tertiary)]'}>{idx + 1}</td>
                          <td className={TD + ' font-semibold max-w-[260px] truncate'} title={plan.name}>
                            {plan.name}
                          </td>
                          <td className={TD}>
                            <Tag cls={PLAN_TYPE_CLS[plan.type]}>{plan.type}</Tag>
                          </td>
                          <td className={TD + ' font-mono'}>{plan.responseDate}</td>
                          <td className={TD + ' whitespace-nowrap min-w-[120px]'}>
                            <PeriodsCell periods={periods} onClick={() => setPeriodsToShow({ id: plan.id, planName: plan.name, date: plan.responseDate, periods })} />
                          </td>
                          <td className={TD_NUM + ' font-semibold text-[var(--ds-primary-text)]'}>{plan.targetCapacity.toFixed(2)}</td>
                          <td className={TD_NUM + ' text-[var(--ds-text-secondary)]'}>{plan.baselineAvgLoad.toFixed(2)}</td>
                          <td className={TD_NUM + ' text-[var(--ds-text-secondary)]'}>{plan.baselineMaxLoad.toFixed(2)}</td>
                          <td className={TD_NUM + ' font-semibold text-[var(--ds-primary-text)]'}>{plan.actualCapacity !== undefined ? plan.actualCapacity.toFixed(2) : '--'}</td>
                          <td className={TD_NUM + ' text-[var(--ds-text-secondary)]'}>{plan.avgLoad !== undefined ? plan.avgLoad.toFixed(2) : '--'}</td>
                          <td className={TD_NUM + ' text-[var(--ds-text-secondary)]'}>{plan.maxLoad !== undefined ? plan.maxLoad.toFixed(2) : '--'}</td>
                          <td className={TD_NUM + ' font-semibold text-[var(--ds-primary-text)]'}>{plan.efficiency !== undefined ? plan.efficiency.toFixed(2) + ' %' : '--'}</td>
                          <td className={TD_NUM + ' font-semibold text-ds-warning-text'}>{plan.profit !== undefined ? '￥' + plan.profit.toFixed(2) : '--'}</td>
                          <td className={TD_NUM + ' font-semibold text-[var(--ds-primary-text)]'}>{plan.actualProfit !== undefined ? '￥' + plan.actualProfit.toFixed(2) : '--'}</td>
                          <td className={TD + ' text-center'}>
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => setPlanDetail(plan)} className={BTN_LINK}>
                                查看详情
                              </button>
                              <button
                                onClick={() => handleDeletePlan(plan.id)}
                                disabled={isVpp}
                                title={isVpp ? 'VPP自动创建的计划不可删除' : '删除'}
                                className={isVpp ? 'text-ds-secondary text-ds-disabled cursor-not-allowed' : 'text-ds-secondary text-ds-danger-text hover:text-ds-danger-text hover:underline cursor-pointer'}
                              >
                                删除
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {subTab === 'vpp' && (
        <>
          {/* 筛选条 */}
          <div className={`${SECTION_CARD} p-4 flex flex-wrap items-center gap-3 text-ds-secondary`}>
            <label className={LABEL}>状态筛选</label>
            <select value={filterVppStatus} onChange={(e) => setFilterVppStatus(e.target.value)} className={SELECT}>
              {['全部', ...Object.values(VppStatus)].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {!selectedSite.meterNo && (
              <span className="text-ds-caption text-ds-danger-text bg-ds-danger-soft border border-[var(--ds-danger-border)] px-2.5 py-1 rounded-ds-block">
                该站点未维护电表户号，无法参与 VPP 调度
              </span>
            )}
            <div className="ml-auto flex items-center gap-3">
              <span className="text-[var(--ds-text-tertiary)]">
                共 <strong className="text-[var(--ds-text-primary)]">{filteredInvitations.length}</strong> 条
                {pendingCount > 0 && (
                  <>
                    ，<strong className="text-ds-warning-text">{pendingCount}</strong> 条待确认
                  </>
                )}
              </span>
              <button onClick={handleResetAll} className={BTN_SECONDARY}>
                <RotateCcw className="w-3.5 h-3.5" />
                重置邀约操作状态
              </button>
            </div>
          </div>

          {/* 邀约表 */}
          <div className={`${SECTION_CARD} overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className={TABLE_HEAD}>
                  <tr>
                    <th className={TH}>邀约 ID</th>
                    <th className={TH}>计划名称</th>
                    <th className={TH}>响应日期</th>
                    <th className={TH}>响应时段</th>
                    <th className={TH + ' text-right'}>目标容量 (kW)</th>
                    <th className={TH + ' text-right'}>补贴价格 (元/kWh)</th>
                    <th className={TH + ' text-right'}>预估/参考收益</th>
                    <th className={TH + ' text-center'}>截止确认</th>
                    <th className={TH + ' text-center'}>状态</th>
                    <th className={TH + ' text-center'}>调度操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvitations.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-ds-secondary text-[var(--ds-text-tertiary)]">
                        没有匹配的调度邀约
                      </td>
                    </tr>
                  ) : (
                    filteredInvitations.map((vpp) => {
                      const periods = splitPeriods(vpp.responsePeriod);
                      return (
                        <tr key={vpp.id} className={TABLE_ROW}>
                          <td className={TD + ' font-mono font-semibold text-[var(--ds-text-secondary)]'}>{vpp.id}</td>
                          <td className={TD + ' font-semibold max-w-[260px] truncate'} title={vpp.planName}>
                            {vpp.planName}
                          </td>
                          <td className={TD + ' font-mono'}>{vpp.responseDate}</td>
                          <td className={TD + ' whitespace-nowrap min-w-[120px]'}>
                            <PeriodsCell periods={periods} onClick={() => setPeriodsToShow({ id: vpp.id, planName: vpp.planName, date: vpp.responseDate, periods })} />
                          </td>
                          <td className={TD_NUM + ' font-semibold text-[var(--ds-primary-text)]'}>{vpp.targetCapacity.toFixed(2)}</td>
                          <td className={TD_NUM + ' text-[var(--ds-text-secondary)]'}>￥{vpp.subsidyPrice.toFixed(2)}</td>
                          <td className={TD_NUM + ' font-semibold text-ds-secondary-text'}>￥{vpp.refRevenue.toFixed(2)}</td>
                          <td className={TD + ' text-center font-mono text-ds-caption text-[var(--ds-text-tertiary)]'}>{vpp.expiryTime}</td>
                          <td className={TD + ' text-center'}>
                            <Tag cls={VPP_STATUS_CLS[vpp.status]} pulse={vpp.status === VppStatus.PENDING_CONFIRM}>
                              {vpp.status}
                            </Tag>
                          </td>
                          <td className={TD + ' text-center'}>
                            {vpp.status === VppStatus.PENDING_CONFIRM ? (
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => openVppAction(vpp)}
                                  disabled={!selectedSite.meterNo}
                                  title={selectedSite.meterNo ? '' : '该站点未配置电表户号，无法参与 VPP 调度'}
                                  className={
                                    'px-3 py-1.5 text-ds-caption font-semibold text-white bg-[var(--ds-primary)] hover:bg-[var(--ds-primary-hover)] rounded-ds-block shadow-ds-1 transition-colors flex items-center gap-1' +
                                    (selectedSite.meterNo ? '' : ' opacity-50 cursor-not-allowed hover:bg-[var(--ds-primary)]')
                                  }
                                >
                                  参与
                                </button>
                                <Button
                                  onClick={() => openVppAction(vpp)}
                                  variant="tertiary" size="sm" className="hover:!bg-ds-danger-soft hover:!text-ds-danger-text"
                                >
                                  拒绝
                                </Button>
                              </div>
                            ) : vpp.status === VppStatus.CONFIRMING ? (
                              <button
                                onClick={() => handleVppCallbackMock(vpp)}
                                disabled={!selectedSite.meterNo}
                                title="点击模拟外部电网对本次报量报价发出最终的回调批准，自动分割并下发执行策略"
                                className={
                                  'px-2.5 py-1.5 text-ds-caption font-semibold text-white bg-ds-info hover:bg-blue-700 rounded-ds-block shadow-ds-1 transition-colors flex items-center gap-1 mx-auto animate-pulse' +
                                  (selectedSite.meterNo ? '' : ' opacity-50 cursor-not-allowed hover:bg-ds-info')
                                }
                              >
                                <CallbackIcon />
                                模拟回调成功
                              </button>
                            ) : vpp.status === VppStatus.AGREED || vpp.status === VppStatus.EXECUTING ? (
                              <button
                                onClick={() => handleVppSettlement(vpp)}
                                disabled={!selectedSite.meterNo}
                                title="模拟响应结束后 VPP 下发结算收益，回填计划的实际收益"
                                className={
                                  'px-2.5 py-1.5 text-ds-caption font-semibold text-white bg-ds-warning-text hover:bg-amber-700 rounded-ds-block shadow-ds-1 transition-colors flex items-center gap-1 mx-auto' +
                                  (selectedSite.meterNo ? '' : ' opacity-50 cursor-not-allowed hover:bg-ds-warning-text')
                                }
                              >
                                结算返回
                              </button>
                            ) : (
                              <span className="font-mono text-ds-caption text-[var(--ds-text-tertiary)]">-- 已确认 --</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ============================== 弹窗 ============================== */}

      {/* 新增计划（两步） */}
      {showPlanForm && (
        <PlanFormModal
          form={planForm}
          setForm={setPlanForm}
          siteName={selectedSite.name}
          siteHasMeter={!!selectedSite.meterNo}
          onClose={() => {
            setShowPlanForm(false);
            setPlanForm(emptyPlanForm());
          }}
          onNext={handlePlanNextStep}
          onSave={handleSaveManualPlan}
          toast={triggerToast}
        />
      )}

      {/* 计划详情 */}
      {planDetail && <PlanDetailModal plan={planDetail} onClose={() => setPlanDetail(null)} />}

      {/* VPP 邀约处理 */}
      {vppToConfirm && (
        <VppActionModal
          vpp={vppToConfirm}
          intervals={intervals}
          setIntervals={setIntervals}
          siteName={selectedSite.name}
          siteMeterNo={selectedSite.meterNo}
          onClose={() => setVppToConfirm(null)}
          onReject={handleVppReject}
          onConfirm={handleVppActionConfirm}
        />
      )}

      {/* 多时段明细 */}
      {periodsToShow && (
        <PeriodsModal
          id={periodsToShow.id}
          planName={periodsToShow.planName}
          date={periodsToShow.date}
          periods={periodsToShow.periods}
          onClose={() => setPeriodsToShow(null)}
        />
      )}

      {/* 删除确认 */}
      {confirmBox && (
        <DrConfirm
          title={confirmBox.title}
          message={confirmBox.message}
          confirmText="删除"
          danger
          onCancel={() => setConfirmBox(null)}
          onConfirm={confirmBox.onConfirm}
        />
      )}

      {/* Toast */}
      {toast && <DrToast type={toast.type} text={toast.text} />}
    </div>
  );
};

export default DemandResponsePage;
