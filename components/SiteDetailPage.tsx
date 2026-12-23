import { Button } from '../design-system/components';
import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area } from 'recharts';
import { Sun, BatteryCharging, PlugZap, Leaf, TreePine, Flame, MapPin, Plus, Minus, TrendingUp } from 'lucide-react';
import { REVENUE, revenueSum, DAYS_30 } from './overviewData';
import { Card, CardTitle, PillTabs, LegendLine, C, AXIS, GRID, TOOLTIP, num } from './overviewUI';

/* ==========================================================================
   站点概览（对齐线上「微网总览 → 多站总览 → 站点概览」）
   --------------------------------------------------------------------------
   左列：今日/累计总收益 → 储能·光伏·充电三个列头 → 今日总收益三格 → 累计总收益三格
         → 近七日收益三格 → 社会贡献
   中列：绿色并网横条 → 站点地图 → 充储收益柱图（日/周/月）
   右列：光伏概览 / 储能概览 / 充电站概览，每张卡里「今日 / 累计」是列头
   充电站在线上为 0，这里按收益报表口径补入：展示充电收益与放电量。
   ========================================================================== */

const SOCIAL = [
  { label: '等效减排', value: '1101.04', unit: '吨', bg: 'var(--ds-info-soft)', fg: 'var(--ds-info)', icon: <Leaf size={52} strokeWidth={1.2} /> },
  { label: '等效植树', value: '1484', unit: '棵', bg: '#DCFCE7', fg: 'var(--ds-primary)', icon: <TreePine size={52} strokeWidth={1.2} /> },
  { label: '等效节煤', value: '566.25', unit: '吨', bg: '#FFEDD5', fg: 'var(--ds-chart-3)', icon: <Flame size={52} strokeWidth={1.2} /> },
];

/** 左列小卡：标签 / 数值 / 可选环比 */
const MiniStat: React.FC<{ label: string; value: string; unit: string; delta?: string; up?: boolean }> = ({ label, value, unit, delta, up = true }) => (
  <Card className="px-2.5 py-2.5 min-w-0">
    <div className="text-ds-caption text-ds-text-secondary leading-4 whitespace-nowrap">{label}</div>
    <div className="mt-1 font-mono text-ds-h2 font-semibold text-ds-text-primary leading-5 whitespace-nowrap">
      {value}
      <span className="text-ds-caption font-normal text-ds-text-tertiary ml-0.5">{unit}</span>
    </div>
    {delta && (
      <div className="mt-1 text-ds-caption leading-4 whitespace-nowrap">
        <span className="text-ds-text-tertiary">较昨日 </span>
        <span className={up ? 'text-ds-primary-text' : 'text-ds-danger-text'}>{delta}</span>
      </div>
    )}
  </Card>
);

/** 右列概览卡里的数据格：标签左上、右上图标、数值在下 */
const Cell: React.FC<{ label: string; value: string; unit: string; icon?: React.ReactNode }> = ({ label, value, unit, icon }) => (
  <div className="relative bg-[#F7F8FA] rounded-ds-block px-2.5 py-2 min-w-0">
    <div className="text-ds-caption text-ds-text-secondary leading-4 pr-4 whitespace-nowrap">{label}</div>
    <div className="mt-1.5 font-mono text-ds-body font-semibold text-ds-text-primary leading-5 whitespace-nowrap">
      {value}
      <span className="text-ds-caption font-normal text-ds-text-tertiary ml-0.5">{unit}</span>
    </div>
    {icon && <span className="absolute right-2 top-2 text-emerald-400/80">{icon}</span>}
  </div>
);

