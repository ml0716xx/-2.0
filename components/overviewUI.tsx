import React from 'react';

/* ==========================================================================
   微网总览 · 三页共用的视觉件
   --------------------------------------------------------------------------
   Apple HIG 中性层级 + 项目绿 var(--ds-primary)：
     · 页面 var(--ds-bg-canvas)，内容承载在白色卡片里（圆角 16、极淡阴影、无边框）
     · 卡片内数据块用系统灰 var(--ds-bg-subtle)，标签在上、数值在下
     · Tab 用分段控件：灰底容器 + 白色选中块，选中态靠投影而非彩色
     · 图表柱细、间隔大、坐标轴只留 tertiary 灰
   ========================================================================== */

export const C = {
  pv: '#7DD3FC',
  ess: 'var(--ds-secondary)',
  ev: '#34D399',
  evDis: '#A78BFA',
  grid: 'var(--ds-border-default)',
  essChg: '#C7D2FE',
  brand: 'var(--ds-primary)',
  brandBg: 'var(--ds-primary-soft)',
  brandBorder: 'var(--ds-primary-border)',
};

/** 白卡：线上卡片没有明显边框，只有极淡的投影 */
export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`apple-card ${className}`}>{children}</div>
);

/** 卡片标题 */
export const CardTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`text-ds-body font-semibold text-[var(--ds-text-primary)] ${className}`}>{children}</div>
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
  <div className={`relative apple-inset px-3 py-2.5 ${className}`}>
    <div className="text-ds-secondary text-[var(--ds-text-secondary)] leading-4 pr-5">{label}</div>
    <div className={`mt-1.5 font-mono text-ds-h2 font-semibold text-[var(--ds-text-primary)] leading-5 whitespace-nowrap ${valueClass}`}>
      {value}
      {unit && <span className="text-ds-caption font-normal text-[var(--ds-text-tertiary)] ml-0.5">{unit}</span>}
    </div>
    {icon && <span className="absolute right-2.5 top-2.5 text-emerald-400/80">{icon}</span>}
  </div>
);

/** 图例：细线段 + 文字，线上是右对齐一行 */
export const LegendLine: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <span className="inline-flex items-center gap-1.5 text-ds-caption text-[var(--ds-text-secondary)] whitespace-nowrap">
    <span className="w-3.5 h-[2px] rounded-ds-pill" style={{ background: color }} />
    {label}
  </span>
);

/** 胶囊 Tab */
export const PillTabs = <T extends string>({
  tabs, value, onChange, size = 'sm',
}: { tabs: { key: T; label: string }[]; value: T; onChange: (t: T) => void; size?: 'sm' | 'xs' }) => (
  <div className="apple-segmented">
    {tabs.map((t) => {
      const on = value === t.key;
      return (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`${on ? 'is-active' : 'hover:text-[var(--ds-text-primary)]'} whitespace-nowrap ${
            size === 'xs' ? 'px-2 py-[4px] text-ds-caption' : 'px-2.5 py-[4px] text-ds-secondary'
          }`}
        >
          {t.label}
        </button>
      );
    })}
  </div>
);

/** 图表统一的坐标轴 / 网格样式 */
export const AXIS = { tick: { fontSize: 10, fill: 'var(--ds-text-tertiary)' }, tickLine: false as const, axisLine: false as const };
export const GRID = { strokeDasharray: '3 3', stroke: '#e5e5ea', vertical: false as const };
export const TOOLTIP = {
  contentStyle: {
    background: 'rgba(255,255,255,0.86)',
    backdropFilter: 'saturate(180%) blur(20px)',
    border: '0.5px solid rgba(255,255,255,0.7)',
    borderRadius: 12,
    fontSize: 11,
    boxShadow: '0 10px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)',
  },
  labelStyle: { color: 'var(--ds-text-primary)', fontWeight: 600 },
};

/** 数字：千分位，固定小数，不补多余的 0 */
export const num = (v: number, digits = 2): string =>
  v.toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
