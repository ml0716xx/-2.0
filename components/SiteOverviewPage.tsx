import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import { Sun, BatteryCharging, PlugZap, Leaf, TreePine, Flame, Cpu, Zap, Boxes, Grid2x2, Store } from 'lucide-react';
import { METRICS, REVENUE, revenueSum, DAYS_30, type Period } from './overviewData';
import { Card, CardTitle, InfoCell, LegendLine, PillTabs, C, AXIS, GRID, TOOLTIP, num } from './overviewUI';

/* ==========================================================================
   单站总览（对齐线上「微网总览 → 单站总览」）
   --------------------------------------------------------------------------
   顶部一张白卡：左总收益环，右侧五列指标（无边框无底色），右上今日/累计 + 图例
   中部：收益明细（左 2/3，细柱堆叠）+ 设备信息（右 1/3，2×3 浅灰块）
   底部：电量明细（左 2/3）+ 社会贡献（右 1/3，整行色块 + 大号底纹图标）
   ========================================================================== */

const DEVICE_ICONS = [<Sun size={13} />, <Cpu size={13} />, <BatteryCharging size={13} />, <Boxes size={13} />, <PlugZap size={13} />, <Grid2x2 size={13} />];

const DEVICE_INFO: { label: string; value: string; unit: string }[] = [
  { label: '光伏装机容量', value: '1.6', unit: 'MWp' },
  { label: '逆变器数量', value: '1', unit: '台' },
  { label: '储能装机容量', value: '1.04', unit: 'MWh' },
  { label: '储能数量', value: '4', unit: '台' },
  { label: '直流充电桩数量', value: '2', unit: '台' },
  { label: '交流充电桩数量', value: '0', unit: '台' },
];

const SOCIAL = [
  { label: '等效减排', value: '1101.04', unit: '吨', bg: '#DBEAFE', fg: '#3B82F6', icon: <Leaf size={54} strokeWidth={1.2} /> },
  { label: '等效植树', value: '1484', unit: '棵', bg: '#DCFCE7', fg: '#22C55E', icon: <TreePine size={54} strokeWidth={1.2} /> },
  { label: '等效节煤', value: '566.25', unit: '吨', bg: '#FFEDD5', fg: '#F97316', icon: <Flame size={54} strokeWidth={1.2} /> },
];

/** 顶部指标项：无卡片，图标 + 数值 + 标签 */
const MetricItem: React.FC<{ icon: React.ReactNode; value: string; unit: string; label: string }> = ({ icon, value, unit, label }) => (
  <div className="flex items-center gap-2.5 min-w-0">
    <span className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center" style={{ background: C.brandBg, color: C.brand }}>
      {icon}
    </span>
    <div className="min-w-0">
      <div className="font-mono text-[16px] font-bold text-slate-800 leading-[20px] whitespace-nowrap">
        {value}
        <span className="text-[10.5px] font-normal text-slate-400 ml-0.5">{unit}</span>
      </div>
      <div className="text-[11px] text-slate-500 leading-[16px] whitespace-nowrap">{label}</div>
    </div>
  </div>
);

const PeriodToggle: React.FC<{ value: Period; onChange: (p: Period) => void }> = ({ value, onChange }) => (
  <div className="inline-flex items-center gap-1">
    {(['today', 'total'] as Period[]).map((p) => {
      const on = value === p;
      return (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`px-3 py-[3px] rounded text-[11.5px] transition-colors ${on ? 'font-medium' : 'text-slate-500 hover:text-slate-700'}`}
          style={on ? { background: C.brandBg, color: C.brand, border: `1px solid ${C.brandBorder}` } : { border: '1px solid transparent' }}
        >
          {p === 'today' ? '今日数据' : '累计数据'}
        </button>
      );
    })}
  </div>
);

