/* ==========================================================================
   系统监控 · 充电桩监控
   --------------------------------------------------------------------------
   两个 tab：
     实时监控 —— 充电桩群 → 充电桩 → 充电枪 三层拓扑，每张卡片带指标与历史入口
     数据分析 —— 充 / 放电启动次数分时饼图、功率趋势双轴图、按时段颗粒度的统计表

   为什么拓扑用「绝对定位 + 手画连线」而不是现成的流程图库：
   这个拓扑是严格的 1 → N → M 树，层级和每层卡片的尺寸都固定，
   手算坐标几十行就够，不用为此引一个图编辑库。
   ========================================================================== */

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  History as HistoryIcon,
  RotateCcw,
  ChevronDown,
  Search,
} from 'lucide-react';

import {
  GUN_STATE_TONE,
  GUN_STATE_TEXT,
  STATE_LEGEND,
  PILES,
  PILE_GROUP,
  SITE,
  DAY_MINUTES,
  MAX_RANGE_DAYS,
  TOU_PERIODS,
  achieveRate,
  buildDayHistory,
  buildDischargeStartStats,
  type StartStat,
  buildStartStats,
  buildStats,
  buildTrend,
  daysBetween,
  eachDay,
  fmt2,
  groupPower,
  pilePower,
  minuteLabel,
  ymd,
  type Granularity,
  type GunState,
  type HistoryRow,
  type Pile,
} from './chargerMonitorData';

/* ---------- 图标：占位，正式由 UI 出图 ---------- */

const PileGroupIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M7 9h4M7 13h4M13 8v8M13 8h4v4h-4" />
  </svg>
);

const PileIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="3" width="10" height="18" rx="2" />
    <path d="M9 7l-1.5 3h3L9 13" />
    <path d="M17 8h1a2 2 0 0 1 2 2v5a1.5 1.5 0 0 1-3 0v-2" />
  </svg>
);

const GunIcon: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 10h11a3 3 0 0 1 3 3v0a3 3 0 0 1-3 3H4z" />
    <path d="M18 11l2-2V6h-3" />
    <path d="M4 10V8a2 2 0 0 1 2-2h5" />
    <path d="M7 13h4" />
  </svg>
);

/* ---------- 通用小件 ---------- */

