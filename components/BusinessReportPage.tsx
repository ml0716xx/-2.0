/* ==========================================================================
   智能报告 · 经营分析报告
   --------------------------------------------------------------------------
   两个 tab：
     1）月度经营数据 —— 与客户侧 PDF 正文同源（去封面、去目录）
        第一章 月度经营总览：收益构成、四象限指标卡、光伏/储能/充电桩三段图表
        第二章 指标分析：光伏消纳率、度电成本
     2）增值服务 —— 客户额外付费才有的能力，一个模块一段，按「一 / 二 / 三」往下排：
        · 一、AI 智能调度效益分析   AI 策略带来的增益（策略运行报告精简视图）
        · 二、限电止损             已上线的增值特性
        · 三、三相不平衡治理        PRD 3.2 的边界收益（当月释放电量 / 节约电费）
        以后再有增值服务，加「四、」即可，页面骨架不动。
        按客户生命周期分三态：
          · 未开通（售前）  不遮罩，直接铺《天翼 AI 站点策略&收益体检报告》正文，末尾引导开通
          · 正式运行        解锁 + 本月运行成绩 + 无转化入口

   指标纪律：AI 段只使用 AI_GAIN 里那张指标表，集合严格等于策略运行报告已渲染的指标，
   不新增口径、不发明指标。三相不平衡段只输出 PRD 3.2 定的两个字段（释放电量、节约电费），
   外加治理前后阈值与释放裕量作为参照。
   ========================================================================== */

import React, { useState } from 'react';
import {
  Calendar,
  Download,
  Sparkles,
  Battery,
  Sun,
  Zap,
  ArrowRight,
  QrCode,
  PlugZap,
  CheckCircle2,
  TrendingUp,
  Gift,
  Gauge,
  Coins,
} from 'lucide-react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from 'recharts';

import {
  BIZ_META,
  BIZ_REVENUE,
  BIZ_CARDS,
  BIZ_SITE_INFO,
  BIZ_PV_DAILY,
  BIZ_ESS_DAILY,
  BIZ_NOTES,
  BIZ_CONSUMPTION,
  BIZ_UNIT_COST,
  AI_GAIN,
  AI_DAILY,
  fmt,
} from './tianyingReportData';
import TianyingSimReportBody from './TianyingSimReportBody';
import CurtailmentValueAdd from './CurtailmentValueAdd';
import PhaseImbalanceValueAdd from './PhaseImbalanceValueAdd';
import { curtailmentTotalSaved } from './curtailmentData';
import { phaseMonth, phaseReleaseMax, readPhaseConfig, subscribePhaseConfig } from './phaseImbalanceData';

/**
 * 生命周期只有两态：未开通（无权限）/ 正式运行（有权限）。
 * 开通由零碳云管家顾问在后台配权限，系统内既没有自助开通、也没有 30 天试用这一档。
 */
export type Lifecycle = 'presale' | 'formal';

interface BusinessReportPageProps {
  lifecycle: Lifecycle;
  /** 打开《天盈 AI 仿真报告》弹窗 */
  onOpenSimReport: () => void;
  /** 未开通 → 正式运行（扫码由顾问开通） */
  onActivate: () => void;
}

const C = {
  green: 'var(--ds-primary)',
  blue: 'var(--ds-info)',
  purple: 'var(--ds-secondary)',
  amber: 'var(--ds-warning)',
  ink: 'var(--ds-text-primary)',
  slate: 'var(--ds-text-secondary)',
  line: 'var(--ds-bg-subtle)',
};

const TONE_COLOR: Record<string, string> = {
  pv: C.green,
  ess: C.blue,
  grid: C.purple,
  load: C.amber,
};

const tooltipStyle = {
  fontSize: 11,
  borderRadius: 8,
  border: '1px solid var(--ds-bg-subtle)',
  boxShadow: '0 4px 12px rgba(26,42,58,0.08)',
};

/** 图表卡片外壳 */
function ChartCard({
  title,
  unit,
  children,
  note,
  height = 240,
}: {
  title: string;
  unit?: string;
  children: React.ReactNode;
  note?: string;
  height?: number;
}) {
  return (
    <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] p-4">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-ds-body font-bold text-[var(--ds-text-primary)]">{title}</h3>
        {unit && <span className="text-ds-caption text-[var(--ds-text-tertiary)]">单位：{unit}</span>}
      </div>
      <div style={{ height }}>{children}</div>
      {note && (
        <p className="text-ds-caption text-[var(--ds-text-secondary)] leading-relaxed mt-2 pt-2 border-t border-[#F1F4F7]">
          <span className="font-bold text-[var(--ds-text-secondary)]">分析：</span>
          {note}
        </p>
      )}
    </div>
  );
}

