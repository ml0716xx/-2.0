import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, AlertTriangle } from 'lucide-react';

type ModeType = 'offGrid' | 'onGrid';
type StepState = 'idle' | 'running' | 'done';
type Phase = 'idle' | 'confirm' | 'running' | 'done';

interface StepDef {
  title: string;
  detail: string;
}

interface ModeMeta {
  name: string;
  desc: string[];
  warning?: string;
  steps: StepDef[];
}

const MODE_META: Record<ModeType, ModeMeta> = {
  offGrid: {
    name: '离网模式',
    desc: [
      '切离网运行模式后，禁止电网合闸，否则损坏储能',
      '独立于电网运行，为设备提供应急电源',
    ],
    warning: '离网运行期间严禁电网侧合闸；如需恢复电网供电，必须先将储能切回并网模式',
    steps: [
      { title: '储能停机状态检测', detail: '确认储能变流器处于停机状态，方可执行模式切换' },
      { title: '储能SOC校验', detail: '校验当前SOC ≥ 20%，满足离网带载需求' },
      { title: '离网模式指令下发', detail: '向储能变流器下发离网运行模式指令，并等待设备ACK' },
      { title: '电网断电状态确认', detail: '确认电网侧已断开，避免并/离网同时带电' },
      { title: '储能开机', detail: '下发开机指令，储能建立离网电压与频率' },
      { title: '离网输出校验', detail: '校验输出电压 380V±5%、频率 50Hz±0.5Hz' },
      { title: '切换结果确认', detail: '汇总校验结果，确认离网切换完成' },
    ],
  },
  onGrid: {
    name: '并网模式',
    desc: ['与电网相连，并网运行，支持多种控制策略'],
    steps: [
      { title: '电网合闸状态确认', detail: '确认电网侧已合闸，线路带电正常' },
      { title: '电网供电校验', detail: '校验电网电压/频率处于并网允许范围' },
      { title: '切换结果确认', detail: '汇总校验结果，确认并网切换完成' },
    ],
  },
};

const STEP_MS = 750;

