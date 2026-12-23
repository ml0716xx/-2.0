import { Button } from '../design-system/components';
import React, { useCallback, useState } from "react";
import { 
  Calendar, ChevronDown, Clock, Plus, X, 
  History, Sparkles, Cpu, Bot, ChevronRight, Check 
} from "lucide-react";
import BatchOperationPanel, {
  type BatchAction,
  type BatchResult,
  datesBetween,
  ymd,
} from "./BatchOperationPanel";
import StrategyConfigPage, { type ConfigLifecycle } from "./StrategyConfigPage";

const EventPill = ({
  span,
  title,
  type,
  tag,
  isActive = true,
  isSelected = false,
  onClick,
}: {
  span: number;
  title: string;
  type: "blue" | "green" | "orange" | "gray" | "dashed-purple" | "dashed-blue" | "dashed-green" | "cyan" | "light-green" | "light-orange";
  tag?: string;
  isActive?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
}) => {
  let bgClass = "";
  let textClass = "";
  let borderClass = "border-transparent";

  switch (type) {
    case "blue": // 天盈AI智控版
      bgClass = "bg-indigo-50/95 border-[var(--ds-secondary-border)] text-ds-secondary-text font-semibold";
      textClass = "text-ds-secondary-text";
      borderClass = "border-[var(--ds-secondary-border)]";
      break;
    case "green": // AI策略测试
      bgClass = "bg-emerald-50/95 border-[var(--ds-primary-border)] text-emerald-800 font-semibold";
      textClass = "text-emerald-800";
      borderClass = "border-[var(--ds-primary-border)]";
      break;
    case "light-green": // Other tests
      bgClass = "bg-emerald-50/60 border-emerald-200/80 text-ds-primary-text";
      textClass = "text-ds-primary-text";
      borderClass = "border-emerald-200/80";
      break;
    case "light-orange": // Other templates/tests
      bgClass = "bg-amber-50/80 border-[var(--ds-warning-border)] text-ds-warning-text";
      textClass = "text-ds-warning-text";
      borderClass = "border-[var(--ds-warning-border)]";
      break;
    case "orange":
      bgClass = "bg-orange-50/80 border-orange-200 text-orange-700";
      textClass = "text-orange-700";
      borderClass = "border-orange-200";
      break;
    case "gray":
      bgClass = "bg-ds-subtle border-ds-border text-ds-text-secondary";
      textClass = "text-ds-text-secondary";
      borderClass = "border-ds-border";
      break;
    case "dashed-purple": // AI调度
      bgClass = "bg-teal-50/95 border-teal-200 text-teal-800 font-semibold";
      textClass = "text-teal-800";
      borderClass = "border-teal-200 border-dashed";
      break;
    case "dashed-blue": // Temporary/Uncommitted
      bgClass = "bg-sky-50/80 border-sky-200 text-sky-700";
      textClass = "text-sky-700";
      borderClass = "border-sky-200 border-dashed";
      break;
    case "dashed-green": // Temporary 2
      bgClass = "bg-amber-50/90 border-amber-300 text-amber-800";
      textClass = "text-amber-800";
      borderClass = "border-amber-300 border-dashed";
      break;
    case "cyan": // Sunday strategy
      bgClass = "bg-ds-secondary-soft border-violet-200 text-violet-700 font-semibold";
      textClass = "text-violet-700";
      borderClass = "border-violet-200";
      break;
  }

  /** 策略名称已统一为 天盈AI智控版 / 天盈AI专业版，判定同时兼容旧命名 */
  const isAiSchedule = title.includes("天盈AI专业版") || title.includes("AI调度") || title.includes("AI 调度");
  const isAiPlan = title.includes("天盈AI智控版") || title.includes("AI运行") || title.includes("AI排程") || title.includes("AI策略") || title.includes("AI周日");

  let borderLeftStyle = "";
  let iconNode = null;

  if (isAiSchedule) {
    // AI 调度 -> Teal color + Bot/Cpu icon
    borderLeftStyle = "border-l-[4px] border-l-teal-500 rounded-l-none";
    iconNode = <Bot className="w-3.5 h-3.5 shrink-0 text-teal-600" />;
  } else if (isAiPlan) {
    // AI 排程 / 运行 -> Indigo color + Sparkles icon
    borderLeftStyle = "border-l-[4px] border-l-indigo-600 rounded-l-none";
    iconNode = <Sparkles className="w-3.5 h-3.5 shrink-0 text-ds-secondary-text animate-pulse" />;
  }

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (onClick) onClick();
      }}
      className={`h-[30px] rounded-ds-control px-3 flex items-center shadow-ds-1 cursor-pointer transition-all mb-2 ${bgClass} ${borderClass} border ${borderLeftStyle} ${
        !isActive ? "opacity-50 border border-current border-dashed" : ""
      } ${
        isSelected
          ? "ring-2 ring-indigo-600 ring-offset-2 z-10 relative scale-[1.01]"
          : "hover:opacity-90"
      }`}
      style={{
        gridColumn: `span ${span}`,
      }}
      title={title}
    >
      <div className="flex w-full items-center justify-between min-w-0">
        <div className="flex items-center gap-1.5 truncate">
          {!isActive && (
            <div className="w-1.5 h-1.5 rounded-ds-pill border border-current opacity-60"></div>
          )}
          {iconNode}
          <span className="text-ds-secondary font-semibold truncate">{title}</span>
        </div>
        {tag && (
          <span className="shrink-0 text-ds-caption font-semibold opacity-80 pl-2">
            {tag}
          </span>
        )}
      </div>
    </div>
  );
};

/* --------------------------------------------------------------------------
   日历日格
   --------------------------------------------------------------------------
   日历原来是 35 个手写的 div，没法点、也没法标。改成按日期生成：
   批量态下每一格可点，命中循环规则的日子填实心，区间内未命中的留浅底。
   ========================================================================== */

const CAL_WEEKS: string[][] = (() => {
  const weeks: string[][] = [];
  for (let w = 0; w < 5; w++) {
    const row: string[] = [];
    for (let i = 0; i < 7; i++) row.push(ymd(new Date(2026, 5, 29 + w * 7 + i)));
    weeks.push(row);
  }
  return weeks;
})();

const TODAY = "2026-07-10";

