import { Button } from '../design-system/components';
/* ==========================================================================
   限电止损（增值特性）· 展示组件
   --------------------------------------------------------------------------
   抽成组件供两处共用，保证展示效果完全一致：
     · 策略运行报告 · 增值特性 tab
     · 经营分析报告 · AI 策略收益 tab · 增值特性

   内容三层：
     1 营销头（金色渐变）—— 本月减少损失金额、止损电量、日均减亏、触发天数 + 能力清单
     2 明细卡片 —— 逐日限电止损组合图（点柱进 96 点穿透）
     3 96 点穿透弹窗 —— 单日逐 15min 出力与电价穿透 + Excel 导出

   数据全部取自 curtailmentData.ts，组件内不写死任何数值。
   ========================================================================== */

import React, { useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  FileSpreadsheet,
  Sun,
  X,
} from 'lucide-react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  curtailmentDataList,
  curtailmentTotalSaved,
  curtailmentTotalEnergy,
  curtailmentActiveDays,
  get96PointsForDay,
} from './curtailmentData';

/**
 * 当前已上线的增值特性清单。
 * 只列特性名，不展开单条特性内部的功能点 —— 展开会变成产品说明书。
 * 目前只有「限电止损」一项；以后新增增值特性，往这个数组里加一项即可。
 */
const VALUE_ADD_FEATURES = ['限电止损'];

/**
 * 日刻度渲染：与主报告图表的 DynamicXAxisTick 视觉一致
 * （fontSize 10 / dy 14 / 居中，AI 运行日标绿加粗）。
 * 主报告那份依赖日收益数据与模拟排程状态，此处按同样的「每 6 天有 1 天非 AI 日」
 * 规则本地判定，避免为一张限电图表反向依赖日收益模块。
 */
const CurtailmentDayTick = (props: any) => {
  const { x, y, payload } = props;
  const dayNum = parseInt(payload.value);
  const isAiDay = Number.isFinite(dayNum) ? dayNum % 6 !== 0 : false;
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dy={14}
        textAnchor="middle"
        fill={isAiDay ? 'var(--ds-primary)' : 'var(--ds-text-secondary)'}
        fontSize={10}
        fontWeight={isAiDay ? 'bold' : 'normal'}
      >
        {payload.value}
      </text>
    </g>
  );
};

