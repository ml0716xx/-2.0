import React, { useState } from 'react';
import { SlidersHorizontal, X, Check, Lock, ShieldCheck } from 'lucide-react';
import type { Lifecycle } from './BusinessReportPage';

/* ==========================================================================
   状态预览（演示用）
   --------------------------------------------------------------------------
   开通改成「扫码由零碳云管家顾问办理」之后，系统内不再有把客户从
   未开通推到正式运行的动作，演示时没法翻到另一态的页面。

   所以补一个纯前端的开关：Header 右侧挂一枚小胶囊，点开选状态，选完即关。
   它只改 App 里的 lifecycle，不碰任何开通逻辑，也不代表真实客户状态 ——
   页面上凡是跟状态相关的模块（状态条、报告口径、策略参数可见性）都会跟着变。
   ========================================================================== */

const STATES: {
  key: Lifecycle;
  label: string;
  short: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bg: string;
  border: string;
}[] = [
  {
    key: 'presale',
    label: '未开通',
    short: '售前',
    desc: '报告走仿真基线口径，AI 策略参数不可见，各页挂开通引导',
    icon: Lock,
    color: 'var(--ds-text-secondary)',
    bg: 'var(--ds-bg-subtle)',
    border: '#E3E8EE',
  },
  {
    key: 'formal',
    label: '正式运行',
    short: '正式',
    desc: '常态化托管，长期累积收益口径，页面不再挂状态条',
    icon: ShieldCheck,
    color: 'var(--ds-primary-text)',
    bg: '#E8F7F1',
    border: 'var(--ds-primary-border)',
  },
];

const LifecyclePreviewPanel: React.FC<{
  lifecycle: Lifecycle;
  onSwitch: (l: Lifecycle) => void;
}> = ({ lifecycle, onSwitch }) => {
  const [open, setOpen] = useState(false);
  const current = STATES.find((s) => s.key === lifecycle) ?? STATES[0];

  const pick = (key: Lifecycle) => {
    onSwitch(key);
    setOpen(false);
  };

  return (
    <>
      {/* 入口挂在 Header 右侧，跟着页面走；一眼能看到当前处于哪一态 */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 h-9 px-2.5 rounded-ds-card border border-ds-border bg-ds-subtle text-ds-caption font-bold text-ds-text-secondary hover:text-ds-text-primary hover:border-ds-border-2 hover:bg-ds-subtle transition-colors"
        title="演示用：切换客户生命周期，查看不同状态下的页面"
      >
        <SlidersHorizontal size={12} className="text-ds-text-tertiary" />
        状态预览
        <span className="flex items-center gap-1 pl-1.5 ml-0.5 border-l border-ds-border">
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: current.color }} />
          {current.label}
        </span>
      </button>

      {open && (
        <div className="ds-overlay ">
          <div className="absolute inset-0 bg-[var(--ds-bg-elevated)]/45 backdrop-blur-[2px]" onClick={() => setOpen(false)} />

          <div className="relative w-full max-w-[420px] bg-ds-surface rounded-ds-card shadow-ds-2 border border-[#DCE3EB] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--ds-bg-subtle)] flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={15} className="text-[var(--ds-primary-text)]" />
                  <h3 className="text-ds-h2 font-bold text-[var(--ds-text-primary)]">状态预览</h3>
                  <span className="px-1.5 py-0.5 rounded-ds-control bg-[var(--ds-bg-subtle)] border border-[#E3E8EE] text-ds-caption font-bold text-[var(--ds-text-tertiary)]">
                    演示用
                  </span>
                </div>
                <p className="mt-1 text-ds-caption text-[var(--ds-text-tertiary)]">
                  手动切换客户生命周期，核对两种状态下的页面形态
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-ds-block text-[var(--ds-text-tertiary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-subtle)] transition-colors shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <div className="px-4 py-3.5 space-y-2">
              {STATES.map((s) => {
                const active = s.key === lifecycle;
                const Icon = s.icon;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => pick(s.key)}
                    className={`w-full text-left rounded-ds-card border px-3.5 py-3 transition-all ${
                      active
                        ? 'border-[var(--ds-primary-border)] bg-[#F1FBF7] shadow-ds-1'
                        : 'border-[var(--ds-bg-subtle)] bg-ds-surface hover:border-[#CFD8E3] hover:bg-[#F9FBFC]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-6 h-6 rounded-ds-block flex items-center justify-center shrink-0"
                        style={{ backgroundColor: s.bg, border: `1px solid ${s.border}` }}
                      >
                        <Icon className="w-3.5 h-3.5" style={{ color: s.color }} />
                      </span>
                      <span
                        className="text-ds-body font-bold"
                        style={{ color: active ? 'var(--ds-primary-text)' : 'var(--ds-text-primary)' }}
                      >
                        {s.label}
                      </span>
                      <span className="text-ds-caption text-[var(--ds-text-tertiary)]">{s.short}</span>
                      {active && (
                        <span className="ml-auto flex items-center gap-1 text-ds-caption font-bold text-[var(--ds-primary-text)]">
                          <Check size={12} />
                          当前
                        </span>
                      )}
                    </div>
                    <p className="mt-1 pl-8 text-ds-caption text-[var(--ds-text-secondary)] leading-relaxed">{s.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="px-5 py-3 border-t border-[var(--ds-bg-subtle)] bg-[#F9FBFC]">
              <p className="text-ds-caption text-[var(--ds-text-tertiary)] leading-relaxed">
                这里的切换只影响预览。真实开通仍走扫码 —— 由零碳云管家顾问在后台配置，页面状态随之自动更新。
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default LifecyclePreviewPanel;
