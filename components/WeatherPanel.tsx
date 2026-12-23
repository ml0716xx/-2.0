import React from 'react';
import { Sun, Droplets, Sunrise, Sunset, Thermometer } from 'lucide-react';

const WeatherPanel: React.FC = () => {
  return (
    <div className="apple-card p-6 flex flex-col border border-slate-100">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-ds-warning-soft rounded-ds-card">
            <Sun className="w-5 h-5 text-amber-500 animate-spin-slow" style={{ animationDuration: '8s' }} />
          </div>
          <div>
            <div className="text-ds-h3 font-semibold text-ds-text-primary">实时气象</div>
            <div className="text-ds-secondary text-ds-text-tertiary">更新于 14:30</div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-ds-h2 font-semibold text-ds-text-primary">晴转多云</div>
          <div className="text-ds-secondary text-ds-primary-text font-medium">AQI: 优</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-ds-subtle p-3 rounded-ds-card border border-slate-100">
          <div className="flex items-center gap-1.5 text-ds-secondary text-ds-text-secondary mb-1.5">
            <Thermometer className="w-3.5 h-3.5" /> 环境温度
          </div>
          <div className="text-ds-h3 font-semibold text-ds-text-primary">24.5 <span className="text-ds-caption font-normal">°C</span></div>
        </div>
        <div className="bg-ds-subtle p-3 rounded-ds-card border border-slate-100">
          <div className="flex items-center gap-1.5 text-ds-secondary text-ds-text-secondary mb-1.5">
            <Droplets className="w-3.5 h-3.5" /> 空气湿度
          </div>
          <div className="text-ds-h3 font-semibold text-ds-text-primary">45%</div>
        </div>
        <div className="bg-ds-subtle p-3 rounded-ds-card border border-slate-100">
          <div className="flex items-center gap-1.5 text-ds-secondary text-ds-text-secondary mb-1.5">
            <Sunrise className="w-3.5 h-3.5" /> 日出时间
          </div>
          <div className="text-ds-h3 font-semibold text-ds-text-primary">06:15</div>
        </div>
        <div className="bg-ds-subtle p-3 rounded-ds-card border border-slate-100">
          <div className="flex items-center gap-1.5 text-ds-secondary text-ds-text-secondary mb-1.5">
            <Sunset className="w-3.5 h-3.5" /> 日落时间
          </div>
          <div className="text-ds-h3 font-semibold text-ds-text-primary">18:42</div>
        </div>
      </div>
    </div>
  );
};

export default WeatherPanel;