/** 图表外壳：标题 + Tab 在左，图例与 30 天在右 */
const ChartCard: React.FC<{
  title: string; tabs: { key: string; label: string }[]; tab: string; onTab: (k: string) => void;
  legends: { color: string; label: string }[]; unit: string; children: React.ReactNode;
}> = ({ title, tabs, tab, onTab, legends, unit, children }) => (
  <Card className="px-4 pt-3.5 pb-3">
    <div className="flex items-start justify-between gap-3 flex-wrap">
      <div className="flex flex-col gap-2">
        <CardTitle>{title}</CardTitle>
        <PillTabs tabs={tabs as { key: string; label: string }[]} value={tab} onChange={onTab} />
      </div>
      <div className="flex flex-col items-end gap-2">
        <span className="text-[11px] text-slate-500 border border-[#E9EDF2] rounded px-2 py-[2px]">近 30 天</span>
        <div className="flex items-center gap-3.5 flex-wrap justify-end">
          {legends.map((l) => <LegendLine key={l.label} color={l.color} label={l.label} />)}
        </div>
      </div>
    </div>
    <div className="relative mt-1.5 pl-0">
      <span className="absolute left-1 top-0 text-[10px] text-slate-400 leading-none">{unit}</span>
      <div className="pt-3">{children}</div>
    </div>
  </Card>
);

