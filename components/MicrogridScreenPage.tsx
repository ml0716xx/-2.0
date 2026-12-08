import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import { Sun, BatteryCharging, PlugZap, Zap, Building2, ArrowLeft, ChevronDown, Activity, Factory, Gauge, Power } from 'lucide-react';
import { LIVE, HOURS_24, DAYS_30, thousands } from './overviewData';

/* ==========================================================================
   监控大屏「智能微网监控」（按线上深色大屏 1:1 还原）
   --------------------------------------------------------------------------
   视觉体系：
     · 底：深藏青 + 径向光晕 + 细网格
     · 面板：深蓝渐变玻璃 + 青色细边 + 四角包边；标题条左端竖线、右端斜切带斜纹
     · 数值：青色发光等宽字体，单位小一号灰青
     · 小卡：深蓝底 + 青边 + 左侧六边形/圆形图标位，标签在上、数值在下
     · 拓扑：中央雷达盘 + 等距发光图标 + 曲线连线（发光 + 箭头 + 带底标签）
   布局：左列 光伏/储能/充电站 · 中列 拓扑 + 底部图表 · 右列 电网/今日曲线/今日储能
   ========================================================================== */

const BG = '#050E1C';
const PANEL_BG = 'linear-gradient(168deg, rgba(16,52,94,0.92) 0%, rgba(7,24,45,0.96) 55%, rgba(5,17,33,0.98) 100%)';
const LINE = 'rgba(60,178,255,0.45)';
const LINE_SOFT = 'rgba(60,178,255,0.22)';
const CYAN = '#41C9FF';
const CYAN_DIM = '#7FB8DD';
const TEXT = '#DCEBF9';
const DIM = '#7DA3C4';
const GREEN = '#2FE0A8';
const RED = '#FF5A6E';
const AMBER = '#FFC53D';
const ORANGE = '#FF9040';
const PURPLE = '#A98BFF';

const BASE_W = 1920;
const BASE_H = 1080;

/* ---------- 面板 ---------- */

/** 面板：四角包边 + 标题条（右端斜切 + 斜纹） */
const Panel: React.FC<{ title?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string }> = ({ title, right, children, className = '' }) => (
  <div className={`relative flex flex-col min-h-0 ${className}`} style={{ background: PANEL_BG, border: `1px solid ${LINE}`, boxShadow: 'inset 0 0 32px rgba(24,120,200,0.18)' }}>
    {/* 四角包边 */}
    {[
      'left-0 top-0 border-l-2 border-t-2',
      'right-0 top-0 border-r-2 border-t-2',
      'left-0 bottom-0 border-l-2 border-b-2',
      'right-0 bottom-0 border-r-2 border-b-2',
    ].map((c, i) => (
      <span key={i} className={`pointer-events-none absolute w-2.5 h-2.5 ${c}`} style={{ borderColor: CYAN }} />
    ))}

    {/* 标题条 */}
    <div className="relative h-[30px] shrink-0 flex items-center justify-between pr-2">
      <div
        className="relative h-full flex items-center pl-3 pr-10"
        style={{ background: 'linear-gradient(90deg, rgba(38,120,190,0.55) 0%, rgba(24,80,140,0.25) 70%, rgba(24,80,140,0) 100%)', clipPath: 'polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%)' }}
      >
        <span className="w-[3px] h-[13px] mr-2" style={{ background: CYAN, boxShadow: `0 0 8px ${CYAN}` }} />
        <span className="text-[13.5px] font-bold tracking-wide" style={{ color: '#CFE9FF' }}>{title}</span>
      </div>
      {/* 标题条右侧斜纹装饰 */}
      <div className="flex-1 h-[8px] ml-2 mr-2 opacity-40" style={{ background: 'repeating-linear-gradient(115deg, rgba(65,201,255,0.55) 0 2px, transparent 2px 6px)' }} />
      {right}
    </div>

    <div className="flex-1 min-h-0 flex flex-col">{children}</div>
  </div>
);

/** 发光图标球 */
const Orb: React.FC<{ icon: React.ReactNode; size?: number; color?: string }> = ({ icon, size = 46, color = CYAN }) => (
  <span
    className="relative flex items-center justify-center shrink-0 rounded-full"
    style={{
      width: size, height: size,
      background: `radial-gradient(circle at 50% 45%, ${color}55 0%, ${color}1a 55%, transparent 75%)`,
      boxShadow: `inset 0 0 10px ${color}44, 0 0 14px ${color}22`,
      border: `1px solid ${color}55`,
      color,
    }}
  >
    {icon}
  </span>
);

/** 顶部大指标：球 + 标签在上、数值在下 */
const BigStat: React.FC<{ icon: React.ReactNode; label: string; value: string; unit: string; color?: string }> = ({ icon, label, value, unit, color = CYAN }) => (
  <div className="flex items-center gap-2.5 px-3 py-2">
    <Orb icon={icon} />
    <div className="min-w-0">
      <div className="text-[11.5px] leading-4" style={{ color: DIM }}>{label}</div>
      <div className="font-mono text-[24px] font-bold leading-6 tracking-wide" style={{ color, textShadow: `0 0 12px ${color}66` }}>
        {value}
        <span className="text-[11px] font-normal ml-1" style={{ color: DIM }}>{unit}</span>
      </div>
    </div>
  </div>
);

