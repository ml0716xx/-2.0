/** 公共组件共享的原子样式片段，全部基于 --ds-* 变量 */

/** 控件基础：高度 32px、圆角 6px、1px 边框、13px 正文、150ms 过渡 */
export const DS_CONTROL =
  'inline-flex items-center h-[var(--ds-control-height)] px-3 rounded-ds-control border border-ds-border-2 ' +
  'bg-ds-surface text-ds-body text-ds-text transition-colors duration-150 ' +
  'placeholder:text-ds-disabled ' +
  'hover:border-ds-border-strong ' +
  'focus:outline-none focus:border-ds-primary focus:ring-2 focus:ring-[var(--ds-focus-ring)] ' +
  'disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:border-ds-border-2';

export const DS_CONTROL_SM = 'h-[var(--ds-control-height-sm)] px-2 text-ds-secondary';
export const DS_CONTROL_LG = 'h-[var(--ds-control-height-lg)] px-4';

/** 卡片基础：12px 圆角、1px 细边、极淡阴影 */
export const DS_CARD =
  'rounded-ds-card border border-ds-border bg-ds-surface shadow-ds-1';

/** 表格基础 */
export const DS_TABLE_HEAD = 'bg-ds-subtle border-b border-ds-border';
export const DS_TH =
  'py-2.5 px-3 text-ds-label text-ds-text-2 text-left whitespace-nowrap font-medium';
export const DS_TD =
  'py-2 px-3 text-ds-body text-ds-text whitespace-nowrap border-b border-ds-border';
export const DS_TD_NUM = DS_TD + ' text-right font-mono font-semibold tabular-nums';
export const DS_TR = 'transition-colors hover:bg-ds-hover';

/** 语义色映射：状态标签共用 */
export type DSTone = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export const DS_TONE_CLS: Record<DSTone, string> = {
  primary: 'bg-ds-primary-soft text-ds-primary-text border-[var(--ds-primary-border)]',
  secondary: 'bg-ds-secondary-soft text-ds-secondary-text border-[var(--ds-secondary-border)]',
  success: 'bg-ds-success-soft text-ds-success-text border-[var(--ds-primary-border)]',
  warning: 'bg-ds-warning-soft text-ds-warning-text border-[var(--ds-warning-border)]',
  danger: 'bg-ds-danger-soft text-ds-danger-text border-[var(--ds-danger-border)]',
  info: 'bg-ds-info-soft text-ds-info-text border-[var(--ds-info-border)]',
  neutral: 'bg-ds-subtle text-ds-text-2 border-ds-border',
};

export const cx = (...parts: Array<string | false | null | undefined>): string =>
  parts.filter(Boolean).join(' ');
