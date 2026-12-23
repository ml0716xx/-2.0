# 微网首页改版 2.0 · Design System 规范

> 版本 1.0 · 2026-12-23
> 指导原则：`apple-design` skill（Clarity / Deference / Depth）+ 企业级 SaaS 信息密度
> 已确认决策：主色锁定 `#00B578`；正文下限上调至 11–12px；支持完整 light/dark mode；卡片圆角 12px / 控件 6px；逐页迁移。
> 配套文件：`design-system/tokens/variables.css`、`design-system/tokens/tokens.ts`、`design-system/styles/typography.css`、`design-system/components/*`、`design-system/examples/showcase.html`

---

## 0. 总原则

1. **唯一真源**：所有颜色、字号、间距、圆角、阴影、层级都来自 `--ds-*` CSS 变量。业务组件禁止硬编码色值、半像素字号、自定义圆角与阴影。
2. **内容优先**：管理端保持浅色与高密度表格；阴影只留 2 级，无渐变、无彩色发光、无常驻动画。
3. **深浅色同源**：`html[data-theme="dark"]` 显式切换；未设置时跟随 `prefers-color-scheme`。组件不写主题判断，只消费语义变量。
4. **不换技术栈**：React 19 + Tailwind v3 + lucide-react 原样保留；旧 `--apple-*` 与旧字号档位暂留至迁移结束。
5. **大屏例外**：`MicrogridScreenPage` / `MainWiringDiagramPage` / `EnergyFlowDiagram` 属专项深色大屏与组态主题域，不套用本规范。

---

## 1. Typography 字体规范

字体栈：`-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Helvetica Neue', Arial, sans-serif`
数字栈：`'SF Mono', 'SFMono-Regular', Menlo, Monaco, Consolas, monospace`
字重仅 400 / 500 / 600；全局 `font-variant-numeric: tabular-nums` 用于 `table` 与 `.ds-numeric`。**禁止 9px / 10px / 半像素字号**。

| 层级 | Class | Font Family | Size | Weight | Line Height | Letter Spacing | Color |
|---|---|---|---|---|---|---|---|
| Display / 页面主标题 | `.ds-display` | Sans | 24px | 600 | 32px | -0.02em | `--ds-text-primary` |
| Heading 1 / 一级标题 | `.ds-h1` | Sans | 18px | 600 | 26px | -0.015em | `--ds-text-primary` |
| Heading 2 / 二级标题 | `.ds-h2` | Sans | 15px | 600 | 22px | -0.01em | `--ds-text-primary` |
| Heading 3 / 三级标题 | `.ds-h3` | Sans | 14px | 600 | 20px | -0.005em | `--ds-text-primary` |
| Body / 正文 | `.ds-body` | Sans | 13px | 400 | 20px | 0 | `--ds-text-primary` |
| Secondary / 次要文本 | `.ds-secondary` | Sans | 12px | 400 | 18px | 0 | `--ds-text-secondary` |
| Caption / 辅助说明 | `.ds-caption` | Sans | 11px | 400 | 16px | 0 | `--ds-text-tertiary` |
| Label / 表单标签 | `.ds-label` | Sans | 12px | 500 | 18px | 0 | `--ds-text-secondary` |
| Numeric / 数据指标 | `.ds-numeric` | Mono | 13px | 600 | 20px | 0 | `--ds-text-primary` |

Tailwind 对应类：`text-ds-display` / `text-ds-h1` / `text-ds-h2` / `text-ds-h3` / `text-ds-body` / `text-ds-secondary` / `text-ds-caption` / `text-ds-label` / `text-ds-numeric`。

---

## 2. Color System 色彩规范

所有颜色定义在 `design-system/tokens/variables.css`，Tailwind 语义映射为 `bg-ds-*`、`text-ds-*`、`border-ds-*`。

