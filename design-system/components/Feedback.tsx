import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { cx, DS_TONE_CLS, DSTone } from './shared';

export interface DSBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: DSTone;
  dot?: boolean;
  pill?: boolean;
  icon?: React.ReactNode;
}

/** Badge / Tag · 状态标签，颜色永远配文字或图标，不靠颜色单独传意 */
export const Badge: React.FC<DSBadgeProps> = ({
  tone = 'neutral',
  dot = false,
  pill = false,
  icon,
  className,
  children,
  ...rest
}) => (
  <span
    className={cx(
      'inline-flex items-center gap-1 px-2 py-0.5 border text-ds-caption font-medium whitespace-nowrap',
      pill ? 'rounded-ds-pill' : 'rounded-ds-tag',
      DS_TONE_CLS[tone],
      className
    )}
    {...rest}
  >
    {dot && <span className="w-1.5 h-1.5 rounded-ds-pill bg-current" />}
    {icon}
    {children}
  </span>
);

export const Tag = Badge;

export interface DSEmptyStateProps {
  icon?: React.ReactNode;
  title?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

/** EmptyState · 空状态，克制不堆插画 */
export const EmptyState: React.FC<DSEmptyStateProps> = ({
  icon,
  title = '暂无数据',
  description,
  action,
  className,
}) => (
  <div className={cx('flex flex-col items-center justify-center gap-2 py-12 px-4 text-center', className)}>
    {icon && <div className="text-ds-text-3 mb-1">{icon}</div>}
    <div className="ds-h3 text-ds-text-2">{title}</div>
    {description && <div className="ds-secondary text-ds-text-3 max-w-sm">{description}</div>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export interface DSLoadingProps {
  text?: string;
  size?: 'sm' | 'md';
  fullHeight?: boolean;
  className?: string;
}

/** Loading · 内联或区域加载态 */
export const Loading: React.FC<DSLoadingProps> = ({
  text = '加载中…',
  size = 'md',
  fullHeight = false,
  className,
}) => (
  <div
    role="status"
    aria-live="polite"
    className={cx(
      'flex items-center justify-center gap-2 text-ds-secondary text-ds-text-3',
      fullHeight ? 'min-h-[180px]' : 'py-6',
      className
    )}
  >
    <Loader2 className={cx('animate-spin', size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4')} />
    <span>{text}</span>
  </div>
);

/** ---------- Toast：全局单例，z-index 固定 90 ---------- */

export type DSToastType = 'success' | 'warning' | 'danger' | 'info';
interface ToastItem {
  id: number;
  text: string;
  type: DSToastType;
}
interface ToastContextValue {
  toast: (text: string, type?: DSToastType) => void;
}
const ToastCtx = createContext<ToastContextValue>({ toast: () => {} });
export const useDSToast = () => useContext(ToastCtx);

const TOAST_ICON: Record<DSToastType, React.ReactNode> = {
  success: <CheckCircle2 className="w-4 h-4 shrink-0" />,
  warning: <AlertCircle className="w-4 h-4 shrink-0" />,
  danger: <AlertCircle className="w-4 h-4 shrink-0" />,
  info: <Info className="w-4 h-4 shrink-0" />,
};
const TOAST_TONE: Record<DSToastType, DSTone> = {
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const toast = useCallback((text: string, type: DSToastType = 'info') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, text, type }]);
    window.setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 3200);
  }, []);

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="fixed top-4 right-4 z-[var(--ds-z-toast)] flex flex-col gap-2 max-w-sm pointer-events-none">
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className={cx(
              'pointer-events-auto flex items-start gap-2 px-3 py-2.5 rounded-ds-block border shadow-ds-2 bg-ds-elevated',
              DS_TONE_CLS[TOAST_TONE[item.type]]
            )}
          >
            {TOAST_ICON[item.type]}
            <span className="text-ds-body flex-1">{item.text}</span>
            <button
              type="button"
              aria-label="关闭提示"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              className="opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
};