const RevenueChart: React.FC = () => {
  const [tab, setTab] = useState<RevTab>('all');
  const bars: { key: string; name: string; color: string }[] = [];
  if (tab === 'all' || tab === 'pv') bars.push({ key: 'pvRev', name: '光伏收益', color: C.pv });
  if (tab === 'all' || tab === 'ess') bars.push({ key: 'essRev', name: '储能收益', color: C.ess });
  if (tab === 'all' || tab === 'ev') {
    bars.push({ key: 'evChargeRev', name: '充电收益', color: C.ev });
    bars.push({ key: 'evDisRev', name: '放电收益', color: C.evDis });
  }
  return (
    <ChartCard title="收益明细" tabs={REV_TABS} tab={tab} onTab={(k) => setTab(k as RevTab)} legends={bars.map((b) => ({ color: b.color, label: b.name }))} unit="元">
      <div className="h-[228px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DAYS_30} margin={{ top: 4, right: 4, left: -12, bottom: 0 }} barCategoryGap="26%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="d" {...AXIS} interval={2} tickMargin={6} />
            <YAxis {...AXIS} width={48} tickFormatter={(v: number) => num(v, 0)} />
            <Tooltip {...TOOLTIP} cursor={{ fill: 'rgba(148,163,184,0.06)' }} formatter={(v: number, n: string) => [`${num(v)} 元`, n]} />
            {bars.map((b) => (
              <Bar key={b.key} dataKey={b.key} name={b.name} stackId="r" fill={b.color} isAnimationActive={false} maxBarSize={12} radius={[2, 2, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
};

type RevTab = 'all' | 'pv' | 'ess' | 'ev';
const REV_TABS: { key: RevTab; label: string }[] = [
  { key: 'all', label: '微网' }, { key: 'pv', label: '光伏' }, { key: 'ess', label: '储能' }, { key: 'ev', label: '充电站' },
];

type KwhTab = 'all' | 'pv' | 'grid' | 'ess' | 'ev';
const KWH_TABS: { key: KwhTab; label: string }[] = [
  { key: 'all', label: '微网' }, { key: 'pv', label: '光伏' }, { key: 'grid', label: '电网' }, { key: 'ess', label: '储能' }, { key: 'ev', label: '充电站' },
];

const EnergyChart: React.FC = () => {
  const [tab, setTab] = useState<KwhTab>('all');
  const bars: { key: string; name: string; color: string }[] = [];
  if (tab === 'all' || tab === 'grid') bars.push({ key: 'gridDown', name: '电网下网电量', color: C.grid });
  if (tab === 'all' || tab === 'pv') bars.push({ key: 'pvGen', name: '光伏发电量', color: C.pv });
  if (tab === 'all' || tab === 'ess') {
    bars.push({ key: 'essDis', name: '储能放电量', color: C.ess });
    bars.push({ key: 'essChg', name: '储能充电量', color: C.essChg });
  }
  if (tab === 'all' || tab === 'ev') {
    bars.push({ key: 'evChg', name: '充电站充电量', color: C.ev });
    bars.push({ key: 'evDis', name: '充电站放电量', color: C.evDis });
  }
  return (
    <ChartCard title="电量明细" tabs={KWH_TABS} tab={tab} onTab={(k) => setTab(k as KwhTab)} legends={bars.map((b) => ({ color: b.color, label: b.name }))} unit="kWh">
      <div className="h-[228px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DAYS_30} margin={{ top: 4, right: 4, left: -6, bottom: 0 }} barCategoryGap="26%">
            <CartesianGrid {...GRID} />
            <XAxis dataKey="d" {...AXIS} interval={2} tickMargin={6} />
            <YAxis {...AXIS} width={48} tickFormatter={(v: number) => num(v, 0)} />
            <Tooltip {...TOOLTIP} cursor={{ fill: 'rgba(148,163,184,0.06)' }} formatter={(v: number, n: string) => [`${num(v, 1)} kWh`, n]} />
            {bars.map((b) => (
              <Bar key={b.key} dataKey={b.key} name={b.name} stackId="k" fill={b.color} isAnimationActive={false} maxBarSize={12} radius={[2, 2, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
};

const SiteOverviewPage: React.FC = () => {
  const [period, setPeriod] = useState<Period>('today');
  const rev = REVENUE[period];
  const total = revenueSum(period);
  const unit = period === 'today' ? '元' : '万元';

  const ring = useMemo(
    () => [
      { name: '光伏收益', value: rev.pv, color: C.pv },
      { name: '储能收益', value: rev.ess, color: C.ess },
      { name: '充电收益', value: rev.evCharge, color: C.ev },
      { name: '放电收益', value: rev.evDischarge, color: C.evDis },
    ].filter((r) => r.value > 0),
    [rev],
  );

  const m = METRICS;
  const cards = [
    { icon: <Sun size={16} />, ...m.pv },
    { icon: <BatteryCharging size={16} />, ...m.essDis },
    { icon: <Zap size={16} />, ...m.essChg },
    { icon: <PlugZap size={16} />, ...m.evChg },
    { icon: <Store size={16} />, ...m.evDis },
  ];

  return (
    <div className="flex flex-col gap-3">
      <Card className="px-4 pt-3 pb-4">
        <div className="flex items-center justify-end gap-5 mb-1 flex-wrap">
          <div className="flex items-center gap-3.5">
            {ring.map((r) => <LegendLine key={r.name} color={r.color} label={r.name} />)}
          </div>
          <PeriodToggle value={period} onChange={setPeriod} />
        </div>
        <div className="flex items-center gap-4">
          <div className="relative w-[132px] h-[132px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={ring} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={60} paddingAngle={3} startAngle={90} endAngle={-270} isAnimationActive={false} stroke="none">
                  {ring.map((r) => <Cell key={r.name} fill={r.color} />)}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="font-mono font-black text-slate-800 leading-none tracking-tight" style={{ fontSize: total >= 1000 ? 17 : 20 }}>
                {num(total)}
              </div>
              <div className="text-[10px] text-slate-500 mt-1">总收益（{unit}）</div>
            </div>
          </div>
          <div className="flex-1 grid grid-cols-5 gap-2 min-w-0 max-w-[1180px]">
            {cards.map((c) => (
              <MetricItem
                key={c.label}
                icon={c.icon}
                value={c.fmt(period === 'today' ? c.today : c.total)}
                unit={period === 'today' ? c.unitToday : c.unitTotal}
                label={c.label}
              />
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,2.1fr)_minmax(270px,1fr)] gap-3">
        <RevenueChart />
        <Card className="px-4 pt-3.5 pb-3 flex flex-col">
          <CardTitle className="mb-3">设备信息</CardTitle>
          <div className="grid grid-cols-2 gap-2.5 flex-1 auto-rows-fr">
            {DEVICE_INFO.map((d, i) => (
              <InfoCell key={d.label} label={d.label} value={d.value} unit={d.unit} icon={DEVICE_ICONS[i]} />
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,2.1fr)_minmax(270px,1fr)] gap-3">
        <EnergyChart />
        <Card className="px-4 pt-3.5 pb-3 flex flex-col">
          <CardTitle className="mb-3">社会贡献</CardTitle>
          <div className="flex flex-col gap-2.5 flex-1">
            {SOCIAL.map((s) => (
              <div key={s.label} className="relative overflow-hidden rounded-lg px-3.5 py-2.5 flex-1 flex flex-col justify-center" style={{ background: s.bg }}>
                <div className="text-[11.5px] leading-4" style={{ color: s.fg }}>{s.label}</div>
                <div className="mt-1 font-mono text-[17px] font-bold leading-5" style={{ color: s.fg }}>
                  {s.value}
                  <span className="text-[10px] font-normal ml-0.5">{s.unit}</span>
                </div>
                <div className="absolute right-1 bottom-0 opacity-30" style={{ color: s.fg }}>{s.icon}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default SiteOverviewPage;
