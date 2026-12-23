/* ==========================================================================
   电价配置页（对齐生产）
   --------------------------------------------------------------------------
   结构：
     · Tab：电费路灯 / 光伏售电（电费路灯有配置数据，光伏售电为空态）
     · 24 小时电价趋势：阶梯图，图例按五档分时
     · 当前电价详情：当日最高 / 最低 / 当前时段电价
     · 固定分时电价：按生效日期分组展示分时时段 + 电价，可新增 / 编辑
     · 电价配置抽屉：日期 + 24 格逐小时点选 + 五档电价
   ========================================================================== */

import React, { useMemo, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip, ResponsiveContainer,
} from 'recharts';
import { Plus } from 'lucide-react';
import {
  Button, DatePicker, Input, Table, TBody, TD, TDNum, TH, THead, TR, Badge, EmptyState,
} from '../design-system/components';
import { Drawer } from '../design-system/components/Overlay';
import { cx } from '../design-system/components/shared';
import { Tabs } from '../design-system/components/Tabs';
import {
  TouType, TouVersion, TouSegment, TOU_TYPES, TOU_TYPE_CLS, TOU_CELL_CLS,
  INITIAL_TOU_VERSIONS, mergeHours, rangeText, typeRanges, buildPriceStep, versionForDate,
  sortVersionsDesc, validateVersion, touAt,
} from './tariffData';

/* ------------------------------ 常量 ------------------------------ */

const SECTION_CARD = 'bg-ds-surface rounded-ds-card border border-ds-border shadow-ds-1';
const X_TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24];
const fmtMoney = (n: number) => n.toFixed(4);
const fmtHour = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** 图例：与充电桩监控的分时配色一致 */
const LEGEND: Array<{ type: TouType; color: string }> = [
  { type: '尖峰', color: 'var(--ds-danger)' },
  { type: '高峰', color: 'var(--ds-warning)' },
  { type: '平段', color: 'var(--ds-info)' },
  { type: '低谷', color: 'var(--ds-primary)' },
  { type: '深谷', color: 'var(--ds-secondary)' },
];

/** 生产表格的时段按类型分行：尖峰在前，同类相邻段不合并 */
const buildTableRows = (hours: TouType[]): TouSegment[] => {
  const order: TouType[] = ['尖峰', '高峰', '平段', '低谷', '深谷'];
  const segs = mergeHours(hours);
  return order.flatMap((t) => segs.filter((s) => s.type === t));
};

/* ------------------------------ 图表 ------------------------------ */

const PriceTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload as { hour: number; price: number; touType: TouType } | undefined;
  if (!p) return null;
  return (
    <div className="bg-ds-elevated border border-ds-border rounded-ds-block shadow-ds-2 px-3 py-2 min-w-[168px]">
      <div className="text-ds-caption font-mono text-ds-text-secondary mb-1">{fmtHour(Math.min(p.hour, 23))}</div>
      <div className="text-ds-body font-mono font-semibold text-ds-text">
        {fmtMoney(p.price)}
        <span className="ml-0.5 font-normal text-ds-text-tertiary text-ds-caption">元/kWh</span>
      </div>
      <Badge className={cx('mt-1.5', TOU_TYPE_CLS[p.touType])}>{p.touType}</Badge>
    </div>
  );
};

