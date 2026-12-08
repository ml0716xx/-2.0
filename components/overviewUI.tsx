import React from 'react';

/* ==========================================================================
   微网总览 · 三页共用的视觉件
   --------------------------------------------------------------------------
   对齐线上设计语言：
     · 页面浅灰底，内容承载在白色卡片里（圆角 12、极淡阴影、无边框）
     · 卡片内的数据块用浅灰底（#F7F8FA），标签在上、数值在下、右上角小图标
     · Tab 是胶囊：选中浅绿底 + 绿字 + 细边框，未选中透明
     · 图表柱细、间隔大、配色淡
   ========================================================================== */

export const C = {
  pv: '#7DD3FC',
  ess: '#4F46E5',
  ev: '#34D399',
  evDis: '#A78BFA',
  grid: '#CBD5E1',
  essChg: '#C7D2FE',
  brand: '#00B578',
  brandBg: '#E9F8F0',
  brandBorder: '#B7EBCF',
};

/** 白卡：线上卡片没有明显边框，只有极淡的投影 */
export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white rounded-xl shadow-[0_1px_3px_rgba(16,24,40,0.05)] ${className}`}>{children}</div>
);

/** 卡片标题 */
export const CardTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`text-[13px] font-bold text-slate-700 ${className}`}>{children}</div>
);

/** 浅灰数据块：标签在上、数值在下、右上角图标 */
export const InfoCell: React.FC<{
  label: string;
  value: string;
  unit?: string;
  icon?: React.ReactNode;
  className?: string;
  valueClass?: string;
}> = ({ label, value, unit, icon, className = '', valueClass = '' }) => (
  <div className={`relative bg-[#F7F8FA] rounded-lg px-3 py-2.5 ${className}`}>
    <div className="text-[11.5px] text-slate-500 leading-4 pr-5">{label}</div>
    <div className={`mt-1.5 font-mono text-[15px] font-bold text-slate-800 leading-5 whitespace-nowrap ${valueClass}`}>
      {value}
      {unit && <span className="text-[10px] font-normal text-slate-400 ml-0.5">{unit}</span>}
    </div>
    {icon && <span className="absolute right-2.5 top-2.5 text-emerald-400/80">{icon}</span>}
  </div>
);

/** 图例：细线段 + 文字，线上是右对齐一行 */
export const LegendLine: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 whitespace-nowrap">
    <span className="w-3.5 h-[2px] rounded-full" style={{ background: color }} />
    {label}
  </span>
);

/** 胶囊 Tab */
export const PillTabs = <T extends string>({
  tabs, value, onChange, size = 'sm',
}: { tabs: { key: T; label: string }[]; value: T; onChange: (t: T) => void; size?: 'sm' | 'xs' }) => (
  <div className="inline-flex items-center gap-1">
    {tabs.map((t) => {
      const on = value === t.key;
      return (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`rounded border transition-colors whitespace-nowrap ${
            size === 'xs' ? 'px-2 py-[3px] text-[11px]' : 'px-2.5 py-[3px] text-[11.5px]'
          } ${on ? 'font-medium' : 'border-transparent text-slate-500 hover:text-slate-700 bg-transparent'}`}
          style={on ? { background: C.brandBg, color: C.brand, borderColor: C.brandBorder } : undefined}
        >
          {t.label}
        </button>
      );
    })}
  </div>
);

/** 图表统一的坐标轴 / 网格样式 */
export const AXIS = { tick: { fontSize: 10, fill: '#9AA4B2' }, tickLine: false as const, axisLine: false as const };
export const GRID = { strokeDasharray: '3 3', stroke: '#EEF1F4', vertical: false as const };
export const TOOLTIP = {
  contentStyle: { background: '#fff', border: '1px solid #E9EDF2', borderRadius: 8, fontSize: 11, boxShadow: '0 4px 12px rgba(16,24,40,0.08)' },
  labelStyle: { color: '#475569', fontWeight: 600 },
};

/** 数字：千分位，固定小数，不补多余的 0 */
export const num = (v: number, digits = 2): string =>
  v.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
