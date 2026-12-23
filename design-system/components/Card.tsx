import React from 'react';
import { cx, DS_CARD } from './shared';

export interface DSCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'surface' | 'subtle' | 'flat';
  padding?: 'none' | 'sm' | 'md';
}

/** Card · 12px 圆角、1px 细边、仅 1 级阴影；subtle 用于内嵌块 */
export const Card: React.FC<DSCardProps> = ({
  variant = 'surface',
  padding = 'md',
  className,
  children,
  ...rest
}) => (
  <div
    className={cx(
      variant === 'surface' && DS_CARD,
      variant === 'subtle' && 'rounded-ds-block border border-ds-border bg-ds-subtle',
      variant === 'flat' && 'rounded-ds-block bg-ds-subtle',
      padding === 'md' && 'p-[var(--ds-card-padding)]',
      padding === 'sm' && 'p-3',
      className
    )}
    {...rest}
  >
    {children}
  </div>
);

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...rest
}) => (
  <div
    className={cx('flex items-center justify-between gap-3 pb-3 border-b border-ds-border mb-3', className)}
    {...rest}
  >
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  children,
  ...rest
}) => (
  <h3 className={cx('ds-h3', className)} {...rest}>
    {children}
  </h3>
);

export interface DSStatCardProps {
  label: React.ReactNode;
  value: React.ReactNode;
  unit?: React.ReactNode;
  delta?: React.ReactNode;
  note?: React.ReactNode;
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

const VALUE_TONE: Record<NonNullable<DSStatCardProps['tone']>, string> = {
  default: 'text-ds-text',
  primary: 'text-ds-primary-text',
  success: 'text-ds-success-text',
  warning: 'text-ds-warning-text',
  danger: 'text-ds-danger-text',
};

/** StatCard · KPI 指标卡：标签 12px / 数值 24px 等宽 / 可选变化量与说明 */
export const StatCard: React.FC<DSStatCardProps> = ({
  label,
  value,
  unit,
  delta,
  note,
  tone = 'default',
  className,
}) => (
  <Card className={cx('flex flex-col gap-1', className)}>
    <span className="ds-label">{label}</span>
    <div className="flex items-baseline gap-1.5">
      <span className={cx('ds-display ds-numeric', VALUE_TONE[tone])}>{value}</span>
      {unit && <span className="ds-secondary">{unit}</span>}
      {delta && <span className="ds-caption ml-auto text-ds-primary-text">{delta}</span>}
    </div>
    {note && <span className="ds-caption">{note}</span>}
  </Card>
);
