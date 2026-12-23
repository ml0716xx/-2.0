/**
 * Design System · TS Token 导出
 * ---------------------------------------------------------------------------
 * 用途：SVG / Recharts / Canvas 等无法直接消费 CSS 变量的场景。
 * DOM 样式一律优先使用 --ds-* CSS 变量，保证 light/dark 自动切换。
 */

export type ThemeMode = 'light' | 'dark';

export const DS_SPACING = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
} as const;

export const DS_RADIUS = {
  card: 12,
  block: 8,
  control: 6,
  tag: 4,
  pill: 9999,
} as const;

export const DS_FONT_SIZE = {
  display: 24,
  h1: 18,
  h2: 15,
  h3: 14,
  body: 13,
  secondary: 12,
  caption: 11,
  label: 12,
  numeric: 13,
} as const;

export const DS_LAYOUT = {
  sidebarWidth: 240,
  sidebarCompact: 44,
  headerHeight: 64,
  pagePadding: 24,
  contentMax: 1600,
  sectionGap: 16,
  cardPadding: 16,
  fieldGap: 12,
  tableRowHeight: 40,
  controlHeight: 32,
  controlHeightSm: 28,
  controlHeightLg: 36,
} as const;

export const DS_Z_INDEX = {
  dropdown: 10,
  sticky: 40,
  overlay: 60,
  dialog: 70,
  toast: 90,
} as const;

/** 图表色板：与 --ds-chart-1..6 一一对应，按主题取用 */
export const DS_CHART_COLORS: Record<ThemeMode, readonly string[]> = {
  light: ['#00B578', '#007AFF', '#FF9500', '#5856D6', '#FF2D55', '#5AC8FA'],
  dark: ['#30D158', '#0A84FF', '#FF9F0A', '#7D7AFF', '#FF375F', '#64D2FF'],
};

/** 当前主题：优先读 html[data-theme]，否则跟随系统 */
export function getDSTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/** 显式切换主题；写入 localStorage 持久化 */
export function setDSTheme(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem('ds_theme', theme);
  } catch {
    /* 隐私模式下忽略 */
  }
}

/** 读取某个 --ds-* 变量的计算值（仅在组件挂载后调用） */
export function dsVar(name: string, fallback = ''): string {
  if (typeof document === 'undefined') return fallback;
  const key = name.startsWith('--') ? name : `--ds-${name}`;
  return getComputedStyle(document.documentElement).getPropertyValue(key).trim() || fallback;
}
