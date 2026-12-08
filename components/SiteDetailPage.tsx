import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area,
} from 'recharts';
import {
  Sun, BatteryCharging, PlugZap, PlugZap as PlugDis, Leaf, TreePine, Flame, Zap, ArrowUpFromLine, ArrowDownToLine, MapPin, Plus, Minus,
} from 'lucide-react';
import { REVENUE, revenueSum, METRICS, SOCIAL, DAYS_30, type Period, thousands } from './overviewData';

/* ==========================================================================
   站点概览（线上「微网总览 → 多站总览 → 站点概览」复刻）
   --------------------------------------------------------------------------
   顶部：绿色横条 5 项并网统计
   左列：充储收益（今日 / 累计 + 储能·光伏·充电三列 + 近七日收益曲线）、社会贡献
   中间：站点地图（原型用占位）
   右列：光伏概览 / 储能概览 / 充电站概览（今日 / 累计）
   底部：充储收益柱图（微网 / 光伏 / 储能 / 充电站，日 / 周 / 月）
   充电站按收益报表口径补入，线上为 0。
   ========================================================================== */

const CardShell: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white rounded-xl border border-slate-100 shadow-sm ${className}`}>{children}</div>
);

const C_PV = '#22C55E';
const C_ESS = '#3B82F6';
const C_EV = '#F97316';
const C_EV_DIS = '#8B5CF6';
const GREEN = '#00B578';

/* ---------- 顶部绿条 ---------- */

const TopBar: React.FC = () => {
  const items = [
    { label: '并网上网(kWh)', value: '7' },
    { label: '今日上网(kWh)', value: '8,758' },
    { label: '今日下网(kWh)', value: '1' },
    { label: '累计上网(kWh)', value: '17.22 万' },
    { label: '累计下网(kWh)', value: '156.21 万' },
  ];
  return (
    <div className="rounded-xl text-white px-6 py-3 flex items-center" style={{ background: 'linear-gradient(90deg, #00A870 0%, #00C389 100%)' }}>
      {items.map((it, i) => (
        <div key={it.label} className={`flex-1 text-center ${i > 0 ? 'border-l border-white/25' : ''}`}>
          <div className="font-mono text-[20px] font-black leading-none">{it.value}</div>
          <div className="text-[11px] opacity-85 mt-1">{it.label}</div>
        </div>
      ))}
    </div>
  );
};

/* ---------- 右列：三张概览卡 ---------- */

const OverviewCard: React.FC<{ title: string; icon: React.ReactNode; accent: string; rows: { label: string; today: string; total: string }[] }> = ({
  title, icon, accent, rows,
}) => {
  const [p, setP] = useState<Period>('today');
  return (
    <CardShell className="p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[13px] font-bold text-slate-700 flex items-center gap-1.5">
          <span style={{ color: accent }}>{icon}</span>
          {title}
        </span>
        <div className="inline-flex rounded border border-slate-200 overflow-hidden text-[11px]">
          {(['today', 'total'] as Period[]).map((k) => (
            <button
              key={k}
              onClick={() => setP(k)}
              className={`px-2 py-0.5 ${p === k ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600'}`}
            >
              {k === 'today' ? '今日' : '累计'}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
            <span className="text-[12px] text-slate-500">{r.label}</span>
            <span className="font-mono text-[13px] font-bold text-slate-800">{p === 'today' ? r.today : r.total}</span>
          </div>
        ))}
      </div>
    </CardShell>
  );
};

/* ---------- 近七日 ---------- */

const last7 = DAYS_30.slice(-7);

/* ---------- 页面 ---------- */

type Gran = 'day' | 'week' | 'month';
type RevTab = 'all' | 'pv' | 'ess' | 'ev';

