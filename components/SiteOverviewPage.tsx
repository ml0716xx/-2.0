import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import { Leaf, TreePine, Flame, Sun, BatteryCharging, Battery, PlugZap } from 'lucide-react';
import { METRICS, REVENUE, revenueSum, DEVICE_INFO, SOCIAL, DAYS_30, type Period, thousands } from './overviewData';

/* ==========================================================================
   单站总览（线上「微网总览 → 单站总览」复刻）
   --------------------------------------------------------------------------
   顶部：总收益环 + 五张指标卡（光伏发电 / 储能放电 / 储能充电 / 充电站充电 / 充电站放电）
   右上：今日数据 / 累计数据 切换，只影响顶部指标
   中部左：收益明细（微网 / 光伏 / 储能 / 充电站 四个 Tab，堆叠柱）
   中部右：设备信息（两列）
   底部左：电量明细（微网 / 光伏 / 电网 / 储能 / 充电站 五个 Tab，堆叠柱）
   底部右：社会贡献三卡
   充电站按收益报表口径补入，线上为 0。
   ========================================================================== */

const CardShell: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white rounded-xl border border-slate-100 shadow-sm ${className}`}>{children}</div>
);

const C_PV = '#22C55E';
const C_ESS = '#3B82F6';
const C_EV = '#F97316';
const C_EV_DIS = '#8B5CF6';
const C_GRID = '#94A3B8';
const C_ESS_CHG = '#93C5FD';

const LegendDot: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-600">
    <span className="w-3 h-[3px] rounded-full" style={{ background: color }} />
    {label}
  </span>
);

const Toggle: React.FC<{ value: Period; onChange: (p: Period) => void }> = ({ value, onChange }) => (
  <div className="inline-flex rounded-md border border-emerald-200 overflow-hidden text-[12px]">
    {(['today', 'total'] as Period[]).map((p) => (
      <button
        key={p}
        onClick={() => onChange(p)}
        className={`px-3 py-1 font-medium transition-colors ${
          value === p ? 'bg-emerald-500 text-white' : 'bg-white text-emerald-600 hover:bg-emerald-50'
        }`}
      >
        {p === 'today' ? '今日数据' : '累计数据'}
      </button>
    ))}
  </div>
);

/** 顶部一张指标卡：浅绿图标 + 数值 + 标签 */
const MetricCard: React.FC<{ icon: React.ReactNode; value: string; unit: string; label: string }> = ({ icon, value, unit, label }) => (
  <div className="flex items-center gap-2.5 bg-slate-50/60 rounded-xl border border-slate-100 px-3 py-2.5 flex-1 min-w-0">
    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-500 flex items-center justify-center shrink-0">{icon}</div>
    <div className="min-w-0">
      <div className="font-mono text-[16px] font-bold text-slate-800 leading-tight whitespace-nowrap">
        {value}
        <span className="text-[10px] text-slate-400 font-normal ml-0.5">{unit}</span>
      </div>
      <div className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">{label}</div>
    </div>
  </div>
);

const TabGroup = <T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string }[]; value: T; onChange: (t: T) => void }) => (
  <div className="inline-flex rounded-md border border-slate-200 overflow-hidden text-[12px]">
    {tabs.map((t) => (
      <button
        key={t.key}
        onClick={() => onChange(t.key)}
        className={`px-3 py-1 transition-colors ${
          value === t.key ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
        }`}
      >
        {t.label}
      </button>
    ))}
  </div>
);

/* ---------- 收益明细 ---------- */

type RevTab = 'all' | 'pv' | 'ess' | 'ev';
const REV_TABS: { key: RevTab; label: string }[] = [
  { key: 'all', label: '微网' },
  { key: 'pv', label: '光伏' },
  { key: 'ess', label: '储能' },
  { key: 'ev', label: '充电站' },
];

const RevenueChart: React.FC = () => {
  const [tab, setTab] = useState<RevTab>('all');
  const data = useMemo(() => DAYS_30.map((d) => ({ ...d })), []);
  const bars: { key: string; name: string; color: string }[] = [];
  if (tab === 'all' || tab === 'pv') bars.push({ key: 'pvRev', name: '光伏收益', color: C_PV });
  if (tab === 'all' || tab === 'ess') bars.push({ key: 'essRev', name: '储能收益', color: C_ESS });
  if (tab === 'all' || tab === 'ev') {
    bars.push({ key: 'evChargeRev', name: '充电收益', color: C_EV });
    bars.push({ key: 'evDisRev', name: '放电收益', color: C_EV_DIS });
  }
  return (
    <CardShell className="p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-4">
          <span className="text-[13px] font-bold text-slate-700">收益明细</span>
          <TabGroup tabs={REV_TABS} value={tab} onChange={setTab} />
        </div>
        <span className="text-[12px] text-slate-400 border border-slate-200 rounded-md px-2 py-0.5">近 30 天</span>
      </div>
      <div className="flex items-center justify-center gap-5 mb-1">
        {bars.map((b) => (
          <LegendDot key={b.key} color={b.color} label={b.name} />
        ))}
      </div>
      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="25%">
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
            <XAxis dataKey="d" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} width={48} domain={[0, 'auto']} tickFormatter={(v: number) => thousands(v, 0)} />
            <Tooltip formatter={(v: number, n: string) => [`${thousands(v)} 元`, n]} labelStyle={{ color: '#475569', fontWeight: 600 }} />
            {bars.map((b) => (
              <Bar key={b.key} dataKey={b.key} name={b.name} stackId="rev" fill={b.color} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </CardShell>
  );
};

/* ---------- 电量明细 ---------- */

type KwhTab = 'all' | 'pv' | 'grid' | 'ess' | 'ev';
const KWH_TABS: { key: KwhTab; label: string }[] = [
  { key: 'all', label: '微网' },
  { key: 'pv', label: '光伏' },
  { key: 'grid', label: '电网' },
  { key: 'ess', label: '储能' },
  { key: 'ev', label: '充电站' },
];

const EnergyChart: React.FC = () => {
  const [tab, setTab] = useState<KwhTab>('all');
  const data = useMemo(() => DAYS_30.map((d) => ({ ...d })), []);
  const bars: { key: string; name: string; color: string }[] = [];
  if (tab === 'all' || tab === 'grid') bars.push({ key: 'gridDown', name: '电网下网电量', color: C_GRID });
  if (tab === 'all' || tab === 'pv') bars.push({ key: 'pvGen', name: '光伏发电量', color: C_PV });
  if (tab === 'all' || tab === 'ess') {
    bars.push({ key: 'essDis', name: '储能放电量', color: C_ESS });
    bars.push({ key: 'essChg', name: '储能充电量', color: C_ESS_CHG });
  }
  if (tab === 'all' || tab === 'ev') {
    bars.push({ key: 'evChg', name: '充电站充电量', color: C_EV });
    bars.push({ key: 'evDis', name: '充电站放电量', color: C_EV_DIS });
  }
  return (
    <CardShell className="p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-4">
          <span className="text-[13px] font-bold text-slate-700">电量明细</span>
          <TabGroup tabs={KWH_TABS} value={tab} onChange={setTab} />
        </div>
        <span className="text-[12px] text-slate-400 border border-slate-200 rounded-md px-2 py-0.5">近 30 天</span>
      </div>
      <div className="flex items-center justify-center gap-5 mb-1">
        {bars.map((b) => (
          <LegendDot key={b.key} color={b.color} label={b.name} />
        ))}
      </div>
      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="25%">
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
            <XAxis dataKey="d" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} width={48} tickFormatter={(v: number) => thousands(v, 0)} />
            <Tooltip formatter={(v: number, n: string) => [`${thousands(v, 1)} kWh`, n]} labelStyle={{ color: '#475569', fontWeight: 600 }} />
            {bars.map((b) => (
              <Bar key={b.key} dataKey={b.key} name={b.name} stackId="kwh" fill={b.color} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </CardShell>
  );
};

/* ---------- 右侧 ---------- */

const DeviceInfoPanel: React.FC = () => (
  <CardShell className="p-4">
    <div className="text-[13px] font-bold text-slate-700 mb-3">设备信息</div>
    <div className="grid grid-cols-2 gap-x-3 gap-y-3">
      {DEVICE_INFO.map((d) => (
        <div key={d.label} className="bg-slate-50 rounded-lg px-3 py-2.5">
          <div className="text-[12px] text-slate-500 leading-4 whitespace-nowrap">{d.label}</div>
          <div className="font-mono text-[14px] font-bold text-slate-800 leading-5 mt-1 whitespace-nowrap">
            {d.value}
            <span className="text-[10px] text-slate-400 font-normal ml-0.5">{d.unit}</span>
          </div>
        </div>
      ))}
    </div>
  </CardShell>
);

const SocialPanel: React.FC = () => (
  <CardShell className="p-4">
    <div className="text-[13px] font-bold text-slate-700 mb-3">社会贡献</div>
    <div className="flex flex-col gap-2.5">
      {SOCIAL.map((s) => (
        <div
          key={s.label}
          className={`flex items-center justify-between rounded-xl px-4 py-3.5 ${
            s.icon === 'co2' ? 'bg-sky-50' : s.icon === 'tree' ? 'bg-emerald-50' : 'bg-orange-50'
          }`}
        >
          <div>
            <div className="text-[12px] text-slate-500">{s.label}</div>
            <div className="font-mono text-[18px] font-bold text-slate-800 mt-0.5">
              {s.value}
              <span className="text-[11px] text-slate-400 font-normal ml-0.5">{s.unit}</span>
            </div>
          </div>
          <div className="opacity-70">
            {s.icon === 'co2' ? <Leaf size={22} className="text-sky-500" /> : s.icon === 'tree' ? <TreePine size={22} className="text-emerald-500" /> : <Flame size={22} className="text-orange-500" />}
          </div>
        </div>
      ))}
    </div>
  </CardShell>
);

/* ---------- 页面 ---------- */

const SiteOverviewPage: React.FC = () => {
  const [period, setPeriod] = useState<Period>('today');
  const rev = REVENUE[period];
  const total = revenueSum(period);
  const unit = period === 'today' ? '元' : '万元';

  // 环图：按收益构成分四段
  const ring = [
    { name: '光伏收益', value: rev.pv, color: C_PV },
    { name: '储能收益', value: rev.ess, color: C_ESS },
    { name: '充电收益', value: rev.evCharge, color: C_EV },
    { name: '放电收益', value: rev.evDischarge, color: C_EV_DIS },
  ].filter((r) => r.value > 0);

  const m = METRICS;
  const cards = [
    { icon: <Sun size={20} />, ...m.pv },
    { icon: <BatteryCharging size={20} />, ...m.essDis },
    { icon: <Battery size={20} />, ...m.essChg },
    { icon: <PlugZap size={20} />, ...m.evChg },
    { icon: <PlugZap size={20} />, ...m.evDis },
  ];

  return (
    <div className="flex flex-col gap-3">
      {/* 顶部指标条 */}
      <CardShell className="px-5 py-4">
        <div className="flex items-center justify-end mb-2">
          <Toggle value={period} onChange={setPeriod} />
        </div>
        <div className="flex items-center gap-5">
          {/* 总收益环 */}
          <div className="relative w-[128px] h-[128px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={ring} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={42} outerRadius={58} paddingAngle={2} isAnimationActive={false}>
                  {ring.map((r) => (
                    <Cell key={r.name} fill={r.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="font-mono text-[20px] font-black text-slate-800 leading-none">{thousands(total)}</div>
              <div className="text-[10px] text-slate-500 mt-1">总收益（{unit}）</div>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-5 mb-2">
              {ring.map((r) => (
                <LegendDot key={r.name} color={r.color} label={r.name} />
              ))}
            </div>
            <div className="flex items-center gap-3">
              {cards.map((c) => (
                <MetricCard
                  key={c.label}
                  icon={c.icon}
                  value={c.fmt(period === 'today' ? c.today : c.total)}
                  unit={period === 'today' ? c.unitToday : c.unitTotal}
                  label={c.label}
                />
              ))}
            </div>
          </div>
        </div>
      </CardShell>

      {/* 中部：收益明细 + 设备信息 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <RevenueChart />
        </div>
        <DeviceInfoPanel />
      </div>

      {/* 底部：电量明细 + 社会贡献 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <EnergyChart />
        </div>
        <SocialPanel />
      </div>
    </div>
  );
};

export default SiteOverviewPage;