| 语义 | Token | Light | Dark | 用途 |
|---|---|---|---|---|
| Primary | `--ds-primary` | `#00B578` | `#00B578` | 主按钮、选中态、强调线（品牌绿不变） |
| Primary Hover / Active | `--ds-primary-hover/-active` | `#009B67` / `#008257` | `#00C985` / `#00A86C` | 主按钮悬停/按下 |
| Primary Soft / Text | `--ds-primary-soft/-text` | `#E9F8F0` / `#007D51` | `rgba(0,181,120,.16)` / `#4ADE9F` | 浅底标签、选中行 |
| Secondary | `--ds-secondary` | `#5856D6` | `#7D7AFF` | 辅助强调、次要图表 |
| Background | `--ds-bg-canvas` | `#F5F5F7` | `#0A0A0C` | 页面底色 |
| Surface | `--ds-bg-surface` | `#FFFFFF` | `#1C1C1E` | 卡片、弹窗、表格底 |
| Subtle / Elevated | `--ds-bg-subtle` / `--ds-bg-elevated` | `#F2F2F7` / `#FFFFFF` | `#2C2C2E` / `#2C2C2E` | 表头、内嵌块、浮层 |
| Hover / Active | `--ds-bg-hover` / `--ds-bg-active` | `#ECECF1` / `#E5E5EA` | `#3A3A3C` / `#48484A` | 行与菜单悬停/按下 |
| Text Primary | `--ds-text-primary` | `#1D1D1F` | `#F5F5F7` | 标题、正文、数值 |
| Text Secondary | `--ds-text-secondary` | `#6E6E73` | `rgba(235,235,245,.64)` | 次要说明、表头 |
| Text Tertiary / Disabled | `--ds-text-tertiary` / `--ds-text-disabled` | `#8E8E93` / `#AEAEB2` | `rgba(235,235,245,.4)` / `.24` | 图注、禁用 |
| Border | `--ds-border-subtle` / `--ds-border-default` | `rgba(60,60,67,.10/.18)` | `rgba(255,255,255,.08/.14)` | 分隔线、控件边框 |
| Success | `--ds-success` / `-soft` / `-text` | `#00B578` / `#E9F8F0` / `#007D51` | `#30D158` / `.16` / `#5CE685` | 成功状态 |
| Warning | `--ds-warning` / `-soft` / `-text` | `#FF9500` / `#FFF6E5` / `#A85C00` | `#FF9F0A` / `.16` / `#FFC266` | 待确认、提醒 |
| Danger | `--ds-danger` / `-soft` / `-text` | `#FF3B30` / `#FFEDEB` / `#C0271D` | `#FF453A` / `.16` / `#FF8078` | 错误、删除、校验失败 |
| Info | `--ds-info` / `-soft` / `-text` | `#007AFF` / `#E8F3FF` / `#0062CC` | `#0A84FF` / `.16` / `#64B5FF` | 信息提示 |
| Chart 1–6 | `--ds-chart-1..6` | `#00B578 #007AFF #FF9500 #5856D6 #FF2D55 #5AC8FA` | `#30D158 #0A84FF #FF9F0A #7D7AFF #FF375F #64D2FF` | 图表统一色板 |

**规则**：状态 Never 靠颜色单独传达，Badge 必须配文字或圆点；图表只能取 `--ds-chart-1..6`，JS 场景用 `DS_CHART_COLORS[getDSTheme()]`。

---

## 3. Spacing & Layout 间距布局

4pt 网格：`--ds-space-1..12` = `4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48px`，Tailwind 为 `ds-1..ds-12`。

| 项目 | Token | 值 |
|---|---|---|
| 侧栏宽度 / 收起 | `--ds-sidebar-width` / `--ds-sidebar-compact` | 240px / 72px |
| 顶部 Header 高度 | `--ds-header-height` | 64px |
| 页面边距 | `--ds-page-padding` | 24px（窄屏 16px） |
| 内容区最大宽度 | `--ds-content-max` | 1600px（长表格允许横向滚动） |
| 页面标题与内容间距 | `--ds-space-4` | 16px |
| 页面模块间距 | `--ds-section-gap` | 16px |
| 卡片内边距 | `--ds-card-padding` | 16px |
| 组件之间间距 | `--ds-space-2` / `--ds-space-3` | 8px / 12px |
| 表单字段间距 | `--ds-field-gap` | 12px |
| 表格行高 | `--ds-table-row-height` | 40px |
| 控件高度 sm / md / lg | `--ds-control-height-*` | 28 / 32 / 36px |

---

## 4. Shape & Elevation 形状与层级

| 项目 | Token | 值 |
|---|---|---|
| 卡片圆角 | `--ds-radius-card` | 12px |
| 内部块圆角 | `--ds-radius-block` | 8px |
| 控件圆角 | `--ds-radius-control` | 6px |
| Tag 圆角 / Pill | `--ds-radius-tag` / `--ds-radius-pill` | 4px / 9999px |
| 边框宽度 | `--ds-border-width` | 1px |
| 阴影 1（卡片） | `--ds-shadow-1` | `0 1px 3px rgba(0,0,0,.04), 0 1px 2px rgba(0,0,0,.03)` |
| 阴影 2（弹层） | `--ds-shadow-2` | `0 12px 32px rgba(0,0,0,.12), 0 4px 12px rgba(0,0,0,.06)` |
| Divider | `--ds-divider` | 1px `--ds-border-subtle` |
| Focus Ring | `--ds-focus-ring` | `2px solid var(--ds-primary)` + `2px` ring `rgba(0,181,120,.32)` |
| Hover Effect | `--ds-duration-fast` | 150ms `cubic-bezier(.25,.1,.25,1)`，只过渡背景/边框/文字色 |
| 遮罩 | `--ds-bg-overlay` | `rgba(0,0,0,.40)` / dark `.62` |

