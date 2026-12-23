/* ==========================================================================
   《天盈 AI 站点策略&收益体检报告》· 正文（可复用）
   --------------------------------------------------------------------------
   按体检报告的读法组织：
     1 典型日：天盈 AI 发现了什么？ —— 先看一天，看得懂再往下翻
     2 这个月能多赚多少 —— 钱是诊断出来的结果，不放在开场
     3 九项指标逐条对一遍 —— 明细账，支撑上面两段的数字

   刻意不写总结句、不写判读、不附口径说明、不留状态点 —— 这几块都删过，留白比补话更清楚。

   三处共用同一份正文，避免同一份内容写三遍：
     · 售前《天盈 AI 站点策略&收益体检报告》弹窗（TianyingSimReportModal）
     · 策略运行报告 · 未开通状态（报告主体替换为本正文）
     · 经营分析报告 · AI 策略数据 tab · 未开通状态（正文铺开展示）

   数字全部取自 tianyingReportData.ts，组件不写死任何数值。
   ========================================================================== */

import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  QrCode,
  Rocket,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  LabelList,
} from 'recharts';
import {
  TY_META,
  TY_SIM_KPI,
  TY_SIM_DELTA,
  TY_SIM_ROWS,
  TY_SIM_WHY,
  TY_CASE_DAYS,
  TY_CASE_CURVES,
  TY_CURVE_TEXT,
  TY_PRICE,
  type CaseDayPoint,
  fmt,
  fmtSigned,
} from './tianyingReportData';

const C = {
  green: 'var(--ds-primary)',
  blue: 'var(--ds-info)',
  amber: 'var(--ds-warning)',
};

/** 电价档位：中文名 + 色带配色（key 与 TY_PRICE.tou 对应） */
const TIER_META: Record<string, { label: string; color: string }> = {
  peak: { label: '峰', color: '#F87171' },
  flat: { label: '平', color: '#60A5FA' },
  valley: { label: '谷', color: '#34D399' },
};

/** 逐项对照表的分组顺序（电量在前、收益在后，组名格纵向合并） */
const SIM_GROUPS = ['电量类', '收益类'] as const;

/**
 * 典型日逐 15min 充放电曲线。
 * 展示口径与 ml0716xx/--1「运营数据 · 典型日分析」一致：
 * 双 Y 轴（储能功率 / SOC）+ 实际与仿真各两条线 + 图下 24h 电价档位色带。
 * 关键收益增量直接挂在图表头右侧 —— 看曲线时不必再往下滑找数字。
 */
