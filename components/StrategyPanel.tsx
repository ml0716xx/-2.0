
import React from 'react';
import { Zap, RefreshCw, ChevronRight, TrendingUp, Cpu, Sparkles, Bot } from 'lucide-react';
import { StrategyGroup } from '../types';

interface StrategyPanelProps {
  strategy: StrategyGroup;
}

const StrategyPanel: React.FC<StrategyPanelProps> = ({ strategy }) => {
  // 分离主策略和次要策略
  const mainStrategy = strategy.activeStrategies.find(s => s.type === 'main');
  const subStrategies = strategy.activeStrategies.filter(s => s.type === 'sub');

  return (
    <div className="bg-ds-surface rounded-ds-pill shadow-ds-1 p-5 flex flex-col flex-1 border border-slate-100">
      {/* 头部标题区 - 调整字号为 text-ds-h2 与 StatsCard/RevenueCard/AlarmPanel 统一 */}
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-ds-h2 font-semibold text-ds-text-primary flex items-center gap-2">
          策略运行情况 <ChevronRight className="w-4 h-4 text-ds-text-tertiary" />
        </h2>
        <div className="flex items-center gap-1.5">
          <span className="text-ds-caption font-mono font-semibold text-ds-text-tertiary bg-ds-subtle px-1.5 py-0.5 rounded-ds-tag">
            {strategy.startTime} – {strategy.endTime}
          </span>
          <span className="px-1.5 py-0.5 border border-slate-100 text-ds-text-tertiary text-ds-caption font-semibold rounded-ds-tag uppercase bg-ds-surface">
            执行中
          </span>
        </div>
      </div>

      {/* 滚动容器 - 保持紧凑布局 */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-5">
        
        {/* 1. 主要策略板块 (主策略 + 下个时段) */}
        <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
          {mainStrategy && (
            <div className="bg-indigo-50/50 rounded-ds-card p-4 border border-indigo-100/40 shadow-ds-1 relative overflow-hidden group">
              <div className="flex items-center justify-between mb-4 relative z-10">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 bg-ds-secondary rounded-ds-block flex items-center justify-center text-white shadow-ds-2 shadow-ds-1-100 transition-transform hover:rotate-6">
                    <RefreshCw className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <div className="text-ds-h3 font-semibold text-ds-text-primary leading-tight">{mainStrategy.name}</div>
                      <span className="px-1.5 py-0.5 rounded-ds-control text-ds-caption font-semibold bg-ds-primary-soft text-ds-primary-text border border-emerald-100 flex items-center gap-0.5 shadow-ds-1 shadow-ds-1-50">
                        <Bot className="w-2.5 h-2.5" />
                        专业版
                      </span>
                    </div>
                    <div className="text-ds-caption text-indigo-400 font-semibold uppercase tracking-wider mt-0.5">{mainStrategy.englishName}</div>
                  </div>
                </div>
                <div className="text-ds-text-tertiary font-mono text-ds-caption font-semibold bg-white/40 px-1.5 py-0.5 rounded-ds-tag">
                  {strategy.startTime}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 relative z-10">
                <div className="bg-white/80 backdrop-blur-xs border border-indigo-50/50 p-3 rounded-ds-block flex flex-col items-center gap-0.5 transition-all hover:shadow-ds-1">
                  <div className="text-ds-caption font-semibold text-ds-text-tertiary uppercase tracking-tighter">充放电类型</div>
                  <div className="flex items-center gap-1 text-ds-caption font-semibold text-ds-secondary-text">
                    <Zap className="w-3 h-3 fill-current" />
                    {mainStrategy.currentTask?.type}
                  </div>
                </div>
                <div className="bg-white/80 backdrop-blur-xs border border-indigo-50/50 p-3 rounded-ds-block flex flex-col items-center gap-0.5 transition-all hover:shadow-ds-1">
                  <div className="text-ds-caption font-semibold text-ds-text-tertiary uppercase tracking-tighter">充放电功率</div>
                  <div className="text-ds-secondary font-semibold text-ds-text-primary font-mono">
                    {mainStrategy.currentTask?.power.toFixed(1)} <span className="text-ds-caption font-semibold text-indigo-400 ml-0.5">kW</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 下个时段计划 */}
          <div className="space-y-2">
            <div className="text-ds-caption font-semibold text-ds-text-tertiary uppercase tracking-widest px-1">下个时段计划</div>
            <div className="bg-ds-subtle border border-slate-100 p-3.5 rounded-ds-card relative group cursor-pointer hover:bg-ds-subtle transition-all duration-300">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-ds-surface rounded-ds-block border border-ds-border flex items-center justify-center text-ds-info-text shadow-ds-1 group-hover:scale-105 transition-transform">
                  <div className="w-1.5 h-1.5 rounded-ds-pill bg-ds-info"></div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-ds-secondary font-semibold text-ds-text-primary truncate">{strategy.nextTask.type}</span>
                    <span className="text-ds-caption font-semibold text-ds-text-tertiary font-mono shrink-0 ml-2">{strategy.nextTask.time}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ds-caption font-semibold text-ds-text-tertiary uppercase">计划功率</span>
                    <span className="text-ds-secondary font-semibold text-ds-info-text font-mono">{strategy.nextTask.power.toFixed(1)} kW</span>
                  </div>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-ds-disabled group-hover:translate-x-0.5 transition-transform shrink-0" />
              </div>
            </div>
          </div>
        </div>

        {/* 分隔符 */}
        <div className="border-t border-slate-50 border-dashed mx-2 my-1"></div>

        {/* 2. 次要辅助策略板块 (线框卡片) */}
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200 pb-1">
          {subStrategies.map((item) => (
            <div key={item.id} className="space-y-3">
              <div className="flex items-center gap-2.5 px-1">
                <div className="w-8 h-8 border border-ds-border rounded-ds-block flex items-center justify-center text-ds-text-tertiary bg-ds-surface shadow-ds-1 transition-colors hover:text-ds-primary-text">
                  {item.name === '余电上网' ? <TrendingUp className="w-4 h-4" /> : <Cpu className="w-4 h-4" />}
                </div>
                <span className="text-ds-secondary font-semibold text-ds-text-primary">{item.name}</span>
                {item.name === '余电上网' && (
                  <span className="px-1.5 py-0.5 rounded-ds-control text-ds-caption font-semibold bg-ds-secondary-soft text-ds-secondary-text border border-indigo-100 flex items-center gap-0.5 shadow-ds-1 shadow-ds-1-50">
                    <Sparkles className="w-2.5 h-2.5" />
                    智控版
                  </span>
                )}
              </div>
              {item.params.map((param, pIdx) => (
                <div key={pIdx} className="grid grid-cols-2 gap-2">
                  <div className="border border-slate-100 p-3 rounded-ds-block flex items-center justify-center text-ds-caption font-semibold text-ds-text-tertiary bg-ds-subtle">
                    {param.label}
                  </div>
                  <div className="border border-ds-border p-3 rounded-ds-block flex items-center justify-center text-ds-h3 font-semibold text-ds-text-primary font-mono bg-ds-surface shadow-ds-1 transition-all hover:border-ds-border-2">
                    {param.value}<span className="text-ds-caption font-semibold text-ds-text-tertiary ml-1 uppercase">{param.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StrategyPanel;