/** 小卡：圆圈图标 + 标签 + 数值 */
const Stat: React.FC<{ icon: React.ReactNode; label: string; value: string; unit: string; valueColor?: string }> = ({ icon, label, value, unit, valueColor = TEXT }) => (
  <div
    className="flex items-center gap-2 px-2 py-[7px] min-w-0"
    style={{ background: 'linear-gradient(180deg, rgba(24,72,124,0.5) 0%, rgba(10,32,58,0.6) 100%)', border: `1px solid ${LINE_SOFT}` }}
  >
    <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ background: 'rgba(65,201,255,0.12)', border: `1px solid ${LINE_SOFT}`, color: CYAN }}>
      {icon}
    </span>
    <div className="min-w-0">
      <div className="text-[10.5px] leading-3.5 whitespace-nowrap" style={{ color: DIM }}>{label}</div>
      <div className="font-mono text-[13px] font-bold leading-4 whitespace-nowrap" style={{ color: valueColor }}>{value}</div>
    </div>
  </div>
);

/* ---------- 左列 ---------- */

const PvPanel: React.FC = () => (
  <Panel title="光伏" className="shrink-0">
    <div className="relative flex flex-col items-center justify-center py-2">
      <div className="font-mono text-[38px] font-bold leading-none tracking-wide" style={{ color: CYAN, textShadow: `0 0 18px ${CYAN}77` }}>
        {thousands(LIVE.pv.power)}
        <span className="text-[13px] font-normal ml-1.5" style={{ color: DIM }}>kW</span>
      </div>
      <svg width="132" height="54" viewBox="0 0 132 54" className="my-1">
        <defs>
          <linearGradient id="pvArr" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7FE3FF" /><stop offset="100%" stopColor="#1E7BC4" />
          </linearGradient>
          <linearGradient id="pvGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CYAN} stopOpacity="0.55" /><stop offset="100%" stopColor={CYAN} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* 光束 */}
        <path d="M46 20 L66 8 L86 20 L66 32 Z" fill="url(#pvGlow)" opacity="0.5" />
        {/* 等距底座 */}
        <ellipse cx="66" cy="44" rx="42" ry="9" fill="url(#pvGlow)" opacity="0.55" />
        <ellipse cx="66" cy="44" rx="26" ry="5" fill={CYAN} opacity="0.12" />
        <ellipse cx="66" cy="43" rx="34" ry="7" fill="none" stroke={CYAN} strokeOpacity="0.45" strokeWidth="1" />
        <g transform="translate(38,10)">
          <path d="M0 10 L29 0 L58 10 L29 20 Z" fill="url(#pvArr)" opacity="0.95" />
          {[0.25, 0.5, 0.75].map((t) => <path key={t} d={`M${29 * t} ${10 - 10 * t} L${29 + 29 * t} ${20 - 10 * t}`} stroke="#0A2A4A" strokeWidth="1" />)}
          <path d="M0 10 L0 13 L29 23 L58 13 L58 10 L29 20 Z" fill="#0E5285" />
        </g>
      </svg>
      <div className="px-4 py-[3px] text-[11.5px] tracking-wide" style={{ background: 'linear-gradient(90deg, rgba(38,120,190,0) 0%, rgba(38,120,190,0.6) 50%, rgba(38,120,190,0) 100%)', color: '#CFE9FF', border: `1px solid ${LINE_SOFT}`, borderLeft: 'none', borderRight: 'none' }}>光伏瞬时功率</div>
    </div>
    <div className="grid grid-cols-2 gap-1.5 px-2 pb-2">
      <Stat icon={<Zap size={12} />} label="今日发电量" value={`${thousands(LIVE.pv.todayKwh, 1)} kWh`} unit="" />
      <Stat icon={<Zap size={12} />} label="累计发电量" value={`${thousands(LIVE.pv.totalKwhWan)} 万kWh`} unit="" valueColor={AMBER} />
    </div>
  </Panel>
);

