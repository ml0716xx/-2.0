
import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  Settings,
  Zap,
  ChevronDown,
  MapPin,
  Sparkles,
  CheckCircle2,
  Clock,
  FileText,
  Check,
} from 'lucide-react';
import type { Lifecycle } from './BusinessReportPage';
import LifecyclePreviewPanel from './LifecyclePreviewPanel';
import {
  NOTIFY_KIND_META,
  visibleNotifications,
  notifyTimeLabel,
  type NotifyItem,
  type NotifyKind,
} from './notificationData';

/** 类型 → 图标。配色走 NOTIFY_KIND_META，不在这里写死 */
const KIND_ICON: Record<NotifyKind, React.ComponentType<{ className?: string }>> = {
  'ai-report': Sparkles,
  lifecycle: CheckCircle2,
  expiry: Clock,
  report: FileText,
};

interface HeaderProps {
  /** 客户生命周期：决定消息中心里哪些消息存在 */
  lifecycle: Lifecycle;
  /** 点击消息跳转页面 */
  onNavigate?: (page: string) => void;
  /** 点击「仿真报告推送」直接打开弹窗 */
  onOpenSimReport?: () => void;
  /** 演示用：手动切生命周期。不传则不显示切换入口 */
  onSwitchLifecycle?: (l: Lifecycle) => void;
  /** 当前站点。由 App 持有并下发给各页面，不传时 Header 自己兜底为默认站点 */
  currentSite?: string;
  onSiteChange?: (site: string) => void;
}

/** 全局 Header 的站点下拉列表。各页面需要站点信息时以此为唯一来源 */
export const GLOBAL_SITES = ['站点 #0241 (上海总部)', '站点 #0242 (杭州分部)', '站点 #0243 (苏州工厂)'];
export const DEFAULT_GLOBAL_SITE = GLOBAL_SITES[0];

