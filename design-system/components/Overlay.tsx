import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cx } from './shared';

export interface DSModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  width?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** 点击遮罩是否关闭，默认 true */
  maskClosable?: boolean;
}

const MODAL_WIDTH: Record<NonNullable<DSModalProps['width']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-6xl',
};

/**
 * Modal · 全局唯一遮罩实现
 * z-index 固定 overlay(60) / dialog(70)，遮罩色 --ds-bg-overlay，Esc 关闭，body 滚动锁定。
 */
export const Modal: React.FC<DSModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  width = 'md',
  footer,
  children,
  className,
  maskClosable = true,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[var(--ds-z-overlay)] bg-[var(--ds-bg-overlay)] flex items-center justify-center p-4"
      onClick={maskClosable ? onClose : undefined}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        onClick={(e) => e.stopPropagation()}
        className={cx(
          'relative w-full max-h-[92vh] flex flex-col overflow-hidden',
          'rounded-ds-card border border-ds-border bg-ds-surface shadow-ds-2',
          MODAL_WIDTH[width],
          className
        )}
      >
        {(title || icon) && (
          <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-ds-border shrink-0">
            <div className="flex items-start gap-2.5 min-w-0">
              {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
              <div className="min-w-0">
                {title && <h3 className="ds-h2">{title}</h3>}
                {subtitle && <p className="ds-secondary mt-0.5">{subtitle}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="p-1 rounded-ds-control text-ds-text-3 hover:bg-ds-hover hover:text-ds-text transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-ds-border bg-ds-subtle shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export interface DSDrawerProps extends Omit<DSModalProps, 'width'> {
  placement?: 'right' | 'left' | 'bottom';
  size?: number;
}

/** Drawer · 右侧/左侧/底部抽屉，统一遮罩与层级 */
export const Drawer: React.FC<DSDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
  placement = 'right',
  size = 420,
  className,
  maskClosable = true,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const posCls =
    placement === 'right'
      ? 'right-0 top-0 bottom-0 w-full max-w-[var(--ds-drawer-size)] border-l'
      : placement === 'left'
        ? 'left-0 top-0 bottom-0 w-full max-w-[var(--ds-drawer-size)] border-r'
        : 'bottom-0 left-0 right-0 max-h-[85vh] border-t';

  return (
    <div
      className="fixed inset-0 z-[var(--ds-z-overlay)] bg-[var(--ds-bg-overlay)] flex"
      onClick={maskClosable ? onClose : undefined}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{ '--ds-drawer-size': `${size}px` } as React.CSSProperties}
        className={cx(
          'absolute flex flex-col bg-ds-surface shadow-ds-2 border-ds-border',
          posCls,
          placement === 'bottom' ? 'rounded-t-ds-card' : 'rounded-none',
          className
        )}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-ds-border shrink-0">
          <div className="min-w-0">
            {title && <h3 className="ds-h2">{title}</h3>}
            {subtitle && <p className="ds-secondary mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="p-1 rounded-ds-control text-ds-text-3 hover:bg-ds-hover hover:text-ds-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-ds-border bg-ds-subtle shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export interface DSDropdownProps {
  trigger: React.ReactNode;
  items: Array<{ key: string; label: React.ReactNode; danger?: boolean; disabled?: boolean; onSelect: () => void }>;
  align?: 'left' | 'right';
  className?: string;
}

/** Dropdown · 点击展开菜单，点击外部/Esc 收起，z-index 统一 dropdown(10) */
export const Dropdown: React.FC<DSDropdownProps> = ({ trigger, items, align = 'left', className }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className={cx('relative inline-flex', className)}>
      <div onClick={() => setOpen((v) => !v)}>{trigger}</div>
      {open && (
        <div
          role="menu"
          className={cx(
            'absolute top-full mt-1.5 min-w-[160px] z-[var(--ds-z-dropdown)]',
            'rounded-ds-block border border-ds-border bg-ds-elevated shadow-ds-2 p-1',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                item.onSelect();
                setOpen(false);
              }}
              className={cx(
                'w-full text-left px-2.5 py-1.5 rounded-ds-control text-ds-body transition-colors cursor-pointer',
                'focus:outline-none focus:ring-2 focus:ring-[var(--ds-focus-ring)]',
                'disabled:opacity-45 disabled:cursor-not-allowed',
                item.danger
                  ? 'text-ds-danger-text hover:bg-ds-danger-soft'
                  : 'text-ds-text hover:bg-ds-hover'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export interface DSTooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  placement?: 'top' | 'bottom';
  className?: string;
}

/** Tooltip · 纯 CSS 悬停提示，不依赖定位库，不抢焦点 */
export const Tooltip: React.FC<DSTooltipProps> = ({
  content,
  children,
  placement = 'top',
  className,
}) => (
  <span className={cx('relative inline-flex group/ds-tip', className)}>
    {children}
    <span
      role="tooltip"
      className={cx(
        'pointer-events-none absolute left-1/2 -translate-x-1/2 z-[var(--ds-z-dropdown)]',
        'px-2 py-1 rounded-ds-control bg-[var(--ds-text-primary)] text-[var(--ds-bg-surface)]',
        'text-ds-caption whitespace-nowrap opacity-0 group-hover/ds-tip:opacity-100 transition-opacity duration-150',
        placement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
      )}
    >
      {content}
    </span>
  </span>
);
