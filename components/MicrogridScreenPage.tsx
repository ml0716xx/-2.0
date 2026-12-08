import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { Sun, BatteryCharging, PlugZap, Zap, Building2, ArrowLeft, ChevronDown } from 'lucide-react';
import { LIVE, HOURS_24, DAYS_30, thousands } from './overviewData';

/* ==========================================================================
   监控大屏「智能微网监控」（线上深色大屏复刻 · 能量流向版）
   --------------------------------------------------------------------------
   独立全屏页，不走侧栏 / 顶栏。左上角返回按钮或 Esc 退回「单站总览」。
   布局（1920 基准，按 16:9 等比缩放）：
     左列  光伏 / 储能 / 充电站 三面板
     中间  能量流向拓扑：市电 · 光伏 · 储能 · 充电站 → 负荷 ←→ 城市核心，箭头标功率
     右列  电网 / 今日曲线 / 今日储能
     底部  收益明细 · 电量明细（微网 / 光伏 / 储能 / 充电站 Tab）
   充电站面板按 V2G 补齐充 / 放电六个指标，线上只有充电且全为 0。
   ========================================================================== */

/* ---------- 主题 ---------- */

const BG = '#0A1628';
const PANEL = 'linear-gradient(180deg, rgba(20,48,92,0.55) 0%, rgba(10,26,52,0.85) 100%)';
const BORDER = 'rgba(56,189,248,0.35)';
const CYAN = '#38BDF8';
const BLUE = '#3B82F6';
const GREEN = '#22D3EE';
const AMBER = '#FBBF24';
const ORANGE = '#FB923C';
const PURPLE = '#A78BFA';
const TEXT = '#E2E8F0';
const DIM = '#7BA7C9';

/** 面板：左上角标题带斜角装饰线 */
const Panel: React.FC<{ title: string; className?: string; right?: React.ReactNode; children: React.ReactNode }> = ({ title, className = '', right, children }) => (
  <div className={`relative rounded-lg border ${className}`} style={{ background: PANEL, borderColor: BORDER }}>
    <div className="flex items-center justify-between px-3 py-1.5 border-b" style={{ borderColor: 'rgba(56,189,248,0.2)' }}>
      <span className="text-[13px] font-bold tracking-wider" style={{ color: CYAN }}>{title}</span>
      {right}
    </div>
    {children}
    {/* 四角装饰 */}
    <span className="absolute left-0 top-0 w-2.5 h-2.5 border-l border-t" style={{ borderColor: CYAN }} />
    <span className="absolute right-0 top-0 w-2.5 h-2.5 border-r border-t" style={{ borderColor: CYAN }} />
    <span className="absolute left-0 bottom-0 w-2.5 h-2.5 border-l border-b" style={{ borderColor: CYAN }} />
    <span className="absolute right-0 bottom-0 w-2.5 h-2.5 border-r border-b" style={{ borderColor: CYAN }} />
  </div>
);

/** 小指标格 */
const Cell: React.FC<{ icon: React.ReactNode; label: string; value: string; unit: string; color?: string }> = ({ icon, label, value, unit, color = TEXT }) => (
  <div className="flex items-center gap-2 rounded-md px-2 py-1.5" style={{ background: 'rgba(56,189,248,0.06)', border: '1px solid rgba(56,189,248,0.12)' }}>
    <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0" style={{ background: 'rgba(56,189,248,0.12)', color: CYAN }}>{icon}</div>
    <div className="min-w-0">
      <div className="font-mono text-[15px] font-bold leading-tight" style={{ color }}>
        {value}
        <span className="text-[10px] font-normal ml-0.5" style={{ color: DIM }}>{unit}</span>
      </div>
      <div className="text-[11px] leading-tight" style={{ color: DIM }}>{label}</div>
    </div>
  </div>
);

/** 大数字 + 标签（面板头部主指标） */
const Head: React.FC<{ icon: React.ReactNode; value: string; unit: string; label: string }> = ({ icon, value, unit, label }) => (
  <div className="flex items-center gap-2.5 px-3 py-2">
    <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.35), rgba(56,189,248,0.05))', color: CYAN }}>{icon}</div>
    <div>
      <div className="font-mono text-[22px] font-black leading-none" style={{ color: TEXT }}>
        {value}
        <span className="text-[11px] font-normal ml-0.5" style={{ color: DIM }}>{unit}</span>
      </div>
      <div className="text-[11px] mt-1" style={{ color: DIM }}>{label}</div>
    </div>
  </div>
);

