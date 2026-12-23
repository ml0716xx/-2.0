import React from 'react';
import { cx } from './shared';

export interface DSTabItem {
  key: string;
  label: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
}

export interface DSTabsProps {
  items: DSTabItem[];
  value: string;
  onChange: (key: string) => void;
  variant?: 'underline' | 'segmented';
  className?: string;
  right?: React.ReactNode;
}

/**
 * Tabs · 两种形态
 * underline（内容页 Tab，绿色下划线）/ segmented（iOS 分段控件，容器灰底 + 选中白块）
 * 6 态：default / hover / active / focus / disabled / loading(badge 可传加载态节点)
 */
export const Tabs: React.FC<DSTabsProps> = ({
  items,
  value,
  onChange,
  variant = 'underline',
  className,
  right,
}) => {
  if (variant === 'segmented') {
    return (
      <div className={cx('inline-flex items-center gap-0.5 p-0.5 rounded-ds-block bg-ds-subtle border border-ds-border', className)}>
        {items.map((item) => {
          const active = item.key === value;
          return (
            <button
              key={item.key}
              type="button"
              disabled={item.disabled}
              onClick={() => onChange(item.key)}
              className={cx(
                'px-3 h-[var(--ds-control-height-sm)] rounded-ds-control text-ds-secondary font-medium',
                'transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--ds-focus-ring)]',
                'disabled:opacity-45 disabled:cursor-not-allowed',
                active
                  ? 'bg-ds-elevated text-ds-text shadow-ds-1'
                  : 'text-ds-text-2 hover:text-ds-text'
              )}
            >
              {item.label}
              {item.badge && <span className="ml-1.5">{item.badge}</span>}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cx('flex items-center justify-between gap-3 border-b border-ds-border', className)}>
      <div className="flex items-center gap-6" role="tablist">
        {items.map((item) => {
          const active = item.key === value;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={item.disabled}
              onClick={() => onChange(item.key)}
              className={cx(
                'relative py-2.5 text-ds-body transition-colors duration-150',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ds-focus-ring)] rounded-ds-tag',
                'disabled:opacity-45 disabled:cursor-not-allowed',
                active
                  ? 'text-ds-text font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-ds-primary after:rounded-ds-pill'
                  : 'text-ds-text-2 hover:text-ds-text'
              )}
            >
              {item.label}
              {item.badge && <span className="ml-1.5">{item.badge}</span>}
            </button>
          );
        })}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
};