const CardShell: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-ds-surface rounded-ds-card border border-slate-100 shadow-ds-1 ${className}`}>{children}</div>
);

/** 数值 + 名称，竖排。null 展示 --，数值字体统一用等宽 */
const Metric: React.FC<{ label: string; value: string; big?: boolean }> = ({ label, value, big }) => (
  <div className="min-w-0">
    <div className={`font-mono font-bold text-ds-text-primary leading-tight truncate ${big ? 'text-ds-h1' : 'text-ds-body'}`}>
      {value}
    </div>
    <div className={`text-ds-text-tertiary ${big ? 'text-ds-secondary mt-0.5' : 'text-ds-secondary mt-0.5'}`}>{label}</div>
  </div>
);

/** 横排「名称：值」，用在枪卡片底部的两列指标区。单行不换行 */
const Kv: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="min-w-0 flex items-baseline gap-1 text-ds-caption leading-[18px] whitespace-nowrap">
    <span className="text-ds-text-tertiary shrink-0">{label}：</span>
    <span className="font-mono text-ds-text-secondary">{value}</span>
  </div>
);

/** 整行指标：标签贴左、值贴右。桩 / 群卡片用。
 *  实测「今日充电量：」标签就要 72px，200 宽卡片里两列各只有 81px 放不下，只能单列 */
const KvRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-baseline justify-between gap-2 text-ds-secondary leading-[18px]">
    <span className="text-ds-text-tertiary shrink-0">{label}</span>
    <span className="font-mono font-bold text-ds-text-secondary">{value}</span>
  </div>
);

const StatusPill: React.FC<{ state: GunState }> = ({ state }) => {
  const tone = GUN_STATE_TONE[state];
  return (
    <span
      className="px-1.5 py-px rounded-ds-tag text-ds-secondary font-medium border whitespace-nowrap"
      style={{ color: tone.text, background: tone.bg, borderColor: tone.border }}
    >
      {GUN_STATE_TEXT[state]}
    </span>
  );
};

const HistoryButton: React.FC<{ onClick: () => void; title: string }> = ({ onClick, title }) => (
  <button
    onClick={onClick}
    title={title}
    className="p-1 rounded-ds-control text-ds-primary-text hover:text-ds-primary-text hover:bg-ds-primary-soft transition-colors"
  >
    <HistoryIcon size={15} />
  </button>
);

/** 页面级 tab：下划线式，和其他监控页一致 */
const PageTabs: React.FC<{ value: 'realtime' | 'analysis'; onChange: (v: 'realtime' | 'analysis') => void }> = ({
  value,
  onChange,
}) => (
  <div className="flex items-center gap-6 border-b border-ds-border">
    {[
      { key: 'realtime' as const, label: '实时监控' },
      { key: 'analysis' as const, label: '数据分析' },
    ].map((t) => (
      <button
        key={t.key}
        onClick={() => onChange(t.key)}
        className={`relative pb-2.5 text-ds-h3 transition-colors ${
          value === t.key ? 'font-black text-ds-text-primary' : 'font-bold text-ds-text-tertiary hover:text-ds-text-secondary'
        }`}
      >
        {t.label}
        {value === t.key && <span className="absolute left-0 right-0 -bottom-px h-0.5 rounded-full bg-ds-primary" />}
      </button>
    ))}
  </div>
);

/* ==========================================================================
   历史数据弹窗
   --------------------------------------------------------------------------
   默认当日、全天 24h、1min 粒度。三条线：实时功率、需求功率、功率达成率。
   主图下方是缩略轴：拖动两端手柄缩小查看窗口，双击复位。
   ========================================================================== */

const C_OUT = 'var(--ds-chart-3)';
const C_NEED = 'var(--ds-info)';
const C_RATE = 'var(--ds-secondary)';
const C_PEAK = 'var(--ds-primary)';
/** 放电功率。和 STATE_LEGEND 里「放电中」同色 */
const C_DIS = 'var(--ds-info)';

const HistoryModal: React.FC<{ title: string; onClose: () => void }> = ({ title, onClose }) => {
  const today = ymd(new Date());
  const [date, setDate] = useState(today);
  /** 查看窗口（分钟序号），null = 全天 */
  const [range, setRange] = useState<[number, number] | null>(null);

  const full = useMemo(() => buildDayHistory(date), [date]);

  useEffect(() => {
    setRange(null);
  }, [date]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const win: [number, number] = range ?? [0, DAY_MINUTES - 1];
  const rows = useMemo(() => full.filter((r) => r.m >= win[0] && r.m <= win[1]), [full, win]);

  return (
    <div className="ds-overlay " onClick={onClose}>
      <div
        className="w-[880px] max-w-full bg-ds-surface rounded-ds-card border border-slate-100 shadow-ds-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
          <span className="text-ds-h3 font-black text-ds-text-primary">历史数据</span>
          <div className="flex items-center gap-3">
            <span className="text-ds-secondary text-ds-text-tertiary">{title}</span>
            <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="h-7 px-2 rounded-ds-control border border-ds-border bg-ds-surface text-ds-secondary font-mono text-ds-text-primary outline-none focus:border-emerald-400"
            />
            <button
              onClick={onClose}
              className="p-1.5 rounded-ds-control text-ds-text-tertiary hover:text-ds-text-secondary hover:bg-ds-subtle"
              title="关闭"
            >
              <XIcon />
            </button>
          </div>
        </div>

        <div className="px-5 pt-3 flex items-center justify-center gap-6">
          <Legend color={C_OUT} label="输出功率" dashed />
          <Legend color={C_NEED} label="需求功率" />
          <Legend color={C_DIS} label="放电功率" />
          <Legend color={C_RATE} label="功率达成率" />
        </div>

        <div className="px-5 pt-1 h-[300px] pb-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis
                dataKey="t"
                tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                axisLine={{ stroke: 'var(--ds-border-default)' }}
                tickLine={false}
                minTickGap={56}
                padding={{ left: 12, right: 12 }}
              />
              <YAxis
                yAxisId="kw"
                tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                axisLine={false}
                tickLine={false}
                width={48}
                domain={[0, 'auto']}
                tickFormatter={(v: number) => String(Math.round(v))}
              />
              <YAxis
                yAxisId="pct"
                orientation="right"
                domain={[0, 100]}
                tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                axisLine={false}
                tickLine={false}
                width={40}
                tickFormatter={(v: number) => String(Math.round(v))}
              />
              <Tooltip content={<HistoryTooltip />} />
              <Line
                yAxisId="kw"
                type="monotone"
                dataKey="disP"
                name="放电功率"
                stroke={C_DIS}
                strokeWidth={1.6}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
              <Line
                yAxisId="kw"
                type="monotone"
                dataKey="needP"
                name="需求功率"
                stroke={C_NEED}
                strokeWidth={1.6}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
              <Line
                yAxisId="kw"
                type="monotone"
                dataKey="outP"
                name="输出功率"
                stroke={C_OUT}
                strokeWidth={1.6}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
              <Line
                yAxisId="pct"
                type="monotone"
                dataKey="rate"
                name="功率达成率"
                stroke={C_RATE}
                strokeWidth={1.6}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* 单位说明贴在图下方，轴上只留刻度，图面更干净 */}
        <div className="px-5 mt-1 flex justify-between text-ds-caption text-ds-disabled">
          <span>左轴 kW · 右轴 %</span>
          <span>1min 粒度 · 共 {rows.length} 个点</span>
        </div>

        <Brush
          data={full}
          value={win}
          onChange={(a, b) => setRange([a, b])}
        />

        <div className="px-5 pb-3 flex items-center justify-between text-ds-caption text-ds-disabled">
          <span>拖动两端手柄缩小查看范围，双击复位</span>
          <span>{minuteLabel(win[0])} ~ {minuteLabel(win[1])}</span>
        </div>
      </div>
    </div>
  );
};

const XIcon: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M18 6 6 18M6 6l12 12" />
  </svg>
);

/**
 * 缩略轴：把全天曲线压成一条小图，上面盖一个可拖的窗口。
 * 自己画而不是用 recharts 的 <Brush>：那个组件自带滑块样式很难和零碳平台的绿主色对上，
 * 而且窗口要同时驱动主图，逻辑本来就很简单。
 */
const Brush: React.FC<{
  data: HistoryRow[];
  value: [number, number];
  onChange: (a: number, b: number) => void;
}> = ({ data, value, onChange }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<'l' | 'r' | 'move' | null>(null);

  const width = ref.current?.clientWidth ?? 0;
  const pct = (m: number) => (m / (DAY_MINUTES - 1)) * 100;

  const toMinute = (clientX: number) => {
    const rect = ref.current!.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.round(ratio * (DAY_MINUTES - 1));
  };

  const onMove = (e: React.PointerEvent) => {
    if (!drag || !ref.current) return;
    const m = toMinute(e.clientX);
    if (drag === 'l') onChange(Math.min(m, value[1] - 5), value[1]);
    else if (drag === 'r') onChange(value[0], Math.max(m, value[0] + 5));
    else {
      const span = value[1] - value[0];
      const start = Math.min(Math.max(m - span / 2, 0), DAY_MINUTES - 1 - span);
      onChange(Math.round(start), Math.round(start + span));
    }
  };

  /** 缩略曲线：每 5 分钟取一个点，画成折线 path */
  const path = useMemo(() => {
    const pts = data.filter((_, i) => i % 5 === 0);
    const max = Math.max(1, ...pts.map((p) => p.outP ?? 0));
    return pts
      .map((p, i) => {
        const x = (i / (pts.length - 1)) * 100;
        const y = 100 - ((p.outP ?? 0) / max) * 100;
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
  }, [data]);

  return (
    <div
      ref={ref}
      className="mx-5 mt-2 h-10 relative select-none rounded-ds-control bg-emerald-50/60 border border-emerald-100 overflow-hidden cursor-pointer"
      onPointerMove={onMove}
      onPointerUp={() => setDrag(null)}
      onPointerLeave={() => setDrag(null)}
      onDoubleClick={() => onChange(0, DAY_MINUTES - 1)}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        <path d={path} fill="none" stroke="#6EE7B7" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* 查看窗口 */}
      <div
        className="absolute top-0 bottom-0 border-x-2 border-emerald-500 bg-white/40 cursor-grab"
        style={{ left: `${pct(value[0])}%`, width: `${pct(value[1]) - pct(value[0])}%` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag('move');
        }}
      >
        <span
          className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 w-1.5 h-5 rounded-full bg-ds-primary cursor-ew-resize"
          onPointerDown={(e) => {
            e.stopPropagation();
            setDrag('l');
          }}
        />
        <span
          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-1.5 h-5 rounded-full bg-ds-primary cursor-ew-resize"
          onPointerDown={(e) => {
            e.stopPropagation();
            setDrag('r');
          }}
        />
      </div>
    </div>
  );
};

/** 启动次数分时环图。充电 / 放电各一张，配色沿用 TOU_PERIODS，中心文字区分 */
const StartPie: React.FC<{ title: string; total: number; list: StartStat[]; tone: string }> = ({ title, total, list, tone }) => {
  // 没量的段不画、不进图例：放电只有尖峰 / 峰段有量，平 / 谷留空只会让环看着缺一块
  const has = list.filter((s) => s.value > 0);
  return (
  <div>
    <div className="relative h-[240px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={has} dataKey="value" nameKey="label" cx="50%" cy="50%" innerRadius={54} outerRadius={84} paddingAngle={2} isAnimationActive={false}
            label={({ label, value }) => `${label} ${value}`}
            labelLine={{ stroke: 'var(--ds-border-default)' }}>
            {has.map((s) => <Cell key={s.key} fill={s.color} />)}
          </Pie>
          <Tooltip formatter={(v: number, n: string) => [`${v} 次`, n]} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute left-1/2 top-[106px] -translate-x-1/2 text-center">
        <div className="font-mono text-ds-display font-black leading-none" style={{ color: tone }}>{total}</div>
        <div className="text-ds-caption text-ds-text-tertiary mt-1">累计启动{title}(次)</div>
      </div>
    </div>
    <div className="flex items-center justify-center gap-3 text-ds-secondary text-ds-text-secondary">
      {has.map((s) => (
        <span key={s.key} className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-ds-tag" style={{ background: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  </div>
  );
};

const Legend: React.FC<{ color: string; label: string; dashed?: boolean }> = ({ color, label, dashed }) => (
  <span className="flex items-center gap-1.5 text-ds-secondary text-ds-text-secondary">
    <span
      className="w-4 h-0.5 rounded-full"
      style={{
        background: dashed
          ? `repeating-linear-gradient(90deg, ${color} 0 3px, transparent 3px 6px)`
          : color,
      }}
    />
    {label}
  </span>
);

const HistoryTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const row: HistoryRow | undefined = payload[0]?.payload;
  if (!row) return null;
  const rows: [string, string, string][] = [
    ['输出功率', fmt2(row.outP), 'kW'],
    ['需求功率', fmt2(row.needP), 'kW'],
    ['放电功率', fmt2(row.disP), 'kW'],
    ['功率达成率', fmt2(row.rate), '%'],
  ];
  return (
    <div className="bg-white/95 backdrop-blur border border-ds-border rounded-ds-card shadow-ds-2 px-3 py-2 min-w-[180px]">
      <div className="text-ds-secondary font-mono font-bold text-ds-text-secondary mb-1.5">{label}</div>
      {rows.map(([k, v, u]) => (
        <div key={k} className="flex items-center justify-between gap-5 text-ds-secondary leading-5">
          <span className="text-ds-text-secondary">{k}</span>
          <span className="font-mono font-bold text-ds-text-primary">
            {v}
            {v !== '--' && <span className="ml-0.5 font-normal text-ds-text-tertiary">{u}</span>}
          </span>
        </div>
      ))}
    </div>
  );
};

/* ==========================================================================
   Tab 1 · 实时监控
   --------------------------------------------------------------------------
   拓扑三层：充电桩群 → 各充电桩 → 各充电枪。卡片宽度固定，层级间距固定，
   用「每层居中」的算法算坐标：父节点对齐到它所有子孙的整体中心。
   ========================================================================== */

/**
 * 各层卡片宽度。按 1512 视口（画布约 1200 宽）下「3 桩 × 2 枪」来定：
 * 3 × (2 × 216 + 8) + 2 × 12 = 1344，比可视宽约 130px，右侧按 PRD 横向拖动查看。
 * 枪卡实测：两列 Kv 每列需要「标签 50 + 值 36 + 间距」≈ 92px，取 216 时列宽 92 刚好。
 * 群 / 桩卡是单行指标（标签 72 + 值 35），190 足够。
 */
const W = { group: 190, pile: 190, gun: 216 };
/** 同层卡片间距 */
const GAP = 8;
/** 相邻两个「充电桩块」之间的间距 */
const BLOCK_GAP = 12;
/** 层与层的纵向间距。连线只需要能看清拐点，不必留太大 */
const LEVEL_GAP = 28;
/** 画布四周留白 */
const PAD = 16;

interface Layed {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  parent?: string;
}

/**
 * 只算每张卡片的 x / y / 宽度；高度由渲染后的实测值回填。
 * viewW = 画布的可视宽度。根节点对齐「可视区中心」而不是内容中心——
 * 内容比画布窄时两者一致；内容更宽需要横向滚动时，根节点仍在第一屏正中。
 */
function layout(
  heights: Record<string, number>,
  viewW: number,
): { nodes: Layed[]; width: number; height: number } {
  const blocks = PILES.map((p) => {
    const gunW = p.guns.length * W.gun + (p.guns.length - 1) * GAP;
    return { pile: p, w: Math.max(W.pile, gunW) };
  });
  const contentW =
    blocks.reduce((a, b) => a + b.w, 0) + (blocks.length - 1) * BLOCK_GAP;
  const width = Math.max(viewW, contentW + PAD * 2);
  const centerX = width / 2;

  const hOf = (id: string, fallback: number) => heights[id] ?? fallback;
  const yGroup = PAD;
  const yPile = yGroup + hOf('group', 150) + LEVEL_GAP;
  const gunTopOf = (pileId: string) => yPile + hOf(pileId, 150) + LEVEL_GAP;
  const maxGunTop = Math.max(...PILES.map((p) => gunTopOf(p.id)));
  const height =
    maxGunTop + Math.max(...PILES.flatMap((p) => p.guns.map((g) => hOf(g.id, 190)))) + PAD;

  const nodes: Layed[] = [];
  nodes.push({ id: 'group', x: centerX - W.group / 2, y: yGroup, w: W.group, h: hOf('group', 150) });

  let x = centerX - contentW / 2;
  blocks.forEach((b) => {
    nodes.push({
      id: b.pile.id,
      x: x + (b.w - W.pile) / 2,
      y: yPile,
      w: W.pile,
      h: hOf(b.pile.id, 150),
      parent: 'group',
    });
    const gunW = b.pile.guns.length * W.gun + (b.pile.guns.length - 1) * GAP;
    let gx = x + (b.w - gunW) / 2;
    b.pile.guns.forEach((g) => {
      nodes.push({ id: g.id, x: gx, y: gunTopOf(b.pile.id), w: W.gun, h: hOf(g.id, 190), parent: b.pile.id });
      gx += W.gun + GAP;
    });
    x += b.w + BLOCK_GAP;
  });
  return { nodes, width, height };
}

const LINK = 'var(--ds-border-default)';

const RealtimePanel: React.FC = () => {
  const [hist, setHist] = useState<string | null>(null);

  /** 卡片真实高度：首次渲染后量一次，之后只在结构变化时重量 */
  const [heights, setHeights] = useState<Record<string, number>>({});
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  /** 画布可视宽度：窗口尺寸变化时重新量，根节点才能跟着居中 */
  const canvasRef = useRef<HTMLDivElement>(null);
  const [viewW, setViewW] = useState(0);

  useLayoutEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const measure = () => setViewW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const next: Record<string, number> = {};
    Object.entries(cardRefs.current).forEach(([id, el]: [string, HTMLDivElement | null]) => {
      if (el) next[id] = el.offsetHeight;
    });
    // 只在数值真的变了的时候才 set，避免「量→重排→再量」循环
    setHeights((prev) => {
      const keys = Object.keys(next);
      const same = keys.length === Object.keys(prev).length && keys.every((k) => prev[k] === next[k]);
      return same ? prev : next;
    });
  }, []);

  const { nodes, width, height } = useMemo(() => layout(heights, viewW), [heights, viewW]);
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const gp = groupPower();

  /** 连线：父底部中心 → 下行 → 横向 → 下行到子顶部。拐点处落一个空心小圆点 */
  const links = nodes
    .filter((n) => n.parent)
    .map((n) => {
      const p = byId[n.parent];
      const x1 = p.x + p.w / 2;
      const y1 = p.y + p.h;
      const x2 = n.x + n.w / 2;
      const y2 = n.y;
      const midY = (y1 + y2) / 2;
      return { d: `M${x1},${y1} L${x1},${midY} L${x2},${midY} L${x2},${y2}`, x1, midY };
    });

  return (
    <div className="flex flex-col gap-2 min-h-0">
      {/* 运行状态提示，与光伏监控保持一致。单独一行，不压卡片 */}
      <div className="shrink-0 flex items-center gap-4 px-3 py-1.5 w-fit rounded-ds-block border border-slate-100 bg-ds-surface text-ds-secondary text-ds-text-secondary">
        {STATE_LEGEND.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      <div
        ref={canvasRef}
        className="relative overflow-auto rounded-ds-card border border-slate-100"
        style={{
          backgroundImage: 'radial-gradient(#E2E8F0 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          backgroundColor: 'var(--ds-bg-subtle)',
          height: 'calc(100vh - 262px)',
          minHeight: 480,
        }}
      >
      <div className="relative" style={{ width, height }}>
        <svg className="absolute inset-0 pointer-events-none" width={width} height={height}>
          {links.map((l, i) => (
            <g key={i}>
              <path d={l.d} fill="none" stroke={LINK} strokeWidth={1.25} strokeDasharray="4 4" />
              <circle cx={l.x1} cy={l.midY} r={3.5} fill="var(--ds-bg-surface)" stroke={LINK} />
            </g>
          ))}
        </svg>

        {nodes.map((n) => {
          const setRef = (el: HTMLDivElement | null) => {
            cardRefs.current[n.id] = el;
          };
          if (n.id === 'group') {
            return (
              <NodeCard key={n.id} node={n} refCb={setRef}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <IconBadge mid>
                      <PileGroupIcon />
                    </IconBadge>
                    <span className="text-ds-h3 font-bold text-ds-text-primary truncate">充电桩群</span>
                  </div>
                  <HistoryButton title="查看历史数据" onClick={() => setHist('充电桩群')} />
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-mono text-ds-h1 font-black text-ds-text-primary leading-none">
                    {fmt2(gp.outP)}
                  </span>
                  <span className="text-ds-caption text-ds-text-tertiary">kW</span>
                </div>
                <div className="text-ds-secondary text-ds-text-tertiary">实时功率</div>
                <div className="mt-2 pt-2 border-t border-dashed border-ds-border">
                  <KvRow label="今日充电量" value={fmt2(PILE_GROUP.todayChargeE)} />
                  <KvRow label="今日放电量" value={fmt2(PILE_GROUP.todayDischargeE)} />
                  <KvRow label="需求功率" value={fmt2(gp.needP)} />
                  <KvRow label="达成率" value={fmt2(achieveRate(gp.outP, gp.needP))} />
                </div>
              </NodeCard>
            );
          }
          const pile = PILES.find((p) => p.id === n.id);
          if (pile) {
            const pw = pilePower(pile);
            return (
              <NodeCard key={n.id} node={n} refCb={setRef}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <IconBadge mid>
                      <PileIcon />
                    </IconBadge>
                    <span className="text-ds-h3 font-bold text-ds-text-primary truncate" title={pile.name}>
                      {pile.name}
                    </span>
                  </div>
                  <HistoryButton title="查看历史数据" onClick={() => setHist(pile.name)} />
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="font-mono text-ds-h1 font-black text-ds-text-primary leading-none">
                    {fmt2(pw.outP)}
                  </span>
                  <span className="text-ds-caption text-ds-text-tertiary">kW</span>
                </div>
                <div className="text-ds-secondary text-ds-text-tertiary">实时功率</div>
                <div className="mt-2 pt-2 border-t border-dashed border-ds-border">
                  <KvRow label="今日充电量" value={fmt2(pile.todayChargeE)} />
                  <KvRow label="今日放电量" value={fmt2(pile.todayDischargeE)} />
                  <KvRow label="需求功率" value={fmt2(pw.needP)} />
                  <KvRow label="达成率" value={fmt2(achieveRate(pw.outP, pw.needP))} />
                </div>
              </NodeCard>
            );
          }
          const gun = PILES.flatMap((p) => p.guns).find((g) => g.id === n.id);
          if (!gun) return null;
          const active = gun.state === 3 || gun.state === 10;
          return (
            <NodeCard key={n.id} node={n} refCb={setRef} tight>
              {/* 标题行：200 宽里右侧要放状态胶囊 + 历史按钮（75px），标题需要 76px，
                  再塞图标就截断。状态由彩色圆点表示，图标省掉 */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ background: GUN_STATE_TONE[gun.state].text }}
                  />
                  <span className="text-ds-secondary font-bold text-ds-text-primary truncate" title={gun.name}>
                    {gun.name}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <StatusPill state={gun.state} />
                  <HistoryButton title="查看历史数据" onClick={() => setHist(gun.name)} />
                </div>
              </div>

              <div className="mt-1.5 grid grid-cols-2 gap-x-2">
                <Metric label="车辆SOC" value={gun.soc === null ? '--' : String(gun.soc)} />
                <Metric label="本次充电量" value={fmt2(gun.chgE)} />
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-dashed border-ds-border grid grid-cols-2 gap-x-1.5 gap-y-0.5">
                <Kv label="实时功率" value={fmt2(active ? gun.outP : null)} />
                <Kv label="需求功率" value={fmt2(gun.state === 3 ? gun.needP : null)} />
                <Kv label="输出电压" value={fmt2(active ? gun.outV : null)} />
                <Kv label="需求电压" value={fmt2(gun.state === 3 ? gun.needV : null)} />
                <Kv label="输出电流" value={fmt2(active ? gun.outA : null)} />
                <Kv label="需求电流" value={fmt2(gun.state === 3 ? gun.needA : null)} />
              </div>
            </NodeCard>
          );
        })}
      </div>
      </div>

      {hist && <HistoryModal title={hist} onClose={() => setHist(null)} />}
    </div>
  );
};

/** 拓扑节点外壳：绝对定位 + 白卡片。refCb 用来回传真实高度；tight = 枪卡片用更紧的内边距 */
const NodeCard: React.FC<{
  node: Layed;
  refCb: (el: HTMLDivElement | null) => void;
  tight?: boolean;
  children: React.ReactNode;
}> = ({ node, refCb, tight, children }) => (
  <div
    ref={refCb}
    className={`absolute bg-ds-surface rounded-ds-card border border-slate-100 shadow-ds-1 ${tight ? 'px-3 py-2.5' : 'p-3'}`}
    style={{ left: node.x, top: node.y, width: node.w }}
  >
    {children}
  </div>
);

const IconBadge: React.FC<{ children: React.ReactNode; small?: boolean; mid?: boolean }> = ({ children, small, mid }) => (
  <span
    className={`rounded-full bg-ds-primary-soft text-ds-primary-text flex items-center justify-center shrink-0 ${
      small ? 'w-5 h-5' : mid ? 'w-7 h-7' : 'w-9 h-9'
    }`}
  >
    {children}
  </span>
);

/* ==========================================================================
   Tab 2 · 数据分析
   --------------------------------------------------------------------------
   筛选：充电桩 / 充电枪 多选，统计周期默认「前一日 ~ 前一日」、最长 31 天、不能选当日。
   三块：充 / 放电启动次数分时饼图、功率趋势双轴图、按时段颗粒度的统计表（充放电并列）。
   ========================================================================== */

/** 多选下拉。空数组 = 全部 */
const PileSelect: React.FC<{
  value: string[];
  onChange: (v: string[]) => void;
  options: { id: string; name: string }[];
  label: string;
}> = ({ value, onChange, options, label }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const all = value.length === 0;
  const text = all ? '全部' : value.length === 1 ? options.find((o) => o.id === value[0])?.name ?? '已选 1 项' : `已选 ${value.length} 项`;

  return (
    <div ref={ref} className="relative flex items-center">
      <span className="text-ds-secondary text-ds-text-secondary mr-2">{label}</span>
      <button
        onClick={() => setOpen((o) => !o)}
        className="h-7 min-w-[128px] px-2 pr-7 rounded-ds-control border border-ds-border bg-ds-surface text-ds-secondary text-ds-text-primary text-left relative"
      >
        <span className="block truncate">{text}</span>
        <ChevronDown
          size={12}
          className={`absolute right-2 top-1/2 -translate-y-1/2 text-ds-text-tertiary transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 top-full left-0 w-[200px] max-h-[240px] overflow-auto rounded-ds-block border border-slate-100 bg-ds-surface shadow-ds-2 py-1">
          <button
            onClick={() => {
              onChange([]);
              setOpen(false);
            }}
            className="w-full text-left px-3 py-1.5 text-ds-secondary text-ds-text-secondary hover:bg-ds-subtle flex items-center gap-2"
          >
            <span className={`w-3 h-3 rounded-[3px] border ${all ? 'bg-ds-primary border-emerald-500 flex items-center justify-center' : 'border-ds-border-2'}`}>
              {all && <CheckIcon />}
            </span>
            全部
          </button>
          {options.map((o) => {
            const on = value.includes(o.id);
            return (
              <button
                key={o.id}
                onClick={() => onChange(on ? value.filter((v) => v !== o.id) : [...value, o.id])}
                className="w-full text-left px-3 py-1.5 text-ds-secondary text-ds-text-primary hover:bg-ds-subtle flex items-center gap-2"
              >
                <span
                  className={`w-3 h-3 rounded-[3px] border flex items-center justify-center ${
                    on ? 'bg-ds-primary border-emerald-500' : 'border-ds-border-2'
                  }`}
                >
                  {on && <CheckIcon />}
                </span>
                {o.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const CheckIcon: React.FC = () => (
  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="var(--ds-bg-surface)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const AnalysisPanel: React.FC = () => {
  const yesterday = ymd(new Date(Date.now() - 86400000));
  const [pileIds, setPileIds] = useState<string[]>([]);
  const [gunIds, setGunIds] = useState<string[]>([]);
  const [from, setFrom] = useState(yesterday);
  const [to, setTo] = useState(yesterday);
  const [applied, setApplied] = useState<{ from: string; to: string }>({ from: yesterday, to: yesterday });
  const [gran, setGran] = useState<Granularity>(15);

  const piles = useMemo(() => PILES.map((p) => ({ id: p.id, name: p.name })), []);
  const guns = useMemo(() => {
    const scope = pileIds.length ? PILES.filter((p) => pileIds.includes(p.id)) : PILES;
    return scope.flatMap((p) => p.guns.map((g) => ({ id: g.id, name: g.name })));
  }, [pileIds]);

  const span = daysBetween(from, to);
  const spanError =
    span <= 0 ? '结束日期要晚于开始日期' : span > MAX_RANGE_DAYS ? `最长可选 ${MAX_RANGE_DAYS} 天` : '';

  const range = useMemo(() => eachDay(applied.from, applied.to), [applied]);

  const startStats = useMemo(() => buildStartStats(range), [range]);
  const disStartStats = useMemo(() => buildDischargeStartStats(range), [range]);
  const trend = useMemo(() => buildTrend(range), [range]);
  const stats = useMemo(() => buildStats(range, gran), [range, gran]);

  const [sortKey, setSortKey] = useState<keyof typeof stats[number] | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const sortedStats = useMemo(() => {
    if (!sortKey) return stats;
    const arr = [...stats];
    arr.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' || typeof bv === 'string') return String(av).localeCompare(String(bv));
      // null 永远沉底，不管升序降序
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return sortAsc ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return arr;
  }, [stats, sortKey, sortAsc]);

  const toggleSort = (k: keyof typeof stats[number]) => {
    if (sortKey === k) setSortAsc((a) => !a);
    else {
      setSortKey(k);
      setSortAsc(true);
    }
  };

  const [page, setPage] = useState(1);
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(sortedStats.length / pageSize));
  const pageRows = sortedStats.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [gran, applied]);

  const apply = () => {
    if (spanError) return;
    setApplied({ from, to });
  };

  const reset = () => {
    setPileIds([]);
    setGunIds([]);
    setFrom(yesterday);
    setTo(yesterday);
  };

  const th = (label: string, k: keyof typeof stats[number], unit?: string, right = true) => (
    <th
      onClick={() => toggleSort(k)}
      className={`px-2 py-2 font-bold text-ds-text-secondary whitespace-nowrap text-ds-secondary ${right ? 'text-right' : 'text-left'} cursor-pointer select-none`}
    >
      <span className="block leading-4">{label}</span>
      {unit && <span className="block leading-4 text-ds-disabled font-normal">({unit})</span>}
      {sortKey === k && (
        <span className="text-ds-primary-text">{sortAsc ? '↑' : '↓'}</span>
      )}
    </th>
  );

  /** group 用来做两层表头：充电 7 列 / 放电 4 列，二级表头不再重复「充电 / 放电」 */
  const COLUMNS: { label: string; key: keyof typeof stats[number]; unit?: string; group?: 'charge' | 'discharge' }[] = [
    { label: '时段', key: 'from' },
    { label: '启动次数', key: 'starts', unit: '次', group: 'charge' },
    { label: '停止次数', key: 'stops', unit: '次', group: 'charge' },
    { label: '最大峰额比', key: 'maxPeakRatio', unit: '%', group: 'charge' },
    { label: '最大需求功率', key: 'maxNeedP', unit: 'kW', group: 'charge' },
    { label: '最小需求功率', key: 'minNeedP', unit: 'kW', group: 'charge' },
    { label: '最大输出功率', key: 'maxOutP', unit: 'kW', group: 'charge' },
    { label: '最小输出功率', key: 'minOutP', unit: 'kW', group: 'charge' },
    { label: '启动次数', key: 'disStarts', unit: '次', group: 'discharge' },
    { label: '停止次数', key: 'disStops', unit: '次', group: 'discharge' },
    { label: '最大功率', key: 'maxDisP', unit: 'kW', group: 'discharge' },
    { label: '最小功率', key: 'minDisP', unit: 'kW', group: 'discharge' },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* 筛选条 */}
      <CardShell className="px-4 py-3 flex items-center flex-wrap gap-x-5 gap-y-2">
        <PileSelect label="充电桩" value={pileIds} onChange={setPileIds} options={piles} />
        <PileSelect label="充电枪" value={gunIds} onChange={setGunIds} options={guns} />
        <div className="flex items-center">
          <span className="text-ds-secondary text-ds-text-secondary mr-2">统计周期</span>
          <input
            type="date"
            value={from}
            max={yesterday}
            onChange={(e) => setFrom(e.target.value)}
            className="h-7 px-2 rounded-ds-control border border-ds-border text-ds-secondary font-mono text-ds-text-primary outline-none focus:border-emerald-400"
          />
          <span className="mx-1.5 text-ds-disabled text-ds-secondary">~</span>
          <input
            type="date"
            value={to}
            max={yesterday}
            onChange={(e) => setTo(e.target.value)}
            className="h-7 px-2 rounded-ds-control border border-ds-border text-ds-secondary font-mono text-ds-text-primary outline-none focus:border-emerald-400"
          />
          {spanError && <span className="ml-2 text-ds-secondary text-ds-warning-text">{spanError}</span>}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={apply}
            className="h-7 px-3 rounded-ds-control bg-ds-primary hover:bg-ds-primary-hover text-white text-ds-secondary font-bold flex items-center gap-1 disabled:opacity-40"
            disabled={!!spanError}
          >
            <Search size={12} />
            查询
          </button>
          <button
            onClick={reset}
            className="h-7 px-3 rounded-ds-control border border-ds-border text-ds-text-secondary hover:bg-ds-subtle text-ds-secondary font-bold flex items-center gap-1"
          >
            <RotateCcw size={11} />
            重置
          </button>
        </div>
      </CardShell>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {/* 启动充 / 放电次数分时统计 */}
        <CardShell className="p-4">
          <div className="text-ds-body font-bold text-ds-text-primary mb-1">启动充 / 放电次数分时统计</div>
          <div className="grid grid-cols-2 gap-2">
            <StartPie title="充电" total={startStats.total} list={startStats.list} tone={C_OUT} />
            <StartPie title="放电" total={disStartStats.total} list={disStartStats.list} tone={C_DIS} />
          </div>
        </CardShell>

        {/* 充电功率趋势 */}
        <CardShell className="p-4">
          <div className="text-ds-body font-bold text-ds-text-primary mb-1">充放电功率趋势</div>
          <div className="flex items-center justify-center gap-5 mb-1">
            <Legend color={C_OUT} label="输出功率" />
            <Legend color={C_NEED} label="需求功率" />
            <Legend color={C_DIS} label="放电功率" />
            <Legend color={C_RATE} label="功率达成率" />
            <Legend color={C_PEAK} label="峰额比" />
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <XAxis dataKey="t" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} tickLine={false} axisLine={{ stroke: 'var(--ds-border-default)' }} minTickGap={56} />
                <YAxis yAxisId="kw" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} width={44} domain={[0, 'auto']} tickFormatter={(v: number) => String(Math.round(v))} />
                <YAxis yAxisId="pct" orientation="right" domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} width={40} tickFormatter={(v: number) => String(Math.round(v))} />
                <Tooltip content={<TrendTooltip />} />
                <Line yAxisId="kw" type="monotone" dataKey="disP" name="放电功率" stroke={C_DIS} strokeWidth={1.6} dot={false} connectNulls isAnimationActive={false} />
                <Line yAxisId="kw" type="monotone" dataKey="outP" name="输出功率" stroke={C_OUT} strokeWidth={1.6} dot={false} connectNulls isAnimationActive={false} />
                <Line yAxisId="kw" type="monotone" dataKey="needP" name="需求功率" stroke={C_NEED} strokeWidth={1.6} dot={false} connectNulls isAnimationActive={false} />
                <Line yAxisId="pct" type="monotone" dataKey="rate" name="功率达成率" stroke={C_RATE} strokeWidth={1.4} dot={false} connectNulls isAnimationActive={false} />
                <Line yAxisId="pct" type="monotone" dataKey="peakRatio" name="峰额比" stroke={C_PEAK} strokeWidth={1.4} dot={false} connectNulls isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardShell>
      </div>

      {/* 充电数据统计 */}
      <CardShell className="pb-2">
        <div className="px-4 pt-3 pb-3 flex items-center justify-between">
          <span className="text-ds-body font-bold text-ds-text-primary">充放电数据统计</span>
          <div className="flex items-center gap-2">
            <span className="text-ds-secondary text-ds-text-secondary">时间颗粒度</span>
            <select
              value={gran}
              onChange={(e) => setGran(Number(e.target.value) as Granularity)}
              className="h-7 px-2 rounded-ds-control border border-ds-border bg-ds-surface text-ds-secondary text-ds-text-primary outline-none focus:border-emerald-400"
            >
              <option value={15}>15分钟</option>
              <option value={30}>30分钟</option>
              <option value={60}>60分钟</option>
            </select>
          </div>
        </div>

        <div className="overflow-auto max-h-[420px]">
          <table className="w-full text-ds-secondary">
            <thead className="sticky top-0 bg-ds-subtle backdrop-blur">
              <tr>
                <th rowSpan={2} className="px-3 py-2.5 text-left font-bold text-ds-text-secondary whitespace-nowrap">
                  时段
                </th>
                <th colSpan={7} className="px-2 pt-2.5 pb-1 text-center font-bold whitespace-nowrap border-b border-slate-100" style={{ color: C_OUT }}>
                  充电
                </th>
                <th colSpan={4} className="px-2 pt-2.5 pb-1 text-center font-bold whitespace-nowrap border-b border-slate-100" style={{ color: C_DIS }}>
                  放电
                </th>
              </tr>
              <tr>
                {COLUMNS.filter((c) => c.key !== 'from').map((c) => th(c.label, c.key, c.unit) as React.ReactElement)}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => (
                <tr key={r.label} className="border-t border-slate-50 hover:bg-ds-subtle">
                  <td className="px-3 py-2 text-ds-text-secondary font-mono whitespace-nowrap">{r.label}</td>
                  {COLUMNS.filter((c) => c.key !== 'from').map((c) => {
                    const v = r[c.key];
                    return typeof v === 'number' && c.unit === '次' ? String(v) : fmt2(v as number | null);
                  }).map((v, i) => (
                    <td
                      key={i}
                      className={`px-2 py-2 text-right font-mono whitespace-nowrap ${
                        v === '--' ? 'text-ds-disabled' : 'text-ds-text-primary'
                      }`}
                    >
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2 flex items-center justify-between text-ds-secondary text-ds-text-secondary">
          <span>
            共 <b className="text-ds-text-primary font-mono">{sortedStats.length}</b> 行
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="h-6 px-2 rounded-ds-tag border border-ds-border disabled:opacity-40 hover:bg-ds-subtle"
            >
              上一页
            </button>
            <span className="px-2 font-mono">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="h-6 px-2 rounded-ds-tag border border-ds-border disabled:opacity-40 hover:bg-ds-subtle"
            >
              下一页
            </button>
          </div>
        </div>
      </CardShell>
    </div>
  );
};

const TrendTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const r = payload[0]?.payload;
  if (!r) return null;
  const rows: [string, string, string][] = [
    ['输出功率', fmt2(r.outP), 'kW'],
    ['需求功率', fmt2(r.needP), 'kW'],
    ['放电功率', fmt2(r.disP), 'kW'],
    ['功率达成率', fmt2(r.rate), '%'],
    ['峰额比', fmt2(r.peakRatio), '%'],
  ];
  return (
    <div className="bg-white/95 backdrop-blur border border-ds-border rounded-ds-card shadow-ds-2 px-3 py-2 min-w-[180px]">
      <div className="text-ds-secondary font-mono font-bold text-ds-text-secondary mb-1.5">{label}</div>
      {rows.map(([k, v, u]) => (
        <div key={k} className="flex items-center justify-between gap-5 text-ds-secondary leading-5">
          <span className="text-ds-text-secondary">{k}</span>
          <span className="font-mono font-bold text-ds-text-primary">
            {v}
            {v !== '--' && <span className="ml-0.5 font-normal text-ds-text-tertiary">{u}</span>}
          </span>
        </div>
      ))}
    </div>
  );
};

/* ==========================================================================
   页面入口
   ========================================================================== */

const ChargerMonitorPage: React.FC = () => {
  const [tab, setTab] = useState<'realtime' | 'analysis'>('realtime');

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <h2 className="text-base font-black text-ds-text-primary tracking-tight">充电桩监控</h2>
        <span className="px-2 py-0.5 rounded-full bg-ds-primary-soft text-ds-primary-text text-ds-caption font-bold border border-emerald-100">
          {SITE.name}
        </span>
        <span className="text-ds-secondary text-ds-text-tertiary font-medium">数据取上一个整 1min 刻度内最新一笔，每分钟局部刷新</span>
      </div>

      <PageTabs value={tab} onChange={setTab} />
      <div className="flex-1 min-h-0 overflow-auto">
        {tab === 'realtime' ? <RealtimePanel /> : <AnalysisPanel />}
      </div>
    </div>
  );
};

export default ChargerMonitorPage;