/** 右列概览卡：今日 / 累计 是列头 */
const OverviewCard: React.FC<{
  title: string; accent: string; icon: React.ReactNode;
  cells: { label: string; value: string; unit: string }[];
  rows: { label: string; icon: React.ReactNode; today: string; total: string }[];
}> = ({ title, accent, icon, cells, rows }) => (
  <div className="flex flex-col gap-1.5">
    <div className="text-ds-body font-semibold text-ds-text-primary px-0.5">{title}</div>
    <div className="grid grid-cols-2 gap-2">
      {cells.map((c) => <Cell key={c.label} label={c.label} value={c.value} unit={c.unit} icon={icon} />)}
    </div>
    {rows.length > 0 && (
      <Card className="px-2.5 py-2">
        {/* 列头 */}
        <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-2 text-ds-caption text-ds-text-tertiary pb-1">
          <span />
          <span className="w-[74px] text-right">今日</span>
          <span className="w-[74px] text-right">累计</span>
        </div>
        {rows.map((r) => (
          <div key={r.label} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-2 py-1.5 border-t border-[#F1F4F8]">
            <span className="flex items-center gap-1.5 text-ds-secondary font-medium" style={{ color: accent }}>
              {r.icon}{r.label}
            </span>
            <span className="w-[74px] text-right font-mono text-ds-secondary text-ds-text-primary whitespace-nowrap">{r.today}</span>
            <span className="w-[74px] text-right font-mono text-ds-secondary text-ds-text-primary whitespace-nowrap">{r.total}</span>
          </div>
        ))}
      </Card>
    )}
  </div>
);

/* ---------- 中列 ---------- */

const GreenBar: React.FC = () => {
  const items = [
    { v: '7', l: '并网上网(kWh)' },
    { v: '8,758', l: '今日上网(kWh)' },
    { v: '1', l: '今日下网(kWh)' },
    { v: '17.22 万', l: '累计上网(kWh)' },
    { v: '156.21 万', l: '累计下网(kWh)' },
  ];
  return (
    <div className="rounded-ds-block overflow-hidden flex" style={{ background: 'linear-gradient(90deg,var(--ds-primary) 0%,var(--ds-primary-hover) 50%,var(--ds-primary) 100%)' }}>
      {items.map((it, i) => (
        <div key={it.l} className={`flex-1 text-center text-white py-3 ${i > 0 ? 'border-l border-white/25' : ''}`}>
          <div className="font-mono text-ds-display font-semibold leading-none">{it.v}</div>
          <div className="text-ds-caption opacity-90 mt-1.5">{it.l}</div>
        </div>
      ))}
    </div>
  );
};

/** 站点地图占位：浅灰道路 + 绿地 + 定位点 */
const MapCard: React.FC = () => (
  <Card className="relative h-[300px] 2xl:h-[340px] overflow-hidden">
    <div className="absolute inset-0" style={{ background: '#F1F4F2' }}>
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 300" preserveAspectRatio="none">
        <rect x="0" y="0" width="800" height="300" fill="#F1F4F2" />
        <path d="M0 210 C160 186, 300 250, 460 214 S700 168, 800 186" stroke="var(--ds-border-subtle)" strokeWidth="16" fill="none" />
        <path d="M0 252 C170 228, 320 288, 500 250 S720 206, 800 222" stroke="#E6EAE7" strokeWidth="9" fill="none" />
        <path d="M175 0 C186 90, 150 190, 196 300" stroke="var(--ds-border-subtle)" strokeWidth="11" fill="none" />
        <path d="M470 0 C482 96, 448 196, 492 300" stroke="var(--ds-border-subtle)" strokeWidth="13" fill="none" />
        <path d="M636 0 C644 80, 620 170, 652 300" stroke="#E6EAE7" strokeWidth="7" fill="none" />
        <path d="M212 96 L470 96" stroke="var(--ds-border-subtle)" strokeWidth="8" fill="none" />
        <path d="M492 150 L800 150" stroke="var(--ds-border-subtle)" strokeWidth="8" fill="none" />
        {/* 绿地 */}
        <path d="M0 0 L164 0 L150 92 L0 78 Z" fill="#DFEBDA" opacity="0.9" />
        <path d="M505 210 L800 196 L800 300 L520 300 Z" fill="#DFEBDA" opacity="0.9" />
        <rect x="300" y="20" width="150" height="66" rx="6" fill="#E4EAE5" />
        <rect x="660" y="24" width="120" height="60" rx="6" fill="#E4EAE5" />
        <rect x="24" y="120" width="120" height="62" rx="6" fill="#E4EAE5" />
      </svg>
      <div className="absolute left-[58%] top-1/2 -translate-x-1/2 -translate-y-full flex flex-col items-center">
        <div className="px-2 py-0.5 rounded-ds-tag bg-white/95 border border-[var(--ds-primary-border)] shadow-ds-1 text-ds-caption text-ds-primary-text font-semibold whitespace-nowrap mb-1">孚瑞克森 1# 站</div>
        <MapPin size={24} className="text-ds-primary-text drop-shadow-ds-1" fill="var(--ds-primary)" stroke="white" strokeWidth={2} />
      </div>
    </div>
    <div className="absolute right-2.5 bottom-3 flex flex-col rounded-ds-control border border-ds-border bg-ds-surface shadow-ds-1 overflow-hidden">
      <Button variant="ghost" size="sm" className="w-7 flex items-center justify-center"><Plus size={14} /></Button>
      <div className="h-px bg-ds-border-2" />
      <Button variant="ghost" size="sm" className="w-7 flex items-center justify-center"><Minus size={14} /></Button>
    </div>
    <div className="absolute left-2.5 bottom-2 text-ds-caption text-ds-text-tertiary">高德地图 · GS(2025)5996号</div>
  </Card>
);

type Gran = 'day' | 'week' | 'month';
type Tab = 'all' | 'pv' | 'ess' | 'ev';

const RevenueBars: React.FC = () => {
  const [gran, setGran] = useState<Gran>('day');
  const [tab, setTab] = useState<Tab>('all');

  const data = useMemo(() => {
    if (gran === 'day') return DAYS_30;
    const size = gran === 'week' ? 7 : 30;
    const out: typeof DAYS_30 = [];
    for (let i = 0; i < DAYS_30.length; i += size) {
      const chunk = DAYS_30.slice(i, i + size);
      const sum = (k: keyof (typeof DAYS_30)[number]) => chunk.reduce((a, b) => a + (b[k] as number), 0);
      out.push({
        d: gran === 'week' ? `${chunk[0].d}` : `${chunk[0].d}~`, pvRev: sum('pvRev'), essRev: sum('essRev'),
        evChargeRev: sum('evChargeRev'), gridDown: sum('gridDown'), pvGen: sum('pvGen'),
        essDis: sum('essDis'), essChg: sum('essChg'), evChg: sum('evChg'), evDis: sum('evDis'),
      });
    }
    return out;
  }, [gran]);

  const bars: { key: string; name: string; color: string }[] = [];
  if (tab === 'all' || tab === 'pv') bars.push({ key: 'pvRev', name: '光伏收益', color: C.pv });
  if (tab === 'all' || tab === 'ess') bars.push({ key: 'essRev', name: '储能收益', color: C.ess });
  if (tab === 'all' || tab === 'ev') bars.push({ key: 'evChargeRev', name: '充电收益', color: C.ev });

  return (
    <Card className="px-4 pt-3 pb-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex flex-col gap-2">
          <CardTitle>充储收益</CardTitle>
          <PillTabs
            tabs={[{ key: 'all', label: '微网' }, { key: 'pv', label: '光伏' }, { key: 'ess', label: '储能' }, { key: 'ev', label: '充电站' }]}
            value={tab}
            onChange={(k) => setTab(k as Tab)}
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="apple-segmented">
            {([{ k: 'day', l: '日' }, { k: 'week', l: '周' }, { k: 'month', l: '月' }] as { k: Gran; l: string }[]).map((g) => (
              <button
                key={g.k}
                onClick={() => setGran(g.k)}
                className={`px-2.5 py-[4px] text-ds-caption ${gran === g.k ? 'is-active' : ''}`}
              >
                {g.l}
              </button>
            ))}
          </div>
          <span className="text-ds-caption text-[var(--ds-text-secondary)] apple-inset px-2.5 py-[3px] font-mono">{gran === 'month' ? '2026' : '2026-11'}</span>
          <div className="flex items-center gap-3 ml-1">
            {bars.map((b) => <LegendLine key={b.key} color={b.color} label={b.name} />)}
          </div>
        </div>
      </div>
      <div className="relative mt-1.5">
        <span className="absolute left-1 top-0 text-ds-caption text-ds-text-tertiary leading-none">元</span>
        <div className="pt-3 h-[196px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} barCategoryGap="26%">
              <CartesianGrid {...GRID} />
              <XAxis dataKey="d" {...AXIS} interval={gran === 'day' ? 2 : 0} tickMargin={6} />
              <YAxis {...AXIS} width={48} tickFormatter={(v: number) => num(v, 0)} />
              <Tooltip {...TOOLTIP} cursor={{ fill: 'rgba(148,163,184,0.06)' }} formatter={(v: number, n: string) => [`${num(v)} 元`, n]} />
              {bars.map((b) => (
                <Bar key={b.key} dataKey={b.key} name={b.name} stackId="r" fill={b.color} isAnimationActive={false} maxBarSize={gran === 'day' ? 13 : 40} radius={[2, 2, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
};

/** 近七日收益迷你曲线 */
const Spark: React.FC<{ color: string; data: { v: number }[] }> = ({ color, data }) => (
  <div className="h-[52px]">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={`g-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.4} fill={`url(#g-${color.replace('#', '')})`} isAnimationActive={false} />
        <YAxis hide domain={[0, 'auto']} />
      </AreaChart>
    </ResponsiveContainer>
  </div>
);

const last7 = DAYS_30.slice(-7);

const SiteDetailPage: React.FC = () => {
  const rev = REVENUE.today;
  const revT = REVENUE.total;
  const evToday = rev.evCharge;
  const evTotal = revT.evCharge;

  const cols = [
    { name: '储能', color: C.ess, icon: <BatteryCharging size={13} />, today: rev.ess, total: revT.ess, delta: '▲ 889.60', spark: last7.map((d) => ({ v: d.essRev })) },
    { name: '光伏', color: C.pv, icon: <Sun size={13} />, today: rev.pv, total: revT.pv, delta: '▲ 355.20', spark: last7.map((d) => ({ v: d.pvRev })) },
    { name: '充电', color: C.ev, icon: <PlugZap size={13} />, today: evToday, total: evTotal, delta: '▲ 48.60', spark: last7.map((d) => ({ v: d.evChargeRev })) },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(280px,19%)_minmax(0,1fr)_minmax(242px,15%)] gap-3 items-start">
      {/* ---------- 左列 ---------- */}
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <MiniStat label="今日总收益" value={num(revenueSum('today'))} unit="元" delta="▲ 209.19" />
          <MiniStat label="累计总收益" value={num(revenueSum('total'))} unit="万元" />
        </div>

        {/* 三个列头 */}
        <div className="grid grid-cols-3 gap-2.5">
          {cols.map((c) => (
            <div key={c.name} className="flex items-center gap-1.5 py-1 text-ds-secondary font-medium" style={{ color: c.color }}>
              {c.icon}{c.name}
            </div>
          ))}
        </div>

        {/* 今日总收益 */}
        <div className="grid grid-cols-3 gap-2.5">
          {cols.map((c) => (
            <MiniStat key={`t-${c.name}`} label="今日总收益" value={num(c.today)} unit="元" delta={c.delta} />
          ))}
        </div>

        {/* 累计总收益 */}
        <div className="grid grid-cols-3 gap-2.5">
          {cols.map((c) => (
            <MiniStat key={`a-${c.name}`} label="累计总收益" value={num(c.total)} unit="万元" />
          ))}
        </div>

        {/* 近七日收益 */}
        <div className="grid grid-cols-3 gap-2.5">
          {cols.map((c) => (
            <Card key={`s-${c.name}`} className="px-2 pt-2 pb-1.5">
              <div className="text-ds-caption text-ds-text-secondary leading-4 whitespace-nowrap">近七日收益</div>
              <Spark color={c.color} data={c.spark} />
            </Card>
          ))}
        </div>

        {/* 社会贡献 */}
        <Card className="px-3 pt-3 pb-3">
          <CardTitle className="mb-2.5">社会贡献</CardTitle>
          <div className="flex flex-col gap-2">
            {SOCIAL.map((s) => (
              <div key={s.label} className="relative overflow-hidden rounded-ds-block px-3 py-2" style={{ background: s.bg }}>
                <div className="text-ds-caption leading-4" style={{ color: s.fg }}>{s.label}</div>
                <div className="mt-0.5 font-mono text-ds-h2 font-semibold leading-5" style={{ color: s.fg }}>
                  {s.value}<span className="text-ds-caption font-normal ml-0.5">{s.unit}</span>
                </div>
                <div className="absolute right-1 bottom-0 opacity-30" style={{ color: s.fg }}>{s.icon}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ---------- 中列 ---------- */}
      <div className="flex flex-col gap-3 min-w-0">
        <GreenBar />
        <MapCard />
        <RevenueBars />
      </div>

      {/* ---------- 右列 ---------- */}
      <div className="flex flex-col gap-4">
        <OverviewCard
          title="光伏概览" accent={C.ess} icon={<Sun size={12} />}
          cells={[
            { label: '装机容量', value: '1.6', unit: 'MWp' },
            { label: '逆变器', value: '1', unit: '台' },
            { label: '今日发电', value: '1623.70', unit: 'kWh' },
            { label: '累计发电', value: '157.29', unit: '万kWh' },
          ]}
          rows={[]}
        />
        <OverviewCard
          title="储能概览" accent={C.ess} icon={<BatteryCharging size={12} />}
          cells={[
            { label: '装机容量', value: '1.04', unit: 'MWh' },
            { label: '总数量', value: '4', unit: '台' },
          ]}
          rows={[
            { label: '充电', icon: <PlugZap size={12} />, today: '1033.00kWh', total: '36.90万kWh' },
            { label: '放电', icon: <TrendingUp size={12} />, today: '305.00kWh', total: '33.93万kWh' },
          ]}
        />
        <OverviewCard
          title="充电站概览" accent={C.ev} icon={<PlugZap size={12} />}
          cells={[
            { label: '交流桩', value: '0', unit: '台' },
            { label: '直流桩', value: '2', unit: '台' },
          ]}
          rows={[
            { label: '充电', icon: <PlugZap size={12} />, today: '2251.50kWh', total: '24.53万kWh' },
            { label: '放电', icon: <TrendingUp size={12} />, today: '694.30kWh', total: '7.57万kWh' },
          ]}
        />
      </div>
    </div>
  );
};

export default SiteDetailPage;
