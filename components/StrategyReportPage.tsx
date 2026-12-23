import { Button } from '../design-system/components';
import React, { useState } from "react";
import {
  TrendingUp,
  BrainCircuit,
  Target,
  Calendar,
  Zap,
  BarChart3,
  PieChart as PieChartIcon,
  Clock,
  Activity,
  Sun,
  Settings,
  Download,
  Loader2,
  AlertCircle,
  Sparkles,
  Coins,
  BatteryCharging,
  ArrowDownRight,
  Layers,
  ArrowRight,
  HelpCircle,
  Gauge,
  Battery,
  ExternalLink,
  Maximize2,
  QrCode,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  LabelList,
} from "recharts";

import StrategyConfigModal from "./StrategyConfigModal";
import StrategyRunConfigPage from "./StrategyRunConfigPage";
import { MonthlyStrategyDayConfig } from "./StrategySimulationConfigPage";
import { type Lifecycle } from "./BusinessReportPage";
import { AI_GAIN, fmt as fmtNum } from "./tianyingReportData";
import TianyingSimReportBody from "./TianyingSimReportBody";
import CurtailmentValueAdd from "./CurtailmentValueAdd";
import { curtailmentTotalSaved, curtailmentTotalEnergy } from "./curtailmentData";
import { ABNORMAL_COLOR, findAbnormalDay } from "./abnormalDayData";

const COLORS = ["var(--ds-info)", "var(--ds-primary)", "var(--ds-warning)", "var(--ds-danger)", "var(--ds-secondary)"];

const dailyRevenueData = Array.from({ length: 31 }, (_, i) => {
  const base = Math.round(3000 + Math.random() * 1000);
  const hasAi = (i + 1) % 6 !== 0; // Predictable non-AI days (e.g. days 6, 12, 18, 24, 30)
  const aiBoost = hasAi ? Math.round(base * (0.25 + Math.random() * 0.15)) : 0;
  return {
    day: `${i + 1}日`,
    hasAi: hasAi,
    // When AI is active: show "基础策略收益" (base) and "AI 提升收益" (aiBoost)
    baseRevenue: hasAi ? base : null,
    aiBoost: hasAi ? aiBoost : null,
    // When AI is inactive: show only "实际收益" (base)
    actualRevenue: !hasAi ? base : null,
    totalActual: base + aiBoost,
  };
});

const dailyPvConsumptionData = Array.from({ length: 31 }, (_, i) => {
  const traditional = 70 + Math.random() * 15; // 70-85%
  const hasAi = dailyRevenueData[i].hasAi;
  const aiBoost = hasAi ? parseFloat((Math.random() * 8 + 5).toFixed(1)) : 0;
  return {
    day: `${i + 1}日`,
    hasAi: hasAi,
    // When AI is active: show "基础策略消纳率" and "AI 策略提升率"
    basePv: hasAi ? parseFloat(traditional.toFixed(1)) : null,
    aiPvBoost: hasAi ? aiBoost : null,
    // When AI is inactive: show only "实际消纳率"
    actualPv: !hasAi ? parseFloat(traditional.toFixed(1)) : null,
    totalPv: parseFloat((traditional + aiBoost).toFixed(1)),
  };
});

const dailyEssBatteryData = Array.from({ length: 31 }, (_, i) => {
  const baseCharge = Math.round(500 + Math.random() * 200); // 500-700
  const baseDischarge = Math.round(baseCharge * 0.95);
  const hasAi = dailyRevenueData[i].hasAi;

  const aiCharge = hasAi ? Math.round(baseCharge + 120 + Math.random() * 80) : baseCharge;
  const aiDischarge = Math.round(aiCharge * 0.95);

  return {
    day: `${i + 1}日`,
    hasAi: hasAi,
    // When AI is active: split into baseline and AI boost
    baseDischarge: hasAi ? baseDischarge : null,
    aiDischargeBoost: hasAi ? (aiDischarge - baseDischarge) : null,
    baseCharge: hasAi ? -baseCharge : null,
    aiChargeBoost: hasAi ? -(aiCharge - baseCharge) : null,
    // When AI is inactive: actual values
    actualDischarge: !hasAi ? baseDischarge : null,
    actualCharge: !hasAi ? -baseCharge : null,
  };
});

const CustomXAxisTick = (props: any) => {
  const { x, y, payload } = props;
  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dy={14}
        textAnchor="middle"
        fill="var(--ds-text-secondary)"
        className="text-ds-caption"
        style={{ fontWeight: "500" }}
      >
        {payload.value}
      </text>
    </g>
  );
};

export interface StrategyReportPageProps {
  /** 客户生命周期：未开通 / 正式运行 */
  lifecycle: Lifecycle;
  /** 未开通 → 正式运行（扫码由顾问开通） */
  onActivate: () => void;
  /** 打开《天盈 AI 仿真报告》弹窗 */
  onOpenSimReport: () => void;
}

