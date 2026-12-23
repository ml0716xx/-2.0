import React from "react";
import {
  Sun,
  Battery,
  Zap,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Globe,
} from "lucide-react";
import { EnergyStat } from "../types";

interface StatsCardProps {
  stats: EnergyStat[];
  activeTab: "today" | "yesterday" | "total";
  onTabChange: (tab: "today" | "yesterday" | "total") => void;
}

const StatsCard: React.FC<StatsCardProps> = ({
  stats,
  activeTab,
  onTabChange,
}) => {
  const gridIn = stats.find((s) => s.type === "grid-in");
  const gridOut = stats.find((s) => s.type === "grid-out");
  const regularStatsOrder = ["storage", "pv", "charging"];
  const regularStats = stats
    .filter((s) => s.type !== "grid-in" && s.type !== "grid-out")
    .sort(
      (a, b) =>
        regularStatsOrder.indexOf(a.type) - regularStatsOrder.indexOf(b.type),
    );

  const getIcon = (type: string) => {
    switch (type) {
      case "pv":
        return <Sun className="w-5 h-5" />;
      case "storage":
        return <Battery className="w-5 h-5" />;
      case "charging":
        return <Zap className="w-5 h-5" />;
      case "grid-combined":
        return <Globe className="w-5 h-5" />;
      default:
        return <Zap className="w-5 h-5" />;
    }
  };

  const getLabel = (type: string) => {
    switch (type) {
      case "pv":
        return "光伏发电";
      case "storage":
        return "储能系统";
      case "charging":
        return "充电桩";
      case "grid-combined":
        return "公共电网";
      default:
        return "未知";
    }
  };

  const getColorClass = (type: string) => {
    switch (type) {
      case "pv":
        return "bg-[var(--ds-bg-subtle)] text-[var(--ds-primary-text)]";
      case "storage":
        return "bg-[var(--ds-bg-subtle)] text-[var(--ds-primary-text)]";
      case "charging":
        return "bg-[var(--ds-bg-subtle)] text-[var(--ds-primary-text)]";
      case "grid-combined":
        return "bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)]";
      default:
        return "bg-[var(--ds-bg-subtle)] text-[var(--ds-text-secondary)]";
    }
  };

  const getValueByTab = (stat: EnergyStat) => {
    if (activeTab === "today") return stat.todayValue;
    if (activeTab === "yesterday") return stat.yesterdayValue;
    return stat.totalValue;
  };

  return (
    <div className="apple-card p-5 flex flex-col flex-1">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] flex items-center gap-2">
          充放电量统计 <ChevronRight className="w-4 h-4 text-[var(--ds-text-tertiary)]" />
        </h2>
        <div className="apple-segmented">
          {(["today", "yesterday", "total"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => onTabChange(tab)}
              className={`px-2.5 py-[4px] text-ds-caption font-semibold ${activeTab === tab ? "is-active" : ""}`}
            >
              {tab === "today" ? "今日" : tab === "yesterday" ? "昨日" : "累计"}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6 flex-1 overflow-y-auto pr-1">
        {(gridIn || gridOut) && (
          <div className="group cursor-pointer pb-2">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-ds-block transition-transform group-hover:scale-110 ${getColorClass("grid-combined")}`}
                >
                  {getIcon("grid-combined")}
                </div>
                <div>
                  <div className="text-ds-h3 font-semibold text-[var(--ds-text-primary)]">
                    {getLabel("grid-combined")}
                  </div>
                  <div className="text-ds-caption text-[var(--ds-text-tertiary)]">电网双向能流</div>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center justify-end gap-3 text-ds-h3">
                  <div className="flex flex-col items-end">
                    <span className="text-ds-caption text-[var(--ds-text-tertiary)] font-normal leading-none mb-1">
                      上网
                    </span>
                    <div className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] leading-none">
                      {activeTab === "today"
                        ? gridIn?.todayValue
                        : activeTab === "yesterday"
                          ? gridIn?.yesterdayValue
                          : gridIn?.totalValue}{" "}
                      <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)]">
                        kWh
                      </span>
                    </div>
                  </div>
                  <div className="w-[1px] h-6 bg-[#d2d2d7]"></div>
                  <div className="flex flex-col items-end">
                    <span className="text-ds-caption text-[var(--ds-text-tertiary)] font-normal leading-none mb-1">
                      下网
                    </span>
                    <div className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] leading-none">
                      {activeTab === "today"
                        ? gridOut?.todayValue
                        : activeTab === "yesterday"
                          ? gridOut?.yesterdayValue
                          : gridOut?.totalValue}{" "}
                      <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)]">
                        kWh
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-2 flex flex-col gap-1.5">
              <div className="flex justify-between text-ds-caption text-[var(--ds-text-secondary)] px-0.5 font-semibold mb-1">
                <span className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-ds-pill bg-[var(--ds-primary)]"></div>{" "}
                  上网比重
                </span>
                <span className="flex items-center gap-1">
                  下网比重{" "}
                  <div className="w-1.5 h-1.5 rounded-ds-pill bg-slate-400"></div>
                </span>
              </div>
              <div className="h-1.5 w-full bg-[var(--ds-bg-subtle)] rounded-ds-pill overflow-hidden flex">
                <div
                  className="bg-[var(--ds-primary)] h-full"
                  style={{
                    width: `${(getValueByTab(gridIn!) / (getValueByTab(gridIn!) + getValueByTab(gridOut!) || 1)) * 100}%`,
                  }}
                ></div>
                <div
                  className="bg-slate-400 h-full ml-auto"
                  style={{
                    width: `${(getValueByTab(gridOut!) / (getValueByTab(gridIn!) + getValueByTab(gridOut!) || 1)) * 100}%`,
                  }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {regularStats.map((stat) => (
          <div key={stat.type} className="group cursor-pointer">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-ds-block transition-transform group-hover:scale-110 ${getColorClass(stat.type)}`}
                >
                  {getIcon(stat.type)}
                </div>
                <div>
                  <div className="text-ds-h3 font-semibold text-[var(--ds-text-primary)]">
                    {getLabel(stat.type)}
                  </div>
                  <div className="text-ds-caption text-[var(--ds-text-tertiary)]">
                    {activeTab === "today"
                      ? "当日实时"
                      : activeTab === "yesterday"
                        ? "昨日结转"
                        : "历史累计"}
                  </div>
                </div>
              </div>
              <div className="text-right">
                {stat.type === "storage" && stat.subValue ? (
                  <div className="flex items-center justify-end gap-3 text-ds-h3">
                    <div className="flex flex-col items-end">
                      <span className="text-ds-caption text-[var(--ds-text-tertiary)] font-normal leading-none mb-1">
                        充电
                      </span>
                      <div className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] leading-none">
                        {stat.subValue.charge}{" "}
                        <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)]">
                          {stat.unit}
                        </span>
                      </div>
                    </div>
                    <div className="w-[1px] h-6 bg-[#d2d2d7]"></div>
                    <div className="flex flex-col items-end">
                      <span className="text-ds-caption text-[var(--ds-text-tertiary)] font-normal leading-none mb-1">
                        放电
                      </span>
                      <div className="text-ds-h2 font-semibold text-[var(--ds-text-primary)] leading-none">
                        {stat.subValue.discharge}{" "}
                        <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)]">
                          {stat.unit}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-ds-h1 font-semibold text-[var(--ds-text-primary)]">
                    {getValueByTab(stat)}{" "}
                    <span className="text-ds-secondary font-normal text-[var(--ds-text-tertiary)]">
                      {stat.unit}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {stat.type === "storage" && stat.subValue && (
              <div className="mt-2 flex flex-col gap-1.5">
                <div className="flex justify-between text-ds-caption text-[var(--ds-text-secondary)] px-0.5 font-semibold mb-1">
                  <span className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-ds-pill bg-blue-400"></div>{" "}
                    充电比重
                  </span>
                  <span className="flex items-center gap-1">
                    放电比重{" "}
                    <div className="w-1.5 h-1.5 rounded-ds-pill bg-ds-info"></div>
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[var(--ds-bg-subtle)] rounded-ds-pill overflow-hidden flex">
                  <div
                    className="bg-blue-400 h-full"
                    style={{
                      width: `${(stat.subValue.charge / (stat.subValue.charge + stat.subValue.discharge || 1)) * 100}%`,
                    }}
                  ></div>
                  <div
                    className="bg-ds-info h-full ml-auto"
                    style={{
                      width: `${(stat.subValue.discharge / (stat.subValue.charge + stat.subValue.discharge || 1)) * 100}%`,
                    }}
                  ></div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsCard;
