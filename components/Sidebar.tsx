
import React, { useState } from 'react';
import { 
  Activity, Settings, Database, 
  FileText, Bell, ClipboardList, Share2, 
  ChevronDown, HelpCircle, ShieldCheck, Globe
} from 'lucide-react';

interface SidebarProps {
  onNavigate: (page: string) => void;
  activePage: string;
  /** 紧凑模式：只显示图标栏（宽 72），悬停出 tooltip，点任意图标展开 */
  compact?: boolean;
  onToggleCompact?: (v: boolean) => void;
}

/**
 * 二级菜单项：可以是直接跳转的页面，也可以是一个能再展开的节点。
 * 「系统监控」属于后者 —— 它和监控概览、策略监控、算法监控平级，
 * 底下按设备类型分光伏 / 储能 / 充电桩 / 三相不平衡。
 */
type MenuLeaf = string;
type MenuBranch = { name: string; items: MenuLeaf[] };
type SubItem = MenuLeaf | MenuBranch;

const isBranch = (s: SubItem): s is MenuBranch => typeof s !== 'string';

const Sidebar: React.FC<SidebarProps> = ({ onNavigate, activePage, compact = false, onToggleCompact }) => {
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    '微网总览': true,
    '监控中心': true,
    '策略管理': true,
    '统计报表': true,
    '微网管理': true,
    '智能报告': true
  });

  /** 三级菜单展开状态，键用「父级/子级」拼，避免和一级重名 */
  const [openBranches, setOpenBranches] = useState<Record<string, boolean>>({
    '监控中心/系统监控': true,
  });

  const toggleMenu = (menuName: string) => {
    setOpenMenus(prev => ({
      ...prev,
      [menuName]: !prev[menuName]
    }));
  };

  const toggleBranch = (key: string) => {
    setOpenBranches(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const menuItems: {
    name: string;
    icon: React.ReactNode;
    hasSub?: boolean;
    subItems?: SubItem[];
  }[] = [
    {
      name: '微网总览',
      icon: <Globe className="w-5 h-5" />,
      hasSub: true,
      // 与线上左侧菜单顺序一致：多站总览 → 单站总览 → 监控大屏
      // 多站总览点进去就是站点概览的内容，不再挂二级
      subItems: ['多站总览', '单站总览', '监控大屏']
    },
    { 
      name: '监控中心', 
      icon: <Activity className="w-5 h-5" />,
      hasSub: true,
      subItems: [
        '监控概览',
        '策略监控',
        '设备监控',
        '算法监控',
        '组态监控',
        '算法推理',
        {
          name: '系统监控',
          // 充电桩监控排在储能监控之后，与线上菜单顺序一致
          items: ['储能监控', '充电桩监控', '三相不平衡监控'],
        },
      ]
    },
    { 
      name: '策略管理', 
      icon: <ClipboardList className="w-5 h-5" />, 
      hasSub: true,
      subItems: ['策略运行', '策略配置']
    },
    { name: '运营中心', icon: <Share2 className="w-5 h-5" /> },
    { 
      name: '智能报告', 
      icon: <FileText className="w-5 h-5" />,
      hasSub: true,
      subItems: ['策略运行报告', '经营分析报告']
    },
    { name: '报警管理', icon: <Bell className="w-5 h-5" /> },
    { 
      name: '统计报表', 
      icon: <Database className="w-5 h-5" />,
      hasSub: true,
      subItems: ['电量报表', '收益报表']
    },
    { 
      name: '微网管理', 
      icon: <Settings className="w-5 h-5" />,
      hasSub: true,
      subItems: ['站点管理', '设备管理', '拓扑管理', '电价配置', '指标配置', '需求响应']
    },
    { name: '系统日志', icon: <ShieldCheck className="w-5 h-5" /> },
  ];

  /** 紧凑栏点击图标：有子项的展开侧栏，无子项的直接跳转 */
  const onRailClick = (item: { name: string; hasSub?: boolean; subItems?: SubItem[] }) => {
    if (item.hasSub) {
      onToggleCompact?.(false);
      setOpenMenus((prev) => ({ ...prev, [item.name]: true }));
      return;
    }
    onNavigate(item.name);
  };

  /** 当前一级菜单是否含有激活页，用于图标高亮 */
  const itemActive = (item: { name: string; hasSub?: boolean; subItems?: SubItem[] }) => {
    if (activePage === item.name) return true;
    return (item.subItems ?? []).some((sub) => (typeof sub === 'string' ? sub === activePage : sub.items.includes(activePage)));
  };

  if (compact) {
    return (
      <aside className="w-[72px] apple-glass border-r border-black/[0.06] flex flex-col h-screen sticky top-0 shrink-0 items-center py-3 gap-1">
        <div className="w-9 h-9 bg-[var(--ds-bg-elevated)] rounded-[10px] flex items-center justify-center text-[var(--ds-primary-text)] shrink-0 mb-1">
          <Settings className="w-5 h-5" />
        </div>
        <button
          onClick={() => onToggleCompact?.(false)}
          title="展开菜单"
          className="w-8 h-8 rounded-ds-block text-[var(--ds-text-tertiary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-subtle)] flex items-center justify-center"
        >
          <ChevronDown className="w-4 h-4 -rotate-90" />
        </button>
        <div className="w-8 h-px bg-black/[0.06] my-1" />
        <nav className="flex flex-col items-center gap-1 flex-1 overflow-y-auto scrollbar-none">
          {menuItems.map((item) => {
            const on = itemActive(item);
            return (
              <button
                key={item.name}
                onClick={() => onRailClick(item)}
                title={item.name}
                className={`w-11 h-11 rounded-ds-card flex items-center justify-center transition-colors ${
                  on ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)]' : 'text-[var(--ds-text-tertiary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-subtle)]'
                }`}
              >
                {item.icon}
              </button>
            );
          })}
        </nav>
      </aside>
    );
  }

  return (
    <aside className="w-[var(--ds-sidebar-width)] apple-glass border-r border-ds-border flex flex-col h-screen sticky top-0 shrink-0">
      <div className="p-6 flex items-center gap-3">
        <div className="w-9 h-9 bg-[var(--ds-bg-elevated)] rounded-[10px] flex items-center justify-center text-[var(--ds-primary-text)] shadow-ds-1">
          <Settings className="w-5 h-5 animate-spin-slow" />
        </div>
        <span className="text-lg font-semibold text-[var(--ds-text-primary)] tracking-tight">智能微网</span>
        {onToggleCompact && (
          <button
            onClick={() => onToggleCompact(true)}
            title="收起为图标栏"
            className="ml-auto w-7 h-7 rounded-ds-control text-[var(--ds-text-tertiary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-subtle)] flex items-center justify-center"
          >
            <ChevronDown className="w-4 h-4 rotate-90" />
          </button>
        )}
      </div>

      <div className="px-4 py-2 flex-1 overflow-y-auto min-h-0 scrollbar-none">
        <div className="text-ds-caption font-semibold text-[var(--ds-text-tertiary)] tracking-[0.08em] px-4 mb-4">主导航</div>
        
        <nav className="space-y-1">
          {menuItems.map((item) => (
            <div key={item.name}>
              <button
                onClick={() => {
                  if (item.hasSub) {
                    toggleMenu(item.name);
                  } else {
                    onNavigate(item.name);
                  }
                }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-ds-card transition-all duration-200 group ${
                  activePage === item.name && !item.hasSub
                    ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)]'
                    : 'text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-subtle)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`${activePage === item.name ? 'text-[var(--ds-primary-text)]' : 'text-[var(--ds-text-tertiary)] group-hover:text-[var(--ds-text-primary)]'}`}>
                    {item.icon}
                  </span>
                  <span className="text-sm font-medium">{item.name}</span>
                </div>
                {item.hasSub && (
                  <ChevronDown className={`w-4 h-4 transition-transform ${openMenus[item.name] ? 'rotate-180' : ''}`} />
                )}
              </button>

              {item.hasSub && openMenus[item.name] && (
                <div className="mt-1 space-y-1">
                  {item.subItems?.map((sub) => {
                    /* 可再展开的二级项：系统监控 —— 与监控概览、策略监控同层 */
                    if (isBranch(sub)) {
                      const branchKey = `${item.name}/${sub.name}`;
                      const opened = openBranches[branchKey];
                      const childActive = sub.items.includes(activePage);

                      return (
                        <div key={sub.name}>
                          <button
                            onClick={() => toggleBranch(branchKey)}
                            className={`w-full flex items-center justify-between pl-12 pr-3 py-2 text-sm rounded-ds-card transition-all ${
                              childActive && !opened
                                ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)] font-medium'
                                : 'text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-subtle)]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {sub.name}
                            </span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${opened ? 'rotate-180' : ''}`}
                            />
                          </button>

                          {opened && (
                            <div className="mt-1 space-y-1">
                              {sub.items.map((leaf) => (
                                <button
                                  key={leaf}
                                  onClick={() => onNavigate(leaf)}
                                  className={`w-full text-left pl-16 pr-3 py-2 text-sm rounded-ds-card transition-all ${
                                    activePage === leaf
                                      ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)] font-medium'
                                      : 'text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-subtle)]'
                                  }`}
                                >
                                  {leaf}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <button
                        key={sub}
                        onClick={() => onNavigate(sub)}
                        className={`w-full text-left pl-12 py-2 text-sm rounded-ds-card transition-all ${
                          activePage === sub 
                            ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)] font-medium' 
                            : 'text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-subtle)]'
                        }`}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>

      <div className="mt-auto p-6 border-t border-black/[0.06]">
        <div className="flex items-center gap-2 text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)] cursor-pointer mb-2">
          <HelpCircle className="w-4 h-4" />
          <span className="text-xs">智能微网服务中心</span>
        </div>
        <p className="text-ds-caption text-[var(--ds-text-tertiary)]">版权所有 2011-2025</p>
      </div>
    </aside>
  );
};

export default Sidebar;