const StrategyReportPage: React.FC<StrategyReportPageProps> = ({
  lifecycle,
  onActivate,
  onOpenSimReport,
}) => {
  const [selectedMonth, setSelectedMonth] = useState("2026-07");
  const [selectedDay, setSelectedDay] = useState<string | null>("15日");
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [isConfigSubpageOpen, setIsConfigSubpageOpen] = useState(false);
  const [showSimulationToast, setShowSimulationToast] = useState(false);

  /**
   * tab 切换：策略运行报告 / 增值特性（限电止损专项）。
   * 增值特性是面向已开通客户的付费增强能力，单独成 tab。
   */
  const [activeTab, setActiveTab] = useState<'report' | 'valueadd'>('report');

  const [simulationSchedule, setSimulationSchedule] = useState<Record<number, MonthlyStrategyDayConfig> | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Hover states for interactive difference markers on mouseover
  const [hoveredRevenueIndex, setHoveredRevenueIndex] = useState<number | null>(null);
  const [hoveredPvIndex, setHoveredPvIndex] = useState<number | null>(null);
  const [hoveredEssIndex, setHoveredEssIndex] = useState<number | null>(null);
  const [hoveredPriceIndex, setHoveredPriceIndex] = useState<number | null>(null);

  // Helper: check if a specific day is simulated with an AI strategy (true => dashed grid, false => solid)
  const isDaySimulatedWithAi = (dayNum: number): boolean => {
    if (simulationSchedule && simulationSchedule[dayNum]) {
      const cfg = simulationSchedule[dayNum];
      return cfg.templateId ? cfg.templateId.startsWith("tpl_ai_") : false;
    }
    return false;
  };

  // SVG Pattern Definitions for Dashed Grid textures on AI simulated bars (Original Distinct Color Palette)
  const AiSimChartDefs = () => (
    <defs>
      {/* Emerald Green Pattern for Actual AI Optimized */}
      <pattern id="aiSimGridPatternEmerald" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--ds-primary)" fillOpacity="0.25" />
        <path d="M 0 0 L 6 6 M 6 0 L 0 6" stroke="var(--ds-primary-hover)" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
      </pattern>

      {/* Blue Dashed Grid Pattern for Simulated baseline */}
      <pattern id="aiSimGridPatternBlue" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--ds-info)" fillOpacity="0.25" />
        <path d="M 0 0 L 6 6 M 6 0 L 0 6" stroke="var(--ds-info)" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
      </pattern>

      {/* Amber Gold Pattern for Simulated PV */}
      <pattern id="aiSimGridPatternAmber" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--ds-warning)" fillOpacity="0.25" />
        <path d="M 0 0 L 6 6 M 6 0 L 0 6" stroke="var(--ds-warning-text)" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
      </pattern>

      {/* Orange Pattern for Simulated ESS Discharge */}
      <pattern id="aiSimGridPatternOrange" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--ds-chart-3)" fillOpacity="0.25" />
        <path d="M 0 0 L 6 6 M 6 0 L 0 6" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
      </pattern>

      {/* Dark Emerald Pattern for ESS Charge */}
      <pattern id="aiSimGridPatternDarkEmerald" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="var(--ds-primary-hover)" fillOpacity="0.25" />
        <path d="M 0 0 L 6 6 M 6 0 L 0 6" stroke="#047857" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
      </pattern>
    </defs>
  );

  // 1. Dynamic tick renderer that marks dates running AI with a clean accent without clutter
  const DynamicXAxisTick = (props: any) => {
    const { x, y, payload } = props;
    const dayIndex = parseInt(payload.value) - 1;
    const dayData = dailyRevenueData[dayIndex];
    const dayNum = parseInt(payload.value);
    
    // Determine whether this day has AI active (either actual running or simulated with AI)
    const isAiDay = dayData ? (dayData.hasAi || isDaySimulatedWithAi(dayNum)) : false;
    /** 异常日：日期数字标红 + 右上角叹号，不改变图表本身。全站统一一个标识 */
    const abnormal = findAbnormalDay(selectedMonth, dayNum);

    return (
      <g transform={`translate(${x},${y})`}>
        <text
          x={abnormal ? -3 : 0}
          y={0}
          dy={14}
          textAnchor="middle"
          fill={abnormal ? ABNORMAL_COLOR : isAiDay ? "var(--ds-primary)" : "var(--ds-text-secondary)"}
          fontSize={10}
          fontWeight={abnormal || isAiDay ? "bold" : "normal"}
        >
          {payload.value}
        </text>
        {abnormal && (
          <g transform={`translate(8, 6)`}>
            <circle r={4.5} fill={ABNORMAL_COLOR} stroke="var(--ds-bg-surface)" strokeWidth={1} />
            <text
              x={0}
              y={0}
              dy={3}
              textAnchor="middle"
              fill="var(--ds-bg-surface)"
              fontSize={7}
              fontWeight={900}
            >
              !
            </text>
          </g>
        )}
      </g>
    );
  };

  // Helper to determine simulated strategy name for any given day
  const getSimulatedStrategyName = (dayNum: number, originalHasAi: boolean) => {
    if (simulationSchedule && simulationSchedule[dayNum]) {
      return simulationSchedule[dayNum].templateName;
    }
    if (originalHasAi) {
      return "AI 智能全景协同策略";
    }
    const isWeekendDay = dayNum % 7 === 4 || dayNum % 7 === 5;
    return isWeekendDay ? "七月休息日模版（非AI-一充一放）" : "七月工作日模版（非AI-两充两放）";
  };

  // 2. Comparative Data Mappings for Charts (AI策略 vs 模拟策略)
  const chartRevenueData = dailyRevenueData.map((d, i) => {
    const dayNum = parseInt(d.day);
    const originalBase = d.hasAi ? d.baseRevenue! : d.actualRevenue!;
    const originalBoost = d.hasAi ? d.aiBoost! : 0;
    
    let simulatedRevenue = originalBase;
    let aiRevenue = originalBase;
    let isSimulatedDay = false;
    let hasAi = d.hasAi;

    if (simulationSchedule) {
      if (d.hasAi) {
        isSimulatedDay = false;
        simulatedRevenue = originalBase;
        aiRevenue = originalBase + originalBoost;
        hasAi = true;
      } else {
        isSimulatedDay = true;
        simulatedRevenue = originalBase;
        aiRevenue = isDaySimulatedWithAi(dayNum) 
          ? (originalBase + Math.round(originalBase * 0.32))
          : originalBase;
        hasAi = isDaySimulatedWithAi(dayNum);
      }
    } else {
      isSimulatedDay = false;
      simulatedRevenue = originalBase;
      aiRevenue = d.hasAi ? (originalBase + originalBoost) : originalBase;
      hasAi = d.hasAi;
    }

    const diffRevenue = aiRevenue - simulatedRevenue;
    const diffPercent = simulatedRevenue > 0 ? ((diffRevenue / simulatedRevenue) * 100).toFixed(1) : "0.0";
    const strategyName = getSimulatedStrategyName(dayNum, d.hasAi);

    return {
      day: d.day,
      simulatedRevenue,
      aiRevenue,
      diffRevenue,
      diffPercent,
      isSimulatedDay,
      hasAi,
      strategyName,
    };
  });

  const chartPvData = dailyPvConsumptionData.map((d, i) => {
    const dayNum = parseInt(d.day);
    const originalBase = d.hasAi ? d.basePv! : d.actualPv!;
    const originalBoost = d.hasAi ? d.aiPvBoost! : 0;

    let simulatedPv = originalBase;
    let aiPv = originalBase;
    let isSimulatedDay = false;
    let hasAi = d.hasAi;

    if (simulationSchedule) {
      if (d.hasAi) {
        isSimulatedDay = false;
        simulatedPv = originalBase;
        aiPv = parseFloat((originalBase + originalBoost).toFixed(1));
        hasAi = true;
      } else {
        const stableBoost = parseFloat(((i % 4 + 7) + Math.sin(i) * 0.5).toFixed(1));
        isSimulatedDay = true;
        simulatedPv = originalBase;
        aiPv = isDaySimulatedWithAi(dayNum) 
          ? parseFloat((originalBase + stableBoost).toFixed(1))
          : originalBase;
        hasAi = isDaySimulatedWithAi(dayNum);
      }
    } else {
      isSimulatedDay = false;
      simulatedPv = originalBase;
      aiPv = d.hasAi ? parseFloat((originalBase + originalBoost).toFixed(1)) : originalBase;
      hasAi = d.hasAi;
    }

    const diffPv = parseFloat((aiPv - simulatedPv).toFixed(1));
    const diffPercent = simulatedPv > 0 ? ((diffPv / simulatedPv) * 100).toFixed(1) : "0.0";
    const strategyName = getSimulatedStrategyName(dayNum, d.hasAi);

    return {
      day: d.day,
      simulatedPv,
      aiPv,
      diffPv,
      diffPercent,
      isSimulatedDay,
      hasAi,
      strategyName,
    };
  });

  const chartEssData = dailyEssBatteryData.map((d, i) => {
    const dayNum = parseInt(d.day);
    const originalDischarge = Math.abs(d.hasAi ? d.baseDischarge! : d.actualDischarge!);
    const originalDischargeBoost = d.hasAi && d.aiDischargeBoost ? d.aiDischargeBoost : 0;
    const originalCharge = Math.abs(d.hasAi ? d.baseCharge! : d.actualCharge!);
    const originalChargeBoost = d.hasAi && d.aiChargeBoost ? Math.abs(d.aiChargeBoost) : 0;

    let simulatedDischarge = originalDischarge;
    let aiDischarge = originalDischarge;
    let simulatedCharge = -originalCharge;
    let aiCharge = -originalCharge;
    let isSimulatedDay = false;
    let hasAi = d.hasAi;

    if (simulationSchedule) {
      if (d.hasAi) {
        isSimulatedDay = false;
        simulatedDischarge = originalDischarge;
        aiDischarge = originalDischarge + originalDischargeBoost;
        simulatedCharge = -originalCharge;
        aiCharge = -(originalCharge + originalChargeBoost);
        hasAi = true;
      } else {
        isSimulatedDay = true;
        simulatedDischarge = originalDischarge;
        simulatedCharge = -originalCharge;
        aiDischarge = isDaySimulatedWithAi(dayNum) 
          ? (originalDischarge + Math.round(originalDischarge * 0.18))
          : originalDischarge;
        aiCharge = isDaySimulatedWithAi(dayNum)
          ? -(originalCharge + Math.round(originalCharge * 0.22))
          : -originalCharge;
        hasAi = isDaySimulatedWithAi(dayNum);
      }
    } else {
      isSimulatedDay = false;
      simulatedDischarge = originalDischarge;
      aiDischarge = d.hasAi ? (originalDischarge + originalDischargeBoost) : originalDischarge;
      simulatedCharge = -originalCharge;
      aiCharge = d.hasAi ? -(originalCharge + originalChargeBoost) : -originalCharge;
      hasAi = d.hasAi;
    }

    const diffDischarge = aiDischarge - simulatedDischarge;
    const diffCharge = Math.abs(aiCharge) - Math.abs(simulatedCharge);
    const strategyName = getSimulatedStrategyName(dayNum, d.hasAi);

    // 储能利用率计算 (%)
    const simulatedUtilRate = parseFloat(Math.min(98.5, Math.max(38.0, (simulatedDischarge / 750) * 100)).toFixed(1));
    const aiUtilRate = parseFloat(Math.min(99.5, Math.max(48.0, (aiDischarge / 750) * 100)).toFixed(1));
    const diffUtilRate = parseFloat((aiUtilRate - simulatedUtilRate).toFixed(1));

    return {
      day: d.day,
      simulatedDischarge,
      aiDischarge,
      simulatedCharge,
      aiCharge,
      diffDischarge,
      diffCharge,
      simulatedUtilRate,
      aiUtilRate,
      diffUtilRate,
      isSimulatedDay,
      hasAi,
      strategyName,
    };
  });

  // 4. Daily ESS Charging Cost & Discharging Price dataset for Charts
  const chartEssPriceData = Array.from({ length: 31 }, (_, i) => {
    const dayNum = i + 1;
    const dRev = dailyRevenueData[i];
    const originalHasAi = dRev ? dRev.hasAi : false;
    
    // 模拟基准策略价格 (常规模板定时充放电)
    // 基准充电成本：0.370 ~ 0.410 元/kWh；基准放电均价：0.830 ~ 0.865 元/kWh
    const baseChargePrice = parseFloat((0.382 + Math.sin(i * 0.7) * 0.022).toFixed(3));
    const baseDischargePrice = parseFloat((0.842 + Math.cos(i * 0.5) * 0.026).toFixed(3));
    
    let simulatedChargePrice = baseChargePrice;
    let simulatedDischargePrice = baseDischargePrice;
    let aiChargePrice = baseChargePrice;
    let aiDischargePrice = baseDischargePrice;
    let isSimulatedDay = false;
    let hasAi = originalHasAi;

    if (simulationSchedule) {
      if (originalHasAi) {
        isSimulatedDay = false;
        simulatedChargePrice = baseChargePrice;
        simulatedDischargePrice = baseDischargePrice;
        // AI 智能全景协同：深谷/光伏入储深度优化，充电均价降低至 0.310 ~ 0.335
        aiChargePrice = parseFloat((0.315 + Math.sin(i * 0.9) * 0.016).toFixed(3));
        // 尖峰/高峰极致捕捉，放电均价提升至 0.915 ~ 0.945
        aiDischargePrice = parseFloat((0.926 + Math.cos(i * 0.8) * 0.020).toFixed(3));
        hasAi = true;
      } else {
        isSimulatedDay = true;
        simulatedChargePrice = baseChargePrice;
        simulatedDischargePrice = baseDischargePrice;
        const isSimAi = isDaySimulatedWithAi(dayNum);
        hasAi = isSimAi;
        if (isSimAi) {
          aiChargePrice = parseFloat((0.312 + Math.sin(i * 0.9) * 0.014).toFixed(3));
          aiDischargePrice = parseFloat((0.928 + Math.cos(i * 0.8) * 0.018).toFixed(3));
        } else {
          aiChargePrice = baseChargePrice;
          aiDischargePrice = baseDischargePrice;
        }
      }
    } else {
      isSimulatedDay = false;
      simulatedChargePrice = baseChargePrice;
      simulatedDischargePrice = baseDischargePrice;
      if (originalHasAi) {
        aiChargePrice = parseFloat((0.320 + Math.sin(i * 0.9) * 0.016).toFixed(3));
        aiDischargePrice = parseFloat((0.918 + Math.cos(i * 0.8) * 0.020).toFixed(3));
      } else {
        aiChargePrice = baseChargePrice;
        aiDischargePrice = baseDischargePrice;
      }
      hasAi = originalHasAi;
    }

    // 充放价差 (度电利差)
    const actualSpread = parseFloat((aiDischargePrice - aiChargePrice).toFixed(3));
    const simulatedSpread = parseFloat((simulatedDischargePrice - simulatedChargePrice).toFixed(3));
    const diffSpread = parseFloat((actualSpread - simulatedSpread).toFixed(3));
    const diffSpreadPercent = parseFloat(((diffSpread / simulatedSpread) * 100).toFixed(1));
    const strategyName = getSimulatedStrategyName(dayNum, originalHasAi);

    return {
      day: `${dayNum}日`,
      dayNum,
      simulatedChargePrice,
      simulatedDischargePrice,
      aiChargePrice,
      aiDischargePrice,
      simulatedSpread,
      actualSpread,
      diffSpread,
      diffSpreadPercent,
      isSimulatedDay,
      hasAi,
      strategyName,
    };
  });

  const maxEssVal = Math.max(
    ...chartEssData.map((d) =>
      Math.max(
        d.aiDischarge,
        d.simulatedDischarge,
        Math.abs(d.aiCharge),
        Math.abs(d.simulatedCharge)
      )
    ),
    800
  );
  const essYLimit = Math.ceil((maxEssVal * 1.25) / 100) * 100;
  const essYDomain = [-essYLimit, essYLimit];

  // Delta Difference Label Renderers (仅在鼠标悬浮/Hover时展示差值徽章)
  const renderRevenueDiffLabel = (props: any) => {
    const { x, y, width, index } = props;
    if (hoveredRevenueIndex !== index) return null;
    const item = chartRevenueData[index];
    if (!item) return null;
    const diff = item.diffRevenue;
    if (diff === 0) return null;
    
    const isPositive = diff > 0;
    const text = isPositive 
      ? `+¥${diff >= 1000 ? (diff / 1000).toFixed(1) + 'k' : diff}`
      : `-¥${Math.abs(diff) >= 1000 ? (Math.abs(diff) / 1000).toFixed(1) + 'k' : Math.abs(diff)}`;

    return (
      <g transform={`translate(${x + width / 2}, ${Math.max(12, y - 8)})`} className="animate-in fade-in zoom-in-90 duration-150 pointer-events-none">
        <rect 
          x={-22} 
          y={-12} 
          width={44} 
          height={14} 
          rx={4} 
          fill="var(--ds-primary)" 
          stroke="var(--ds-border-subtle)" 
          strokeWidth={1.5} 
          className="drop-shadow-ds-2"
        />
        <text
          textAnchor="middle"
          y={-2}
          fill="var(--ds-bg-surface)"
          fontSize={8.5}
          fontWeight="bold"
        >
          {text}
        </text>
      </g>
    );
  };

  const renderPvDiffLabel = (props: any) => {
    const { x, y, width, index } = props;
    if (hoveredPvIndex !== index) return null;
    const item = chartPvData[index];
    if (!item) return null;
    const diff = item.diffPv;
    if (diff === 0) return null;

    return (
      <g transform={`translate(${x + width / 2}, ${Math.max(12, y - 8)})`} className="animate-in fade-in zoom-in-90 duration-150 pointer-events-none">
        <rect 
          x={-18} 
          y={-12} 
          width={36} 
          height={14} 
          rx={4} 
          fill="var(--ds-primary)" 
          stroke="var(--ds-border-subtle)" 
          strokeWidth={1.5} 
          className="drop-shadow-ds-2"
        />
        <text
          textAnchor="middle"
          y={-2}
          fill="var(--ds-bg-surface)"
          fontSize={8.5}
          fontWeight="bold"
        >
          {`+${diff}%`}
        </text>
      </g>
    );
  };

  const renderEssDischargeDiffLabel = (props: any) => {
    const { x, y, width, index } = props;
    if (hoveredEssIndex !== index) return null;
    const item = chartEssData[index];
    if (!item) return null;
    const diff = item.diffDischarge;
    if (diff <= 0) return null;

    return (
      <g transform={`translate(${x + width / 2}, ${Math.max(12, y - 8)})`} className="animate-in fade-in zoom-in-90 duration-150 pointer-events-none">
        <rect 
          x={-24} 
          y={-12} 
          width={48} 
          height={14} 
          rx={4} 
          fill="var(--ds-primary)" 
          stroke="var(--ds-border-subtle)" 
          strokeWidth={1.5} 
          className="drop-shadow-ds-2"
        />
        <text
          textAnchor="middle"
          y={-2}
          fill="var(--ds-bg-surface)"
          fontSize={8.5}
          fontWeight="bold"
        >
          {`+${diff} kWh`}
        </text>
      </g>
    );
  };

  const renderEssChargeDiffLabel = (props: any) => {
    const { x, y, height, width, index } = props;
    if (hoveredEssIndex !== index) return null;
    const item = chartEssData[index];
    if (!item) return null;
    const diff = item.diffCharge;
    if (diff <= 0) return null;

    return (
      <g transform={`translate(${x + width / 2}, ${y + height + 8})`} className="animate-in fade-in zoom-in-90 duration-150 pointer-events-none">
        <rect 
          x={-24} 
          y={-2} 
          width={48} 
          height={14} 
          rx={4} 
          fill="var(--ds-primary-hover)" 
          stroke="var(--ds-border-subtle)" 
          strokeWidth={1.5} 
          className="drop-shadow-ds-2"
        />
        <text
          textAnchor="middle"
          y={8}
          fill="var(--ds-bg-surface)"
          fontSize={8.5}
          fontWeight="bold"
        >
          {`+${diff} kWh`}
        </text>
      </g>
    );
  };

  const renderPriceSpreadDiffLabel = (props: any) => {
    const { x, y, width, index } = props;
    if (hoveredPriceIndex !== index) return null;
    const item = chartEssPriceData[index];
    if (!item) return null;
    const diff = item.diffSpread;
    if (diff <= 0) return null;

    return (
      <g transform={`translate(${x + width / 2}, ${Math.max(12, y - 8)})`} className="animate-in fade-in zoom-in-90 duration-150 pointer-events-none">
        <rect 
          x={-28} 
          y={-12} 
          width={56} 
          height={14} 
          rx={4} 
          fill="var(--ds-secondary)" 
          stroke="var(--ds-border-subtle)" 
          strokeWidth={1.5} 
          className="drop-shadow-ds-2"
        />
        <text
          textAnchor="middle"
          y={-2}
          fill="var(--ds-bg-surface)"
          fontSize={8.5}
          fontWeight="bold"
        >
          {`+¥${diff.toFixed(3)}`}
        </text>
      </g>
    );
  };

  if (isConfigSubpageOpen) {
    return (
      <StrategyRunConfigPage
        onBack={() => setIsConfigSubpageOpen(false)}
        onSaveAndSimulate={(schedule) => {
          setIsConfigSubpageOpen(false);
          setIsAnalyzing(true);
          setSimulationSchedule(schedule);
          setShowSimulationToast(true);
          setTimeout(() => {
            setIsAnalyzing(false);
          }, 1000);
          setTimeout(() => {
            setShowSimulationToast(false);
          }, 4500);
        }}
        initialMonth={selectedMonth}
      />
    );
  }

  return (
    <div className="p-4 sm:p-6 h-full overflow-y-auto bg-[var(--ds-bg-subtle)] space-y-4 sm:space-y-6 flex flex-col">
      {/* Simulation update toast notification */}
      {showSimulationToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[var(--ds-bg-elevated)]/95 text-white px-5 py-3 rounded-ds-card shadow-ds-2 flex items-center gap-3 text-ds-secondary font-semibold border border-[var(--ds-text-primary)] animate-in fade-in slide-in-from-bottom-5 backdrop-blur-xs">
          <div className="w-2.5 h-2.5 rounded-ds-pill bg-[var(--ds-primary)] animate-ping shrink-0" />
          <span>月度基准策略排程已应用，全月 31 天多基准对比收益与指标已重新完成算法回测！</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between bg-ds-surface px-6 py-4 rounded-ds-card shadow-[0_2px_8px_rgba(26,42,58,0.06)] border border-[var(--ds-bg-subtle)] gap-4 shrink-0">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-ds-display font-semibold text-[var(--ds-text-primary)] tracking-tight">
            策略运行报告
          </h1>

          {/* 生命周期状态不在此处展示：AI 状态统一由正文顶部条承担，
              否则「剩余 12 天」这类数字会在页头与顶部条各出现一次 */}
          <div className="flex items-center gap-2 border border-[var(--ds-bg-subtle)] bg-ds-surface rounded-ds-control px-3 py-1.5 shadow-ds-1">
            <Calendar className="w-4 h-4 text-[var(--ds-text-secondary)]" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-ds-h3 font-medium outline-none text-[var(--ds-text-primary)] w-28 cursor-pointer"
            />
          </div>

          {/* AI 策略运行时长占比展示 */}
          <div className="flex items-center gap-1.5 border border-[var(--ds-bg-subtle)] bg-ds-surface rounded-ds-control px-3 py-1.5 shadow-ds-1 text-ds-secondary">
            <Clock className="w-3.5 h-3.5 text-[var(--ds-text-secondary)]" />
            <span className="text-[var(--ds-text-secondary)] font-medium">AI运行时长:</span>
            <span className="font-semibold text-[var(--ds-text-primary)]">{simulationSchedule ? "100%" : "83.52%"}</span>
            <span className="text-[var(--ds-text-secondary)] font-medium text-ds-caption">({simulationSchedule ? "720.0" : "431.41"}h)</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2.5">
          <button 
            onClick={() => setIsConfigSubpageOpen(true)}
            disabled={isAnalyzing}
            className={`flex items-center gap-1.5 px-4 py-1.5 text-ds-h3 font-semibold rounded-ds-control transition-all shadow-ds-1 ${
              isAnalyzing 
                ? "bg-[var(--ds-primary)]/70 text-white cursor-not-allowed opacity-90" 
                : "bg-[var(--ds-primary)] hover:bg-[#2C7A6E] text-white cursor-pointer"
            }`}
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                正在进行模拟...
              </>
            ) : (
              <>
                <Settings className="w-4 h-4" />
                策略配置
              </>
            )}
          </button>
        </div>
      </div>

      {/* 生命周期专属模块：未开通态挂一条引导，已开通直接进正文 */}
      {lifecycle === 'presale' && (
        <div className="rounded-ds-card border border-[#E3E8EE] bg-ds-surface px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-[var(--ds-primary-text)] mt-0.5 shrink-0" />
            <div>
              <div className="text-ds-body font-semibold text-[var(--ds-text-primary)]">尚未开通 AI 智能调度</div>
              <p className="text-ds-caption text-[var(--ds-text-secondary)] mt-0.5 leading-relaxed">
                下方为《天盈 AI 站点策略&收益体检报告》的体检结果。开通后，本报告将自动切换为
                「实测 AI 轨迹 vs 后台基线仿真」的双轨迹口径。
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={onOpenSimReport}
              variant="tertiary" size="sm"
            >
              查看体检报告
            </Button>
            <Button
              onClick={onActivate}
              variant="primary" size="sm" className="flex items-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5" />
              扫码开通
            </Button>
          </div>
        </div>
      )}

      {/* 正式态不挂状态条：直接进正文核心指标，与「经营分析报告 · AI 策略数据」同口径 */}

      {/* CORE STATS & ASSOCIATIVE VALUE DRIVERS DASHBOARD */}
      {/* 未开通状态：报告主体替换为《天盈 AI 仿真报告》正文，不做遮罩，末尾引导开通 */}
      {lifecycle === 'presale' ? (
        <TianyingSimReportBody showActivateHint onActivate={onActivate} />
      ) : (
        <>
          {/* tab 栏：增值特性单独成 tab，并在标签上直接标出本月收益 */}
          <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-[0_2px_8px_rgba(26,42,58,0.06)] px-5 pt-3 shrink-0">
            <div className="flex items-center gap-8">
              <button
                onClick={() => setActiveTab('report')}
                className={`pb-2.5 text-ds-h3 font-medium transition-colors relative ${
                  activeTab === 'report'
                    ? 'text-[var(--ds-text-primary)] font-semibold after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[var(--ds-primary)]'
                    : 'text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]'
                }`}
              >
                策略运行报告
              </button>

              <button
                onClick={() => setActiveTab('valueadd')}
                className={`pb-2.5 text-ds-h3 font-medium transition-colors relative flex items-center gap-2 ${
                  activeTab === 'valueadd'
                    ? 'text-[#B45309] font-semibold after:content-[""] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-[var(--ds-warning-text)]'
                    : 'text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--ds-warning-text)]" />
                  增值特性
                </span>
                {/* 金色增值角标 + 本月收益，制造点击欲望 */}
                <span className="px-1.5 py-0.5 rounded-ds-tag bg-gradient-to-r from-[#FEF3C7] to-[#FDE68A] text-[#B45309] text-ds-caption font-semibold border border-[#FDE68A]">
                  增值
                </span>
                <span className="px-2 py-0.5 rounded-ds-pill bg-[#FFF7ED] text-[#C2410C] text-ds-caption font-semibold font-mono border border-[#FED7AA]">
                  本月 +¥{curtailmentTotalSaved.toLocaleString()}
                </span>
              </button>
            </div>
          </div>

          {activeTab === 'report' ? (
            <>
      {(() => {
        // 1. 实际运行AI日统计
        const actualAiList = dailyRevenueData.filter((d) => d.hasAi);
        const actualAiDays = actualAiList.length; // 26 天
        const actualAiTotalRev = actualAiList.reduce((sum, d) => sum + (d.baseRevenue! + d.aiBoost!), 0); // 实际总收益
        const actualAiAvgRev = actualAiDays > 0 ? Math.round(actualAiTotalRev / actualAiDays) : 0; // 平均日收益
        const actualAiLossIfBase = actualAiList.reduce((sum, d) => sum + d.aiBoost!, 0); // 运行ai日已为电站多赚

        // 2. 当月模拟排程统计
        const scheduledAiDaysCount = simulationSchedule
          ? Object.keys(simulationSchedule).filter((k) => isDaySimulatedWithAi(parseInt(k))).length
          : actualAiDays;
        const currentAiDays = simulationSchedule ? scheduledAiDaysCount : actualAiDays;

        // 收益动态核算
        const currentAiTotalRev = simulationSchedule
          ? chartRevenueData.filter((d) => d.hasAi).reduce((sum, d) => sum + d.aiRevenue, 0)
          : actualAiTotalRev;
        const currentAiAvgRev = currentAiDays > 0 ? Math.round(currentAiTotalRev / currentAiDays) : 0;

        // 关联核心指标数据计算
        // 0) 光伏电量基础指标 (AI运行期总量) — 基准值按徽章增幅反推，保证口径一致
        const pvGenerationTotal = simulationSchedule ? 3.82 : 3.74;   // 光伏发电量 (万kWh)
        const pvGridExportTotal = simulationSchedule ? 0.46 : 0.52;   // 光伏上网电量 (万kWh)
        const pvGenerationBaseline = simulationSchedule ? "3.74" : "3.66"; // 基准发电量
        const pvGridExportBaseline = simulationSchedule ? "0.52" : "0.59"; // 基准上网电量
        // 1) 光伏消纳率
        const pvConsumptionRate = simulationSchedule ? 98.2 : 96.8;
        // 2) 光伏入储电量 — 补充基准值 (与 +24.6% 口径一致)
        const pvToStorageTotal = simulationSchedule ? "1.45" : "1.18";
        const pvToStorageBaseline = simulationSchedule ? "1.16" : "0.95"; // 基准入储电量
        const pvToStorageDailyAvg = simulationSchedule ? 468.2 : 453.8;
        // 3) 储能充电成本与放电价格 (以及对比基准提升)
        const chargeCostAvg = simulationSchedule ? 0.310 : 0.312;
        const baselineChargeCostAvg = 0.358;
        const chargeCostDiff = (baselineChargeCostAvg - chargeCostAvg).toFixed(3); // 降低 0.046
        const chargeCostDiffPct = (((baselineChargeCostAvg - chargeCostAvg) / baselineChargeCostAvg) * 100).toFixed(1); // 12.8%

        const dischargePriceAvg = simulationSchedule ? 0.932 : 0.925;
        const baselineDischargePriceAvg = 0.867;
        const dischargePriceDiff = (dischargePriceAvg - baselineDischargePriceAvg).toFixed(3); // 提升 0.058
        const dischargePriceDiffPct = (((dischargePriceAvg - baselineDischargePriceAvg) / baselineDischargePriceAvg) * 100).toFixed(1); // 6.7%

        const priceSpread = (dischargePriceAvg - chargeCostAvg).toFixed(3);
        const baselinePriceSpread = (baselineDischargePriceAvg - baselineChargeCostAvg).toFixed(3);
        const spreadGain = (parseFloat(priceSpread) - parseFloat(baselinePriceSpread)).toFixed(3); // +0.104
        
        // 4) 综合度电成本与降本减亏金额
        const avgUnitCost = simulationSchedule ? 0.382 : 0.386; // 元/kWh
        const baselineAvgUnitCost = 0.458; // 元/kWh
        const unitCostReduced = (baselineAvgUnitCost - avgUnitCost).toFixed(3); // 0.072 元/kWh
        const unitCostReducedPct = (((baselineAvgUnitCost - avgUnitCost) / baselineAvgUnitCost) * 100).toFixed(1); // 15.7%
        const totalCostSavings = simulationSchedule ? 15200 : 14260; // 降低金额 (¥1.43万元)
        // 4) 储能综合利用率
        const essUtilRate = simulationSchedule ? 98.2 : 97.2;
        // 5) 储能充放电量 — 补充基准值 (与徽章增幅口径一致)
        const essChargeTotal = simulationSchedule ? "1.82" : "1.62";
        const essDischargeTotal = simulationSchedule ? "1.74" : "1.54";
        const essChargeBaseline = simulationSchedule ? "1.44" : "1.28";   // 基准充电量 (+26.8%)
        const essDischargeBaseline = simulationSchedule ? "1.34" : "1.18"; // 基准放电量 (+30.2%)
        const essThroughputTotal = (parseFloat(essChargeTotal) + parseFloat(essDischargeTotal)).toFixed(2);
        // 6) 限电止损金额与电量
        // 6) 限电止损金额与电量（引用顶层派生值，与增值特性 tab 同源）
        const totalCurtailmentLossSaved = curtailmentTotalSaved;
        const totalCurtailedEnergy = curtailmentTotalEnergy;
        const avgCurtailmentSavedDaily = (totalCurtailmentLossSaved / 31).toFixed(2);

        // 7) 收益两翼多维拆解计算 (严格保证数学对齐: 全月收益 = 光伏收益 + 储能收益)
        // 光伏收益 = 消纳率提升 + 光伏入储电量提升 + 限电止损金额
        // 储能收益 = 储能利用率提升 + 储能充放电量提升
        const pvConsumptionGain = simulationSchedule ? 29560 : 27650; // 消纳率提升收益
        const pvToStorageGain = simulationSchedule ? 23100 : 21410;   // 光伏入储电量提升收益
        const pvCurtailmentGain = totalCurtailmentLossSaved;          // 限电止损金额
        const pvTotalRevenue = pvConsumptionGain + pvToStorageGain + pvCurtailmentGain; // 51200 (模拟 54800)

        const essUtilizationGain = simulationSchedule ? 19600 : 18450;  // 储能利用率提升收益
        const essThroughputGain = simulationSchedule ? 15100 : 14200;   // 储能充放电量提升收益
        const essTotalRevenue = essUtilizationGain + essThroughputGain; // 32650 (模拟 34700)

        const totalOperationalRevenue = pvTotalRevenue + essTotalRevenue; // 83850 (模拟 89500)
        const pvSharePercent = ((pvTotalRevenue / totalOperationalRevenue) * 100).toFixed(1);
        const essSharePercent = ((essTotalRevenue / totalOperationalRevenue) * 100).toFixed(1);
        const aiRunningDays = chartRevenueData.filter(d => d.hasAi).length;

        return (
          <div className="bg-ds-surface rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-[0_2px_8px_rgba(26,42,58,0.06)] p-6 space-y-6 relative overflow-hidden">

            {/* LEVEL 1: 全月综合运行总收益 HUB BANNER */}
            <div className="bg-ds-surface rounded-ds-card p-5 shadow-[0_2px_8px_rgba(26,42,58,0.06)] border border-[var(--ds-bg-subtle)] relative overflow-hidden z-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center relative z-10">
                {/* Left Total Info (5 cols) */}
                <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[var(--ds-bg-subtle)] pb-4 lg:pb-0 lg:pr-5">
                  <div className="flex items-center justify-between text-[var(--ds-text-secondary)] mb-1">
                    <span className="text-ds-secondary font-semibold tracking-wider uppercase flex items-center gap-1.5 text-[var(--ds-text-primary)]">
                      <div className="w-2 h-2 rounded-ds-pill bg-[var(--ds-primary)]" />
                      全月综合运行总收益
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-ds-caption font-semibold px-2 py-0.5 rounded-ds-pill bg-[var(--ds-bg-subtle)] text-[var(--ds-text-secondary)] border border-[var(--ds-bg-subtle)]">
                        当月 31 天
                      </span>
                      <span className="text-ds-caption font-semibold px-2 py-0.5 rounded-ds-pill bg-ds-primary-soft text-ds-primary-text border border-[var(--ds-primary-border)] flex items-center gap-1 shadow-ds-1">
                        <Sparkles className="w-2.5 h-2.5 text-ds-primary-text" />
                        AI 运行 {aiRunningDays} 天
                      </span>
                    </div>
                  </div>
                  <div className="flex items-baseline gap-3 mt-1">
                    <div className="text-3xl sm:text-4xl font-semibold text-[var(--ds-primary-text)] font-sans tracking-tight">
                      {(totalOperationalRevenue / 10000).toFixed(2)}
                      <span className="text-ds-h2 font-semibold text-[var(--ds-text-secondary)] ml-1.5 font-sans">万元</span>
                    </div>
                    <span className="text-ds-secondary font-sans text-[var(--ds-text-secondary)]">
                      (¥{totalOperationalRevenue.toLocaleString()})
                    </span>
                  </div>

                  {/* AI提升收益与综合度电成本指标栏（页头状态条已不重复展示，此处为唯一数据位） */}
                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[var(--ds-bg-subtle)] text-ds-secondary">
                    <div className="bg-[var(--ds-bg-subtle)] rounded-ds-card p-3 border border-[var(--ds-bg-subtle)] hover:border-[#C5CCD6] transition-all">
                      <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium block">AI提升收益</span>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <strong className="text-[var(--ds-text-primary)] font-sans font-semibold text-ds-h2">¥{(totalCostSavings / 10000).toFixed(2)}万</strong>
                        <span className="text-ds-caption text-[var(--ds-primary-text)] bg-[#E6F4F0] px-1.5 py-0.5 rounded-ds-tag font-semibold font-sans">
                          +{unitCostReducedPct}%
                        </span>
                      </div>
                    </div>
                    <div className="bg-[var(--ds-bg-subtle)] rounded-ds-card p-3 border border-[var(--ds-bg-subtle)] hover:border-[#C5CCD6] transition-all">
                      <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium block">综合度电成本</span>
                      <div className="flex items-baseline gap-1.5 mt-1">
                        <strong className="text-[var(--ds-text-primary)] font-sans font-semibold text-ds-h2">¥{avgUnitCost}</strong>
                        <span className="text-ds-caption text-[var(--ds-primary-text)] bg-[#E6F4F0] px-1.5 py-0.5 rounded-ds-tag font-semibold font-sans">
                          -¥{unitCostReduced}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Ratio Visualization (7 cols) */}
                <div className="lg:col-span-7 space-y-3">
                  {/* 金额在上 */}
                  <div className="flex items-center justify-between text-ds-secondary font-semibold">
                    <span className="text-[var(--ds-warning-text)] flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-[var(--ds-warning-text)]" />
                      光伏收益: ¥{(pvTotalRevenue / 10000).toFixed(2)}万元
                    </span>
                    <span className="text-[var(--ds-info-text)] flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-[var(--ds-info-text)]" />
                      储能收益: ¥{(essTotalRevenue / 10000).toFixed(2)}万元
                    </span>
                  </div>

                  {/* Dual Proportional Bar with Sharp Color Distinction: Solar (Amber Gold) vs ESS (Electric Blue) */}
                  <div className="w-full h-3.5 bg-[var(--ds-bg-subtle)] rounded-ds-pill overflow-hidden flex p-0.5 border border-[var(--ds-bg-subtle)]">
                    <div
                      className="h-full bg-[var(--ds-warning)] rounded-l-full transition-all duration-500 shadow-ds-1"
                      style={{ width: `${pvSharePercent}%` }}
                      title={`光伏收益: ${pvSharePercent}%`}
                    />
                    <div
                      className="h-full bg-[var(--ds-info)] rounded-r-full transition-all duration-500 shadow-ds-1"
                      style={{ width: `${essSharePercent}%` }}
                      title={`储能收益: ${essSharePercent}%`}
                    />
                  </div>

                  {/* 比例在下 */}
                  <div className="flex items-center justify-between text-ds-caption text-[var(--ds-text-secondary)]">
                    <span>
                      光伏收益占比 <strong className="text-[#B45309]">{pvSharePercent}%</strong>
                    </span>
                    <span>
                      储能收益占比 <strong className="text-[var(--ds-info-text)]">{essSharePercent}%</strong>
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-ds-caption text-[var(--ds-text-secondary)]">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-ds-pill bg-[var(--ds-warning)]" />
                      AI驱动光伏: 消纳率提升 + 光伏入储提升 + 限电止损
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-ds-pill bg-[var(--ds-info)]" />
                      AI驱动储能: 利用率提升 + 充电量提升 + 放电量提升
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* LEVEL 2: DUAL WINGS DETAILED BREAKDOWN (2 COLUMNS) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 relative z-10">
              
              {/* 1. 光伏收益板块 (暖琥珀金视觉标识) */}
              <div className="bg-ds-surface rounded-ds-card p-5 border border-[var(--ds-bg-subtle)] shadow-[0_2px_8px_rgba(26,42,58,0.06)] hover:shadow-ds-2 transition-all duration-200 flex flex-col justify-between space-y-4">
                {/* Header */}
                <div>
                  <div className="flex items-center justify-between border-b border-[var(--ds-bg-subtle)] pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2 h-5 rounded-ds-pill bg-[var(--ds-warning)]" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] tracking-tight flex items-center gap-1.5">
                            <Sun className="w-4 h-4 text-[var(--ds-warning-text)]" />
                            1. 光伏收益
                          </h3>
                          <span className="px-2 py-0.5 bg-[var(--ds-warning-soft)] text-[#B45309] border border-[#FDE68A] rounded-ds-pill text-ds-caption font-semibold">
                            占比 {pvSharePercent}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-ds-caption text-[var(--ds-text-secondary)] block font-medium">光伏总收益</span>
                      <div className="text-ds-display font-semibold text-[var(--ds-warning-text)] font-sans leading-none mt-0.5">
                        {(pvTotalRevenue / 10000).toFixed(2)}<span className="text-ds-secondary font-semibold text-[var(--ds-text-secondary)] ml-0.5">万元</span>
                      </div>
                    </div>
                  </div>

                  {/* 3 Sub-items Grid */}
                  <div className="space-y-2.5 mt-3.5">
                    {/* 1.1 消纳率提升 — 与小卡片同构：标题+右上徽章 / 主值+基准 */}
                    <div className="bg-[var(--ds-bg-subtle)] p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#FDE68A] transition-all duration-200">
                      <div className="flex items-center justify-between">
                        <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                          消纳率提升
                        </span>
                        <span className="text-ds-caption font-semibold text-[#B45309] bg-[var(--ds-warning-soft)] px-1.5 py-0.5 rounded-ds-tag font-sans">
                          +8.7%
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between mt-1.5">
                        <div className="flex items-baseline gap-1">
                          <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                            {pvConsumptionRate}%
                          </span>
                          <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">消纳率</span>
                        </div>
                        <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 88.1%</span>
                      </div>
                    </div>

                    {/* 1.2~1.4 光伏电量三卡 (发电量 / 上网电量 / 入储电量) — 右上角增幅降幅徽章 + 底部基准值 */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {/* 1.2 光伏发电量 */}
                      <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#FDE68A] transition-all duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                            光伏发电量
                          </span>
                          <span className="text-ds-caption font-semibold text-[#B45309] bg-[var(--ds-warning-soft)] px-1.5 py-0.5 rounded-ds-tag font-sans">
                            +2.1%
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                              {pvGenerationTotal}
                            </span>
                            <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">万kWh</span>
                          </div>
                          <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 {pvGenerationBaseline}万kWh</span>
                        </div>
                      </div>

                      {/* 1.3 光伏上网电量 */}
                      <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#FDE68A] transition-all duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                            光伏上网电量
                          </span>
                          <span className="text-ds-caption font-semibold text-[#B45309] bg-[var(--ds-warning-soft)] px-1.5 py-0.5 rounded-ds-tag font-sans">
                            -11.5%
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                              {pvGridExportTotal}
                            </span>
                            <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">万kWh</span>
                          </div>
                          <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 {pvGridExportBaseline}万kWh</span>
                        </div>
                      </div>

                      {/* 1.4 光伏入储电量 */}
                      <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#FDE68A] transition-all duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                            光伏入储电量
                          </span>
                          <span className="text-ds-caption font-semibold text-[#B45309] bg-[var(--ds-warning-soft)] px-1.5 py-0.5 rounded-ds-tag font-sans">
                            +24.6%
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                              {pvToStorageTotal}
                            </span>
                            <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">万kWh</span>
                          </div>
                          <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 {pvToStorageBaseline}万kWh</span>
                        </div>
                      </div>
                    </div>

                    {/* 1.5 限电止损 (主指标为止损电量，右上角为止损金额徽章，徽章下为日均减亏) */}
                    <div className="bg-[var(--ds-bg-subtle)] p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#FDE68A] transition-all duration-200">
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                            限电止损
                          </span>
                          <div className="flex items-baseline gap-1 mt-1">
                            <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                              {totalCurtailedEnergy.toFixed(1)}
                            </span>
                            <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">kWh 止损电量</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-ds-caption font-semibold text-[var(--ds-warning-text)] bg-[var(--ds-warning-soft)] px-1.5 py-0.5 rounded-ds-tag font-sans">
                            +¥{pvCurtailmentGain.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <span className="text-ds-caption text-[var(--ds-text-secondary)]">日均减亏 +¥{avgCurtailmentSavedDaily}/天</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subtotal Footer */}
                <div className="border-t border-[var(--ds-bg-subtle)] pt-3 flex items-center justify-between text-ds-secondary text-[var(--ds-text-secondary)]">
                  <span>AI驱动光伏：消纳率 · 入储量 · 限电止损</span>
                  <span className="text-[var(--ds-warning-text)] font-semibold font-sans">
                    当月光伏收益: ¥{pvTotalRevenue.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* 2. 储能收益板块 (科技电能蓝视觉标识) */}
              <div className="bg-ds-surface rounded-ds-card p-5 border border-[var(--ds-bg-subtle)] shadow-[0_2px_8px_rgba(26,42,58,0.06)] hover:shadow-ds-2 transition-all duration-200 flex flex-col justify-between space-y-4">
                {/* Header */}
                <div>
                  <div className="flex items-center justify-between border-b border-[var(--ds-bg-subtle)] pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2 h-5 rounded-ds-pill bg-[var(--ds-info)]" />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] tracking-tight flex items-center gap-1.5">
                            <Zap className="w-4 h-4 text-[var(--ds-info-text)]" />
                            2. 储能收益
                          </h3>
                          <span className="px-2 py-0.5 bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] rounded-ds-pill text-ds-caption font-semibold">
                            占比 {essSharePercent}%
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-ds-caption text-[var(--ds-text-secondary)] block font-medium">储能总收益</span>
                      <div className="text-ds-display font-semibold text-[var(--ds-info-text)] font-sans leading-none mt-0.5">
                        {(essTotalRevenue / 10000).toFixed(2)}<span className="text-ds-secondary font-semibold text-[var(--ds-text-secondary)] ml-0.5">万元</span>
                      </div>
                    </div>
                  </div>

                  {/* 2 Sub-items Grid */}
                  <div className="space-y-2.5 mt-3.5">
                    {/* 2.1 储能利用率提升 — 与小卡片同构：标题+右上徽章 / 主值+基准 */}
                    <div className="bg-[var(--ds-bg-subtle)] p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#BFDBFE] transition-all duration-200">
                      <div className="flex items-center justify-between">
                        <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                          储能利用率提升
                        </span>
                        <span className="text-ds-caption font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-1.5 py-0.5 rounded-ds-tag font-sans">
                          +12.4%
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between mt-1.5">
                        <div className="flex items-baseline gap-1">
                          <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                            {essUtilRate}%
                          </span>
                          <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">综合利用率</span>
                        </div>
                        <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 84.8%</span>
                      </div>
                    </div>

                    {/* 2.2 & 2.3 充电量提升 与 放电量提升 (并排一行展示) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {/* 2.2 充电量提升 */}
                      <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#BFDBFE] transition-all duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                            充电量提升
                          </span>
                          <span className="text-ds-caption font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-1.5 py-0.5 rounded-ds-tag font-sans">
                            +26.8%
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                              {essChargeTotal}
                            </span>
                            <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">万kWh</span>
                          </div>
                          <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 {essChargeBaseline}万kWh</span>
                        </div>
                      </div>

                      {/* 2.3 放电量提升 */}
                      <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#BFDBFE] transition-all duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                            放电量提升
                          </span>
                          <span className="text-ds-caption font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-1.5 py-0.5 rounded-ds-tag font-sans">
                            +30.2%
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                              {essDischargeTotal}
                            </span>
                            <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">万kWh</span>
                          </div>
                          <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 {essDischargeBaseline}万kWh</span>
                        </div>
                      </div>
                    </div>

                    {/* 储能充电成本与放电价格对比提升 Indicator Box — 与小卡片同构 */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {/* 储能充电成本 */}
                      <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#BFDBFE] transition-all duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                            储能充电成本
                          </span>
                          <span className="text-ds-caption font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-1.5 py-0.5 rounded-ds-tag font-sans">
                            -{chargeCostDiffPct}%
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                              ¥{chargeCostAvg}
                            </span>
                            <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">/kWh</span>
                          </div>
                          <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 ¥{baselineChargeCostAvg}/kWh</span>
                        </div>
                      </div>

                      {/* 储能放电价格 */}
                      <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)] hover:border-[#BFDBFE] transition-all duration-200">
                        <div className="flex items-center justify-between">
                          <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">
                            储能放电价格
                          </span>
                          <span className="text-ds-caption font-semibold text-[#1D4ED8] bg-[#EFF6FF] px-1.5 py-0.5 rounded-ds-tag font-sans">
                            +{dischargePriceDiffPct}%
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between mt-1.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] font-sans">
                              ¥{dischargePriceAvg}
                            </span>
                            <span className="text-ds-caption font-semibold text-[var(--ds-text-secondary)]">/kWh</span>
                          </div>
                          <span className="text-ds-caption text-[var(--ds-text-secondary)]">基准 ¥{baselineDischargePriceAvg}/kWh</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Subtotal Footer */}
                <div className="border-t border-[var(--ds-bg-subtle)] pt-3 flex items-center justify-between text-ds-secondary text-[var(--ds-text-secondary)]">
                  <span>AI驱动储能：利用率 · 充放电量 · 充放价差</span>
                  <span className="text-[var(--ds-info-text)] font-semibold font-sans">
                    当月储能收益: ¥{essTotalRevenue.toLocaleString()}
                  </span>
                </div>
              </div>

            </div>
          </div>
        );
      })()}

      {/* MAIN CHARTS SECTION */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-6">
          {/* Chart 1: 本月运行策略收益统计 (日收益对比 + 差值标记) */}
          <div className="bg-ds-surface p-6 rounded-ds-card shadow-[0_2px_8px_rgba(26,42,58,0.06)] border border-[var(--ds-bg-subtle)] flex flex-col">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-ds-info-text" />
                <h3 className="text-ds-h1 font-semibold text-[var(--ds-text-primary)]">
                  本月运行策略收益统计 (策略对比)
                </h3>
                <span className="text-ds-caption font-semibold px-2 py-0.5 bg-ds-info-soft text-ds-info-text rounded-ds-pill border border-[var(--ds-info-border)]">
                  日收益对比
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-ds-h3 mb-4 bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)]">
              <div className="flex flex-wrap items-center gap-4">
                {/* Comparative Legends */}
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-info)]"></div>
                  <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                    模拟策略收益 (基准)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-primary)]"></div>
                  <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                    当日实际收益
                  </span>
                </div>
              </div>
            </div>

            <div className="h-[280px] w-full mt-1">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chartRevenueData}
                  margin={{ top: 20, right: 10, left: -15, bottom: 0 }}
                  barGap={2}
                  barCategoryGap="16%"
                  onMouseMove={(state: any) => {
                    if (state && typeof state.activeTooltipIndex === 'number') {
                      setHoveredRevenueIndex(state.activeTooltipIndex);
                    }
                  }}
                  onMouseLeave={() => setHoveredRevenueIndex(null)}
                >
                  <AiSimChartDefs />
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--ds-bg-subtle)"
                  />
                  <XAxis
                    dataKey="day"
                    scale="band"
                    axisLine={{ stroke: "var(--ds-bg-subtle)" }}
                    tickLine={false}
                    tick={<DynamicXAxisTick />}
                    interval={0}
                  />
                  <YAxis
                    axisLine={{ stroke: "var(--ds-bg-subtle)" }}
                    tickLine={false}
                    tick={{ fill: "var(--ds-text-secondary)", fontSize: 10 }}
                    tickFormatter={(val) => `¥${val}`}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--ds-bg-subtle)" }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      const data = payload[0].payload;
                      const simVal = data.simulatedRevenue || 0;
                      const aiVal = data.aiRevenue || 0;
                      const diff = data.diffRevenue || (aiVal - simVal);
                      const diffPct = data.diffPercent || (simVal > 0 ? ((diff / simVal) * 100).toFixed(1) : "0.0");
                      const isSimulated = data.isSimulatedDay;
                      const strategyName = data.strategyName;
                      
                      return (
                        <div className="bg-ds-surface p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-ds-2 min-w-[240px]">
                          <div className="flex items-center justify-between font-semibold text-[var(--ds-text-primary)] text-ds-secondary mb-2 pb-1.5 border-b border-[var(--ds-bg-subtle)]">
                            <span className="text-ds-h3 font-semibold">{label} · 收益对比</span>
                            {isSimulated && (
                              <span className="bg-ds-info-soft text-ds-info-text border border-[var(--ds-info-border)] text-ds-caption px-1.5 py-0.5 rounded-ds-tag font-semibold flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-ds-pill bg-ds-info animate-pulse" />
                                天盈AI策略模拟
                              </span>
                            )}
                          </div>
                          {/* 当天模拟策略名称 */}
                          <div className="flex items-center justify-between text-ds-secondary text-[var(--ds-text-primary)] bg-[var(--ds-bg-subtle)] p-2 rounded-ds-block border border-[var(--ds-bg-subtle)] mb-2">
                            <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium">当天模拟策略:</span>
                            <span className="font-semibold text-[var(--ds-text-primary)] truncate max-w-[145px] text-right" title={strategyName}>
                              {strategyName}
                            </span>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-ds-secondary">
                              <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-info)]" />
                                <span className="text-[var(--ds-text-secondary)] font-medium">模拟策略收益:</span>
                              </div>
                              <span className="font-semibold text-[var(--ds-text-primary)]">¥{Number(simVal).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center justify-between text-ds-secondary">
                              <div className="flex items-center gap-1.5">
                                <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-primary)]" />
                                <span className="text-[var(--ds-text-secondary)] font-medium">当日实际收益:</span>
                              </div>
                              <span className="font-semibold text-[var(--ds-primary-text)]">¥{Number(aiVal).toLocaleString()}</span>
                            </div>
                            <div className="pt-2 border-t border-[var(--ds-bg-subtle)] flex items-center justify-between text-ds-secondary bg-ds-primary-soft p-2 rounded-ds-block">
                              <span className="text-emerald-800 font-semibold">差值 (实际提升):</span>
                              <span className="font-semibold text-[var(--ds-primary-text)]">
                                {diff >= 0 ? `+¥${diff.toLocaleString()} (+${diffPct}%)` : `-¥${Math.abs(diff).toLocaleString()}`}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  
                  {/* Comparative Side-by-Side Bars with Dashed Grid Pattern for AI simulation */}
                  <Bar 
                    dataKey="simulatedRevenue" 
                    name="模拟策略收益" 
                    radius={[3, 3, 0, 0]} 
                    barSize={8}
                  >
                    {chartRevenueData.map((entry, index) => {
                      const isSimWithAi = isDaySimulatedWithAi(parseInt(entry.day));
                      return (
                        <Cell
                          key={`cell-rev-sim-${index}`}
                          fill={isSimWithAi ? "url(#aiSimGridPatternBlue)" : "var(--ds-info)"}
                          fillOpacity={isSimWithAi ? 1 : 0.85}
                          stroke={isSimWithAi ? "var(--ds-info)" : "none"}
                          strokeDasharray={isSimWithAi ? "2 2" : "none"}
                          strokeWidth={isSimWithAi ? 1 : 0}
                        />
                      );
                    })}
                  </Bar>
                  <Bar 
                    dataKey="aiRevenue" 
                    name="当日实际收益" 
                    radius={[3, 3, 0, 0]} 
                    barSize={8}
                  >
                    {chartRevenueData.map((entry, index) => {
                      const isAiSim = entry.isSimulatedDay && isDaySimulatedWithAi(parseInt(entry.day));
                      return (
                        <Cell
                          key={`cell-rev-ai-${index}`}
                          fill={isAiSim ? "url(#aiSimGridPatternEmerald)" : "var(--ds-primary)"}
                          stroke={isAiSim ? "var(--ds-primary-hover)" : "none"}
                          strokeDasharray={isAiSim ? "2 2" : "none"}
                          strokeWidth={isAiSim ? 1 : 0}
                        />
                      );
                    })}
                    <LabelList content={renderRevenueDiffLabel} />
                  </Bar>
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: 天盈AI策略光伏数据评估 (日消纳率对比 + 差值标记) */}
          <div className="bg-ds-surface p-6 rounded-ds-card shadow-[0_2px_8px_rgba(26,42,58,0.06)] border border-[var(--ds-bg-subtle)] flex flex-col" id="chart-solar-and-curtailment">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-2 border-b border-[var(--ds-bg-subtle)]">
              <div className="flex items-center gap-2">
                <Sun className="w-5 h-5 text-[var(--ds-warning-text)]" />
                <h3 className="text-ds-h1 font-semibold text-[var(--ds-text-primary)]">
                  天盈AI策略光伏数据评估
                </h3>
                <span className="text-ds-caption font-semibold px-2 py-0.5 bg-ds-warning-soft text-ds-warning-text rounded-ds-pill border border-[var(--ds-warning-border)]">
                  日消纳率对比
                </span>
              </div>
            </div>

            {/* 上图：光伏消纳率对比柱状图 (AI策略 vs 模拟策略 + 差值标记) */}
            <div className="mb-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-ds-secondary font-semibold text-[var(--ds-text-primary)]">每日光伏消纳率对比统计</span>
                  <span className="text-ds-caption text-[var(--ds-text-secondary)] bg-[var(--ds-bg-subtle)] border border-[var(--ds-bg-subtle)] px-2 py-0.5 rounded-ds-tag">1日 ~ 31日</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-ds-h3 mb-4 bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)]">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-warning)]"></div>
                    <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">模拟策略消纳率 (基准)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-primary)]"></div>
                    <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">当日实际消纳率</span>
                  </div>
                </div>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartPvData}
                    margin={{ top: 20, right: 10, left: -20, bottom: 0 }}
                    barGap={2}
                    barCategoryGap="16%"
                    onMouseMove={(state: any) => {
                      if (state && typeof state.activeTooltipIndex === 'number') {
                        setHoveredPvIndex(state.activeTooltipIndex);
                      }
                    }}
                    onMouseLeave={() => setHoveredPvIndex(null)}
                  >
                    <AiSimChartDefs />
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--ds-bg-subtle)" />
                    <XAxis dataKey="day" scale="band" axisLine={{ stroke: "var(--ds-bg-subtle)" }} tickLine={false} tick={<DynamicXAxisTick />} interval={0} />
                    <YAxis axisLine={{ stroke: "var(--ds-bg-subtle)" }} tickLine={false} tick={{ fill: "var(--ds-text-secondary)", fontSize: 10 }} tickFormatter={(val) => `${val}%`} domain={[0, 110]} />
                    <Tooltip
                      cursor={{ fill: "var(--ds-bg-subtle)" }}
                      content={({ active, payload, label }) => {
                        if (!active || !payload || !payload.length) return null;
                        const data = payload[0].payload;
                        const simPv = data.simulatedPv || 0;
                        const aiPv = data.aiPv || 0;
                        const diff = data.diffPv || parseFloat((aiPv - simPv).toFixed(1));
                        const isSimulated = data.isSimulatedDay;
                        const strategyName = data.strategyName;

                        return (
                          <div className="bg-ds-surface p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-ds-2 min-w-[240px]">
                            <div className="flex items-center justify-between font-semibold text-[var(--ds-text-primary)] text-ds-secondary mb-2 pb-1 border-b border-[var(--ds-bg-subtle)]">
                              <span className="text-ds-h3 font-semibold">{label} · 光伏消纳对比</span>
                              {isSimulated && (
                                <span className="bg-ds-warning-soft text-ds-warning-text border border-[var(--ds-warning-border)] text-ds-caption px-1.5 py-0.5 rounded-ds-tag font-semibold flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-ds-pill bg-ds-warning animate-pulse" />
                                  天盈AI策略模拟
                                </span>
                              )}
                            </div>
                            {/* 当天模拟策略名称 */}
                            <div className="flex items-center justify-between text-ds-secondary text-[var(--ds-text-primary)] bg-[var(--ds-bg-subtle)] p-2 rounded-ds-block border border-[var(--ds-bg-subtle)] mb-2">
                              <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium">当天模拟策略:</span>
                              <span className="font-semibold text-[var(--ds-text-primary)] truncate max-w-[145px] text-right" title={strategyName}>
                                {strategyName}
                              </span>
                            </div>
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-ds-secondary">
                                <div className="flex items-center gap-1.5">
                                  <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-warning)]" />
                                  <span className="text-[var(--ds-text-secondary)] font-medium">模拟策略消纳率:</span>
                                </div>
                                <span className="font-semibold text-[var(--ds-text-primary)]">{simPv}%</span>
                              </div>
                              <div className="flex items-center justify-between text-ds-secondary">
                                <div className="flex items-center gap-1.5">
                                  <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-primary)]" />
                                  <span className="text-[var(--ds-text-secondary)] font-medium">当日实际消纳率:</span>
                                </div>
                                <span className="font-semibold text-[var(--ds-primary-text)]">{aiPv}%</span>
                              </div>
                              <div className="pt-2 border-t border-[var(--ds-bg-subtle)] flex items-center justify-between text-ds-secondary bg-ds-primary-soft p-2 rounded-ds-block">
                                <span className="text-emerald-800 font-semibold">消纳率提升差值:</span>
                                <span className="font-semibold text-[var(--ds-primary-text)]">+{diff}%</span>
                              </div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    
                    {/* Comparative Side-by-Side Bars with Dashed Grid Pattern */}
                    <Bar 
                      dataKey="simulatedPv" 
                      name="模拟策略消纳率" 
                      radius={[3, 3, 0, 0]} 
                      barSize={8}
                    >
                      {chartPvData.map((entry, index) => {
                        const isSimWithAi = isDaySimulatedWithAi(parseInt(entry.day));
                        return (
                          <Cell
                            key={`cell-pv-sim-${index}`}
                            fill={isSimWithAi ? "url(#aiSimGridPatternAmber)" : "var(--ds-warning)"}
                            fillOpacity={isSimWithAi ? 1 : 0.85}
                            stroke={isSimWithAi ? "var(--ds-warning-text)" : "none"}
                            strokeDasharray={isSimWithAi ? "2 2" : "none"}
                            strokeWidth={isSimWithAi ? 1 : 0}
                          />
                        );
                      })}
                    </Bar>
                    <Bar 
                      dataKey="aiPv" 
                      name="当日实际消纳率" 
                      radius={[3, 3, 0, 0]} 
                      barSize={8}
                    >
                      {chartPvData.map((entry, index) => {
                        const isAiSim = entry.isSimulatedDay && isDaySimulatedWithAi(parseInt(entry.day));
                        return (
                          <Cell
                            key={`cell-pv-ai-${index}`}
                            fill={isAiSim ? "url(#aiSimGridPatternEmerald)" : "var(--ds-primary)"}
                            stroke={isAiSim ? "var(--ds-primary-hover)" : "none"}
                            strokeDasharray={isAiSim ? "2 2" : "none"}
                            strokeWidth={isAiSim ? 1 : 0}
                          />
                        );
                      })}
                      <LabelList content={renderPvDiffLabel} />
                    </Bar>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

              {/* Chart 3: 本月运行策略储能充放电统计 (日充放电对比 + 每日储能利用率折线) */}
              <div className="bg-ds-surface p-6 rounded-ds-card shadow-[0_2px_8px_rgba(26,42,58,0.06)] border border-[var(--ds-bg-subtle)] flex flex-col">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-ds-secondary-text" />
                    <h3 className="text-ds-h1 font-semibold text-[var(--ds-text-primary)]">
                      本月运行策略储能充放电统计 (策略对比)
                    </h3>
                    <span className="text-ds-caption font-semibold px-2 py-0.5 bg-ds-secondary-soft text-ds-secondary-text rounded-ds-pill border border-[var(--ds-secondary-border)]">
                      充放深度与利用率
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-ds-h3 mb-4 bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)]">
                  <div className="flex flex-wrap items-center gap-4">
                    {/* 充放电柱状图例 */}
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-ds-tag bg-[#FB923C]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        模拟策略放电 (基准)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-primary)]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        当日实际放电 (优化)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-info)]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        模拟策略充电 (基准)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-primary-hover)]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        当日实际充电 (优化)
                      </span>
                    </div>

                    {/* 储能利用率折线图例 */}
                    <div className="h-3 w-px bg-[var(--ds-bg-subtle)] hidden sm:block"></div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-0.5 border-t-2 border-dashed border-[#A855F7]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        模拟储能利用率 (基准)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-1 rounded-ds-pill bg-[var(--ds-secondary)]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        当日实际储能利用率 (优化)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="h-[430px] w-full mt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={chartEssData}
                      stackOffset="sign"
                      margin={{ top: 20, right: 15, left: -10, bottom: 25 }}
                      barGap={2}
                      barCategoryGap="16%"
                      onMouseMove={(state: any) => {
                        if (state && typeof state.activeTooltipIndex === 'number') {
                          setHoveredEssIndex(state.activeTooltipIndex);
                        }
                      }}
                      onMouseLeave={() => setHoveredEssIndex(null)}
                    >
                      <AiSimChartDefs />
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--ds-bg-subtle)"
                      />
                      <ReferenceLine yAxisId="left" y={0} stroke="var(--ds-bg-subtle)" strokeWidth={1} />
                      <XAxis
                        dataKey="day"
                        scale="band"
                        axisLine={{ stroke: "var(--ds-bg-subtle)" }}
                        tickLine={false}
                        tick={<DynamicXAxisTick />}
                        interval={0}
                      />
                      <YAxis
                        yAxisId="left"
                        axisLine={{ stroke: "var(--ds-bg-subtle)" }}
                        tickLine={false}
                        tick={{ fill: "var(--ds-text-secondary)", fontSize: 10 }}
                        tickFormatter={(val) => `${Math.abs(val)}`}
                        domain={essYDomain}
                        label={{
                          value: "电量 (kWh)",
                          angle: -90,
                          position: "insideLeft",
                          fill: "var(--ds-text-secondary)",
                          fontSize: 10,
                          offset: 15,
                        }}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        axisLine={{ stroke: "var(--ds-bg-subtle)" }}
                        tickLine={false}
                        tick={{ fill: "var(--ds-secondary)", fontSize: 10 }}
                        tickFormatter={(val) => `${val}%`}
                        domain={[0, 100]}
                        label={{
                          value: "储能利用率 (%)",
                          angle: 90,
                          position: "insideRight",
                          fill: "var(--ds-secondary)",
                          fontSize: 10,
                          offset: 15,
                        }}
                      />
                      <Tooltip
                        cursor={{ fill: "var(--ds-bg-subtle)" }}
                        content={({ active, payload, label }) => {
                          if (!active || !payload || !payload.length) return null;
                          const data = payload[0].payload;
                          const isSimulated = data.isSimulatedDay;
                          const simDis = data.simulatedDischarge || 0;
                          const aiDis = data.aiDischarge || 0;
                          const diffDis = data.diffDischarge || (aiDis - simDis);

                          const simChg = Math.abs(data.simulatedCharge || 0);
                          const aiChg = Math.abs(data.aiCharge || 0);
                          const diffChg = data.diffCharge || (aiChg - simChg);
                          const strategyName = data.strategyName;
                          
                          return (
                            <div className="bg-ds-surface p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-ds-2 min-w-[260px]">
                              <div className="flex items-center justify-between font-semibold text-[var(--ds-text-primary)] text-ds-secondary mb-2 pb-1.5 border-b border-[var(--ds-bg-subtle)]">
                                <span className="text-ds-h3 font-semibold">{label} · 储能充放与利用率对比</span>
                                {isSimulated && (
                                  <span className="bg-ds-secondary-soft text-ds-secondary-text border border-[var(--ds-secondary-border)] text-ds-caption px-1.5 py-0.5 rounded-ds-tag font-semibold flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-ds-pill bg-ds-secondary animate-pulse" />
                                    天盈AI策略模拟
                                  </span>
                                )}
                              </div>
                              {/* 当天模拟策略名称 */}
                              <div className="flex items-center justify-between text-ds-secondary text-[var(--ds-text-primary)] bg-[var(--ds-bg-subtle)] p-2 rounded-ds-block border border-[var(--ds-bg-subtle)] mb-2">
                                <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium">当天模拟策略:</span>
                                <span className="font-semibold text-[var(--ds-text-primary)] truncate max-w-[155px] text-right" title={strategyName}>
                                  {strategyName}
                                </span>
                              </div>
                              <div className="space-y-2">
                                {/* 储能利用率板块 */}
                                <div className="p-2 bg-indigo-50/70 rounded-ds-block space-y-1 border border-indigo-100">
                                  <div className="flex items-center justify-between text-ds-secondary">
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-2.5 h-0.5 border-t-2 border-dashed border-[#A855F7]" />
                                      <span className="text-[var(--ds-text-secondary)] font-medium">模拟储能利用率:</span>
                                    </div>
                                    <span className="font-semibold text-[var(--ds-text-primary)]">{data.simulatedUtilRate}%</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-secondary">
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-2.5 h-1 rounded-ds-pill bg-[var(--ds-secondary)]" />
                                      <span className="text-[var(--ds-text-secondary)] font-medium">当日实际利用率:</span>
                                    </div>
                                    <span className="font-semibold text-[var(--ds-secondary)]">{data.aiUtilRate}%</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-secondary pt-1 border-t border-indigo-100">
                                    <span className="text-indigo-900 font-semibold text-ds-caption">利用率提升差值:</span>
                                    <span className="font-semibold text-[var(--ds-secondary)] text-ds-caption">
                                      {data.diffUtilRate >= 0 ? `+${data.diffUtilRate}%` : `${data.diffUtilRate}%`}
                                    </span>
                                  </div>
                                </div>

                                {/* 放电电量对比 */}
                                <div className="p-2 bg-[var(--ds-bg-subtle)] rounded-ds-block space-y-1 border border-[var(--ds-bg-subtle)]">
                                  <div className="flex items-center justify-between text-ds-secondary">
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-2.5 h-2.5 rounded-ds-tag bg-[#FB923C]" />
                                      <span className="text-[var(--ds-text-secondary)] font-medium">模拟策略放电:</span>
                                    </div>
                                    <span className="font-semibold text-[var(--ds-text-primary)]">{simDis.toLocaleString()} kWh</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-secondary">
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-primary)]" />
                                      <span className="text-[var(--ds-text-secondary)] font-medium">当日实际放电:</span>
                                    </div>
                                    <span className="font-semibold text-[var(--ds-primary-text)]">{aiDis.toLocaleString()} kWh</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-secondary pt-1 border-t border-[var(--ds-bg-subtle)]">
                                    <span className="text-emerald-800 font-semibold text-ds-caption">放电提升差值:</span>
                                    <span className="font-semibold text-[var(--ds-primary-text)] text-ds-caption">+{diffDis.toLocaleString()} kWh</span>
                                  </div>
                                </div>

                                {/* 充电电量对比 */}
                                <div className="p-2 bg-[var(--ds-bg-subtle)] rounded-ds-block space-y-1 border border-[var(--ds-bg-subtle)]">
                                  <div className="flex items-center justify-between text-ds-secondary">
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-info)]" />
                                      <span className="text-[var(--ds-text-secondary)] font-medium">模拟策略充电:</span>
                                    </div>
                                    <span className="font-semibold text-[var(--ds-text-primary)]">{simChg.toLocaleString()} kWh</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-secondary">
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-primary-hover)]" />
                                      <span className="text-[var(--ds-text-secondary)] font-medium">当日实际充电:</span>
                                    </div>
                                    <span className="font-semibold text-[var(--ds-primary-text)]">{aiChg.toLocaleString()} kWh</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-secondary pt-1 border-t border-[var(--ds-bg-subtle)]">
                                    <span className="text-emerald-800 font-semibold text-ds-caption">充电调度提升差值:</span>
                                    <span className="font-semibold text-[var(--ds-primary-text)] text-ds-caption">+{diffChg.toLocaleString()} kWh</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />
                      
                      {/* Left Column: 模拟策略充放电（上下垂直对齐在同一柱位 stackId="simulated"） */}
                      <Bar 
                        yAxisId="left"
                        dataKey="simulatedDischarge" 
                        name="模拟策略放电" 
                        stackId="simulated"
                        radius={[3, 3, 0, 0]} 
                        barSize={8} 
                      >
                        {chartEssData.map((entry, index) => {
                          const isSimWithAi = isDaySimulatedWithAi(parseInt(entry.day));
                          return (
                            <Cell
                              key={`cell-ess-dis-sim-${index}`}
                              fill={isSimWithAi ? "url(#aiSimGridPatternOrange)" : "#FB923C"}
                              fillOpacity={isSimWithAi ? 1 : 0.85}
                              stroke={isSimWithAi ? "#EA580C" : "none"}
                              strokeDasharray={isSimWithAi ? "2 2" : "none"}
                              strokeWidth={isSimWithAi ? 1 : 0}
                            />
                          );
                        })}
                      </Bar>
                      <Bar 
                        yAxisId="left"
                        dataKey="simulatedCharge" 
                        name="模拟策略充电" 
                        stackId="simulated"
                        radius={[0, 0, 3, 3]} 
                        barSize={8} 
                      >
                        {chartEssData.map((entry, index) => {
                          const isSimWithAi = isDaySimulatedWithAi(parseInt(entry.day));
                          return (
                            <Cell
                              key={`cell-ess-chg-sim-${index}`}
                              fill={isSimWithAi ? "url(#aiSimGridPatternBlue)" : "var(--ds-info)"}
                              fillOpacity={isSimWithAi ? 1 : 0.85}
                              stroke={isSimWithAi ? "var(--ds-info)" : "none"}
                              strokeDasharray={isSimWithAi ? "2 2" : "none"}
                              strokeWidth={isSimWithAi ? 1 : 0}
                            />
                          );
                        })}
                      </Bar>

                      {/* Right Column: 当日实际充放电（上下垂直对齐在同一柱位 stackId="actual"） */}
                      <Bar 
                        yAxisId="left"
                        dataKey="aiDischarge" 
                        name="当日实际放电" 
                        stackId="actual"
                        radius={[3, 3, 0, 0]} 
                        barSize={8}
                      >
                        {chartEssData.map((entry, index) => {
                          const isAiSim = entry.isSimulatedDay && isDaySimulatedWithAi(parseInt(entry.day));
                          return (
                            <Cell
                              key={`cell-ess-dis-ai-${index}`}
                              fill={isAiSim ? "url(#aiSimGridPatternEmerald)" : "var(--ds-primary)"}
                              stroke={isAiSim ? "var(--ds-primary-hover)" : "none"}
                              strokeDasharray={isAiSim ? "2 2" : "none"}
                              strokeWidth={isAiSim ? 1 : 0}
                            />
                          );
                        })}
                        <LabelList content={renderEssDischargeDiffLabel} />
                      </Bar>
                      <Bar 
                        yAxisId="left"
                        dataKey="aiCharge" 
                        name="当日实际充电" 
                        stackId="actual"
                        radius={[0, 0, 3, 3]} 
                        barSize={8}
                      >
                        {chartEssData.map((entry, index) => {
                          const isAiSim = entry.isSimulatedDay && isDaySimulatedWithAi(parseInt(entry.day));
                          return (
                            <Cell
                              key={`cell-ess-chg-ai-${index}`}
                              fill={isAiSim ? "url(#aiSimGridPatternDarkEmerald)" : "var(--ds-primary-hover)"}
                              stroke={isAiSim ? "#047857" : "none"}
                              strokeDasharray={isAiSim ? "2 2" : "none"}
                              strokeWidth={isAiSim ? 1 : 0}
                            />
                          );
                        })}
                        <LabelList content={renderEssChargeDiffLabel} />
                      </Bar>

                      {/* 模拟储能利用率折线 (基准) - 直线折线图 */}
                      <Line
                        yAxisId="right"
                        type="linear"
                        dataKey="simulatedUtilRate"
                        name="模拟储能利用率"
                        stroke="#A855F7"
                        strokeWidth={1.8}
                        strokeDasharray="4 3"
                        dot={{ r: 2, fill: "#A855F7", strokeWidth: 1 }}
                        activeDot={{ r: 4.5, stroke: "var(--ds-bg-surface)", strokeWidth: 2 }}
                      />

                      {/* 当日实际储能利用率折线 (优化) - 直线折线图 */}
                      <Line
                        yAxisId="right"
                        type="linear"
                        dataKey="aiUtilRate"
                        name="当日实际储能利用率"
                        stroke="var(--ds-secondary)"
                        strokeWidth={2.5}
                        dot={{ r: 2.5, fill: "var(--ds-secondary)", stroke: "var(--ds-bg-surface)", strokeWidth: 1.5 }}
                        activeDot={{ r: 5, stroke: "var(--ds-bg-surface)", strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 4: 本月每日储能充放电均价与度电套利统计 (日充电成本·放电价格·价差空间) */}
              <div className="bg-ds-surface p-6 rounded-ds-card shadow-[0_2px_8px_rgba(26,42,58,0.06)] border border-[var(--ds-bg-subtle)] flex flex-col">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <Coins className="w-5 h-5 text-ds-warning-text" />
                    <h3 className="text-ds-h1 font-semibold text-[var(--ds-text-primary)]">
                      每日储能充放电均价与套利统计
                    </h3>
                    <span className="text-ds-caption font-semibold px-2 py-0.5 bg-ds-warning-soft text-ds-warning-text rounded-ds-pill border border-[var(--ds-warning-border)]">
                      度电电价与利差趋势
                    </span>
                  </div>
                  
                  {/* 右上角统计胶囊 */}
                  <div className="flex flex-wrap items-center gap-2 text-ds-secondary">
                    <div className="flex items-center gap-1.5 bg-[var(--ds-bg-subtle)] border border-[var(--ds-bg-subtle)] text-[var(--ds-text-primary)] px-2.5 py-1 rounded-ds-pill text-ds-secondary font-medium shadow-ds-1">
                      <div className="w-2 h-2 rounded-ds-pill bg-[var(--ds-secondary)]" />
                      <span className="text-[var(--ds-text-secondary)]">全月充放均价差</span>
                      <span className="font-semibold text-[var(--ds-text-primary)]">{simulationSchedule ? "0.614" : "0.567"} 元/kWh</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-ds-warning-soft border border-[var(--ds-warning-border)] text-amber-800 px-2.5 py-1 rounded-ds-pill text-ds-secondary font-medium shadow-ds-1">
                      <Sparkles className="w-3 h-3 text-ds-warning-text" />
                      <span>AI度电套利增益</span>
                      <span className="font-semibold text-ds-warning-text">+{simulationSchedule ? "0.142" : "0.115"} 元/kWh</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-ds-h3 mb-4 bg-[var(--ds-bg-subtle)] p-3 rounded-ds-card border border-[var(--ds-bg-subtle)]">
                  <div className="flex flex-wrap items-center gap-4">
                    {/* 图例 */}
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-primary)]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        当日平均充电成本 (优化)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-0.5 border-t-2 border-dashed border-[var(--ds-info-border)]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        模拟充电成本 (基准)
                      </span>
                    </div>
                    <div className="h-3 w-px bg-[var(--ds-bg-subtle)] hidden sm:block"></div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-chart-3)]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        当日平均放电价格 (优化)
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-4 h-0.5 border-t-2 border-dashed border-[#A855F7]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        模拟放电价格 (基准)
                      </span>
                    </div>
                    <div className="h-3 w-px bg-[var(--ds-bg-subtle)] hidden sm:block"></div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded-ds-tag bg-[var(--ds-secondary)]"></div>
                      <span className="text-[var(--ds-text-primary)] font-semibold text-ds-secondary">
                        充放价差·套利空间 (柱状)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="h-[340px] w-full mt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={chartEssPriceData}
                      margin={{ top: 20, right: 15, left: -10, bottom: 5 }}
                      barGap={2}
                      barCategoryGap="20%"
                      onMouseMove={(state: any) => {
                        if (state && typeof state.activeTooltipIndex === 'number') {
                          setHoveredPriceIndex(state.activeTooltipIndex);
                        }
                      }}
                      onMouseLeave={() => setHoveredPriceIndex(null)}
                    >
                      <AiSimChartDefs />
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--ds-bg-subtle)" />
                      <XAxis dataKey="day" scale="band" axisLine={{ stroke: "var(--ds-bg-subtle)" }} tickLine={false} tick={<DynamicXAxisTick />} interval={0} />
                      <YAxis
                        axisLine={{ stroke: "var(--ds-bg-subtle)" }}
                        tickLine={false}
                        tick={{ fill: "var(--ds-text-secondary)", fontSize: 10 }}
                        tickFormatter={(val) => `¥${val.toFixed(2)}`}
                        domain={[0, 1.2]}
                        label={{
                          value: "电价 (元/kWh)",
                          angle: -90,
                          position: "insideLeft",
                          fill: "var(--ds-text-secondary)",
                          fontSize: 10,
                          offset: 15,
                        }}
                      />
                      <Tooltip
                        cursor={{ fill: "var(--ds-bg-subtle)" }}
                        content={({ active, payload, label }) => {
                          if (!active || !payload || !payload.length) return null;
                          const data = payload[0].payload;
                          const isSimulated = data.isSimulatedDay;
                          const strategyName = data.strategyName;

                          return (
                            <div className="bg-ds-surface p-3.5 rounded-ds-card border border-[var(--ds-bg-subtle)] shadow-ds-2 min-w-[260px]">
                              <div className="flex items-center justify-between font-semibold text-[var(--ds-text-primary)] text-ds-secondary mb-2 pb-1.5 border-b border-[var(--ds-bg-subtle)]">
                                <span className="text-ds-h3 font-semibold">{label} · 储能充放均价与套利</span>
                                {isSimulated && (
                                  <span className="bg-ds-warning-soft text-ds-warning-text border border-[var(--ds-warning-border)] text-ds-caption px-1.5 py-0.5 rounded-ds-tag font-semibold flex items-center gap-1">
                                    <span className="w-1.5 h-1.5 rounded-ds-pill bg-ds-warning animate-pulse" />
                                    天盈AI策略模拟
                                  </span>
                                )}
                              </div>
                              
                              {/* 当天模拟策略名称 */}
                              <div className="flex items-center justify-between text-ds-secondary text-[var(--ds-text-primary)] bg-[var(--ds-bg-subtle)] p-2 rounded-ds-block border border-[var(--ds-bg-subtle)] mb-2">
                                <span className="text-ds-caption text-[var(--ds-text-secondary)] font-medium">当天模拟策略:</span>
                                <span className="font-semibold text-[var(--ds-text-primary)] truncate max-w-[155px] text-right" title={strategyName}>
                                  {strategyName}
                                </span>
                              </div>

                              <div className="space-y-2 text-ds-secondary">
                                {/* 放电价格对比 */}
                                <div className="p-2 bg-[var(--ds-bg-subtle)] rounded-ds-block space-y-1 border border-[var(--ds-bg-subtle)]">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-chart-3)]" />
                                      <span className="text-[var(--ds-text-secondary)] font-medium">当日平均放电价格:</span>
                                    </div>
                                    <span className="font-semibold text-[var(--ds-chart-3)]">¥{data.aiDischargePrice.toFixed(3)} /kWh</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-caption text-[var(--ds-text-secondary)]">
                                    <span>模拟基准放电均价:</span>
                                    <span className="font-semibold text-[var(--ds-text-primary)]">¥{data.simulatedDischargePrice.toFixed(3)} /kWh</span>
                                  </div>
                                </div>

                                {/* 充电成本对比 */}
                                <div className="p-2 bg-[var(--ds-bg-subtle)] rounded-ds-block space-y-1 border border-[var(--ds-bg-subtle)]">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                      <div className="w-2.5 h-2.5 rounded-ds-tag bg-[var(--ds-primary)]" />
                                      <span className="text-[var(--ds-text-secondary)] font-medium">当日平均充电成本:</span>
                                    </div>
                                    <span className="font-semibold text-[var(--ds-primary-text)]">¥{data.aiChargePrice.toFixed(3)} /kWh</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-caption text-[var(--ds-text-secondary)]">
                                    <span>模拟基准充电成本:</span>
                                    <span className="font-semibold text-[var(--ds-text-primary)]">¥{data.simulatedChargePrice.toFixed(3)} /kWh</span>
                                  </div>
                                </div>

                                {/* 套利价差汇总 */}
                                <div className="p-2 bg-indigo-50/70 rounded-ds-block border border-indigo-100 space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-indigo-950 font-semibold">实际充放价差 (套利空间):</span>
                                    <span className="font-semibold text-[var(--ds-secondary-text)]">¥{data.actualSpread.toFixed(3)} /kWh</span>
                                  </div>
                                  <div className="flex items-center justify-between text-ds-caption">
                                    <span className="text-[var(--ds-text-secondary)]">基准价差: ¥{data.simulatedSpread.toFixed(3)}</span>
                                    <span className="text-[var(--ds-secondary-text)] font-semibold">
                                      {data.diffSpread > 0 ? `利差扩大 +¥${data.diffSpread.toFixed(3)} (+${data.diffSpreadPercent}%)` : `持平`}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        }}
                      />

                      {/* 充放价差 (度电利差) 柱状图 */}
                      <Bar
                        dataKey="actualSpread"
                        name="充放价差 (套利空间)"
                        radius={[3, 3, 0, 0]}
                        barSize={10}
                      >
                        {chartEssPriceData.map((entry, index) => {
                          const isAiSim = entry.isSimulatedDay && isDaySimulatedWithAi(entry.dayNum);
                          return (
                            <Cell
                              key={`cell-ess-price-spread-${index}`}
                              fill={isAiSim ? "url(#aiSimGridPatternIndigo)" : "var(--ds-secondary)"}
                              fillOpacity={0.8}
                            />
                          );
                        })}
                        <LabelList content={renderPriceSpreadDiffLabel} />
                      </Bar>

                      {/* 模拟放电价格 (虚线) */}
                      <Line
                        type="linear"
                        dataKey="simulatedDischargePrice"
                        name="模拟放电价格"
                        stroke="#A855F7"
                        strokeWidth={1.8}
                        strokeDasharray="4 3"
                        dot={false}
                        activeDot={{ r: 4, stroke: "var(--ds-bg-surface)", strokeWidth: 1.5 }}
                      />

                      {/* 当日实际放电价格 (实线) */}
                      <Line
                        type="linear"
                        dataKey="aiDischargePrice"
                        name="当日放电价格"
                        stroke="var(--ds-chart-3)"
                        strokeWidth={2.5}
                        dot={{ r: 2.5, fill: "var(--ds-chart-3)", stroke: "var(--ds-bg-surface)", strokeWidth: 1.5 }}
                        activeDot={{ r: 5, stroke: "var(--ds-bg-surface)", strokeWidth: 2 }}
                      />

                      {/* 模拟充电成本 (虚线) */}
                      <Line
                        type="linear"
                        dataKey="simulatedChargePrice"
                        name="模拟充电成本"
                        stroke="var(--ds-info-border)"
                        strokeWidth={1.8}
                        strokeDasharray="4 3"
                        dot={false}
                        activeDot={{ r: 4, stroke: "var(--ds-bg-surface)", strokeWidth: 1.5 }}
                      />

                      {/* 当日实际充电成本 (实线) */}
                      <Line
                        type="linear"
                        dataKey="aiChargePrice"
                        name="当日充电成本"
                        stroke="var(--ds-primary-border)"
                        strokeWidth={2.5}
                        dot={{ r: 2.5, fill: "var(--ds-primary)", stroke: "var(--ds-bg-surface)", strokeWidth: 1.5 }}
                        activeDot={{ r: 5, stroke: "var(--ds-bg-surface)", strokeWidth: 2 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
            </>
          ) : (
            <CurtailmentValueAdd />
          )}
        </>
      )}


      <StrategyConfigModal 
        isOpen={showConfigModal} 
        onClose={() => setShowConfigModal(false)} 
        onSave={() => {
          setShowConfigModal(false);
          setIsConfigSubpageOpen(true);
        }}
      />
    </div>
  );
};

export default StrategyReportPage;
