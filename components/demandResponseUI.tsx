/* ==========================================================================
   需求响应 · 通用小组件
   --------------------------------------------------------------------------
   把源项目里散落的弹窗、toast、确认框统一成当前原型的口径：
     · 弹窗：z-[80] bg-slate-900/50 遮罩 + rounded-2xl 白底
     · 主按钮：#00B578；次按钮：白底 + border-slate-200
     · 表头：bg-[#fafafa] 文字 #595959；行 hover #f5f7fa；分割线 #e8e8e8
   ========================================================================== */

import React, { useEffect } from 'react';
import { X, AlertCircle, CheckCircle2, Info } from 'lucide-react';

/* ------------------------------ 弹窗壳 ------------------------------ */

interface ModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  width?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** 头部图标，默认不显示 */
  icon?: React.ReactNode;
  /** 追加到弹窗外壳的类名，例如需要更高的弹窗时传 max-h-[92vh] */
  className?: string;
}

export const DrModal: React.FC<ModalProps> = ({ title, subtitle, onClose, width = 'max-w-2xl', children, footer, icon, className }) => {
  // Esc 关闭
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] bg-slate-900/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`bg-white rounded-2xl shadow-2xl ${width} w-full max-h-[88vh] flex flex-col overflow-hidden ${className ?? ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#e8e8e8] flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#1d1d1f] leading-tight">{title}</h3>
              {subtitle && <p className="text-[11px] text-[#8e8e93] mt-1">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#8e8e93] hover:text-[#1d1d1f] hover:bg-[#f2f2f7] transition-colors cursor-pointer shrink-0"
            aria-label="关闭"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
        <div className="px-5 py-4 overflow-y-auto flex-1 min-h-0">{children}</div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-[#e8e8e8] bg-[#fafafa] flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------ 按钮 ------------------------------ */

export const BTN_PRIMARY =
  'px-4 py-2 text-xs font-bold text-white bg-[#00B578] hover:bg-[#009b67] rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed';
export const BTN_SECONDARY =
  'px-4 py-2 text-xs font-medium text-[#595959] bg-white hover:bg-[#fafafa] border border-[#d9d9d9] rounded-lg transition-colors cursor-pointer flex items-center gap-1.5';
export const BTN_DANGER =
  'px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors cursor-pointer flex items-center gap-1.5';
export const BTN_LINK = 'text-xs text-[#00B578] hover:text-[#009b67] font-medium cursor-pointer hover:underline disabled:text-slate-300 disabled:no-underline disabled:cursor-not-allowed';

/* ------------------------------ 表单控件 ------------------------------ */

export const INPUT =
  'bg-white border border-[#d9d9d9] rounded-lg px-3 py-2 text-xs text-[#262626] focus:outline-none focus:border-[#00B578] focus:ring-2 focus:ring-[#00B578]/15 transition-colors w-full';
export const INPUT_MONO = INPUT + ' font-mono font-bold text-center';
export const SELECT =
  'bg-white border border-[#d9d9d9] rounded-lg px-3 py-2 text-xs text-[#262626] focus:outline-none focus:border-[#00B578] transition-colors cursor-pointer';
export const LABEL = 'text-xs font-medium text-[#595959] flex items-center gap-1';

/* ------------------------------ 表格 ------------------------------ */

export const TH = 'py-2.5 px-3 text-xs font-medium text-[#595959] whitespace-nowrap';
export const TD = 'py-2.5 px-3 text-xs text-[#262626] whitespace-nowrap';
export const TD_NUM = TD + ' text-right font-mono';
export const TABLE_HEAD = 'bg-[#fafafa] border-b border-[#e8e8e8]';
export const TABLE_ROW = 'border-b border-[#e8e8e8] hover:bg-[#f5f7fa] transition-colors';

/* ------------------------------ Tag ------------------------------ */

export const Tag: React.FC<{ cls: string; children: React.ReactNode; pulse?: boolean }> = ({ cls, children, pulse }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${cls} ${pulse ? 'animate-pulse' : ''}`}>
    {children}
  </span>
);

/* ------------------------------ Toast ------------------------------ */

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  type: ToastType;
  text: string;
}