const DayCell = ({
  date,
  batchMode,
  selected,
  hit,
  done,
  onClick,
}: {
  /** 项目未装 @types/react，JSX.IntrinsicAttributes 不参与校验，key 要自己声明 */
  key?: string;
  date: string;
  batchMode: boolean;
  selected: boolean;
  hit: boolean;
  done: BatchAction | null;
  onClick: (d: string) => void;
}) => {
  const outside = !date.startsWith("2026-07");
  const isToday = date === TODAY;

  const label = (
    <span
      className={
        isToday
          ? "inline-flex items-center justify-center w-6 h-6 rounded-ds-pill bg-ds-primary text-white font-semibold text-ds-secondary"
          : `text-ds-h3 ${outside ? "font-semibold text-ds-disabled" : "font-semibold text-ds-text-primary"}`
      }
    >
      {date.slice(8)}
    </span>
  );

  return (
    <div
      role={batchMode ? "button" : undefined}
      onClick={batchMode ? () => onClick(date) : undefined}
      className={`h-10 flex items-center px-2 z-10 rounded-ds-control select-none transition-colors ${
        batchMode ? "cursor-pointer" : ""
      } ${
        hit
          ? "bg-ds-primary"
          : selected
            ? "bg-ds-primary-soft"
            : batchMode
              ? "hover:bg-ds-subtle"
              : ""
      }`}
      title={batchMode ? `${date}　点击选择区间` : date}
    >
      <div className="w-full flex items-center justify-between gap-1">
        <span className={hit ? "text-white" : undefined}>{label}</span>
        {isToday ? (
          <span
            className={`text-ds-caption font-semibold px-1.5 py-0.5 rounded-ds-control flex items-center gap-0.5 shrink-0 ${
              hit
                ? "bg-white/20 text-white border border-white/30"
                : "text-ds-primary-text bg-ds-primary-soft border border-emerald-100"
            }`}
          >
            <Bot className="w-2.5 h-2.5" /> 今日调度
          </span>
        ) : (
          done && <span className={`w-1.5 h-1.5 rounded-ds-pill ${hit ? "bg-white/70" : "bg-ds-primary"}`} />
        )}
      </div>
    </div>
  );
};

interface StrategySchedulePage2Props {
  lifecycle?: ConfigLifecycle;
  onActivate?: () => void;
  onSwitchLifecycle?: (l: ConfigLifecycle) => void;
}

