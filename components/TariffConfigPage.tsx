/* ==========================================================================
   电价配置页（对齐生产 · 电网购电 / 光伏售电）
   --------------------------------------------------------------------------
   结构：
     · Tab：电网购电 / 光伏售电
     · 24 小时电价趋势：15 分钟粒度，市场化/光伏售电为实际结算电价（绿实线）+ 预测结算电价（蓝虚线），
       参考分时电价模式为一条「参考分时电价」实线；上传并确认真实电费账单后，叠加一条「真实电价」曲线
     · 当前价格详情：当前时段价格 / 今日最高价 / 今日最低价（15 分钟时段）
     · 用户结算电价：上传真实电费账单，经大模型 + skill 解析 48 点电价与峰谷时段，确认后展示
     · 参考分时电价：自动同步电价开关 + 新增电价配置 + 上传电费账单入口；按适用日期区间分组，
       每组 尖峰/高峰/平段/低谷/深谷 逐行，列 适用时段、电价、更新时间、操作（编辑/删除）
     · 电价配置抽屉：适用日期区间 + 5 类 × 24 小时矩阵（点击/拖动选时段）+ 五档电价
   ========================================================================== */

import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as ReTooltip, XAxis, YAxis,
} from 'recharts';
import { ChevronLeft, ChevronRight, FileText, FileUp, Plus, RefreshCw, Trash2 } from 'lucide-react';
import {
  Badge, Button, DatePicker, EmptyState, Input, LinkButton, Select as DSSelect, Switch, Table,
  TBody, TD, TDNum, TH, THead, TR,
} from '../design-system/components';
import { Drawer } from '../design-system/components/Overlay';
import { cx } from '../design-system/components/shared';
import { Tabs } from '../design-system/components/Tabs';
import { DrConfirm, DrToast, ToastType } from './demandResponseUI';
import { BillAnalysisModal } from './BillAnalysisModal';
import {
  INITIAL_TOU_VERSIONS, TOU_TYPES, TOU_TYPE_CLS, TouDraft, TouType, TouVersion, SettlementBill,
  buildRows, buildPriceCurve, summarizeCurve, sortVersionsDesc, validateDraft,
  CurveMode, PriceCurvePoint, PriceSummary, slotPointRangeText, slotRangeText,
} from './tariffData';

/* ------------------------------ 工具 ------------------------------ */

const SECTION_CARD = 'bg-ds-surface rounded-ds-card border border-ds-border shadow-ds-1';
const pad2 = (n: number) => String(n).padStart(2, '0');
const fmtMoney = (n: number) => n.toFixed(4);
const fmtYmd = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** YYYY-MM-DD 前后翻一天（本地时区，避免 UTC 偏移） */
const shiftDate = (ymd: string, delta: number): string => {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return fmtYmd(new Date(y, m - 1, d + delta));
};

/** Y 轴刻度：0 ~ ceil(max/0.2)*0.2，步长 0.2；单线模式取 actual 与 real */
const yScaleOf = (curve: PriceCurvePoint[], single: boolean) => {
  const maxVal = Math.max(...curve.map((p) => (
    single
      ? Math.max(p.hasReference === false ? 0 : p.actual, p.real ?? 0)
      : Math.max(p.actual, p.forecast)
  )));
  const top = Math.max(0.8, Math.ceil((maxVal - 0.001) / 0.2) * 0.2);
  const ticks: number[] = [];
  for (let v = 0; v <= top + 0.001; v += 0.2) ticks.push(Math.round(v * 10) / 10);
  return { top, ticks };
};

