import React from 'react';
import { Loader2 } from 'lucide-react';
import { cx, DS_CONTROL_SM, DS_CONTROL_LG } from './shared';

export type DSButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'ghost';
export type DSButtonSize = 'sm' | 'md' | 'lg';

export interface DSButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: DSButtonVariant;
  size?: DSButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  iconOnly?: boolean;
}

const VARIANT_CLS: Record<DSButtonVariant, string> = {
  primary:
    'bg-ds-primary border-ds-primary text-ds-text-inverse font-medium ' +
    'hover:bg-ds-primary-hover hover:border-ds-primary-hover ' +
    'active:bg-ds-primary-active active:border-ds-primary-active',
  secondary:
    'bg-ds-primary-soft border-[var(--ds-primary-border)] text-ds-primary-text font-medium ' +
    'hover:bg-[var(--ds-primary-soft)] hover:border-ds-primary ' +
    'active:bg-ds-primary-border',
  tertiary:
    'bg-ds-surface border-ds-border-2 text-ds-text font-medium ' +
    'hover:bg-ds-hover hover:border-ds-border-strong ' +
    'active:bg-ds-active',
  destructive:
    'bg-ds-danger border-ds-danger text-ds-text-inverse font-medium ' +
    'hover:bg-ds-danger-hover hover:border-ds-danger-hover',
  ghost:
    'bg-transparent border-transparent text-ds-text-2 ' +
    'hover:bg-ds-hover hover:text-ds-text ' +
    'active:bg-ds-active',
};

const SIZE_CLS: Record<DSButtonSize, string> = {
  sm: cx(DS_CONTROL_SM, 'gap-1'),
  md: 'gap-1.5',
  lg: cx(DS_CONTROL_LG, 'gap-2'),
};

/**
 * Button · 6 态完整
 * default / hover / active / focus(全局 :focus-visible + focus:ring) / disabled / loading
 * loading 时自动禁用并显示旋转图标，保留原宽度避免布局跳动。
 */
export const Button: React.FC<DSButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconOnly = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}) => {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cx(
        'inline-flex items-center justify-center shrink-0 h-[var(--ds-control-height)] px-3',
        'rounded-ds-control border text-ds-body whitespace-nowrap',
        'transition-colors duration-150 cursor-pointer select-none',
        'focus:outline-none focus:ring-2 focus:ring-[var(--ds-focus-ring)] focus:ring-offset-1 focus:ring-offset-ds-surface',
        'disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none',
        VARIANT_CLS[variant],
        SIZE_CLS[size],
        iconOnly && !children && 'px-0 w-[var(--ds-control-height)]',
        className
      )}
      {...rest}
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : icon}
      {children && <span className="inline-flex items-center gap-1 whitespace-nowrap">{children}</span>}
    </button>
  );
};

/** 文字链接按钮（表格操作列统一用法） */
export const LinkButton: React.FC<DSButtonProps> = ({ className, children, ...rest }) => (
  <Button
    variant="ghost"
    size="sm"
    className={cx('!h-auto !px-0 !border-0 !bg-transparent text-ds-primary-text hover:!underline', className)}
    {...rest}
  >
    {children}
  </Button>
);
