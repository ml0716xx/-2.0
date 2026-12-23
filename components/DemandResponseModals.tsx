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
import { AlertTriangle, Info, FileText, Clock, CheckCircle2, RefreshCw } from 'lucide-react';
import { DrPlan, DrPlanType, VppInvitation, PLAN_STATUS_CLS, PLAN_TYPE_CLS } from './demandResponseData';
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
  toast,
}) => {
  const estRevenue = useMemo(() => {
    const cap = parseFloat(form.capacity || '0');
    const prc = parseFloat(form.price || '0');
    const hrs = periodHours(form.periods.join(', ')) || 2;
    return cap * prc * hrs;
  }, [form.capacity, form.price, form.periods]);

  const patch = (p: Partial<PlanFormState>) => setForm((f) => ({ ...f, ...p }));

  /** 一条计划只对应一个时段：起止任一变化，periods 同步为单段 */
  const patchTime = (next: Partial<Pick<PlanFormState, 'startTime' | 'endTime'>>) =>
    setForm((f) => {
      const startTime = next.startTime ?? f.startTime;
      const endTime = next.endTime ?? f.endTime;
      const valid = startTime && endTime && startTime < endTime;
      return { ...f, ...next, periods: valid ? [`${startTime}-${endTime}`] : [], error: '' };
    });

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
              {i > 0 && <div className={`w-24 h-0.5 mx-3 rounded-ds-tag ${form.step >= s.n ? 'bg-[var(--ds-primary)]' : 'bg-[var(--ds-bg-subtle)]'}`} />}
              <div className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-ds-pill flex items-center justify-center text-ds-secondary font-semibold ${
                    active ? 'bg-[var(--ds-primary)] text-white' : 'bg-[var(--ds-bg-subtle)] text-[var(--ds-text-tertiary)]'
                  }`}
                >
                  {s.n}
                </span>
                <span className={`text-ds-secondary font-semibold ${active ? 'text-[var(--ds-text-primary)]' : 'text-[var(--ds-text-tertiary)]'}`}>{s.label}</span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {!siteHasMeter && (
        <div className="mb-4 px-3 py-2.5 rounded-ds-block bg-ds-warning-soft border border-[var(--ds-warning-border)] text-ds-secondary text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
          当前站点未维护电表户号，手动计划可创建但不会绑定户号；VPP 调度必须先在「站点管理」配置户号。
        </div>
      )}

      {form.step === 1 ? (
        <div className="space-y-3">
          {form.error && (
            <div className="px-3 py-2.5 rounded-ds-block bg-ds-danger-soft border border-[var(--ds-danger-border)] text-ds-secondary text-ds-danger-text flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{form.error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-3">
            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>计划名称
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
                <span className="text-ds-danger-text">*</span>响应类型
              </label>
              <select disabled className={SELECT + ' w-full bg-[var(--ds-bg-subtle)] text-[var(--ds-text-tertiary)] cursor-not-allowed'}>
                <option>约定需求响应</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>邀约日期
              </label>
              <input type="date" value={form.inviteDate} onChange={(e) => patch({ inviteDate: e.target.value })} className={INPUT + ' font-mono'} />
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>响应日期
              </label>
              <input
                type="date"
                value={form.responseDate}
                onChange={(e) => patch({ responseDate: e.target.value })}
                className={INPUT + ' font-mono'}
              />
            </div>

            {/* 响应时段：一条计划只对应一个时段 */}
            <div className="col-span-2 rounded-ds-block border border-[var(--ds-border-subtle)] bg-[var(--ds-bg-subtle)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <label className={LABEL}>
                  <span className="text-ds-danger-text">*</span>响应时段
                  <span className="text-[var(--ds-text-tertiary)] font-normal ml-1">（一条计划对应一个连续时段）</span>
                </label>
              </div>

              <div className="flex items-center gap-2 bg-ds-surface rounded-ds-block border border-[var(--ds-border-subtle)] p-2">
                <span className="text-ds-secondary text-[var(--ds-text-tertiary)] shrink-0">开始</span>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => patchTime({ startTime: e.target.value })}
                  className={INPUT + ' !w-32 shrink-0 font-mono text-center py-1.5'}
                />
                <span className="text-ds-secondary text-[var(--ds-text-tertiary)] shrink-0">至</span>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => patchTime({ endTime: e.target.value })}
                  className={INPUT + ' !w-32 shrink-0 font-mono text-center py-1.5'}
                />
                <span className="ml-auto text-ds-caption text-[var(--ds-primary-text)] font-mono font-semibold shrink-0">
                  {form.startTime && form.endTime && form.startTime < form.endTime
                    ? `共 ${(((Number(form.endTime.slice(0, 2)) * 60 + Number(form.endTime.slice(3))) - (Number(form.startTime.slice(0, 2)) * 60 + Number(form.startTime.slice(3)))) / 60).toFixed(2)} h`
                    : '结束需晚于开始'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>目标响应容量 (kW)
              </label>
              <input
                type="number"
                value={form.capacity}
                onChange={(e) => patch({ capacity: e.target.value })}
                placeholder="请输入目标响应容量"
                className={INPUT + ' font-mono font-semibold'}
              />
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>补贴价格 (元/kWh)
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
          <div className="rounded-ds-card bg-ds-warning-soft border border-[var(--ds-warning-border)] p-4 flex gap-3 text-amber-900">
            <Info className="w-5 h-5 text-ds-warning-text shrink-0 mt-0.5" />
            <div>
              <h4 className="text-ds-secondary font-semibold">EMS 策略发布安全性约束与核发声明</h4>
              <p className="text-ds-secondary text-[var(--ds-text-secondary)] mt-1.5 leading-relaxed">
                自主新增削峰需求响应策略在执行期间将以「最高级别」发布至站点储能系统，在 {form.responseDate} 的{' '}
                {form.periods.join('、')} 时段内对负荷做出物理压制，请确保该期间储能设备拥有充足的放电 SOC，并在负荷平移前仔细比对物理极限。
              </p>
            </div>
          </div>

          {/* 编制明细预览 */}
          <div className="rounded-ds-card border border-[var(--ds-border-subtle)] overflow-hidden">
            <div className="px-4 py-3 bg-[var(--ds-bg-subtle)] border-b border-[var(--ds-border-subtle)] text-ds-secondary font-semibold text-[var(--ds-text-primary)]">编制明细预览</div>
            <div className="p-4 grid grid-cols-2 gap-x-6 text-ds-secondary">
              <Row label="计划名称" value={<span className="font-semibold">{form.name}</span>} />
              <Row label="响应日期" value={<span className="font-mono">{form.responseDate}</span>} />
              <div className="col-span-2 flex justify-between items-start gap-4 border-b border-[var(--ds-border-subtle)] py-2">
                <span className="text-[var(--ds-text-tertiary)] shrink-0">响应时间段（{form.periods.length} 个）</span>
                <div className="flex flex-wrap gap-1 justify-end min-w-0">
                  {form.periods.map((p, i) => (
                    <span key={i} className="bg-[var(--ds-primary-soft)] border border-[var(--ds-primary-border)] text-[var(--ds-primary-text)] font-mono font-semibold px-2 py-0.5 rounded-ds-control text-ds-caption">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
              <Row label="目标削峰负荷" value={<span className="font-mono font-semibold text-[var(--ds-primary-text)]">{form.capacity} kW</span>} />
              <Row label="目标执行宿主" value={<span>{siteName}</span>} />
              <div className="col-span-2 flex justify-between items-center gap-4 border-b border-[var(--ds-border-subtle)] py-2">
                <span className="text-[var(--ds-text-tertiary)] shrink-0">补贴单价 / 预估参考收益</span>
                <span className="font-semibold text-ds-warning-text whitespace-nowrap">
                  ￥{parseFloat(form.price || '0').toFixed(2)} 元/kWh
                  <span className="text-ds-caption text-[var(--ds-text-tertiary)] font-normal ml-2">预计得 ￥{estRevenue.toFixed(2)}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </DrModal>
  );
};

const Row: React.FC<{ label: React.ReactNode; value: React.ReactNode; title?: string }> = ({ label, value, title }) => (
  <div className="flex justify-between items-center gap-3 border-b border-[var(--ds-border-subtle)] h-[28px] leading-5">
    <span className="text-[var(--ds-text-tertiary)] shrink-0">{label}</span>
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
      icon={<FileText className="w-4 h-4 text-[var(--ds-primary-text)]" />}
      footer={
        <button onClick={onClose} className={BTN_PRIMARY}>
          我知道了
        </button>
      }
    >
      {/* 上：两张信息卡并排，行数相同（各 6 行），行高统一，分隔线逐行对齐；窄屏自动回到上下排 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <div className="rounded-ds-card bg-[var(--ds-bg-subtle)] border border-[var(--ds-border-subtle)] px-3.5 pt-2.5 pb-1">
          <h4 className="text-ds-secondary font-semibold text-[var(--ds-text-primary)] border-b border-[var(--ds-border-subtle)] pb-1.5 leading-5">计划明细规格</h4>
          <Row label="计划名称" title={plan.name} value={<span className="font-semibold">{plan.name}</span>} />
          <Row label="计划形式" value={<Tag cls={PLAN_TYPE_CLS[plan.type]}>{plan.type}</Tag>} />
          <Row label="计划状态" value={<Tag cls={PLAN_STATUS_CLS[plan.status]}>{plan.status}</Tag>} />
          <Row label="响应日期" value={<span className="font-mono">{plan.responseDate}</span>} />
          <div className="flex justify-between items-center gap-3 border-b border-[var(--ds-border-subtle)] h-[28px] leading-5" title={periods.join('、')}>
            <span className="text-[var(--ds-text-tertiary)] shrink-0">响应时段</span>
            <div className="flex gap-1 justify-end min-w-0 overflow-x-auto">
              {periods.map((p, i) => (
                <span key={i} className="bg-ds-surface border border-[var(--ds-border-subtle)] text-[var(--ds-text-secondary)] px-1.5 py-0.5 rounded-ds-tag text-ds-caption font-mono font-semibold whitespace-nowrap shrink-0">
                  {p}
                </span>
              ))}
            </div>
          </div>
          <Row label="目标削减负荷" value={<span className="font-mono font-semibold text-[var(--ds-primary-text)]">{plan.targetCapacity} kW</span>} />
        </div>

        <div className="rounded-ds-card bg-[var(--ds-bg-subtle)] border border-[var(--ds-border-subtle)] px-3.5 pt-2.5 pb-1">
          <h4 className="text-ds-secondary font-semibold text-[var(--ds-text-primary)] border-b border-[var(--ds-border-subtle)] pb-1.5 leading-5">执行结果核算</h4>
          <Row label="基线平均负荷" value={<span className="font-mono">{plan.baselineAvgLoad ? `${plan.baselineAvgLoad} kW` : '--'}</span>} />
          <Row label="实际响应负荷" value={<span className="font-mono font-semibold text-[var(--ds-primary-text)]">{plan.actualCapacity ? `${plan.actualCapacity} kW` : '--'}</span>} />
          <Row label="响应效率" value={<span className="font-mono font-semibold text-ds-secondary-text">{plan.efficiency ? `${plan.efficiency.toFixed(1)}%` : '--'}</span>} />
          <Row label="参考补贴结余" value={<span className="font-mono font-semibold text-ds-warning-text">{plan.profit ? `￥${plan.profit.toFixed(2)}` : '--'}</span>} />
          <Row label={<span title="响应结束后由 VPP 返回的结算收益" className="cursor-help">实际收益</span>} value={<span className="font-mono font-semibold text-[var(--ds-primary-text)]">{plan.actualProfit !== undefined ? `￥${plan.actualProfit.toFixed(2)}` : '--'}</span>} />
          <Row label="电表户号" value={<span className="font-mono">{plan.meterNo || '手动暂无绑定'}</span>} />
        </div>
      </div>

      {/* 下：负荷曲线，横跨全宽 */}
      <div className="mt-4 rounded-ds-card border border-[var(--ds-border-subtle)] bg-ds-surface px-4 pt-2.5 pb-1.5">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">负荷调度及基线对比曲线（15 分钟粒度）</span>
          {isPending && <span className="text-ds-caption text-ds-warning-text font-semibold animate-pulse">「预估曲线：待次日执行统计」</span>}
        </div>
        <div className="flex items-center gap-4 mb-1 text-ds-caption text-[var(--ds-text-secondary)]">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-slate-400 inline-block rounded-ds-tag" />
            基线负荷曲线
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[var(--ds-primary)] inline-block rounded-ds-tag" />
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
            <line key={y} x1="40" y1={y} x2="480" y2={y} stroke="var(--ds-border-subtle)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          <line x1="240" y1="100" x2="340" y2="100" stroke="var(--ds-danger)" strokeWidth="1.5" strokeDasharray="3,3" vectorEffect="non-scaling-stroke" />
          <path d="M 40 110 Q 100 80 150 70 T 250 50 T 320 60 T 400 90 T 480 120" fill="none" stroke="var(--ds-text-tertiary)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <path d="M 40 110 Q 100 81 150 72 T 240 76 L 250 110 L 330 110 L 340 74 T 400 91 T 480 121" fill="none" stroke="var(--ds-primary-border)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />

          <text x="40" y="145" fill="var(--ds-text-tertiary)" fontSize="8" textAnchor="middle">00:00</text>
          <text x="140" y="145" fill="var(--ds-text-tertiary)" fontSize="8" textAnchor="middle">08:00</text>
          <text x="240" y="145" fill="var(--ds-primary)" fontSize="8" textAnchor="middle" fontWeight="bold">14:00 (开始)</text>
          <text x="340" y="145" fill="var(--ds-primary)" fontSize="8" textAnchor="middle" fontWeight="bold">16:00 (结束)</text>
          <text x="430" y="145" fill="var(--ds-text-tertiary)" fontSize="8" textAnchor="middle">20:00</text>
          <text x="480" y="145" fill="var(--ds-text-tertiary)" fontSize="8" textAnchor="middle">24:00</text>
          <text x="32" y="24" fill="var(--ds-text-tertiary)" fontSize="8" textAnchor="end">500kW</text>
          <text x="32" y="64" fill="var(--ds-text-tertiary)" fontSize="8" textAnchor="end">300kW</text>
          <text x="32" y="104" fill="var(--ds-text-tertiary)" fontSize="8" textAnchor="end">100kW</text>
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
      icon={<CheckCircle2 className="w-4 h-4 text-[var(--ds-primary-text)]" />}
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
        <div className="flex justify-between items-center px-3 py-2.5 rounded-ds-block bg-[var(--ds-bg-subtle)] border border-[var(--ds-border-subtle)] text-ds-secondary gap-4">
          <span className="whitespace-nowrap">
            <span className="text-[var(--ds-text-tertiary)]">响应日期：</span>
            <span className="font-semibold text-[var(--ds-text-primary)]">{vpp.responseDate}</span>
          </span>
          <span className="whitespace-nowrap">
            <span className="text-[var(--ds-text-tertiary)]">站点：</span>
            <span className="font-semibold text-[var(--ds-text-primary)]">{siteName}</span>
          </span>
          <span className="whitespace-nowrap">
            <span className="text-[var(--ds-text-tertiary)]">电表户号：</span>
            <span className={`font-mono font-semibold ${siteMeterNo ? 'text-ds-secondary-text' : 'text-ds-danger-text'}`}>
              {siteMeterNo || '【未配置】'}
            </span>
          </span>
        </div>

        <div className="flex justify-between items-center text-ds-secondary">
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-[var(--ds-text-secondary)]">总响应容量上限：</span>
            <span className="font-mono font-semibold text-[var(--ds-primary-text)] text-ds-h3">{vpp.targetCapacity.toFixed(2)} kW</span>
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-[var(--ds-text-secondary)]">最高限价：</span>
            <span className="font-mono font-semibold text-ds-warning-text text-ds-h3">￥{vpp.subsidyPrice.toFixed(2)} / kWh</span>
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-[var(--ds-text-primary)] font-semibold">当前总报量：</span>
            <span className={`font-mono font-semibold text-ds-h3 ${exceeded ? 'text-ds-danger-text animate-pulse' : 'text-[var(--ds-primary-text)]'}`}>
              {currentSum.toFixed(2)} / {vpp.targetCapacity.toFixed(2)} kW
            </span>
          </span>
        </div>

        {/* 分段表 */}
        <div className="rounded-ds-block border border-[var(--ds-border-subtle)] overflow-hidden max-h-[320px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[var(--ds-bg-subtle)]">
              <tr className="text-ds-caption font-medium text-[var(--ds-text-secondary)] border-b border-[var(--ds-border-subtle)]">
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
                  <tr key={item.timeslot} className="border-b border-[var(--ds-border-subtle)] last:border-b-0 hover:bg-[var(--ds-bg-hover)]">
                    <td className="py-2 px-3 text-center font-mono font-semibold text-[var(--ds-text-tertiary)] text-ds-caption bg-[var(--ds-bg-subtle)]/60">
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
                              ? 'border-rose-300 text-ds-danger-text bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
                              : '')
                          }
                          placeholder="请输入报量"
                        />
                        <div className="flex justify-between px-0.5 text-ds-caption">
                          <span className="text-[var(--ds-text-tertiary)]">申报上限</span>
                          <span className={`font-mono font-semibold ${capOver ? 'text-ds-danger-text' : 'text-[var(--ds-text-secondary)]'}`}>{item.maxCapacity.toFixed(2)} kW</span>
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
                              ? 'border-rose-300 text-ds-danger-text bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/15'
                              : '')
                          }
                          placeholder="请输入报价"
                        />
                        <div className="flex justify-between px-0.5 text-ds-caption">
                          <span className="text-[var(--ds-text-tertiary)]">最高限价</span>
                          <span className="font-mono font-semibold text-[var(--ds-text-secondary)]">￥{vpp.subsidyPrice.toFixed(2)}</span>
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
    icon={<Clock className="w-4 h-4 text-[var(--ds-primary-text)]" />}
    footer={
      <button onClick={onClose} className={BTN_PRIMARY}>
        关闭
      </button>
    }
  >
    <div className="space-y-4">
      <div className="rounded-ds-block bg-[var(--ds-bg-subtle)] border border-[var(--ds-border-subtle)] p-3 space-y-2">
        <Row label="邀约 ID" value={<span className="font-mono font-semibold">{id}</span>} />
        <Row label="计划名称" value={<span className="font-semibold text-right max-w-[260px] truncate" title={planName}>{planName}</span>} />
        <Row label="响应日期" value={<span className="font-mono font-semibold">{date}</span>} />
      </div>
      <div className="space-y-2">
        <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)] block">所有响应时段（{periods.length} 个）</span>
        <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
          {periods.map((p, i) => (
            <div
              key={i}
              className="bg-[var(--ds-primary-soft)]/60 border border-[var(--ds-primary-border)] hover:border-[var(--ds-primary-border)] rounded-ds-block py-2 px-3 font-mono text-center text-ds-secondary font-semibold text-[var(--ds-text-primary)] flex items-center justify-center gap-1.5 transition-colors"
            >
              <Clock className="w-3.5 h-3.5 text-[var(--ds-primary-text)] shrink-0" />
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