function CaseDayCurveChart({
  points,
  metrics,
}: {
  points: CaseDayPoint[];
  /** 图表头右侧关键指标：标签 + 仿真相对实际的差值 */
  metrics: { label: string; diff: number }[];
}) {
  const T = TY_CURVE_TEXT;
  const pw = (v: number) => (v === 0 ? '0.0' : (v > 0 ? '+' : '') + v.toFixed(1));
  const pwTag = (v: number) => (v > 0 ? T.pwState.charge : v < 0 ? T.pwState.discharge : T.pwState.idle);

  /** 分时电价：按档位取价，作为面积图垫在功率曲线下面 */
  const TOU_PRICE: Record<string, number> = Object.fromEntries(
    TY_PRICE.tou.map(t => [t.key, t.price]),
  );
  const SALE_PRICE = TY_PRICE.salePrice;
  const PRICE_MAX = Math.max(...Object.values(TOU_PRICE));
  const PRICE_TOP = PRICE_MAX * 1.12;

  /**
   * 电价两条面积：
   *   buy  下网购电价格 —— 随峰/平/谷阶梯走，体现「什么时候买电贵」
   *   sell 上网电价     —— 一条水平线，余电卖出去就值这个价
   * 两者之间的高度差就是储能的价差空间，曲线与面积对齐即可看出电量搬去了哪。
   */
  const chartData = points.map(p => ({
    ...p,
    buy: TOU_PRICE[p.tier] ?? TOU_PRICE.flat,
    sell: SALE_PRICE,
  }));

  /** 底部读数：由曲线积分回算，与日粒度表格同口径 */
  const kwh = (key: 'sim' | 'real', dir: 'charge' | 'discharge') =>
    points.reduce((s, p) => {
      const v = p[key];
      return s + (dir === 'charge' ? (v > 0 ? v : 0) : v < 0 ? -v : 0) * 0.25;
    }, 0);

  return (
    <div className="rounded-ds-card border border-[var(--ds-bg-subtle)] overflow-hidden">
      {/* 图表标题：右侧常驻关键收益增量，曲线与数字同屏可见 */}
      <div className="px-5 py-3 border-b border-[var(--ds-bg-subtle)] bg-[#FBFCFD] flex items-start justify-between flex-wrap gap-3">
        <div>
          <h4 className="text-ds-body font-bold text-[var(--ds-text-primary)]">
            {T.chartTitle}
          </h4>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {metrics.map((m, i) => (
            <div key={m.label} className={i > 0 ? 'pl-4 border-l border-[var(--ds-bg-subtle)]' : undefined}>
              <div className="text-ds-caption text-[var(--ds-text-tertiary)]">{m.label}</div>
              <div
                className={`text-base leading-tight font-black font-mono mt-0.5 ${
                  m.diff > 0 ? 'text-[#E5484D]' : 'text-[var(--ds-primary-text)]'
                }`}
              >
                {fmtSigned(m.diff, 0)}
                <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)] ml-0.5">元</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 曲线本体 */}
      <div className="px-4 pt-4">
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {/* 用 ComposedChart 而不是 LineChart：recharts v3 的 LineChart 只渲染 Line，
                电价面积需要 Area，混排必须走 ComposedChart */}
            <ComposedChart data={chartData} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFF2F5" />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                axisLine={{ stroke: 'var(--ds-bg-subtle)' }}
                tickLine={false}
                interval={7}
              />
              <YAxis
                yAxisId="left"
                domain={['auto', 'auto']}
                tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                axisLine={false}
                tickLine={false}
                width={48}
                label={{
                  value: T.axisPower,
                  angle: -90,
                  position: 'insideLeft',
                  style: { fontSize: 10, fill: '#B6C1CC' },
                }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                axisLine={false}
                tickLine={false}
                width={40}
                label={{
                  value: T.axisSoc,
                  angle: 90,
                  position: 'insideRight',
                  style: { fontSize: 10, fill: '#B6C1CC' },
                }}
              />

              {/* 电价轴：不出刻度，只给两条面积定标 */}
              <YAxis yAxisId="price" hide domain={[0, PRICE_TOP]} />

              {/* 电价面积：垫在功率曲线下面。两条之间的高度差就是储能的价差空间，
                  曲线与面积对齐，即可看出电量被搬去了哪个价位 */}
              <defs>
                <linearGradient id="tyBuyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--ds-text-tertiary)" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="var(--ds-text-tertiary)" stopOpacity={0.03} />
                </linearGradient>
                <linearGradient id="tySellFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--ds-primary-text)" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="var(--ds-primary-text)" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <Area
                yAxisId="price"
                type="stepAfter"
                dataKey="buy"
                name="下网购电价格"
                stroke="var(--ds-text-tertiary)"
                strokeWidth={1}
                fill="url(#tyBuyFill)"
                legendType="none"
              />
              <Area
                yAxisId="price"
                type="monotone"
                dataKey="sell"
                name="上网电价"
                stroke="var(--ds-primary-border)"
                strokeWidth={1}
                strokeDasharray="4 3"
                fill="url(#tySellFill)"
                legendType="none"
              />

              <Tooltip
                content={({ active, payload, label }: any) => {
                  if (!active || !payload || !payload.length) return null;
                  const p: CaseDayPoint & { buy: number; sell: number } = payload[0].payload;
                  const tier = TIER_META[p.tier] ?? TIER_META.flat;
                  /* 平铺展示，顺序与图例一致：两条电价 → 两条功率 → 两条 SOC */
                  const rows: { label: string; value: string; tag?: string; color?: string }[] = [
                    { label: '下网购电价格', value: `${p.buy.toFixed(4)} 元/kWh` },
                    { label: '上网电价', value: `${p.sell.toFixed(4)} 元/kWh` },
                    { label: T.legend.realPower, value: `${pw(p.real)} kW`, tag: pwTag(p.real) },
                    { label: T.legend.simPower, value: `${pw(p.sim)} kW`, tag: pwTag(p.sim), color: C.blue },
                    { label: T.legend.realSoc, value: `${p.socReal.toFixed(1)} %` },
                    { label: T.legend.simSoc, value: `${p.socSim.toFixed(1)} %` },
                  ];
                  return (
                    <div className="bg-ds-surface p-3 border border-[var(--ds-bg-subtle)] shadow-ds-2 rounded-ds-block text-ds-caption">
                      <div className="font-bold text-[var(--ds-text-primary)] flex items-center gap-1.5 mb-1.5">
                        {label}
                        <span className="flex items-center gap-1 font-normal text-[var(--ds-text-tertiary)]">
                          <span className="w-2 h-2 rounded-ds-tag" style={{ background: tier.color }} />
                          {tier.label}段
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                        {rows.map((r) => (
                          <div key={r.label} className="flex items-center justify-between gap-2 whitespace-nowrap">
                            <span className="text-[var(--ds-text-secondary)]">{r.label}</span>
                            <span className="font-mono font-bold" style={{ color: r.color ?? 'var(--ds-text-primary)' }}>
                              {r.value}
                              {r.tag && (
                                <span className="ml-1 text-ds-caption font-normal text-[var(--ds-text-tertiary)]">{r.tag}</span>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }}
              />
              <Line
                yAxisId="left"
                type="stepAfter"
                dataKey="real"
                name={T.legend.realPower}
                stroke="var(--ds-text-tertiary)"
                strokeWidth={2}
                dot={false}
              />
              <Line
                yAxisId="left"
                type="stepAfter"
                dataKey="sim"
                name={T.legend.simPower}
                stroke={C.blue}
                strokeWidth={2}
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="socReal"
                name={T.legend.realSoc}
                stroke="var(--ds-border-default)"
                strokeWidth={1.5}
                strokeDasharray="3 3"
                dot={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="socSim"
                name={T.legend.simSoc}
                stroke={C.amber}
                strokeWidth={1.5}
                strokeDasharray="4 3"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 图例：电价面积 + 两条功率线。电价轴不出刻度，价位直接写在这里 */}
      <div className="px-5 pb-3 pt-2 flex items-center gap-x-5 gap-y-2 flex-wrap">
        <span className="flex items-center gap-1.5 text-ds-caption text-[var(--ds-text-secondary)]">
          <span className="w-3 h-3 rounded-ds-tag bg-[var(--ds-text-tertiary)]/25 border border-[var(--ds-text-tertiary)]/60" />
          下网购电价格
        </span>
        <span className="flex items-center gap-1.5 text-ds-caption text-[var(--ds-text-secondary)]">
          <span className="w-3 h-3 rounded-ds-tag bg-[var(--ds-primary)]/20 border border-[var(--ds-primary-border)]/60" />
          上网电价
        </span>
        <span className="flex items-center gap-1.5 text-ds-caption text-[var(--ds-text-secondary)]">
          <span className="w-4 h-0.5 bg-[var(--ds-text-tertiary)]" />
          {T.legend.realPower}
          {T.powerNote}
        </span>
        <span className="flex items-center gap-1.5 text-ds-caption text-[var(--ds-text-secondary)]">
          <span className="w-4 h-0.5" style={{ background: C.blue }} />
          {T.legend.simPower}
          {T.powerNote}
        </span>
        <span className="flex items-center gap-1.5 text-ds-caption text-[var(--ds-text-secondary)]">
          <span className="w-4 border-t border-dashed border-[var(--ds-border-default)]" />
          {T.legend.realSoc}
        </span>
        <span className="flex items-center gap-1.5 text-ds-caption text-[var(--ds-text-secondary)]">
          <span className="w-4 border-t border-dashed" style={{ borderColor: C.amber }} />
          {T.legend.simSoc}
        </span>
      </div>

      {/* 底部读数：由曲线积分回算，与日粒度表格同口径 */}
      <div className="px-5 py-3 border-t border-[var(--ds-bg-subtle)] bg-[#FBFCFD] flex items-center gap-x-6 gap-y-1.5 flex-wrap text-ds-caption text-[var(--ds-text-secondary)]">
        <span>
          {T.footLabels.charge} {T.footLabels.real}{' '}
          <span className="font-mono font-bold text-[var(--ds-text-primary)]">{fmt(kwh('real', 'charge'), 1)}</span> /{' '}
          {T.footLabels.sim}
          <span className="font-mono font-bold text-[var(--ds-text-primary)]"> {fmt(kwh('sim', 'charge'), 1)}</span> kWh
        </span>
        <span>
          {T.footLabels.discharge} {T.footLabels.real}{' '}
          <span className="font-mono font-bold text-[var(--ds-text-primary)]">{fmt(kwh('real', 'discharge'), 1)}</span> /{' '}
          {T.footLabels.sim}
          <span className="font-mono font-bold text-[var(--ds-text-primary)]"> {fmt(kwh('sim', 'discharge'), 1)}</span> kWh
        </span>
        <span className="text-[var(--ds-text-tertiary)]">{T.socNote}</span>
      </div>
    </div>
  );
}

/** 章节外壳：编号 + 标题 + 说明 */
function Section({
  no,
  title,
  hint,
  children,
}: {
  no: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] overflow-hidden">
      <div className="px-5 py-3 border-b border-[var(--ds-bg-subtle)] flex items-center gap-2.5 bg-[#FBFCFD]">
        <span className="w-5 h-5 rounded-ds-control bg-[var(--ds-primary)] text-white text-ds-caption font-bold flex items-center justify-center shrink-0">
          {no}
        </span>
        <h3 className="text-sm font-bold text-[var(--ds-text-primary)]">{title}</h3>
        {hint && <span className="text-ds-caption text-[var(--ds-text-tertiary)]">{hint}</span>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export interface TianyingSimReportBodyProps {
  /** 是否在正文末尾附「开通」引导条 */
  showActivateHint?: boolean;
  /** 开通 */
  onActivate?: () => void;
  /** 打开完整体检报告弹窗 */
  onOpenSimReport?: () => void;
}

export default function TianyingSimReportBody({
  showActivateHint = false,
  onActivate,
  onOpenSimReport,
}: TianyingSimReportBodyProps) {
  const [caseIdx, setCaseIdx] = useState(0);

  const caseDay = TY_CASE_DAYS[caseIdx];

  /** 收益构成对比柱图数据 */
  const barData = [
    { name: '实际运行', 储能: TY_SIM_KPI.storage.real, 光伏: TY_SIM_KPI.pv.real },
    { name: '天盈AI策略', 储能: TY_SIM_KPI.storage.sim, 光伏: TY_SIM_KPI.pv.sim },
  ];

  return (
    <div className="space-y-4">
      {/* ------------------------- 1. 典型日 ------------------------- */}
      <Section no="1" title="典型日：天盈 AI 发现了什么？">
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          {TY_CASE_DAYS.map((d, i) => (
            <button
              key={d.date}
              type="button"
              onClick={() => setCaseIdx(i)}
              className={`px-3 py-1.5 rounded-ds-block text-ds-caption font-bold border transition-colors ${
                i === caseIdx
                  ? 'bg-[var(--ds-primary)] text-white border-[var(--ds-primary-border)]'
                  : 'bg-ds-surface text-[var(--ds-text-secondary)] border-[var(--ds-bg-subtle)] hover:border-[var(--ds-primary-border)]/40'
              }`}
            >
              {d.date.slice(5)}
            </button>
          ))}
        </div>

        {/* 逐 15min 充放电曲线：展示口径与 ml0716xx/--1 的典型日分析一致 */}
        <div className="mb-3">
          <CaseDayCurveChart
            points={TY_CASE_CURVES[caseDay.date] ?? []}
            metrics={[
              { label: '这一天可多赚', diff: caseDay.totalDiff },
              { label: '储能多赚', diff: caseDay.storageDiff },
            ]}
          />
        </div>

        <div className="overflow-hidden rounded-ds-block border border-[var(--ds-bg-subtle)] mb-3">
          <table className="w-full">
            <thead>
              <tr className="bg-[#FBFCFD]">
                <th className="text-left px-3 py-2 text-ds-caption font-bold text-[var(--ds-text-tertiary)]">指标</th>
                <th className="text-right px-3 py-2 text-ds-caption font-bold text-[var(--ds-text-tertiary)]">实际运行</th>
                <th className="text-right px-3 py-2 text-ds-caption font-bold text-[var(--ds-text-tertiary)]">天盈AI策略</th>
                <th className="text-right px-3 py-2 text-ds-caption font-bold text-[var(--ds-text-tertiary)]">绝对差</th>
              </tr>
            </thead>
            <tbody>
              {caseDay.rows.map(r => {
                const diff = r.sim - r.real;
                return (
                  <tr key={r.name} className="border-t border-[var(--ds-bg-subtle)]">
                    <td className="px-3 py-2 text-ds-secondary text-[var(--ds-text-primary)] whitespace-nowrap">{r.name}</td>
                    <td className="px-3 py-2 text-right text-ds-secondary font-mono text-[var(--ds-text-secondary)] whitespace-nowrap">
                      {fmt(r.real, 0)}
                    </td>
                    <td className="px-3 py-2 text-right text-ds-secondary font-mono font-bold text-[var(--ds-text-primary)] whitespace-nowrap">
                      {fmt(r.sim, 0)}
                    </td>
                    <td
                      className={`px-3 py-2 text-right text-ds-secondary font-mono font-bold whitespace-nowrap ${
                        diff > 0 ? 'text-[#E5484D]' : diff < 0 ? 'text-[var(--ds-primary-text)]' : 'text-[var(--ds-text-tertiary)]'
                      }`}
                    >
                      {fmtSigned(diff, 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      {/* ------------------------- 2. 这个月能多赚多少 ------------------------- */}
      <Section no="2" title="这个月能多赚多少" hint={`${TY_META.periodLabel}全月口径 · 两侧同一套分时电价`}>
        {/* 一句话先把钱说清楚，柱图负责给证据；储能/光伏的分项解释在下方「增量来源」，这里不重复 */}
        <div className="rounded-ds-card border border-[var(--ds-bg-subtle)] px-4 pt-3 pb-2 mb-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="text-ds-secondary font-bold text-[var(--ds-text-secondary)]">
              钱从哪来：同样的设备、同样的电价，只换排法，一个月多赚{' '}
              <span className="font-mono text-[#E5484D]">{fmt(TY_SIM_DELTA.net, 0)}</span> 元
            </span>
            <span className="text-ds-caption text-[var(--ds-text-tertiary)] shrink-0">单位：元（全月）</span>
          </div>
          <div className="h-[124px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 16, right: 16, left: 4, bottom: 0 }} barGap={8}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFF2F5" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: 'var(--ds-text-secondary)' }}
                  axisLine={{ stroke: 'var(--ds-bg-subtle)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'var(--ds-text-tertiary)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  formatter={(v: any, n: any) => [`${fmt(Number(v), 0)} 元`, n]}
                  contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid var(--ds-bg-subtle)' }}
                />
                <ReferenceLine y={0} stroke="var(--ds-bg-subtle)" />
                <Bar dataKey="储能" fill={C.blue} radius={[4, 4, 0, 0]}>
                  <LabelList
                    dataKey="储能"
                    position="top"
                    style={{ fontSize: 10, fill: 'var(--ds-text-secondary)', fontWeight: 700 }}
                    formatter={(v: any) => fmt(Number(v), 0)}
                  />
                </Bar>
                <Bar dataKey="光伏" fill={C.green} radius={[4, 4, 0, 0]}>
                  <LabelList
                    dataKey="光伏"
                    position="top"
                    style={{ fontSize: 10, fill: 'var(--ds-text-secondary)', fontWeight: 700 }}
                    formatter={(v: any) => fmt(Number(v), 0)}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 增量来源：从收益类表格底部提到这里 —— 第 2 段只回答「钱从哪来」，
            明细账留给第 3 段，避免同一组数字在一个屏幕里出现两遍 */}
        <div className="rounded-ds-card border border-[var(--ds-bg-subtle)] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#FBFCFD] border-b border-[var(--ds-bg-subtle)] flex items-baseline gap-2 flex-wrap">
            <span className="text-ds-caption font-bold text-[var(--ds-text-secondary)]">增量来源</span>
            <span className="text-ds-caption text-[var(--ds-text-tertiary)]">单位：元 / 月，全月口径</span>
          </div>
          <div className="px-4 py-3 flex flex-wrap items-center gap-x-8 gap-y-2">
            {TY_SIM_WHY.map(w => (
              <div key={w.title} className="flex items-baseline gap-1.5">
                <span className="text-ds-caption font-bold text-[var(--ds-text-secondary)]">{w.title}</span>
                <span
                  className={`text-ds-body font-mono font-bold ${
                    w.tone === 'up' ? 'text-[#E5484D]' : 'text-[var(--ds-primary-text)]'
                  }`}
                >
                  {w.amount}
                </span>
              </div>
            ))}
            <div className="flex items-baseline gap-1.5 pl-6 border-l border-[var(--ds-bg-subtle)]">
              <span className="text-ds-caption font-bold text-[var(--ds-text-primary)]">合计</span>
              <span className="text-ds-body font-mono font-bold text-[#E5484D]">
                {fmtSigned(TY_SIM_DELTA.net, 0)}
              </span>
            </div>
          </div>
        </div>
      </Section>

      {/* ------------------------- 3. 九项指标 ------------------------- */}
      <Section no="3" title="九项指标逐条对一遍" hint="左边看电量，右边看收益，全月口径">
        {/* 电量类 / 收益类 左右并排：单列铺满时「指标」与右侧数值之间会留出一大片空白，
            并排后栏宽减半、空白收紧。两栏各自收尾、不再强行等高 —— 右栏三行本就比
            左栏六行短，用 items-start 让卡片按内容收高，比塞内容填满更干净。 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-4 items-start">
          {SIM_GROUPS.map(g => {
            const rows = TY_SIM_ROWS.filter(r => r.group === g);
            return (
              <div key={g} className="flex flex-col overflow-hidden rounded-ds-block border border-[var(--ds-bg-subtle)]">
                <div className="flex items-center gap-1.5 px-3 py-2 bg-[#FBFCFD] border-b border-[var(--ds-bg-subtle)]">
                  <span className="w-1 h-3 rounded-full bg-[var(--ds-primary)] shrink-0" />
                  <span className="text-ds-caption font-bold text-[var(--ds-text-secondary)]">{g}</span>
                </div>
                <table className="w-full">
                  <thead>
                    <tr className="bg-[#FBFCFD] border-b border-[var(--ds-bg-subtle)]">
                      <th className="text-left px-3 py-1.5 text-ds-caption font-bold text-[var(--ds-text-tertiary)]">指标</th>
                      <th className="text-right px-3 py-1.5 text-ds-caption font-bold text-[var(--ds-text-tertiary)]">实际运行</th>
                      <th className="text-right px-3 py-1.5 text-ds-caption font-bold text-[var(--ds-text-tertiary)]">天盈AI策略</th>
                      <th className="text-right px-3 py-1.5 text-ds-caption font-bold text-[var(--ds-text-tertiary)]">绝对差</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(r => {
                      const diff = r.sim - r.real;
                      const isTotal = r.item === '总收益';
                      return (
                        <tr key={r.item} className={`border-t border-[var(--ds-bg-subtle)] ${isTotal ? 'bg-[#F4FBF8]' : ''}`}>
                          <td
                            className={`px-3 py-1.5 text-ds-caption whitespace-nowrap ${
                              isTotal ? 'font-bold text-[var(--ds-text-primary)]' : 'text-[var(--ds-text-primary)]'
                            }`}
                          >
                            {r.item}
                            <span className="text-ds-caption text-[var(--ds-text-tertiary)] ml-1">{r.unit}</span>
                          </td>
                          <td className="px-3 py-1.5 text-right text-ds-caption font-mono text-[var(--ds-text-secondary)] whitespace-nowrap">
                            {fmt(r.real, r.dec)}
                          </td>
                          <td className="px-3 py-1.5 text-right text-ds-caption font-mono font-bold text-[var(--ds-text-primary)] whitespace-nowrap">
                            {fmt(r.sim, r.dec)}
                          </td>
                          <td
                            className={`px-3 py-1.5 text-right text-ds-caption font-mono font-bold whitespace-nowrap ${
                              diff > 0 ? 'text-[#E5484D]' : diff < 0 ? 'text-[var(--ds-primary-text)]' : 'text-[var(--ds-text-tertiary)]'
                            }`}
                          >
                            {Math.abs(diff) < 10 ** -r.dec / 2 ? '—' : fmtSigned(diff, r.dec)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* 增量归因已上移到第 2 段，跟着「钱」走；这里保留纯明细账 */}
              </div>
            );
          })}
        </div>
      </Section>

      {/* ------------------------- 开通引导 ------------------------- */}
      {showActivateHint && (
        <div className="rounded-ds-card border border-[var(--ds-primary-border)] bg-gradient-to-br from-[#F1FBF7] to-[#E8F7F1] px-5 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <Rocket size={16} className="text-[var(--ds-primary-text)] mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-ds-body font-bold text-[var(--ds-text-primary)]">
                  以上为售前测算结果：同样的设备，一个月能多创收 {fmt(TY_SIM_DELTA.net, 0)} 元
                </div>
                <p className="text-ds-caption text-[var(--ds-text-secondary)] mt-1 leading-relaxed">
                  开通后，本报告将切换为「实测 AI 轨迹 vs 后台基线」的对比口径，
                  数字全部来自站点实际运行。
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-ds-caption text-[#2C7A6E]">
                  {['扫码由顾问开通', '无需改造设备', '随时可停用'].map(t => (
                    <span key={t} className="flex items-center gap-1">
                      <CheckCircle2 size={11} className="text-[var(--ds-primary-text)]" />
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {onOpenSimReport && (
                <button
                  type="button"
                  onClick={onOpenSimReport}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-ds-block text-ds-secondary font-bold text-[var(--ds-primary-text)] border border-[var(--ds-primary-border)] bg-white/70 hover:bg-ds-surface transition-colors"
                >
                  <Sparkles size={14} />
                  查看体检报告
                </button>
              )}
              {onActivate && (
                <button
                  type="button"
                  onClick={onActivate}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-ds-block text-ds-secondary font-bold bg-[var(--ds-primary)] hover:bg-[var(--ds-primary-text)] text-white transition-colors shadow-ds-1"
                >
                  <QrCode size={14} />
                  扫码开通
                  <ArrowRight size={13} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
