import React from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { Button } from './Button';
import { Input, Select } from './Form';
import { cx } from './shared';

export interface DSNavItem {
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/** Navigation · 通用导航列表，供侧栏或二级导航复用 */
export const Navigation: React.FC<{
  items: DSNavItem[];
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}> = ({ items, orientation = 'vertical', className }) => (
  <nav
    aria-label="主导航"
    className={cx('flex', orientation === 'vertical' ? 'flex-col gap-0.5' : 'flex-row items-center gap-1', className)}
  >
    {items.map((item) => (
      <button
        key={item.key}
        type="button"
        disabled={item.disabled}
        onClick={item.onClick}
        className={cx(
          'flex items-center gap-2.5 px-3 py-2 rounded-ds-control text-ds-body transition-colors duration-150',
          'focus:outline-none focus:ring-2 focus:ring-[var(--ds-focus-ring)]',
          'disabled:opacity-45 disabled:cursor-not-allowed',
          item.active
            ? 'bg-ds-primary-soft text-ds-primary-text font-medium'
            : 'text-ds-text-2 hover:bg-ds-hover hover:text-ds-text'
        )}
      >
        {item.icon}
        <span className="truncate">{item.label}</span>
      </button>
    ))}
  </nav>
);

export interface DSBreadcrumbItem {
  label: React.ReactNode;
  onClick?: () => void;
}
/** Breadcrumb · 面包屑，仅最后一级不可点 */
export const Breadcrumb: React.FC<{
  items: DSBreadcrumbItem[];
  separator?: React.ReactNode;
  className?: string;
}> = ({ items, separator = '/', className }) => (
  <nav aria-label="面包屑" className={cx('flex items-center gap-1.5 text-ds-secondary', className)}>
    {items.map((item, i) => {
      const last = i === items.length - 1;
      return (
        <React.Fragment key={i}>
          {i > 0 && <span className="text-ds-text-3">{separator}</span>}
          {last || !item.onClick ? (
            <span className={cx(last ? 'text-ds-text font-medium' : 'text-ds-text-3')}>{item.label}</span>
          ) : (
            <button
              type="button"
              onClick={item.onClick}
              className="text-ds-text-2 hover:text-ds-primary-text transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          )}
        </React.Fragment>
      );
    })}
  </nav>
);

export interface DSSearchFilterProps {
  search?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  filters?: Array<{
    key: string;
    value: string;
    options: Array<{ label: string; value: string }>;
    onChange: (v: string) => void;
    placeholder?: string;
  }>;
  onReset?: () => void;
  right?: React.ReactNode;
  className?: string;
}

/** SearchFilter · 统一筛选条：搜索 + 下拉筛选 + 重置 + 右侧操作 */
export const SearchFilter: React.FC<DSSearchFilterProps> = ({
  search,
  onSearchChange,
  searchPlaceholder = '搜索…',
  filters = [],
  onReset,
  right,
  className,
}) => (
  <div className={cx('flex flex-wrap items-center gap-2', className)}>
    {onSearchChange && (
      <Input
        size="sm"
        value={search ?? ''}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={searchPlaceholder}
        prefix={<Search className="w-3.5 h-3.5" />}
        clearable={!!search}
        onClear={() => onSearchChange('')}
        className="!w-56"
      />
    )}
    {filters.map((f) => (
      <Select
        key={f.key}
        size="sm"
        value={f.value}
        onChange={(e) => f.onChange(e.target.value)}
        options={[{ label: f.placeholder ?? '全部', value: '' }, ...f.options]}
        className="!w-36"
      />
    ))}
    {onReset && (
      <Button variant="ghost" size="sm" icon={<RotateCcw className="w-3.5 h-3.5" />} onClick={onReset}>
        重置
      </Button>
    )}
    {right && <div className="ml-auto flex items-center gap-2">{right}</div>}
  </div>
);

export interface DSPaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

/** Pagination · 分页，统一 6 态交互 */
export const Pagination: React.FC<DSPaginationProps> = ({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  className,
}) => {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className={cx('flex items-center justify-between gap-3 text-ds-secondary', className)}>
      <span className="ds-caption">
        共 {total} 条，当前 {from}–{to}
      </span>
      <div className="flex items-center gap-2">
        {onPageSizeChange && (
          <Select
            size="sm"
            value={String(pageSize)}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            options={pageSizeOptions.map((n) => ({ label: `${n} 条/页`, value: String(n) }))}
            className="!w-28"
          />
        )}
        <Button
          variant="tertiary"
          size="sm"
          iconOnly
          icon={<ChevronLeft className="w-3.5 h-3.5" />}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="上一页"
        />
        <span className="ds-caption font-mono px-1">
          {page} / {pages}
        </span>
        <Button
          variant="tertiary"
          size="sm"
          iconOnly
          icon={<ChevronRight className="w-3.5 h-3.5" />}
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          aria-label="下一页"
        />
      </div>
    </div>
  );
};
