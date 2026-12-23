/* ==========================================================================
   需求响应 · 弹窗集合
   --------------------------------------------------------------------------
   从源 DemandResponse.tsx 抽出四个弹窗，UI 换成当前原型口径（DrModal 壳 + 统一按钮）。
     1. PlanFormModal     新增计划（两步：基本信息 → 调度参数预览）
     2. PlanDetailModal   计划详情 + 负荷基线对比曲线
     3. VppActionModal    邀约处理（分段报价报量 / 拒绝）
     4. PeriodsModal      多时段明细
   ========================================================================== */

import React, { useMemo } from 'react';
import { AlertTriangle, Info, FileText, Clock, CheckCircle2, Plus, RefreshCw, X } from 'lucide-react';
import { DrPlan, DrPlanType, VppInvitation, PLAN_TYPE_CLS } from './demandResponseData';
import {
  DrModal,
  BTN_PRIMARY,
  BTN_SECONDARY,
  BTN_DANGER,
  INPUT,
  INPUT_MONO,
  SELECT,
  LABEL,
  Tag,
  displayTimeslot,
  periodHours,
  splitPeriods,
} from './demandResponseUI';

/* ==========================================================================
   1. 新增计划（两步）
   ========================================================================== */

export interface PlanFormState {
  step: 1 | 2;
  name: string;
  /** 邀约日期（手动计划默认今天） */
  inviteDate: string;
  responseDate: string;
  startTime: string;
  endTime: string;
  periods: string[];
  capacity: string;
  price: string;
  error: string;
}

export const emptyPlanForm = (): PlanFormState => ({
  step: 1,
  name: '',
  inviteDate: '2026-07-08',
  responseDate: '',
  startTime: '14:00',
  endTime: '16:00',
  periods: ['14:00-16:00'],
  capacity: '',
  price: '',
  error: '',
});