const SiteDetailPage: React.FC = () => {
  const [gran, setGran] = useState<Gran>('day');
  const [tab, setTab] = useState<RevTab>('all');

  // 底部柱图：按颗粒度聚合
  const data = useMemo(() => {
    if (gran === 'day') return DAYS_30;
    const size = gran === 'week' ? 7 : 30;
    const out: (typeof DAYS_30)[number][] = [];
    for (let i = 0; i < DAYS_30.length; i += size) {
      const chunk = DAYS_30.slice(i, i + size);
      const sum = (k: keyof (typeof DAYS_30)[number]) => chunk.reduce((a, b) => a + (b[k] as number), 0);
      out.push({ d: `${chunk[0].d}~${chunk[chunk.length - 1].d}`, pvRev: sum('pvRev'), essRev: sum('essRev'), evChargeRev: sum('evChargeRev'), evDisRev: sum('evDisRev'),
        gridDown: sum('gridDown'), pvGen: sum('pvGen'), essDis: sum('essDis'), essChg: sum('essChg'), evChg: sum('evChg'), evDis: sum('evDis') });
    }
    return out;
  }, [gran]);

  const bars: { key: string; name: string; color: string }[] = [];
  if (tab === 'all' || tab === 'pv') bars.push({ key: 'pvRev', name: '光伏收益', color: C_PV });
  if (tab === 'all' || tab === 'ess') bars.push({ key: 'essRev', name: '储能收益', color: C_ESS });
  if (tab === 'all' || tab === 'ev') {
    bars.push({ key: 'evChargeRev', name: '充电收益', color: C_EV });
    bars.push({ key: 'evDisRev', name: '放电收益', color: C_EV_DIS });
  }

  const m = METRICS;
  const revToday = REVENUE.today;
  const revTotal = REVENUE.total;

  return (
    <div className="flex flex-col gap-3">
      <TopBar />

      {/* 主体三列：左 收益+社会贡献 | 中 地图+底部图 | 右 三张概览 */}
      <div className="grid grid-cols-[290px_1fr_280px] gap-3">
        {/* ---- 左列 ---- */}
        <div className="flex flex-col gap-3">
          <CardShell className="p-3">
            <div className="text-[13px] font-bold text-slate-700 mb-2">充储收益</div>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <div className="bg-emerald-50 rounded-lg px-2.5 py-2">
                <div className="text-[11px] text-slate-500">今日总收益</div>
                <div className="font-mono text-[15px] font-bold text-emerald-700 mt-0.5">{thousands(revenueSum('today'))}<span className="text-[10px] font-normal ml-0.5">元</span></div>
              </div>
              <div className="bg-emerald-50 rounded-lg px-2.5 py-2">
                <div className="text-[11px] text-slate-500">累计总收益</div>
                <div className="font-mono text-[15px] font-bold text-emerald-700 mt-0.5">{thousands(revenueSum('total'))}<span className="text-[10px] font-normal ml-0.5">万元</span></div>
              </div>
            </div>
            {/* 储能 / 光伏 / 充电 三列 */}
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              {[
                { name: '储能', color: C_ESS, today: revToday.ess, total: revTotal.ess },
                { name: '光伏', color: C_PV, today: revToday.pv, total: revTotal.pv },
                { name: '充电', color: C_EV, today: revToday.evCharge + revToday.evDischarge, total: revTotal.evCharge + revTotal.evDischarge },
              ].map((s) => (
                <div key={s.name} className="rounded-lg px-2 py-1.5" style={{ background: `${s.color}14` }}>
                  <div className="flex items-center gap-1 font-bold" style={{ color: s.color }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
                    {s.name}
                  </div>
                  <div className="text-slate-500 mt-1 whitespace-nowrap">今日总收益</div>
                  <div className="font-mono font-bold text-slate-800 whitespace-nowrap text-[11px]">{thousands(s.today)}</div>
                  <div className="text-slate-500 mt-1 whitespace-nowrap">累计总收益</div>
                  <div className="font-mono font-bold text-slate-800 whitespace-nowrap text-[11px]">{thousands(s.total)}<span className="text-[9px] font-normal ml-0.5">万</span></div>
                  <div className="text-slate-500 mt-1 whitespace-nowrap">较昨日</div>
                  <div className="font-mono font-bold" style={{ color: s.color }}>
                    {s.name === '储能' ? '−274.91' : s.name === '光伏' ? '+355.20' : '+48.60'}
                  </div>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-slate-500 mt-2 mb-1">近七日收益</div>
            <div className="h-[70px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={last7} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="g7" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={GREEN} stopOpacity={0.35} />
                      <stop offset="100%" stopColor={GREEN} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Area type="monotone" dataKey="pvRev" stroke={GREEN} strokeWidth={1.5} fill="url(#g7)" isAnimationActive={false} />
                  <XAxis dataKey="d" hide />
                  <YAxis hide domain={[0, 'auto']} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardShell>

          <CardShell className="p-3">
            <div className="text-[13px] font-bold text-slate-700 mb-2">社会贡献</div>
            <div className="flex flex-col gap-1.5">
              {SOCIAL.map((s) => (
                <div key={s.label} className={`rounded-lg px-3 py-2 flex items-center justify-between ${s.icon === 'co2' ? 'bg-sky-50' : s.icon === 'tree' ? 'bg-emerald-50' : 'bg-orange-50'}`}>
                  <div>
                    <div className="text-[11px] text-slate-500">{s.label}</div>
                    <div className="font-mono text-[14px] font-bold text-slate-800">
                      {s.value}<span className="text-[10px] text-slate-400 font-normal ml-0.5">{s.unit}</span>
                    </div>
                  </div>
                  <div className="opacity-70">
                    {s.icon === 'co2' ? <Leaf size={18} className="text-sky-500" /> : s.icon === 'tree' ? <TreePine size={18} className="text-emerald-500" /> : <Flame size={18} className="text-orange-500" />}
                  </div>
                </div>
              ))}
            </div>
          </CardShell>
        </div>

        {/* ---- 中列 ---- */}
        <div className="flex flex-col gap-3 min-w-0">
          {/* 地图占位 */}
          <CardShell className="relative h-[300px] overflow-hidden">
            <MapPlaceholder />
            <div className="absolute right-2 bottom-3 flex flex-col rounded-md border border-slate-200 bg-white shadow-sm overflow-hidden">
              <button className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-50"><Plus size={14} /></button>
              <div className="h-px bg-slate-200" />
              <button className="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-50"><Minus size={14} /></button>
            </div>
            <div className="absolute left-3 bottom-2 text-[10px] text-slate-400">高德地图 · GS(2025)5996号</div>
          </CardShell>

          {/* 底部充储收益 */}
          <CardShell className="p-4 flex-1">
            <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-bold text-slate-700 whitespace-nowrap">充储收益</span>
                <div className="inline-flex rounded-md border border-slate-200 overflow-hidden text-[12px] whitespace-nowrap">
                  {([
                    { key: 'all', label: '微网' }, { key: 'pv', label: '光伏' }, { key: 'ess', label: '储能' }, { key: 'ev', label: '充电站' },
                  ] as { key: RevTab; label: string }[]).map((t) => (
                    <button key={t.key} onClick={() => setTab(t.key)} className={`px-2.5 py-1 whitespace-nowrap ${tab === t.key ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-md border border-slate-200 overflow-hidden text-[12px] whitespace-nowrap">
                  {([
                    { key: 'day', label: '日' }, { key: 'week', label: '周' }, { key: 'month', label: '月' },
                  ] as { key: Gran; label: string }[]).map((t) => (
                    <button key={t.key} onClick={() => setGran(t.key)} className={`px-2.5 py-1 whitespace-nowrap ${gran === t.key ? 'bg-emerald-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
                      {t.label}
                    </button>
                  ))}
                </div>
                <span className="text-[12px] text-slate-500 border border-slate-200 rounded-md px-2 py-1 font-mono whitespace-nowrap">{gran === 'month' ? '2026' : '2026-11'}</span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-5 mb-1">
              {bars.map((b) => (
                <span key={b.key} className="inline-flex items-center gap-1.5 text-[12px] text-slate-600">
                  <span className="w-3 h-[3px] rounded-full" style={{ background: b.color }} />
                  {b.name}
                </span>
              ))}
            </div>
            <div className="h-[220px]">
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
        </div>

        {/* ---- 右列 ---- */}
        <div className="flex flex-col gap-3">
          <OverviewCard
            title="光伏概览" accent={C_PV} icon={<Sun size={14} />}
            rows={[
              { label: '装机容量', today: '1.6 MWp', total: '1.6 MWp' },
              { label: '逆变器数量', today: '1 台', total: '1 台' },
              { label: '今日发电', today: `${thousands(m.pv.today, 1)} kWh`, total: `${thousands(m.pv.total)} 万kWh` },
            ]}
          />
          <OverviewCard
            title="储能概览" accent={C_ESS} icon={<BatteryCharging size={14} />}
            rows={[
              { label: '装机容量', today: '1.04 MWh', total: '1.04 MWh' },
              { label: '总数量', today: '4 台', total: '4 台' },
              { label: '今日充电', today: `${thousands(m.essChg.today, 0)} kWh`, total: `${thousands(m.essChg.total)} 万kWh` },
              { label: '放电', today: `${thousands(m.essDis.today, 0)} kWh`, total: `${thousands(m.essDis.total)} 万kWh` },
            ]}
          />
          <OverviewCard
            title="充电站概览" accent={C_EV} icon={<PlugZap size={14} />}
            rows={[
              { label: '交流桩', today: '0 台', total: '0 台' },
              { label: '直流桩', today: '2 台', total: '2 台' },
              { label: '充电', today: `${thousands(m.evChg.today, 1)} kWh`, total: `${thousands(m.evChg.total)} 万kWh` },
              { label: '放电', today: `${thousands(m.evDis.today, 1)} kWh`, total: `${thousands(m.evDis.total)} 万kWh` },
            ]}
          />
        </div>
      </div>
    </div>
  );
};

/** 站点地图占位：浅色底 + 几条道路 + 站点定位点 */
const MapPlaceholder: React.FC = () => (
  <div className="absolute inset-0" style={{ background: '#EEF3EC' }}>
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 600 300" preserveAspectRatio="none">
      <path d="M0 190 C120 170, 220 240, 360 210 S560 150, 600 170" stroke="#FFFFFF" strokeWidth="14" fill="none" />
      <path d="M0 230 C150 210, 260 280, 400 250 S580 190, 600 205" stroke="#D9E5D6" strokeWidth="8" fill="none" />
      <path d="M140 0 C150 80, 120 180, 160 300" stroke="#FFFFFF" strokeWidth="10" fill="none" />
      <path d="M420 0 C430 90, 400 200, 440 300" stroke="#FFFFFF" strokeWidth="12" fill="none" />
      <path d="M250 0 C255 70, 240 160, 270 300" stroke="#E3EDE0" strokeWidth="6" fill="none" />
      <rect x="440" y="200" width="120" height="80" rx="10" fill="#CFE6C8" />
      <rect x="30" y="40" width="90" height="60" rx="6" fill="#DDE8DA" />
      <rect x="470" y="30" width="80" height="50" rx="6" fill="#DDE8DA" />
    </svg>
    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full flex flex-col items-center">
      <div className="px-2 py-0.5 rounded bg-white border border-emerald-200 shadow-sm text-[11px] text-emerald-700 font-bold whitespace-nowrap mb-1">孚瑞克森 1# 站</div>
      <MapPin size={26} className="text-emerald-500 drop-shadow" fill="#22C55E" stroke="white" strokeWidth={2} />
    </div>
  </div>
);

export default SiteDetailPage;