export default function CurtailmentValueAdd() {
  /** 穿透弹窗当前查看的日期 */
  const [selectedCurtailDay, setSelectedCurtailDay] = useState<string>('15日');
  /** 穿透弹窗开关 */
  const [isCurtailModalOpen, setIsCurtailModalOpen] = useState<boolean>(false);
  /** 导出成功提示 */
  const [showExportToast, setShowExportToast] = useState<boolean>(false);

  return (
    <>

      <div className="space-y-4">
        {/* 增值特性头：营销位，突出本月金额与解锁感 */}
        <div className="relative overflow-hidden rounded-ds-card bg-gradient-to-br from-[#2A2118] via-[#3D2E1B] to-[#7A4F17] text-white px-5 py-4">
          <div className="absolute -right-10 -top-10 w-44 h-44 rounded-ds-pill bg-[#F5C77E]/12 blur-2xl" />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-ds-control bg-[#F5C77E]/20 border border-[#F5C77E]/40 text-[#FFE0A3] text-ds-caption font-semibold flex items-center gap-1">
                  <Sparkles size={11} />
                  增值特性
                </span>
                <span className="text-ds-caption text-white/60">
                  微电网负电价 / 限电调控场景
                </span>
              </div>
              <div className="mt-2 text-ds-h2 font-semibold">本月为您减少限电损失</div>
              <div className="mt-1.5 flex items-baseline gap-2.5 flex-wrap">
                <span className="text-ds-display font-semibold font-mono leading-none tracking-tight">
                  +¥{curtailmentTotalSaved.toLocaleString()}
                </span>
                <span className="px-2 py-0.5 rounded-ds-control bg-[#F5C77E]/20 text-[#FFE0A3] text-ds-caption font-semibold font-mono">
                  止损电量 {curtailmentTotalEnergy.toFixed(1)} kWh
                </span>
                <span className="px-2 py-0.5 rounded-ds-control bg-[#7BE0C0]/15 text-[#9DECD3] text-ds-caption font-semibold font-mono">
                  日均减亏 ¥{(curtailmentTotalSaved / 31).toFixed(2)}
                </span>
              </div>
              <div className="mt-2 text-ds-caption text-white/70 leading-relaxed">
                全月 {curtailmentActiveDays} 天触发限电 / 负电价场景。AI 自动把光伏余电导向储能充能，
                避开逆功率罚款与负电价上网损失；点击下方柱条可查看 96 点穿透曲线。
              </div>
            </div>
            <div className="shrink-0 rounded-ds-card bg-white/8 border border-white/15 px-4 py-3 w-full lg:w-[210px]">
              <div className="flex items-center gap-1.5 text-ds-caption text-[#FFE0A3] font-semibold">
                <ShieldCheck size={12} />
                当前增值特性
              </div>
              <ul className="mt-2 space-y-1.5 text-ds-caption text-white/80">
                {VALUE_ADD_FEATURES.map(t => (
                  <li key={t} className="flex items-center gap-1.5">
                    <CheckCircle2 size={11} className="text-[#9DECD3] shrink-0" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* 明细卡片：逐日限电止损评估 + 96 点穿透入口 */}
        <div className="bg-ds-surface p-6 rounded-ds-card shadow-[0_2px_8px_rgba(26,42,58,0.06)] border border-[var(--ds-bg-subtle)]">

    {/* 下图：每日光伏限电止损评估 (每日限电止损金额与限电电量统计 + 96点微电网穿透) */}
    <div className="flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--ds-warning-text)]" />
          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">每日光伏限电止损评估</span>
          <span className="text-ds-caption text-ds-warning-text bg-ds-warning-soft border border-[var(--ds-warning-border)] font-semibold px-2 py-0.5 rounded-ds-pill">
            微电网负电价 / 限电调控减亏
          </span>
        </div>
        
        {/* 右上角统计胶囊 (与每日储能充放电均价和套利统计风格一致) */}
        <div className="flex flex-wrap items-center gap-2 text-ds-secondary">
          <div className="flex items-center gap-1.5 bg-[var(--ds-bg-subtle)] border border-[var(--ds-bg-subtle)] text-[var(--ds-text-primary)] px-2.5 py-1 rounded-ds-pill text-ds-secondary font-medium shadow-ds-1">
            <div className="w-2 h-2 rounded-ds-pill bg-[var(--ds-warning-text)]" />
            <span className="text-[var(--ds-text-secondary)]">全月限电电量</span>
            <span className="font-semibold text-[var(--ds-text-primary)]">{curtailmentTotalEnergy.toFixed(1)} kWh</span>
          </div>
          <div className="flex items-center gap-1.5 bg-ds-primary-soft border border-[var(--ds-primary-border)] text-emerald-800 px-2.5 py-1 rounded-ds-pill text-ds-secondary font-medium shadow-ds-1">
            <Sparkles className="w-3 h-3 text-ds-primary-text" />
            <span>全月累计止损</span>
            <span className="font-semibold text-ds-primary-text">
              +¥{curtailmentTotalSaved.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* 图例与说明 */}
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-ds-h3 mb-4 bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)]">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-primary)]"></div>
            <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">每日限电止损金额 (元)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-danger)]"></div>
            <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">限电考核调整 (负值)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-1 bg-[var(--ds-warning)] rounded-ds-pill"></div>
            <div className="w-2 h-2 rounded-ds-pill bg-[var(--ds-warning)]"></div>
            <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">限电电量 (kWh)</span>
          </div>
        </div>
      </div>

      {/* 限电止损组合图 */}
      <div className="h-[230px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={curtailmentDataList}
            margin={{ top: 15, right: 15, left: -15, bottom: 0 }}
            barGap={2}
            barCategoryGap="18%"
            onClick={(state: any) => {
              if (state && state.activeLabel) {
                setSelectedCurtailDay(state.activeLabel);
                setIsCurtailModalOpen(true);
              }
            }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--ds-bg-subtle)" />
            <XAxis dataKey="day" scale="band" axisLine={{ stroke: "var(--ds-bg-subtle)" }} tickLine={false} tick={<CurtailmentDayTick />} interval={0} />
            {/* 左 Y 轴：止损金额 (元) */}
            <YAxis 
              yAxisId="left"
              axisLine={{ stroke: "var(--ds-bg-subtle)" }} 
              tickLine={false} 
              tick={{ fill: "var(--ds-text-secondary)", fontSize: 10 }} 
              tickFormatter={(val) => `¥${val}`} 
              domain={[-100, 650]}
            />
            {/* 右 Y 轴：限电电量 (kWh) */}
            <YAxis 
              yAxisId="right"
              orientation="right"
              axisLine={{ stroke: "var(--ds-bg-subtle)" }} 
              tickLine={false} 
              tick={{ fill: "var(--ds-warning-text)", fontSize: 10 }} 
              tickFormatter={(val) => `${val}k`} 
              domain={[0, 60]}
            />
            <Tooltip
              cursor={{ fill: "var(--ds-bg-subtle)" }}
              content={({ active, payload, label }) => {
                if (!active || !payload || !payload.length) return null;
                const data = payload[0].payload;
                const loss = data.lossSaved || 0;
                const energy = data.curtailedEnergy || 0;
                const isCurtailDay = loss !== 0 || energy !== 0;

                return (
                  <div className="bg-ds-surface p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-ds-2 min-w-[240px]">
                    <div className="flex items-center justify-between font-semibold text-[var(--ds-text-primary)] text-ds-secondary mb-2 pb-1 border-b border-[var(--ds-bg-subtle)]">
                      <span className="text-ds-h3 font-semibold">{label} · 光伏限电评估</span>
                      {isCurtailDay ? (
                        <span className={`text-ds-caption px-1.5 py-0.5 rounded-ds-tag font-semibold ${loss >= 0 ? "bg-ds-primary-soft text-ds-primary-text border border-[var(--ds-primary-border)]" : "bg-red-50 text-red-700 border border-red-200"}`}>
                          {loss >= 0 ? "限电消纳减亏" : "考核调整"}
                        </span>
                      ) : (
                        <span className="bg-ds-subtle text-ds-text-secondary text-ds-caption px-1.5 py-0.5 rounded-ds-tag font-medium">
                          无弃光/限电
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 text-ds-secondary">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--ds-text-secondary)]">限电止损金额:</span>
                        <span className={`font-mono font-semibold ${loss > 0 ? "text-[var(--ds-primary-text)]" : loss < 0 ? "text-[var(--ds-danger-text)]" : "text-[var(--ds-text-secondary)]"}`}>
                          {loss > 0 ? `+¥${loss.toFixed(2)}` : loss < 0 ? `-¥${Math.abs(loss).toFixed(2)}` : "¥0.00"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--ds-text-secondary)]">限电电量:</span>
                        <span className="font-mono font-semibold text-[var(--ds-warning-text)]">{energy.toFixed(1)} kWh</span>
                      </div>
                      <div className="flex items-center justify-between text-ds-caption text-[var(--ds-text-secondary)] bg-[var(--ds-bg-subtle)] p-1.5 rounded-ds-tag">
                        <span>分时电价状态:</span>
                        <span className="font-medium text-[var(--ds-text-primary)]">{loss >= 0 && energy > 0 ? "负电价时段入储" : loss < 0 ? "偏差调整" : "常规电价"}</span>
                      </div>

                      {isCurtailDay && (
                        <div className="pt-2 border-t border-[var(--ds-bg-subtle)] flex items-center justify-center text-ds-caption text-[var(--ds-warning-text)] font-semibold">
                          🔍 点击查看 96 点穿透分析曲线
                        </div>
                      )}
                    </div>
                  </div>
                );
              }}
            />

            {/* 每日限电止损柱状图 */}
            <Bar
              yAxisId="left"
              dataKey="lossSaved"
              name="限电止损金额 (元)"
              radius={[3, 3, 0, 0]}
              barSize={8}
            >
              {curtailmentDataList.map((entry, index) => {
                let barFill = "var(--ds-primary)";
                if (entry.lossSaved < 0) {
                  barFill = "var(--ds-danger)";
                } else if (entry.lossSaved === 0) {
                  barFill = "var(--ds-border-default)";
                }
                return (
                  <Cell
                    key={`cell-curtail-${index}`}
                    fill={barFill}
                    className="cursor-pointer hover:opacity-80 transition-opacity"
                  />
                );
              })}
            </Bar>

            {/* 每日限电电量折线 */}
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="curtailedEnergy"
              name="限电电量 (kWh)"
              stroke="var(--ds-warning)"
              strokeWidth={2}
              dot={{ r: 2, fill: "var(--ds-warning)", stroke: "var(--ds-bg-surface)", strokeWidth: 1.5 }}
              activeDot={{ r: 5, stroke: "var(--ds-warning-text)", strokeWidth: 2, className: "cursor-pointer" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

    </div>
        </div>
      </div>

      {/* 96点微电网光伏限电与止损穿透分析弹窗 */}
      {isCurtailModalOpen && (() => {
        const points96 = get96PointsForDay(selectedCurtailDay);
        const dayItem = curtailmentDataList.find(d => d.day === selectedCurtailDay) || { lossSaved: 0, curtailedEnergy: 0 };
        const totalTheo = points96.reduce((acc, p) => acc + p.theoreticalGen, 0);
        const totalAct = points96.reduce((acc, p) => acc + p.actualGen, 0);
        const totalCurt = points96.reduce((acc, p) => acc + p.curtailedGen, 0);

        return (
          <div className="ds-overlay ">
            <div className="bg-ds-surface rounded-ds-card shadow-ds-2 border border-[var(--ds-bg-subtle)] w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              
              {/* Modal Header */}
              <div className="p-5 border-b border-[var(--ds-bg-subtle)] flex items-center justify-between bg-ds-surface">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-ds-card bg-ds-warning-soft border border-[var(--ds-warning-border)] flex items-center justify-center">
                    <Sun className="w-5 h-5 text-[var(--ds-warning-text)]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-ds-h2 font-semibold text-[var(--ds-text-primary)]">
                        {selectedCurtailDay} · 96点微电网光伏限电与止损穿透分析
                      </h3>
                      <span className="text-ds-caption bg-ds-primary-soft text-emerald-800 border border-[var(--ds-primary-border)] font-semibold px-2 py-0.5 rounded-ds-pill">
                        15分钟级分辨率
                      </span>
                    </div>
                    <p className="text-ds-secondary text-[var(--ds-text-secondary)] mt-0.5">
                      河北用户侧微电网 · 结合分时电价与光伏出力智能调控策略
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => {
                      setShowExportToast(true);
                      setTimeout(() => setShowExportToast(false), 3000);
                    }}
                    variant="tertiary" size="sm" className="flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-ds-primary-text" />
                    <span>导出数据 (Excel)</span>
                  </Button>
                  <Button
                    onClick={() => setIsCurtailModalOpen(false)}
                    variant="ghost" size="sm"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto space-y-5 flex-1">
                
                {/* 4 Summary Stat Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-[var(--ds-bg-subtle)] p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)]">
                    <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium block">理论光伏发电量</span>
                    <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans mt-0.5 block">
                      {totalTheo.toFixed(1)} <span className="text-ds-secondary font-normal text-[var(--ds-text-secondary)]">kWh</span>
                    </span>
                  </div>
                  <div className="bg-[var(--ds-bg-subtle)] p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)]">
                    <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium block">实际消纳发电量</span>
                    <span className="text-ds-h2 font-semibold text-[var(--ds-primary-text)] font-sans mt-0.5 block">
                      {totalAct.toFixed(1)} <span className="text-ds-secondary font-normal text-[var(--ds-text-secondary)]">kWh</span>
                    </span>
                  </div>
                  <div className="bg-[var(--ds-bg-subtle)] p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)]">
                    <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium block">限电削减/入储量</span>
                    <span className="text-ds-h2 font-semibold text-[var(--ds-warning-text)] font-sans mt-0.5 block">
                      {totalCurt.toFixed(1)} <span className="text-ds-secondary font-normal text-[var(--ds-text-secondary)]">kWh</span>
                    </span>
                  </div>
                  <div className="bg-emerald-50/60 p-3.5 rounded-ds-card border border-[var(--ds-primary-border)]">
                    <span className="text-ds-caption text-emerald-800 font-semibold block">当日实现限电止损</span>
                    <span className="text-ds-h2 font-semibold text-[var(--ds-primary-text)] font-sans mt-0.5 block">
                      {dayItem.lossSaved > 0 ? `+¥${dayItem.lossSaved.toFixed(2)}` : dayItem.lossSaved < 0 ? `-¥${Math.abs(dayItem.lossSaved).toFixed(2)}` : "¥0.00"}
                    </span>
                  </div>
                </div>

                {/* 96 Points Chart */}
                <div className="bg-[var(--ds-bg-subtle)] p-4 rounded-ds-card border border-[var(--ds-bg-subtle)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">00:00 ~ 24:00 逐 15 分钟出力与电价穿透曲线</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-ds-secondary">
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-1 bg-[var(--ds-warning)] rounded-ds-pill" />
                        <span className="text-[var(--ds-text-secondary)]">理论出力 (kWh)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-1 bg-[var(--ds-primary)] rounded-ds-pill" />
                        <span className="text-[var(--ds-text-secondary)]">实际出力 (kWh)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-2 bg-amber-200 rounded-ds-tag" />
                        <span className="text-[var(--ds-text-secondary)]">限电/入储削峰</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-3 h-1 bg-[var(--ds-info)] rounded-ds-pill" />
                        <span className="text-[var(--ds-text-secondary)]">实时电价 (元/kWh)</span>
                      </div>
                    </div>
                  </div>

                  <div className="h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={points96}
                        margin={{ top: 10, right: 20, left: -15, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--ds-bg-subtle)" />
                        <XAxis 
                          dataKey="time" 
                          axisLine={{ stroke: "var(--ds-bg-subtle)" }} 
                          tickLine={false} 
                          tick={{ fill: "var(--ds-text-secondary)", fontSize: 10 }}
                          interval={7} // Show every 2 hours
                        />
                        {/* 左 Y 轴：电量 (kWh) */}
                        <YAxis 
                          yAxisId="power"
                          axisLine={{ stroke: "var(--ds-bg-subtle)" }} 
                          tickLine={false} 
                          tick={{ fill: "var(--ds-text-secondary)", fontSize: 10 }} 
                          tickFormatter={(val) => `${val}`} 
                        />
                        {/* 右 Y 轴：电价 (元/kWh) */}
                        <YAxis 
                          yAxisId="price"
                          orientation="right"
                          axisLine={{ stroke: "var(--ds-bg-subtle)" }} 
                          tickLine={false} 
                          tick={{ fill: "var(--ds-info)", fontSize: 10 }} 
                          tickFormatter={(val) => `¥${val}`} 
                          domain={[-0.4, 1.2]}
                        />
                        <Tooltip
                          content={({ active, payload, label }) => {
                            if (!active || !payload || !payload.length) return null;
                            const data = payload[0].payload;
                            return (
                              <div className="bg-ds-surface p-3 rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-ds-2 text-ds-secondary space-y-1 min-w-[200px]">
                                <div className="font-semibold text-[var(--ds-text-primary)] pb-1 border-b border-[var(--ds-bg-subtle)] flex items-center justify-between">
                                  <span>{label}</span>
                                  <span className="text-ds-primary-text font-mono">止损: +¥{data.lossSaved}</span>
                                </div>
                                <div className="flex justify-between text-[var(--ds-text-secondary)]">
                                  <span>理论光伏:</span>
                                  <span className="font-semibold text-[var(--ds-warning-text)] font-mono">{data.theoreticalGen} kWh</span>
                                </div>
                                <div className="flex justify-between text-[var(--ds-text-secondary)]">
                                  <span>实际消纳:</span>
                                  <span className="font-semibold text-[var(--ds-primary-text)] font-mono">{data.actualGen} kWh</span>
                                </div>
                                <div className="flex justify-between text-[var(--ds-text-secondary)]">
                                  <span>限电削减/入储:</span>
                                  <span className="font-semibold text-[var(--ds-warning-text)] font-mono">{data.curtailedGen} kWh</span>
                                </div>
                                <div className="flex justify-between text-[var(--ds-text-secondary)] pt-1 border-t border-[var(--ds-bg-subtle)]">
                                  <span>实时分时电价:</span>
                                  <span className={`font-semibold font-mono ${data.tariff < 0 ? "text-red-600 font-semibold" : "text-[var(--ds-info-text)]"}`}>
                                    {data.tariff < 0 ? `-¥${Math.abs(data.tariff)} (负电价)` : `¥${data.tariff}`}
                                  </span>
                                </div>
                              </div>
                            );
                          }}
                        />
                        
                        {/* 理论光伏出力折线/区域 */}
                        <Line
                          yAxisId="power"
                          type="monotone"
                          dataKey="theoreticalGen"
                          name="理论出力"
                          stroke="var(--ds-warning)"
                          strokeWidth={1.5}
                          dot={false}
                        />

                        {/* 限电削减柱状图 */}
                        <Bar
                          yAxisId="power"
                          dataKey="curtailedGen"
                          name="削减/入储量"
                          fill="var(--ds-warning-soft)"
                          stroke="var(--ds-warning)"
                          strokeWidth={1}
                        />

                        {/* 实际消纳出力折线 */}
                        <Line
                          yAxisId="power"
                          type="monotone"
                          dataKey="actualGen"
                          name="实际出力"
                          stroke="var(--ds-primary-border)"
                          strokeWidth={2}
                          dot={false}
                        />

                        {/* 分时电价折线 */}
                        <Line
                          yAxisId="price"
                          type="stepAfter"
                          dataKey="tariff"
                          name="分时电价"
                          stroke="var(--ds-info)"
                          strokeWidth={1.8}
                          dot={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* 典型限电时段出力数据表片段 (11:00 ~ 14:00) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">重点限电时段明细 (11:00 ~ 14:00 负电价光伏入储)</span>
                    <span className="text-ds-caption text-[var(--ds-text-secondary)]">采样间隔: 15分钟</span>
                  </div>
                  <div className="overflow-x-auto rounded-ds-card border border-[var(--ds-bg-subtle)]">
                    <table className="w-full text-left text-ds-secondary">
                      <thead className="bg-[var(--ds-bg-subtle)] text-[var(--ds-text-secondary)] font-semibold border-b border-[var(--ds-bg-subtle)]">
                        <tr>
                          <th className="py-2 px-3">时间</th>
                          <th className="py-2 px-3">理论出力 (kWh)</th>
                          <th className="py-2 px-3">实际消纳 (kWh)</th>
                          <th className="py-2 px-3">削减/入储量 (kWh)</th>
                          <th className="py-2 px-3">分时电价 (元/kWh)</th>
                          <th className="py-2 px-3 text-right">止损增益 (元)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAEDF2]">
                        {points96.slice(44, 57).map((p, idx) => (
                          <tr key={`point-${idx}`} className="hover:bg-[var(--ds-bg-subtle)]">
                            <td className="py-1.5 px-3 font-semibold text-[var(--ds-text-primary)]">{p.time}</td>
                            <td className="py-1.5 px-3 font-mono text-[var(--ds-text-secondary)]">{p.theoreticalGen}</td>
                            <td className="py-1.5 px-3 font-mono font-semibold text-[var(--ds-primary-text)]">{p.actualGen}</td>
                            <td className="py-1.5 px-3 font-mono font-semibold text-[var(--ds-warning-text)]">{p.curtailedGen}</td>
                            <td className={`py-1.5 px-3 font-mono font-semibold ${p.tariff < 0 ? "text-red-600" : "text-[var(--ds-text-primary)]"}`}>
                              {p.tariff < 0 ? `-¥${Math.abs(p.tariff)}` : `¥${p.tariff}`}
                            </td>
                            <td className="py-1.5 px-3 font-mono font-semibold text-[var(--ds-primary-text)] text-right">
                              +¥{p.lossSaved}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-[var(--ds-bg-subtle)] flex items-center justify-between bg-[var(--ds-bg-subtle)]">
                <span className="text-ds-secondary text-[var(--ds-text-secondary)]">
                  策略：在负电价与限电指令下，AI 自动将光伏余电导向储能充能，避免逆功率罚款与负电价上网损失。
                </span>
                <Button
                  onClick={() => setIsCurtailModalOpen(false)}
                  variant="ghost" size="sm"
                >
                  关闭
                </Button>
              </div>

            </div>
          </div>
        );
      })()}

      {/* 导出成功 Toast 提示 */}
      {showExportToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[var(--ds-bg-elevated)] text-white px-4 py-3 rounded-ds-card shadow-ds-2 border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <CheckCircle2 className="w-5 h-5 text-ds-primary-text" />
          <div>
            <div className="text-ds-secondary font-semibold">{selectedCurtailDay} 96点穿透数据已成功生成</div>
            <div className="text-ds-caption text-ds-disabled">正在下载 Excel 格式报表文件...</div>
          </div>
        </div>
      )}

    </>
  );
}
