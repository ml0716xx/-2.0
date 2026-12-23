import React from 'react';
import { Check, ChevronDown, Loader2, X } from 'lucide-react';
import { cx, DS_CONTROL, DS_CONTROL_LG, DS_CONTROL_SM } from './shared';

export type DSControlSize = 'sm' | 'md' | 'lg';

const SIZE_CLS: Record<DSControlSize, string> = {
  sm: DS_CONTROL_SM,
  md: '',
  lg: DS_CONTROL_LG,
};

export interface DSInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  size?: DSControlSize;
  invalid?: boolean;
  loading?: boolean;
  clearable?: boolean;
  onClear?: () => void;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  /** 外层容器类名，默认 w-full；用于覆盖宽度等布局约束 */
  wrapperClassName?: string;
}

/** Input · 6 态：default / hover / active / focus / disabled / loading；另支持 invalid 与 clearable */
export const Input: React.FC<DSInputProps> = ({
  size = 'md',
  invalid = false,
  loading = false,
  clearable = false,
  onClear,
  prefix,
  suffix,
  className,
  wrapperClassName,
  disabled,
  ...rest
}) => {
  const isDisabled = disabled || loading;
  return (
    <div className={cx('relative inline-flex items-center', wrapperClassName ?? 'w-full', isDisabled && 'opacity-45')}>
      {prefix && <span className="absolute left-2.5 text-ds-text-3 pointer-events-none flex items-center">{prefix}</span>}
      <input
        disabled={isDisabled}
        aria-invalid={invalid || undefined}
        className={cx(
          DS_CONTROL,
          SIZE_CLS[size],
          'w-full',
          prefix && '!pl-8',
          (suffix || clearable || loading) && '!pr-8',
          invalid && '!border-ds-danger focus:!border-ds-danger focus:!ring-[var(--ds-danger-soft)]',
          className
        )}
        {...rest}
      />
      <span className="absolute right-2 flex items-center gap-1 text-ds-text-3">
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {clearable && !loading && !isDisabled && (
          <button type="button" onClick={onClear} aria-label="清空" className="p-0.5 hover:text-ds-text cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        {suffix}
      </span>
    </div>
  );
};

export interface DSSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  size?: DSControlSize;
  invalid?: boolean;
  options?: Array<{ label: string; value: string; disabled?: boolean }>;
  wrapperClassName?: string;
}

/** Select · 统一高度、圆角、焦点环与禁用态 */
export const Select: React.FC<DSSelectProps> = ({
  size = 'md',
  invalid = false,
  options,
  className,
  wrapperClassName,
  children,
  ...rest
}) => (
  <div className={cx('relative inline-flex items-center', wrapperClassName ?? 'w-full')}>
    <select
      className={cx(
        DS_CONTROL,
        SIZE_CLS[size],
        'w-full appearance-none !pr-8 cursor-pointer',
        invalid && '!border-ds-danger',
        className
      )}
      {...rest}
    >
      {options
        ? options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))
        : children}
    </select>
    <ChevronDown className="w-3.5 h-3.5 text-ds-text-3 absolute right-2.5 pointer-events-none" />
  </div>
);

export interface DSDatePickerProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  size?: DSControlSize;
  invalid?: boolean;
}

/** DatePicker · 原生 date/datetime-local，统一控件外观与暗色适配 */
export const DatePicker: React.FC<DSDatePickerProps> = ({
  size = 'md',
  invalid = false,
  className,
  ...rest
}) => (
  <input
    type="date"
    className={cx(
      DS_CONTROL,
      SIZE_CLS[size],
      'font-mono cursor-pointer',
      invalid && '!border-ds-danger',
      className
    )}
    {...rest}
  />
);

export interface DSToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
}

/** Checkbox · 6 态，选中态带对勾，不靠颜色单独传达状态 */
export const Checkbox: React.FC<DSToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  description,
  className,
}) => (
  <label className={cx('inline-flex items-start gap-2', disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer', className)}>
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="peer sr-only"
    />
    <span
      aria-hidden
      className={cx(
        'mt-0.5 w-4 h-4 shrink-0 rounded-ds-tag border flex items-center justify-center transition-colors',
        checked
          ? 'bg-ds-primary border-ds-primary text-ds-text-inverse'
          : 'bg-ds-surface border-ds-border-2 hover:border-ds-border-strong',
        'peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--ds-focus-ring)]'
      )}
    >
      {checked && <Check className="w-3 h-3" strokeWidth={3} />}
    </span>
    {(label || description) && (
      <span className="flex flex-col">
        {label && <span className="text-ds-body text-ds-text">{label}</span>}
        {description && <span className="text-ds-caption text-ds-text-3">{description}</span>}
      </span>
    )}
  </label>
);

/** Radio · 同一 name 下互斥，选中态带实心圆点 */
export const Radio: React.FC<DSToggleProps & { name?: string }> = ({
  checked,
  onChange,
  disabled = false,
  label,
  description,
  name,
  className,
}) => (
  <label className={cx('inline-flex items-start gap-2', disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer', className)}>
    <input
      type="radio"
      name={name}
      checked={checked}
      disabled={disabled}
      onChange={() => onChange(true)}
      className="peer sr-only"
    />
    <span
      aria-hidden
      className={cx(
        'mt-0.5 w-4 h-4 shrink-0 rounded-ds-pill border flex items-center justify-center transition-colors',
        checked ? 'border-ds-primary' : 'border-ds-border-2 hover:border-ds-border-strong'
      )}
    >
      {checked && <span className="w-2 h-2 rounded-ds-pill bg-ds-primary" />}
    </span>
    {(label || description) && (
      <span className="flex flex-col">
        {label && <span className="text-ds-body text-ds-text">{label}</span>}
        {description && <span className="text-ds-caption text-ds-text-3">{description}</span>}
      </span>
    )}
  </label>
);

/** Switch · 开关，轨道 + 滑块，暗色一致 */
export const Switch: React.FC<DSToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  description,
  className,
}) => (
  <label className={cx('inline-flex items-center gap-2', disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer', className)}>
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="peer sr-only"
    />
    <span
      aria-hidden
      className={cx(
        'w-8 h-[18px] rounded-ds-pill p-0.5 flex items-center transition-colors shrink-0 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--ds-focus-ring)]',
        checked ? 'bg-ds-primary' : 'bg-ds-border-2'
      )}
    >
      <span
        className={cx(
          'w-3.5 h-3.5 rounded-ds-pill bg-white shadow-ds-1 transition-transform',
          checked ? 'translate-x-3.5' : 'translate-x-0'
        )}
      />
    </span>
    {(label || description) && (
      <span className="flex flex-col">
        {label && <span className="text-ds-body text-ds-text">{label}</span>}
        {description && <span className="text-ds-caption text-ds-text-3">{description}</span>}
      </span>
    )}
  </label>
);

export interface DSFormFieldProps {
  label: React.ReactNode;
  required?: boolean;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}

/** FormField · 统一标签 12px/500、字段间距 12px、错误提示 */
export const FormField: React.FC<DSFormFieldProps> = ({
  label,
  required,
  hint,
  error,
  htmlFor,
  children,
  className,
}) => (
  <div className={cx('flex flex-col gap-1.5', className)}>
    <label htmlFor={htmlFor} className="text-ds-label text-ds-text-2 flex items-center gap-1">
      {required && <span className="text-ds-danger">*</span>}
      {label}
    </label>
    {children}
    {error ? (
      <span className="text-ds-caption text-ds-danger-text">{error}</span>
    ) : hint ? (
      <span className="text-ds-caption text-ds-text-3">{hint}</span>
    ) : null}
  </div>
);
