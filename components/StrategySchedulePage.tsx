import { Button } from '../design-system/components';
import React, { useState } from 'react';
import { Calendar as CalendarIcon, ChevronDown, Plus, Check } from 'lucide-react';

const StrategySchedulePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'schedule' | 'template'>('schedule');
  const [selectedDate, setSelectedDate] = useState(6);
  const [selectedStrategyId, setSelectedStrategyId] = useState<number | null>(2);

  // Mock calendar data for April 2026
  const calendarGrid = [
    [
      { date: 30, isPrevMonth: true },
      { date: 31, isPrevMonth: true },
      { date: 1, isPrevMonth: false },
      { date: 2, isPrevMonth: false },
      { date: 3, isPrevMonth: false },
      { date: 4, isPrevMonth: false, isWeekend: true },
      { date: 5, isPrevMonth: false, isWeekend: true },
    ],
    [
      { date: 6, isPrevMonth: false, isToday: true },
      { date: 7, isPrevMonth: false },
      { date: 8, isPrevMonth: false },
      { date: 9, isPrevMonth: false },
      { date: 10, isPrevMonth: false },
      { date: 11, isPrevMonth: false, isWeekend: true },
      { date: 12, isPrevMonth: false, isWeekend: true },
    ],
    [
      { date: 13, isPrevMonth: false },
      { date: 14, isPrevMonth: false },
      { date: 15, isPrevMonth: false },
      { date: 16, isPrevMonth: false },
      { date: 17, isPrevMonth: false },
      { date: 18, isPrevMonth: false, isWeekend: true },
      { date: 19, isPrevMonth: false, isWeekend: true },
    ],
    [
      { date: 20, isPrevMonth: false },
      { date: 21, isPrevMonth: false },
      { date: 22, isPrevMonth: false },
      { date: 23, isPrevMonth: false },
      { date: 24, isPrevMonth: false },
      { date: 25, isPrevMonth: false, isWeekend: true },
      { date: 26, isPrevMonth: false, isWeekend: true },
    ],
    [
      { date: 27, isPrevMonth: false },
      { date: 28, isPrevMonth: false },
      { date: 29, isPrevMonth: false },
      { date: 30, isPrevMonth: false },
      { date: 1, isNextMonth: true },
      { date: 2, isNextMonth: true },
      { date: 3, isNextMonth: true },
    ]
  ];

  const strategyBlocks = [
    {
      id: 1,
      name: '春季高效 V2.1 (04/01 - 04/03)',
      row: 0,
      startCol: 2,
      span: 3,
      colorClass: 'bg-[#6EE7B7]',
      textClass: 'text-[#064E3B]',
      topClass: 'top-14',
      heightClass: 'h-8',
      roundedClass: 'rounded-ds-pill',
    },
    {
      id: 2,
      name: '削峰填谷 连续策略 (04/06 - 04/10)',
      row: 1,
      startCol: 0,
      span: 5,
      colorClass: 'bg-[#0346CB]',
      textClass: 'text-white',
      topClass: 'top-14',
      heightClass: 'h-10',
      roundedClass: 'rounded-ds-block',
      borderClass: 'border-2 border-white',
      shadowClass: 'shadow-ds-2',
    },
    {
      id: 3,
      name: '备用策略',
      row: 1,
      startCol: 0,
      span: 1,
      colorClass: 'bg-orange-100',
      textClass: 'text-orange-600',
      topClass: 'top-[104px]',
      heightClass: 'h-6',
      roundedClass: 'rounded-ds-control',
      borderClass: 'border border-orange-200',
    },
    {
      id: 4,
      name: '系统维护',
      row: 2,
      startCol: 0,
      span: 1,
      colorClass: 'bg-[#D1E8E2]',
      textClass: 'text-[#0F766E]',
      topClass: 'bottom-4',
      heightClass: 'h-6',
      roundedClass: 'rounded-ds-tag',
    }
  ];

  return (
    <div className="flex flex-col h-full min-h-[800px] bg-ds-subtle rounded-ds-card shadow-ds-1 border border-ds-border overflow-hidden">
      {/* Top Navigation Tabs */}
      <div className="flex items-center px-6 pt-4">
        <h1 className="text-ds-display font-semibold text-ds-text-primary mr-8">策略排期</h1>
        <div className="flex items-center gap-2 bg-ds-surface border border-ds-border rounded-ds-block px-4 py-2 cursor-pointer hover:border-blue-500 transition-colors shadow-ds-1 mr-auto">
          <CalendarIcon className="w-4 h-4 text-ds-info-text" />
          <span className="text-ds-h3 font-semibold text-ds-text-primary">2026年4月</span>
          <ChevronDown className="w-4 h-4 text-ds-text-tertiary" />
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg">
            批量操作
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col p-6">
        <div className="flex-1 flex gap-6 min-h-0">
          {/* Left Column: Calendar */}
          <div className="flex-[2] bg-ds-surface rounded-ds-card border border-ds-border flex flex-col overflow-hidden shadow-ds-1 p-4">
            
            {/* Calendar Grid */}
            <div className="flex-1 flex flex-col">
              {/* Days of week */}
              <div className="grid grid-cols-7 mb-2">
                {['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((day, i) => (
                  <div key={day} className={`py-4 text-center text-ds-h3 font-semibold ${i >= 5 ? 'text-ds-info-text' : 'text-ds-text-secondary'}`}>
                    {day}
                  </div>
                ))}
              </div>
              
              {/* Dates */}
              <div className="flex-1 flex flex-col gap-2">
                {calendarGrid.map((row, rowIndex) => (
                  <div key={rowIndex} className="flex-1 grid grid-cols-7 relative gap-2">
                    {/* Day cells */}
                    {row.map((day, colIndex) => {
                      const isToday = day.isToday;
                      return (
                        <div 
                          key={colIndex} 
                          onClick={() => !day.isPrevMonth && !day.isNextMonth && setSelectedDate(day.date)}
                          className={`relative p-4 rounded-ds-card transition-colors ${
                            day.isWeekend && !day.isPrevMonth && !day.isNextMonth ? 'bg-[#F4F7FB]' : 'bg-transparent'
                          }`}
                        >
                          {isToday ? (
                            <div className="absolute -inset-2 bg-ds-surface rounded-ds-card border-2 border-blue-100 shadow-[0_8px_30px_rgba(59,130,246,0.15)] z-10 p-4 flex flex-col pointer-events-none">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-ds-h1 font-semibold text-ds-info-text">{day.date.toString().padStart(2, '0')}</span>
                                <span className="px-2 py-0.5 bg-ds-info text-white text-ds-caption font-semibold rounded-ds-pill flex items-center gap-1">
                                  <div className="w-1 h-1 bg-ds-surface rounded-ds-pill"></div>
                                  运行中
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className={`text-ds-h3 font-semibold ${day.isPrevMonth || day.isNextMonth ? 'text-ds-disabled' : 'text-ds-text-primary'}`}>
                              {day.date.toString().padStart(2, '0')}
                            </span>
                          )}
                        </div>
                      );
                    })}
                    
                    {/* Strategy blocks for this row */}
                    {strategyBlocks.filter(b => b.row === rowIndex).map(block => (
                      <div 
                        key={block.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStrategyId(block.id);
                        }}
                        className={`absolute ${block.topClass} ${block.heightClass} ${block.colorClass} ${block.roundedClass} ${block.borderClass || ''} ${block.shadowClass || ''} flex items-center px-4 z-20 cursor-pointer hover:opacity-90 transition-all ${selectedStrategyId === block.id ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
                        style={{
                          left: `calc(${block.startCol} * (100% / 7) + 8px)`,
                          width: `calc(${block.span} * (100% / 7) - 16px)`
                        }}
                      >
                        <span className={`text-ds-secondary font-semibold ${block.textClass} truncate`}>{block.name}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Configuration Details */}
          <div className="flex-1 bg-ds-surface rounded-ds-card border border-ds-border flex flex-col overflow-hidden shadow-ds-1">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-50">
              <h2 className="text-ds-h1 font-semibold text-ds-text-primary">策略配置</h2>
              <span className="text-ds-h3 font-semibold text-ds-info-text bg-ds-info-soft px-3 py-1 rounded-ds-pill">2026-04-{selectedDate.toString().padStart(2, '0')}</span>
            </div>

            {/* Tabs */}
            <div className="flex items-center border-b border-slate-50 px-4 pt-2">
              <div className="flex items-center gap-2 px-4 py-3 border-b-2 border-blue-500 cursor-pointer">
                <div className="w-1.5 h-1.5 rounded-ds-pill bg-ds-info"></div>
                <span className="text-ds-h3 font-semibold text-ds-info-text">
                  {selectedStrategyId === 1 ? '春季高效 V2.1' : 
                   selectedStrategyId === 2 ? '削峰填谷 连续策略' : 
                   selectedStrategyId === 3 ? '备用策略' : '系统维护'}
                </span>
              </div>
              <Button variant="ghost" className="w-8 flex items-center justify-center ml-2">
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* Status */}
              <div className="flex items-center justify-between">
                <span className="text-ds-h2 font-semibold text-ds-text-primary">策略状态</span>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-ds-pill bg-ds-primary"></div>
                    <span className="text-ds-h3 font-semibold text-ds-primary-text">生效中</span>
                  </div>
                  <div className="w-12 h-6 bg-ds-primary rounded-ds-pill relative cursor-pointer flex items-center px-1 shadow-inner">
                    <span className="text-ds-caption text-white font-semibold ml-1">ON</span>
                    <div className="w-4 h-4 bg-ds-surface rounded-ds-pill absolute right-1 shadow-ds-1"></div>
                  </div>
                </div>
              </div>

              {selectedStrategyId === 2 ? (
                <>
                  {/* Time Period Block */}
                  <div className="border border-ds-border rounded-ds-card overflow-hidden bg-ds-subtle">
                    <div className="p-5">
                      {/* Block Header */}
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                          <span className="font-semibold text-ds-text-primary text-ds-h2">时段3</span>
                          <span className="text-ds-primary-text font-medium">10:00~15:00</span>
                          <span className="px-3 py-1 bg-ds-primary text-white text-ds-secondary font-semibold rounded-ds-pill shadow-ds-1 shadow-ds-1-200">正在生效</span>
                        </div>
                        <ChevronDown className="w-5 h-5 text-ds-text-tertiary" />
                      </div>

                      {/* Capacity */}
                      <div className="flex items-center gap-16 text-ds-h3 text-ds-text-secondary mb-8 pb-6 border-b border-ds-border border-dashed">
                        <div>充电预留容量 <span className="font-semibold text-ds-text-primary ml-2">-- %</span></div>
                        <div>放电预留容量 <span className="font-semibold text-ds-text-primary ml-2">0 %</span></div>
                      </div>

                      {/* Strategy 1 */}
                      <div className="mb-8">
                        <div className="flex items-center gap-4 mb-4">
                          <span className="text-ds-h3 font-semibold text-ds-text-primary">策略1</span>
                          <span className="px-3 py-1 border border-emerald-500 text-ds-primary-text text-ds-secondary font-semibold rounded-ds-tag">全额消纳</span>
                        </div>
                        <div className="text-ds-h3 text-ds-text-secondary">
                          允许放电偏移量 <span className="font-semibold text-ds-text-primary ml-2">40 kW</span>
                        </div>
                      </div>

                      {/* Strategy 2 */}
                      <div className="mb-8">
                        <div className="flex items-center gap-4 mb-4">
                          <span className="text-ds-h3 font-semibold text-ds-text-primary">策略2</span>
                          <span className="px-3 py-1 border border-blue-500 text-ds-info-text text-ds-secondary font-semibold rounded-ds-tag">峰谷套利</span>
                        </div>
                        <div className="bg-ds-surface border border-ds-border rounded-ds-block overflow-hidden">
                          <table className="w-full text-ds-h3">
                            <thead className="bg-ds-subtle text-ds-text-secondary">
                              <tr>
                                <th className="py-3 px-4 text-left font-medium border-b border-ds-border">适用时段</th>
                                <th className="py-3 px-4 text-left font-medium border-b border-ds-border">充放电模式</th>
                                <th className="py-3 px-4 text-left font-medium border-b border-ds-border">充放电功率(kW)</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td className="py-4 px-4 text-ds-text-primary">10:00 ~ 15:00</td>
                                <td className="py-4 px-4 text-ds-text-primary">充电</td>
                                <td className="py-4 px-4 text-ds-text-primary">50</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Strategy 3 */}
                      <div>
                        <div className="flex items-center gap-4 mb-4">
                          <span className="text-ds-h3 font-semibold text-ds-text-primary">策略3</span>
                          <span className="px-3 py-1 border border-amber-400 text-amber-500 text-ds-secondary font-semibold rounded-ds-tag">需量控制</span>
                        </div>
                        <div className="text-ds-h3 text-ds-text-secondary">
                          允许充电偏移量 <span className="font-semibold text-ds-text-primary ml-2">50 kW</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Configuration Preview */}
                  <div>
                    <h3 className="text-ds-h2 font-semibold text-ds-text-primary mb-6">配置预览</h3>
                    <div className="relative pt-6 pb-8">
                      {/* Timeline Track */}
                      <div className="absolute top-10 left-0 right-0 h-1 bg-ds-border-2 rounded-ds-pill"></div>
                      
                      {/* Time Labels */}
                      <div className="absolute top-14 left-0 text-ds-caption text-ds-text-tertiary font-medium">00:00</div>
                      <div className="absolute top-14 right-0 text-ds-caption text-ds-text-tertiary font-medium">00:00</div>

                      {/* Blocks */}
                      <div className="relative flex items-center justify-between z-10 w-full px-2">
                        <div className="flex items-center gap-1 bg-ds-surface border border-ds-border rounded-ds-block px-3 py-1.5 shadow-ds-1">
                          <span className="text-ds-secondary font-semibold text-ds-text-primary whitespace-nowrap">峰谷套利</span>
                        </div>
                        <div className="flex items-center gap-1 bg-ds-surface border border-ds-border rounded-ds-block px-3 py-1.5 shadow-ds-1">
                          <span className="text-ds-secondary font-semibold text-ds-text-primary whitespace-nowrap">需量控制</span>
                        </div>
                        
                        <div className="flex items-center gap-1 bg-ds-surface border border-ds-border rounded-ds-pill px-2 py-1.5 shadow-ds-1">
                          <div className="text-ds-caption font-semibold text-ds-text-primary whitespace-nowrap">全额...</div>
                        </div>
                        <div className="flex items-center gap-1 bg-ds-surface border border-ds-border rounded-ds-pill px-2 py-1.5 shadow-ds-1">
                          <div className="text-ds-caption font-semibold text-ds-text-primary whitespace-nowrap">需量...</div>
                        </div>

                        <div className="flex items-center gap-1 bg-ds-subtle border border-ds-border rounded-ds-pill px-2 py-1.5">
                          <div className="w-4 h-4 rounded-ds-pill bg-ds-surface border border-ds-border flex items-center justify-center text-ds-caption font-semibold text-ds-text-secondary">全</div>
                          <div className="w-4 h-4 rounded-ds-pill bg-ds-surface border border-ds-border flex items-center justify-center text-ds-caption font-semibold text-ds-text-secondary">峰</div>
                          <div className="w-4 h-4 rounded-ds-pill bg-ds-surface border border-ds-border flex items-center justify-center text-ds-caption font-semibold text-ds-text-secondary">需</div>
                        </div>

                        <div className="flex items-center gap-1 bg-ds-subtle border border-ds-border rounded-ds-pill px-2 py-1.5">
                          <div className="text-ds-caption font-semibold text-ds-text-secondary">+2</div>
                        </div>

                        <div className="flex items-center gap-1 bg-ds-subtle border border-ds-border rounded-ds-pill px-2 py-1.5">
                          <div className="w-4 h-4 rounded-ds-pill bg-ds-surface border border-ds-border flex items-center justify-center text-ds-caption font-semibold text-ds-text-secondary">全</div>
                          <div className="w-4 h-4 rounded-ds-pill bg-ds-surface border border-ds-border flex items-center justify-center text-ds-caption font-semibold text-ds-text-secondary">峰</div>
                          <div className="w-4 h-4 rounded-ds-pill bg-ds-surface border border-ds-border flex items-center justify-center text-ds-caption font-semibold text-ds-text-secondary">需</div>
                        </div>
                        
                        <div className="flex items-center gap-1 bg-ds-subtle border border-ds-border rounded-ds-pill px-2 py-1.5">
                          <div className="text-ds-caption font-semibold text-ds-text-secondary">+2</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-64 text-ds-text-tertiary">
                  请选择策略以查看详情
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StrategySchedulePage;