const EssPanel: React.FC = () => (
  <Panel title="储能" className="flex-[0.92]">
    <div className="flex-1 min-h-0 flex flex-col gap-2 px-2 py-2">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <div className="text-[11px]" style={{ color: DIM }}>当前放电功率</div>
          <div className="font-mono text-[22px] font-bold leading-6" style={{ color: CYAN, textShadow: `0 0 12px ${CYAN}66` }}>
            {thousands(LIVE.ess.power)}<span className="text-[11px] font-normal ml-1" style={{ color: DIM }}>kW</span>
          </div>
        </div>
        {/* SOC 环 */}
        <div className="relative w-[78px] h-[78px]">
          <svg viewBox="0 0 78 78" className="w-full h-full -rotate-90">
            <circle cx="39" cy="39" r="32" fill="none" stroke="rgba(65,201,255,0.15)" strokeWidth="5" />
            <circle cx="39" cy="39" r="32" fill="none" stroke={CYAN} strokeWidth="5" strokeDasharray={`${(LIVE.ess.soc / 100) * 201} 201`} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${CYAN})` }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-[9.5px] leading-3" style={{ color: DIM }}>当前SOC</div>
            <div className="font-mono text-[15px] font-bold leading-4" style={{ color: TEXT }}>{LIVE.ess.soc}%</div>
          </div>
        </div>
        <div>
          <div className="text-[11px]" style={{ color: DIM }}>当前充电功率</div>
          <div className="font-mono text-[22px] font-bold leading-6" style={{ color: CYAN, textShadow: `0 0 12px ${CYAN}66` }}>
            {LIVE.ess.charging}<span className="text-[11px] font-normal ml-1" style={{ color: DIM }}>kW</span>
          </div>
        </div>
      </div>
      <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-1.5">
        <Stat icon={<Zap size={12} />} label="累计放电量" value={`${thousands(LIVE.ess.totalDisWan)} 万kWh`} unit="" />
        <Stat icon={<Zap size={12} />} label="累计充电量" value={`${thousands(LIVE.ess.totalChgWan)} 万kWh`} unit="" />
        <Stat icon={<Zap size={12} />} label="今日放电量" value={`${thousands(LIVE.ess.todayDis)} kWh`} unit="" valueColor={AMBER} />
        <Stat icon={<Zap size={12} />} label="今日充电量" value={`${thousands(LIVE.ess.todayChg)} kWh`} unit="" valueColor={AMBER} />
      </div>
    </div>
  </Panel>
);

/** 充电站：V2G 双向，充电 / 放电两组对称 */
const EvPanel: React.FC = () => (
  <Panel title="充电站" className="flex-[1.08]">
    <div className="flex-1 min-h-0 flex flex-col gap-2 px-2 py-2">
      <div className="grid grid-cols-2 gap-1.5 shrink-0">
        <div className="flex items-center gap-2 px-2 py-1.5" style={{ background: 'rgba(24,72,124,0.4)', border: `1px solid ${LINE_SOFT}` }}>
          <Orb icon={<PlugZap size={15} />} size={32} color={ORANGE} />
          <div className="min-w-0">
            <div className="text-[10px] leading-3.5" style={{ color: DIM }}>当前充电功率</div>
            <div className="font-mono text-[15px] font-bold leading-5" style={{ color: TEXT }}>{thousands(LIVE.ev.charging)}<span className="text-[9px] ml-0.5" style={{ color: DIM }}>kW</span></div>
          </div>
        </div>
        <div className="flex items-center gap-2 px-2 py-1.5" style={{ background: 'rgba(24,72,124,0.4)', border: `1px solid ${LINE_SOFT}` }}>
          <Orb icon={<PlugZap size={15} />} size={32} color={PURPLE} />
          <div className="min-w-0">
            <div className="text-[10px] leading-3.5" style={{ color: DIM }}>当前放电功率</div>
            <div className="font-mono text-[15px] font-bold leading-5" style={{ color: TEXT }}>{thousands(LIVE.ev.discharging)}<span className="text-[9px] ml-0.5" style={{ color: DIM }}>kW</span></div>
          </div>
        </div>
      </div>
      <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-1.5">
        <Stat icon={<Zap size={12} />} label="今日充电量" value={`${thousands(LIVE.ev.todayChg, 1)} kWh`} unit="" valueColor={AMBER} />
        <Stat icon={<Zap size={12} />} label="今日放电量" value={`${thousands(LIVE.ev.todayDis, 1)} kWh`} unit="" valueColor={AMBER} />
        <Stat icon={<Zap size={12} />} label="累计充电量" value={`${thousands(LIVE.ev.totalChgWan)} 万kWh`} unit="" />
        <Stat icon={<Zap size={12} />} label="累计放电量" value={`${thousands(LIVE.ev.totalDisWan)} 万kWh`} unit="" />
      </div>
    </div>
  </Panel>
);

/* ---------- 右列 ---------- */

const GridPanel: React.FC = () => (
  <Panel title="电网">
    <div className="grid grid-cols-2 gap-2 px-2 pt-2">
      <BigStat icon={<Factory size={20} />} label="当前上网功率" value={thousands(LIVE.grid.upstream)} unit="kW" />
      <BigStat icon={<Factory size={20} />} label="当前下网功率" value={thousands(LIVE.grid.downstream)} unit="MW" />
    </div>
    <div className="grid grid-cols-2 gap-1.5 px-2 pt-1 pb-2">
      <Stat icon={<Zap size={12} />} label="累计上网电量" value={`${thousands(LIVE.grid.todayUp)} 万kWh`} unit="" />
      <Stat icon={<Zap size={12} />} label="累计下网电量" value={`${thousands(LIVE.grid.todayDown)} 万kWh`} unit="" />
      <Stat icon={<Zap size={12} />} label="今日上网电量" value="7 kWh" unit="" valueColor={GREEN} />
      <Stat icon={<Zap size={12} />} label="今日下网电量" value="8,736 kWh" unit="" valueColor={AMBER} />
    </div>
  </Panel>
);

const axis = { tick: { fontSize: 9.5, fill: DIM }, axisLine: { stroke: LINE_SOFT }, tickLine: false as const };
const tip = {
  contentStyle: { background: 'rgba(8,26,48,0.96)', border: `1px solid ${LINE}`, borderRadius: 4, fontSize: 11, color: TEXT },
  labelStyle: { color: CYAN },
};

const CurvePanel: React.FC = () => (
  <Panel
    title="今日曲线"
    right={
      <select defaultValue="all" className="h-[22px] px-1.5 text-[11px] outline-none" style={{ background: 'rgba(16,52,94,0.9)', color: TEXT, border: `1px solid ${LINE}` }}>
        <option value="all">全部曲线</option>
        <option value="pv">光伏</option>
        <option value="ess">储能</option>
        <option value="grid">电网</option>
        <option value="ev">充电桩</option>
      </select>
    }
    className="flex-1"
  >
    <div className="flex items-center justify-end gap-3 px-2 pt-1 text-[10px]" style={{ color: DIM }}>
      <span className="flex items-center gap-1"><span className="w-3 h-[2px]" style={{ background: CYAN }} />光伏功率</span>
      <span className="flex items-center gap-1"><span className="w-3 h-[2px]" style={{ background: PURPLE }} />储能功率</span>
      <span className="flex items-center gap-1"><span className="w-3 h-[2px]" style={{ background: RED }} />电网功率</span>
      <span className="flex items-center gap-1"><span className="w-3 h-[2px]" style={{ background: AMBER }} />充电桩功率</span>
    </div>
    <div className="flex-1 min-h-0 px-1 pb-1">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={HOURS_24} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="2 4" stroke="rgba(120,170,220,0.14)" vertical={false} />
          <XAxis dataKey="h" {...axis} interval={3} />
          <YAxis {...axis} width={44} domain={[-400, 1800]} ticks={[-400, 0, 400, 800, 1200, 1600]} tickFormatter={(v: number) => thousands(v, 0)} />
          <Tooltip {...tip} formatter={(v: number) => [`${thousands(v, 1)} kW`]} />
          <Line type="monotone" dataKey="pv" stroke={CYAN} strokeWidth={1.6} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="ess" stroke={PURPLE} strokeWidth={1.6} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="grid" stroke={RED} strokeWidth={1.4} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="evChg" stroke={AMBER} strokeWidth={1.4} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  </Panel>
);

/** 今日供能：放电量拆成「自用 / 上网」两条正值柱，叠加消纳率虚线 */
const ESS_DAY = HOURS_24.map((h) => {
  const out = Math.max(0, h.ess);
  return { ...h, toLoad: +(out * 0.78).toFixed(1), toGrid: +(out * 0.22).toFixed(1) };
});

const StoragePanel: React.FC = () => (
  <Panel title="今日供能" className="flex-1">
    <div className="flex items-center justify-end gap-3 px-2 pt-1 text-[10px]" style={{ color: DIM }}>
      <span className="flex items-center gap-1"><span className="w-2 h-2" style={{ background: CYAN }} />上网电量</span>
      <span className="flex items-center gap-1"><span className="w-2 h-2" style={{ background: PURPLE }} />自用电量</span>
      <span className="flex items-center gap-1"><span className="w-3 h-[2px]" style={{ background: AMBER }} />消纳率</span>
    </div>
    <div className="flex-1 min-h-0 px-1 pb-1">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={ESS_DAY} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="essBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5FD8FF" /><stop offset="100%" stopColor="#1B6FB8" />
            </linearGradient>
            <linearGradient id="essBar2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C4A9FF" /><stop offset="100%" stopColor="#6A46C8" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="2 4" stroke="rgba(120,170,220,0.14)" vertical={false} />
          <XAxis dataKey="h" {...axis} interval={3} />
          <YAxis yAxisId="l" {...axis} width={30} domain={[0, 300]} allowDataOverflow />
          <YAxis yAxisId="r" orientation="right" {...axis} width={28} domain={[0, 100]} />
          <Tooltip {...tip} />
          <Bar yAxisId="l" dataKey="toLoad" name="自用电量" stackId="e" fill="url(#essBar2)" maxBarSize={9} isAnimationActive={false} />
          <Bar yAxisId="l" dataKey="toGrid" name="上网电量" stackId="e" fill="url(#essBar)" maxBarSize={9} isAnimationActive={false} />
          <Line yAxisId="r" type="stepAfter" dataKey="soc" name="消纳率" stroke={AMBER} strokeWidth={1.6} dot={false} strokeDasharray="5 3" isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  </Panel>
);

/* ---------- 拓扑 ---------- */

/** 连线：发光曲线 + 箭头 + 带底标签 */
/** 连线：直角折线 + 箭头 + 带框标签（标签压线中断，模拟线上标签） */
const Flow: React.FC<{
  d: string;            // 折线路径
  label: string;
  value: string;
  lx: number; ly: number;  // 标签框左上角
  color?: string;
}> = ({ d, label, value, lx, ly, color = CYAN }) => {
  const w = 104, h = 38;
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeOpacity="0.55" filter="url(#glow)" markerEnd="url(#arrow)" />
      <path d={d} fill="none" stroke={color} strokeWidth="0.9" strokeOpacity="0.95" markerEnd="url(#arrow)" />
      <rect x={lx} y={ly} width={w} height={h} rx={2} fill="rgba(5,20,38,0.94)" stroke={color} strokeOpacity="0.5" />
      <rect x={lx} y={ly} width={2.5} height={h} fill={color} />
      <text x={lx + 10} y={ly + 14} fill={DIM} fontSize={10}>{label}</text>
      <text x={lx + 10} y={ly + 30} fill={color} fontSize={13.5} fontWeight={700}>{value}</text>
    </g>
  );
};

/** 等距玻璃平台 + 悬浮图标 */
const Node: React.FC<{ x: number; y: number; icon: React.ReactNode; label: string; color: string }> = ({ x, y, icon, label, color }) => (
  <g transform={`translate(${x},${y})`}>
    {/* 地面光晕 */}
    <ellipse cx="0" cy="40" rx="54" ry="17" fill={color} opacity="0.12" />
    {/* 平台侧面 */}
    <path d="M-46 40 L0 60 L0 72 L-46 52 Z" fill="rgba(9,36,66,0.92)" stroke={color} strokeOpacity="0.3" strokeWidth="0.8" />
    <path d="M46 40 L0 60 L0 72 L46 52 Z" fill="rgba(7,28,52,0.92)" stroke={color} strokeOpacity="0.22" strokeWidth="0.8" />
    {/* 平台顶面 */}
    <path d="M0 20 L46 40 L0 60 L-46 40 Z" fill="rgba(18,64,110,0.9)" stroke={color} strokeOpacity="0.6" strokeWidth="1" />
    {/* 顶面内圈 */}
    <path d="M0 30 L30 40 L0 50 L-30 40 Z" fill={color} fillOpacity="0.16" stroke={color} strokeOpacity="0.75" strokeWidth="0.9" />
    <path d="M0 30 L30 40 L0 50 L-30 40 Z" fill="none" stroke={color} strokeOpacity="0.35" strokeWidth="3" filter="url(#glow)" />
    {/* 悬浮图标 */}
    <foreignObject x={-19} y={-14} width={38} height={38}>
      <div xmlns="http://www.w3.org/1999/xhtml" style={{ width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', color, filter: `drop-shadow(0 0 8px ${color})` }}>
        {icon}
      </div>
    </foreignObject>
    <text x="0" y="90" fill={TEXT} fontSize="12.5" fontWeight="700" textAnchor="middle">{label}</text>
  </g>
);

/** 节点信息卡：每行左侧圆形图标 */
const InfoCard: React.FC<{ x: number; y: number; w: number; title: string; rows: [string, string][]; color?: string }> = ({ x, y, w, title, rows, color = CYAN }) => {
  const rowH = 26;
  const headH = 26;
  return (
    <g>
      <rect x={x} y={y} width={w} height={headH + rows.length * rowH + 8} rx={3} fill="rgba(8,28,52,0.9)" stroke={color} strokeOpacity="0.28" />
      {/* 标题 */}
      <rect x={x} y={y} width={w} height={headH} rx={3} fill={`${color}1f`} />
      <rect x={x} y={y + headH - 1} width={w} height={1} fill={color} opacity="0.4" />
      <circle cx={x + 14} cy={y + 13} r="4.5" fill="none" stroke={color} strokeWidth="1.2" />
      <circle cx={x + 14} cy={y + 13} r="1.6" fill={color} />
      <text x={x + 26} y={y + 17} fill={color} fontSize={11} fontWeight={700}>{title}</text>
      {rows.map(([k, v], i) => {
        const cy = y + headH + 4 + i * rowH;
        return (
          <g key={k}>
            <circle cx={x + 14} cy={cy + 11} r="7" fill="rgba(65,201,255,0.10)" stroke={LINE_SOFT} />
            <circle cx={x + 14} cy={cy + 11} r="2.2" fill={color} opacity="0.8" />
            <text x={x + 27} y={cy + 15} fill={DIM} fontSize={10}>{k}</text>
            <text x={x + w - 8} y={cy + 15} fill={TEXT} fontSize={10.5} fontWeight={700} textAnchor="end">{v}</text>
          </g>
        );
      })}
    </g>
  );
};

const Topology: React.FC<{ onExit: () => void }> = ({ onExit }) => (
  <div className="relative flex-1 min-h-0 flex flex-col">
    {/* 拓扑头部控件 */}
    <div className="relative z-10 shrink-0 flex items-center justify-between px-3 pt-1">
      <div className="flex items-center gap-2">
        <button className="h-[28px] px-3.5 text-[11.5px]" style={{ background: 'rgba(16,52,94,0.9)', color: DIM, border: `1px solid ${LINE}` }}>全部站点</button>
        <button className="h-[28px] px-3.5 text-[11.5px] font-bold" style={{ background: 'rgba(65,201,255,0.18)', color: CYAN, border: `1px solid ${CYAN}99`, boxShadow: `0 0 10px ${CYAN}33 inset` }}>单个站点</button>
      </div>
      <div className="flex items-center gap-2">
        <button className="h-[28px] px-3 text-[11.5px] flex items-center gap-1" style={{ background: 'rgba(16,52,94,0.9)', color: TEXT, border: `1px solid ${LINE}` }}>
          孚瑞克森 <ChevronDown size={12} />
        </button>
        <button className="h-[28px] px-3 text-[11.5px] flex items-center gap-1" style={{ background: 'rgba(16,52,94,0.9)', color: TEXT, border: `1px solid ${LINE}` }}>
          <Activity size={12} /> 能流图
        </button>
        <button onClick={onExit} className="h-[28px] px-2.5 text-[11.5px] flex items-center gap-1" style={{ color: CYAN, border: `1px solid ${LINE}` }}>
          <ArrowLeft size={12} /> 返回
        </button>
      </div>
    </div>

    <div className="relative flex-1 min-h-0">
      <svg viewBox="0 0 1236 620" className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={CYAN} />
          </marker>
          <radialGradient id="disc">
            <stop offset="0%" stopColor="#1B6BA8" stopOpacity="0.5" />
            <stop offset="62%" stopColor="#0D3D66" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#08203A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="city" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B6F0FF" /><stop offset="55%" stopColor="#3FA9E8" /><stop offset="100%" stopColor="#12508A" />
          </linearGradient>
          <linearGradient id="discEdge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={CYAN} stopOpacity="0.9" />
            <stop offset="50%" stopColor={CYAN} stopOpacity="0.15" />
            <stop offset="100%" stopColor={CYAN} stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* ---------- 中央碟盘 ---------- */}
        <g transform="translate(618,300)">
          <circle r="200" fill="url(#disc)" />
          {/* 外圈分段弧 */}
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle key={a} r="186" fill="none" stroke="url(#discEdge)" strokeWidth="2.5"
              strokeDasharray="84 111" transform={`rotate(${a})`} strokeLinecap="round" />
          ))}
          <circle r="170" fill="none" stroke={CYAN} strokeOpacity="0.3" strokeWidth="1" strokeDasharray="2 7" />
          {/* 刻度环 */}
          {Array.from({ length: 72 }).map((_, i) => {
            const a = (i / 72) * Math.PI * 2;
            const r1 = 160, r2 = i % 6 === 0 ? 172 : 166;
            return <line key={i} x1={Math.cos(a) * r1} y1={Math.sin(a) * r1} x2={Math.cos(a) * r2} y2={Math.sin(a) * r2} stroke={CYAN} strokeOpacity={i % 6 === 0 ? 0.5 : 0.18} strokeWidth="1" />;
          })}
          <circle r="142" fill="none" stroke={CYAN} strokeOpacity="0.22" strokeWidth="1" />
          <circle r="142" fill="rgba(10,44,78,0.45)" />
          <circle r="142" fill="none" stroke={CYAN} strokeOpacity="0.16" strokeWidth="10" filter="url(#glow)" />

          {/* 等距城市 */}
          <g transform="translate(0,26)">
            {/* 底座菱形 */}
            <path d="M0 -30 L74 4 L0 38 L-74 4 Z" fill="rgba(18,66,110,0.85)" stroke={CYAN} strokeOpacity="0.35" />
            <path d="M0 -30 L74 4 L0 38 L-74 4 Z" fill="none" stroke={CYAN} strokeOpacity="0.5" strokeWidth="1" filter="url(#glow)" />
            {/* 楼群 */}
            {([
              [-54, 2, 15, 30], [-34, -12, 17, 56], [-12, -26, 19, 78], [12, -16, 17, 62], [34, -2, 15, 40], [52, 8, 12, 24],
            ] as [number, number, number, number][]).map(([bx, by, bw, bh], i) => (
              <g key={i}>
                <rect x={bx} y={by - bh} width={bw} height={bh} fill="url(#city)" opacity={0.9} />
                <rect x={bx} y={by - bh} width={bw} height={bh} fill="none" stroke="#DFF7FF" strokeOpacity="0.55" strokeWidth="0.7" />
                <path d={`M${bx + bw} ${by - bh} l7 4 v${bh} l-7 -4 Z`} fill="#1B6FA8" opacity="0.75" />
                {Array.from({ length: Math.floor(bh / 11) }).map((_, r) => (
                  <line key={r} x1={bx + 3} y1={by - bh + 7 + r * 11} x2={bx + bw - 3} y2={by - bh + 7 + r * 11} stroke="#062038" strokeWidth="1.2" opacity="0.65" />
                ))}
              </g>
            ))}
            {/* 地面光 */}
            <ellipse cx="0" cy="12" rx="86" ry="26" fill={CYAN} opacity="0.14" filter="url(#glow)" />
          </g>
        </g>

        {/* ---------- 连线（直角折线，端点落在碟盘上） ---------- */}
        {/* 市电 → 核心 */}
        <Flow d="M 246 150 H 470 V 250" label="购电功率" value="1.16 MW" lx={286} ly={131} />
        {/* 光伏 → 核心 */}
        <Flow d="M 1030 140 H 772 V 220" label="发电功率" value="119.83 kW" lx={788} ly={121} />
        {/* 储能 → 核心 */}
        <Flow d="M 200 440 V 400 H 450" label="放电功率" value="9.3 kW" lx={222} ly={390} />
        {/* 核心 → 充电站 */}
        <Flow d="M 540 470 V 520 H 570" label="充电功率" value="96.4 kW" lx={560} ly={452} color={ORANGE} />
        {/* 核心 → 负荷 */}
        <Flow d="M 806 400 H 1030 V 430" label="用电功率" value="1.29 MW" lx={842} ly={381} color={AMBER} />

        {/* ---------- 节点 ---------- */}
        <Node x={200} y={150} icon={<Factory size={26} />} label="市电" color={CYAN} />
        <Node x={1030} y={140} icon={<Sun size={26} />} label="光伏" color={GREEN} />
        <Node x={200} y={470} icon={<BatteryCharging size={26} />} label="储能" color={PURPLE} />
        <Node x={618} y={520} icon={<PlugZap size={26} />} label="充电站" color={ORANGE} />
        <Node x={1030} y={450} icon={<Building2 size={26} />} label="负荷" color={AMBER} />

        {/* ---------- 信息卡 ---------- */}
        <InfoCard x={40} y={240} w={214} title="市电" rows={[['上网电量', '7 kWh'], ['上网收益', '0.21 元'], ['购电电量', '8,736 kWh'], ['购电费用', '4,001 元']]} />
        <InfoCard x={988} y={252} w={214} title="光伏自消纳" color={GREEN} rows={[['电量', '1,623.7 kWh'], ['节费', '588.8 元']]} />
        <InfoCard x={300} y={470} w={214} title="储能" color={PURPLE} rows={[['储充电量', '1,033 kWh'], ['储放电量', '305 kWh'], ['收益', '-274.91 元']]} />
        <InfoCard x={742} y={470} w={214} title="充电站" color={ORANGE} rows={[['日充电量', '0 kWh'], ['日放电量', '0 kWh'], ['日收益', '0 元']]} />
        <InfoCard x={978} y={556} w={214} title="负荷" color={AMBER} rows={[['日用电量', '9,824.7 kWh']]} />
      </svg>
    </div>
  </div>
);
/* ---------- 底部图表 ---------- */

type L1 = 'rev' | 'kwh';
type L2 = 'all' | 'pv' | 'ess' | 'ev';

const BottomCharts: React.FC = () => {
  const [l1, setL1] = useState<L1>('rev');
  const [l2, setL2] = useState<L2>('all');

  const bars: { key: string; name: string; color: string }[] = [];
  if (l2 === 'all' || l2 === 'pv') bars.push({ key: 'pvRev', name: '光伏收益', color: GREEN });
  if (l2 === 'all' || l2 === 'ess') bars.push({ key: 'essRev', name: '储能收益', color: CYAN });
  if (l2 === 'all' || l2 === 'ev') { bars.push({ key: 'evChargeRev', name: '充电收益', color: ORANGE }); bars.push({ key: 'evDisRev', name: '放电收益', color: PURPLE }); }

  const kwhBars: { key: string; name: string; color: string }[] = [];
  if (l2 === 'all' || l2 === 'pv') kwhBars.push({ key: 'pvGen', name: '光伏发电', color: GREEN });
  if (l2 === 'all' || l2 === 'ess') kwhBars.push({ key: 'essDis', name: '储能放电', color: CYAN });
  if (l2 === 'all' || l2 === 'ev') { kwhBars.push({ key: 'evChg', name: '充电站充电', color: ORANGE }); kwhBars.push({ key: 'evDis', name: '充电站放电', color: PURPLE }); }
  const list = l1 === 'rev' ? bars : kwhBars;

  return (
    <Panel
      className="flex-1"
      title={
        <span className="flex items-center gap-3">
          {([['rev', '收益明细'], ['kwh', '电量明细']] as [L1, string][]).map(([k, l], i) => (
            <span key={k} className="flex items-center gap-3">
              {i > 0 && <span className="text-[11px]" style={{ color: LINE }}>|</span>}
              <button
                onClick={() => setL1(k)}
                className="text-[13px] font-bold tracking-wide transition-colors"
                style={{ color: l1 === k ? CYAN : DIM, textShadow: l1 === k ? `0 0 10px ${CYAN}88` : 'none' }}
              >
                {l}
              </button>
            </span>
          ))}
        </span>
      }
      right={
        <select defaultValue="30" className="h-[22px] px-1.5 text-[11px] outline-none" style={{ background: 'rgba(16,52,94,0.9)', color: TEXT, border: `1px solid ${LINE}` }}>
          <option value="30">30天</option>
          <option value="7">7天</option>
          <option value="1">当日</option>
        </select>
      }
    >
      <div className="flex items-center justify-between px-2 pt-1.5">
        <div className="flex items-center gap-1">
          {([['all', '微网'], ['pv', '光伏'], ['ess', '储能'], ['ev', '充电站']] as [L2, string][]).map(([k, l]) => (
            <button
              key={k}
              onClick={() => setL2(k)}
              className="px-2.5 py-[3px] text-[11px]"
              style={l2 === k ? { background: 'rgba(65,201,255,0.16)', color: CYAN, border: `1px solid ${CYAN}88` } : { color: DIM, border: `1px solid ${LINE_SOFT}` }}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-[10px]" style={{ color: DIM }}>
          {list.map((b) => (
            <span key={b.key} className="flex items-center gap-1">
              <span className="w-2.5 h-2.5" style={{ background: b.color, boxShadow: `0 0 6px ${b.color}88` }} />{b.name}
            </span>
          ))}
        </div>
      </div>
      <div className="flex-1 min-h-0 px-1 pb-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={DAYS_30} margin={{ top: 6, right: 6, left: 0, bottom: 0 }} barCategoryGap="26%" barGap={1}>
            <CartesianGrid strokeDasharray="2 4" stroke="rgba(120,170,220,0.14)" vertical={false} />
            <XAxis dataKey="d" {...axis} interval={2} />
            <YAxis {...axis} width={46} tickFormatter={(v: number) => thousands(v, 0)} />
            <Tooltip {...tip} cursor={{ fill: 'rgba(65,201,255,0.06)' }} formatter={(v: number, n: string) => [`${thousands(v)} ${l1 === 'rev' ? '元' : 'kWh'}`, n]} />
            {list.map((b) => (
              <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[2, 2, 0, 0]} maxBarSize={6} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
};

/* ---------- 页面 ---------- */

const MicrogridScreenPage: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onExit(); };
    const fit = () => setScale(Math.min(window.innerWidth / BASE_W, window.innerHeight / BASE_H));
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', fit);
    fit();
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('resize', fit); };
  }, [onExit]);

  return (
    <div className="w-screen h-screen overflow-hidden select-none" style={{ background: BG }}>
      <div
        className="relative flex flex-col"
        style={{
          width: BASE_W, height: BASE_H,
          transform: `scale(${scale})`, transformOrigin: 'top left',
          marginLeft: (window.innerWidth - BASE_W * scale) / 2,
          marginTop: (window.innerHeight - BASE_H * scale) / 2,
          background: `radial-gradient(circle at 50% 34%, #0C2A4C 0%, #07172B 48%, #040C18 100%)`,
        }}
      >
        {/* 网格底纹 */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.16]" style={{ backgroundImage: 'linear-gradient(rgba(65,201,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(65,201,255,0.35) 1px, transparent 1px)', backgroundSize: '64px 64px' }} />

        {/* 顶栏 */}
        <div className="relative h-[58px] shrink-0 flex items-center justify-center">
          <div className="absolute left-4 flex items-center gap-2">
            <span className="text-[13px] font-bold tracking-widest" style={{ color: '#CFE9FF' }}>TinaPower</span>
            <span className="text-[11px]" style={{ color: DIM }}>天合富家</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="w-[90px] h-px" style={{ background: `linear-gradient(90deg, transparent, ${CYAN})` }} />
            <span className="text-[26px] font-black tracking-[0.28em]" style={{ color: '#EAF7FF', textShadow: `0 0 22px ${CYAN}88` }}>智能微网监控</span>
            <span className="w-[90px] h-px" style={{ background: `linear-gradient(90deg, ${CYAN}, transparent)` }} />
          </div>
          <div className="absolute right-4 flex items-center gap-3">
            <span className="text-[11px]" style={{ color: DIM }}>2026-12-08 15:32:18</span>
            <button onClick={onExit} className="h-[26px] px-2 text-[11.5px] flex items-center gap-1" style={{ color: CYAN, border: `1px solid ${LINE}` }}>
              <ArrowLeft size={12} /> 返回
            </button>
          </div>
        </div>

        {/* 主体 */}
        <div className="relative flex-1 min-h-0 grid gap-2.5 px-2.5 pb-2.5" style={{ gridTemplateColumns: '300px minmax(0,1fr) 344px', gridTemplateRows: 'minmax(0,1fr) 268px' }}>
          {/* 左列 */}
          <div className="flex flex-col gap-2.5 min-h-0" style={{ gridColumn: 1, gridRow: '1 / 3' }}>
            <PvPanel />
            <EssPanel />
            <EvPanel />
          </div>

          {/* 中列：顶部控件 + 拓扑 */}
          <div className="relative min-h-0 flex flex-col" style={{ gridColumn: 2, gridRow: 1 }}>
            <Topology onExit={onExit} />
          </div>

          {/* 中列底部图表 */}
          <div className="min-h-0 flex" style={{ gridColumn: 2, gridRow: 2 }}>
            <BottomCharts />
          </div>

          {/* 右列 */}
          <div className="flex flex-col gap-2.5 min-h-0" style={{ gridColumn: 3, gridRow: '1 / 3' }}>
            <GridPanel />
            <CurvePanel />
            <StoragePanel />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MicrogridScreenPage;
