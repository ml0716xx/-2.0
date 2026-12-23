/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './design-system/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      /**
       * 字体规范：正文一律 sans，数字与表格式读数走 mono。
       * 不引外部字体（现场可能没网），只用系统字体栈。
       */
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Text',
          'PingFang SC',
          'Microsoft YaHei',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: ['SF Mono', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      /**
       * 字号规范（六档，别再用 8/8.5/9.5/10.5/11.5/12.5 这类半像素）：
       *
       *   caption 10px  —— 角标、序号、极小徽标
       *   label   11px  —— 字段名、表格副行、图注
       *   body    12px  —— 正文最小号，卡片内说明
       *   sub     13px  —— 正文默认
       *   title   14px  —— 区块标题
       *   heading 18px  —— 页面标题
       *
       * 14px 直接用 Tailwind 的 text-sm，12px 也可用 text-xs。
       * 大数字（18/22/24/30/34）属于数据展示，不在这套文字层级里。
       */
      fontSize: {
        // 旧 --apple-* 体系：逐页迁移后移除
        caption: ['10px', { lineHeight: '14px' }],
        label: ['11px', { lineHeight: '16px' }],
        body: ['12px', { lineHeight: '18px' }],
        sub: ['13px', { lineHeight: '20px' }],
        title: ['14px', { lineHeight: '22px' }],
        heading: ['18px', { lineHeight: '26px' }],
        // Design System 九级层级：均指向 --ds-* 变量
        'ds-display': ['var(--ds-fs-display)', { lineHeight: 'var(--ds-lh-display)' }],
        'ds-h1': ['var(--ds-fs-h1)', { lineHeight: 'var(--ds-lh-h1)' }],
        'ds-h2': ['var(--ds-fs-h2)', { lineHeight: 'var(--ds-lh-h2)' }],
        'ds-h3': ['var(--ds-fs-h3)', { lineHeight: 'var(--ds-lh-h3)' }],
        'ds-body': ['var(--ds-fs-body)', { lineHeight: 'var(--ds-lh-body)' }],
        'ds-secondary': ['var(--ds-fs-secondary)', { lineHeight: 'var(--ds-lh-secondary)' }],
        'ds-caption': ['var(--ds-fs-caption)', { lineHeight: 'var(--ds-lh-caption)' }],
        'ds-label': ['var(--ds-fs-label)', { lineHeight: 'var(--ds-lh-label)' }],
        'ds-numeric': ['var(--ds-fs-numeric)', { lineHeight: 'var(--ds-lh-numeric)' }],
      },
      /** 兼容旧 --apple-* 体系 + Design System 语义圆角 */
      borderRadius: {
        card: '16px',
        block: '12px',
        'ds-card': 'var(--ds-radius-card)',
        'ds-block': 'var(--ds-radius-block)',
        'ds-control': 'var(--ds-radius-control)',
        'ds-tag': 'var(--ds-radius-tag)',
        'ds-pill': 'var(--ds-radius-pill)',
      },
      /**
       * Design System 语义映射：所有值指向 --ds-* CSS 变量，自动适配 light/dark。
       * 新代码只用 ds-* 前缀的类，禁止硬编码色值与圆角。
       */
      colors: {
        ds: {
          canvas: 'var(--ds-bg-canvas)',
          surface: 'var(--ds-bg-surface)',
          subtle: 'var(--ds-bg-subtle)',
          elevated: 'var(--ds-bg-elevated)',
          hover: 'var(--ds-bg-hover)',
          active: 'var(--ds-bg-active)',
          text: 'var(--ds-text-primary)',
          'text-2': 'var(--ds-text-secondary)',
          'text-3': 'var(--ds-text-tertiary)',
          disabled: 'var(--ds-text-disabled)',
          inverse: 'var(--ds-text-inverse)',
          border: 'var(--ds-border-subtle)',
          'border-2': 'var(--ds-border-default)',
          primary: 'var(--ds-primary)',
          'primary-hover': 'var(--ds-primary-hover)',
          'primary-soft': 'var(--ds-primary-soft)',
          'primary-border': 'var(--ds-primary-border)',
          'primary-text': 'var(--ds-primary-text)',
          // 注意：不定义 colors.ds.secondary，避免 .text-ds-secondary 与字号层级同名冲突
          'secondary-soft': 'var(--ds-secondary-soft)',
          success: 'var(--ds-success)',
          'success-soft': 'var(--ds-success-soft)',
          warning: 'var(--ds-warning)',
          'warning-soft': 'var(--ds-warning-soft)',
          danger: 'var(--ds-danger)',
          'danger-soft': 'var(--ds-danger-soft)',
          'danger-text': 'var(--ds-danger-text)',
          info: 'var(--ds-info)',
          'info-soft': 'var(--ds-info-soft)',
        },
      },
      boxShadow: {
        'ds-1': 'var(--ds-shadow-1)',
        'ds-2': 'var(--ds-shadow-2)',
      },
      spacing: {
        'ds-1': 'var(--ds-space-1)',
        'ds-2': 'var(--ds-space-2)',
        'ds-3': 'var(--ds-space-3)',
        'ds-4': 'var(--ds-space-4)',
        'ds-5': 'var(--ds-space-5)',
        'ds-6': 'var(--ds-space-6)',
        'ds-8': 'var(--ds-space-8)',
        'ds-10': 'var(--ds-space-10)',
        'ds-12': 'var(--ds-space-12)',
      },
      zIndex: {
        'ds-dropdown': 'var(--ds-z-dropdown)',
        'ds-sticky': 'var(--ds-z-sticky)',
        'ds-overlay': 'var(--ds-z-overlay)',
        'ds-dialog': 'var(--ds-z-dialog)',
        'ds-toast': 'var(--ds-z-toast)',
      },
    },
  },
  plugins: [],
};