const StrategySchedulePage2: React.FC<StrategySchedulePage2Props> = ({
  lifecycle = 'presale',
  onActivate,
  onSwitchLifecycle,
}) => {
  /* 策略运行下两个 tab：排期 / 策略组合列表（后者从策略配置搬过来的） */
  const [view, setView] = useState<"schedule" | "comboList">("schedule");
  const [selectedMonth, setSelectedMonth] = useState("2026-07");
  const [selectedEventId, setSelectedEventId] = useState("e_airun");
  const [configTab, setConfigTab] = useState<"ai-run" | "ai-schedule">("ai-run");
  const [isEffective, setIsEffective] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedTimeStr, setSelectedTimeStr] = useState("2026-07-10 09:45");

  /* ---- 批量操作：区间在日历上选，动作和规则在右栏 ---- */
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const [selStart, setSelStart] = useState("");
  const [selEnd, setSelEnd] = useState("");
  const [hitDates, setHitDates] = useState<string[]>([]);
  const [batchAction, setBatchAction] = useState<BatchAction | null>(null);
  /** 已提交的日子 → 动作，日历上留一个小绿点 */
  const [submitted, setSubmitted] = useState<Record<string, BatchAction>>({});
  const [batchToast, setBatchToast] = useState("");
  const [lastBatch, setLastBatch] = useState<{ dates: string[] } | null>(null);

  // Controlled collapse states for the time slots
  const [expandedSlots, setExpandedSlots] = useState<Record<string, boolean>>({
    slot1: false,
    slot2: false,
    slot3: true,
    slot4: false,
    slot5: false,
  });

  const toggleSlot = (slot: string) => {
    setExpandedSlots((prev) => ({
      ...prev,
      [slot]: !prev[slot],
    }));
  };

  const clearSelection = () => {
    setSelStart("");
    setSelEnd("");
    setHitDates([]);
    setBatchAction(null);
  };

  /* 第一次点定起点，第二次点定终点；再点则重开一段 */
  const pickDay = (d: string) => {
    if (!selStart || (selStart && selEnd)) {
      setSelStart(d);
      setSelEnd("");
      return;
    }
    if (d < selStart) {
      setSelStart(d);
      setSelEnd("");
      return;
    }
    setSelEnd(d);
  };

  const exitBatch = () => {
    setIsBatchOpen(false);
    clearSelection();
    /* 已提交的留痕不随退出清掉，退出去还能在日历上看到铺过哪些天 */
  };

  /** 面板回传命中日期，日历据此高亮 */
  const handlePreview = useCallback((dates: string[]) => setHitDates(dates), []);

  const handleBatchSubmit = (r: BatchResult) => {
    setLastBatch({ dates: r.dates });
    setSubmitted((prev) => {
      const next = { ...prev };
      r.dates.forEach((d) => (next[d] = r.action));
      return next;
    });
    setBatchToast(
      `${r.action}已提交：${r.start.slice(5)} ~ ${(r.end || r.start).slice(5)} · ${r.detail}`,
    );
    clearSelection();
    window.setTimeout(() => setBatchToast(""), 6000);
  };

  const undoBatch = () => {
    if (!lastBatch) return;
    setSubmitted((prev) => {
      const next = { ...prev };
      lastBatch.dates.forEach((d) => delete next[d]);
      return next;
    });
    setLastBatch(null);
    setBatchToast("已撤销上一次批量操作");
    window.setTimeout(() => setBatchToast(""), 2000);
  };

  const rangeDates = datesBetween(selStart, selEnd || selStart);
  const hitSet = new Set(hitDates);
  const rangeSet = new Set(rangeDates);

  const historyRecords = [
    "2026-07-10 09:45",
    "2026-07-10 09:30",
    "2026-07-10 09:15",
    "2026-07-10 09:00",
    "2026-07-10 08:45",
    "2026-07-10 08:30",
    "2026-07-10 08:15",
    "2026-07-10 08:00",
    "2026-07-10 07:45",
    "2026-07-10 07:30",
    "2026-07-10 07:15",
  ];

  const strategyData = {
    e_airun: { name: "天盈AI智控版", dateStr: "2026-07-10", isActive: true },
    e_aischedule: { name: "天盈AI专业版", dateStr: "2026-07-10", isActive: true },
    e_template6: { name: "六月策略模板", dateStr: "2026-06-29", isActive: false },
    e_temp0701: { name: "临时_0701", dateStr: "2026-07-01", isActive: false },
    e_template7: { name: "七月策略模板", dateStr: "2026-07-01", isActive: false },
    e_sunday: { name: "AI周日测试", dateStr: "2026-07-05", isActive: true },
    e_temp0709: { name: "临时_0709", dateStr: "2026-07-09", isActive: false },
  };

  const currentStrategy =
    strategyData[selectedEventId as keyof typeof strategyData] ||
    strategyData.e_airun;

  return (
    <div className="p-3 sm:p-4 h-full overflow-hidden bg-[var(--ds-bg-subtle)] flex flex-col">
      {/* Header：两个 tab；月份与批量操作只在排期态出现 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 shrink-0 gap-3">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-6">
            {([
              ['schedule', '策略排期'],
              ['comboList', '策略组合列表'],
            ] as [typeof view, string][]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setView(key)}
                className={`relative pb-1 text-ds-display font-semibold tracking-tight transition-colors ${
                  view === key ? 'text-ds-text-primary' : 'text-ds-disabled hover:text-ds-text-secondary'
                }`}
              >
                {label}
                <span
                  className={`absolute left-0 right-0 -bottom-1 h-[3px] rounded-ds-pill transition-all ${
                    view === key ? 'bg-ds-primary' : 'bg-transparent'
                  }`}
                />
              </button>
            ))}
          </div>
          {view === "schedule" && (
            <>
              <span className="px-2.5 py-1 bg-ds-primary-soft border border-emerald-100 text-ds-primary-text rounded-ds-pill text-ds-secondary font-semibold flex items-center gap-1 shadow-ds-1 shadow-ds-1-50 shrink-0">
                <Bot className="w-3.5 h-3.5 text-ds-primary-text animate-pulse" />
                天盈AI【专业版】
              </span>
              <div className="flex items-center gap-2 border border-ds-border bg-ds-surface rounded-ds-block px-3 py-1.5 shadow-ds-1">
                <Calendar className="w-4 h-4 text-ds-text-tertiary" />
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-transparent text-ds-h3 font-semibold outline-none text-ds-text-primary w-28 cursor-pointer"
                />
              </div>
            </>
          )}
        </div>
        {view === "schedule" && (
          <div>
            <button
              onClick={() => setIsBatchOpen((v) => !v)}
              className={`px-5 py-2 text-ds-h3 font-semibold rounded-ds-card transition-all ${
                isBatchOpen
                  ? "bg-ds-surface text-ds-primary-text border border-emerald-500 shadow-ds-1"
                  : "bg-ds-primary hover:bg-ds-primary-hover text-white shadow-ds-2 shadow-ds-1-100"
              }`}
            >
              {isBatchOpen ? "退出批量" : "批量操作"}
            </button>
          </div>
        )}
      </div>

      {view === "comboList" ? (
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <StrategyConfigPage
            view="comboList"
            lifecycle={lifecycle}
            onActivate={onActivate}
            onSwitchLifecycle={onSwitchLifecycle}
          />
        </div>
      ) : (
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-4 min-h-0">
        {/* Left: Calendar View */}
        <div
          className="bg-ds-surface p-4 rounded-ds-card shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-slate-100 flex flex-col h-full overflow-y-auto"
          style={{ scrollbarWidth: "none" }}
        >
          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-x-4 mb-3 shrink-0">
            {["周一", "周二", "周三", "周四", "周五", "周六", "周日"].map(
              (day, i) => (
                <div
                  key={day}
                  className={`text-center text-ds-body font-semibold ${
                    i >= 5 ? "text-ds-danger-text" : "text-ds-text-secondary"
                  }`}
                >
                  {day}
                </div>
              ),
            )}
          </div>

          <div className="flex flex-col gap-4 min-w-[750px]">
            {/* Week 1 (June 29 - July 05) */}
            <div className="grid grid-cols-7 gap-x-4 relative">
              {/* Day numbers */}
              {CAL_WEEKS[0].map((d) => (
                <DayCell
                  key={d}
                  date={d}
                  batchMode={isBatchOpen}
                  selected={rangeSet.has(d)}
                  hit={hitSet.has(d)}
                  done={submitted[d] ?? null}
                  onClick={pickDay}
                />
              ))}

              {/* Row 1 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 mt-1 z-10">
                <div className="col-span-5"></div>
                <EventPill
                  type="dashed-blue"
                  span={2}
                  title="七月策略模板 (周六日固定)"
                  isActive={true}
                  isSelected={selectedEventId === "e_template7"}
                  onClick={() => setSelectedEventId("e_template7")}
                />
              </div>

              {/* Row 2 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <div className="col-span-2"></div>
                <EventPill
                  type="dashed-blue"
                  span={1}
                  title="临时_0701"
                  isActive={true}
                  isSelected={selectedEventId === "e_temp0701"}
                  onClick={() => setSelectedEventId("e_temp0701")}
                />
                <div className="col-span-4"></div>
              </div>

              {/* Row 3 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <EventPill
                  type="light-orange"
                  span={2}
                  title="六月策略模板 连续策略(06/29-06/30)"
                  isActive={true}
                  isSelected={selectedEventId === "e_template6"}
                  onClick={() => setSelectedEventId("e_template6")}
                />
                <EventPill
                  type="dashed-blue"
                  span={1}
                  title="七月策略模板"
                  isActive={true}
                  isSelected={selectedEventId === "e_template7"}
                  onClick={() => setSelectedEventId("e_template7")}
                />
                <div className="col-span-4"></div>
              </div>

              {/* backgrounds */}
              <div className="absolute inset-0 grid grid-cols-7 gap-x-4 pointer-events-none z-0">
                {[...Array(7)].map((_, i) => (
                  <div
                    key={i}
                    className="rounded-ds-card border-2 border-transparent bg-ds-subtle -mx-1 -my-2 h-[155px]"
                  ></div>
                ))}
              </div>
            </div>

            {/* Week 2 (July 06 - July 12) */}
            <div className="grid grid-cols-7 gap-x-4 relative group mt-2">
              {/* Day numbers */}
              {CAL_WEEKS[1].map((d) => (
                <DayCell
                  key={d}
                  date={d}
                  batchMode={isBatchOpen}
                  selected={rangeSet.has(d)}
                  hit={hitSet.has(d)}
                  done={submitted[d] ?? null}
                  onClick={pickDay}
                />
              ))}

              {/* Row 1 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 mt-1 z-10">
                <div className="col-span-1"></div>
                <EventPill
                  type="blue"
                  span={4}
                  title="天盈AI智控版 连续策略(07/07-07/10)"
                  isActive={true}
                  isSelected={selectedEventId === "e_airun"}
                  onClick={() => {
                    setSelectedEventId("e_airun");
                    setConfigTab("ai-run");
                  }}
                />
                <EventPill
                  type="dashed-blue"
                  span={2}
                  title="七月策略模板 (周六日固定)"
                  isActive={true}
                  isSelected={selectedEventId === "e_template7"}
                  onClick={() => setSelectedEventId("e_template7")}
                />
              </div>

              {/* Row 2 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <div className="col-span-1"></div>
                <EventPill
                  type="dashed-purple"
                  span={2}
                  title="天盈AI专业版 连续策略(07/07-07/08)"
                  isActive={true}
                  isSelected={selectedEventId === "e_aischedule"}
                  onClick={() => {
                    setSelectedEventId("e_aischedule");
                    setConfigTab("ai-schedule");
                  }}
                />
                <EventPill
                  type="dashed-green"
                  span={1}
                  title="临时_0709"
                  isActive={true}
                  isSelected={selectedEventId === "e_temp0709"}
                  onClick={() => setSelectedEventId("e_temp0709")}
                />
                <EventPill
                  type="dashed-purple"
                  span={1}
                  title="天盈AI专业版 (07/10)"
                  isActive={true}
                  isSelected={selectedEventId === "e_aischedule"}
                  onClick={() => {
                    setSelectedEventId("e_aischedule");
                    setConfigTab("ai-schedule");
                  }}
                />
                <div className="col-span-2"></div>
              </div>

              {/* Row 3 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <div className="col-span-2"></div>
                <EventPill
                  type="dashed-purple"
                  span={1}
                  title="天盈AI专业版"
                  isActive={true}
                  isSelected={selectedEventId === "e_aischedule"}
                  onClick={() => {
                    setSelectedEventId("e_aischedule");
                    setConfigTab("ai-schedule");
                  }}
                />
                <EventPill
                  type="dashed-purple"
                  span={1}
                  title="天盈AI专业版"
                  isActive={true}
                  isSelected={selectedEventId === "e_aischedule"}
                  onClick={() => {
                    setSelectedEventId("e_aischedule");
                    setConfigTab("ai-schedule");
                  }}
                />
                <div className="col-span-3"></div>
              </div>

              {/* backgrounds with highlight on Fri 10th */}
              <div className="absolute inset-0 grid grid-cols-7 gap-x-4 pointer-events-none z-0 h-[175px]">
                {[...Array(7)].map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-ds-card h-full -mx-1 -my-2 transition-colors ${
                      i === 4
                        ? "border-2 border-emerald-500 bg-emerald-50/10 shadow-[0_0_0_4px_rgba(16,185,129,0.1)]"
                        : "bg-ds-subtle border-2 border-transparent hover:border-ds-border"
                    }`}
                  ></div>
                ))}
              </div>
            </div>

            {/* Week 3 (July 13 - July 19) */}
            <div className="grid grid-cols-7 gap-x-4 relative mt-10">
              {CAL_WEEKS[2].map((d) => (
                <DayCell
                  key={d}
                  date={d}
                  batchMode={isBatchOpen}
                  selected={rangeSet.has(d)}
                  hit={hitSet.has(d)}
                  done={submitted[d] ?? null}
                  onClick={pickDay}
                />
              ))}

              {/* Row 1 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 mt-1 z-10">
                <EventPill
                  type="blue"
                  span={5}
                  title="天盈AI智控版 连续策略(07/13-07/17)"
                  isActive={true}
                  isSelected={selectedEventId === "e_airun"}
                  onClick={() => {
                    setSelectedEventId("e_airun");
                    setConfigTab("ai-run");
                  }}
                />
                <EventPill
                  type="dashed-blue"
                  span={2}
                  title="七月策略模板 (周六日固定)"
                  isActive={true}
                  isSelected={selectedEventId === "e_template7"}
                  onClick={() => setSelectedEventId("e_template7")}
                />
              </div>

              {/* Row 2 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <EventPill
                  type="dashed-purple"
                  span={5}
                  title="天盈AI专业版 连续策略(07/13-07/17)"
                  isActive={true}
                  isSelected={selectedEventId === "e_aischedule"}
                  onClick={() => {
                    setSelectedEventId("e_aischedule");
                    setConfigTab("ai-schedule");
                  }}
                />
                <div className="col-span-2"></div>
              </div>

              {/* Row 3 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <div className="col-span-7"></div>
              </div>

              <div className="absolute inset-0 grid grid-cols-7 gap-x-4 pointer-events-none z-0 h-[155px]">
                {[...Array(7)].map((_, i) => (
                  <div
                    key={i}
                    className="rounded-ds-card border-2 border-transparent bg-ds-subtle -mx-1 -my-2 h-full hover:border-ds-border transition-colors"
                  ></div>
                ))}
              </div>
            </div>

            {/* Week 4 (July 20 - July 26) */}
            <div className="grid grid-cols-7 gap-x-4 relative mt-10">
              {CAL_WEEKS[3].map((d) => (
                <DayCell
                  key={d}
                  date={d}
                  batchMode={isBatchOpen}
                  selected={rangeSet.has(d)}
                  hit={hitSet.has(d)}
                  done={submitted[d] ?? null}
                  onClick={pickDay}
                />
              ))}

              {/* Row 1 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 mt-1 z-10">
                <EventPill
                  type="blue"
                  span={5}
                  title="天盈AI智控版 连续策略(07/20-07/24)"
                  isActive={true}
                  isSelected={selectedEventId === "e_airun"}
                  onClick={() => {
                    setSelectedEventId("e_airun");
                    setConfigTab("ai-run");
                  }}
                />
                <EventPill
                  type="dashed-blue"
                  span={2}
                  title="七月策略模板 (周六日固定)"
                  isActive={true}
                  isSelected={selectedEventId === "e_template7"}
                  onClick={() => setSelectedEventId("e_template7")}
                />
              </div>

              {/* Row 2 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <EventPill
                  type="dashed-purple"
                  span={5}
                  title="天盈AI专业版 连续策略(07/20-07/24)"
                  isActive={true}
                  isSelected={selectedEventId === "e_aischedule"}
                  onClick={() => {
                    setSelectedEventId("e_aischedule");
                    setConfigTab("ai-schedule");
                  }}
                />
                <div className="col-span-2"></div>
              </div>

              {/* Row 3 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <div className="col-span-7"></div>
              </div>

              <div className="absolute inset-0 grid grid-cols-7 gap-x-4 pointer-events-none z-0 h-[155px]">
                {[...Array(7)].map((_, i) => (
                  <div
                    key={i}
                    className="rounded-ds-card border-2 border-transparent bg-ds-subtle -mx-1 -my-2 h-full hover:border-ds-border transition-colors"
                  ></div>
                ))}
              </div>
            </div>

            {/* Week 5 (July 27 - Aug 02) */}
            <div className="grid grid-cols-7 gap-x-4 relative mt-10">
              {CAL_WEEKS[4].map((d) => (
                <DayCell
                  key={d}
                  date={d}
                  batchMode={isBatchOpen}
                  selected={rangeSet.has(d)}
                  hit={hitSet.has(d)}
                  done={submitted[d] ?? null}
                  onClick={pickDay}
                />
              ))}

              {/* Row 1 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 mt-1 z-10">
                <EventPill
                  type="blue"
                  span={5}
                  title="天盈AI智控版 连续策略(07/27-07/31)"
                  isActive={true}
                  isSelected={selectedEventId === "e_airun"}
                  onClick={() => {
                    setSelectedEventId("e_airun");
                    setConfigTab("ai-run");
                  }}
                />
                <EventPill
                  type="dashed-blue"
                  span={2}
                  title="七月策略模板 (周六日固定)"
                  isActive={true}
                  isSelected={selectedEventId === "e_template7"}
                  onClick={() => setSelectedEventId("e_template7")}
                />
              </div>

              {/* Row 2 events */}
              <div className="col-span-7 grid grid-cols-7 gap-x-4 z-10">
                <EventPill
                  type="dashed-purple"
                  span={5}
                  title="天盈AI专业版 连续策略(07/27-07/31)"
                  isActive={true}
                  isSelected={selectedEventId === "e_aischedule"}
                  onClick={() => {
                    setSelectedEventId("e_aischedule");
                    setConfigTab("ai-schedule");
                  }}
                />
                <div className="col-span-2"></div>
              </div>

              <div className="absolute inset-0 grid grid-cols-7 gap-x-4 pointer-events-none z-0 h-[140px]">
                {[...Array(7)].map((_, i) => (
                  <div
                    key={i}
                    className="rounded-ds-card border-2 border-transparent bg-ds-subtle -mx-1 -my-2 h-full hover:border-ds-border transition-colors"
                  ></div>
                ))}
              </div>
            </div>
          </div>

          {/* 策略来源标注 Bottom Legend */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-4 text-ds-secondary font-semibold text-ds-text-secondary shrink-0">
            <span className="text-ds-text-tertiary">策略来源标注：</span>
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-ds-secondary-soft border border-indigo-100/50 rounded-ds-block text-ds-secondary-text">
              <Sparkles className="w-3.5 h-3.5 text-ds-secondary-text animate-pulse" />
              <span>天盈AI智控版</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-ds-primary-soft border border-emerald-100/50 rounded-ds-block text-ds-primary-text">
              <Bot className="w-3.5 h-3.5 text-ds-primary-text" />
              <span>天盈AI专业版</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-ds-subtle border border-ds-border rounded-ds-block text-ds-text-secondary">
              <span className="w-1.5 h-1.5 rounded-ds-pill bg-slate-400"></span>
              <span>自定义/固定策略</span>
            </div>
          </div>

          {/* 批量模式底条：跟着滚动停在日历卡片底部 */}
          {isBatchOpen && (
            <div className="sticky bottom-0 z-20 -mx-4 -mb-4 mt-3 px-4 py-2.5 bg-white/95 backdrop-blur border-t border-slate-100 flex items-center justify-between gap-3">
              {selStart ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-ds-control bg-ds-primary text-white text-ds-caption font-semibold shrink-0">
                      已选 {rangeDates.length} 天
                    </span>
                    <span className="text-ds-secondary font-mono font-semibold text-ds-text-primary truncate">
                      {selStart.slice(5)} → {(selEnd || selStart).slice(5)}
                    </span>
                    {hitDates.length > 0 && hitDates.length !== rangeDates.length && (
                      <span className="text-ds-caption text-ds-text-tertiary shrink-0">命中 {hitDates.length} 天</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      onClick={clearSelection}
                      variant="tertiary" size="sm"
                    >
                      重选
                    </Button>
                    <Button
                      onClick={exitBatch}
                      variant="ghost" size="sm"
                    >
                      退出
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-ds-secondary text-ds-text-secondary">
                    批量模式：在日历上点起始日，再点结束日
                  </span>
                  <Button
                    onClick={exitBatch}
                    variant="tertiary" size="sm" className="shrink-0"
                  >
                    退出
                  </Button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: 右侧详情栏；批量操作打开时原地切换成批量面板 */}
        {isBatchOpen ? (
          <BatchOperationPanel
            start={selStart}
            end={selEnd}
            action={batchAction}
            onActionChange={setBatchAction}
            onRangeChange={(s, e) => {
              setSelStart(s);
              setSelEnd(e);
            }}
            onPreviewChange={handlePreview}
            onClearSelection={clearSelection}
            onSubmit={handleBatchSubmit}
            onClose={exitBatch}
          />
        ) : (
        <div className="bg-ds-surface rounded-ds-card shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-slate-100 flex flex-col h-full overflow-hidden relative">
          
          {/* Main Config Sidebar Header */}
          <div className="p-4 pb-3 border-b border-slate-100 shrink-0 flex justify-between items-center">
            <h3 className="text-ds-h2 font-semibold text-ds-text-primary">
              策略配置
            </h3>
            <div className="px-2.5 py-1 bg-ds-secondary-soft text-ds-secondary-text text-ds-secondary font-semibold rounded-ds-block tracking-tight">
              2026-07-10
            </div>
          </div>

          <div
            className="flex-1 overflow-y-auto p-4"
            style={{ scrollbarWidth: "none" }}
          >
            {/* Strategy Selector Tabs */}
            <div className="flex border-b border-slate-150 mb-6 items-center">
              <button
                onClick={() => setConfigTab("ai-run")}
                className={`pb-3 flex items-center gap-1.5 cursor-pointer text-ds-h3 font-semibold transition-all border-b-2 relative ${
                  configTab === "ai-run"
                    ? "border-emerald-500 text-ds-text-primary"
                    : "border-transparent text-ds-text-tertiary hover:text-ds-text-secondary"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-ds-pill bg-ds-primary animate-pulse"></span>
                天盈AI智控版
              </button>
              <button
                onClick={() => setConfigTab("ai-schedule")}
                className={`pb-3 flex items-center gap-1.5 cursor-pointer text-ds-h3 font-semibold transition-all border-b-2 ml-6 ${
                  configTab === "ai-schedule"
                    ? "border-emerald-500 text-ds-text-primary"
                    : "border-transparent text-ds-text-tertiary hover:text-ds-text-secondary"
                }`}
              >
                天盈AI专业版
              </button>
              <div className="ml-auto pb-3 flex items-center">
                <Button variant="tertiary" size="sm" className="w-6 flex items-center justify-center">
                  <Plus className="w-3.5 h-3.5 font-semibold" />
                </Button>
              </div>
            </div>

            {/* 策略状态 Section */}
            <div className="flex items-center justify-between mb-6">
              <span className="text-ds-h3 font-semibold text-ds-text-primary">
                策略状态
              </span>
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1 text-ds-secondary font-semibold text-ds-primary-text">
                  <span className="w-1.5 h-1.5 rounded-ds-pill bg-ds-primary animate-pulse"></span>
                  生效中
                </span>
                <button 
                  onClick={() => setIsEffective(!isEffective)}
                  className={`w-12 h-6 rounded-ds-pill p-0.5 cursor-pointer transition-all ${
                    isEffective ? "bg-ds-primary flex justify-end" : "bg-ds-border-2 flex justify-start"
                  }`}
                >
                  <div className="w-5 h-5 bg-ds-surface rounded-ds-pill flex items-center justify-center shadow-ds-1">
                    <span className="text-ds-caption font-semibold text-ds-primary-text">
                      ON
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* AI elements inside AI schedule details (Only if in ai-schedule tab) */}
            {configTab === "ai-schedule" && (
              <div className="mb-6 p-4 rounded-ds-card border border-emerald-100 bg-emerald-50/20 flex items-center justify-between shadow-ds-1 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-ds-pill blur-xl pointer-events-none"></div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-ds-card bg-emerald-500/10 flex items-center justify-center text-ds-primary-text relative shrink-0">
                    <Bot className="w-5 h-5 animate-bounce" />
                    <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-ds-pill bg-ds-primary opacity-75"></span>
                      <span className="relative inline-flex rounded-ds-pill h-2.5 w-2.5 bg-ds-primary"></span>
                    </span>
                  </div>
                  <div>
                    <h4 className="text-ds-secondary font-semibold text-ds-text-primary">AI 智能调度算法</h4>
                    <p className="text-ds-caption font-semibold text-ds-primary-text mt-0.5 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-ds-pill bg-ds-primary animate-pulse"></span>
                      算法正在实时运行中
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-ds-pill bg-ds-primary text-white text-ds-caption font-semibold tracking-wide flex items-center gap-1 shadow-ds-1">
                    已使能
                  </span>
                </div>
              </div>
            )}

            {/* Time Slot Configurations */}
            <div className="space-y-4">
              {configTab === "ai-run" ? (
                <>
                  {/* Slot 1 */}
                  <div className="border border-slate-100 rounded-ds-card overflow-hidden shadow-ds-1 bg-ds-surface">
                    <button
                      onClick={() => toggleSlot("slot1")}
                      className="w-full flex items-center justify-between p-4 bg-ds-subtle hover:bg-ds-subtle transition-colors border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-ds-secondary font-semibold text-ds-text-tertiary">时段1</span>
                        <span className="text-ds-h3 font-semibold text-ds-text-primary font-mono">00:00~04:00</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-ds-text-tertiary transition-transform duration-200 ${expandedSlots.slot1 ? "rotate-180" : ""}`} />
                    </button>
                    {expandedSlots.slot1 && (
                      <div className="p-4 space-y-2 animate-in fade-in duration-200 text-ds-secondary text-ds-text-secondary font-semibold">
                        <div>充电预留容量: <span className="text-ds-text-primary font-semibold">20%</span></div>
                        <div>放电预留容量: <span className="text-ds-text-primary font-semibold">5%</span></div>
                      </div>
                    )}
                  </div>

                  {/* Slot 2 */}
                  <div className="border border-slate-100 rounded-ds-card overflow-hidden shadow-ds-1 bg-ds-surface">
                    <button
                      onClick={() => toggleSlot("slot2")}
                      className="w-full flex items-center justify-between p-4 bg-ds-subtle hover:bg-ds-subtle transition-colors border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-ds-secondary font-semibold text-ds-text-tertiary">时段2</span>
                        <span className="text-ds-h3 font-semibold text-ds-text-primary font-mono">04:00~06:00</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-ds-text-tertiary transition-transform duration-200 ${expandedSlots.slot2 ? "rotate-180" : ""}`} />
                    </button>
                    {expandedSlots.slot2 && (
                      <div className="p-4 space-y-2 animate-in fade-in duration-200 text-ds-secondary text-ds-text-secondary font-semibold">
                        <div>充电预留容量: <span className="text-ds-text-primary font-semibold">10%</span></div>
                        <div>放电预留容量: <span className="text-ds-text-primary font-semibold">10%</span></div>
                      </div>
                    )}
                  </div>

                  {/* Slot 3 - The Active One Matching Screenshot Layout */}
                  <div className="border border-slate-100 rounded-ds-card overflow-hidden shadow-ds-1 bg-ds-surface">
                    <button
                      onClick={() => toggleSlot("slot3")}
                      className="w-full flex items-center justify-between p-4 bg-ds-subtle hover:bg-ds-subtle transition-colors border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-ds-secondary font-semibold text-ds-text-tertiary">时段3</span>
                        <span className="text-ds-h3 font-semibold text-ds-text-primary font-mono">06:00~11:00</span>
                        <span className="ml-2 px-2 py-0.5 rounded-ds-tag bg-ds-primary text-white text-ds-caption font-semibold leading-none uppercase">
                          正在生效
                        </span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-ds-text-tertiary transition-transform duration-200 ${expandedSlots.slot3 ? "rotate-180" : ""}`} />
                    </button>
                    
                    {expandedSlots.slot3 && (
                      <div className="p-4 space-y-4 animate-in fade-in duration-200">
                        {/* Parameter Grid */}
                        <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-ds-secondary font-semibold text-ds-text-secondary">
                          <div>
                            充电预留容量 <span className="text-ds-text-primary font-semibold ml-1">-- %</span>
                          </div>
                          <div>
                            放电预留容量 <span className="text-ds-text-primary font-semibold ml-1">50 %</span>
                          </div>
                          <div className="col-span-2">
                            可逆流阈值 <span className="text-ds-text-primary font-semibold ml-1">-10 kW</span>
                          </div>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-dashed border-ds-border my-2"></div>

                        {/* AI Active Running Section Banner Box */}
                        <div className="border border-blue-100 rounded-ds-card overflow-hidden shadow-ds-1">
                          {/* Banner Header */}
                          <div className="bg-[var(--ds-secondary)] text-white px-3 py-2 flex items-center gap-2">
                            <div className="w-5 h-5 rounded-ds-control bg-white/20 flex items-center justify-center text-white shrink-0">
                              <Cpu className="w-3 h-3 text-white" />
                            </div>
                            <span className="text-ds-caption font-semibold tracking-wide">AI 智能算法排程进行中...</span>
                          </div>

                          {/* Banner Content (15min periods) */}
                          <div className="p-3 bg-ds-surface space-y-3.5 text-ds-secondary">
                            {/* Sub 1 */}
                            <div className="space-y-1">
                              <div className="font-mono font-semibold text-ds-text-primary">06:00~06:15</div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-ds-caption font-semibold text-ds-text-tertiary">策略1</span>
                                  <span className="px-1.5 py-0.5 border border-[var(--ds-info-border)] bg-blue-50/50 text-ds-info-text text-ds-caption font-semibold rounded-ds-tag">
                                    峰谷套利
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 text-ds-caption">
                                  <span className="text-ds-text-tertiary font-semibold">放电</span>
                                  <span className="font-semibold text-ds-text-primary font-mono">93.17 kW</span>
                                </div>
                              </div>
                            </div>

                            <div className="border-t border-dashed border-slate-100"></div>

                            {/* Sub 2 */}
                            <div className="space-y-1">
                              <div className="font-mono font-semibold text-ds-text-primary">06:15~06:30</div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-ds-caption font-semibold text-ds-text-tertiary">策略1</span>
                                  <span className="px-1.5 py-0.5 border border-[var(--ds-info-border)] bg-blue-50/50 text-ds-info-text text-ds-caption font-semibold rounded-ds-tag">
                                    峰谷套利
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 text-ds-caption">
                                  <span className="text-ds-text-tertiary font-semibold">放电</span>
                                  <span className="font-semibold text-ds-text-primary font-mono">76.86 kW</span>
                                </div>
                              </div>
                            </div>

                            <div className="border-t border-dashed border-slate-100"></div>

                            {/* Sub 3 */}
                            <div className="space-y-1">
                              <div className="font-mono font-semibold text-ds-text-primary">06:30~06:45</div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-ds-caption font-semibold text-ds-text-tertiary">策略1</span>
                                  <span className="px-1.5 py-0.5 border border-[var(--ds-info-border)] bg-blue-50/50 text-ds-info-text text-ds-caption font-semibold rounded-ds-tag">
                                    峰谷套利
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 text-ds-caption">
                                  <span className="text-ds-text-tertiary font-semibold">放电</span>
                                  <span className="font-semibold text-ds-text-primary font-mono">175.34 kW</span>
                                </div>
                              </div>
                            </div>

                            <div className="border-t border-dashed border-slate-100"></div>

                            {/* Sub 4 */}
                            <div className="space-y-1">
                              <div className="font-mono font-semibold text-ds-text-primary">06:45~07:00</div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-ds-caption font-semibold text-ds-text-tertiary">策略1</span>
                                  <span className="px-1.5 py-0.5 border border-[var(--ds-info-border)] bg-blue-50/50 text-ds-info-text text-ds-caption font-semibold rounded-ds-tag">
                                    峰谷套利
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 text-ds-caption">
                                  <span className="text-ds-text-tertiary font-semibold">放电</span>
                                  <span className="font-semibold text-ds-text-primary font-mono">181.25 kW</span>
                                </div>
                              </div>
                            </div>

                          </div>
                        </div>

                      </div>
                    )}
                  </div>

                  {/* Slot 4 */}
                  <div className="border border-slate-100 rounded-ds-card overflow-hidden shadow-ds-1 bg-ds-surface">
                    <button
                      onClick={() => toggleSlot("slot4")}
                      className="w-full flex items-center justify-between p-4 bg-ds-subtle hover:bg-ds-subtle transition-colors border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-ds-secondary font-semibold text-ds-text-tertiary">时段4</span>
                        <span className="text-ds-h3 font-semibold text-ds-text-primary font-mono">11:00~18:00</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-ds-text-tertiary transition-transform duration-200 ${expandedSlots.slot4 ? "rotate-180" : ""}`} />
                    </button>
                    {expandedSlots.slot4 && (
                      <div className="p-4 space-y-2 animate-in fade-in duration-200 text-ds-secondary text-ds-text-secondary font-semibold">
                        <div>主要策略: <span className="px-1.5 py-0.5 bg-ds-primary-soft text-ds-primary-text font-semibold rounded-ds-tag">全额消纳</span></div>
                        <div>放电预留: <span className="text-ds-text-primary font-semibold">20%</span></div>
                      </div>
                    )}
                  </div>

                  {/* Slot 5 */}
                  <div className="border border-slate-100 rounded-ds-card overflow-hidden shadow-ds-1 bg-ds-surface">
                    <button
                      onClick={() => toggleSlot("slot5")}
                      className="w-full flex items-center justify-between p-4 bg-ds-subtle hover:bg-ds-subtle transition-colors border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-ds-secondary font-semibold text-ds-text-tertiary">时段5</span>
                        <span className="text-ds-h3 font-semibold text-ds-text-primary font-mono">18:00~24:00</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-ds-text-tertiary transition-transform duration-200 ${expandedSlots.slot5 ? "rotate-180" : ""}`} />
                    </button>
                    {expandedSlots.slot5 && (
                      <div className="p-4 space-y-2 animate-in fade-in duration-200 text-ds-secondary text-ds-text-secondary font-semibold">
                        <div>主要策略: <span className="px-1.5 py-0.5 bg-ds-info-soft text-ds-info-text font-semibold rounded-ds-tag">峰谷套利</span></div>
                        <div>充电预留: <span className="text-ds-text-primary font-semibold">30%</span></div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Slot 1 for ai-schedule */}
                  <div className="border border-slate-100 rounded-ds-card overflow-hidden shadow-ds-1 bg-ds-surface">
                    <button
                      onClick={() => toggleSlot("slot1")}
                      className="w-full flex items-center justify-between p-4 bg-ds-subtle hover:bg-ds-subtle transition-colors border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-ds-secondary font-semibold text-ds-text-tertiary">时段1</span>
                        <span className="text-ds-h3 font-semibold text-ds-text-primary font-mono">12:00~14:00</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-ds-text-tertiary transition-transform duration-200 ${expandedSlots.slot1 ? "rotate-180" : ""}`} />
                    </button>
                    {expandedSlots.slot1 && (
                      <div className="p-4 space-y-2 animate-in fade-in duration-200 text-ds-secondary text-ds-text-secondary font-semibold">
                        <div>调度机制: <span className="px-1.5 py-0.5 bg-ds-secondary-soft text-ds-secondary-text font-semibold rounded-ds-tag">动态增容</span></div>
                        <div>允许充电偏移量: <span className="text-ds-text-primary font-semibold">49 kW</span></div>
                      </div>
                    )}
                  </div>

                  {/* Slot 2 for ai-schedule */}
                  <div className="border border-slate-100 rounded-ds-card overflow-hidden shadow-ds-1 bg-ds-surface">
                    <button
                      onClick={() => toggleSlot("slot2")}
                      className="w-full flex items-center justify-between p-4 bg-ds-subtle hover:bg-ds-subtle transition-colors border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-ds-secondary font-semibold text-ds-text-tertiary">时段2</span>
                        <span className="text-ds-h3 font-semibold text-ds-text-primary font-mono">14:00~16:00</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-ds-text-tertiary transition-transform duration-200 ${expandedSlots.slot2 ? "rotate-180" : ""}`} />
                    </button>
                    {expandedSlots.slot2 && (
                      <div className="p-4 space-y-2 animate-in fade-in duration-200 text-ds-secondary text-ds-text-secondary font-semibold">
                        <div>调度机制: <span className="px-1.5 py-0.5 bg-ds-info-soft text-ds-info-text font-semibold rounded-ds-tag">峰谷套利</span></div>
                        <div>允许放电偏移量: <span className="text-ds-text-primary font-semibold">30 kW</span></div>
                      </div>
                    )}
                  </div>

                  {/* Slot 3 for ai-schedule */}
                  <div className="border border-slate-100 rounded-ds-card overflow-hidden shadow-ds-1 bg-ds-surface">
                    <button
                      onClick={() => toggleSlot("slot3")}
                      className="w-full flex items-center justify-between p-4 bg-ds-subtle hover:bg-ds-subtle transition-colors border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-ds-secondary font-semibold text-ds-text-tertiary">时段3</span>
                        <span className="text-ds-h3 font-semibold text-ds-text-primary font-mono">16:00~18:00</span>
                      </div>
                      <ChevronDown className={`w-4 h-4 text-ds-text-tertiary transition-transform duration-200 ${expandedSlots.slot3 ? "rotate-180" : ""}`} />
                    </button>
                    {expandedSlots.slot3 && (
                      <div className="p-4 space-y-2 animate-in fade-in duration-200 text-ds-secondary text-ds-text-secondary font-semibold">
                        <div>调度机制: <span className="px-1.5 py-0.5 bg-ds-secondary-soft text-ds-secondary-text font-semibold rounded-ds-tag">动态增容</span></div>
                        <div>安全预留偏移: <span className="text-ds-text-primary font-semibold">15 kW</span></div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Preview Timeline - Matching Screenshot with custom circles and segmented timebar */}
            <div className="mt-8 pt-6 border-t border-slate-100 shrink-0">
              <h4 className="text-ds-secondary font-semibold text-ds-text-secondary mb-3 uppercase tracking-wider">
                配置预览
              </h4>
              <div className="bg-[var(--ds-bg-subtle)] border border-ds-border rounded-ds-card p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  {/* Left Pill Badges */}
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 text-ds-caption font-semibold text-ds-text-secondary bg-ds-surface border border-ds-border rounded-ds-control shadow-ds-1">
                      峰谷套利
                    </span>
                    <span className="px-2 py-0.5 text-ds-caption font-semibold text-ds-text-secondary bg-ds-surface border border-ds-border rounded-ds-control shadow-ds-1">
                      需量控制
                    </span>
                  </div>

                  {/* Right circular tags */}
                  <div className="flex items-center gap-1 border border-ds-border bg-ds-surface rounded-ds-pill p-0.5 shadow-ds-1">
                    <span className="w-5 h-5 rounded-ds-pill bg-ds-subtle text-ds-text-secondary text-ds-caption font-semibold flex items-center justify-center border border-ds-border">
                      峰
                    </span>
                    <span className="w-5 h-5 rounded-ds-pill bg-ds-subtle text-ds-text-secondary text-ds-caption font-semibold flex items-center justify-center border border-ds-border">
                      余
                    </span>
                    <span className="w-5 h-5 rounded-ds-pill bg-ds-subtle text-ds-text-secondary text-ds-caption font-semibold flex items-center justify-center border border-ds-border">
                      需
                    </span>
                  </div>
                </div>

                {/* Simulated Segmented Timebar */}
                <div className="h-2 w-full rounded-ds-pill bg-ds-border-2 overflow-hidden flex">
                  <div className="w-[15%] h-full bg-ds-secondary" title="峰谷套利"></div>
                  <div className="w-[10%] h-full bg-ds-warning" title="需量控制"></div>
                  <div className="w-[20%] h-full bg-ds-primary" title="全额消纳"></div>
                  <div className="w-[25%] h-full bg-ds-secondary" title="峰谷套利"></div>
                  <div className="w-[10%] h-full bg-ds-warning" title="需量控制"></div>
                  <div className="w-[20%] h-full bg-ds-border-2" title="闲置"></div>
                </div>

                <div className="flex items-center justify-between text-ds-caption font-mono text-ds-text-tertiary font-semibold px-0.5">
                  <span>00:00</span>
                  <span>00:00</span>
                </div>
              </div>
            </div>
          </div>

        </div>
        )}
      </div>
      )}

      {batchToast && (
        <div className="fixed left-1/2 -translate-x-1/2 bottom-8 z-[90] pl-4 pr-2 py-2.5 rounded-ds-card bg-slate-900 text-white text-ds-body font-medium shadow-ds-2 flex items-center gap-3 max-w-[calc(100vw-3rem)]">
          <Check className="w-4 h-4 text-ds-primary-text shrink-0" />
          <span className="truncate">{batchToast}</span>
          {lastBatch && (
            <Button
              onClick={undoBatch}
              variant="ghost" size="sm" className="shrink-0"
            >
              撤销
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default StrategySchedulePage2;
