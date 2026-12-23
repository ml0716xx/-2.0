/* ==========================================================================
   需求响应 · 通用小组件
   --------------------------------------------------------------------------
   把源项目里散落的弹窗、toast、确认框统一成当前原型的口径：
     · 弹窗：z-[80] bg-[var(--ds-bg-overlay)] 遮罩 + rounded-ds-card 白底
     · 主按钮：#00B578；次按钮：白底 + border-ds-border
     · 表头：bg-[var(--ds-bg-subtle)] 文字 var(--ds-text-secondary)；行 hover var(--ds-bg-hover)；分割线 var(--ds-border-subtle)
   ========================================================================== */

import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { Modal } from '../design-system/components/Overlay';
import { Badge } from '../design-system/components/Feedback';
import {
  DS_CONTROL, DS_TH, DS_TD, DS_TD_NUM, DS_TABLE_HEAD, DS_TR, DS_TONE_CLS,
} from '../design-system/components/shared';

/* ------------------------------ 弹窗壳（复用公共 Modal） ------------------------------ */

interface ModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  width?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

const WIDTH_MAP: Record<string, 'sm' | 'md' | 'lg' | 'xl'> = {
  'max-w-md': 'sm',
  'max-w-2xl': 'md',
  'max-w-4xl': 'lg',
  'max-w-6xl': 'xl',
};

/** 兼容旧调用签名，实际渲染统一走 design-system 的 Modal */
export const DrModal: React.FC<ModalProps> = ({
  title, subtitle, onClose, width = 'max-w-2xl', children, footer, icon, className,
}) => (
  <Modal
    open
    onClose={onClose}
    title={title}
    subtitle={subtitle}
    icon={icon}
    width={WIDTH_MAP[width] ?? 'md'}
    footer={footer}
    className={className}
  >
    {children}
  </Modal>
);

/* ------------------------------ 按钮样式常量（对齐公共 Button） ------------------------------ */

export const BTN_PRIMARY = 'px-4 py-2 text-ds-secondary font-semibold text-ds-inverse bg-ds-primary hover:bg-ds-primary-hover rounded-ds-control shadow-ds-1 transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-45 disabled:pointer-events-none';
export const BTN_SECONDARY = 'px-4 py-2 text-ds-secondary font-medium text-ds-text-2 bg-ds-surface hover:bg-ds-hover border border-ds-border-2 rounded-ds-control transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-45 disabled:pointer-events-none';
export const BTN_DANGER = 'px-4 py-2 text-ds-secondary font-semibold text-ds-inverse bg-ds-danger hover:bg-ds-danger-hover rounded-ds-control shadow-ds-1 transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-45 disabled:pointer-events-none';
export const BTN_LINK = 'text-ds-secondary text-ds-primary-text hover:underline font-medium cursor-pointer disabled:text-ds-disabled disabled:no-underline disabled:cursor-not-allowed';

/* ------------------------------ 表单控件（对齐公共 Input / Select） ------------------------------ */

export const INPUT = DS_CONTROL + ' w-full py-2';
export const INPUT_MONO = INPUT + ' font-mono font-semibold text-center';
export const SELECT = DS_CONTROL + ' w-full py-2 cursor-pointer';
export const LABEL = 'text-ds-label text-ds-text-2 flex items-center gap-1';

/* ------------------------------ 表格（对齐公共 Table） ------------------------------ */

export const TH = DS_TH;
export const TD = DS_TD;
export const TD_NUM = DS_TD_NUM;
export const TABLE_HEAD = DS_TABLE_HEAD;
export const TABLE_ROW = DS_TR;

/* ------------------------------ Tag（复用公共 Badge） ------------------------------ */

export const Tag: React.FC<{ cls: string; children: React.ReactNode; pulse?: boolean }> = ({ cls, children, pulse }) => (
  <Badge className={cls + (pulse ? ' animate-pulse' : '')}>{children}</Badge>
);

/* ------------------------------ Toast ------------------------------ */

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  type: ToastType;
  text: string;
}

const TOAST_CLS: Record<ToastType, { tone: keyof typeof DS_TONE_CLS; icon: React.ReactNode }> = {
  success: { tone: 'success', icon: <CheckCircle2 className="w-4 h-4 shrink-0" /> },
  error: { tone: 'danger', icon: <AlertCircle className="w-4 h-4 shrink-0" /> },
  warning: { tone: 'warning', icon: <AlertCircle className="w-4 h-4 shrink-0" /> },
  info: { tone: 'info', icon: <Info className="w-4 h-4 shrink-0" /> },
};

export const DrToast: React.FC<ToastProps> = ({ type, text }) => {
  const c = TOAST_CLS[type];
  return (
    <div className={`fixed top-4 right-4 z-[var(--ds-z-toast)] px-4 py-3 rounded-ds-block shadow-ds-2 border flex items-start gap-2.5 max-w-md text-ds-body font-medium ${DS_TONE_CLS[c.tone]}`}>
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

/** 替代源项目里的 window.confirm()，复用公共 Modal */
export const DrConfirm: React.FC<ConfirmBoxProps> = ({ title, message, confirmText = '确认', danger, onCancel, onConfirm }) => (
  <Modal
    open
    onClose={onCancel}
    width="sm"
    title={
      <span className="flex items-center gap-2.5">
        <AlertCircle className={`w-5 h-5 shrink-0 ${danger ? 'text-ds-danger-text' : 'text-ds-warning-text'}`} />
        {title}
      </span>
    }
    footer={
      <>
        <button onClick={onCancel} className={BTN_SECONDARY}>取消</button>
        <button onClick={onConfirm} className={danger ? BTN_DANGER : BTN_PRIMARY}>{confirmText}</button>
      </>
    }
  >
    <p className="text-ds-body text-ds-text-2 leading-relaxed">{message}</p>
  </Modal>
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