/* ---------- 左列三面板 ---------- */

const PvPanel: React.FC = () => (
  <Panel title="光伏">
    <Head icon={<Sun size={20} />} value={thousands(LIVE.pv.power)} unit="kW" label="光伏瞬时功率" />
    <div className="grid grid-cols-2 gap-1.5 px-2 pb-2">
      <Cell icon={<Zap size={14} />} label="今日发电量" value={thousands(LIVE.pv.todayKwh, 1)} unit="kWh" />
      <Cell icon={<Zap size={14} />} label="累计发电量" value={thousands(LIVE.pv.totalKwhWan)} unit="万kWh" color={AMBER} />
    </div>
  </Panel>
);

const EssPanel: React.FC = () => (
  <Panel title="储能">
    <div className="flex items-center gap-3 px-3 py-2">
      <div className="text-[12px] leading-tight" style={{ color: DIM }}>
        当前充放电功率
        <div className="font-mono text-[18px] font-bold mt-0.5" style={{ color: TEXT }}>{thousands(LIVE.ess.power)} <span className="text-[10px] font-normal">kW</span></div>
      </div>
      <div className="relative w-[72px] h-[72px] shrink-0">
        <svg viewBox="0 0 72 72" className="w-full h-full -rotate-90">
          <circle cx="36" cy="36" r="30" fill="none" stroke="rgba(56,189,248,0.15)" strokeWidth="6" />
          <circle cx="36" cy="36" r="30" fill="none" stroke={CYAN} strokeWidth="6" strokeDasharray={`${(LIVE.ess.soc / 100) * 188.5} 188.5`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-mono text-[16px] font-black leading-none" style={{ color: TEXT }}>{LIVE.ess.soc}%</div>
          <div className="text-[9px] mt-0.5" style={{ color: DIM }}>当前SOC</div>
        </div>
      </div>
      <div className="text-[12px] leading-tight" style={{ color: DIM }}>
        当前充电功率
        <div className="font-mono text-[18px] font-bold mt-0.5" style={{ color: TEXT }}>{LIVE.ess.charging} <span className="text-[10px] font-normal">kW</span></div>
      </div>
    </div>
    <div className="grid grid-cols-2 gap-1.5 px-2 pb-2">
      <Cell icon={<Zap size={14} />} label="累计充电量" value={thousands(LIVE.ess.totalChgWan)} unit="万kWh" color={BLUE} />
      <Cell icon={<Zap size={14} />} label="累计放电量" value={thousands(LIVE.ess.totalDisWan)} unit="万kWh" color={GREEN} />
      <Cell icon={<Zap size={14} />} label="今日充电量" value={thousands(LIVE.ess.todayDis)} unit="kWh" color={AMBER} />
      <Cell icon={<Zap size={14} />} label="今日放电量" value={thousands(LIVE.ess.todayChg)} unit="kWh" color={ORANGE} />
    </div>
  </Panel>
);

/** 充电站：V2G 双向，六个指标充 / 放对称 */
const EvPanel: React.FC = () => (
  <Panel title="充电站">
    <div className="grid grid-cols-2 gap-1.5 px-2 py-2">
      <Head icon={<PlugZap size={18} />} value={thousands(LIVE.ev.charging)} unit="kW" label="当前充电功率" />
      <Head icon={<PlugZap size={18} />} value={thousands(LIVE.ev.discharging)} unit="kW" label="当前放电功率" />
    </div>
    <div className="grid grid-cols-2 gap-1.5 px-2 pb-2">
      <Cell icon={<Zap size={14} />} label="今日充电量" value={thousands(LIVE.ev.todayChg, 1)} unit="kWh" color={ORANGE} />
      <Cell icon={<Zap size={14} />} label="今日放电量" value={thousands(LIVE.ev.todayDis, 1)} unit="kWh" color={PURPLE} />
      <Cell icon={<Zap size={14} />} label="累计充电量" value={thousands(LIVE.ev.totalChgWan)} unit="万kWh" color={ORANGE} />
      <Cell icon={<Zap size={14} />} label="累计放电量" value={thousands(LIVE.ev.totalDisWan)} unit="万kWh" color={PURPLE} />
    </div>
  </Panel>
);

/* ---------- 右列 ---------- */

const GridPanel: React.FC = () => (
  <Panel title="电网">
    <div className="grid grid-cols-2 gap-1.5 px-2 py-2">
      <Head icon={<Building2 size={18} />} value={thousands(LIVE.grid.upstream)} unit="kW" label="当前上网功率" />
      <Head icon={<Building2 size={18} />} value={thousands(LIVE.grid.downstream)} unit="kW" label="当前下网功率" />
    </div>
    <div className="grid grid-cols-2 gap-1.5 px-2 pb-2">
      <Cell icon={<Zap size={14} />} label="累计上网电量" value={thousands(LIVE.grid.todayUp)} unit="万kWh" color={GREEN} />
      <Cell icon={<Zap size={14} />} label="累计下网电量" value={thousands(LIVE.grid.todayDown)} unit="万kWh" color={CYAN} />
      <Cell icon={<Zap size={14} />} label="今日上网电量" value="7" unit="kWh" color={AMBER} />
      <Cell icon={<Zap size={14} />} label="今日下网电量" value={thousands(8736)} unit="kWh" color={ORANGE} />
    </div>
  </Panel>
);

const axisStyle = { tick: { fontSize: 10, fill: DIM }, axisLine: { stroke: 'rgba(56,189,248,0.2)' }, tickLine: false as const };
const tooltipStyle = {
  contentStyle: { background: 'rgba(10,22,40,0.95)', border: `1px solid ${BORDER}`, borderRadius: 8, fontSize: 11, color: TEXT },
  labelStyle: { color: CYAN, fontWeight: 600 },
};

const TodayCurve: React.FC = () => {
  const [k, setK] = useState<'all' | 'pv' | 'ess' | 'ev'>('all');
  return (
    <Panel
      title="今日曲线"
      right={
        <select value={k} onChange={(e) => setK(e.target.value as typeof k)} className="h-6 text-[11px] rounded border px-1 outline-none" style={{ background: 'rgba(10,22,40,0.9)', color: TEXT, borderColor: BORDER }}>
          <option value="all">全部曲线</option>
          <option value="pv">光伏</option>
          <option value="ess">储能</option>
          <option value="ev">充电站</option>
        </select>
      }
    >
      <div className="px-2 pb-2 pt-1">
        <div className="flex items-center justify-center gap-4 text-[11px] mb-1" style={{ color: DIM }}>
          {(k === 'all' || k === 'pv') && <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-full" style={{ background: GREEN }} />光伏功率</span>}
          {(k === 'all' || k === 'ess') && <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-full" style={{ background: CYAN }} />储能功率</span>}
          {(k === 'all' || k === 'ev') && <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-full" style={{ background: ORANGE }} />充电功率</span>}
          {(k === 'all' || k === 'ev') && <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-full" style={{ background: PURPLE }} />放电功率</span>}
          {k === 'all' && <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-full" style={{ background: AMBER }} />负荷功率</span>}
        </div>
        <div className="h-[150px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={HOURS_24} margin={{ top: 4, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.12)" vertical={false} />
              <XAxis dataKey="h" {...axisStyle} interval={3} />
              <YAxis {...axisStyle} width={36} domain={[-300, 1600]} tickFormatter={(v: number) => String(Math.round(v))} />
              <Tooltip {...tooltipStyle} formatter={(v: number) => [`${thousands(v, 1)} kW`]} />
              {(k === 'all' || k === 'pv') && <Line type="monotone" dataKey="pv" stroke={GREEN} strokeWidth={1.4} dot={false} isAnimationActive={false} />}
              {(k === 'all' || k === 'ess') && <Line type="monotone" dataKey="ess" stroke={CYAN} strokeWidth={1.4} dot={false} isAnimationActive={false} />}
              {(k === 'all' || k === 'ev') && <Line type="monotone" dataKey="evChg" stroke={ORANGE} strokeWidth={1.4} dot={false} isAnimationActive={false} />}
              {(k === 'all' || k === 'ev') && <Line type="monotone" dataKey="evDis" stroke={PURPLE} strokeWidth={1.4} dot={false} isAnimationActive={false} />}
              {k === 'all' && <Line type="monotone" dataKey="load" stroke={AMBER} strokeWidth={1.2} dot={false} strokeDasharray="4 3" isAnimationActive={false} />}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Panel>
  );
};

const TodayEss: React.FC = () => (
  <Panel title="今日储能">
    <div className="px-2 pb-2 pt-1">
      <div className="flex items-center justify-end gap-4 text-[11px] mb-1" style={{ color: DIM }}>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: CYAN }} />上网电量</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm" style={{ background: ORANGE }} />用电电量</span>
        <span className="flex items-center gap-1"><span className="w-3 h-[3px] rounded-full" style={{ background: AMBER }} />满功率</span>
      </div>
      <div className="h-[150px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={HOURS_24} margin={{ top: 4, right: 6, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.12)" vertical={false} />
            <XAxis dataKey="h" {...axisStyle} interval={3} />
            <YAxis yAxisId="kwh" {...axisStyle} width={36} domain={[0, 300]} tickFormatter={(v: number) => String(Math.round(v))} />
            <YAxis yAxisId="pct" orientation="right" {...axisStyle} width={30} domain={[0, 100]} tickFormatter={(v: number) => String(Math.round(v))} />
            <Tooltip {...tooltipStyle} formatter={(v: number, n: string) => [n === 'SOC' ? `${Math.round(v)}%` : `${thousands(Math.abs(v), 0)} kWh`, n === 'SOC' ? 'SOC' : '充放电功率']} />
            <Line yAxisId="pct" type="monotone" dataKey="soc" name="SOC" stroke={AMBER} strokeWidth={1.6} dot={false} isAnimationActive={false} />
            <Line yAxisId="kwh" type="stepAfter" dataKey="ess" stroke={ORANGE} strokeWidth={1.2} dot={false} isAnimationActive={false} name="充放电功率" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  </Panel>
);

/* ---------- 中间：能量流向拓扑 ---------- */

/** 节点：图标 + 名称 + 副标题；信息卡统一挂在节点正下方，两列（标签左、值右） */
const Node: React.FC<{ x: number; y: number; w: number; title: string; sub: string; color: string; icon: React.ReactNode; info?: [string, string][] }> = ({
  x, y, w, title, sub, color, icon, info,
}) => (
  <g>
    <ellipse cx={x + w / 2} cy={y + 50} rx={w * 0.46} ry={9} fill={color} opacity={0.22} />
    <rect x={x} y={y} width={w} height={46} rx={8} fill={color} opacity={0.16} stroke={color} strokeOpacity={0.65} strokeWidth={1.2} />
    <rect x={x + 10} y={y + 10} width={26} height={26} rx={6} fill={color} opacity={0.95} />
    <foreignObject x={x + 10} y={y + 10} width={26} height={26}>
      <div xmlns="http://www.w3.org/1999/xhtml" style={{ width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#06121F' }}>{icon}</div>
    </foreignObject>
    <text x={x + 44} y={y + 21} fill={TEXT} fontSize={13} fontWeight={700}>{title}</text>
    <text x={x + 44} y={y + 37} fill={DIM} fontSize={10.5}>{sub}</text>
    {info && (
      <g>
        {/* 信息卡底 */}
        <rect x={x} y={y + 58} width={w} height={info.length * 15 + 10} rx={6} fill="rgba(10,22,40,0.75)" stroke={color} strokeOpacity={0.3} />
        {info.map(([k, v], i) => {
          const iy = y + 58 + 16 + i * 15;
          return (
            <g key={k}>
              <text x={x + 10} y={iy} fill={DIM} fontSize={10.5}>{k}</text>
              <text x={x + w - 10} y={iy} fill={TEXT} fontSize={10.5} fontWeight={700} textAnchor="end">{v}</text>
            </g>
          );
        })}
      </g>
    )}
  </g>
);

/** 带箭头的连线，标注放在线段中点偏移处；off 控制标注相对中点的偏移，避免多条线标注打架 */
const Flow: React.FC<{ from: [number, number]; to: [number, number]; label: string; color: string; dash?: boolean; bend?: number; side?: 1 | -1 }> = ({
  from, to, label, color, dash, bend = 0, side = 1,
}) => {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2;
  // 垂直于线段方向的单位向量，用来做弧度和标注偏移
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const cx = mx + nx * bend, cy = my + ny * bend;
  const d = `M ${from[0]} ${from[1]} Q ${cx} ${cy} ${to[0]} ${to[1]}`;
  // 标注沿法线方向再推 14px（弯向哪边就往哪边推），保证不压线
  const lx = (mx + cx) / 2 + nx * 14 * side, ly = (my + cy) / 2 + ny * 14 * side;
  const marker = `arr-${color.replace('#', '')}`;
  return (
    <g>
      <defs>
        <marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth={7} markerHeight={7} orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeOpacity={0.8} strokeDasharray={dash ? '5 4' : undefined} markerEnd={`url(#${marker})`} />
      <text x={lx} y={ly} fill={color} fontSize={10.5} fontWeight={700} textAnchor="middle">{label}</text>
    </g>
  );
};

/**
 * 拓扑坐标（viewBox 640×460）：
 *   核心居中 (320, 230)；市电左上、光伏右上、储能左下、充电站右下、负荷右中（核心右侧）
 *   箭头一律从源指向核心、从核心指向负荷，不穿越核心圆
 */
const Topology: React.FC = () => (
  <Panel title="站点拓扑" className="flex-1 min-h-0 flex flex-col" right={<span className="text-[10px]" style={{ color: DIM }}>孚瑞克森 1# 站 · 实时</span>}>
    <div className="flex-1 min-h-0 px-1 pb-1">
      <svg viewBox="0 0 640 460" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={CYAN} stopOpacity={0.5} />
            <stop offset="100%" stopColor={CYAN} stopOpacity={0} />
          </radialGradient>
        </defs>
        {/* 核心光晕 + 城市图标 */}
        <circle cx={300} cy={222} r={98} fill="url(#core)" />
        <circle cx={300} cy={222} r={62} fill="none" stroke={CYAN} strokeOpacity={0.45} strokeDasharray="6 5" />
        <foreignObject x={266} y={188} width={68} height={68}>
          <div xmlns="http://www.w3.org/1999/xhtml" style={{ width: 68, height: 68, display: 'flex', alignItems: 'center', justifyContent: 'center', color: CYAN }}>
            <Building2 size={58} strokeWidth={1.2} />
          </div>
        </foreignObject>
        <text x={300} y={274} fill={CYAN} fontSize={12} fontWeight={700} textAnchor="middle">微网核心</text>

        {/* 五个节点 */}
        <Node x={28} y={26} w={158} title="市电" sub="电网 · 分时电价" color={CYAN} icon={<Zap size={18} />}
          info={[['上网电量', '0 kWh'], ['下网电量', '1,621 kWh'], ['购电电量', '376 kWh'], ['购电费用', '4.60 元']]} />
        <Node x={454} y={26} w={158} title="光伏" sub="光伏自动消纳" color={GREEN} icon={<Sun size={18} />}
          info={[['今日发电', '1,623.7 kWh'], ['当前功率', '195.31 kW']]} />
        <Node x={454} y={148} w={158} title="负荷" sub="园区用电" color={AMBER} icon={<Building2 size={18} />}
          info={[['用电功率', '1.29 MW'], ['今日用电', '2,343 kWh']]} />
        <Node x={28} y={318} w={158} title="储能" sub="储能自动消纳" color={BLUE} icon={<BatteryCharging size={18} />}
          info={[['容量', '1.036 MWh'], ['当前 SOC', '93%'], ['今日充电', '305 kWh'], ['今日放电', '1,033 kWh'], ['今日收益', '274.91 元']]} />
        <Node x={454} y={300} w={158} title="充电站" sub="V2G 双向" color={ORANGE} icon={<PlugZap size={18} />}
          info={[['今日充电', '2,251.5 kWh'], ['今日放电', '694.3 kWh'], ['当前充电', '96.4 kW'], ['当前放电', '58.7 kW']]} />

        {/* 能流：源 → 核心 */}
        <Flow from={[186, 70]} to={[254, 176]} label="购电 1.16 MW" color={CYAN} bend={-14} side={-1} />
        <Flow from={[454, 70]} to={[348, 176]} label="发电 195.31 kW" color={GREEN} bend={14} />
        <Flow from={[186, 348]} to={[252, 276]} label="放电 9.3 kW" color={CYAN} bend={20} />
        <Flow from={[454, 340]} to={[346, 272]} label="放电 58.7 kW" color={PURPLE} bend={-18} side={-1} />
        {/* 能流：核心 → 负荷 */}
        <Flow from={[362, 214]} to={[454, 190]} label="用电 1.29 MW" color={AMBER} bend={0} side={-1} />
        {/* 能流：核心 → 充电站（充电方向）。储能此刻在放电，不画充电线 */}
        <Flow from={[350, 244]} to={[454, 316]} label="充电 96.4 kW" color={ORANGE} bend={18} />
      </svg>
    </div>
  </Panel>
);

/* ---------- 底部图表 ---------- */

type Tab = 'all' | 'pv' | 'ess' | 'ev';
const TABS: { key: Tab; label: string }[] = [{ key: 'all', label: '微网' }, { key: 'pv', label: '光伏' }, { key: 'ess', label: '储能' }, { key: 'ev', label: '充电站' }];

const Tabs: React.FC<{ value: Tab; onChange: (t: Tab) => void }> = ({ value, onChange }) => (
  <div className="flex items-center gap-0.5">
    {TABS.map((t) => (
      <button key={t.key} onClick={() => onChange(t.key)} className="px-2.5 py-0.5 text-[11px] rounded" style={{ background: value === t.key ? CYAN : 'transparent', color: value === t.key ? '#06121F' : TEXT, fontWeight: 700 }}>
        {t.label}
      </button>
    ))}
  </div>
);

const BottomCharts: React.FC = () => {
  const [rev, setRev] = useState<Tab>('all');
  const [kwh, setKwh] = useState<Tab>('all');
  const revBars: { key: string; name: string; color: string }[] = [];
  if (rev === 'all' || rev === 'pv') revBars.push({ key: 'pvRev', name: '光伏收益', color: GREEN });
  if (rev === 'all' || rev === 'ess') revBars.push({ key: 'essRev', name: '储能收益', color: CYAN });
  if (rev === 'all' || rev === 'ev') { revBars.push({ key: 'evChargeRev', name: '充电收益', color: ORANGE }); revBars.push({ key: 'evDisRev', name: '放电收益', color: PURPLE }); }
  const kwhBars: { key: string; name: string; color: string }[] = [];
  if (kwh === 'all' || kwh === 'grid') kwhBars.push({ key: 'gridDown', name: '电网下网', color: DIM });
  if (kwh === 'all' || kwh === 'pv') kwhBars.push({ key: 'pvGen', name: '光伏发电', color: GREEN });
  if (kwh === 'all' || kwh === 'ess') { kwhBars.push({ key: 'essDis', name: '储能放电', color: CYAN }); kwhBars.push({ key: 'essChg', name: '储能充电', color: BLUE }); }
  if (kwh === 'all' || kwh === 'ev') { kwhBars.push({ key: 'evChg', name: '充电站充电', color: ORANGE }); kwhBars.push({ key: 'evDis', name: '充电站放电', color: PURPLE }); }
  return (
    <div className="grid grid-cols-2 gap-2">
      <Panel title="收益明细" right={<Tabs value={rev} onChange={setRev} />}>
        <div className="px-2 pb-1 pt-0.5">
          <div className="flex items-center justify-end gap-3 text-[10px] mb-0.5" style={{ color: DIM }}>
            {revBars.map((b) => <span key={b.key} className="flex items-center gap-1"><span className="w-2.5 h-[3px] rounded-full" style={{ background: b.color }} />{b.name}</span>)}
          </div>
          <div className="h-[150px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DAYS_30} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.12)" vertical={false} />
                <XAxis dataKey="d" {...axisStyle} interval={2} />
                <YAxis {...axisStyle} width={36} tickFormatter={(v: number) => thousands(v, 0)} />
                <Tooltip {...tooltipStyle} formatter={(v: number) => [`${thousands(v)} 元`]} />
                {revBars.map((b) => <Bar key={b.key} dataKey={b.key} name={b.name} stackId="r" fill={b.color} isAnimationActive={false} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Panel>
      <Panel title="电量明细" right={<Tabs value={kwh} onChange={setKwh} />}>
        <div className="px-2 pb-1 pt-0.5">
          <div className="flex items-center justify-end gap-3 text-[10px] mb-0.5" style={{ color: DIM }}>
            {kwhBars.map((b) => <span key={b.key} className="flex items-center gap-1"><span className="w-2.5 h-[3px] rounded-full" style={{ background: b.color }} />{b.name}</span>)}
          </div>
          <div className="h-[150px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DAYS_30} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(56,189,248,0.12)" vertical={false} />
                <XAxis dataKey="d" {...axisStyle} interval={2} />
                <YAxis {...axisStyle} width={36} tickFormatter={(v: number) => thousands(v, 0)} />
                <Tooltip {...tooltipStyle} formatter={(v: number) => [`${thousands(v, 1)} kWh`]} />
                {kwhBars.map((b) => <Bar key={b.key} dataKey={b.key} name={b.name} stackId="k" fill={b.color} isAnimationActive={false} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Panel>
    </div>
  );
};

/* ---------- 页面 ---------- */

/** 设计基准：按 1920×1080 排版，再整体等比缩放到实际视口，小窗口也不会挤压重叠 */
const BASE_W = 1920;
const BASE_H = 1080;

const MicrogridScreenPage: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit();
    };
    const fit = () => setScale(Math.min(window.innerWidth / BASE_W, window.innerHeight / BASE_H));
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', fit);
    fit();
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', fit);
    };
  }, [onExit]);

  return (
    <div className="w-screen h-screen overflow-hidden text-white select-none" style={{ background: BG }}>
      <div
        className="flex flex-col origin-top-left"
        style={{ width: BASE_W, height: BASE_H, transform: `scale(${scale})`, marginLeft: (window.innerWidth - BASE_W * scale) / 2, marginTop: (window.innerHeight - BASE_H * scale) / 2 }}
      >
      {/* 顶栏 */}
      <div className="relative shrink-0 h-[56px] flex items-center justify-center" style={{ background: 'linear-gradient(180deg, rgba(56,189,248,0.18) 0%, rgba(10,22,40,0) 100%)', borderBottom: `1px solid ${BORDER}` }}>
        <button onClick={onExit} className="absolute left-4 flex items-center gap-1.5 text-[12px] px-2.5 py-1 rounded-md border" style={{ color: CYAN, borderColor: BORDER, background: 'rgba(56,189,248,0.08)' }}>
          <ArrowLeft size={13} /> 返回
        </button>
        <div className="flex items-center gap-3">
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: GREEN }} />
          <span className="text-[24px] font-black tracking-[0.3em]" style={{ color: TEXT }}>智能微网监控</span>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: GREEN }} />
        </div>
        <div className="absolute right-4 flex items-center gap-2 text-[12px]" style={{ color: DIM }}>
          <button className="px-2.5 py-1 rounded-md border" style={{ borderColor: BORDER, color: TEXT }}>孚瑞克森 <ChevronDown size={12} className="inline" /></button>
          <button className="px-2.5 py-1 rounded-md border flex items-center gap-1" style={{ borderColor: BORDER, color: TEXT }}><Zap size={12} /> 能流视图</button>
        </div>
        <div className="absolute left-4 top-1.5 text-[10px]" style={{ color: DIM }}>TinaSmart · 天合智能微网</div>
      </div>

      {/* 主体 */}
      <div className="flex-1 min-h-0 grid grid-cols-[300px_1fr_420px] grid-rows-[auto_1fr_auto] gap-2 p-2">
        {/* 左列 */}
        <div className="row-span-3 flex flex-col gap-2 min-h-0">
          <PvPanel />
          <EssPanel />
          <EvPanel />
        </div>

        {/* 中间拓扑 */}
        <div className="row-span-2 min-h-0 flex flex-col">
          <Topology />
        </div>

        {/* 右列 */}
        <div className="flex flex-col gap-2 min-h-0">
          <GridPanel />
          <div className="flex-1 min-h-0"><TodayCurve /></div>
        </div>
        <div className="min-h-0"><TodayEss /></div>

        {/* 底部图表 */}
        <div className="col-span-2">
          <BottomCharts />
        </div>
      </div>
      </div>
    </div>
  );
};

export default MicrogridScreenPage;
