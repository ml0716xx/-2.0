import React from 'react';
import { cx, DS_TABLE_HEAD, DS_TD, DS_TD_NUM, DS_TH, DS_TR } from './shared';

export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({
  className,
  children,
  ...rest
}) => (
  <div className="w-full overflow-x-auto">
    <table className={cx('w-full text-left border-collapse', className)} {...rest}>
      {children}
    </table>
  </div>
);

export const THead: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  className,
  ...rest
}) => <thead className={cx(DS_TABLE_HEAD, className)} {...rest} />;

export const TBody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = ({
  className,
  ...rest
}) => <tbody className={cx(className)} {...rest} />;

export const TR: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  className,
  ...rest
}) => <tr className={cx(DS_TR, className)} {...rest} />;

export const TH: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = ({
  className,
  ...rest
}) => <th className={cx(DS_TH, className)} {...rest} />;

export const TD: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({
  className,
  ...rest
}) => <td className={cx(DS_TD, 'h-[var(--ds-table-row-height)]', className)} {...rest} />;

/** 数字列：等宽 + 右对齐 + tabular-nums */
export const TDNum: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = ({
  className,
  ...rest
}) => <td className={cx(DS_TD_NUM, 'h-[var(--ds-table-row-height)]', className)} {...rest} />;

/** 表格空态行：colSpan 自动按列数填充 */
export const TableEmpty: React.FC<{ colSpan: number; text?: string; action?: React.ReactNode }> = ({
  colSpan,
  text = '暂无数据',
  action,
}) => (
  <tr>
    <td colSpan={colSpan} className="py-12 text-center">
      <div className="flex flex-col items-center gap-2">
        <span className="text-ds-body text-ds-text-3">{text}</span>
        {action}
      </div>
    </td>
  </tr>
);