const CurveTooltip = ({ active, payload, single }: any) => {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload as PriceCurvePoint | undefined;
  if (!p) return null;
  return (
    <div className="bg-ds-elevated border border-ds-border rounded-ds-block shadow-ds-2 px-3 py-2 min-w-[168px]">
      <div className="text-ds-caption font-mono text-ds-text-secondary mb-1">{slotRangeText(p.i)}</div>
      {(p.hasReference !== false || !single) && (
        <div className="flex items-center justify-between gap-4 text-ds-caption leading-5">
          <span className="flex items-center gap-1.5 text-ds-text-secondary">
            <span className="w-2 h-2 rounded-ds-pill shrink-0" style={{ backgroundColor: 'var(--ds-primary)' }} />
            {single ? '参考分时电价' : '实际结算电价'}
          </span>
          <span className="font-mono font-semibold text-ds-text">{fmtMoney(p.actual)}</span>
        </div>
      )}
      {single ? (
        p.real !== undefined && (
          <div className="flex items-center justify-between gap-4 text-ds-caption leading-5">
            <span className="flex items-center gap-1.5 text-ds-text-secondary">
              <span className="w-2 h-2 rounded-ds-pill shrink-0" style={{ backgroundColor: 'var(--ds-warning)' }} />
              真实电价（用户结算）
            </span>
            <span className="font-mono font-semibold text-ds-text">{fmtMoney(p.real)}</span>
          </div>
        )
      ) : (
        <div className="flex items-center justify-between gap-4 text-ds-caption leading-5">
          <span className="flex items-center gap-1.5 text-ds-text-secondary">
            <span className="w-2 h-2 rounded-ds-pill shrink-0" style={{ backgroundColor: 'var(--ds-info)' }} />
            预测结算电价
          </span>
          <span className="font-mono font-semibold text-ds-text">{fmtMoney(p.forecast)}</span>
        </div>
      )}
    </div>
  );
};

/* ------------------------------ 24 小时电价趋势 ------------------------------ */