const TOAST_CLS: Record<ToastType, { box: string; icon: React.ReactNode }> = {
  success: {
    box: 'bg-white border-[#b8e6d2] text-[#1d1d1f]',
    icon: <CheckCircle2 className="w-4 h-4 text-[#00B578]" />,
  },
  error: {
    box: 'bg-white border-rose-200 text-[#1d1d1f]',
    icon: <AlertCircle className="w-4 h-4 text-rose-500" />,
  },
  warning: {
    box: 'bg-white border-amber-200 text-[#1d1d1f]',
    icon: <AlertCircle className="w-4 h-4 text-amber-500" />,
  },
  info: {
    box: 'bg-white border-slate-200 text-[#1d1d1f]',
    icon: <Info className="w-4 h-4 text-[#6e6e73]" />,
  },
};

export const DrToast: React.FC<ToastProps> = ({ type, text }) => {
  const c = TOAST_CLS[type];
  return (
    <div className={`fixed top-4 right-4 z-[90] px-4 py-3 rounded-xl shadow-lg border flex items-start gap-2.5 max-w-md text-xs font-medium ${c.box}`}>
      <span className="shrink-0 mt-0.5">{c.icon}</span>
      <span className="leading-relaxed">{text}</span>
    </div>
  );
};

/* ------------------------------ 确认框 ------------------------------ */

interface ConfirmBoxProps {
  title: string;
  message: string;
  confirmText?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** 替代源项目里的 window.confirm()，和 StrategyRunConfigPage 的冲突确认框同款 */
export const DrConfirm: React.FC<ConfirmBoxProps> = ({ title, message, confirmText = '确认', danger, onCancel, onConfirm }) => (
  <div className="fixed inset-0 z-[80] bg-slate-900/50 flex items-center justify-center p-4" onClick={onCancel}>
    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-2.5">
        <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${danger ? 'bg-rose-50 border-rose-200' : 'bg-amber-50 border-amber-200'}`}>
          <AlertCircle className={`w-5 h-5 ${danger ? 'text-rose-500' : 'text-amber-500'}`} />
        </span>
        <h3 className="text-sm font-bold text-[#1d1d1f]">{title}</h3>
      </div>
      <p className="text-xs text-[#6e6e73] leading-relaxed">{message}</p>
      <div className="flex justify-end gap-2 pt-1">
        <button onClick={onCancel} className={BTN_SECONDARY}>
          取消
        </button>
        <button onClick={onConfirm} className={danger ? BTN_DANGER : BTN_PRIMARY}>
          {confirmText}
        </button>
      </div>
    </div>
  </div>
);

/* ------------------------------ 时段解析工具 ------------------------------ */

/** 把 "09:00-09:30, 10:00-11:00" 拆成 ["09:00-09:30", "10:00-11:00"] */
export const splitPeriods = (period: string): string[] =>
  period
    .split(/[,;\s]+/)
    .map((p) => p.trim())
    .filter(Boolean);

const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};

const fmtMin = (min: number): string => `${Math.floor(min / 60).toString().padStart(2, '0')}:${(min % 60).toString().padStart(2, '0')}`;

/** 两组时段（可各自多段）是否有重叠 */
export const isTimeOverlapping = (a: string, b: string): boolean => {
  try {
    const pa = splitPeriods(a).map((p) => {
      const [s, e] = p.split('-');
      return { start: toMin(s), end: toMin(e) };
    });
    const pb = splitPeriods(b).map((p) => {
      const [s, e] = p.split('-');
      return { start: toMin(s), end: toMin(e) };
    });
    return pa.some((x) => pb.some((y) => x.start < y.end && y.start < x.end));
  } catch {
    return false;
  }
};

/** 把时段切成 15 分钟粒度的小段，用于 VPP 分段报价报量 */
export const generate15MinIntervals = (period: string): string[] => {
  const out: string[] = [];
  for (const part of splitPeriods(period)) {
    const [s, e] = part.split('-');
    let cur = toMin(s);
    const end = toMin(e);
    while (cur + 15 <= end) {
      out.push(`${fmtMin(cur)}-${fmtMin(cur + 15)}`);
      cur += 15;
    }
  }
  return out;
};

/** 时段总时长（小时） */
export const periodHours = (period: string): number =>
  splitPeriods(period).reduce((sum, p) => {
    const [s, e] = p.split('-');
    return sum + (toMin(e) - toMin(s)) / 60;
  }, 0);

/** 表格里 15 分钟段只显示结束时刻：14:00-14:15 → 14:15 */
export const displayTimeslot = (ts: string): string => (ts.includes('-') ? ts.split('-')[1] : ts);
