import React, { useState } from "react";
import {
  ArrowLeft, Plus, Trash2, Check, AlertCircle,
  ChevronDown, Layers, CalendarDays,
  Zap, Settings2, Lock, Play,
  RotateCcw, CheckCircle2, Info, AlertTriangle
} from "lucide-react";
import {
  getEarliestCommonParams,
} from "./commonParamsData";
import {
  ABNORMAL_COLOR,
  ABNORMAL_LABEL,
  findAbnormalDay,
  getAbnormalDaySet,
} from "./abnormalDayData";
import {
  MonthlyStrategyDayConfig,
  StrategyPeriodItem,
  StrategyTemplate,
  PRESET_TEMPLATES,
  JULY_WEATHER_MAPPING,
} from "./StrategySimulationConfigPage";

export interface StrategyRunConfigPageProps {
  onBack: () => void;
  onSaveAndSimulate: (monthlySchedule: Record<number, MonthlyStrategyDayConfig>) => void;
  initialMonth?: string;
  userAiStatus?: "activated" | "not_activated";
}

/** 应用范围类型：当月全部 / 自定义日期（工作日·非工作日由自定义日期的快捷键实现） */
type ScopeType = "all" | "custom";

interface ScopeStrategyItem {
  id: string;
  name: string;
  sourceType: "template" | "manual";
  templateId: string;
  manualPeriods: StrategyPeriodItem[];
  scopeType: ScopeType;
  customDates: number[];
}

/** 2026-07 月历：7月1日为周三（与报告页周末口径一致：4/5/11/12/18/19/25/26为周末） */
const WEEKDAY_LABELS = ["周三", "周四", "周五", "周六", "周日", "周一", "周二"];
const WEEKDAY_SHORT = ["三", "四", "五", "六", "日", "一", "二"];
const DAYS_IN_MONTH = 31;

/** 当月法定节假日（含调休，将计入"非工作日"；2026年7月无法定节假日） */
const MONTH_HOLIDAYS: number[] = [];

const weekdayOf = (d: number) => WEEKDAY_LABELS[(d - 1) % 7];
const isWeekendOf = (d: number) => weekdayOf(d) === "周六" || weekdayOf(d) === "周日";
/** 非工作日 = 周末 + 法定节假日 */
const isNonWorkdayOf = (d: number) => isWeekendOf(d) || MONTH_HOLIDAYS.includes(d);

const SCOPE_META: Record<ScopeType, { label: string; desc: string; chip: string; activeChip: string }> = {
  all: { label: "当月全部", desc: "策略作用于本月每一天（仅可存在一条）", chip: "border-ds-border text-ds-text-secondary hover:border-ds-border-2", activeChip: "border-slate-800 bg-slate-800 text-white" },
  custom: { label: "自定义日期", desc: "手动勾选日期，可用快捷键一键选工作日/非工作日", chip: "border-[var(--ds-primary-border)] text-ds-primary-text hover:border-[var(--ds-primary-border)]", activeChip: "border-emerald-600 bg-ds-primary-hover text-white" },
};

/** 范围精确度：自定义日期 > 当月全部 */
const scopeRank = (s: ScopeType): number => (s === "custom" ? 2 : 1);

/** 计算一条策略覆盖的具体日期列表 */
const datesCoveredBy = (item: ScopeStrategyItem): number[] => {
  const days: number[] = [];
  for (let d = 1; d <= DAYS_IN_MONTH; d++) {
    const hit = item.scopeType === "all" ? true : item.customDates.includes(d);
    if (hit) days.push(d);
  }
  return days;
};

const EMPTY_MANUAL_PERIODS: () => StrategyPeriodItem[] = () => [
  {
    id: `mp_${Date.now()}_1`,
    title: "计划时段1",
    timeRange: "00:00~07:00",
    chargeReserve: "95 %",
    dischargeReserve: "--",
    subStrategies: [
      {
        id: `ms_${Date.now()}_1_1`,
        name: "峰谷套利",
        type: "arbitrage",
        badgeColor: "border-blue-500 text-ds-info-text bg-blue-50/60",
        timeRange: "00:00 ~ 07:00",
        mode: "充电",
        power: "300",
      },
    ],
  },
  {
    id: `mp_${Date.now()}_2`,
    title: "计划时段2",
    timeRange: "18:00~22:00",
    chargeReserve: "--",
    dischargeReserve: "95 %",
    subStrategies: [
      {
        id: `ms_${Date.now()}_2_1`,
        name: "峰谷套利",
        type: "arbitrage",
        badgeColor: "border-blue-500 text-ds-info-text bg-blue-50/60",
        timeRange: "18:00 ~ 22:00",
        mode: "放电",
        power: "300",
      },
    ],
  },
];

const clonePeriods = (periods: StrategyPeriodItem[]): StrategyPeriodItem[] =>
  JSON.parse(JSON.stringify(periods));