const ModeManagementPanel: React.FC = () => {
  const [currentMode, setCurrentMode] = useState<ModeType>('onGrid');
  const [selectedMode, setSelectedMode] = useState<ModeType>('onGrid');
  const [phase, setPhase] = useState<Phase>('idle');
  const [stepStates, setStepStates] = useState<StepState[]>(MODE_META.onGrid.steps.map(() => 'idle'));
  const [showToast, setShowToast] = useState(false);

  const targetMeta = MODE_META[selectedMode];
  const isSwitchPending = selectedMode !== currentMode;
  const busy = phase === 'confirm' || phase === 'running';
  const runningIdx = stepStates.indexOf('running');

  const handleSelect = (m: ModeType) => {
    if (busy) return;
    setSelectedMode(m);
    setPhase('idle');
    setStepStates(MODE_META[m].steps.map(() => 'idle'));
  };

  /* 切换执行：逐步点亮 校验中 → 通过，全部完成后落位当前模式 */
  useEffect(() => {
    if (phase !== 'running') return;
    const timers: number[] = [];
    targetMeta.steps.forEach((_, i) => {
      timers.push(
        window.setTimeout(() => {
          setStepStates((prev) => prev.map((s, idx) => (idx === i ? 'running' : s)));
        }, i * STEP_MS)
      );
      timers.push(
        window.setTimeout(() => {
          setStepStates((prev) => prev.map((s, idx) => (idx === i ? 'done' : s)));
        }, (i + 1) * STEP_MS)
      );
    });
    timers.push(
      window.setTimeout(() => {
        setCurrentMode(selectedMode);
        setPhase('done');
        setShowToast(true);
        window.setTimeout(() => setShowToast(false), 3000);
      }, (targetMeta.steps.length + 0.4) * STEP_MS)
    );
    return () => timers.forEach((t) => clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const stepTitleText =
    phase === 'running'
      ? `正在切换至${targetMeta.name}…`
      : phase === 'done' && selectedMode === currentMode
      ? `${targetMeta.name}切换已完成`
      : `${targetMeta.name}切换操作 & 校验步骤`;

  return (
    <div className="flex-1 flex flex-col gap-4 relative min-h-0">
      {/* 模式选择卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl">
        {(['offGrid', 'onGrid'] as ModeType[]).map((m) => {
          const selected = selectedMode === m;
          const isCurrent = currentMode === m;
          return (
            <button
              key={m}
              onClick={() => handleSelect(m)}
              disabled={busy}
              className={`relative text-left rounded-ds-block border p-4 pt-3.5 transition-all duration-200 ${
                busy ? 'cursor-not-allowed'
                  : selected
                  ? 'border-emerald-400 bg-emerald-50/70 shadow-ds-1 cursor-pointer'
                  : 'border-ds-border bg-ds-surface hover:border-[var(--ds-primary-border)] cursor-pointer'
              }`}
            >
              {isCurrent && (
                <span className="absolute -top-2.5 right-3 bg-ds-primary text-white text-ds-caption font-bold px-2 py-0.5 rounded-ds-tag shadow-ds-1">
                  当前模式
                </span>
              )}
              <div className="text-sm font-black text-ds-text-primary mb-1.5">{MODE_META[m].name}</div>
              {MODE_META[m].desc.map((d, i) => (
                <div key={i} className="text-xs text-ds-text-tertiary leading-relaxed">{d}</div>
              ))}
            </button>
          );
        })}
      </div>

      {/* 步骤标题 + 执行进度 */}
      <div className="flex items-center justify-between mt-1">
        <div className="text-sm font-black text-ds-text-primary tracking-tight">{stepTitleText}</div>
        {phase === 'running' && (
          <span className="text-ds-caption font-bold text-ds-primary-text bg-ds-primary-soft border border-[var(--ds-primary-border)] rounded-full px-2.5 py-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-ds-primary animate-pulse" />
            执行中 第{Math.min(runningIdx + 1, targetMeta.steps.length)}/{targetMeta.steps.length} 步
          </span>
        )}
      </div>

      {/* 执行中提示 / 完成结果 */}
      {phase === 'running' && (
        <div className="flex items-center gap-2 rounded-ds-block border border-[var(--ds-info-border)] bg-blue-50/70 px-3 py-2">
          <Loader2 className="w-3.5 h-3.5 text-ds-info-text animate-spin shrink-0" />
          <span className="text-ds-caption text-ds-info-text font-bold">切换执行中，请勿离开本页面或对站点执行其它操作</span>
        </div>
      )}
      {phase === 'done' && selectedMode === currentMode && (
        <div className="flex items-center gap-2 rounded-ds-block border border-[var(--ds-primary-border)] bg-emerald-50/70 px-3 py-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-ds-primary-text shrink-0" />
          <span className="text-ds-caption text-ds-primary-text font-bold">
            {targetMeta.steps.length} 项校验与指令全部通过，站点已切换至{targetMeta.name}运行
          </span>
        </div>
      )}
      {/* 离网模式的常驻安全提示 */}
      {currentMode === 'offGrid' && (
        <div className="flex items-start gap-2 rounded-ds-block border border-[var(--ds-danger-border)] bg-rose-50/70 px-3 py-2 max-w-3xl">
          <AlertTriangle className="w-3.5 h-3.5 text-ds-danger-text shrink-0 mt-0.5" />
          <span className="text-ds-caption text-ds-danger-text font-bold leading-relaxed">{MODE_META.offGrid.warning}</span>
        </div>
      )}

      {/* 校验步骤：横向卡片流 */}
      <div className="flex flex-wrap items-stretch gap-2 max-w-5xl">
        {targetMeta.steps.map((step, i) => {
          const stepNo = i + 1;
          const st = stepStates[i];
          const isLast = stepNo === targetMeta.steps.length;
          return (
            <React.Fragment key={`${selectedMode}-${stepNo}`}>
              <div
                className={`relative border rounded-ds-card px-4 py-3 shadow-ds-1 w-60 transition-colors ${
                  st === 'done'
                    ? 'bg-emerald-50/60 border-[var(--ds-primary-border)]'
                    : st === 'running'
                    ? 'bg-ds-surface border-[var(--ds-primary-border)]'
                    : 'bg-ds-surface border-ds-border'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`w-5 h-5 rounded-full text-white text-ds-caption font-black flex items-center justify-center shrink-0 shadow-ds-1 transition-colors ${
                      st === 'done'
                        ? 'bg-ds-primary'
                        : st === 'running'
                        ? 'bg-ds-primary'
                        : 'bg-ds-border-2'
                    }`}
                  >
                    {st === 'done' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : st === 'running' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      stepNo
                    )}
                  </span>
                  <span className="text-xs font-bold text-ds-text-primary">{step.title}</span>
                </div>
                <div className="text-ds-caption text-ds-text-tertiary leading-relaxed">{step.detail}</div>
                <span
                  className={`absolute top-2.5 right-2.5 text-ds-caption font-bold px-1.5 py-0.5 rounded-ds-tag ${
                    st === 'done'
                      ? 'text-ds-primary-text bg-ds-primary-soft'
                      : st === 'running'
                      ? 'text-ds-info-text bg-ds-info-soft border border-[var(--ds-info-border)]'
                      : 'text-ds-text-tertiary bg-ds-subtle'
                  }`}
                >
                  {st === 'done' ? '通过' : st === 'running' ? '校验中' : '待执行'}
                </span>
              </div>
              {!isLast && (
                <div className="self-center text-ds-disabled shrink-0">
                  <svg width="20" height="12" viewBox="0 0 20 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M0 6 H14 M14 1 L19 6 L14 11" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* 切换按钮（选中非当前模式时出现） */}
      {isSwitchPending && phase === 'idle' && (
        <div className="sticky bottom-4 flex justify-end pr-2 mt-auto">
          <button
            onClick={() => setPhase('confirm')}
            className="bg-ds-primary hover:bg-ds-primary-hover text-white text-xs font-black px-5 py-2.5 rounded-ds-block shadow-ds-2 transition-all"
          >
            切换至{targetMeta.name}
          </button>
        </div>
      )}

      {/* 二次确认弹窗 */}
      {phase === 'confirm' && (
        <div
          className="ds-overlay "
          onClick={() => setPhase('idle')}
        >
          <div
            className="bg-ds-surface rounded-ds-card shadow-ds-2 max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-ds-warning-soft border border-[var(--ds-warning-border)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              </span>
              <h3 className="text-sm font-bold text-ds-text-primary">确认切换至{targetMeta.name}？</h3>
            </div>
            <p className="text-xs text-ds-text-secondary leading-relaxed">
              将按 {targetMeta.steps.length} 个步骤自动执行校验与切换指令，过程中请勿对本站执行其它操作。
            </p>
            {targetMeta.warning && (
              <div className="flex items-start gap-2 rounded-ds-block border border-[var(--ds-danger-border)] bg-ds-danger-soft px-3 py-2.5">
                <AlertTriangle className="w-3.5 h-3.5 text-ds-danger-text shrink-0 mt-0.5" />
                <span className="text-ds-caption text-ds-danger-text font-bold leading-relaxed">{targetMeta.warning}</span>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setPhase('idle')}
                className="px-4 py-2 text-xs font-medium text-ds-text-secondary hover:bg-ds-subtle rounded-ds-block border border-ds-border transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => {
                  setStepStates(targetMeta.steps.map(() => 'idle'));
                  setPhase('running');
                }}
                className="px-5 py-2 text-xs font-bold bg-ds-primary hover:bg-ds-primary-hover text-white rounded-ds-block shadow-ds-1 transition-all cursor-pointer"
              >
                确认切换
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 切换成功 Toast */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[var(--ds-bg-elevated)]/95 text-white px-5 py-3 rounded-ds-card shadow-ds-2 flex items-center gap-3 text-xs font-bold border border-[var(--ds-text-primary)] animate-in fade-in slide-in-from-bottom-5 backdrop-blur-xs">
          <span className="w-2 h-2 rounded-full bg-ds-primary animate-pulse shrink-0" />
          已切换至{MODE_META[currentMode].name}，模式切换指令执行完成
        </div>
      )}
    </div>
  );
};

export default ModeManagementPanel;