/* ==========================================================================
   tab1 · 第一章 月度经营总览
   ========================================================================== */
function MonthlyOverview() {
  return (
    <div className="space-y-4">
      <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] px-5 py-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1 h-3.5 rounded-full bg-[var(--ds-primary)]" />
          <span className="text-ds-body font-bold text-[var(--ds-text-primary)]">站点信息</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {BIZ_SITE_INFO.map(it => (
            <div key={it.label} className="rounded-ds-block bg-[#FBFCFD] border border-[var(--ds-bg-subtle)] px-3 py-2">
              <div className="text-ds-caption text-[var(--ds-text-tertiary)]">{it.label}</div>
              <div className="text-ds-body font-bold text-[var(--ds-text-primary)] mt-0.5">{it.value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] p-4">
          <h3 className="text-ds-body font-bold text-[var(--ds-text-primary)] mb-1">收益构成</h3>
          <div className="relative" style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={BIZ_REVENUE.items.filter(i => i.valueWan > 0)}
                  dataKey="valueWan"
                  nameKey="label"
                  innerRadius={54}
                  outerRadius={80}
                  paddingAngle={2}
                  stroke="none"
                >
                  {BIZ_REVENUE.items
                    .filter(i => i.valueWan > 0)
                    .map(i => (
                      <Cell key={i.key} fill={i.color} />
                    ))}
                </Pie>
                <Tooltip
                  formatter={(v: any, n: any) => [`${fmt(Number(v), 2)} 万元`, n]}
                  contentStyle={tooltipStyle}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="text-ds-caption text-[var(--ds-text-tertiary)]">月总收益</div>
              <div className="text-xl font-black font-mono text-[var(--ds-text-primary)]">
                {fmt(BIZ_REVENUE.totalWan, 2)}
              </div>
              <div className="text-ds-caption text-[var(--ds-text-tertiary)]">万元</div>
            </div>
          </div>
          <div className="space-y-1.5 mt-2">
            {BIZ_REVENUE.items.map(it => (
              <div key={it.key} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-ds-secondary text-[var(--ds-text-secondary)]">
                  <span className="w-2.5 h-2.5 rounded-ds-tag" style={{ background: it.color }} />
                  {it.label}
                </span>
                <span className="text-ds-secondary font-mono font-bold text-[var(--ds-text-primary)]">
                  {fmt(it.valueWan, 2)}
                  <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)] ml-0.5">万元</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-3 gap-3">
          {BIZ_CARDS.map(c => (
            <div
              key={c.label}
              className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-ds-secondary text-[var(--ds-text-tertiary)]">{c.label}</span>
                <span
                  className="w-6 h-6 rounded-ds-block flex items-center justify-center"
                  style={{ background: `${TONE_COLOR[c.tone]}14` }}
                >
                  {c.tone === 'ess' ? (
                    <Battery size={13} style={{ color: TONE_COLOR[c.tone] }} />
                  ) : c.tone === 'pv' ? (
                    <Sun size={13} style={{ color: TONE_COLOR[c.tone] }} />
                  ) : (
                    <Zap size={13} style={{ color: TONE_COLOR[c.tone] }} />
                  )}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-ds-display font-black font-mono text-[var(--ds-text-primary)] leading-none">
                  {c.value}
                </span>
                <span className="text-ds-caption text-[var(--ds-text-tertiary)]">{c.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ChartCard title="1.1 光伏发电量 & 收益" unit="kWh / 元" note={BIZ_NOTES.pv} height={250}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={BIZ_PV_DAILY} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFF2F5" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={{ stroke: 'var(--ds-bg-subtle)' }} tickLine={false} interval={1} />
            <YAxis yAxisId="l" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar yAxisId="l" dataKey="kwh" name="日发电量" fill="#BFE3D6" radius={[3, 3, 0, 0]} />
            <Line yAxisId="r" type="monotone" dataKey="revenue" name="日收益" stroke={C.green} strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="1.2 储能充放电量 & 收益" unit="kWh / 元" note={BIZ_NOTES.ess} height={250}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={BIZ_ESS_DAILY} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFF2F5" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={{ stroke: 'var(--ds-bg-subtle)' }} tickLine={false} interval={1} />
            <YAxis yAxisId="l" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar yAxisId="l" dataKey="charge" name="充电量" fill="#C7D9F8" radius={[3, 3, 0, 0]} />
            <Bar yAxisId="l" dataKey="discharge" name="放电量" fill={C.blue} radius={[3, 3, 0, 0]} />
            <Line yAxisId="r" type="monotone" dataKey="revenue" name="储能收益" stroke={C.purple} strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="1.3 充电桩充电量 & 收益" unit="kWh / 元" note={BIZ_NOTES.ev} height={200}>
        <div className="h-full flex flex-col items-center justify-center gap-2">
          <div className="w-11 h-11 rounded-ds-card bg-[var(--ds-bg-subtle)] flex items-center justify-center">
            <PlugZap size={20} className="text-[#B6C1CC]" />
          </div>
          <div className="text-ds-secondary font-bold text-[var(--ds-text-tertiary)]">站点未配置充电桩</div>
          <div className="text-ds-caption text-[var(--ds-text-tertiary)]">
            本月充电量 0 kWh、充电收益 0 元，该模块按模板保留
          </div>
        </div>
      </ChartCard>
    </div>
  );
}

/* ==========================================================================
   tab1 · 第二章 指标分析
   ========================================================================== */
function IndicatorAnalysis() {
  return (
    <div className="space-y-4">
      <ChartCard title="2.1 光伏消纳率" unit="kWh / %" note={BIZ_NOTES.consumption} height={260}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={BIZ_CONSUMPTION.daily} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFF2F5" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={{ stroke: 'var(--ds-bg-subtle)' }} tickLine={false} interval={1} />
            <YAxis yAxisId="l" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="r" orientation="right" domain={[90, 100]} tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar yAxisId="l" dataKey="gen" name="发电量" fill="#BFE3D6" radius={[3, 3, 0, 0]} />
            <Bar yAxisId="l" dataKey="selfUse" name="自发自用电量" fill={C.green} radius={[3, 3, 0, 0]} />
            <Line yAxisId="r" type="monotone" dataKey="rate" name="消纳率" stroke={C.amber} strokeWidth={2} dot={false} />
            <ReferenceLine yAxisId="r" y={BIZ_CONSUMPTION.rate} stroke={C.amber} strokeDasharray="4 3" strokeOpacity={0.5} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="2.2 度电成本" unit="kWh / 元" note={BIZ_NOTES.unitCost} height={260}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={BIZ_UNIT_COST.daily} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFF2F5" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={{ stroke: 'var(--ds-bg-subtle)' }} tickLine={false} interval={1} />
            <YAxis yAxisId="l" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
            <YAxis yAxisId="r" domain={[0.5, 0.85]} tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar yAxisId="l" dataKey="load" name="负载总用电" fill="#C7D9F8" radius={[3, 3, 0, 0]} />
            <Bar yAxisId="l" dataKey="grid" name="电网用电" fill="#DDD6FE" radius={[3, 3, 0, 0]} />
            <Line yAxisId="r" type="monotone" dataKey="rawCost" name="原始度电成本" stroke={C.amber} strokeWidth={2} dot={false} />
            <Line yAxisId="r" type="monotone" dataKey="optimizedCost" name="节约后度电成本" stroke={C.green} strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          { label: '本月总用电量', value: `${BIZ_UNIT_COST.totalUseWanKwh}`, unit: '万kWh', tone: 'text-[var(--ds-text-primary)]' },
          { label: '原始度电成本', value: fmt(BIZ_UNIT_COST.rawCost, 2), unit: '元/kWh', tone: 'text-[var(--ds-warning-text)]' },
          { label: '光储系统后度电成本', value: fmt(BIZ_UNIT_COST.optimizedCost, 2), unit: '元/kWh', tone: 'text-[var(--ds-primary-text)]' },
          { label: '当月节约', value: fmt(BIZ_UNIT_COST.savedWan, 2), unit: '万元', tone: 'text-[#E5484D]' },
        ].map(it => (
          <div key={it.label} className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] px-4 py-3">
            <div className="text-ds-caption text-[var(--ds-text-tertiary)]">{it.label}</div>
            <div className={`text-lg font-black font-mono mt-1 ${it.tone}`}>
              {it.value}
              <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)] ml-1">{it.unit}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==========================================================================
   tab2 · AI 策略数据（策略运行报告的精简视图）
   ========================================================================== */

/** 未开通：收益测算钩子（售前营销主视觉） */
function AiHeroPresale({
  onActivate,
  onOpenSimReport,
}: {
  onActivate: () => void;
  onOpenSimReport: () => void;
}) {
  const g = AI_GAIN;
  return (
    <div className="relative overflow-hidden rounded-ds-card bg-gradient-to-br from-[#1A2A3A] via-[#1E3A46] to-[#17705A] text-white px-6 py-5">
      <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-[#7BE0C0]/10 blur-2xl" />
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-ds-caption text-[#9DECD3] font-bold">
            <Sparkles size={13} />
            天盈 AI · 本站收益测算
          </div>
          <div className="mt-2 text-ds-h2 font-bold leading-snug">
            按本站点历史运行数据回算，AI 智能调度每月可多创收
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5 flex-wrap">
            <span className="text-ds-display font-black font-mono leading-none tracking-tight">
              ¥{fmt(g.aiBoost, 0)}
            </span>
            <span className="px-2 py-0.5 rounded-ds-control bg-[#7BE0C0]/20 text-[#9DECD3] text-ds-secondary font-bold font-mono">
              提升 {fmt(g.aiBoostPct, 1)}%
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-ds-caption text-white/75">
            <span>
              综合度电成本 <span className="font-bold text-white">¥{fmt(g.unitCost, 3)}</span>
              <span className="text-[#9DECD3] ml-1">
                降低 <span className="font-bold">¥{fmt(g.unitCostDelta, 3)}</span>
              </span>
            </span>
            <span>
              光伏消纳率 <span className="font-bold text-white">{fmt(g.pv.consumptionRate, 1)}%</span>
              <span className="text-[#9DECD3] ml-1">
                提升 <span className="font-bold">{fmt(g.pv.consumptionDelta, 1)} pct</span>
              </span>
            </span>
          </div>
        </div>

        <div className="shrink-0 w-full lg:w-[248px] rounded-ds-card bg-white/8 border border-white/15 p-4">
          <div className="flex items-center gap-1.5 text-ds-caption text-[#9DECD3] font-bold">
            <Gift size={12} />
            开通即得
          </div>
          <ul className="mt-2.5 space-y-1.5 text-ds-caption text-white/85">
            {[
              'AI 智能调度全量能力',
              '11 项增益指标完整解锁',
              '策略运行报告全量视图',
              '专属顾问 1v1 收益解读',
            ].map(t => (
              <li key={t} className="flex items-center gap-1.5">
                <CheckCircle2 size={12} className="text-[#7BE0C0] shrink-0" />
                {t}
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onActivate}
            className="mt-3.5 w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-ds-block text-ds-secondary font-bold bg-[var(--ds-primary)] hover:bg-[var(--ds-primary-text)] transition-colors"
          >
            <QrCode size={14} />
            扫码免费开通
          </button>
          <button
            type="button"
            onClick={onOpenSimReport}
            className="mt-2 w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-ds-block text-ds-caption font-bold text-white/80 border border-white/20 hover:bg-white/10 transition-colors"
          >
            查看体检报告
            <ArrowRight size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** 核心三项指标卡（策略运行报告 LEVEL 1 精简） */
function AiCoreCards() {
  const g = AI_GAIN;
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-ds-caption text-[var(--ds-text-tertiary)]">全月综合运行总收益</span>
          <span className="w-6 h-6 rounded-ds-block bg-[#E8F7F1] flex items-center justify-center">
            <Coins size={13} className="text-[var(--ds-primary-text)]" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1">
          <span className="text-ds-display font-black font-mono text-[var(--ds-text-primary)] leading-none">
            {(g.totalRevenue / 10000).toFixed(2)}
          </span>
          <span className="text-ds-caption text-[var(--ds-text-tertiary)]">万元</span>
        </div>
        <div className="text-ds-caption text-[var(--ds-text-tertiary)] mt-1.5">
          光伏 {(g.pv.revenue / 10000).toFixed(2)} 万 + 储能 {(g.ess.revenue / 10000).toFixed(2)} 万
        </div>
      </div>

      <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-ds-caption text-[var(--ds-text-tertiary)]">AI 提升收益</span>
          <span className="w-6 h-6 rounded-ds-block bg-[#FDECEC] flex items-center justify-center">
            <TrendingUp size={13} className="text-[#E5484D]" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-ds-display font-black font-mono text-[#E5484D] leading-none">
            ¥{fmt(g.aiBoost, 0)}
          </span>
          <span className="text-ds-caption font-bold text-[var(--ds-primary-text)] bg-[#E6F4F0] px-1.5 py-0.5 rounded-ds-tag font-mono">
            +{fmt(g.aiBoostPct, 1)}%
          </span>
        </div>
      </div>

      <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] p-4">
        <div className="flex items-center justify-between">
          <span className="text-ds-caption text-[var(--ds-text-tertiary)]">综合度电成本</span>
          <span className="w-6 h-6 rounded-ds-block bg-[#F1FBF7] flex items-center justify-center">
            <Gauge size={13} className="text-[var(--ds-primary-text)]" />
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-ds-display font-black font-mono text-[var(--ds-text-primary)] leading-none">
            ¥{fmt(g.unitCost, 3)}
          </span>
          <span className="text-ds-caption font-bold text-[var(--ds-primary-text)] bg-[#E6F4F0] px-1.5 py-0.5 rounded-ds-tag font-mono">
            -¥{fmt(g.unitCostDelta, 3)}
          </span>
        </div>
        <div className="text-ds-caption text-[var(--ds-text-tertiary)] mt-1.5">
          基准 ¥{fmt(g.unitCostBase, 3)} /kWh，降幅 {fmt(g.unitCostPct, 1)}%
        </div>
      </div>
    </div>
  );
}

/**
 * 光伏 / 储能 双翼精简（各取 3 项最有说服力的指标）
 * 指标纪律：此处每一项都必须是「策略运行报告」正文已渲染的指标，不新增口径、不发明指标。
 * 「限电止损」不在此列 —— 它已由下方「二、限电止损（增值特性）」整段承载，
 * 这里换成同样属于策略运行报告的光伏上网电量（1.3），避免同一指标两处出现。
 */
function AiWings() {
  const g = AI_GAIN;

  const pvItems = [
    { label: '光伏消纳率', value: `${fmt(g.pv.consumptionRate, 1)}%`, delta: `+${fmt(g.pv.consumptionDelta, 1)} pct`, base: `基准 ${fmt(g.pv.consumptionBase, 1)}%` },
    { label: '光伏入储电量', value: `${g.pv.toStorage}`, unit: '万kWh', delta: `+${fmt(g.pv.toStorageDelta, 1)}%`, base: `基准 ${g.pv.toStorageBase}万kWh` },
    { label: '光伏上网电量', value: `${g.pv.gridExport}`, unit: '万kWh', delta: `${fmt(g.pv.gridExportDelta, 1)}%`, base: `基准 ${g.pv.gridExportBase}万kWh` },
  ];
  const essItems = [
    { label: '储能综合利用率', value: `${fmt(g.ess.utilRate, 1)}%`, delta: `+${fmt(g.ess.utilDelta, 1)}%`, base: `基准 ${fmt(g.ess.utilBase, 1)}%` },
    { label: '储能充电成本', value: `¥${fmt(g.ess.chargeCost, 3)}`, delta: `${fmt(g.ess.chargeCostDelta, 1)}%`, base: `基准 ¥${fmt(g.ess.chargeCostBase, 3)}/kWh` },
    { label: '储能放电价格', value: `¥${fmt(g.ess.dischargePrice, 3)}`, delta: `+${fmt(g.ess.dischargePriceDelta, 1)}%`, base: `基准 ¥${fmt(g.ess.dischargePriceBase, 3)}/kWh` },
  ];

  const Wing = ({
    tone,
    icon,
    title,
    revenue,
    share,
    narrative,
    items,
  }: {
    tone: string;
    icon: React.ReactNode;
    title: string;
    revenue: number;
    share: number;
    narrative: string;
    items: { label: string; value: string; unit?: string; delta: string; base: string }[];
  }) => (
    <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] p-4">
      <div className="flex items-start justify-between pb-3 border-b border-[var(--ds-bg-subtle)]">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-5 rounded-full" style={{ background: tone }} />
          <span className="text-ds-body font-bold text-[var(--ds-text-primary)] flex items-center gap-1.5">
            {icon}
            {title}
          </span>
          <span
            className="px-2 py-0.5 rounded-full text-ds-caption font-bold"
            style={{ background: `${tone}14`, color: tone }}
          >
            占比 {fmt(share, 1)}%
          </span>
        </div>
        <div className="text-right">
          <div className="text-ds-caption text-[var(--ds-text-tertiary)]">当月收益</div>
          <div className="text-ds-h2 font-black font-mono" style={{ color: tone }}>
            {(revenue / 10000).toFixed(2)}
            <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)] ml-0.5">万元</span>
          </div>
        </div>
      </div>

      <p className="text-ds-caption text-[var(--ds-text-secondary)] leading-relaxed mt-3">{narrative}</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3">
        {items.map(it => (
          <div key={it.label} className="rounded-ds-block bg-[#FBFCFD] border border-[var(--ds-bg-subtle)] px-3 py-2.5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-ds-caption font-bold text-[var(--ds-text-secondary)] truncate">{it.label}</span>
              <span
                className="shrink-0 text-ds-caption font-bold font-mono px-1.5 py-0.5 rounded-ds-tag"
                style={{ background: `${tone}14`, color: tone }}
              >
                {it.delta}
              </span>
            </div>
            <div className="mt-1.5 text-ds-h2 font-black font-mono text-[var(--ds-text-primary)]">
              {it.value}
              {it.unit && <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)] ml-0.5">{it.unit}</span>}
            </div>
            <div className="text-ds-caption text-[var(--ds-text-tertiary)] mt-0.5">{it.base}</div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
      <Wing
        tone={C.amber}
        icon={<Sun size={14} className="text-[var(--ds-warning-text)]" />}
        title="光伏收益"
        revenue={g.pv.revenue}
        share={g.pv.sharePct}
        narrative={`AI 把光伏电量更多留在站内：消纳率 ${fmt(g.pv.consumptionRate, 1)}%，比基准高 ${fmt(g.pv.consumptionDelta, 1)} 个百分点；入储电量 ${g.pv.toStorage} 万kWh，较基准增长 ${fmt(g.pv.toStorageDelta, 1)}%。`}
        items={pvItems}
      />
      <Wing
        tone={C.blue}
        icon={<Zap size={14} className="text-[var(--ds-info-text)]" />}
        title="储能收益"
        revenue={g.ess.revenue}
        share={g.ess.sharePct}
        narrative={`AI 把充放电挪到该去的时段：充电成本降到 ¥${fmt(g.ess.chargeCost, 3)}/kWh，放电价格提到 ¥${fmt(g.ess.dischargePrice, 3)}/kWh，充放价差从 ¥${fmt(g.ess.spreadBase, 3)} 扩到 ¥${fmt(g.ess.spread, 3)}。`}
        items={essItems}
      />
    </div>
  );
}

/** 日收益对比曲线（策略运行报告「本月运行策略收益统计」精简） */
function AiDailyChart() {
  return (
    <ChartCard
      title="全月日收益对比"
      unit="元 / 日"
      height={250}
      note={`绿色为 AI 在基准策略之上多创造的收益，全月合计 ¥${fmt(AI_GAIN.aiBoost, 0)}；灰色为基准策略收益。当月 ${AI_GAIN.days} 天中 AI 运行 ${AI_GAIN.aiDays} 天。`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={AI_DAILY} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFF2F5" />
          <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={{ stroke: 'var(--ds-bg-subtle)' }} tickLine={false} interval={1} />
          <YAxis tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="base" name="基础策略收益" stackId="rev" fill="var(--ds-border-default)" radius={[0, 0, 0, 0]} />
          <Bar dataKey="boost" name="AI 提升收益" stackId="rev" fill={C.green} radius={[3, 3, 0, 0]} />
          <Line type="monotone" dataKey="total" name="当日总收益" stroke="var(--ds-text-primary)" strokeWidth={1.5} dot={false} strokeDasharray="4 3" />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/* ==========================================================================
   增值服务 · 章节装配
   --------------------------------------------------------------------------
   章节顺序写死，哪几章出现由权限决定，章节编号按实际出现的顺序现算
   —— 写死「一 / 二 / 三」的话，砍掉中间任一章号就断了。
   AI 测算与 AI 正式运行是两个独立权限位，但展示上不并列：
   有运行数据只出运行章，没有才出测算章。
   ========================================================================== */

export type VaChapterKey = 'ai_sim' | 'ai_run' | 'curtailment' | 'phase';

/** 章节顺序唯一来源；权限只决定取舍，不改变顺序 */
const VA_ORDER: VaChapterKey[] = ['ai_sim', 'ai_run', 'curtailment', 'phase'];

/**
 * 演示用权限位：?vaperm=ai_run,phase 直接指定给哪几章。
 * 不传时按两态给默认组合（真实环境由后台按站点配权限位）。
 */
export function readVaPermissions(lifecycle: Lifecycle): VaChapterKey[] {
  const raw = new URLSearchParams(window.location.search).get('vaperm');
  /* ?vaperm= 留空即四章全无权限，用来看空态 */
  let picked = raw !== null
    ? (raw.split(',').map(x => x.trim()).filter(x => VA_ORDER.includes(x as VaChapterKey)) as VaChapterKey[])
    : lifecycle === 'presale'
      ? (['ai_sim', 'phase'] as VaChapterKey[])
      : (['ai_run', 'curtailment', 'phase'] as VaChapterKey[]);

  /* 两章权限都给时按数据可得性取其一：formal 有运行数据出运行章，否则出测算章 */
  if (picked.includes('ai_sim') && picked.includes('ai_run')) {
    picked = picked.filter(k => k !== (lifecycle === 'formal' ? 'ai_sim' : 'ai_run'));
  }
  return VA_ORDER.filter(k => picked.includes(k));
}

/** 页签合计：只累加当前展示的章节，无权限的章不进合计 */
export function vaTotalOf(perms: VaChapterKey[], phaseSaving: number): number {
  return (
    (perms.includes('ai_run') || perms.includes('ai_sim') ? AI_GAIN.aiBoost : 0) +
    (perms.includes('curtailment') ? curtailmentTotalSaved : 0) +
    (perms.includes('phase') ? phaseSaving : 0)
  );
}

/** 章节外壳：编号由调用方按展示顺序给，不写死在标题里 */
function VaChapterHead({
  no,
  title,
  hint,
  tone,
}: {
  no: number;
  title: string;
  hint: string;
  tone: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-1 h-3.5 rounded-full" style={{ background: tone }} />
      <span className="text-ds-body font-bold text-[var(--ds-text-primary)]">
        {no}、{title}
      </span>
      {hint && <span className="text-ds-caption text-[var(--ds-text-tertiary)]">{hint}</span>}
    </div>
  );
}

/** tab2 主体：章节按权限拼装，编号按实际顺序现算 */
function ValueAddTab({ lifecycle, onActivate, onOpenSimReport }: BusinessReportPageProps) {
  const perms = readVaPermissions(lifecycle);

  /* 未开通时顶部先给收益测算钩子，它不算章节，只是这一页的主视觉 */
  const showPresaleHero = perms.includes('ai_sim');

  const defs: Record<VaChapterKey, { title: string; hint: string; tone: string; body: React.ReactNode }> = {
    ai_sim: {
      title: 'AI 测算结果',
      hint: '',
      tone: 'var(--ds-primary)',
      /* 不传 onOpenSimReport：顶部主视觉已有「查看体检报告」，
         底部引导条再挂一个就成了同一页两个入口 */
      body: <TianyingSimReportBody showActivateHint onActivate={onActivate} />,
    },
    ai_run: {
      title: 'AI 正式运行的分析报告',
      hint: '策略运行报告 · 精简视图',
      tone: 'var(--ds-primary)',
      body: (
        <>
          <AiCoreCards />
          <AiWings />
          <AiDailyChart />
        </>
      ),
    },
    curtailment: {
      title: '限电止损',
      hint: '增值特性',
      tone: 'var(--ds-warning-text)',
      /* 与「策略运行报告 · 增值特性」同一个组件，展示效果完全一致 */
      body: <CurtailmentValueAdd />,
    },
    phase: {
      title: '三相不平衡治理',
      hint: '增值服务 · 防逆流边界收益',
      tone: 'var(--ds-chart-5)',
      body: <PhaseImbalanceValueAdd />,
    },
  };

  /* 一章都没有：页签还在，正文给空态，不显示空占位标题 */
  if (perms.length === 0) {
    return (
      <div className="rounded-ds-card border border-[var(--ds-bg-subtle)] bg-ds-surface px-5 py-12 flex flex-col items-center gap-2">
        <div className="text-ds-body font-bold text-[var(--ds-text-tertiary)]">增值服务未开通</div>
        <div className="text-ds-caption text-[var(--ds-text-tertiary)] text-center leading-relaxed max-w-[420px]">
          开通后可在此查看 AI 调度增益、限电止损与三项不平衡治理的收益。
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showPresaleHero && <AiHeroPresale onActivate={onActivate} onOpenSimReport={onOpenSimReport} />}

      {perms.map((key, i) => {
        const d = defs[key];
        return (
          <div key={key} className="space-y-4">
            <div className={i === 0 && showPresaleHero ? '' : 'pt-2'}>
              <VaChapterHead no={i + 1} title={d.title} hint={d.hint} tone={d.tone} />
            </div>
            {d.body}
          </div>
        );
      })}
    </div>
  );
}

/* ==========================================================================
   主页面
   ========================================================================== */
export default function BusinessReportPage({
  lifecycle,
  onOpenSimReport,
  onActivate,
}: BusinessReportPageProps) {
  const [tab, setTab] = useState<'biz' | 'valueAdd'>('biz');
  const [period, setPeriod] = useState('2026-09');

  /* 三相不平衡的开关或治理前阈值改了，页签上的合计要跟着变 */
  const [phaseCfg, setPhaseCfg] = useState(readPhaseConfig);
  React.useEffect(() => subscribePhaseConfig(() => setPhaseCfg(readPhaseConfig())), []);

  /* 三相不平衡这块只要开关打开就计入——未开通时它也是可测算的 */
  const phaseSaving = phaseCfg.on ? phaseMonth(phaseReleaseMax(phaseCfg)).totalSaving : 0;

  /* 页签合计按权限算：只累加当前展示的章节，无权限的章不进合计 */
  const vaPerms = readVaPermissions(lifecycle);
  const vaTotal = vaTotalOf(vaPerms, phaseSaving);
  /* 只给测算权限时用「测算」徽标，避免把回算值当成实收 */
  const vaIsEstimate = vaPerms.includes('ai_sim') && !vaPerms.includes('ai_run');

  const TABS: { key: 'biz' | 'valueAdd'; label: string }[] = [
    { key: 'biz', label: '月度经营数据' },
    { key: 'valueAdd', label: '增值服务' },
  ];

  return (
    <div className="p-4 sm:p-6 h-full overflow-y-auto bg-[var(--ds-bg-subtle)] space-y-4">
      {/* 页头 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-ds-surface px-6 py-4 rounded-ds-card shadow-[0_2px_8px_rgba(26,42,58,0.06)] border border-[var(--ds-bg-subtle)] gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-xl font-bold text-[var(--ds-text-primary)] tracking-tight">经营分析报告</h1>

          <div className="flex items-center gap-2 border border-[var(--ds-bg-subtle)] bg-ds-surface rounded-ds-control px-3 py-1.5">
            <Calendar className="w-4 h-4 text-[var(--ds-text-secondary)]" />
            <input
              type="month"
              value={period}
              onChange={e => setPeriod(e.target.value)}
              className="bg-transparent text-sm font-medium outline-none text-[var(--ds-text-primary)] w-28 cursor-pointer"
            />
          </div>

          <span className="text-ds-secondary text-[var(--ds-text-secondary)]">
            {BIZ_META.entity} · {BIZ_META.siteLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* 页头不再放开通按钮：正文末尾的引导条已有「扫码免费开通」，两处重复 */}
          <button
            type="button"
            className="flex items-center gap-1.5 px-4 py-1.5 text-sm font-bold rounded-ds-control border border-[var(--ds-bg-subtle)] text-[var(--ds-text-primary)] hover:bg-[#F7F9FB] transition-colors"
          >
            <Download className="w-4 h-4" />
            导出报告
          </button>
        </div>
      </div>

      {/* tab 栏 */}
      <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-[0_2px_8px_rgba(26,42,58,0.04)]">
        <div className="flex items-center gap-8 px-6 pt-3 border-b border-[var(--ds-bg-subtle)]">
          {TABS.map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`pb-2.5 text-sm font-medium transition-colors relative flex items-center gap-1.5 ${
                tab === t.key
                  ? 'text-[var(--ds-text-primary)] font-bold after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[var(--ds-primary)]'
                  : 'text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]'
              }`}
            >
              {t.label}
              {t.key === 'valueAdd' &&
                (vaPerms.length === 0 ? null : vaIsEstimate ? (
                  /* 只给测算权限：报的是回算值，徽标必须带「测算」，不能与实收混用 */
                  <span
                    title="测算多创收 + 三相不平衡治理收益"
                    className="px-2 py-0.5 rounded-full bg-[var(--ds-bg-subtle)] text-[var(--ds-text-secondary)] text-ds-caption font-bold font-mono border border-[#E3E8EE]"
                  >
                    测算 +¥{Math.round(vaTotal).toLocaleString()}
                  </span>
                ) : (
                  <>
                    <span className="px-1.5 py-0.5 rounded-ds-tag bg-[#E8F7F1] text-[var(--ds-primary-text)] text-ds-caption font-bold">
                      {vaPerms.length} 项
                    </span>
                    {/* 合计只加当前展示的章：AI 提升收益 + 限电止损减亏 + 边界收益 */}
                    <span className="px-2 py-0.5 rounded-full bg-[#E8F7F1] text-[var(--ds-primary-text)] text-ds-caption font-bold font-mono border border-[var(--ds-primary-border)]">
                      合计 +¥{Math.round(vaTotal).toLocaleString()}
                    </span>
                  </>
                ))}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'biz' ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="w-1 h-3.5 rounded-full bg-[var(--ds-primary)]" />
                <span className="text-ds-body font-bold text-[var(--ds-text-primary)]">一、月度经营总览</span>
              </div>
              <MonthlyOverview />

              <div className="flex items-center gap-2 pt-2">
                <span className="w-1 h-3.5 rounded-full bg-[var(--ds-info)]" />
                <span className="text-ds-body font-bold text-[var(--ds-text-primary)]">二、指标分析</span>
              </div>
              <IndicatorAnalysis />
            </div>
          ) : (
            <ValueAddTab
              lifecycle={lifecycle}
              onOpenSimReport={onOpenSimReport}
              onActivate={onActivate}
            />
          )}
        </div>
      </div>
    </div>
  );
}
