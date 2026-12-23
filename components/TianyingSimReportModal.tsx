/* ==========================================================================
   《天盈 AI 站点策略&收益体检报告》· 网页端弹窗
   --------------------------------------------------------------------------
   用户旅程位置：售前推广阶段（潜在客户 / 未开通）
   触达方式：Web 端自动弹出，支持「本月不再提示」
   目标动作：读完体检结论 → 点击【扫码开通 AI 智能调度】

   正文四段（典型日 → 这个月能多赚多少 → 九项指标 → 体检结论）与运营端
   「推送体检报告」同源，区别在于：本弹窗是客户侧看到的报告正文，不再有章节勾选
   与推送预览，底部换成开通转化 CTA。数字全部取自 tianyingReportData.ts。
   ========================================================================== */

import React, { useState } from 'react';
import {
  X,
  Sparkles,
  TrendingUp,
  Battery,
  ArrowRight,
  CheckCircle2,
  QrCode,
} from 'lucide-react';
import {
  TY_META,
  TY_SIM_DELTA,
  fmt,
  fmtSigned,
} from './tianyingReportData';
import TianyingSimReportBody from './TianyingSimReportBody';

interface TianyingSimReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** 点击【扫码开通 AI 智能调度】 */
  onActivate: () => void;
  /** 勾选「本月不再提示」并关闭时触发 */
  onDismissThisMonth: () => void;
}

const C = {
  green: 'var(--ds-primary)',
  greenDeep: 'var(--ds-primary-text)',
  blue: 'var(--ds-info)',
  amber: 'var(--ds-warning)',
  ink: 'var(--ds-text-primary)',
  slate: 'var(--ds-text-secondary)',
  line: 'var(--ds-bg-subtle)',
  bg: '#F7F9FB',
};

export default function TianyingSimReportModal({
  isOpen,
  onClose,
  onActivate,
  onDismissThisMonth,
}: TianyingSimReportModalProps) {
  const [dontRemind, setDontRemind] = useState(false);

  if (!isOpen) return null;

  const growth = TY_SIM_DELTA.liftPct;
  const storageDiff = TY_SIM_DELTA.storageDiff;

  const handleClose = () => {
    if (dontRemind) onDismissThisMonth();
    onClose();
  };

  /** 开通改由零碳云管家顾问办理，这里只把扫码层顶出来 */
  const handleActivate = () => {
    onActivate();
  };

  return (
    <div className="ds-overlay ">
      <div className="absolute inset-0 bg-[var(--ds-bg-elevated)]/55 backdrop-blur-[2px]" onClick={handleClose} />

      <div className="relative bg-ds-surface rounded-ds-card shadow-ds-2 w-full max-w-[1080px] h-[860px] max-h-[94vh] flex flex-col overflow-hidden border border-[#DCE3EB]">
        {/* ------------------------------ 报告头 ------------------------------ */}
        <div className="relative shrink-0 bg-gradient-to-br from-[#1A2A3A] via-[#1E3A46] to-[#17705A] text-white px-6 py-5">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 rounded-ds-block hover:bg-white/10 text-white/70 transition-colors"
          >
            <X size={18} />
          </button>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-ds-card bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
              <Sparkles size={20} className="text-[#7BE0C0]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold tracking-tight">天盈 AI 站点策略&收益体检报告</h2>
                <span className="px-2 py-0.5 rounded-ds-control bg-[#7BE0C0]/15 border border-[#7BE0C0]/35 text-[#9DECD3] text-ds-caption font-bold">
                  站点策略体检
                </span>
              </div>
              <p className="text-ds-secondary text-white/70 mt-1">
                {TY_META.station} · {TY_META.region} · {TY_META.periodLabel} · {TY_META.version}
              </p>
            </div>
          </div>

          {/* 核心结论条 */}
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="lg:col-span-2 rounded-ds-card bg-white/8 border border-white/15 px-4 py-3">
              <div className="text-ds-caption text-white/60">基于站点历史负荷与光伏数据回算</div>
              <div className="mt-1 flex items-baseline gap-2 flex-wrap">
                <span className="text-ds-display font-black font-mono">
                  +{fmt(TY_SIM_DELTA.net, 0)}
                </span>
                <span className="text-xs text-white/70">元 / 月</span>
                <span className="ml-1 px-2 py-0.5 rounded-ds-control bg-[#7BE0C0]/18 text-[#9DECD3] text-ds-caption font-bold font-mono">
                  提升 {fmt(growth, 1)}%
                </span>
              </div>
            </div>
            <div className="rounded-ds-card bg-white/8 border border-white/15 px-4 py-3 flex flex-col justify-center">
              <div className="text-ds-caption text-white/60">增量主来源</div>
              <div className="mt-1.5 flex items-center gap-2">
                <Battery size={14} className="text-[#9DECD3]" />
                <span className="text-sm font-bold">储能收益</span>
                <span className="font-mono font-black text-[#9DECD3]">
                  {fmtSigned(storageDiff, 0)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------ 正文 ------------------------------ */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-[#F7F9FB] px-6 py-5 space-y-4">
          <TianyingSimReportBody />
        </div>

        {/* ------------------------------ 底部 CTA ------------------------------ */}
        <div className="shrink-0 border-t border-[var(--ds-bg-subtle)] bg-ds-surface px-6 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="min-w-0">
              <label className="flex items-center gap-1.5 cursor-pointer select-none w-fit">
                <input
                  type="checkbox"
                  checked={dontRemind}
                  onChange={e => setDontRemind(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#1E9C7E] cursor-pointer"
                />
                <span className="text-ds-caption text-[var(--ds-text-secondary)]">本月不再提示</span>
              </label>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2.5 rounded-ds-block text-ds-secondary font-bold text-[var(--ds-text-secondary)] hover:bg-[var(--ds-bg-subtle)] transition-colors"
              >
                稍后再说
              </button>
              <button
                type="button"
                onClick={handleActivate}
                className="flex items-center gap-2 px-5 py-2.5 rounded-ds-block text-ds-body font-bold text-white shadow-ds-1 transition-all bg-[var(--ds-primary)] hover:bg-[var(--ds-primary-text)] hover:shadow-ds-2"
              >
                <QrCode size={15} />
                扫码开通 AI 智能调度
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-2.5 text-ds-caption text-[var(--ds-text-tertiary)]">
            <CheckCircle2 size={11} className="text-[var(--ds-primary-text)]" />
            扫码添加顾问，由顾问完成权限配置与开通
            <span className="text-[#D5DBE2]">·</span>
            <TrendingUp size={11} className="text-[var(--ds-info-text)]" />
            开通后按实际增益评估服务价值
          </div>
        </div>
      </div>
    </div>
  );
}
