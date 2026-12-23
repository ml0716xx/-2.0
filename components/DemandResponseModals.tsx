import { Button, Input, Select, TBody, TD, TH, THead, TR, Table } from '../design-system/components';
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
        <Button onClick={() => patch({ step: 1 })} variant="tertiary">
          上一步
        </Button>
      )}
      <Button onClick={onClose} variant="tertiary">
        取消
      </Button>
      <Button onClick={form.step === 1 ? onNext : onSave} variant="primary">
        {form.step === 1 ? '下一步' : '立即创建下发'}
      </Button>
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
              {i > 0 && <div className={`w-24 h-0.5 mx-3 rounded-ds-tag ${form.step >= s.n ?'bg-[var(--ds-primary)]' :'bg-[var(--ds-bg-subtle)]'}`} />}
              <div className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-ds-pill flex items-center justify-center text-ds-secondary font-semibold ${ active ?'bg-[var(--ds-primary)] text-white' :'bg-[var(--ds-bg-subtle)] text-[var(--ds-text-tertiary)]' }`}
                >
                  {s.n}
                </span>
                <span className={`text-ds-secondary font-semibold ${active ?'text-[var(--ds-text-primary)]' :'text-[var(--ds-text-tertiary)]'}`}>{s.label}</span>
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
              <Input
                type="text"
                value={form.name}
                maxLength={8}
                onChange={(e) => patch({ name: e.target.value })}
                placeholder="8 位字，限中英文及数字"
                
              />
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>响应类型
              </label>
              <Select disabled className="w-full bg-[var(--ds-bg-subtle)] text-[var(--ds-text-tertiary)] cursor-not-allowed">
                <option>约定需求响应</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>邀约日期
              </label>
              <Input type="date" value={form.inviteDate} onChange={(e) => patch({ inviteDate: e.target.value })} className="font-mono" />
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>响应日期
              </label>
              <Input
                type="date"
                value={form.responseDate}
                onChange={(e) => patch({ responseDate: e.target.value })}
                className="font-mono"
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
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => patchTime({ startTime: e.target.value })}
                  className="!w-32 shrink-0 font-mono text-center py-1.5"
                />
                <span className="text-ds-secondary text-[var(--ds-text-tertiary)] shrink-0">至</span>
                <Input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => patchTime({ endTime: e.target.value })}
                  className="!w-32 shrink-0 font-mono text-center py-1.5"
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
              <Input
                type="number"
                value={form.capacity}
                onChange={(e) => patch({ capacity: e.target.value })}
                placeholder="请输入目标响应容量"
                className="font-mono font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className={LABEL}>
                <span className="text-ds-danger-text">*</span>补贴价格 (元/kWh)
              </label>
              <Input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => patch({ price: e.target.value })}
                placeholder="请输入补贴单价"
                className="font-mono"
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

const hhmmToMin = (s: string): number => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

/**
 * 1 分钟粒度生成「基线负荷曲线 / 实际负荷曲线 / 目标响应容量」。
 * 目标响应容量 = 基线平均负荷 - 目标削减负荷，作为响应时段内的负荷上限；
 * 实际负荷在响应时段内收敛到该上限以下，并保留轻微上下浮动。
 */
function buildMinuteLoadCurve(plan: DrPlan) {
  const firstPeriod = splitPeriods(plan.responsePeriod)[0] ?? '14:00-16:00';
  const match = firstPeriod.match(/^(\d{2}:\d{2})-(\d{2}:\d{2})$/);
  const [sStr, eStr] = match ? [match[1], match[2]] : ['14:00', '16:00'];
  const start = hhmmToMin(sStr);
  const endRaw = hhmmToMin(eStr);
  const end = endRaw > start ? endRaw : start + 60;
  const pad = 15;
  const from = Math.max(0, start - pad);
  const to = Math.min(24 * 60, end + pad);

  const base = plan.baselineAvgLoad || 200;
  const cap = Math.max(10, base - plan.targetCapacity);
  const actualLevel = plan.avgLoad !== undefined ? Math.min(plan.avgLoad, cap) : cap - Math.max(2, cap * 0.015);

  const baselineAt = (t: number) =>
    base + 18 * Math.sin((t - start) / 90) + 6 * Math.sin(t / 19) + 2 * Math.sin(t * 2.1);

  const actualAt = (t: number) => {
    const b = baselineAt(t);
    if (t < start || t > end) return b;
    const ripple = 2.2 * Math.sin(t * 1.7) + 1.1 * Math.cos(t * 0.8);
    return Math.min(cap - 0.5, actualLevel + ripple);
  };

  const baseline: Array<{ t: number; v: number }> = [];
  const actual: Array<{ t: number; v: number }> = [];
  for (let t = from; t <= to; t += 1) {
    baseline.push({ t, v: baselineAt(t) });
    actual.push({ t, v: actualAt(t) });
  }

  const maxVal = Math.max(...baseline.map((p) => p.v), ...actual.map((p) => p.v));
  const yMin = Math.max(0, Math.floor((cap - 60) / 50) * 50);
  const yMax = Math.ceil((maxVal + 20) / 50) * 50;

  const X0 = 56;
  const X1 = 620;
  const Y0 = 16;
  const Y1 = 148;
  const xOf = (t: number) => X0 + ((t - from) / (to - from)) * (X1 - X0);
  const yOf = (v: number) => Y1 - ((v - yMin) / (yMax - yMin)) * (Y1 - Y0);
  const toPath = (pts: Array<{ t: number; v: number }>) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.t).toFixed(1)} ${yOf(p.v).toFixed(1)}`).join(' ');

  const step = to - from <= 180 ? 30 : 60;
  const tickSet = new Set<number>();
  for (let t = Math.ceil(from / step) * step; t <= to; t += step) tickSet.add(t);
  tickSet.add(start);
  tickSet.add(end);
  const ticks = [...tickSet].sort((a, b) => a - b);
  const fmtTime = (t: number) =>
    `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

  return {
    baselinePath: toPath(baseline),
    actualPath: toPath(actual),
    capY: yOf(cap),
    capLabel: Math.round(cap),
    startX: xOf(start),
    endX: xOf(end),
    X0,
    X1,
    Y0,
    Y1,
    gridVals: [0, 1, 2, 3].map((i) => yMin + ((yMax - yMin) * i) / 3),
    yOf,
    ticks: ticks.map((t) => ({ x: xOf(t), label: fmtTime(t), emphasis: t === start || t === end })),
    pointCount: baseline.length,
  };
}

export const PlanDetailModal: React.FC<{ plan: DrPlan; onClose: () => void }> = ({ plan, onClose }) => {
  const periods = splitPeriods(plan.responsePeriod);
  const isPending = plan.status === '待执行';
  const curve = buildMinuteLoadCurve(plan);

  return (
    <DrModal
      title="需求响应计划详情 & 负荷核算曲线"
      onClose={onClose}
      width="max-w-4xl"
      className="!max-h-[94vh]"
      icon={<FileText className="w-4 h-4 text-[var(--ds-primary-text)]" />}
      footer={
        <Button onClick={onClose} variant="primary">
          我知道了
        </Button>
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
          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">负荷调度及基线对比曲线（1 分钟粒度）</span>
          {isPending && <span className="text-ds-caption text-ds-warning-text font-semibold animate-pulse">「预估曲线：待次日执行统计」</span>}
        </div>
        <div className="flex items-center gap-4 mb-1 text-ds-caption text-[var(--ds-text-secondary)] flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[var(--ds-text-tertiary)] inline-block rounded-ds-tag" />
            基线负荷曲线
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[var(--ds-primary)] inline-block rounded-ds-tag" />
            实际负荷曲线
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 border-t border-dashed border-[var(--ds-danger)] inline-block" />
            目标响应容量（{curve.capLabel} kW）
          </span>
        </div>

        <svg viewBox="0 0 640 178" className="w-full h-auto max-h-[180px] mx-auto">
          {curve.gridVals.map((v) => (
            <g key={v}>
              <line
                x1={curve.X0} y1={curve.yOf(v)} x2={curve.X1} y2={curve.yOf(v)}
                stroke="var(--ds-border-subtle)" strokeWidth="1" vectorEffect="non-scaling-stroke"
              />
              <text x={curve.X0 - 6} y={curve.yOf(v) + 3} fill="var(--ds-text-tertiary)" fontSize="8" textAnchor="end">
                {Math.round(v)} kW
              </text>
            </g>
          ))}
          <line x1={curve.startX} y1={curve.Y0} x2={curve.startX} y2={curve.Y1} stroke="var(--ds-primary-border)" strokeWidth="1" strokeDasharray="2,3" vectorEffect="non-scaling-stroke" />
          <line x1={curve.endX} y1={curve.Y0} x2={curve.endX} y2={curve.Y1} stroke="var(--ds-primary-border)" strokeWidth="1" strokeDasharray="2,3" vectorEffect="non-scaling-stroke" />
          <line
            x1={curve.X0} y1={curve.capY} x2={curve.X1} y2={curve.capY}
            stroke="var(--ds-danger)" strokeWidth="1.5" strokeDasharray="4,3" vectorEffect="non-scaling-stroke"
          />
          <path d={curve.baselinePath} fill="none" stroke="var(--ds-text-tertiary)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <path d={curve.actualPath} fill="none" stroke="var(--ds-primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          {curve.ticks.map((tick) => (
            <text
              key={tick.label + tick.x.toFixed(1)}
              x={tick.x} y="166"
              fill={tick.emphasis ? 'var(--ds-primary-text)' : 'var(--ds-text-tertiary)'}
              fontSize="8"
              fontWeight={tick.emphasis ? 'bold' : 'normal'}
              textAnchor="middle"
            >
              {tick.label}
            </text>
          ))}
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
          <Button onClick={onClose} variant="tertiary">
            取消
          </Button>
          <Button onClick={onReject} variant="destructive">
            拒绝该邀约
          </Button>
          <Button onClick={onConfirm} variant="primary">
            确认参与响应
          </Button>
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
            <span className={`font-mono font-semibold ${siteMeterNo ?'text-ds-secondary-text' :'text-ds-danger-text'}`}>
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
            <span className={`font-mono font-semibold text-ds-h3 ${exceeded ?'text-ds-danger-text animate-pulse' :'text-[var(--ds-primary-text)]'}`}>
              {currentSum.toFixed(2)} / {vpp.targetCapacity.toFixed(2)} kW
            </span>
          </span>
        </div>

        {/* 分段表 */}
        <div className="rounded-ds-block border border-[var(--ds-border-subtle)] overflow-hidden max-h-[320px] overflow-y-auto">
          <Table className="w-full text-left border-collapse">
            <THead className="sticky top-0 bg-[var(--ds-bg-subtle)]">
              <TR className="text-ds-caption font-medium text-[var(--ds-text-secondary)] border-b border-[var(--ds-border-subtle)]">
                <TH className="text-center w-1/4">时间段</TH>
                <TH className="text-center w-3/8">申报量 (kW)</TH>
                <TH className="text-center w-3/8">申报价格 (元/kWh)</TH>
              </TR>
            </THead>
            <TBody>
              {intervals.map((item) => {
                const capOver = parseFloat(item.capacity) > item.maxCapacity;
                const prcOver = parseFloat(item.price) > vpp.subsidyPrice;
                return (
                  <TR key={item.timeslot} className="border-b border-[var(--ds-border-subtle)] last:border-b-0 hover:bg-[var(--ds-bg-hover)]">
                    <TD className="text-center font-mono font-semibold text-[var(--ds-text-tertiary)] text-ds-caption bg-[var(--ds-bg-subtle)]/60">
                      {displayTimeslot(item.timeslot)}
                    </TD>
                    <TD>
                      <div className="flex flex-col gap-1">
                        <Input
                          type="number"
                          value={item.capacity}
                          onChange={(e) => setIntervals((prev) => prev.map((d) => (d.timeslot === item.timeslot ? { ...d, capacity: e.target.value } : d)))}
                          className={'font-mono font-semibold text-center' + (capOver ? ' !text-ds-danger-text' : '')}
                          placeholder="请输入报量"
                        />
                        <div className="flex justify-between px-0.5 text-ds-caption">
                          <span className="text-[var(--ds-text-tertiary)]">申报上限</span>
                          <span className={`font-mono font-semibold ${capOver ?'text-ds-danger-text' :'text-[var(--ds-text-secondary)]'}`}>{item.maxCapacity.toFixed(2)} kW</span>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <div className="flex flex-col gap-1">
                        <Input
                          type="number"
                          step="0.01"
                          value={item.price}
                          onChange={(e) => setIntervals((prev) => prev.map((d) => (d.timeslot === item.timeslot ? { ...d, price: e.target.value } : d)))}
                          className={'font-mono font-semibold text-center' + (prcOver ? ' !text-ds-danger-text' : '')}
                          placeholder="请输入报价"
                        />
                        <div className="flex justify-between px-0.5 text-ds-caption">
                          <span className="text-[var(--ds-text-tertiary)]">最高限价</span>
                          <span className="font-mono font-semibold text-[var(--ds-text-secondary)]">￥{vpp.subsidyPrice.toFixed(2)}</span>
                        </div>
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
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
      <Button onClick={onClose} variant="primary">
        关闭
      </Button>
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