const Header: React.FC<HeaderProps> = ({
  lifecycle,
  onNavigate,
  onOpenSimReport,
  onSwitchLifecycle,
  currentSite = DEFAULT_GLOBAL_SITE,
  onSiteChange,
}) => {
  const [time, setTime] = useState(new Date());
  const [fallbackSite, setFallbackSite] = useState(DEFAULT_GLOBAL_SITE);
  const [isNotifyOpen, setIsNotifyOpen] = useState(false);
  /** 已读集合。会话内有效，刷新即回到默认未读态 */
  const [readIds, setReadIds] = useState<string[]>([]);
  const notifyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  /* 点面板外或按 Esc 收起 */
  useEffect(() => {
    if (!isNotifyOpen) return;
    const onDown = (e: MouseEvent) => {
      if (notifyRef.current && !notifyRef.current.contains(e.target as Node)) setIsNotifyOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsNotifyOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [isNotifyOpen]);

  const items = visibleNotifications(lifecycle);
  const isUnread = (n: NotifyItem) => !readIds.includes(n.id) && n.defaultUnread;
  const unreadCount = items.filter(isUnread).length;

  const handleItemClick = (n: NotifyItem) => {
    setReadIds(prev => (prev.includes(n.id) ? prev : [...prev, n.id]));
    setIsNotifyOpen(false);
    if (n.target === 'sim-report') onOpenSimReport?.();
    else if (n.target) onNavigate?.(n.target);
  };

  return (
    <header className="apple-card flex flex-col md:flex-row items-center justify-between px-6 py-4 gap-4">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-[10px] bg-[var(--ds-primary-soft)] flex items-center justify-center text-[var(--ds-primary-text)]">
          <Zap className="w-6 h-6 fill-current" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-[var(--ds-text-primary)] leading-none">微网站点运行概览</h1>
          <p className="text-xs text-[var(--ds-text-secondary)] mt-1">智慧能源监控系统 · 实时在线</p>
        </div>
      </div>

      <div className="flex items-center flex-wrap justify-center gap-4">
        {/* 站点切换下拉框 */}
        <div className="relative group">
          <button className="flex items-center gap-2 apple-inset px-4 py-2 text-sm font-medium text-[var(--ds-text-primary)] hover:bg-[var(--ds-bg-hover)]">
            <MapPin className="w-4 h-4 text-[var(--ds-primary-text)]" />
            <span className="max-w-[150px] truncate">{currentSite}</span>
            <ChevronDown className="w-4 h-4 text-[var(--ds-text-tertiary)] group-hover:rotate-180 transition-transform" />
          </button>
          <div className="apple-glass absolute top-full right-0 mt-2 w-56 shadow-[var(--apple-shadow-3)] rounded-ds-card p-2 hidden group-hover:block z-50">
            {GLOBAL_SITES.map((site) => (
              <button
                key={site}
                onClick={() => {
                  if (onSiteChange) onSiteChange(site);
                  else setFallbackSite(site);
                }}
                className={`w-full text-left px-3 py-2 text-sm rounded-[10px] transition-colors ${
                  site === currentSite ? 'bg-[var(--ds-primary-soft)] text-[var(--ds-primary-text)] font-semibold' : 'text-[var(--ds-text-primary)] hover:bg-[var(--ds-primary-soft)] hover:text-[var(--ds-primary-text)]'
                }`}
              >
                {site}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* 演示用：手动切生命周期，核对三种状态下的页面形态 */}
          {onSwitchLifecycle && (
            <div className="mr-1.5">
              <LifecyclePreviewPanel lifecycle={lifecycle} onSwitch={onSwitchLifecycle} />
            </div>
          )}

          {/* 消息通知：铃铛 + 下拉消息中心 */}
          <div className="relative" ref={notifyRef}>
            <button
              onClick={() => setIsNotifyOpen(v => !v)}
              aria-label="消息通知"
              className={`p-2 rounded-[10px] transition-colors text-[var(--ds-text-primary)] relative cursor-pointer ${
                isNotifyOpen ? 'bg-[var(--ds-bg-subtle)]' : 'hover:bg-[var(--ds-bg-subtle)]'
              }`}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-ds-danger text-white text-ds-caption font-bold flex items-center justify-center border-2 border-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotifyOpen && (
              <div className="apple-glass absolute top-full right-0 mt-2 w-[380px] shadow-[var(--apple-shadow-3)] rounded-ds-card overflow-hidden z-[60]">
                {/* 面板头 */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-black/[0.06] bg-[var(--ds-bg-subtle)]/50">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--ds-text-primary)]">消息通知</span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-ds-control bg-ds-danger-soft text-ds-danger-text text-ds-caption font-bold">
                        {unreadCount} 条未读
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setReadIds(items.map(n => n.id))}
                    disabled={unreadCount === 0}
                    className="text-ds-caption font-medium text-[var(--ds-text-secondary)] hover:text-[var(--ds-primary-text)] disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    全部已读
                  </button>
                </div>

                {/* 消息列表 */}
                <div className="max-h-[420px] overflow-y-auto">
                  {items.map(n => {
                    const meta = NOTIFY_KIND_META[n.kind];
                    const Icon = KIND_ICON[n.kind];
                    const unread = isUnread(n);
                    return (
                      <button
                        key={n.id}
                        onClick={() => handleItemClick(n)}
                        className="w-full text-left px-4 py-3 border-b border-black/[0.05] last:border-b-0 hover:bg-[var(--ds-bg-subtle)] transition-colors flex items-start gap-3 cursor-pointer"
                      >
                        <div
                          className="w-7 h-7 rounded-ds-block flex items-center justify-center shrink-0 mt-0.5"
                          style={{ background: meta.bg, color: meta.color }}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs truncate ${
                                unread ? 'font-semibold text-[var(--ds-text-primary)]' : 'font-medium text-[var(--ds-text-secondary)]'
                              }`}
                            >
                              {n.title}
                            </span>
                            <span className="text-ds-caption text-[var(--ds-text-tertiary)] shrink-0">
                              {notifyTimeLabel(n.at)}
                            </span>
                          </div>
                          <p className="text-ds-caption text-[var(--ds-text-secondary)] leading-relaxed mt-0.5">{n.body}</p>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <span
                              className="text-ds-caption font-bold px-1.5 py-0.5 rounded-ds-tag"
                              style={{ background: meta.bg, color: meta.color }}
                            >
                              {meta.label}
                            </span>
                            {unread && <span className="w-1.5 h-1.5 rounded-full bg-ds-danger" />}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                  {items.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-8 opacity-40">
                      <Bell className="w-7 h-7 text-[var(--ds-text-tertiary)] mb-2" />
                      <span className="text-xs text-[var(--ds-text-secondary)]">暂无新消息</span>
                    </div>
                  )}
                </div>

                {/* 面板脚：把「消息」和「报警」两条线分开，避免被当成同一个东西 */}
                <div className="px-4 py-2.5 border-t border-black/[0.06] bg-[var(--ds-bg-subtle)]/50 flex items-center justify-between">
                  <span className="text-ds-caption text-[var(--ds-text-tertiary)]">消息保留 90 天</span>
                  <button
                    onClick={() => {
                      setIsNotifyOpen(false);
                      onNavigate?.('报警管理');
                    }}
                    className="text-ds-caption font-medium text-[var(--ds-text-secondary)] hover:text-[var(--ds-primary-text)] transition-colors cursor-pointer"
                  >
                    查看设备报警 &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>

          <button className="p-2 rounded-[10px] hover:bg-[var(--ds-bg-subtle)] transition-colors text-[var(--ds-text-primary)]">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