const StrategyRunConfigPage: React.FC<StrategyRunConfigPageProps> = ({
  onBack,
  onSaveAndSimulate,
  initialMonth = "2026-07",
}) => {
  const monthLabel = initialMonth.split("-")[1] ? `${initialMonth.split("-")[1]}月` : initialMonth;
  const fullMonthLabel = `${initialMonth} · ${monthLabel}`;

  /** 公共参数默认取「策略配置 · 公共配置」当月最早一条；本次模拟可临时改 */
  type SimParamKey = "overLimit" | "reverseFlow" | "socUpper" | "socLower";
  const defaultParams = getEarliestCommonParams(initialMonth);
  const [simParams, setSimParams] = useState<Record<SimParamKey, string>>(() => {
    const p = getEarliestCommonParams(initialMonth);
    return {
      overLimit: String(p.overLimit),
      reverseFlow: String(p.reverseFlow),
      socUpper: String(p.socUpper),
      socLower: String(p.socLower),
    };
  });
  const resetSimParams = () => setSimParams({
    overLimit: String(defaultParams.overLimit),
    reverseFlow: String(defaultParams.reverseFlow),
    socUpper: String(defaultParams.socUpper),
    socLower: String(defaultParams.socLower),
  });

  /** 光伏数据源：真实出力 or 理论出力 */
  type PvDataMode = "actual" | "theory";
  const [pvMode, setPvMode] = useState<PvDataMode>("actual");

  /** 左侧 tab：策略列表 / 仿真参数配置（全月参数） */
  const [leftTab, setLeftTab] = useState<"strategies" | "simParams">("strategies");

  /** 当月异常日集合：日期格只做标识，不限制勾选 */
  const abnormalSet = getAbnormalDaySet(initialMonth);

  // 默认预置一条：七八月休息日模版 · 自定义日期（默认选中整月，可用「全部」一键恢复）
  const defaultItem = (): ScopeStrategyItem => ({
    id: `sl_${Date.now()}`,
    name: "七八月休息日模版",
    sourceType: "template",
    templateId: "tpl_weekend_july_aug",
    manualPeriods: [],
    scopeType: "custom",
    customDates: Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1),
  });

  const [strategyList, setStrategyList] = useState<ScopeStrategyItem[]>([defaultItem()]);
  const [selectedId, setSelectedId] = useState<string>(strategyList[0]?.id || "");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  /** 日期冲突确认弹窗（保存/开始模拟时提醒替换） */
  const [confirmBox, setConfirmBox] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  /** 已保存快照：id -> 上次保存的策略内容（用于判断未保存修改 & 取消回滚） */
  const [savedSnapshots, setSavedSnapshots] = useState<Record<string, ScopeStrategyItem>>(() => {
    const first = strategyList[0];
    return first ? { [first.id]: first } : {};
  });

  const isDirty = (item: ScopeStrategyItem): boolean => {
    const snap = savedSnapshots[item.id];
    return !snap || JSON.stringify(snap) !== JSON.stringify(item);
  };
  const dirtyCount = strategyList.filter(isDirty).length;

  const selected = strategyList.find((it) => it.id === selectedId) || null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const updateItem = (id: string, patch: Partial<ScopeStrategyItem>) => {
    setStrategyList((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    if (strategyList.length <= 1) {
      setStrategyList([]);
      setSelectedId("");
      setSavedSnapshots({});
      showToast("策略列表已清空，本月将按「无策略」基准模拟");
      return;
    }
    const idx = strategyList.findIndex((it) => it.id === id);
    setStrategyList((prev) => prev.filter((it) => it.id !== id));
    setSavedSnapshots((prev) => {
      const n = { ...prev };
      delete n[id];
      return n;
    });
    if (selectedId === id) {
      const next = strategyList[idx + 1] || strategyList[idx - 1];
      setSelectedId(next?.id || "");
    }
    showToast("已删除该模拟策略");
  };

  /** 单条保存前检查日期冲突：返回与其它自定义策略重叠的日期 → 占用策略名 */
  const conflictsOf = (id: string): { dates: number[]; byName: Record<number, string> } => {
    const cur = strategyList.find((it) => it.id === id);
    const dates: number[] = [];
    const byName: Record<number, string> = {};
    if (!cur || cur.scopeType !== "custom") return { dates, byName };
    const map = occupiedByOther(id);
    cur.customDates.forEach((d) => {
      if (map[d]) {
        dates.push(d);
        byName[d] = map[d];
      }
    });
    return { dates, byName };
  };

  /** 全列表冲突统计：day -> 选择该日的自定义策略（按列表顺序），≥2 即重叠 */
  const dayChoosers = (): Record<number, ScopeStrategyItem[]> => {
    const map: Record<number, ScopeStrategyItem[]> = {};
    strategyList.forEach((it) => {
      if (it.scopeType !== "custom") return;
      it.customDates.forEach((d) => {
        (map[d] = map[d] || []).push(it);
      });
    });
    return map;
  };

  /** 冲突归一（纯函数）：重叠日期仅保留列表中靠后的策略，其余移除；返回新列表 */
  const resolveConflicts = (list: ScopeStrategyItem[]): ScopeStrategyItem[] => {
    const choosers: Record<number, ScopeStrategyItem[]> = {};
    list.forEach((it) => {
      if (it.scopeType !== "custom") return;
      it.customDates.forEach((d) => {
        (choosers[d] = choosers[d] || []).push(it);
      });
    });
    const dropByStrategy = new Map<string, Set<number>>();
    Object.entries(choosers).forEach(([day, arr]) => {
      if (arr.length < 2) return;
      const winner = arr[arr.length - 1]; // 靠后生效
      arr.forEach((it) => {
        if (it.id === winner.id) return;
        const d = Number(day);
        if (!dropByStrategy.has(it.id)) dropByStrategy.set(it.id, new Set());
        dropByStrategy.get(it.id)!.add(d);
      });
    });
    if (dropByStrategy.size === 0) return list;
    return list.map((it) => {
      const drop = dropByStrategy.get(it.id);
      if (!drop) return it;
      return { ...it, customDates: it.customDates.filter((d) => !drop.has(d)) };
    });
  };

  /** 保存单条策略：若有日期冲突先弹窗确认，确认后替换占用并固化快照 */
  const saveItem = (id: string) => {
    const cur = strategyList.find((it) => it.id === id);
    if (!cur) return;
    const { dates, byName } = conflictsOf(id);
    if (dates.length > 0) {
      setConfirmBox({
        title: "日期冲突提醒",
        message: `「${cur.name || "未命名策略"}」选中的 ${dates.length} 个日期当前由其它策略应用（如「${byName[dates[0]]}」）。保存后这些日期将改由本策略应用，并从原策略中移除。是否继续？`,
        onConfirm: () => {
          const set = new Set(dates);
          const nextList = strategyList.map((it) =>
            it.scopeType === "custom" && it.id !== id && it.customDates.some((d) => set.has(d))
              ? { ...it, customDates: it.customDates.filter((d) => !set.has(d)) }
              : it
          );
          setStrategyList(nextList);
          const nextSnaps: Record<string, ScopeStrategyItem> = {};
          nextList.forEach((it) => { nextSnaps[it.id] = JSON.parse(JSON.stringify(it)); });
          setSavedSnapshots(nextSnaps);
          showToast(`已保存，${dates.length} 个冲突日期已改由本策略应用`);
        },
      });
      return;
    }
    setSavedSnapshots((prev) => ({ ...prev, [id]: JSON.parse(JSON.stringify(cur)) }));
    showToast(`策略「${cur.name || "未命名"}」已保存`);
  };

  /** 开始模拟前：若存在日期冲突先弹窗确认，确认后按「靠后生效」归一再编译 */
  const handleSave = () => {
    const choosers = dayChoosers();
    const overlapDays = Object.entries(choosers).filter(([, arr]) => arr.length >= 2);
    if (overlapDays.length > 0) {
      const involved = new Set<string>();
      overlapDays.forEach(([, arr]) => arr.forEach((it) => involved.add(it.name || "未命名策略")));
      setConfirmBox({
        title: "日期冲突提醒",
        message: `检测到 ${overlapDays.length} 个日期被多条策略同时应用（涉及「${[...involved].slice(0, 2).join("」「")}」等 ${involved.size} 条策略）。开始模拟后，重叠日期将按「同范围靠后生效」原则由列表中靠后的策略应用，并自动从原策略中移除。是否继续？`,
        onConfirm: () => {
          const resolved = resolveConflicts(strategyList);
          setStrategyList(resolved);
          const nextSnaps: Record<string, ScopeStrategyItem> = {};
          resolved.forEach((it) => { nextSnaps[it.id] = JSON.parse(JSON.stringify(it)); });
          setSavedSnapshots(nextSnaps);
          const schedule = compileMonthSchedule(resolved);
          onSaveAndSimulate(schedule);
          showToast("已开始模拟");
        },
      });
      return;
    }
    const schedule = compileMonthSchedule();
    onSaveAndSimulate(schedule);
  };

  /** 取消单条策略的未保存修改：回滚到上次保存；从未保存过的新策略则删除 */
  const revertItem = (id: string) => {
    const snap = savedSnapshots[id];
    if (!snap) {
      removeItem(id);
      return;
    }
    setStrategyList((prev) => prev.map((it) => (it.id === id ? JSON.parse(JSON.stringify(snap)) : it)));
    showToast("已放弃未保存的修改");
  };

  /** 新增一条空白策略并直接打开右侧详情，来源/范围在详情里配置 */
  const addBlankStrategy = () => {
    const item: ScopeStrategyItem = {
      id: `sl_${Date.now()}`,
      name: "未配置策略",
      sourceType: "template",
      templateId: "tpl_weekend_july_aug",
      manualPeriods: [],
      scopeType: "custom",
      customDates: [],
    };
    setStrategyList((prev) => [...prev, item]);
    setSelectedId(item.id);
    showToast("已新增策略，请在右侧选择已有模版或切换为手动自定义");
  };

  // ---------- 编译：把「策略 + 应用范围」逐日展开为整月排程 ----------
  const compileMonthSchedule = (list: ScopeStrategyItem[] = strategyList): Record<number, MonthlyStrategyDayConfig> => {
    const schedule: Record<number, MonthlyStrategyDayConfig> = {};
    for (let day = 1; day <= DAYS_IN_MONTH; day++) {
      // 范围精确优先；同范围时列表中靠后的生效（后加覆盖先加）
      let best: ScopeStrategyItem | null = null;
      let bestRank = -1;
      list.forEach((item) => {
        if (datesCoveredBy(item).includes(day)) {
          const r = scopeRank(item.scopeType);
          if (r > bestRank || (r === bestRank && item !== best)) {
            best = item;
            bestRank = r;
          }
        }
      });

      let mode: "template" | "custom" = "template";
      let templateId = "tpl_none";
      let templateName = "无策略（未配置）";
      let customPeriods: StrategyPeriodItem[] = [];

      if (best) {
        if (best.sourceType === "manual") {
          mode = "custom";
          templateId = "tpl_manual_custom";
          templateName = best.name;
          customPeriods = best.manualPeriods;
        } else {
          const tpl = PRESET_TEMPLATES.find((t) => t.id === best.templateId) || PRESET_TEMPLATES[PRESET_TEMPLATES.length - 1];
          templateId = tpl.id;
          templateName = best.name || tpl.name;
          customPeriods = tpl.periods;
          if (tpl.id === "tpl_none") {
            mode = "template";
          }
        }
      }

      const weatherInfo = JULY_WEATHER_MAPPING[day] || { weather: "sunny" as const, label: "晴" };
      schedule[day] = {
        day: `${day}日`,
        dayNum: day,
        weekday: weekdayOf(day),
        isWeekend: isWeekendOf(day),
        hasAiRunning: false,
        mode,
        templateId,
        templateName,
        weatherType: weatherInfo.weather,
        customPeriods,
      };
    }
    return schedule;
  };

  // ---------- 右侧当前策略详情 ----------
  const displayedTpl = selected
    ? PRESET_TEMPLATES.find((t) => t.id === selected.templateId) || null
    : null;
  const displayedPeriods: StrategyPeriodItem[] = selected
    ? selected.sourceType === "manual"
      ? selected.manualPeriods
      : displayedTpl?.periods || []
    : [];
  const isManualMode = selected?.sourceType === "manual";

  /** 其它「自定义日期」策略已占用的日期 → day -> 策略名 */
  const occupiedByOther = (id: string): Record<number, string> => {
    const map: Record<number, string> = {};
    strategyList.forEach((it) => {
      if (it.id === id || it.scopeType !== "custom") return;
      it.customDates.forEach((d) => {
        if (!map[d]) map[d] = it.name || "未命名策略";
      });
    });
    return map;
  };

  /** 当前编辑策略视角下，被其它自定义日期策略占用的日期 */
  const occupiedMap = selected ? occupiedByOther(selected.id) : {};
  const toggleCustomDate = (d: number) => {
    if (!selected) return;
    const has = selected.customDates.includes(d);
    // 被其它自定义策略占用的日期允许选中，保存时提醒替换
    if (!has && occupiedMap[d]) {
      showToast(`该日期当前由「${occupiedMap[d]}」应用，保存后将以本策略为准`);
    }
    updateItem(selected.id, {
      customDates: has ? selected.customDates.filter((x) => x !== d) : [...selected.customDates, d].sort((a, b) => a - b),
    });
  };

  const addManualPeriod = () => {
    if (!selected) return;
    const newPeriod: StrategyPeriodItem = {
      id: `mp_${Date.now()}`,
      title: `计划时段${selected.manualPeriods.length + 1}`,
      timeRange: "08:30~11:30",
      chargeReserve: "--",
      dischargeReserve: "90 %",
      subStrategies: [
        {
          id: `ms_${Date.now()}_1`,
          name: "峰谷套利",
          type: "arbitrage",
          badgeColor: "border-blue-500 text-ds-info-text bg-blue-50/60",
          timeRange: "08:30 ~ 11:30",
          mode: "放电",
          power: "250",
        },
      ],
    };
    updateItem(selected.id, { manualPeriods: [...selected.manualPeriods, newPeriod] });
    showToast("已新增一个计划时段");
  };


  return (
    <div className="flex flex-col min-h-screen bg-[#F7F9FC] text-ds-text-primary">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-16 right-6 z-[70] bg-slate-900 text-white px-5 py-3 rounded-ds-card shadow-ds-2 flex items-center gap-3 text-xs font-bold border border-slate-700 animate-in fade-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-4 h-4 text-ds-primary-text" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Bar */}
      <div className="bg-ds-surface border-b border-ds-border px-6 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-ds-1">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-ds-text-secondary hover:text-ds-text-primary text-xs font-medium cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>返回</span>
          </button>
          <div className="h-4 w-px bg-ds-border-2" />
          <div className="flex items-baseline gap-2">
            <h1 className="text-sm font-black text-ds-text-primary tracking-tight">
              策略配置
            </h1>
            <span className="text-xs text-ds-text-tertiary">
              配置本次需要模拟对比的基准策略及应用范围，用于计算收益提升对比
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1.5 border border-ds-border bg-ds-subtle text-ds-text-secondary rounded-ds-block px-3 py-1.5 text-xs font-bold">
            <CalendarDays className="w-3.5 h-3.5 text-ds-text-tertiary" />
            {fullMonthLabel}
          </span>
        </div>
      </div>

      {/* Main Two-Column Body */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-5 py-5 flex items-start gap-5 pb-28">
        {/* ============ LEFT: 本次需要模拟的策略列表 ============ */}
        <aside className="w-[310px] shrink-0 rounded-ds-card border border-ds-border bg-ds-surface shadow-ds-1 flex flex-col overflow-hidden">
          <div className="flex items-center gap-1 border-b border-slate-100 px-3 py-2">
            {([
              { key: "strategies" as const, label: "策略列表" },
              { key: "simParams" as const, label: "仿真参数配置" },
            ]).map((t) => (
              <button
                key={t.key}
                onClick={() => setLeftTab(t.key)}
                className={`flex-1 px-2 py-1.5 rounded-ds-block text-ds-caption font-bold transition-colors cursor-pointer border ${
                  leftTab === t.key
                    ? "bg-ds-primary-soft text-ds-primary-text border-[var(--ds-primary-border)]"
                    : "text-ds-text-secondary hover:bg-ds-subtle border-transparent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {leftTab === "strategies" ? (
            <>
            <div className="px-4 pt-4 pb-3 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-ds-text-primary flex items-center gap-2">
                  <Layers className="w-4 h-4 text-ds-primary-text" />
                  策略列表
                </h2>
                <span className="text-ds-caption font-extrabold px-2 py-0.5 rounded-full bg-ds-subtle text-ds-text-secondary">
                  {strategyList.length} 条
                </span>
              </div>
              <p className="text-ds-caption text-ds-text-tertiary mt-1 leading-relaxed">
                本次模拟的基准策略集合，可新增或删除
              </p>
            </div>

            {/* Items */}
            <div className="flex-1 px-3 py-3 space-y-2 overflow-y-auto max-h-[calc(100vh-320px)] min-h-[240px]">
              {strategyList.length === 0 && (
                <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center gap-2 rounded-ds-card border border-dashed border-ds-border bg-ds-subtle px-4 py-8">
                  <div className="w-10 h-10 rounded-full bg-ds-subtle flex items-center justify-center text-ds-text-tertiary">
                    <Layers className="w-5 h-5 stroke-[1.5]" />
                  </div>
                  <p className="text-xs font-bold text-ds-text-secondary">暂无模拟策略</p>
                  <p className="text-ds-caption text-ds-text-tertiary">点击下方「新增策略」添加基准策略，空列表将按无策略模拟</p>
                </div>
              )}

              {strategyList.map((item) => {
                const isSel = item.id === selectedId;
                const covered = datesCoveredBy(item).length;
                const scope = SCOPE_META[item.scopeType];
                const isNone = item.sourceType === "template" && item.templateId === "tpl_none";
                const dirty = isDirty(item);
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`group rounded-ds-card border-2 px-3 py-2.5 cursor-pointer transition-all relative ${
                      isSel
                        ? "border-emerald-500 bg-emerald-50/40 shadow-ds-1"
                        : "border-ds-border bg-ds-surface hover:border-ds-border-2"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-ds-block flex items-center justify-center shrink-0 ${
                        item.sourceType === "manual"
                          ? "bg-ds-secondary-soft text-violet-600"
                          : isNone
                          ? "bg-ds-subtle text-ds-text-tertiary"
                          : "bg-ds-primary-soft text-ds-primary-text"
                      }`}>
                        {item.sourceType === "manual" ? (
                          <Settings2 className="w-3.5 h-3.5" />
                        ) : isNone ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Zap className="w-3.5 h-3.5 fill-current" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-ds-text-primary truncate leading-tight">
                          {item.name || "未命名策略"}
                        </div>
                        <div className="text-ds-caption text-ds-text-tertiary mt-0.5 leading-none">
                          {item.sourceType === "manual" ? "手动自定义策略" : "已有模版策略"}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {dirty && (
                          <span
                            className="w-2 h-2 rounded-full bg-amber-400 shadow-ds-1"
                            title="有未保存的修改"
                          />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeItem(item.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 text-ds-disabled hover:text-ds-danger-text hover:bg-ds-danger-soft p-1 rounded-ds-control transition-all shrink-0 cursor-pointer"
                          title="删除该策略"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100/90">
                      <span className={`text-ds-caption font-bold px-1.5 py-0.5 rounded-ds-control border ${
                        item.scopeType === "all"
                          ? "border-ds-border-2 bg-ds-subtle text-ds-text-secondary"
                          : "border-[var(--ds-primary-border)] bg-ds-primary-soft text-ds-primary-text"
                      }`}>
                        {scope.label}
                      </span>
                      <span className="text-ds-caption font-mono text-ds-text-tertiary">
                        覆盖 {covered} 天
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Buttons */}
            <div className="border-t border-slate-100 p-3 space-y-1.5">
              <button
                onClick={addBlankStrategy}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[var(--ds-primary-text)] hover:bg-ds-primary-soft rounded-ds-block border-2 border-dashed border-[var(--ds-primary-border)] hover:border-emerald-400 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                新增策略
              </button>
              <p className="text-ds-caption text-ds-text-tertiary leading-relaxed px-1">
                <Info className="w-3 h-3 inline -mt-0.5 mr-0.5" />
                新增后在右侧详情中选择已有策略模版或手动自定义
              </p>
            </div>
            </>
          ) : (
            <div className="flex-1 px-4 py-4 space-y-5 overflow-y-auto">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-ds-text-primary">公共参数</h3>
                  <button
                    onClick={resetSimParams}
                    className="flex items-center gap-1 text-ds-caption font-bold text-ds-text-secondary hover:bg-ds-subtle border border-ds-border px-2 py-1 rounded-ds-control transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    恢复默认
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {([
                    { key: "overLimit" as SimParamKey, label: "超限阈值", unit: "kW" },
                    { key: "reverseFlow" as SimParamKey, label: "逆流阈值", unit: "kW" },
                    { key: "socUpper" as SimParamKey, label: "SOC 上限", unit: "%" },
                    { key: "socLower" as SimParamKey, label: "SOC 下限", unit: "%" },
                  ]).map((f) => (
                    <label key={f.key} className="block">
                      <span className="text-ds-caption text-ds-text-tertiary block mb-1">{f.label}</span>
                      <span className="flex items-center gap-1 rounded-ds-block border border-ds-border bg-ds-surface px-2 py-1.5 focus-within:border-emerald-400">
                        <input
                          type="number"
                          value={simParams[f.key]}
                          onChange={(e) => setSimParams((prev) => ({ ...prev, [f.key]: e.target.value }))}
                          className="w-full min-w-0 text-xs font-bold text-ds-text-primary outline-none bg-transparent"
                        />
                        <span className="text-ds-caption text-ds-text-tertiary shrink-0">{f.unit}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <div className="mt-1.5 text-ds-caption text-ds-text-tertiary">{defaultParams.at} · 当月最早</div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold text-ds-text-primary">光伏数据</h3>
                <div className="mt-2 space-y-1.5">
                  {([
                    { key: "actual" as PvDataMode, title: "当月真实数据仿真" },
                    { key: "theory" as PvDataMode, title: "当月理论数据仿真" },
                  ]).map((m) => (
                    <button
                      key={m.key}
                      onClick={() => setPvMode(m.key)}
                      className={`w-full flex items-center gap-2 rounded-ds-block border px-2.5 py-2 text-ds-caption font-bold transition-colors cursor-pointer ${
                        pvMode === m.key
                          ? "border-[var(--ds-primary-border)] bg-ds-primary-soft text-ds-primary-text"
                          : "border-ds-border bg-ds-surface text-ds-text-secondary hover:border-ds-border-2"
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        pvMode === m.key ? "border-emerald-500" : "border-ds-border-2"
                      }`}>
                        {pvMode === m.key && <span className="w-1.5 h-1.5 rounded-full bg-ds-primary" />}
                      </span>
                      {m.title}
                    </button>
                  ))}
                </div>
              </div>

            </div>
          )}
        </aside>

        {/* ============ RIGHT: 策略详情 ============ */}
        <section className="flex-1 min-w-0 space-y-4">
          {!selected ? (
            <div className="rounded-ds-card border border-dashed border-ds-border bg-white/60 min-h-[420px] flex flex-col items-center justify-center gap-3 text-center p-10">
              <div className="w-14 h-14 rounded-full bg-ds-subtle flex items-center justify-center text-ds-text-tertiary">
                <Settings2 className="w-7 h-7 stroke-[1.5]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-ds-text-primary">未选择策略</h3>
                <p className="text-xs text-ds-text-tertiary mt-1">在左侧选择或新增一条策略后，可在此编辑其详情与应用范围</p>
              </div>
            </div>
          ) : (
            <>
              {/* Card 1: 应用范围 */}
              <div className="bg-ds-surface rounded-ds-card border border-ds-border shadow-ds-1 p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-ds-text-primary flex items-center gap-2">
                    <span className="font-mono text-ds-text-tertiary text-xs">1</span>
                    应用范围
                  </h3>
                  <p className="text-xs text-ds-text-tertiary mt-0.5">选择本策略作用于当月的日期范围</p>
                </div>

                <div className="rounded-ds-card border border-ds-border bg-ds-subtle p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-ds-caption font-bold text-ds-text-secondary flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-ds-primary-text" />
                        勾选 {monthLabel} 中应用本策略的日期
                      </span>
                      <span className="text-ds-caption text-ds-text-tertiary font-mono">已选 {selected.customDates.length} 天</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1).map((d) => {
                        const weekend = isWeekendOf(d);
                        const on = selected.customDates.includes(d);
                        const occupier = occupiedMap[d];
                        /** 异常日：不限制勾选，只做标识。全站统一一个标识，暂不展示类型与原因 */
                        const abnormal = findAbnormalDay(initialMonth, d);
                        const abnormalTitle = abnormal
                          ? `${ABNORMAL_LABEL}${occupier ? `；当前由「${occupier}」应用` : ''}`
                          : occupier ? `当前由「${occupier}」应用，选中后保存时将替换` : undefined;
                        return (
                          <button
                            key={d}
                            onClick={() => toggleCustomDate(d)}
                            title={abnormalTitle}
                            className={`relative flex flex-col items-center rounded-ds-block py-1 px-0.5 border transition-all ${
                              on
                                ? "bg-ds-primary-hover border-emerald-600 text-white shadow-ds-1 cursor-pointer"
                                : occupier
                                ? "bg-ds-surface border-dashed border-rose-300 text-ds-text-secondary hover:border-rose-400 cursor-pointer"
                                : weekend
                                ? "bg-amber-50/70 border-amber-100 text-amber-600/80 hover:border-amber-300 cursor-pointer"
                                : "bg-ds-surface border-ds-border text-ds-text-secondary hover:border-[var(--ds-primary-border)] cursor-pointer"
                            }`}
                          >
                            {/* 异常角标：不占格子空间，选中态下换成白底保证可读 */}
                            {abnormal && (
                              <span
                                className="absolute -top-1 -left-1 w-3.5 h-3.5 rounded-full flex items-center justify-center border border-white"
                                style={{ background: ABNORMAL_COLOR }}
                                title={ABNORMAL_LABEL}
                              >
                                <AlertTriangle className="w-2 h-2 text-white" strokeWidth={3} />
                              </span>
                            )}
                            {occupier && !on && (
                              <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-ds-danger" title={`已被「${occupier}」占用`} />
                            )}
                            <span className="text-ds-caption font-bold leading-none">{d}</span>
                            <span className={`text-ds-caption leading-tight mt-0.5 max-w-full truncate ${
                              on ? "text-white/80" : occupier ? "text-rose-400/90" : "text-ds-text-tertiary"
                            }`}>
                              {abnormal ? ABNORMAL_LABEL : occupier ? occupier.slice(0, 3) : `周${WEEKDAY_SHORT[(d - 1) % 7]}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-3 pt-0.5">
                      <button
                        onClick={() => {
                          const all = Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1);
                          const taken = all.filter((x) => !!occupiedMap[x]).length;
                          updateItem(selected.id, { customDates: all });
                          if (taken > 0) showToast(`已选中全部 ${all.length} 天，其中 ${taken} 天当前由其它策略应用，保存时将替换`);
                        }}
                        className="text-ds-caption font-bold text-ds-primary-text bg-ds-primary-soft hover:bg-ds-primary-soft border border-[var(--ds-primary-border)] px-2 py-1 rounded-ds-control transition-colors cursor-pointer"
                      >
                        全部
                      </button>
                      <button
                        onClick={() => {
                          const wkds = Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1).filter(
                            (x) => !isNonWorkdayOf(x)
                          );
                          const taken = wkds.filter((x) => !!occupiedMap[x]).length;
                          updateItem(selected.id, { customDates: wkds });
                          if (taken > 0) showToast(`已选中 ${wkds.length} 天，其中 ${taken} 天当前由其它策略应用，保存时将替换`);
                        }}
                        className="text-ds-caption font-bold text-ds-info-text bg-ds-info-soft hover:bg-blue-100 border border-[var(--ds-info-border)] px-2 py-1 rounded-ds-control transition-colors cursor-pointer"
                      >
                        一键选工作日
                      </button>
                      <button
                        onClick={() => {
                          const wends = Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1).filter(
                            (x) => isNonWorkdayOf(x)
                          );
                          const taken = wends.filter((x) => !!occupiedMap[x]).length;
                          updateItem(selected.id, { customDates: wends });
                          if (taken > 0) showToast(`已选中 ${wends.length} 天，其中 ${taken} 天当前由其它策略应用，保存时将替换`);
                        }}
                        className="text-ds-caption font-bold text-ds-warning-text bg-ds-warning-soft hover:bg-ds-warning-soft border border-[var(--ds-warning-border)] px-2 py-1 rounded-ds-control transition-colors cursor-pointer"
                      >
                        一键选非工作日
                      </button>
                      <button
                        onClick={() => updateItem(selected.id, { customDates: [] })}
                        className="text-ds-caption font-bold text-ds-text-secondary hover:text-ds-danger-text px-2 py-1 rounded-ds-control transition-colors cursor-pointer"
                      >
                        清空
                      </button>
                    </div>
                    {/* 异常日说明：只提示，不阻止选择 */}
                    {abnormalSet.size > 0 && (() => {
                      const picked = selected.customDates.filter((x) => abnormalSet.has(x));
                      return (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-ds-caption text-ds-text-secondary">
                          <span className="inline-flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full" style={{ background: ABNORMAL_COLOR }} />
                            异常日（可勾选，回测结果仅供参考）
                          </span>
                          <span className="text-ds-text-tertiary">本月 {abnormalSet.size} 天</span>
                          {picked.length > 0 && (
                            <span className="font-bold" style={{ color: ABNORMAL_COLOR }}>已选 {picked.length} 天：{picked.map((x) => `${x}日`).join('、')}</span>
                          )}
                        </div>
                      );
                    })()}
                </div>

              </div>

              {/* Card 2: 策略来源（紧贴时段详情） */}
              <div className="bg-ds-surface rounded-ds-card border border-ds-border shadow-ds-1 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-ds-text-primary flex items-center gap-2">
                      <span className="font-mono text-ds-text-tertiary text-xs">2</span>
                      策略来源
                    </h3>
                    <p className="text-xs text-ds-text-tertiary mt-0.5">选择已有策略模版，或在下方时段区手动自定义充放参数</p>
                  </div>

                  {/* Source Segmented */}
                  <div className="flex items-center gap-1 bg-ds-subtle p-1 rounded-ds-card">
                    <button
                      onClick={() => {
                        if (!selected || selected.sourceType === "template") return;
                        // 手动 → 模版：若此前曾是模版则恢复之，否则回落默认休息日模版
                        const isKnownTpl = PRESET_TEMPLATES.some(
                          (t) => t.id === selected.templateId && t.id !== "tpl_none"
                        );
                        const restoreId = isKnownTpl ? selected.templateId : "tpl_weekend_july_aug";
                        const tpl = PRESET_TEMPLATES.find((t) => t.id === restoreId) || null;
                        updateItem(selected.id, {
                          sourceType: "template",
                          templateId: restoreId,
                          name: tpl ? tpl.name : selected.name,
                        });
                      }}
                      className={`px-3 py-1.5 rounded-ds-block text-xs font-bold transition-all cursor-pointer ${
                        selected.sourceType === "template"
                          ? "bg-ds-surface text-ds-primary-text shadow-ds-1 border border-ds-border"
                          : "text-ds-text-secondary hover:text-ds-text-primary"
                      }`}
                    >
                      <Zap className="w-3 h-3 inline -mt-0.5 mr-1" />
                      已有模版
                    </button>
                    <button
                      onClick={() => {
                        if (!selected || selected.sourceType === "manual") return;
                        // 模版 → 手动：将当前显示的时段作为自定义起点
                        updateItem(selected.id, {
                          sourceType: "manual",
                          manualPeriods: displayedPeriods.length ? clonePeriods(displayedPeriods) : EMPTY_MANUAL_PERIODS(),
                        });
                      }}
                      className={`px-3 py-1.5 rounded-ds-block text-xs font-bold transition-all cursor-pointer ${
                        selected.sourceType === "manual"
                          ? "bg-ds-surface text-violet-700 shadow-ds-1 border border-ds-border"
                          : "text-ds-text-secondary hover:text-ds-text-primary"
                      }`}
                    >
                      <Settings2 className="w-3 h-3 inline -mt-0.5 mr-1" />
                      手动自定义
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {selected.sourceType === "template" ? (
                    /* 模版来源：名称跟随模版，不提供自定义命名 */
                    <div className="lg:col-span-2">
                      <label className="text-ds-caption font-medium text-ds-text-secondary block mb-1.5">选择策略模版</label>
                      <div className="relative">
                        <select
                          value={selected.templateId}
                          onChange={(e) => {
                            const tplId = e.target.value;
                            const tpl = PRESET_TEMPLATES.find((t) => t.id === tplId) || null;
                            updateItem(selected.id, { templateId: tplId, name: tpl ? tpl.name : selected.name });
                          }}
                          className="w-full appearance-none bg-ds-surface border border-ds-border hover:border-ds-border-2 text-ds-text-primary text-xs font-medium rounded-ds-block px-3 py-2.5 pr-8 outline-none cursor-pointer transition-colors shadow-ds-1"
                        >
                          {PRESET_TEMPLATES.filter((t) => t.id !== "tpl_none").map((tpl) => (
                            <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
                          ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-ds-text-tertiary">
                          <ChevronDown className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* 手动自定义：需要命名 */}
                      <div>
                        <label className="text-ds-caption font-medium text-ds-text-secondary block mb-1.5">策略名称</label>
                        <input
                          value={selected.name}
                          onChange={(e) => updateItem(selected.id, { name: e.target.value })}
                          placeholder="请输入策略名称"
                          className="w-full bg-ds-surface border border-ds-border hover:border-ds-border-2 text-ds-text-primary text-xs font-medium rounded-ds-block px-3 py-2.5 outline-none transition-colors shadow-ds-1 focus:border-emerald-400"
                        />
                      </div>
                      <div className="flex items-end pb-1">
                        <span className="inline-flex items-center gap-1.5 text-ds-caption font-medium text-violet-600 bg-ds-secondary-soft border border-violet-200 px-2.5 py-1.5 rounded-ds-block">
                          <Settings2 className="w-3 h-3" />
                          手动自定义 · 可在下方时段区自由增删
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Card 3: 计划时段配置详情 */}
              <div className="bg-ds-surface rounded-ds-card border border-ds-border shadow-ds-1 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-ds-text-primary flex items-center gap-2">
                      <span className="font-mono text-ds-text-tertiary text-xs">3</span>
                      计划时段配置详情

                    </h3>
                    <p className="text-xs text-ds-text-tertiary mt-0.5">
                      {isManualMode
                        ? "手动定义各时段的充放电保留率与功率参数"
                        : "所选策略模版在各时段的运行参数详情"}
                    </p>
                  </div>
                  {isManualMode && (
                    <button
                      onClick={addManualPeriod}
                      className="flex items-center gap-1 text-xs font-bold text-[var(--ds-primary-text)] hover:text-ds-primary-text bg-ds-primary-soft px-3 py-1.5 rounded-ds-block border border-[var(--ds-primary-border)] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      新增计划时段
                    </button>
                  )}
                </div>

                {displayedPeriods.length === 0 ? (
                  <div className="p-8 rounded-ds-card border border-dashed border-ds-border bg-ds-subtle text-center space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-full bg-ds-subtle flex items-center justify-center text-ds-text-tertiary">
                      <RotateCcw className="w-6 h-6 stroke-[1.5]" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-ds-text-primary">当前策略为「无策略（未配置）」</h4>
                      <p className="text-ds-caption text-ds-text-tertiary max-w-md mx-auto">
                        该策略覆盖的日期将不执行任何固定充放电基准策略，储能和光伏在基准对比中按自然自发自用状态计算。
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {displayedPeriods.map((period, pIdx) => (
                      <div key={period.id || pIdx} className="rounded-ds-card border border-ds-border overflow-hidden bg-ds-surface">
                        {/* Period Top Bar */}
                        <div className="bg-[var(--ds-bg-subtle)] px-4 py-2.5 border-b border-ds-border flex flex-wrap items-center justify-between gap-3 text-xs text-ds-text-secondary">
                          <div className="font-bold text-ds-text-primary flex items-center gap-2">
                            <span>{period.title}</span>
                          </div>
                          <div className="flex items-center gap-6 text-xs">
                            <div>
                              <span className="text-ds-text-tertiary mr-2">适用时段</span>
                              <span className="font-medium text-ds-text-primary font-mono">{period.timeRange}</span>
                            </div>
                            <div>
                              <span className="text-ds-text-tertiary mr-2">充电预留容量</span>
                              <span className="font-medium text-ds-text-primary font-mono">{period.chargeReserve}</span>
                            </div>
                            <div>
                              <span className="text-ds-text-tertiary mr-2">放电预留容量</span>
                              <span className="font-medium text-ds-text-primary font-mono">{period.dischargeReserve}</span>
                            </div>
                            {isManualMode && (
                              <button
                                onClick={() => {
                                  if (!selected) return;
                                  updateItem(selected.id, {
                                    manualPeriods: selected.manualPeriods.filter((p) => p.id !== period.id),
                                  });
                                }}
                                className="text-ds-text-tertiary hover:text-ds-danger-text transition-colors p-1 cursor-pointer"
                                title="删除该时段"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Sub Strategies */}
                        <div className="p-4 space-y-3">
                          {period.subStrategies?.map((sub, sIdx) => (
                            <div key={sub.id || sIdx} className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-ds-text-secondary font-medium">策略{sIdx + 1}</span>
                                <span className={`text-ds-caption font-bold px-2 py-0.5 rounded-ds-tag border ${sub.badgeColor}`}>
                                  {sub.name}
                                </span>
                              </div>
                              {sub.type === "arbitrage" ? (
                                <div className="border border-slate-100 rounded-ds-block overflow-hidden">
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-[var(--ds-bg-subtle)] text-ds-text-tertiary font-normal border-b border-slate-100">
                                      <tr>
                                        <th className="px-4 py-2 font-normal">适用时段</th>
                                        <th className="px-4 py-2 font-normal">充放电模式</th>
                                        <th className="px-4 py-2 font-normal">充放电功率(kW)</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      <tr className="text-ds-text-primary font-medium">
                                        <td className="px-4 py-2 font-mono">{sub.timeRange || period.timeRange}</td>
                                        <td className="px-4 py-2">{sub.mode || "放电"}</td>
                                        <td className="px-4 py-2 font-mono">{sub.power || "130"}</td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              ) : sub.type === "demand" ? (
                                <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-block border border-slate-100 flex flex-wrap items-center gap-8 text-xs text-ds-text-secondary">
                                  <div>
                                    <span className="text-ds-text-tertiary mr-2">允许充电偏移量</span>
                                    <span className="font-bold text-ds-text-primary font-mono">{sub.chargeOffset || "120 kW"}</span>
                                  </div>
                                  <div>
                                    <span className="text-ds-text-tertiary mr-2">储能允许充电阈值</span>
                                    <span className="font-bold text-ds-text-primary font-mono">{sub.chargeThreshold || "425 kW"}</span>
                                  </div>
                                </div>
                              ) : (
                                <div className="bg-[var(--ds-bg-subtle)] p-3 rounded-ds-block border border-slate-100 flex flex-wrap items-center gap-8 text-xs text-ds-text-secondary">
                                  <div>
                                    <span className="text-ds-text-tertiary mr-2">允许放电偏移量</span>
                                    <span className="font-bold text-ds-text-primary font-mono">{sub.dischargeOffset || "50 kW"}</span>
                                  </div>
                                  <div>
                                    <span className="text-ds-text-tertiary mr-2">储能允许放电阈值</span>
                                    <span className="font-bold text-ds-text-primary font-mono">{sub.dischargeThreshold || "495 kW"}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Card 4: 配置预览 */}
              <div className="bg-ds-surface rounded-ds-card border border-ds-border shadow-ds-1 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-ds-text-primary flex items-center gap-2">
                    <span className="font-mono text-ds-text-tertiary text-xs">4</span>
                    配置预览
                  </h3>
                  <span className="text-xs text-ds-text-tertiary">24小时策略时段分布（按时间顺序）</span>
                </div>
                {displayedPeriods.length === 0 ? (
                  <div className="w-full border border-dashed border-ds-border rounded-ds-block p-3 bg-[var(--ds-bg-subtle)] flex items-center justify-center min-h-[44px]">
                    <span className="text-xs text-ds-text-tertiary font-medium">⚪ 当前为无策略状态，24小时无基准充放排程约束</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="w-full border border-ds-border rounded-ds-block p-2 bg-[var(--ds-bg-subtle)] flex items-center gap-2 min-h-[44px] overflow-x-auto">
                      {[...displayedPeriods]
                        .sort((a, b) => (a.timeRange || "").localeCompare(b.timeRange || ""))
                        .map((period) => (
                          <div
                            key={period.id}
                            className="flex items-center gap-1.5 px-2.5 py-1 bg-ds-surface border border-ds-border rounded-ds-control shrink-0 shadow-ds-1"
                            title={`${period.title} · ${period.timeRange}`}
                          >
                            <span className="text-ds-caption font-bold text-ds-text-secondary font-mono border-r border-slate-100 pr-1.5">
                              {period.timeRange}
                            </span>
                            {period.subStrategies?.map((sub, i) => (
                              <span
                                key={i}
                                className={`text-ds-caption font-bold px-1.5 py-0.5 rounded-ds-tag border ${sub.badgeColor}`}
                              >
                                {sub.name}
                              </span>
                            ))}
                          </div>
                        ))}
                    </div>
                    <div className="flex items-center justify-between text-ds-caption font-mono text-ds-text-tertiary px-0.5">
                      <span>00:00</span>
                      <span>06:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>00:00</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 本条策略的保存/取消 */}
              {(() => {
                const dirty = isDirty(selected);
                return (
                  <div className={`flex items-center justify-between rounded-ds-card border p-4 transition-all ${
                    dirty
                      ? "border-[var(--ds-warning-border)] bg-amber-50/60"
                      : "border-ds-border bg-ds-surface"
                  }`}>
                    <span className="text-xs font-medium text-ds-text-secondary flex items-center gap-1.5">
                      {dirty ? (
                        <>
                          <span className="w-2 h-2 rounded-full bg-amber-400" />
                          该策略有未保存的修改
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-ds-primary-text" />
                          该策略配置已保存
                        </>
                      )}
                    </span>
                    {dirty && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => revertItem(selected.id)}
                          className="px-4 py-1.5 text-xs font-medium text-ds-text-secondary hover:bg-ds-subtle rounded-ds-block transition-colors cursor-pointer border border-ds-border"
                        >
                          取消
                        </button>
                        <button
                          onClick={() => saveItem(selected.id)}
                          className="px-5 py-1.5 text-xs font-bold bg-[var(--ds-primary)] hover:bg-[#00965b] text-white rounded-ds-block transition-all cursor-pointer shadow-ds-1 flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          保存
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </section>
      </div>

      {/* 日期冲突确认弹窗 */}
      {confirmBox && (
        <div
          className="ds-overlay "
          onClick={() => setConfirmBox(null)}
        >
          <div
            className="bg-ds-surface rounded-ds-card shadow-ds-2 max-w-md w-full p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-ds-warning-soft border border-[var(--ds-warning-border)] flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 text-amber-500" />
              </span>
              <h3 className="text-sm font-bold text-ds-text-primary">{confirmBox.title}</h3>
            </div>
            <p className="text-xs text-ds-text-secondary leading-relaxed">{confirmBox.message}</p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setConfirmBox(null)}
                className="px-4 py-2 text-xs font-medium text-ds-text-secondary hover:bg-ds-subtle rounded-ds-block border border-ds-border transition-colors cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => {
                  const fn = confirmBox.onConfirm;
                  setConfirmBox(null);
                  fn();
                }}
                className="px-5 py-2 text-xs font-bold bg-[var(--ds-primary)] hover:bg-[#00965b] text-white rounded-ds-block shadow-ds-1 transition-all cursor-pointer"
              >
                确认替换
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-ds-surface border-t border-ds-border px-6 py-3 z-40 flex items-center justify-between shadow-ds-2">
        <div className="flex items-center gap-2 text-xs text-ds-danger-text font-medium">
          <AlertCircle className="w-4 h-4 text-ds-danger-text shrink-0" />
          <span>算法模拟回测将参考本站历史真实负荷，光伏输入采用{pvMode === "actual" ? "当月真实数据" : "当月理论数据"}。</span>
        </div>
        <div className="flex items-center gap-3">
          {dirtyCount > 0 && (
            <span className="text-xs font-bold text-ds-warning-text flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              {dirtyCount} 条策略未保存，开始模拟时将自动保存
            </span>
          )}
          <button
            onClick={handleSave}
            className="px-6 py-2 text-xs font-bold bg-[var(--ds-primary)] hover:bg-[#00965b] text-white rounded-ds-block transition-all cursor-pointer shadow-ds-1 shadow-ds-1-100 flex items-center gap-1.5"
          >
            <Play className="w-4 h-4" />
            开始模拟
          </button>
        </div>
      </div>
    </div>
  );
};

export default StrategyRunConfigPage;