**Z-index 固定 5 档**：`--ds-z-dropdown: 10`、`--ds-z-sticky: 40`、`--ds-z-overlay: 60`、`--ds-z-dialog: 70`、`--ds-z-toast: 90`。禁止出现 `z-[100]`、`z-[999]`。

**动效**：只用 150ms 反馈过渡；删除常驻 `animate-pulse`、`animate-spin-slow`、`animate-bounce`；保留 `prefers-reduced-motion` 降级。

---

## 5. Component System 公共组件

统一出口 `design-system/components/index.ts`，示例 `design-system/examples/Showcase.tsx`。

所有交互组件必须满足 6 态：

| 状态 | 统一处理 |
|---|---|
| Default | 语义变量取色，1px 边框，规定高度与圆角 |
| Hover | `--ds-bg-hover` 或 `--ds-primary-hover`，150ms 过渡 |
| Active | `--ds-bg-active` 或 `--ds-primary-active` |
| Focus | `focus:outline-none focus:ring-2 focus:ring-[var(--ds-focus-ring)]`；`:focus-visible` 全局兜底 |
| Disabled | `opacity: .45` + `cursor-not-allowed` + `pointer-events-none` |
| Loading | `aria-busy` + `Loader2 animate-spin`，保留原尺寸防跳动 |

| 组件 | 文件 | 关键 API / 说明 |
|---|---|---|
| Button / LinkButton | `Button.tsx` | `variant` primary·secondary·tertiary·destructive·ghost；`size` sm·md·lg；`loading` `iconOnly` `icon` |
| Input | `Form.tsx` | `size` `invalid` `loading` `clearable` `prefix` `suffix` |
| Select | `Form.tsx` | `options` 或 children；统一箭头与 appearance-none |
| DatePicker | `Form.tsx` | 原生 date，统一控件外观 |
| Checkbox / Radio / Switch | `Form.tsx` | `checked` `onChange` `label` `description` `disabled`；带对勾/圆点/滑块，不靠颜色单独传意 |
| FormField | `Form.tsx` | `label` `required` `hint` `error` `htmlFor` |
| Tabs | `Tabs.tsx` | `variant` underline·segmented；`items` 支持 `badge` `disabled`；`right` 右侧操作区 |
| Table / THead / TR / TH / TD / TDNum / TableEmpty | `Table.tsx` | 行高 40px、数字右对齐等宽、hover 统一 |
| Card / CardHeader / CardTitle / StatCard | `Card.tsx` | `variant` surface·subtle·flat；StatCard 数值 24px 等宽 |
| Modal | `Overlay.tsx` | 唯一遮罩实现；Esc 关闭、body 滚动锁、5 档宽度、footer 区 |
| Drawer | `Overlay.tsx` | `placement` right·left·bottom、`size`；与 Modal 共用遮罩与层级 |
| Dropdown | `Overlay.tsx` | 点击外部/Esc 收起；`items` 支持 danger / disabled |
| Tooltip | `Overlay.tsx` | 纯 CSS 悬停，不抢焦点 |
| Badge / Tag | `Feedback.tsx` | `tone` 7 档；`dot` `pill` `icon` |
| EmptyState / Loading | `Feedback.tsx` | 克制的空态与加载态 |
| ToastProvider / useDSToast | `Feedback.tsx` | 全局单例，z-index 90，3.2s 自动消失 |
| Navigation / Breadcrumb | `Navigation.tsx` | 通用导航列表与面包屑 |
| SearchFilter | `Navigation.tsx` | 搜索 + 下拉筛选 + 重置 + 右侧操作 |
| Pagination | `Navigation.tsx` | 页码、每页条数、总数、边界禁用 |

---

## 6. 使用示例

