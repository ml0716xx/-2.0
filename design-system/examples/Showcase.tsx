import React, { useState } from 'react';
import { Bell, ChevronRight, Plus, Settings2, Sun, Moon, Search } from 'lucide-react';
import {
  Badge, Breadcrumb, Button, Card, CardHeader, CardTitle, Checkbox, DatePicker, Drawer,
  Dropdown, EmptyState, FormField, Input, LinkButton, Loading, Modal, Navigation, Pagination,
  Radio, SearchFilter, Select, StatCard, Switch, Tabs, Table, TBody, TD, TDNum, TH, THead, TR,
  Tag, ToastProvider, Tooltip, useDSToast, getDSTheme, setDSTheme, DS_CHART_COLORS, ThemeMode,
} from '../components';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mb-6">
    <h2 className="ds-h1 mb-3">{title}</h2>
    <Card>{children}</Card>
  </section>
);

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex flex-wrap items-center gap-2 py-2 border-b border-ds-border last:border-0">
    <span className="ds-label w-28 shrink-0 text-ds-text-3">{label}</span>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>
);

const ShowcaseBody: React.FC = () => {
  const { toast } = useDSToast();
  const [theme, setTheme] = useState<ThemeMode>(() => getDSTheme());
  const [tab, setTab] = useState('plan');
  const [seg, setSeg] = useState('today');
  const [val, setVal] = useState('');
  const [sel, setSel] = useState('0241');
  const [date, setDate] = useState('2026-12-23');
  const [chk, setChk] = useState(true);
  const [radio, setRadio] = useState('a');
  const [sw, setSw] = useState(true);
  const [openModal, setOpenModal] = useState(false);
  const [openDrawer, setOpenDrawer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setDSTheme(next);
    setTheme(next);
  };

  return (
    <div className="min-h-screen bg-ds-canvas text-ds-text">
      <header className="h-[var(--ds-header-height)] px-6 border-b border-ds-border bg-ds-surface flex items-center justify-between sticky top-0 z-[var(--ds-z-sticky)]">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-ds-control bg-ds-primary-soft text-ds-primary-text flex items-center justify-center">
            <Settings2 className="w-4 h-4" />
          </span>
          <div>
            <div className="ds-h3">Design System Showcase</div>
            <div className="ds-caption">微网首页改版 2.0 · 组件使用示例</div>
          </div>
        </div>
        <Button variant="tertiary" icon={theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />} onClick={toggleTheme}>
          {theme === 'dark' ? '浅色' : '深色'}
        </Button>
      </header>

      <main className="p-6 max-w-[var(--ds-content-max)] mx-auto">
        <Breadcrumb items={[{ label: '设计体系', onClick: () => {} }, { label: '组件总览' }]} className="mb-4" />

        {/* 1. Typography */}
        <Section title="Typography · 九级层级">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
            <div className="ds-display">Display 24 · 页面主标题</div>
            <div className="ds-h1">Heading 1 18 · 一级标题</div>
            <div className="ds-h2">Heading 2 15 · 二级标题</div>
            <div className="ds-h3">Heading 3 14 · 三级标题</div>
            <div className="ds-body">Body 13 · 正文默认与表格值</div>
            <div className="ds-secondary">Secondary 12 · 次要文本</div>
            <div className="ds-caption">Caption 11 · 辅助说明（下限）</div>
            <div className="ds-label">Label 12 · 表单标签与表头</div>
            <div className="ds-numeric">12,345.67 kW · Numeric 13 等宽</div>
          </div>
        </Section>

        {/* 2. Color tokens */}
        <Section title="Color · 语义色板">
          <div className="flex flex-wrap gap-3">
            {(['primary', 'secondary', 'success', 'warning', 'danger', 'info', 'neutral'] as const).map((tone) => (
              <Badge key={tone} tone={tone} dot>{tone}</Badge>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {DS_CHART_COLORS[theme].map((c, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 px-2 py-1 rounded-ds-control bg-ds-subtle ds-caption font-mono">
                <span className="w-3 h-3 rounded-ds-tag" style={{ background: c }} />chart-{i + 1} {c}
              </span>
            ))}
          </div>
        </Section>

        {/* 3. Button 6 态 */}
        <Section title="Button · 5 变体 × 6 态">
          <Row label="变体">
            <Button variant="primary" icon={<Plus className="w-3.5 h-3.5" />}>主按钮</Button>
            <Button variant="secondary">次按钮</Button>
            <Button variant="tertiary">描边按钮</Button>
            <Button variant="destructive">删除</Button>
            <Button variant="ghost">幽灵按钮</Button>
            <LinkButton>文字链接</LinkButton>
          </Row>
          <Row label="尺寸">
            <Button size="sm">Small 28</Button>
            <Button size="md">Medium 32</Button>
            <Button size="lg">Large 36</Button>
            <Button iconOnly icon={<Bell className="w-4 h-4" />} aria-label="通知" />
          </Row>
          <Row label="状态">
            <Button loading>加载中</Button>
            <Button disabled>禁用</Button>
            <Button variant="tertiary" disabled>禁用描边</Button>
            <Button variant="ghost" onClick={() => toast('操作成功', 'success')}>点我触发 Toast</Button>
          </Row>
        </Section>

        {/* 4. Form */}
        <Section title="Form · Input / Select / DatePicker / Checkbox / Radio / Switch">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <FormField label="输入框" required hint="支持清空与加载态">
              <Input value={val} onChange={(e) => setVal(e.target.value)} placeholder="请输入计划名称" clearable onClear={() => setVal('')} />
            </FormField>
            <FormField label="下拉选择">
              <Select value={sel} onChange={(e) => setSel(e.target.value)} options={[
                { label: '站点 #0241 (上海总部)', value: '0241' },
                { label: '站点 #0242 (杭州分部)', value: '0242' },
              ]} />
            </FormField>
            <FormField label="日期选择">
              <DatePicker value={date} onChange={(e) => setDate(e.target.value)} />
            </FormField>
            <FormField label="错误态" error="结束时间需晚于开始时间">
              <Input defaultValue="14:00-12:00" invalid />
            </FormField>
            <FormField label="复选 / 单选">
              <div className="flex items-center gap-4 h-8">
                <Checkbox checked={chk} onChange={setChk} label="启用" />
                <Radio name="demo" checked={radio === 'a'} onChange={() => setRadio('a')} label="选项 A" />
                <Radio name="demo" checked={radio === 'b'} onChange={() => setRadio('b')} label="选项 B" />
              </div>
            </FormField>
            <FormField label="开关">
              <div className="flex items-center h-8">
                <Switch checked={sw} onChange={setSw} label="自动调度" />
              </div>
            </FormField>
          </div>
        </Section>

        {/* 5. Tabs / SearchFilter / Pagination */}
        <Section title="Navigation · Tabs / Breadcrumb / SearchFilter / Pagination">
          <Row label="下划线 Tab">
            <Tabs items={[{ key: 'plan', label: '需求响应计划列表' }, { key: 'vpp', label: 'VPP 调度邀约', badge: <Badge tone="primary">2</Badge> }]} value={tab} onChange={setTab} className="!border-0 flex-1" />
          </Row>
          <Row label="分段控件">
            <Tabs variant="segmented" items={[{ key: 'today', label: '今日' }, { key: 'yesterday', label: '昨日' }, { key: 'total', label: '累计' }]} value={seg} onChange={setSeg} />
          </Row>
          <Row label="筛选条">
            <SearchFilter
              search={search}
              onSearchChange={setSearch}
              searchPlaceholder="搜索计划名称"
              onReset={() => setSearch('')}
              right={<Button icon={<Plus className="w-3.5 h-3.5" />}>新增计划</Button>}
              className="w-full"
            />
          </Row>
          <Row label="分页">
            <Pagination page={page} pageSize={size} total={84} onPageChange={setPage} onPageSizeChange={setSize} className="w-full" />
          </Row>
          <Row label="导航">
            <Navigation orientation="horizontal" items={[
              { key: 'a', label: '监控概览', active: true, onClick: () => {} },
              { key: 'b', label: '策略管理', onClick: () => {} },
              { key: 'c', label: '禁用项', disabled: true },
            ]} />
          </Row>
        </Section>

        {/* 6. Table / Card / StatCard */}
        <Section title="Data · StatCard / Table">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <StatCard label="今日发电量" value="1,284.5" unit="kWh" delta="+12.4%" tone="primary" />
            <StatCard label="实际收益" value="￥603.45" note="VPP 结算返回" />
            <StatCard label="响应效率" value="97.7" unit="%" tone="success" />
          </div>
          <CardHeader><CardTitle>需求响应计划列表（示例）</CardTitle><Button size="sm" variant="tertiary">导出</Button></CardHeader>
          <Table>
            <THead><TR>
              <TH>计划名称</TH><TH>响应时段</TH><TH className="text-right">目标容量 (kW)</TH><TH className="text-center">状态</TH>
            </TR></THead>
            <TBody>
              <TR><TD>迎峰度夏自主削峰响应计划01</TD><TD className="font-mono">10:00-11:30</TD><TDNum>80.00</TDNum><TD className="text-center"><Badge tone="primary" dot>待执行</Badge></TD></TR>
              <TR><TD>华东电力调峰 VPP_2026-07-04</TD><TD className="font-mono">14:00-16:00</TD><TDNum>40.00</TDNum><TD className="text-center"><Badge tone="success" dot>已完成</Badge></TD></TR>
            </TBody>
          </Table>
        </Section>

        {/* 7. Overlay / Feedback */}
        <Section title="Overlay & Feedback · Modal / Drawer / Dropdown / Tooltip / Empty / Loading">
          <Row label="浮层">
            <Button onClick={() => setOpenModal(true)}>打开 Modal</Button>
            <Button variant="tertiary" onClick={() => setOpenDrawer(true)}>打开 Drawer</Button>
            <Dropdown trigger={<Button variant="tertiary">下拉菜单 <ChevronRight className="w-3.5 h-3.5 rotate-90" /></Button>} items={[
              { key: 'edit', label: '编辑计划', onSelect: () => toast('编辑', 'info') },
              { key: 'del', label: '删除计划', danger: true, onSelect: () => toast('已删除', 'danger') },
              { key: 'dis', label: '禁用项', disabled: true, onSelect: () => {} },
            ]} />
            <Tooltip content="响应结束后由 VPP 返回的结算收益"><Tag tone="info">悬停查看说明</Tag></Tooltip>
          </Row>
          <Row label="标签">
            <Badge tone="primary">待执行</Badge><Badge tone="success" dot>已完成</Badge>
            <Badge tone="warning" dot>确认中</Badge><Badge tone="danger" dot>已拒绝</Badge>
            <Badge tone="neutral" pill>VPP自动创建</Badge>
          </Row>
          <Row label="状态">
            <Loading size="sm" text="加载中…" />
            <div className="w-full"><EmptyState icon={<Search className="w-6 h-6" />} title="没有匹配的计划" description="调整筛选条件后重试" action={<Button size="sm" variant="secondary">重置筛选</Button>} /></div>
          </Row>
        </Section>
      </main>

      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="新增需求响应计划"
        subtitle="一条计划对应一个连续响应时段"
        footer={<><Button variant="tertiary" onClick={() => setOpenModal(false)}>取消</Button><Button onClick={() => { setOpenModal(false); toast('计划已创建', 'success'); }}>立即创建下发</Button></>}
      >
        <div className="flex flex-col gap-3">
          <FormField label="计划名称" required><Input placeholder="请输入计划名称" /></FormField>
          <FormField label="响应时段" required><div className="flex items-center gap-2"><Input type="time" defaultValue="14:00" /><span className="ds-secondary">至</span><Input type="time" defaultValue="16:00" /></div></FormField>
        </div>
      </Modal>

      <Drawer
        open={openDrawer}
        onClose={() => setOpenDrawer(false)}
        title="计划详情"
        subtitle="右侧抽屉 · 统一遮罩与层级"
        footer={<Button onClick={() => setOpenDrawer(false)}>我知道了</Button>}
      >
        <EmptyState title="详情内容区" description="抽屉内滚动与主内容独立" />
      </Drawer>
    </div>
  );
};

export const Showcase: React.FC = () => (
  <ToastProvider>
    <ShowcaseBody />
  </ToastProvider>
);

export default Showcase;