interface PlanFormProps {
  form: PlanFormState;
  setForm: React.Dispatch<React.SetStateAction<PlanFormState>>;
  siteName: string;
  siteHasMeter: boolean;
  onClose: () => void;
  onNext: () => void;
  onSave: () => void;
  onAddPeriod: () => void;
  onRemovePeriod: (idx: number) => void;
  toast: (text: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

export const PlanFormModal: React.FC<PlanFormProps> = ({
  form,
  setForm,
  siteName,
  siteHasMeter,
  onClose,
  onNext,
  onSave,
  onAddPeriod,
  onRemovePeriod,
  toast,
}) => {
  const estRevenue = useMemo(() => {
    const cap = parseFloat(form.capacity || '0');
    const prc = parseFloat(form.price || '0');
    const hrs = periodHours(form.periods.join(', ')) || 2;
    return cap * prc * hrs;
  }, [form.capacity, form.price, form.periods]);

  const patch = (p: Partial<PlanFormState>) => setForm((f) => ({ ...f, ...p }));

  const footer = (
    <>
      {form.step === 2 && (
        <button onClick={() => patch({ step: 1 })} className={BTN_SECONDARY}>
          上一步
        </button>
      )}
      <button onClick={onClose} className={BTN_SECONDARY}>
        取消
      </button>
      <button onClick={form.step === 1 ? onNext : onSave} className={BTN_PRIMARY}>
        {form.step === 1 ? '下一步' : '立即创建下发'}
      </button>
    </>
  );

  return (
    <DrModal title="新增约定式削峰需求响应计划" onClose={onClose} width="max-w-3xl" className="!max-h-[94vh]" footer={footer}>
      {/* 步骤指示器 */}
      <div className="flex items-center justify-center gap-0 py-1 mb-4">
        {[
          { n: 1, label: '基本信息' },
          { n: 2, label: '调度参数预览' },
        ].map((s, i) => {
          const active = form.step >= s.n;
          return (
            <React.Fragment key={s.n}>
              {i > 0 && <div className={`w-24 h-0.5 mx-3 rounded ${form.step >= s.n ? 'bg-[#00B578]' : 'bg-[#e8e8e8]'}`} />}
              <div className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    active ? 'bg-[#00B578] text-white' : 'bg-[#e8e8e8] text-[#8e8e93]'
                  }`}
                >
                  {s.n}
                </span>
                <span className={`text-xs font-bold ${active ? 'text-[#1d1d1f]' : 'text-[#8e8e93]'}`}>{s.label}</span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {!siteHasMeter && (
        <div className="mb-4 px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
          当前站点未维护电表户号，手动计划可创建但不会绑定户号；VPP 调度必须先在「站点管理」配置户号。
        </div>
      )}

      {form.step === 1 ? (
        <div className="space-y-3">
          {form.error && (
            <div className="px-3 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{form.error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-rose-500">*</span>计划名称
              </label>
              <input
                type="text"
                value={form.name}
                maxLength={8}
                onChange={(e) => patch({ name: e.target.value })}
                placeholder="8 位字，限中英文及数字"
                className={INPUT}
              />
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-rose-500">*</span>响应类型
              </label>
              <select disabled className={SELECT + ' w-full bg-[#fafafa] text-[#8e8e93] cursor-not-allowed'}>
                <option>约定需求响应</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-rose-500">*</span>邀约日期
              </label>
              <input type="date" value={form.inviteDate} onChange={(e) => patch({ inviteDate: e.target.value })} className={INPUT + ' font-mono'} />
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-rose-500">*</span>响应日期
              </label>
              <input
                type="date"
                value={form.responseDate}
                onChange={(e) => patch({ responseDate: e.target.value })}
                className={INPUT + ' font-mono'}
              />
            </div>

            {/* 时段列表 */}
            <div className="col-span-2 rounded-lg border border-[#e8e8e8] bg-[#fafafa] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className={LABEL}>
                  <span className="text-rose-500">*</span>响应时段列表
                  <span className="text-[#8e8e93] font-normal ml-1">（支持多个非连续时段）</span>
                </label>
                <span className="text-[10px] text-[#8e8e93]">请添加至少一个时段</span>
              </div>

              <div className="flex items-center gap-2 bg-white rounded-lg border border-[#e8e8e8] p-2">
                <span className="text-xs text-[#8e8e93] shrink-0">开始</span>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => patch({ startTime: e.target.value })}
                  className={INPUT + ' !w-32 shrink-0 font-mono text-center py-1.5'}
                />
                <span className="text-xs text-[#8e8e93] shrink-0">结束</span>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => patch({ endTime: e.target.value })}
                  className={INPUT + ' !w-32 shrink-0 font-mono text-center py-1.5'}
                />
                <button onClick={onAddPeriod} className={BTN_PRIMARY + ' ml-auto py-1.5 shrink-0 self-center'}>
                  <Plus className="w-3.5 h-3.5" />
                  添加时段
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 min-h-[34px] bg-white rounded-lg border border-[#e8e8e8] px-2 py-1.5">
                {form.periods.length === 0 ? (
                  <span className="text-[11px] text-[#8e8e93] italic self-center pl-1">暂无时段，请于上方选择并点击「添加时段」</span>
                ) : (
                  form.periods.map((p, i) => (
                    <span
                      key={`${p}-${i}`}
                      className="inline-flex items-center gap-1 bg-[#e9f8f0] border border-[#b8e6d2] text-[#00B578] font-mono font-bold pl-2 pr-1 py-0.5 rounded-md text-[11px]"
                    >
                      <span>{p}</span>
                      <button
                        type="button"
                        onClick={() => onRemovePeriod(i)}
                        className="inline-flex items-center justify-center w-4 h-4 rounded hover:bg-rose-50 text-[#00B578] hover:text-rose-600 transition-colors cursor-pointer"
                        title="移除该时段"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-rose-500">*</span>目标响应容量 (kW)
              </label>
              <input
                type="number"
                value={form.capacity}
                onChange={(e) => patch({ capacity: e.target.value })}
                placeholder="请输入目标响应容量"
                className={INPUT + ' font-mono font-bold'}
              />
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-rose-500">*</span>补贴价格 (元/kWh)
              </label>
              <input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => patch({ price: e.target.value })}
                placeholder="请输入补贴单价"
                className={INPUT + ' font-mono'}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 安全声明 */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex gap-3 text-amber-900">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold">EMS 策略发布安全性约束与核发声明</h4>
              <p className="text-xs text-[#6e6e73] mt-1.5 leading-relaxed">
                自主新增削峰需求响应策略在执行期间将以「最高级别」发布至站点储能系统，在 {form.responseDate} 的{' '}
                {form.periods.join('、')} 时段内对负荷做出物理压制，请确保该期间储能设备拥有充足的放电 SOC，并在负荷平移前仔细比对物理极限。
              </p>
            </div>
          </div>

          {/* 编制明细预览 */}
          <div className="rounded-xl border border-[#e8e8e8] overflow-hidden">
            <div className="px-4 py-3 bg-[#fafafa] border-b border-[#e8e8e8] text-xs font-bold text-[#1d1d1f]">编制明细预览</div>
            <div className="p-4 grid grid-cols-2 gap-x-6 text-xs">
              <Row label="计划名称" value={<span className="font-bold">{form.name}</span>} />
              <Row label="响应日期" value={<span className="font-mono">{form.responseDate}</span>} />
              <div className="col-span-2 flex justify-between items-start gap-4 border-b border-[#f2f2f7] py-2">
                <span className="text-[#8e8e93] shrink-0">响应时间段（{form.periods.length} 个）</span>
                <div className="flex flex-wrap gap-1 justify-end min-w-0">
                  {form.periods.map((p, i) => (
                    <span key={i} className="bg-[#e9f8f0] border border-[#b8e6d2] text-[#00B578] font-mono font-bold px-2 py-0.5 rounded-md text-[10px]">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
              <Row label="目标削峰负荷" value={<span className="font-mono font-bold text-[#00B578]">{form.capacity} kW</span>} />
              <Row label="目标执行宿主" value={<span>{siteName}</span>} />
              <div className="col-span-2 flex justify-between items-center gap-4 border-b border-[#f2f2f7] py-2">
                <span className="text-[#8e8e93] shrink-0">补贴单价 / 预估参考收益</span>
                <span className="font-bold text-amber-700 whitespace-nowrap">
                  ￥{parseFloat(form.price || '0').toFixed(2)} 元/kWh
                  <span className="text-[10px] text-[#8e8e93] font-normal ml-2">预计得 ￥{estRevenue.toFixed(2)}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </DrModal>
  );
};

const Row: React.FC<{ label: string; value: React.ReactNode; title?: string }> = ({ label, value, title }) => (
  <div className="flex justify-between items-center gap-3 border-b border-[#f2f2f7] h-[28px] leading-5">
    <span className="text-[#8e8e93] shrink-0">{label}</span>
    <span className="min-w-0 text-right truncate" title={title}>
      {value}
    </span>
  </div>
);

/* ==========================================================================
   2. 计划详情 + 负荷曲线
   ========================================================================== */

export const PlanDetailModal: React.FC<{ plan: DrPlan; onClose: () => void }> = ({ plan, onClose }) => {
  const periods = splitPeriods(plan.responsePeriod);
  const isPending = plan.status === '待执行';

  return (
    <DrModal
      title="需求响应计划详情 & 负荷核算曲线"
      onClose={onClose}
      width="max-w-4xl"
      className="!max-h-[94vh]"
      icon={<FileText className="w-4 h-4 text-[#00B578]" />}
      footer={
        <button onClick={onClose} className={BTN_PRIMARY}>
          我知道了
        </button>
      }
    >
      {/* 上：两张信息卡并排，行数相同（各 5 行），行高统一，分隔线逐行对齐；窄屏自动回到上下排 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <div className="rounded-xl bg-[#fafafa] border border-[#e8e8e8] px-3.5 pt-2.5 pb-1">
          <h4 className="text-xs font-bold text-[#1d1d1f] border-b border-[#e8e8e8] pb-1.5 leading-5">计划明细规格</h4>
          <Row label="计划名称" title={plan.name} value={<span className="font-bold">{plan.name}</span>} />
          <Row label="计划形式" value={<Tag cls={PLAN_TYPE_CLS[plan.type]}>{plan.type}</Tag>} />
          <Row label="响应日期" value={<span className="font-mono">{plan.responseDate}</span>} />
          <div className="flex justify-between items-center gap-3 border-b border-[#f2f2f7] h-[28px] leading-5" title={periods.join('、')}>
            <span className="text-[#8e8e93] shrink-0">响应时段</span>
            <div className="flex gap-1 justify-end min-w-0 overflow-x-auto">
              {periods.map((p, i) => (
                <span key={i} className="bg-white border border-[#e8e8e8] text-[#595959] px-1.5 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap shrink-0">
                  {p}
                </span>
              ))}
            </div>
          </div>
          <Row label="目标削减负荷" value={<span className="font-mono font-bold text-[#00B578]">{plan.targetCapacity} kW</span>} />
        </div>

        <div className="rounded-xl bg-[#fafafa] border border-[#e8e8e8] px-3.5 pt-2.5 pb-1">
          <h4 className="text-xs font-bold text-[#1d1d1f] border-b border-[#e8e8e8] pb-1.5 leading-5">执行结果核算</h4>
          <Row label="基线平均负荷" value={<span className="font-mono">{plan.baselineAvgLoad ? `${plan.baselineAvgLoad} kW` : '--'}</span>} />
          <Row label="实际响应负荷" value={<span className="font-mono font-bold text-[#00B578]">{plan.actualCapacity ? `${plan.actualCapacity} kW` : '--'}</span>} />
          <Row label="响应效率" value={<span className="font-mono font-bold text-indigo-600">{plan.efficiency ? `${plan.efficiency.toFixed(1)}%` : '--'}</span>} />
          <Row label="参考补贴结余" value={<span className="font-mono font-bold text-amber-700">{plan.profit ? `￥${plan.profit.toFixed(2)}` : '--'}</span>} />
          <Row label="电表户号" value={<span className="font-mono">{plan.meterNo || '手动暂无绑定'}</span>} />
        </div>
      </div>

      {/* 下：负荷曲线，横跨全宽 */}
      <div className="mt-4 rounded-xl border border-[#e8e8e8] bg-white px-4 pt-2.5 pb-1.5">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
          <span className="text-xs font-bold text-[#1d1d1f]">负荷调度及基线对比曲线（15 分钟粒度）</span>
          {isPending && <span className="text-[10px] text-amber-600 font-bold animate-pulse">「预估曲线：待次日执行统计」</span>}
        </div>
        <div className="flex items-center gap-4 mb-1 text-[10px] text-[#6e6e73]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-slate-400 inline-block rounded" />
            基线负荷曲线
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#00B578] inline-block rounded" />
            实际调频负荷
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 border-t border-dashed border-rose-400 inline-block" />
            响应目标电网峰值
          </span>
        </div>

        {/* 用当前原型的浅色底替代源项目的深色底。按宽度等比缩放，不拉伸 */}
        <svg viewBox="0 12 500 138" className="w-full h-auto max-h-[150px] mx-auto">
          {[20, 60, 100].map((y) => (
            <line key={y} x1="40" y1={y} x2="480" y2={y} stroke="#e8e8e8" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          <line x1="240" y1="100" x2="340" y2="100" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="3,3" vectorEffect="non-scaling-stroke" />
          <path d="M 40 110 Q 100 80 150 70 T 250 50 T 320 60 T 400 90 T 480 120" fill="none" stroke="#94a3b8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path d="M 40 110 Q 100 81 150 72 T 240 76 L 250 110 L 330 110 L 340 74 T 400 91 T 480 121" fill="none" stroke="#00B578" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />

          <text x="40" y="145" fill="#8e8e93" fontSize="8" textAnchor="middle">00:00</text>
          <text x="140" y="145" fill="#8e8e93" fontSize="8" textAnchor="middle">08:00</text>
          <text x="240" y="145" fill="#00B578" fontSize="8" textAnchor="middle" fontWeight="bold">14:00 (开始)</text>
          <text x="340" y="145" fill="#00B578" fontSize="8" textAnchor="middle" fontWeight="bold">16:00 (结束)</text>
          <text x="430" y="145" fill="#8e8e93" fontSize="8" textAnchor="middle">20:00</text>
          <text x="480" y="145" fill="#8e8e93" fontSize="8" textAnchor="middle">24:00</text>
          <text x="32" y="24" fill="#8e8e93" fontSize="8" textAnchor="end">500kW</text>
          <text x="32" y="64" fill="#8e8e93" fontSize="8" textAnchor="end">300kW</text>
          <text x="32" y="104" fill="#8e8e93" fontSize="8" textAnchor="end">100kW</text>
        </svg>
      </div>
    </DrModal>
  );
};

/* ==========================================================================
   3. VPP 邀约处理（分段报价报量 / 拒绝）
   ========================================================================== */

export interface IntervalDecl {
  timeslot: string;
  capacity: string;
  price: string;
  /** 该时段申报上限 kW */
  maxCapacity: number;
}

interface VppActionProps {
  vpp: VppInvitation;
  intervals: IntervalDecl[];
  setIntervals: React.Dispatch<React.SetStateAction<IntervalDecl[]>>;
  siteName: string;
  siteMeterNo: string;
  onClose: () => void;
  onReject: () => void;
  onConfirm: () => void;
}

export const VppActionModal: React.FC<VppActionProps> = ({
  vpp,
  intervals,
  setIntervals,
  siteName,
  siteMeterNo,
  onClose,
  onReject,
  onConfirm,
}) => {
  const currentSum = intervals.reduce((s, it) => s + parseFloat(it.capacity || '0'), 0);
  const exceeded = currentSum > vpp.targetCapacity;

  return (
    <DrModal
      title="处理需求响应邀约（报价报量 / 拒绝）"
      subtitle={vpp.planName}
      onClose={onClose}
      width="max-w-2xl"
      icon={<CheckCircle2 className="w-4 h-4 text-[#00B578]" />}
      footer={
        <>
          <button onClick={onClose} className={BTN_SECONDARY}>
            取消
          </button>
          <button onClick={onReject} className={BTN_DANGER}>
            拒绝该邀约
          </button>
          <button onClick={onConfirm} className={BTN_PRIMARY}>
            确认参与响应
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* 摘要 */}
        <div className="flex justify-between items-center px-3 py-2.5 rounded-lg bg-[#fafafa] border border-[#e8e8e8] text-xs gap-4">
          <span className="whitespace-nowrap">
            <span className="text-[#8e8e93]">响应日期：</span>
            <span className="font-bold text-[#1d1d1f]">{vpp.responseDate}</span>
          </span>
          <span className="whitespace-nowrap">
            <span className="text-[#8e8e93]">站点：</span>
            <span className="font-bold text-[#1d1d1f]">{siteName}</span>
          </span>
          <span className="whitespace-nowrap">
            <span className="text-[#8e8e93]">电表户号：</span>
            <span className={`font-mono font-bold ${siteMeterNo ? 'text-indigo-600' : 'text-rose-600'}`}>
              {siteMeterNo || '【未配置】'}
            </span>
          </span>
        </div>

        <div className="flex justify-between items-center text-xs">
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-[#6e6e73]">总响应容量上限：</span>
            <span className="font-mono font-bold text-[#00B578] text-sm">{vpp.targetCapacity.toFixed(2)} kW</span>
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-[#6e6e73]">最高限价：</span>
            <span className="font-mono font-bold text-amber-700 text-sm">￥{vpp.subsidyPrice.toFixed(2)} / kWh</span>
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-[#1d1d1f] font-bold">当前总报量：</span>
            <span className={`font-mono font-bold text-sm ${exceeded ? 'text-rose-600 animate-pulse' : 'text-[#00B578]'}`}>
              {currentSum.toFixed(2)} / {vpp.targetCapacity.toFixed(2)} kW
            </span>
          </span>
        </div>

        {/* 分段表 */}
        <div className="rounded-lg border border-[#e8e8e8] overflow-hidden max-h-[320px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#fafafa]">
              <tr className="text-[11px] font-medium text-[#595959] border-b border-[#e8e8e8]">
                <th className="py-2.5 px-3 text-center w-1/4">时间段</th>
                <th className="py-2.5 px-3 text-center w-3/8">申报量 (kW)</th>
                <th className="py-2.5 px-3 text-center w-3/8">申报价格 (元/kWh)</th>
              </tr>
            </thead>
            <tbody>
              {intervals.map((item) => {
                const capOver = parseFloat(item.capacity) > item.maxCapacity;
                const prcOver = parseFloat(item.price) > vpp.subsidyPrice;
                return (
                  <tr key={item.timeslot} className="border-b border-[#f2f2f7] last:border-b-0 hover:bg-[#f5f7fa]">
                    <td className="py-2 px-3 text-center font-mono font-bold text-[#8e8e93] text-[11px] bg-[#fafafa]/60">
                      {displayTimeslot(item.timeslot)}
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex flex-col gap-1">
                        <input
                          type="number"
                          value={item.capacity}
                          onChange={(e) => setIntervals((prev) => prev.map((d) => (d.timeslot === item.timeslot ? { ...d, capacity: e.target.value } : d)))}
                          className={
                            INPUT_MONO +
                            ' py-1.5 ' +
                            (capOver
                              ? 'border-rose-300 text-rose-600 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
                              : '')
                          }
                          placeholder="请输入报量"
                        />
                        <div className="flex justify-between px-0.5 text-[9.5px]">
                          <span className="text-[#8e8e93]">申报上限</span>
                          <span className={`font-mono font-bold ${capOver ? 'text-rose-600' : 'text-[#6e6e73]'}`}>{item.maxCapacity.toFixed(2)} kW</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex flex-col gap-1">
                        <input
                          type="number"
                          step="0.01"
                          value={item.price}
                          onChange={(e) => setIntervals((prev) => prev.map((d) => (d.timeslot === item.timeslot ? { ...d, price: e.target.value } : d)))}
                          className={
                            INPUT_MONO +
                            ' py-1.5 ' +
                            (prcOver
                              ? 'border-rose-300 text-rose-600 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
                              : '')
                          }
                          placeholder="请输入报价"
                        />
                        <div className="flex justify-between px-0.5 text-[9.5px]">
                          <span className="text-[#8e8e93]">最高限价</span>
                          <span className="font-mono font-bold text-[#6e6e73]">￥{vpp.subsidyPrice.toFixed(2)}</span>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DrModal>
  );
};

/* ==========================================================================
   4. 多时段明细
   ========================================================================== */

export const PeriodsModal: React.FC<{
  id: string;
  planName: string;
  date: string;
  periods: string[];
  onClose: () => void;
}> = ({ id, planName, date, periods, onClose }) => (
  <DrModal
    title="邀约响应时段明细"
    onClose={onClose}
    width="max-w-md"
    icon={<Clock className="w-4 h-4 text-[#00B578]" />}
    footer={
      <button onClick={onClose} className={BTN_PRIMARY}>
        关闭
      </button>
    }
  >
    <div className="space-y-4">
      <div className="rounded-lg bg-[#fafafa] border border-[#e8e8e8] p-3 space-y-2">
        <Row label="邀约 ID" value={<span className="font-mono font-bold">{id}</span>} />
        <Row label="计划名称" value={<span className="font-bold text-right max-w-[260px] truncate" title={planName}>{planName}</span>} />
        <Row label="响应日期" value={<span className="font-mono font-bold">{date}</span>} />
      </div>
      <div className="space-y-2">
        <span className="text-xs font-bold text-[#1d1d1f] block">所有响应时段（{periods.length} 个）</span>
        <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
          {periods.map((p, i) => (
            <div
              key={i}
              className="bg-[#e9f8f0]/60 border border-[#b8e6d2] hover:border-[#00B578] rounded-lg py-2 px-3 font-mono text-center text-xs font-bold text-[#1d1d1f] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Clock className="w-3.5 h-3.5 text-[#00B578] shrink-0" />
              <span>{p}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  </DrModal>
);

/** 「模拟回调成功」按钮图标，供主页面复用 */
export const CallbackIcon: React.FC = () => <RefreshCw className="w-3 h-3 animate-spin" />;