```tsx
import {
  Button, Card, CardHeader, CardTitle, DatePicker, FormField, Input,
  Modal, SearchFilter, StatCard, Table, TBody, TD, TDNum, TH, THead, TR,
  Tag, ToastProvider, useDSToast, setDSTheme, getDSTheme,
} from '../design-system/components';

function DemandResponseExample() {
  const { toast } = useDSToast();
  const [open, setOpen] = useState(false);

  return (
    <div className="p-[var(--ds-page-padding)] flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="ds-h1">需求响应计划</h1>
        <Button variant="tertiary" onClick={() => setDSTheme(getDSTheme() === 'dark' ? 'light' : 'dark')}>
          切换深浅色
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <StatCard label="参考收益" value="￥134.40" />
        <StatCard label="实际收益" value="￥134.40" note="VPP 结算返回" tone="primary" />
      </div>

      <Card padding="none">
        <CardHeader>
          <CardTitle>计划列表</CardTitle>
          <Button icon={<Plus size={14} />} onClick={() => setOpen(true)}>新增计划</Button>
        </CardHeader>
        <SearchFilter searchPlaceholder="搜索计划名称" onReset={() => {}} />
        <Table>
          <THead><TR><TH>计划名称</TH><TH>响应时段</TH><TH className="text-right">实际收益 (元)</TH><TH>状态</TH></TR></THead>
          <TBody>
            <TR>
              <TD>华东电力调峰 VPP</TD>
              <TD className="font-mono">14:00-16:00</TD>
              <TDNum>￥134.40</TDNum>
              <TD><Tag tone="success" dot>已完成</Tag></TD>
            </TR>
          </TBody>
        </Table>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="新增需求响应计划"
        footer={<Button onClick={() => { setOpen(false); toast('已创建', 'success'); }}>立即创建下发</Button>}
      >
        <FormField label="计划名称" required><Input placeholder="请输入" /></FormField>
      </Modal>
    </div>
  );
}
```

**独立预览**：`http://localhost:3100/design-system/examples/showcase.html`（覆盖全组件与 6 态，右上角可切深浅色）。

---

## 7. 工程落地与逐页迁移指南

### 已落地文件

| 文件 | 作用 |
|---|---|
| `design-system/tokens/variables.css` | 全局 `--ds-*` CSS 变量，light + dark 双主题 |
| `design-system/tokens/tokens.ts` | TS 常量与 `getDSTheme` / `setDSTheme` / `DS_CHART_COLORS` |
| `design-system/styles/typography.css` | 九级字体层级与等宽数字 |
| `design-system/styles/overlays.css` | 统一遮罩层 `.ds-overlay`（z-index / 背景 / 居中） |
| `index.css` 表格基础层 | 所有表格共享表头底色、40px 行高、12px/8px 内边距、hover 与边框 |
| `design-system/components/*.tsx` | 20 类公共基础组件 |
| `design-system/examples/*` | 可运行组件示例与独立预览页 |
| `index.css` | 引入 variables.css + typography.css；body 改用 `--ds-*` |
| `tailwind.config.js` | 新增 `design-system` content 路径与 `ds-*` 语义映射，保留旧 token 兼容 |

### 迁移规则（逐页）

1. 优先替换「遮罩 / 表格 / 按钮 / 输入框 / 标签」五类，收益最大、风险最低。
2. 删除页面内的私有样式常量（如 `TH`、`TD`、`INPUT`、`TAB_CLS_*`），改为从 `design-system/components` 导入。
3. 颜色改为 `bg-ds-*` / `text-ds-*` / `border-ds-*`，硬编码 hex 清零；字号改为 `ds-*` 层级类，9/10px 与半像素清零。
4. 两卡并排的详情弹窗必须保持行数一致，分隔线才能逐行对齐。
5. 迁移完成后在浏览器切 dark mode 核对；确认无误再移除该页 `--apple-*` 依赖。

### 全站迁移结果（P0–P3 已完成）

- 管理端 50 个 `.tsx` 文件全部接入 `--ds-*` token；`text-[Npx]`、旧字号类、`font-bold/black/extrabold` 均已清零。
- 表格 100% 使用 `Table / THead / TBody / TR / TH / TD / TDNum`，并在 `index.css` 增加全局表格基础层。
- `select` 100% 使用 `Select`；边框式 `input` 使用 `Input / DatePicker`，剩余原生 `input` 仅为 checkbox/radio/隐藏域/单元格内联编辑。
- 标准操作按钮统一为 `Button / LinkButton`；剩余原生 `button` 为 Tabs / 分段控件 / 折叠头 / 开关等专用交互形态，其视觉已全部走 DS token。
- 所有管理端弹窗遮罩统一为 `.ds-overlay` 或公共 `Modal`，裸 `fixed inset-0` 清零。
- 需求响应模块为公共组件完整样板，页面内已无 `BTN_*` / `INPUT` / `SELECT` / `TH` / `TD` 样式常量。
- 深色大屏与组态（`MicrogridScreenPage` / `MainWiringDiagramPage` / `EnergyFlowDiagram`）保持独立主题域，不纳入管理端统一改造。

### 维护约束

- 新增组件必须进 `design-system/components`，从 `index.ts` 导出，并在 Showcase 补示例。
- `variables.css` 中 `@media (prefers-color-scheme: dark)` 与 `html[data-theme='dark']` 两块暗色值必须同步修改；入口接入主题初始化后可移除 `@media` 块，只留显式 `data-theme`。
- 禁止在业务页面新建 `fixed inset-0` 遮罩或自定义 `z-[100+]`。