const PriceTrendCard: React.FC<{
  curve: PriceCurvePoint[] | null;
  date: string;
  onDateChange: (d: string) => void;
  mode: CurveMode;
  onModeChange: (m: CurveMode) => void;
  showModeToggle: boolean;
}> = ({ curve, date, onDateChange, mode, onModeChange, showModeToggle }) => {
  const single = showModeToggle && mode === 'fixed';
  const hasReal = single && !!curve?.some((p) => p.real !== undefined);
  const hasRef = single && !!curve?.some((p) => p.hasReference !== false);
  const scale = useMemo(() => (curve ? yScaleOf(curve, single) : null), [curve, single]);

  return (
    <div className={cx(SECTION_CARD, 'p-5 flex flex-col min-w-0')}>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
        <span className="text-ds-h3 font-semibold text-ds-text">24小时电价趋势</span>
        <div className="inline-flex items-center gap-0.5 h-[var(--ds-control-height)] rounded-ds-control border border-ds-border-2 bg-ds-surface px-1">
          <Button
            variant="ghost" size="sm" iconOnly className="!w-6 !h-6 !px-0"
            aria-label="前一天"
            onClick={() => onDateChange(shiftDate(date, -1))}
          >
            <ChevronLeft className="w-4 h-4 text-ds-text-secondary" />
          </Button>
          <span className="text-ds-secondary font-mono text-ds-text px-2 tabular-nums">{date}</span>
          <Button
            variant="ghost" size="sm" iconOnly className="!w-6 !h-6 !px-0"
            aria-label="后一天"
            onClick={() => onDateChange(shiftDate(date, 1))}
          >
            <ChevronRight className="w-4 h-4 text-ds-text-secondary" />
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
        {showModeToggle ? (
          <div className="inline-flex items-center rounded-ds-control border border-ds-primary overflow-hidden">
            {([
              { key: 'fixed', label: '参考分时电价' },
              { key: 'market', label: '市场化电价' },
            ] as Array<{ key: CurveMode; label: string }>).map((m) => {
              const active = mode === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => onModeChange(m.key)}
                  className={cx(
                    'h-7 px-3 text-ds-label font-medium transition-colors cursor-pointer border-r border-ds-primary last:border-r-0',
                    active
                      ? 'bg-ds-primary text-ds-text-inverse'
                      : 'bg-ds-surface text-ds-primary-text hover:bg-[var(--ds-primary-soft)]'
                  )}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-4 text-ds-caption text-ds-text-secondary">
          {(!single || hasRef) && (
            <span className="flex items-center gap-1.5">
              <span className="inline-flex items-center">
                <span className="w-4 h-0.5" style={{ backgroundColor: 'var(--ds-primary)' }} />
                <span className="w-2 h-2 rounded-ds-pill -ml-1" style={{ backgroundColor: 'var(--ds-primary)' }} />
              </span>
              {single ? '参考分时电价' : '实际结算电价'}
            </span>
          )}
          {single ? (
            hasReal && (
              <span className="flex items-center gap-1.5">
                <span className="inline-flex items-center">
                  <span className="w-4 h-0.5" style={{ backgroundColor: 'var(--ds-warning)' }} />
                  <span className="w-2 h-2 rounded-ds-pill -ml-1" style={{ backgroundColor: 'var(--ds-warning)' }} />
                </span>
                真实电价（用户结算）
              </span>
            )
          ) : (
            <span className="flex items-center gap-1.5">
              <span className="inline-flex items-center">
                <span className="w-4 border-t border-dashed" style={{ borderColor: 'var(--ds-info)' }} />
                <span className="w-2 h-2 rounded-ds-pill -ml-1" style={{ backgroundColor: 'var(--ds-info)' }} />
              </span>
              预测结算电价
            </span>
          )}
        </div>
      </div>

      {!curve || !scale ? (
        <EmptyState
          icon={<Plus className="w-6 h-6" />}
          title="该日期暂无电价配置"
          description="请选择已有适用版本的日期，或点击参考分时电价右上角新增配置"
        />
      ) : (
        <div className="min-w-0">
          <div className="text-ds-caption text-ds-text-tertiary mb-0.5 pl-9">元/kWh</div>
          <ResponsiveContainer width="100%" height={252}>
            <LineChart data={curve} margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--ds-chart-grid)" vertical={false} />
              <XAxis
                dataKey="i"
                type="number"
                domain={[0, 95]}
                ticks={[0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88]}
                tickFormatter={(i: number) => `${pad2(Math.floor(i / 4))}:00`}
                tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                tickLine={false}
                axisLine={{ stroke: 'var(--ds-border-default)' }}
              />
              <YAxis
                domain={[0, scale.top]}
                ticks={scale.ticks}
                tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                tickLine={false}
                axisLine={false}
                width={40}
                tickFormatter={(v: number) => v.toFixed(1)}
              />
              <ReTooltip content={<CurveTooltip single={single} />} />
              {!single && (
                <Line
                  type="linear" dataKey="forecast" name="预测结算电价"
                  stroke="var(--ds-info)" strokeWidth={1.4} strokeDasharray="4 3"
                  dot={false} isAnimationActive={false}
                />
              )}
              {(!single || hasRef) && (
                <Line
                  type="linear"
                  dataKey="actual"
                  name={single ? '参考分时电价' : '实际结算电价'}
                  stroke="var(--ds-primary)" strokeWidth={1.8}
                  dot={false} isAnimationActive={false}
                />
              )}
              {hasReal && (
                <Line
                  type="stepAfter"
                  dataKey="real"
                  name="真实电价（用户结算）"
                  stroke="var(--ds-warning)" strokeWidth={2}
                  dot={false} isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

/* ------------------------------ 当前价格详情 ------------------------------ */

const PriceDetailCard: React.FC<{ summary: PriceSummary | null; date: string }> = ({ summary, date }) => {
  const cells: Array<{ label: string; stat: { range: string; price: number } | null }> = [
    { label: '当前时段价格', stat: summary?.current ?? null },
    { label: '今日最高价', stat: summary?.max ?? null },
    { label: '今日最低价', stat: summary?.min ?? null },
  ];
  return (
    <div className={cx(SECTION_CARD, 'p-5 flex flex-col min-w-0')}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-ds-h3 font-semibold text-ds-text">当前价格详情</span>
        <span className="text-ds-body font-mono text-ds-text-secondary">{date}</span>
      </div>
      <div className="flex flex-col gap-2.5 flex-1">
        {cells.map((c) => (
          <div
            key={c.label}
            className="flex-1 flex items-center justify-between gap-3 rounded-ds-block bg-ds-subtle px-3.5 py-2.5 min-h-[64px]"
          >
            <div className="min-w-0">
              <div className="text-ds-body text-ds-text">{c.label}</div>
              <div className="text-ds-caption text-ds-text-tertiary font-mono mt-0.5">{c.stat?.range ?? '--'}</div>
            </div>
            <div className="text-ds-h1 font-semibold font-mono text-ds-text shrink-0">
              {c.stat ? `¥ ${fmtMoney(c.stat.price)}` : '--'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ------------------------------ 参考分时电价表 ------------------------------ */

const TariffTable: React.FC<{
  versions: TouVersion[];
  onCreate: () => void;
  onEdit: (v: TouVersion) => void;
  onDelete: (v: TouVersion) => void;
  autoSync: boolean;
  onAutoSyncChange: (v: boolean) => void;
  onUploadBill: () => void;
}> = ({ versions, onCreate, onEdit, onDelete, autoSync, onAutoSyncChange, onUploadBill }) => {
  const ordered = useMemo(() => sortVersionsDesc(versions), [versions]);

  return (
    <div className={cx(SECTION_CARD, 'overflow-hidden')}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 flex-wrap">
        <span className="text-ds-h3 font-semibold text-ds-text">参考分时电价</span>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-ds-secondary text-ds-text-tertiary">自动同步电价</span>
            <Switch checked={autoSync} onChange={onAutoSyncChange} />
          </div>
          <Button variant="tertiary" size="sm" onClick={onUploadBill}>
            <FileUp className="w-3.5 h-3.5" />
            上传电费账单
          </Button>
          <Button variant="primary" size="sm" onClick={onCreate}>
            <Plus className="w-3.5 h-3.5" />
            新增电价配置
          </Button>
        </div>
      </div>

      <Table className="text-left [&_th]:!px-2 [&_td]:!px-2">
        <THead>
          <TR>
            <TH className="w-[168px]">适用日期</TH>
            <TH>适用时段</TH>
            <TH className="w-[84px]">电价类型</TH>
            <TH className="w-[118px] text-right">电价（元/kWh）</TH>
            <TH className="w-[156px]">更新时间</TH>
            <TH className="w-[96px] text-center">操作</TH>
          </TR>
        </THead>
        <TBody>
          {ordered.length === 0 && (
            <tr>
              <td colSpan={6} className="py-12 text-center text-ds-text-3">暂无电价配置</td>
            </tr>
          )}
          {ordered.map((v) => {
            const rows = buildRows(v);
            return rows.map((row, idx) => (
              <TR key={`${v.id}-${row.type}`}>
                {idx === 0 && (
                  <TD rowSpan={rows.length} className="align-middle font-mono text-ds-caption text-ds-text-2 !h-auto">
                    {v.startDate}~{v.endDate}
                  </TD>
                )}
                <TD className="text-ds-secondary text-ds-text">{row.ranges}</TD>
                <TD>
                  <Badge className={cx('!px-2 !py-0.5', TOU_TYPE_CLS[row.type])}>{row.type}</Badge>
                </TD>
                <TDNum>{fmtMoney(row.price)}</TDNum>
                {idx === 0 && (
                  <TD rowSpan={rows.length} className="align-middle font-mono text-ds-caption text-ds-text-2 !h-auto">
                    {v.updatedAt}
                  </TD>
                )}
                {idx === 0 && (
                  <TD rowSpan={rows.length} className="align-middle !h-auto">
                    <div className="flex items-center justify-center gap-2">
                      <LinkButton onClick={() => onEdit(v)}>编辑</LinkButton>
                      <button
                        type="button"
                        onClick={() => onDelete(v)}
                        className="text-ds-caption text-ds-danger-text hover:underline cursor-pointer"
                      >
                        删除
                      </button>
                    </div>
                  </TD>
                )}
              </TR>
            ));
          })}
        </TBody>
      </Table>
    </div>
  );
};

/* ------------------------------ 电价配置抽屉 ------------------------------ */

const CELL_BG: Record<TouType, string> = {
  尖峰: 'bg-ds-danger-soft',
  高峰: 'bg-ds-warning-soft',
  平段: 'bg-[var(--ds-primary-soft)]',
  低谷: 'bg-ds-info-soft',
  深谷: 'bg-ds-secondary-soft',
};

const HOURS_24 = Array.from({ length: 24 }, (_, h) => h);

const hhmmToMin = (s: string): number => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

/** 峰谷时段 → 24/48 点分时类型标签 */
const periodLabels = (periods: SettlementBill['periods'], count: 24 | 48): Array<TouType | null> => {
  const labels: Array<TouType | null> = Array(count).fill(null);
  const step = 1440 / count;
  periods.forEach((p) => {
    const [a, b] = p.ranges.split('~');
    if (!a || !b) return;
    const from = hhmmToMin(a);
    const to = hhmmToMin(b);
    for (let i = 0; i < count; i += 1) {
      const m = i * step;
      if (m >= from && m < to) labels[i] = p.type;
    }
  });
  return labels;
};

/* ------------------------------ 用户结算电价（真实账单） ------------------------------ */

const SettlementBillCard: React.FC<{
  bills: SettlementBill[];
  active: SettlementBill | null;
  activeMonth: string;
  onMonthChange: (m: string) => void;
  onUpload: () => void;
  onDelete: () => void;
}> = ({ bills, active, activeMonth, onMonthChange, onUpload, onDelete }) => {
  const months = useMemo(
    () => [...new Set(bills.map((b) => b.billMonth))].sort().reverse(),
    [bills]
  );
  const labels = useMemo(
    () => (active ? periodLabels(active.periods, active.granularity) : []),
    [active]
  );
  const stepText = active?.granularity === 24 ? '60 分钟' : '30 分钟';
  const rows = active?.granularity === 24 ? [0] : [0, 1];

  return (
    <div className={cx(SECTION_CARD, 'p-5 flex flex-col gap-4')}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-ds-h3 font-semibold text-ds-text">用户结算电价</span>
          {active && (
            <Badge className="bg-ds-warning-soft text-ds-warning-text border-[var(--ds-warning-border)]">
              来自真实账单
            </Badge>
          )}
          <span className="text-ds-caption text-ds-text-tertiary">区别于参考分时电价，用于实际结算核对</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-ds-secondary text-ds-text-tertiary">月份</span>
          <DSSelect
            size="sm"
            value={activeMonth}
            onChange={(e) => onMonthChange(e.target.value)}
            wrapperClassName="w-[132px]"
            aria-label="用户结算电价月份"
            options={months.map((m) => ({ label: m, value: m }))}
          />
          <Button variant="tertiary" size="sm" onClick={onUpload}>
            <FileUp className="w-3.5 h-3.5" />上传电费账单
          </Button>
          {active && (
            <Button variant="tertiary" size="sm" onClick={onDelete}>
              <Trash2 className="w-3.5 h-3.5" />删除
            </Button>
          )}
        </div>
      </div>

      {!active ? (
        <div className="rounded-ds-block bg-ds-subtle px-3.5 py-6 text-center text-ds-body text-ds-text-tertiary">
          {activeMonth} 暂无用户结算电价，可点击「上传电费账单」新增，或切换其他月份查看
        </div>
      ) : (
        <>
          <div className="flex items-center gap-4 flex-wrap rounded-ds-block bg-ds-subtle px-3.5 py-2.5 text-ds-caption text-ds-text-secondary">
            <span className="flex items-center gap-1.5 min-w-0">
              <FileText className="w-3.5 h-3.5 text-ds-primary-text shrink-0" />
              <span className="truncate">{active.fileName}</span>
            </span>
            <span>账单月份 {active.billMonth}</span>
            <span>{active.granularity} 点（{stepText}粒度）</span>
            <span>{active.periods.length} 个峰谷时段</span>
            <span className="ml-auto font-mono">{active.analyzedAt}</span>
          </div>

          {active.periods.length > 0 && (
            <div>
              <div className="text-ds-label font-semibold text-ds-text mb-2">识别的峰谷时段</div>
              <div className="flex flex-wrap gap-2">
                {active.periods.map((p) => (
                  <div
                    key={`${p.type}-${p.ranges}`}
                    className="flex items-center gap-2 rounded-ds-control border border-ds-border bg-ds-surface px-2.5 py-1.5"
                  >
                    <Badge className={cx('!px-1.5 !py-0', TOU_TYPE_CLS[p.type])}>{p.type}</Badge>
                    <span className="text-ds-caption font-mono text-ds-text-secondary">{p.ranges}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-ds-label font-semibold text-ds-text">
                {active.granularity} 点电价明细（元/kWh）
              </span>
              <span className="text-ds-caption text-ds-text-tertiary">
                00:00 – 24:00，每 {stepText} 一点 · 已叠加至「参考分时电价」趋势曲线
              </span>
            </div>
            <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] border-l border-t border-ds-border-subtle">
              <div className="h-6 border-r border-b border-ds-border-subtle" />
              {HOURS_24.map((h) => (
                <div
                  key={`hh-${h}`}
                  className="h-6 flex items-center justify-center text-ds-caption font-mono text-ds-text-tertiary border-r border-b border-ds-border-subtle"
                >
                  {pad2(h)}
                </div>
              ))}
              {rows.map((half) => (
                <React.Fragment key={`half-${half}`}>
                  <div className="h-8 flex items-center justify-center text-ds-caption text-ds-text-tertiary border-r border-b border-ds-border-subtle">
                    {active.granularity === 24 ? '电价' : half === 0 ? '00分' : '30分'}
                  </div>
                  {HOURS_24.map((h) => {
                    const idx = active.granularity === 24 ? h : h * 2 + half;
                    const type = labels[idx];
                    return (
                      <div
                        key={`b-${half}-${h}`}
                        title={`${slotPointRangeText(active.granularity, idx)}${type ? ` · ${type}` : ''} · ¥${fmtMoney(active.points[idx])}`}
                        className={cx(
                          'h-8 flex items-center justify-center text-[11px] font-mono border-r border-b border-ds-border-subtle',
                          type ? CELL_BG[type] : 'bg-ds-surface'
                        )}
                      >
                        {fmtMoney(active.points[idx])}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const TariffDrawer: React.FC<{
  draft: TouDraft;
  onClose: () => void;
  onChange: (d: TouDraft) => void;
  onSave: (d: TouDraft) => string | null;
  onSync: (d: TouDraft) => void;
}> = ({ draft, onClose, onChange, onSave, onSync }) => {
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!dragging) return undefined;
    const up = () => setDragging(false);
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, [dragging]);

  const paint = (h: number, type: TouType) => {
    if (draft.hours[h] === type) return;
    const hours = [...draft.hours];
    hours[h] = type;
    setError(null);
    onChange({ ...draft, hours });
  };

  const patchPrice = (t: TouType, v: string) => {
    setError(null);
    onChange({ ...draft, prices: { ...draft.prices, [t]: Number(v) } });
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="电价配置"
      placement="right"
      size={620}
      footer={
        <>
          <Button variant="tertiary" onClick={onClose}>取消</Button>
          <Button
            variant="primary"
            onClick={() => {
              const err = onSave(draft);
              if (err) setError(err);
            }}
          >
            保存
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-ds-label text-ds-text shrink-0">适用日期：</span>
          <div className="flex items-center gap-1.5">
            <DatePicker
              size="sm" value={draft.startDate}
              onChange={(e) => { setError(null); onChange({ ...draft, startDate: e.target.value }); }}
              className="w-[132px]"
              aria-label="开始日期"
            />
            <span className="text-ds-text-tertiary">→</span>
            <DatePicker
              size="sm" value={draft.endDate}
              onChange={(e) => { setError(null); onChange({ ...draft, endDate: e.target.value }); }}
              className="w-[132px]"
              aria-label="结束日期"
            />
          </div>
          <Button
            variant="ghost" size="sm"
            className="ml-auto !text-ds-primary-text !px-0"
            onClick={() => onSync(draft)}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            同步电价
          </Button>
        </div>

        {/* 5 类 × 24 小时矩阵：点击 / 拖动单元格设置该小时的分时类型 */}
        <div className="grid grid-cols-[52px_repeat(24,minmax(0,1fr))_88px] border-l border-t border-ds-border-subtle">
          <div className="border-r border-b border-ds-border-subtle" />
          <div className="col-span-12 text-center py-1.5 text-ds-caption text-ds-text-secondary border-r border-b border-ds-border-subtle">
            00:00 – 12:00
          </div>
          <div className="col-span-12 text-center py-1.5 text-ds-caption text-ds-text-secondary border-r border-b border-ds-border-subtle">
            12:00 – 24:00
          </div>
          <div className="row-span-2 border-r border-b border-ds-border-subtle flex flex-col items-center justify-center text-ds-caption text-ds-text-secondary leading-[15px] py-1">
            <span>电价</span>
            <span>元/kWh</span>
          </div>

          <div className="border-r border-b border-ds-border-subtle" />
          {HOURS_24.map((h) => (
            <div
              key={`h-${h}`}
              className="h-6 flex items-center justify-center text-ds-caption font-mono text-ds-text-tertiary border-r border-b border-ds-border-subtle"
            >
              {h}
            </div>
          ))}

          {TOU_TYPES.map((t) => (
            <React.Fragment key={t}>
              <div className="h-10 flex items-center justify-center text-ds-body text-ds-text border-r border-b border-ds-border-subtle">
                {t}
              </div>
              {HOURS_24.map((h) => {
                const val = draft.hours[h];
                return (
                  <div
                    key={`c-${t}-${h}`}
                    role="button"
                    aria-label={`${h} 点 ${val ?? '未选'}`}
                    title={`${h}:00-${h + 1}:00 ${val ?? '未选'}`}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setDragging(true);
                      paint(h, t);
                    }}
                    onMouseEnter={() => {
                      if (dragging) paint(h, t);
                    }}
                    className={cx(
                      'h-10 border-r border-b border-ds-border-subtle cursor-pointer transition-colors',
                      val ? CELL_BG[val] : 'bg-ds-surface hover:bg-ds-hover'
                    )}
                  />
                );
              })}
              <div className="h-10 flex items-center justify-center px-1.5 border-r border-b border-ds-border-subtle">
                <Input
                  type="number" size="sm" step="0.0001" min="0"
                  value={draft.prices[t]}
                  onChange={(e) => patchPrice(t, e.target.value)}
                  wrapperClassName="w-[70px]"
                  className="!px-1 !text-center !text-ds-caption"
                  aria-label={`${t}电价`}
                />
              </div>
            </React.Fragment>
          ))}
        </div>

        <div className="text-ds-caption text-ds-text-tertiary">点击或拖动选择多个时间段</div>
        {error && <div className="text-ds-caption text-ds-danger-text">{error}</div>}
      </div>
    </Drawer>
  );
};

/* ------------------------------ 页面 ------------------------------ */

const zeroPrices = (): Record<TouType, number> => ({ 尖峰: 0, 高峰: 0, 平段: 0, 低谷: 0, 深谷: 0 });

const TariffConfigPage: React.FC = () => {
  const [tab, setTab] = useState<'grid' | 'pv'>('grid');
  const [versions, setVersions] = useState<TouVersion[]>(INITIAL_TOU_VERSIONS);
  const [date, setDate] = useState(() => fmtYmd(new Date()));
  const [mode, setMode] = useState<CurveMode>('market');
  const [autoSync, setAutoSync] = useState(true);
  const [draft, setDraft] = useState<TouDraft | null>(null);
  const [settlements, setSettlements] = useState<SettlementBill[]>([]);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [confirmDelBill, setConfirmDelBill] = useState(false);
  const [toast, setToast] = useState<{ type: ToastType; text: string } | null>(null);
  const [confirmDel, setConfirmDel] = useState<TouVersion | null>(null);
  const now = useMemo(() => new Date(), []);

  const notify = (text: string, type: ToastType = 'success') => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3200);
  };

  const activeMonth = date.slice(0, 7);
  const activeBill = useMemo(
    () => settlements.find((s) => s.billMonth === activeMonth) ?? null,
    [settlements, activeMonth]
  );
  const setDateInMonth = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return;
    const day = Math.min(Number(date.slice(8, 10)) || 1, new Date(y, m, 0).getDate());
    setDate(`${ym}-${pad2(day)}`);
  };

  const curve = useMemo(
    () => buildPriceCurve(versions, date, mode, tab, activeBill),
    [versions, date, mode, tab, activeBill]
  );
  const summary = useMemo(() => (curve ? summarizeCurve(curve, now) : null), [curve, now]);

  const openCreate = () => setDraft({
    startDate: '', endDate: '', hours: Array(24).fill(null), prices: zeroPrices(),
  });

  const openEdit = (v: TouVersion) => setDraft({
    id: v.id, startDate: v.startDate, endDate: v.endDate, hours: [...v.hours], prices: { ...v.prices },
  });

  const handleSync = (d: TouDraft) => {
    const latest = sortVersionsDesc(versions)[0];
    if (!latest) { notify('暂无可同步的电价版本', 'warning'); return; }
    onChangeSync(d, latest);
  };

  const onChangeSync = (d: TouDraft, latest: TouVersion) => {
    setDraft({ ...d, hours: [...latest.hours], prices: { ...latest.prices } });
    notify('已同步最新电价', 'info');
  };

  const save = (d: TouDraft): string | null => {
    const err = validateDraft(d, versions);
    if (err) return err;
    const t = new Date();
    const updatedAt = `${fmtYmd(t)} ${pad2(t.getHours())}:${pad2(t.getMinutes())}:${pad2(t.getSeconds())}`;
    const version: TouVersion = {
      id: d.id ?? `tou_${Date.now()}`,
      startDate: d.startDate,
      endDate: d.endDate,
      hours: d.hours as TouType[],
      prices: { ...d.prices },
      updatedAt,
    };
    setVersions((prev) => sortVersionsDesc([...prev.filter((v) => v.id !== version.id), version]));
    setDraft(null);
    if (!(version.startDate <= date && date <= version.endDate)) setDate(version.startDate);
    notify('电价配置已保存');
    return null;
  };

  return (
    <div className="w-full flex flex-col gap-4">
      <Tabs
        className={cx(SECTION_CARD, 'px-4 !border-0')}
        value={tab}
        onChange={(k) => setTab(k as 'grid' | 'pv')}
        items={[
          { key: 'grid', label: '电网购电' },
          { key: 'pv', label: '光伏售电' },
        ]}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-4 items-stretch">
        <PriceTrendCard
          curve={curve}
          date={date}
          onDateChange={setDate}
          mode={mode}
          onModeChange={setMode}
          showModeToggle={tab === 'grid'}
        />
        <PriceDetailCard summary={summary} date={date} />
      </div>

      {tab === 'grid' && settlements.length > 0 && (
        <SettlementBillCard
          bills={settlements}
          active={activeBill}
          activeMonth={activeMonth}
          onMonthChange={setDateInMonth}
          onUpload={() => setBillModalOpen(true)}
          onDelete={() => setConfirmDelBill(true)}
        />
      )}

      {tab === 'grid' && (
        <TariffTable
          versions={versions}
          onCreate={openCreate}
          onEdit={openEdit}
          onDelete={setConfirmDel}
          autoSync={autoSync}
          onAutoSyncChange={(v) => {
            setAutoSync(v);
            notify(v ? '已开启自动同步电价' : '已关闭自动同步电价', 'info');
          }}
          onUploadBill={() => setBillModalOpen(true)}
        />
      )}

      {billModalOpen && (
        <BillAnalysisModal
          open
          onClose={() => setBillModalOpen(false)}
          onConfirm={(bill) => {
            setSettlements((prev) => [...prev.filter((s) => s.billMonth !== bill.billMonth), bill]);
            setDateInMonth(bill.billMonth);
            setMode('fixed');
            notify(`${bill.billMonth} 用户结算电价已应用，真实电价曲线已叠加至参考分时电价`);
          }}
        />
      )}

      {confirmDelBill && (
        <DrConfirm
          title="删除用户结算电价"
          message={`确认删除 ${activeMonth} 的真实电费账单与用户结算电价？参考分时电价不受影响。`}
          confirmText="删除"
          danger
          onCancel={() => setConfirmDelBill(false)}
          onConfirm={() => {
            setSettlements((prev) => prev.filter((s) => s.billMonth !== activeMonth));
            setConfirmDelBill(false);
            notify(`${activeMonth} 用户结算电价已删除`, 'info');
          }}
        />
      )}

      {draft && (
        <TariffDrawer
          draft={draft}
          onClose={() => setDraft(null)}
          onChange={setDraft}
          onSave={save}
          onSync={handleSync}
        />
      )}

      {toast && <DrToast type={toast.type} text={toast.text} />}

      {confirmDel && (
        <DrConfirm
          title="删除电价配置"
          message={`确认删除 ${confirmDel.startDate}~${confirmDel.endDate} 的电价配置？删除后该区间不再有参考分时电价。`}
          confirmText="删除"
          danger
          onCancel={() => setConfirmDel(null)}
          onConfirm={() => {
            setVersions((prev) => prev.filter((v) => v.id !== confirmDel.id));
            setConfirmDel(null);
            notify('电价配置已删除');
          }}
        />
      )}
    </div>
  );
};

export default TariffConfigPage;