const PriceTrend: React.FC<{ version: TouVersion | null; date: string; onDateChange: (d: string) => void }> = ({
  version,
  date,
  onDateChange,
}) => {
  const data = useMemo(() => buildPriceStep(version), [version]);
  const currentHour = new Date().getHours();
  const currentType = version ? touAt(version, currentHour) : null;
  const currentPrice = currentType && version ? version.prices[currentType] : 0;

  return (
    <div className={cx(SECTION_CARD, 'p-5 flex flex-col min-w-0')}>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
        <span className="text-ds-h3 font-semibold text-ds-text">24小时电价趋势</span>
        <DatePicker value={date} onChange={(e) => onDateChange(e.target.value)} className="w-36" />
      </div>
      <div className="flex items-center gap-4 text-ds-caption text-ds-text-secondary mb-1 flex-wrap">
        {LEGEND.map((l) => (
          <span key={l.type} className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 rounded-ds-tag shrink-0" style={{ backgroundColor: l.color }} />
            {l.type}
          </span>
        ))}
      </div>

      {version ? (
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--ds-chart-grid)" vertical={false} />
            <XAxis
              dataKey="hour"
              type="number"
              domain={[0, 24]}
              ticks={X_TICKS}
              tickFormatter={(h: number) => fmtHour(Math.min(h, 23))}
              tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
              tickLine={false}
              axisLine={{ stroke: 'var(--ds-border-default)' }}
            />
            <YAxis
              tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
              axisLine={false}
              tickLine={false}
              width={40}
              tickFormatter={(v: number) => v.toFixed(1)}
            />
            <ReTooltip content={<PriceTooltip />} />
            <Area
              type="stepAfter"
              dataKey="price"
              name="电价"
              stroke="var(--ds-primary)"
              fill="var(--ds-primary-soft)"
              fillOpacity={0.6}
              strokeWidth={1.6}
              dot={false}
              activeDot={{ r: 3 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <EmptyState
          icon={<Plus className="w-6 h-6" />}
          title="该日期暂无电价配置"
          description="请选择已有生效版本的日期，或新增电价配置"
        />
      )}

      {version && (
        <div className="flex items-center gap-4 mt-1 text-ds-caption text-ds-text-secondary flex-wrap">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-ds-pill shrink-0" style={{ backgroundColor: 'var(--ds-primary)' }} />
            当前时段 {fmtHour(currentHour)} · {currentType} {fmtMoney(currentPrice)} 元/kWh
          </span>
          <span>执行版本：{version.effectDate} 起生效</span>
        </div>
      )}
    </div>
  );
};

/* ------------------------------ 当前电价详情 ------------------------------ */

const PriceDetailCard: React.FC<{ version: TouVersion | null; date: string }> = ({ version, date }) => {
  const currentHour = new Date().getHours();
  const currentType = version ? touAt(version, currentHour) : null;
  const currentPrice = currentType && version ? version.prices[currentType] : 0;
  // 最高 / 最低只在「当天实际出现的分时类型」里取，未配置的类型不参与
  const usedTypes = version ? TOU_TYPES.filter((t) => version.hours.includes(t)) : [];
  const maxType = usedTypes.length ? usedTypes.reduce((a, b) => (version!.prices[a] >= version!.prices[b] ? a : b)) : null;
  const minType = usedTypes.length ? usedTypes.reduce((a, b) => (version!.prices[a] <= version!.prices[b] ? a : b)) : null;
  const maxPrice = version && maxType ? version.prices[maxType] : 0;
  const minPrice = version && minType ? version.prices[minType] : 0;

  const row = (label: string, sub: string, value: string, tone?: string) => (
    <div className="flex items-center justify-between gap-3 rounded-ds-block bg-ds-subtle px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="text-ds-body text-ds-text">{label}</div>
        <div className="text-ds-caption text-ds-text-tertiary font-mono mt-0.5 truncate" title={sub}>{sub}</div>
      </div>
      <div className={cx('text-ds-h2 font-semibold font-mono shrink-0', tone ?? 'text-ds-text')}>{value}</div>
    </div>
  );

  return (
    <div className={cx(SECTION_CARD, 'p-5 flex flex-col')}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-ds-h3 font-semibold text-ds-text">当前电价详情</span>
        <span className="text-ds-body font-mono text-ds-text-secondary">{date}</span>
      </div>
      <div className="flex flex-col gap-2.5">
        {row(
          '当前时段电价',
          version && currentType ? `${fmtHour(currentHour)}-${fmtHour(Math.min(currentHour + 1, 24))} · ${currentType}` : '--',
          version && currentType ? `¥ ${fmtMoney(currentPrice)}` : '--',
        )}
        {row(
          '当日最高电价',
          version && maxType ? typeRanges(version.hours, maxType) : '--',
          version && maxType ? `¥ ${fmtMoney(maxPrice)}` : '--',
          'text-ds-danger-text',
        )}
        {row(
          '当日最低电价',
          version && minType ? typeRanges(version.hours, minType) : '--',
          version && minType ? `¥ ${fmtMoney(minPrice)}` : '--',
          'text-ds-primary-text',
        )}
      </div>
    </div>
  );
};

/* ------------------------------ 固定分时电价表 ------------------------------ */

const ROW_H = 'h-[var(--ds-table-row-height)] flex items-center border-b border-ds-border-subtle last:border-b-0';

const TariffTable: React.FC<{
  versions: TouVersion[];
  date: string;
  onEdit: (v: TouVersion) => void;
  onCreate: () => void;
}> = ({ versions, date, onEdit, onCreate }) => {
  // 当前生效的那一版排最前，其余按生效日期倒序
  const current = versionForDate(versions, date);
  const ordered = sortVersionsDesc(versions).sort((a, b) => {
    if (a === current) return -1;
    if (b === current) return 1;
    return 0;
  });

  return (
    <div className={cx(SECTION_CARD, 'overflow-hidden')}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-ds-border">
        <span className="text-ds-h3 font-semibold text-ds-text">固定分时电价</span>
        <div className="flex items-center gap-3">
          <span className="text-ds-caption text-ds-text-tertiary">按生效日期管理，同一天只执行一版电价</span>
          <Button variant="primary" size="sm" onClick={onCreate}>
            <Plus className="w-3.5 h-3.5" />
            新增电价配置
          </Button>
        </div>
      </div>
      <Table className="text-left">
        <THead>
          <TR>
            <TH className="w-44">适用日期</TH>
            <TH>适用时段</TH>
            <TH className="w-24">电价类型</TH>
            <TH className="w-36 text-right">电价（元/kWh）</TH>
            <TH className="w-44">更新时间</TH>
            <TH className="w-24 text-center">操作</TH>
          </TR>
        </THead>
        <TBody>
          {ordered.length === 0 && (
            <tr>
              <td colSpan={6} className="py-12 text-center text-ds-text-3">暂无电价配置</td>
            </tr>
          )}
          {ordered.map((v) => {
            const rows = buildTableRows(v.hours);
            // 紧邻的下一版生效日 = 本版失效日；取比本版晚的最早一版
            const next = versions
              .filter((x) => x.effectDate > v.effectDate)
              .sort((a, b) => (a.effectDate < b.effectDate ? -1 : 1))[0];
            const endDate = next ? next.effectDate : '至今';
            const isCurrent = v === current;
            return (
              <TR key={v.effectDate}>
                <TD className="align-top font-mono text-ds-text-2">
                  <div className="flex items-center gap-2">
                    <span>{v.effectDate}</span>
                    <span className="text-ds-text-tertiary">~</span>
                    <span>{endDate}</span>
                  </div>
                  {isCurrent && <Badge tone="primary" className="mt-1">执行中</Badge>}
                </TD>
                <TD className="align-top">
                  {rows.map((seg) => (
                    <div key={`t-${seg.type}-${seg.from}`} className={cx(ROW_H, 'font-mono')}>
                      {rangeText(seg.from, seg.to)}
                    </div>
                  ))}
                </TD>
                <TD className="align-top">
                  {rows.map((seg) => (
                    <div key={`y-${seg.type}-${seg.from}`} className={ROW_H}>
                      <Badge className={cx('!px-1.5', TOU_TYPE_CLS[seg.type])}>{seg.type}</Badge>
                    </div>
                  ))}
                </TD>
                <TDNum className="align-top">
                  {rows.map((seg) => (
                    <div key={`p-${seg.type}-${seg.from}`} className={cx(ROW_H, 'justify-end')}>
                      {fmtMoney(v.prices[seg.type])}
                    </div>
                  ))}
                </TDNum>
                <TD className="align-top font-mono text-ds-text-2" rowSpan={undefined}>
                  <div className={ROW_H}>{v.updatedAt}</div>
                </TD>
                <TD className="align-top text-center">
                  <div className={ROW_H}>
                    <Button variant="ghost" size="sm" onClick={() => onEdit(v)}>
                      编辑
                    </Button>
                  </div>
                </TD>
              </TR>
            );
          })}
        </TBody>
      </Table>
    </div>
  );
};

/* ------------------------------ 电价配置抽屉 ------------------------------ */

/** 今天所在月的下一个月 1 号，作为新版本的默认生效日期（12 月要跨年） */
const nextMonthFirst = (): string => {
  const d = new Date();
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`;
};

const todayStr = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const emptyVersion = (base: TouVersion | null, defaultDate?: string): TouVersion => ({
  effectDate: defaultDate || nextMonthFirst(),
  hours: base ? [...base.hours] : (Array(24).fill('平段') as TouType[]),
  prices: base ? { ...base.prices } : { 尖峰: 0, 高峰: 0, 平段: 0, 低谷: 0, 深谷: 0 },
  updatedAt: `${todayStr()} ${String(new Date().getHours()).padStart(2, '0')}:00:00`,
});

interface DrawerState {
  version: TouVersion;
  /** 新建时为 null；编辑既有版本时带原日期 */
  originDate: string | null;
}

const TariffDrawer: React.FC<{
  state: DrawerState | null;
  onClose: () => void;
  onPatch: (v: TouVersion) => void;
  onSave: (v: TouVersion, originDate: string | null) => string | null;
}> = ({ state, onClose, onPatch, onSave }) => {
  const [error, setError] = useState<string | null>(null);
  const [brushType, setBrushType] = useState<TouType>('平段');
  const [dragging, setDragging] = useState(false);

  if (!state) return null;
  const { version: v, originDate } = state;

  const patchHours = (hours: TouType[]) => {
    setError(null);
    onPatch({ ...v, hours });
  };

  const paint = (h: number) => patchHours(v.hours.map((old, i) => (i === h ? brushType : old)));

  return (
    <Drawer
      open
      onClose={onClose}
      title="电价配置"
      placement="right"
      size={520}
      footer={
        <>
          <Button variant="tertiary" onClick={onClose}>取消</Button>
          <Button
            variant="primary"
            onClick={() => {
              const err = (v.effectDate ? null : '请选择适用日期') ?? validateVersion(v) ?? onSave(v, originDate);
              if (err) setError(err);
            }}
          >
            保存
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <span className="text-ds-label text-ds-text-2 shrink-0">适用日期</span>
          <DatePicker
            value={v.effectDate}
            onChange={(e) => {
              onPatch({ ...v, effectDate: e.target.value });
              setError(null);
            }}
            className="w-40"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-ds-label text-ds-text-2">分时选择</span>
          <div className="flex items-center gap-1 flex-wrap">
            {TOU_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setBrushType(t)}
                className={cx(
                  'px-2 h-[var(--ds-control-height-sm)] rounded-ds-control border text-ds-caption font-medium cursor-pointer transition-colors',
                  brushType === t ? 'border-ds-primary ring-2 ring-[var(--ds-focus-ring)]' : 'border-ds-border-2 hover:border-ds-border-strong',
                  TOU_TYPE_CLS[t],
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* 24 格网格：先选分时类型，再点/拖选小时格 */}
        <div className="select-none">
          <div className="grid grid-cols-12 gap-1 mb-1">
            {Array.from({ length: 24 }, (_, h) => h).map((h) => (
              <div key={`lab-${h}`} className="text-center text-ds-caption text-ds-text-tertiary font-mono">
                {h}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-12 gap-1">
            {v.hours.map((t, h) => (
              <div
                key={h}
                role="button"
                aria-label={`${h} 点 ${t}`}
                onMouseDown={() => {
                  setDragging(true);
                  paint(h);
                }}
                onMouseEnter={() => {
                  if (dragging) paint(h);
                }}
                onMouseUp={() => setDragging(false)}
                className={cx(
                  'h-9 rounded-ds-control border cursor-pointer transition-colors flex items-center justify-center',
                  TOU_CELL_CLS[t],
                  brushType === t ? 'border-ds-primary' : 'border-ds-border-subtle hover:border-ds-border-strong',
                )}
                title={`${h}:00-${h + 1}:00 ${t}`}
              >
                <span className="text-ds-caption text-ds-text-2">{t}</span>
              </div>
            ))}
          </div>
          <div className="text-ds-caption text-ds-text-tertiary mt-2">先选分时类型，再点击或拖选小时格；24 格全部填满后可保存</div>
        </div>

        <div className="flex flex-col gap-2.5">
          <span className="text-ds-label text-ds-text-2">电价（元/kWh）</span>
          {TOU_TYPES.map((t) => (
            <div key={t} className="flex items-center gap-3">
              <span className={cx('w-14 text-center', Badge ? 'text-ds-body' : '')}>
                <Badge className={cx('!px-1.5', TOU_TYPE_CLS[t])}>{t}</Badge>
              </span>
              <Input
                type="number"
                step="0.0001"
                min="0"
                value={v.prices[t]}
                onChange={(e) => {
                  onPatch({ ...v, prices: { ...v.prices, [t]: Number(e.target.value) } });
                  setError(null);
                }}
                wrapperClassName="flex-1"
              />
              <span className="text-ds-caption text-ds-text-tertiary shrink-0">元/kWh</span>
            </div>
          ))}
        </div>

        {error && <div className="text-ds-caption text-ds-danger-text">{error}</div>}
      </div>
    </Drawer>
  );
};

/* ------------------------------ 页面 ------------------------------ */

const TariffConfigPage: React.FC = () => {
  const [subTab, setSubTab] = useState<'grid' | 'pv'>('grid');
  const [versions, setVersions] = useState<TouVersion[]>(INITIAL_TOU_VERSIONS);
  const [date, setDate] = useState('2026-12-22');
  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const version = useMemo(() => versionForDate(versions, date), [versions, date]);

  const notify = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(null), 3200);
  };

  const openCreate = () => setDrawer({ version: emptyVersion(version, version ? undefined : date), originDate: null });
  const openEdit = (v: TouVersion) => setDrawer({ version: { ...v, hours: [...v.hours] }, originDate: v.effectDate });

  const handleSave = (v: TouVersion, originDate: string | null): string | null => {
    const dup = versions.find((x) => x.effectDate === v.effectDate && x.effectDate !== originDate);
    if (dup) return `${v.effectDate} 已存在电价配置，请直接编辑该版本`;
    const stamped: TouVersion = {
      ...v,
      updatedAt: `${todayStr()} ${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}:${String(new Date().getSeconds()).padStart(2, '0')}`,
    };
    setVersions((prev) => {
      const rest = prev.filter((x) => x.effectDate !== originDate);
      return sortVersionsDesc([...rest, stamped]);
    });
    setDrawer(null);
    setDate(v.effectDate);
    notify('电价配置已保存');
    return null;
  };

  return (
    <div className="w-full flex flex-col gap-4">
      <Tabs
        className={cx(SECTION_CARD, 'px-4 !border-0')}
        value={subTab}
        onChange={(k) => setSubTab(k as 'grid' | 'pv')}
        items={[
          { key: 'grid', label: '电费路灯' },
          { key: 'pv', label: '光伏售电' },
        ]}
      />

      {subTab === 'grid' ? (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4 items-stretch">
            <PriceTrend version={version} date={date} onDateChange={setDate} />
            <PriceDetailCard version={version} date={date} />
          </div>

          {version ? (
            <TariffTable versions={versions} date={date} onEdit={openEdit} onCreate={openCreate} />
          ) : (
            <div className={cx(SECTION_CARD, 'p-6 flex items-center justify-between gap-4 flex-wrap')}>
              <div className="flex items-center gap-3">
                <span className="text-ds-h3 font-semibold text-ds-text">固定分时电价</span>
                <span className="text-ds-secondary text-ds-text-tertiary">{date} 无生效电价，选择其他日期或新增配置</span>
              </div>
              <Button variant="primary" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" />
                新增电价配置
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className={cx(SECTION_CARD, 'px-6 py-16 flex flex-col items-center justify-center')}>
          <EmptyState
            icon={<Plus className="w-6 h-6" />}
            title="光伏售电电价未配置"
            description="该站点暂无光伏售电电价，配置后在此展示分时趋势与明细"
            action={<Button variant="primary" onClick={openCreate}>新增电价配置</Button>}
          />
        </div>
      )}

      <TariffDrawer state={drawer} onClose={() => setDrawer(null)} onPatch={(nv) => setDrawer((d) => (d ? { ...d, version: nv } : d))} onSave={handleSave} />

      {toast && (
        <div className="fixed top-4 right-4 z-[var(--ds-z-toast)] px-4 py-3 rounded-ds-block shadow-ds-2 border bg-ds-success-soft text-ds-success-text border-[var(--ds-primary-border)] text-ds-body font-medium">
          {toast}
        </div>
      )}
    </div>
  );
};

export default TariffConfigPage;
