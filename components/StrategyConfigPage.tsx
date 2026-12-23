
import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, Edit, Trash2, ChevronRight, Clock, 
  Zap, Save, ArrowLeft, ChevronDown, HelpCircle, Info, Calendar, X, Copy, ChevronUp,
  TrendingUp, Sparkles, Lock, QrCode, ShieldCheck
} from 'lucide-react';
import CommonConfigPanel from './CommonConfigPanel';
import AiDemandAdjustCard from './AiDemandAdjustCard';
import ModeManagementPanel from './ModeManagementPanel';
import ValueAddPanel from './ValueAddPanel';
import AiTierPromo from './AiTierPromo';
import { AI_TIER_LABEL } from './aiTierPromoData';
import LightIntelligencePanel, {
  EMPTY_BINDING,
  PRESET_WEATHER_TYPES,
  type WeatherBindings,
  type WeatherType,
} from './LightIntelligencePanel';
import ControlTierPanel from './ControlTierPanel';
import { CONTROL_TIER_SEED, publishControlTierNames } from './controlTierData';

/** 客户生命周期：未开通（无权限）/ 正式运行（有权限）—— 与策略运行报告、经营分析报告同源 */
export type ConfigLifecycle = 'presale' | 'formal';

interface SubPeriod {
  start: string;
  end: string;
  type: '充电' | '放电' | '待机';
  power: number;
}

interface ScheduleBlock {
  id: string;
  startTime: string;
  endTime: string;
  threshold: string;
  reserveCharge: string;
  reserveDischarge: string;
  strategyType: string;
  dischargeThreshold: string;
  subPeriods: SubPeriod[];
  isCollapsed: boolean;
  chargeOffset?: string;
  dischargeOffset?: string;
}

/** 策略来源分组：自定义（可人工编辑）/ AI（天盈 AI 生成，按档位分级） */
type TemplateGroup = 'custom' | 'ai';

/** AI 策略档位 */
export type AiTier = '基础' | '标准' | 'PRO';

interface StrategyTemplate {
  id: string;
  name: string;
  group: TemplateGroup;
  aiTier?: AiTier;
  isActive: boolean;
  hasWarning: boolean;
  blocks: ScheduleBlock[];
  /**
   * 智控版入口本身。它自己不放调度块，点进去是一张「智控版策略」清单，
   * 所有由天盈 AI 逐时段接管的策略都在这里面建、在里面改。
   */
  isControlHub?: boolean;
  /**
   * 归属的智控版入口。带 parentId 的策略不单独出现在左侧列表里，
   * 只在所属入口的清单里出现，但仍按普通策略走编辑/保存。
   */
  parentId?: string;
}

/** 列表排序：轻量版 → 智控版 → 专业版 → 自定义策略（智控版的子策略不进列表） */
const templateRank = (t: StrategyTemplate) =>
  t.group === 'custom' ? 3 : t.aiTier === '基础' ? 0 : t.aiTier === '标准' ? 1 : 2;

/** AI 策略档位徽章配色 */
const AI_TIER_STYLE: Record<AiTier, string> = {
  基础: 'bg-sky-50 text-sky-600 border-sky-100',
  标准: 'bg-ds-secondary-soft text-violet-600 border-violet-100',
  PRO: 'bg-ds-warning-soft text-ds-warning-text border-[var(--ds-warning-border)]',
};



/** 本地日期 → YYYY-MM-DD（用于 date 输入框） */
const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

interface StrategyConfigPageProps {
  /** 客户生命周期状态（未开通 / 正式运行） */
  lifecycle?: ConfigLifecycle;
  /** 未开通 → 正式运行（扫码由顾问开通） */
  onActivate?: () => void;
  /** 演示用：直接切换两态，便于核对各状态的引导形态 */
  onSwitchLifecycle?: (l: ConfigLifecycle) => void;
  /**
   * 只渲染策略组合列表，不渲染顶部 tab。
   * 策略组合列表已挪到「策略运行」里做成一个 tab，这里供那边复用同一份实现，
   * 避免两处各写一套列表和详情。
   */
  view?: 'config' | 'comboList';
}

/** 两态的状态角标（与策略运行报告同配色） */
const LifecycleBadge: React.FC<{ lifecycle: ConfigLifecycle }> = ({ lifecycle }) => {
  if (lifecycle === 'formal') {
    return (
      <span className="flex items-center gap-1 px-2 py-0.5 rounded-ds-control bg-[#E8F7F1] border border-[var(--ds-primary-border)] text-ds-caption font-bold text-[var(--ds-primary-text)]">
        <ShieldCheck className="w-3 h-3" />
        正式运行 · AI 智能托管
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 px-2 py-0.5 rounded-ds-control bg-[var(--ds-bg-subtle)] border border-[#E3E8EE] text-ds-caption font-bold text-[var(--ds-text-secondary)]">
      <Info className="w-3 h-3" />
      未开通
    </span>
  );
};

/**
 * 策略列表区的开通引导卡：只有未开通一态需要引导
 *   未开通   → 说明 AI 策略需开通后使用，主 CTA「扫码开通」
 *   正式运行 → 无引导
 * 入口只保留在列表区，策略详情内不再重复展示；点 CTA 弹零碳云管家二维码。
 */
const AiActivationGuide: React.FC<{
  lifecycle: ConfigLifecycle;
  onActivate?: () => void;
}> = ({ lifecycle, onActivate }) => {
  // 已开通：AI 策略在使用中，无转化动作
  if (lifecycle !== 'presale') return null;

  return (
    <div className="rounded-ds-card border border-[#E3E8EE] bg-ds-surface px-4 py-3 flex flex-col gap-2">
      <div className="flex items-start gap-2.5">
        <Lock className="w-4 h-4 text-[var(--ds-primary-text)] mt-0.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-ds-secondary font-bold text-[var(--ds-text-primary)]">天盈AI策略需开通后使用</div>
          <p className="text-ds-caption text-[var(--ds-text-secondary)] mt-0.5 leading-relaxed">
            开通后即可调用下方 3 档天盈AI策略。
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {onActivate && (
          <button
            onClick={onActivate}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-ds-control text-ds-secondary font-bold bg-[var(--ds-primary)] hover:bg-[var(--ds-primary-text)] text-white transition-colors w-full"
          >
            <QrCode className="w-3.5 h-3.5" />
            扫码开通
          </button>
        )}
      </div>
    </div>
  );
};

/** 演示用两态切换：便于核对两种状态的引导形态 */
const LifecycleSwitcher: React.FC<{
  lifecycle: ConfigLifecycle;
  onSwitch?: (l: ConfigLifecycle) => void;
}> = ({ lifecycle, onSwitch }) => {
  if (!onSwitch) return null;
  return (
    <div className="flex items-center gap-0.5 bg-[var(--ds-bg-subtle)] p-1 rounded-ds-block border border-[var(--ds-bg-subtle)]">
      {(
        [
          ['presale', '未开通'],
          ['formal', '正式运行'],
        ] as [ConfigLifecycle, string][]
      ).map(([k, label]) => (
        <button
          key={k}
          onClick={() => onSwitch(k)}
          className={`px-3 py-1 rounded-ds-control text-ds-secondary font-bold transition-all ${
            lifecycle === k
              ? k === 'formal'
                ? 'bg-ds-surface text-[var(--ds-primary-text)] shadow-ds-1 border border-[var(--ds-primary-border)]'
                : 'bg-ds-surface text-[var(--ds-text-secondary)] shadow-ds-1 border border-[#E3E8EE]'
              : 'text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
};

const StrategyConfigPage: React.FC<StrategyConfigPageProps> = ({
  lifecycle = 'presale',
  onActivate,
  onSwitchLifecycle,
  view = 'config',
}) => {
  const [selectedId, setSelectedId] = useState('01');
  const [isEditing, setIsEditing] = useState(false);
  const [focusedThresholdBlockId, setFocusedThresholdBlockId] = useState<string | null>(null);

  // 公共配置状态
  const [activeTab, setActiveTab] = useState<'common' | 'mode' | 'valueAdd'>('common');

  /**
   * AI 策略按日期模拟：默认 T 日，最远可选到 T+1（含）。
   * 标准档 / PRO 档的调度参数是逐日模拟结果，故需要日期维度。
   */
  const todayISO = toISODate(new Date());
  const tomorrowISO = toISODate(new Date(Date.now() + 24 * 60 * 60 * 1000));
  const [simDate, setSimDate] = useState(todayISO);

  /**
   * 基础档 = 轻量版：按天气绑定自定义策略。
   * 天气类型由后台维护（此处为预置 4 类），前端只消费列表；每种天气绑定 1 个自定义策略。
   */
  const weatherTypes: WeatherType[] = PRESET_WEATHER_TYPES;
  const [weatherBindings, setWeatherBindings] = useState<WeatherBindings>({
    sunny: { mode: 'template', templateId: '01' },
    cloudy: EMPTY_BINDING,
    overcast: EMPTY_BINDING,
    snowrain: EMPTY_BINDING,
  });

  const handleBindWeather = (weatherKey: string, binding: { mode: 'none' | 'template'; templateId: string | null }) => {
    setWeatherBindings((prev) => ({ ...prev, [weatherKey]: binding }));
  };

  /**
   * 轻量版里直接新建自定义策略：建成后落到「自定义策略」分组，供绑定与后续编辑。
   * 初始配置与「策略运行报告 · 手动自定义策略」下方的默认计划时段保持一致：
   *   00:00~07:00 充电 300kW（充电预留 95%）、18:00~22:00 放电 300kW（放电预留 95%）
   */
  const handleCreateCustomTemplate = (name: string): string => {
    const id = `custom-${Date.now().toString(36)}`;
    setTemplates((prev) => [
      ...prev,
      {
        id,
        name,
        group: 'custom',
        isActive: false,
        hasWarning: false,
        blocks: [
          {
            id: `${id}-b1`,
            startTime: '00:00',
            endTime: '07:00',
            threshold: '0',
            reserveCharge: '95',
            reserveDischarge: '0',
            strategyType: '峰谷套利',
            dischargeThreshold: '0',
            isCollapsed: true,
            subPeriods: [{ start: '00:00', end: '07:00', type: '充电', power: 300 }],
          },
          {
            id: `${id}-b2`,
            startTime: '18:00',
            endTime: '22:00',
            threshold: '0',
            reserveCharge: '0',
            reserveDischarge: '95',
            strategyType: '峰谷套利',
            dischargeThreshold: '0',
            isCollapsed: true,
            subPeriods: [{ start: '18:00', end: '22:00', type: '放电', power: 300 }],
          },
        ],
      },
    ]);
    return id;
  };

  const [templates, setTemplates] = useState<StrategyTemplate[]>([
    {
      id: '01',
      name: '峰谷套利核心策略',
      group: 'custom',
      isActive: true,
      hasWarning: false,
      blocks: [
        {
          id: 'b1',
          startTime: '00:00',
          endTime: '23:59',
          threshold: '50',
          reserveCharge: '20',
          reserveDischarge: '30',
          strategyType: '峰谷套利',
          dischargeThreshold: '42',
          chargeOffset: '10',
          dischargeOffset: '15',
          isCollapsed: false,
          subPeriods: [
            { start: '00:00', end: '01:00', type: '充电', power: 1.5 },
            { start: '01:00', end: '02:00', type: '放电', power: 2.2 },
          ]
        }
      ]
    },
    { 
      id: '02', 
      name: '全额消纳默认策略', 
      group: 'custom',
      isActive: false, 
      hasWarning: false, 
      blocks: [
        {
          id: 'b2',
          startTime: '00:00',
          endTime: '23:59',
          threshold: '25',
          reserveCharge: '10',
          reserveDischarge: '15',
          strategyType: '全额消纳（自发自用）',
          dischargeThreshold: '58',
          chargeOffset: '5',
          dischargeOffset: '12',
          isCollapsed: false,
          subPeriods: []
        }
      ]
    },
    // ===== AI 策略三档：轻量版 / 智控版 / 专业版，各占一条独立入口 =====
    // 轻量版：按天气切换站点已有的自定义策略，没有逐时段排程，参数在下方面板里配
    { id: 'ai-basic', name: '天盈AI', group: 'ai', aiTier: '基础', isActive: false, hasWarning: false, blocks: [] },
    // 智控版：入口本身不放调度块。点进去是一张「智控版策略」清单，
    // 想接管的策略都在里面建、在里面配，一个入口可以放多条。
    {
      id: 'ai-ctl',
      name: '天盈AI',
      group: 'ai',
      aiTier: '标准',
      isActive: true,
      hasWarning: false,
      isControlHub: true,
      blocks: [],
    },
    // ↓ 智控版下的策略：只出现在智控版清单里，不单独进左侧列表
    // 数据放在 controlTierData 里，批量操作的智控版下拉读的是同一份
    ...CONTROL_TIER_SEED.map((seed) => ({
      ...seed,
      parentId: 'ai-ctl',
      group: 'custom' as const,
      hasWarning: false,
    })),
    {
      // 专业版：动态增容 + 峰谷套利混合排程，参数由 AI 给，人工不改
      id: 'ai-pro',
      name: '天盈AI',
      group: 'ai',
      aiTier: 'PRO',
      isActive: true,
      hasWarning: false,
      blocks: [
        {
          id: 'ai-pro-1',
          startTime: '12:00',
          endTime: '14:00',
          threshold: '0',
          reserveCharge: '0',
          reserveDischarge: '0',
          strategyType: '动态增容',
          dischargeThreshold: '0',
          chargeOffset: '49',
          isCollapsed: true,
          subPeriods: []
        },
        {
          id: 'ai-pro-2',
          startTime: '14:00',
          endTime: '16:00',
          threshold: '0',
          reserveCharge: '0',
          reserveDischarge: '0',
          strategyType: '峰谷套利',
          dischargeThreshold: '0',
          dischargeOffset: '30',
          isCollapsed: true,
          subPeriods: []
        },
        {
          id: 'ai-pro-3',
          startTime: '16:00',
          endTime: '18:00',
          threshold: '0',
          reserveCharge: '0',
          reserveDischarge: '0',
          strategyType: '动态增容',
          dischargeThreshold: '0',
          // 安全预留偏移 15 kW
          dischargeOffset: '15',
          isCollapsed: true,
          subPeriods: []
        }
      ]
    },
  ]);

  const currentTemplate = templates.find(t => t.id === selectedId) || templates[0];
  /** 当前选中的是否为 AI 策略（不可人工编辑） */
  const isAiTemplate = currentTemplate.group === 'ai';
  /** 是否已填充调度配置块（AI 策略基础档内容待补充，暂为空） */
  const hasBlocks = currentTemplate.blocks.length > 0;
  /** 未开通态：AI 策略的调度参数不可见，先引导开通（自定义策略不受生命周期影响） */
  const aiLocked = isAiTemplate && lifecycle === 'presale';
  /** 基础档即「轻量版」：按天气绑定自定义策略，无逐日模拟的调度参数 */
  const isBasicAi = isAiTemplate && currentTemplate.aiTier === '基础';
  /** 轻量版可绑定的策略：仅自定义策略（智控版下的子策略不算） */
  const customTemplates = templates
    .filter((t) => t.group === 'custom' && !t.parentId)
    .map((t) => ({ id: t.id, name: t.name }));
  /** 智控版入口下已配置的策略 */
  const controlledTemplates = templates.filter((t) => t.parentId === currentTemplate.id);
  /** 当前策略是不是智控版下的某一条（是的话详情页给个回到清单的入口） */
  const parentHub = currentTemplate.parentId
    ? templates.find((t) => t.id === currentTemplate.parentId)
    : undefined;

  /** 智控版清单改了（新增 / 改名 / 删除），把最新名字广播给「批量操作」的下拉 */
  useEffect(() => {
    publishControlTierNames(
      templates.filter((t) => t.parentId === 'ai-ctl').map((t) => t.name),
    );
  }, [templates]);

  const socContainerRef = useRef<HTMLDivElement>(null);
  const [draggingBlockId, setDraggingBlockId] = useState<string | null>(null);
  const [draggingType, setDraggingType] = useState<'discharge' | 'charge' | null>(null);

  const handleSocDrag = (e: MouseEvent) => {
    if (!draggingBlockId || !draggingType || !socContainerRef.current) return;
    const rect = socContainerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.round(Math.max(0, Math.min(100, (x / rect.width) * 100)));
    
    updateBlockValue(draggingBlockId, draggingType === 'discharge' ? 'reserveDischarge' : 'reserveCharge', percentage.toString());
  };

  useEffect(() => {
    const handleMouseUp = () => {
      setDraggingBlockId(null);
      setDraggingType(null);
    };
    if (draggingType) {
      window.addEventListener('mousemove', handleSocDrag);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleSocDrag);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingType, currentTemplate]);

  const updateBlockValue = (blockId: string, key: keyof ScheduleBlock, value: any) => {
    setTemplates(prev => prev.map(t => {
      if (t.id === selectedId) {
        return {
          ...t,
          blocks: t.blocks.map(b => b.id === blockId ? { ...b, [key]: value } : b)
        };
      }
      return t;
    }));
  };

  const handleCopyBlock = (blockId: string) => {
    const blockToCopy = currentTemplate.blocks.find(b => b.id === blockId);
    if (!blockToCopy) return;
    
    const newBlock = { 
      ...JSON.parse(JSON.stringify(blockToCopy)), 
      id: Math.random().toString(36).substr(2, 9),
      isCollapsed: false 
    };

    const blockIndex = currentTemplate.blocks.findIndex(b => b.id === blockId);
    const newBlocks = currentTemplate.blocks.map(b => ({ ...b, isCollapsed: true }));
    newBlocks.splice(blockIndex + 1, 0, newBlock);

    setTemplates(prev => prev.map(t => t.id === selectedId ? { ...t, blocks: newBlocks } : t));
  };

  const handleDeleteBlock = (blockId: string) => {
    if (currentTemplate.blocks.length <= 1) return;
    const newBlocks = currentTemplate.blocks.filter(b => b.id !== blockId);
    setTemplates(prev => prev.map(t => t.id === selectedId ? { ...t, blocks: newBlocks } : t));
  };

  const toggleBlockCollapse = (blockId: string) => {
    setTemplates(prev => prev.map(t => t.id === selectedId ? {
      ...t,
      blocks: t.blocks.map(b => b.id === blockId ? { ...b, isCollapsed: !b.isCollapsed } : b)
    } : t));
  };

  const handleAddNewBlock = () => {
    const templateBlock = currentTemplate.blocks[0];
    const newBlock = { 
      ...JSON.parse(JSON.stringify(templateBlock)), 
      id: Math.random().toString(36).substr(2, 9), 
      isCollapsed: false 
    };

    const newBlocks = currentTemplate.blocks.map(b => ({ ...b, isCollapsed: true }));
    newBlocks.push(newBlock);

    setTemplates(prev => prev.map(t => t.id === selectedId ? { ...t, blocks: newBlocks } : t));
  };

  const handleCopyTemplate = (templateId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = templates.find(t => t.id === templateId);
    if (!target) return;
    const isAi = target.group === 'ai';

    const newTemplate: StrategyTemplate = {
      ...JSON.parse(JSON.stringify(target)),
      id: Math.random().toString(36).substr(2, 5),
      // AI 策略不可人工编辑，副本落到「自定义策略」分组，名称带上原档位便于追溯；
      // 智控版下的策略复制后仍留在同一个智控版入口里
      name: isAi ? `${target.name}【${AI_TIER_LABEL[target.aiTier!]}】-副本` : `${target.name}-副本`,
      group: 'custom',
      aiTier: undefined,
      isActive: false,
      isControlHub: undefined,
      parentId: target.parentId,
    };
    
    setTemplates([...templates, newTemplate]);
    setSelectedId(newTemplate.id);
    setIsEditing(false); // 复制后先显示概览
  };

  /** 智控版入口：新建一条策略，建成后直接进编辑态，省一步点击 */
  const handleCreateControlled = (hubId: string) => {
    const id = `ctl-${Date.now().toString(36)}`;
    const index = templates.filter((t) => t.parentId === hubId).length + 1;
    setTemplates((prev) => [
      ...prev,
      {
        id,
        parentId: hubId,
        name: `智控策略 ${index}`,
        group: 'custom',
        isActive: false,
        hasWarning: false,
        blocks: [
          {
            id: `${id}-b1`,
            startTime: '00:00',
            endTime: '07:00',
            threshold: '30',
            reserveCharge: '95',
            reserveDischarge: '0',
            strategyType: '峰谷套利',
            dischargeThreshold: '0',
            isCollapsed: false,
            subPeriods: [{ start: '00:00', end: '07:00', type: '充电', power: 300 }],
          },
        ],
      },
    ]);
    setSelectedId(id);
    setIsEditing(true);
  };

  /** 智控版入口：删掉一条策略 */
  const handleDeleteControlled = (id: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    if (selectedId === id) setSelectedId('ai-ctl');
  };

  const handleEdit = () => setIsEditing(true);
  const handleCancel = () => setIsEditing(false);
  const handleSave = () => setIsEditing(false);

  const strategyTypes = ["全额消纳（自发自用）", "余电上网（自发自用）", "峰谷套利", "动态增容", "需量控制", "动态调压", "需求响应"];

  return (
    <div className="flex-1 flex flex-col gap-4">
      {/* 顶部标签页切换：策略组合列表已移到「策略运行」下，这里不再出现 */}
      {view === 'config' && (
        <div className="flex items-center justify-between gap-8 border-b border-ds-border pb-3">
          <div className="flex items-center gap-8">
        <button
          onClick={() => setActiveTab('common')}
          className={`text-base font-bold pb-2 transition-all relative cursor-pointer ${
            activeTab === 'common'
              ? 'text-ds-primary-text font-black'
              : 'text-ds-text-tertiary hover:text-ds-text-secondary'
          }`}
        >
          公共配置
          {activeTab === 'common' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-ds-primary rounded-full animate-fade-in"></div>
          )}
        </button>
        <button
          onClick={() => setActiveTab('mode')}
          className={`text-base font-bold pb-2 transition-all relative cursor-pointer ${
            activeTab === 'mode'
              ? 'text-ds-primary-text font-black'
              : 'text-ds-text-tertiary hover:text-ds-text-secondary'
          }`}
        >
          模式管理
          {activeTab === 'mode' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-ds-primary rounded-full animate-fade-in"></div>
          )}
        </button>
        <button
          onClick={() => setActiveTab('valueAdd')}
          className={`text-base font-bold pb-2 transition-all relative cursor-pointer ${
            activeTab === 'valueAdd'
              ? 'text-ds-primary-text font-black'
              : 'text-ds-text-tertiary hover:text-ds-text-secondary'
          }`}
        >
          增值服务
          {activeTab === 'valueAdd' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-ds-primary rounded-full animate-fade-in"></div>
          )}
        </button>
          </div>

          <LifecycleSwitcher lifecycle={lifecycle} onSwitch={onSwitchLifecycle} />
        </div>
      )}

      {view === 'config' && activeTab === 'common' ? (
        <CommonConfigPanel />
      ) : view === 'config' && activeTab === 'mode' ? (
        <ModeManagementPanel />
      ) : view === 'config' && activeTab === 'valueAdd' ? (
        <ValueAddPanel />
      ) : (
        <div className="flex-1 flex gap-4 min-h-0">
      {!isEditing && (
        <div className="w-80 bg-ds-surface rounded-ds-card border border-ds-border shadow-ds-1 flex flex-col shrink-0 animate-in slide-in-from-left duration-300">
          <div className="p-4 border-b border-slate-50 flex items-center justify-between">
            <h3 className="font-black text-ds-text-primary tracking-tight text-sm">策略组合列表</h3>
            <button className="flex items-center gap-1 bg-ds-primary text-white rounded-ds-block hover:bg-ds-primary-hover transition-all shadow-ds-1 text-ds-caption px-2.5 py-1 font-bold whitespace-nowrap">
              <Plus className="w-3 h-3 shrink-0" /> 新增自定义策略
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {/* 生命周期角标 + 开通引导：AI 能力相关，跟着排在前面的 AI 策略走 */}
            <div className="flex items-center justify-end">
              <LifecycleBadge lifecycle={lifecycle} />
            </div>
            {lifecycle !== 'formal' && (
              <AiActivationGuide lifecycle={lifecycle} onActivate={onActivate} />
            )}

            {/* 一个平铺列表：轻量版 → 智控版 → 专业版 → 自定义策略。
                智控版下面的子策略不单独出现，只算在入口行的数量里。 */}
            {[...templates]
              .filter((t) => !t.parentId)
              .sort((a, b) => templateRank(a) - templateRank(b))
              .map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setSelectedId(t.id);
                  setIsEditing(false); // 切换策略退出编辑态，避免 AI 策略进入空编辑视图
                }}
                className={`w-full flex items-center justify-between p-4 rounded-ds-card transition-all group ${
                  selectedId === t.id ? 'bg-ds-primary-soft border-emerald-100 shadow-ds-1' : 'hover:bg-ds-subtle border-transparent'
                } border relative`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${t.isActive ? 'bg-ds-primary' : 'bg-ds-border-2'}`}></div>
                  {/* 名称前这个星标就是「天盈 AI 策略」的标识，三档都带，靠后面徽章区分档位 */}
                  {t.group === 'ai' && (
                    <Sparkles className="w-3.5 h-3.5 shrink-0 text-violet-500" aria-label="天盈 AI 策略" />
                  )}
                  <span className={`text-sm font-bold truncate ${selectedId === t.id ? 'text-ds-primary-text' : 'text-ds-text-secondary'}`}>{t.name}</span>
                  {t.group === 'ai' && lifecycle === 'presale' && (
                    <Lock className="w-3.5 h-3.5 text-ds-disabled shrink-0" />
                  )}
                  {t.group === 'ai' && t.aiTier && (
                    <span className={`shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-ds-control text-ds-caption font-bold border ${AI_TIER_STYLE[t.aiTier]}`}>
                      {AI_TIER_LABEL[t.aiTier]}
                    </span>
                  )}
                  {/* 智控版是入口，直接把里面配了几条策略带出来，不用点进去才知道 */}
                  {t.isControlHub && (
                    <span className="shrink-0 whitespace-nowrap text-ds-caption font-bold text-ds-text-tertiary">
                      {templates.filter((c) => c.parentId === t.id).length} 条
                    </span>
                  )}
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${selectedId === t.id ? 'translate-x-0 opacity-100 text-ds-primary-text' : 'translate-x-4 opacity-0 text-ds-disabled group-hover:opacity-100'}`} />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col gap-4 transition-all duration-300 min-w-0">
        {/* 智控版入口：不进单条策略的详情视图，先给一张清单 */}
        {currentTemplate.isControlHub && !aiLocked ? (
          <ControlTierPanel
            strategies={controlledTemplates.map((t) => ({ id: t.id, name: t.name }))}
            onCreate={() => handleCreateControlled(currentTemplate.id)}
            onOpen={(id) => {
              setSelectedId(id);
              setIsEditing(false);
            }}
            onCopy={(id) => handleCopyTemplate(id)}
            onDelete={handleDeleteControlled}
          />
        ) : (
        <div className="bg-ds-surface rounded-ds-card p-5 shadow-ds-1 border border-slate-50 flex-1 relative">
          
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-50">
            <div className="flex items-center gap-3">
              {isEditing && (
                <button onClick={handleCancel} className="p-1.5 hover:bg-ds-subtle rounded-full transition-colors">
                  <ArrowLeft className="w-4 h-4 text-ds-text-tertiary" />
                </button>
              )}
              <div>
                {/* 智控版下的策略：给一条回到清单的路，不然改完就找不回入口了 */}
                {parentHub && !isEditing && (
                  <button
                    onClick={() => {
                      setSelectedId(parentHub.id);
                      setIsEditing(false);
                    }}
                    className="flex items-center gap-1 mb-1 text-ds-caption font-bold text-violet-500 hover:text-violet-600 transition-colors"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    返回 天盈AI{AI_TIER_LABEL['标准']}
                  </button>
                )}
                <h2 className="text-lg font-black text-ds-text-primary tracking-tight flex items-center gap-2 whitespace-nowrap">
                  {!isEditing && isAiTemplate && (
                    <Sparkles className="w-4 h-4 shrink-0 text-violet-500" aria-label="天盈 AI 策略" />
                  )}
                  {isEditing
                    ? `编辑: ${currentTemplate.name}`
                    : isAiTemplate
                      ? `天盈AI${AI_TIER_LABEL[currentTemplate.aiTier!]}`
                      : currentTemplate.name}
                  {/* 智控版里的一条，标题上带档位徽章，和列表里的读法保持一致 */}
                  {!isEditing && parentHub && (
                    <span className={`shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-ds-control text-ds-caption font-bold border ${AI_TIER_STYLE['标准']}`}>
                      {AI_TIER_LABEL['标准']}
                    </span>
                  )}
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${
                      isAiTemplate
                        ? lifecycle === 'formal'
                          ? 'bg-ds-primary'
                          : 'bg-ds-border-2'
                        : currentTemplate.isActive
                          ? 'bg-ds-primary'
                          : 'bg-ds-border-2'
                    }`}
                  ></div>
                  <span
                    className={`text-ds-caption font-bold uppercase tracking-widest ${
                      isAiTemplate
                        ? lifecycle === 'formal'
                          ? 'text-ds-primary-text'
                          : 'text-ds-text-tertiary'
                        : currentTemplate.isActive
                          ? 'text-ds-primary-text'
                          : 'text-ds-text-tertiary'
                    }`}
                  >
                    {isAiTemplate
                      ? lifecycle === 'presale'
                        ? isBasicAi
                          ? '未开通 · 天气策略不可配置'
                          : '未开通 · 调度参数不可见'
                        : '正式运行 · 当前已激活应用至站点'
                      : currentTemplate.isActive
                        ? '当前已激活应用至站点'
                        : '草稿/离线编辑中'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center flex-wrap gap-3">
              {/* AI 策略按日期模拟：默认 T 日，最远 T+1；未开通态置灰不可选（轻量版是按天气配置，无日期维度） */}
              {isAiTemplate && !isBasicAi && (
                <div
                  className={`flex items-center gap-2 rounded-ds-card border px-3 py-2 ${
                    aiLocked ? 'border-ds-border bg-ds-subtle' : 'border-ds-border bg-ds-surface'
                  }`}
                  title={aiLocked ? '开通后可选择模拟日期' : '天盈AI策略按所选日期进行模拟'}
                >
                  <Calendar className={`w-4 h-4 ${aiLocked ? 'text-ds-disabled' : 'text-ds-text-tertiary'}`} />
                  <span className="text-ds-caption font-bold text-ds-text-secondary">模拟日期</span>
                  <input
                    type="date"
                    value={simDate}
                    max={tomorrowISO}
                    disabled={aiLocked}
                    onChange={(e) => setSimDate(e.target.value)}
                    className="bg-transparent text-sm font-bold text-ds-text-primary outline-none cursor-pointer w-[120px] disabled:text-ds-disabled disabled:cursor-not-allowed"
                  />
                </div>
              )}

              {!isEditing ? (
                isAiTemplate ? null : (
                  <>
                    <button onClick={handleEdit} className="flex items-center gap-2 px-6 py-2.5 bg-ds-primary text-white rounded-ds-card font-black text-sm hover:bg-ds-primary-hover transition-all shadow-ds-2 shadow-ds-1-100 group">
                      <Edit className="w-4 h-4" /> 修改策略
                    </button>
                    <button onClick={() => handleCopyTemplate(currentTemplate.id)} className="flex items-center gap-2 px-6 py-2.5 bg-ds-surface border border-ds-border text-ds-text-secondary rounded-ds-card font-black text-sm hover:bg-ds-subtle hover:border-ds-border-2 transition-all shadow-ds-1 group">
                      <Copy className="w-4 h-4 text-ds-text-tertiary group-hover:text-ds-info-text transition-colors" /> 复制副本
                    </button>
                    <button className="flex items-center gap-2 px-6 py-2.5 border border-rose-100 text-ds-danger-text rounded-ds-card font-black text-sm hover:bg-ds-danger-soft transition-all">
                      <Trash2 className="w-4 h-4" /> 删除
                    </button>
                  </>
                )
              ) : (
                <>
                  <button onClick={handleCancel} className="flex items-center gap-2 px-6 py-2.5 bg-ds-surface border border-ds-border text-ds-text-secondary rounded-ds-card font-black text-sm hover:bg-ds-subtle transition-all">
                    取消
                  </button>
                  <button onClick={handleSave} className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 text-white rounded-ds-card font-black text-sm hover:bg-slate-800 transition-all shadow-ds-2 shadow-slate-200">
                    <Save className="w-4 h-4 mr-2" /> 确认并保存
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-8">
            {/* 未开通态：AI 策略参数不可见，改为展示该档位的宣传页（三档内容各异）。
                开通入口统一在左侧列表区的引导卡，这里不再挂按钮。 */}
            {aiLocked && currentTemplate.aiTier && <AiTierPromo tier={currentTemplate.aiTier} />}

            {/* 基础档 = 轻量版：按天气配置自定义策略（未开通态已被上方整块锁定） */}
            {!aiLocked && isBasicAi && (
              <LightIntelligencePanel
                weatherTypes={weatherTypes}
                bindings={weatherBindings}
                customTemplates={customTemplates}
                onBind={handleBindWeather}
                onCreateTemplate={handleCreateCustomTemplate}
                onViewTemplate={(id) => {
                  setSelectedId(id);
                  setIsEditing(false);
                }}
              />
            )}

            {/* 天盈AI专业版 · AI 需量调整：开关与两个基准值都取自公共配置那份数据 */}
            {!aiLocked && isAiTemplate && currentTemplate.aiTier === 'PRO' && (
              <AiDemandAdjustCard />
            )}

            {/* 已开通但尚无内容：说明内容待补充 */}
            {!hasBlocks && !aiLocked && !isBasicAi && (
              <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
                <div className="w-14 h-14 rounded-ds-card border bg-[#E8F7F1] border-[var(--ds-primary-border)] flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-[var(--ds-primary-text)]" />
                </div>
                <h3 className="text-base font-black text-ds-text-primary tracking-tight">
                  天盈AI{AI_TIER_LABEL[currentTemplate.aiTier!]}
                </h3>
                <p className="text-sm text-ds-text-tertiary font-medium max-w-md leading-relaxed">
                  该策略已进入正式运行，由天盈 AI 持续托管与迭代，无需人工干预。
                </p>
              </div>
            )}

            {/* 已开通态渲染调度参数（未开通态不可见） */}
            {hasBlocks && !aiLocked && currentTemplate.blocks.map((block) => (
              <div key={block.id} className={`bg-ds-subtle rounded-[2rem] border border-ds-border p-0 relative transition-all duration-300 ${focusedThresholdBlockId === block.id ? 'z-[100]' : 'z-10'}`}>
                <div 
                  className={`flex items-center justify-between p-8 cursor-pointer hover:bg-ds-subtle transition-colors ${!block.isCollapsed ? 'border-b border-ds-border' : ''} ${block.isCollapsed ? 'rounded-[2rem]' : 'rounded-t-[2rem]'}`}
                  onClick={() => toggleBlockCollapse(block.id)}
                >
                  <div className="flex flex-wrap items-center gap-x-8 gap-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <div className="w-1.5 h-4 bg-ds-info rounded-full"></div>
                      <span className="text-sm font-black text-ds-text-primary uppercase tracking-tight">
                        调度时段: {block.startTime} ~ {block.endTime}
                      </span>
                    </div>

                    {block.isCollapsed && (
                      <div className="flex flex-wrap items-center gap-3 2xl:gap-8 animate-in fade-in slide-in-from-left-4 duration-500 overflow-hidden">
                        <div className="flex items-center gap-2 px-3 py-1 bg-ds-surface border border-ds-border rounded-ds-card shrink-0 whitespace-nowrap">
                          <span className="text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest">策略:</span>
                          <span className="text-xs font-black text-ds-text-primary">{block.strategyType}</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-ds-surface border border-ds-border rounded-ds-card shrink-0 whitespace-nowrap">
                          <span className="text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest">SOC预留:</span>
                          <span className="text-xs font-black text-ds-primary-text">放 {block.reserveDischarge}%</span>
                          <span className="text-ds-caption text-ds-disabled">/</span>
                          <span className="text-xs font-black text-ds-warning-text">充 {block.reserveCharge}%</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-ds-surface border border-ds-border rounded-ds-card shrink-0 whitespace-nowrap">
                          <span className="text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest">放电阈值:</span>
                          <span className="text-xs font-black text-ds-text-primary font-mono">{block.dischargeThreshold} kW</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 ml-4" onClick={(e) => e.stopPropagation()}>
                    {isEditing && (
                      <>
                        <button onClick={() => handleCopyBlock(block.id)} className="text-ds-disabled hover:text-ds-info-text transition-all p-2 hover:bg-ds-info-soft rounded-ds-card group" title="复制当前调度块">
                          <Copy className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        </button>
                        <button onClick={() => handleDeleteBlock(block.id)} className="text-ds-disabled hover:text-ds-danger-text transition-all p-2 hover:bg-ds-danger-soft rounded-ds-card group" title="删除当前调度块">
                          <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        </button>
                      </>
                    )}
                    <button 
                      onClick={() => toggleBlockCollapse(block.id)} 
                      className="p-2 text-ds-text-tertiary hover:text-ds-text-secondary hover:bg-ds-border-2 transition-all rounded-ds-card"
                    >
                      {block.isCollapsed ? <ChevronDown className="w-5 h-5" /> : <ChevronUp className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {!block.isCollapsed && (
                  <div className="p-4 animate-in slide-in-from-top-4 duration-500">
                    <div className="grid grid-cols-12 gap-4">
                      <div className="col-span-12 xl:col-span-6 space-y-2">
                        <label className="text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest flex items-center gap-2"><span className="text-ds-danger-text">*</span> 策略生效时段</label>
                        {isEditing ? (
                          <div className="flex items-center gap-3">
                            <div className="relative flex-1">
                              <input 
                                type="text" 
                                value={block.startTime} 
                                onChange={(e) => updateBlockValue(block.id, 'startTime', e.target.value)}
                                className="w-full bg-ds-surface border border-ds-border rounded-ds-card px-4 py-3 text-sm font-bold focus:ring-2 ring-emerald-100 outline-none pr-10 font-mono" 
                              />
                              <Clock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ds-disabled" />
                            </div>
                            <span className="text-ds-disabled font-bold">~</span>
                            <div className="relative flex-1">
                              <input 
                                type="text" 
                                value={block.endTime} 
                                onChange={(e) => updateBlockValue(block.id, 'endTime', e.target.value)}
                                className="w-full bg-ds-surface border border-ds-border rounded-ds-card px-4 py-3 text-sm font-bold focus:ring-2 ring-emerald-100 outline-none pr-10 font-mono" 
                              />
                              <Clock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ds-disabled" />
                            </div>
                          </div>
                        ) : <div className="text-sm font-black text-ds-text-primary px-2 py-3 font-mono">{block.startTime} ~ {block.endTime}</div>}
                      </div>
                      <div className="col-span-12 xl:col-span-6 space-y-4">
                        <label className="text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest flex items-center gap-2">全局逆流限额阈值</label>
                        <div className="relative">
                          <input disabled={!isEditing} type="number" placeholder="请输入数值" value={block.threshold} onChange={(e) => updateBlockValue(block.id, 'threshold', e.target.value)} className="w-full bg-ds-surface border border-ds-border disabled:bg-transparent disabled:border-transparent rounded-ds-card px-4 py-3 text-sm font-bold focus:ring-2 ring-emerald-100 outline-none pr-12" />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-ds-text-tertiary font-bold uppercase">kW</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-ds-border pt-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest flex items-center gap-1.5">
                            储能放电预留容量
                            {isEditing && <div className="w-1.5 h-1.5 rounded-full bg-ds-primary animate-pulse"></div>}
                          </div>
                          {isEditing ? <div className="flex items-center gap-2"><input type="number" value={block.reserveDischarge} onChange={(e) => updateBlockValue(block.id, 'reserveDischarge', e.target.value)} className="w-24 bg-ds-surface border border-ds-border rounded-ds-block px-3 py-1.5 text-xs font-black focus:ring-2 ring-emerald-100 outline-none" /><span className="text-xs text-ds-text-tertiary font-bold">%</span></div> : <div className="text-sm font-black text-ds-primary-text">{block.reserveDischarge}%</div>}
                        </div>
                        <div className="space-y-1 text-right">
                          <div className="text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest flex items-center gap-2 justify-end">
                            {isEditing && <div className="w-1.5 h-1.5 rounded-full bg-ds-warning animate-pulse"></div>}
                            储能充电预留容量
                          </div>
                          {isEditing ? <div className="flex items-center gap-2 justify-end"><input type="number" value={block.reserveCharge} onChange={(e) => updateBlockValue(block.id, 'reserveCharge', e.target.value)} className="w-24 bg-ds-surface border border-ds-border rounded-ds-block px-3 py-1.5 text-xs font-black focus:ring-2 ring-emerald-100 outline-none" /><span className="text-xs text-ds-text-tertiary font-bold">%</span></div> : <div className="text-sm font-black text-ds-warning-text">{block.reserveCharge}%</div>}
                        </div>
                      </div>
                      <div className="relative pt-6 pb-2 select-none" ref={socContainerRef}>
                        <div className="h-10 w-full bg-ds-subtle rounded-full flex overflow-hidden border border-ds-border shadow-inner relative">
                          <div className="w-[5%] h-full bg-ds-border-2 flex items-center justify-center text-ds-caption text-ds-text-secondary font-bold border-r border-white/50">5%</div>
                          <div 
                            className={`h-full bg-emerald-400/90 flex items-center justify-center text-ds-caption text-white font-black transition-all duration-300 border-r border-white/50 relative group ${isEditing ? 'cursor-col-resize' : ''}`} 
                            style={{ width: `${block.reserveDischarge}%` }}
                          >
                            {block.reserveDischarge}%
                            {isEditing && (
                              <div 
                                onMouseDown={() => { setDraggingBlockId(block.id); setDraggingType('discharge'); }}
                                className="absolute right-0 top-0 bottom-0 w-3 bg-emerald-600/30 hover:bg-emerald-600/50 cursor-col-resize flex items-center justify-center transition-colors border-l border-emerald-500/20"
                              >
                                <div className="w-0.5 h-4 bg-white/60 rounded-full"></div>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 h-full bg-ds-surface flex items-center justify-center text-ds-caption text-ds-text-tertiary font-black tracking-widest uppercase italic opacity-50">{(90 - parseInt(block.reserveDischarge) - parseInt(block.reserveCharge))}% 运行区间</div>
                          <div 
                            className={`h-full bg-amber-400/90 flex items-center justify-center text-ds-caption text-white font-black transition-all duration-300 border-l border-white/50 group relative ${isEditing ? 'cursor-col-resize' : ''}`} 
                            style={{ width: `${block.reserveCharge}%` }}
                          >
                            {block.reserveCharge}%
                            {isEditing && (
                              <div 
                                onMouseDown={() => { setDraggingBlockId(block.id); setDraggingType('charge'); }}
                                className="absolute left-0 top-0 bottom-0 w-3 bg-amber-600/30 hover:bg-amber-600/50 cursor-col-resize flex items-center justify-center transition-colors border-r border-amber-500/20"
                              >
                                <div className="w-0.5 h-4 bg-white/60 rounded-full"></div>
                              </div>
                            )}
                          </div>
                          <div className="w-[5%] h-full bg-ds-border-2 flex items-center justify-center text-ds-caption text-ds-text-secondary font-bold border-l border-white/50">5%</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-10 mt-10 border-t border-ds-border pt-10">
                      <div className="col-span-12 xl:col-span-4 space-y-4">
                        <label className="text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest flex items-center gap-2"><span className="text-ds-danger-text">*</span> 主算法调度策略</label>
                        {isEditing ? (
                          <div className="relative">
                            <select value={block.strategyType} onChange={(e) => updateBlockValue(block.id, 'strategyType', e.target.value)} className="w-full bg-ds-surface border border-ds-border rounded-ds-card px-4 py-3 text-sm font-bold focus:ring-2 ring-emerald-100 outline-none appearance-none transition-all shadow-ds-1">
                              {strategyTypes.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ds-text-tertiary pointer-events-none" />
                          </div>
                        ) : <div className="inline-flex px-4 py-2 rounded-ds-card text-xs font-black bg-ds-primary-soft text-ds-primary-text border border-emerald-100 shadow-ds-1">{block.strategyType}</div>}
                      </div>

                      {(block.strategyType === '全额消纳（自发自用）' || block.strategyType === '余电上网（自发自用）' || block.strategyType === '动态增容' || block.strategyType === '需量控制') && (
                        <div className="col-span-12 mt-6">
                          <div className="p-6 bg-ds-subtle rounded-ds-card border border-ds-border">
                             <div className="flex items-center gap-3 mb-6">
                                <div className="w-1.5 h-4 bg-ds-primary rounded-full"></div>
                                <span className="text-sm font-black text-ds-text-primary tracking-tight">允许充放电偏移量设置</span>
                             </div>

                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                               {(block.strategyType === '全额消纳（自发自用）' || block.strategyType === '余电上网（自发自用）') && (
                                 <div>
                                   <label className="block text-xs font-bold text-ds-text-secondary uppercase tracking-widest mb-2">允许充电偏移量</label>
                                   <div className="relative">
                                      <input 
                                        type="number" 
                                        value={block.chargeOffset || ''} 
                                        onChange={(e) => updateBlockValue(block.id, 'chargeOffset', e.target.value)} 
                                        onFocus={() => isEditing && setFocusedThresholdBlockId(block.id)}
                                        onBlur={() => setFocusedThresholdBlockId(null)}
                                        disabled={!isEditing}
                                        className="w-full bg-ds-surface border border-ds-border rounded-ds-card px-4 py-3 text-sm font-bold focus:ring-2 ring-emerald-100 outline-none transition-all shadow-ds-1 disabled:bg-ds-subtle disabled:text-ds-text-secondary" 
                                      />
                                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-ds-text-tertiary font-bold">kW</span>
                                   </div>
                                 </div>
                               )}

                               {(block.strategyType === '动态增容' || block.strategyType === '需量控制') && (
                                 <div>
                                   <label className="block text-xs font-bold text-ds-text-secondary uppercase tracking-widest mb-2">允许放电偏移量</label>
                                   <div className="relative">
                                      <input 
                                        type="number" 
                                        value={block.dischargeOffset || ''} 
                                        onChange={(e) => updateBlockValue(block.id, 'dischargeOffset', e.target.value)} 
                                        onFocus={() => isEditing && setFocusedThresholdBlockId(block.id)}
                                        onBlur={() => setFocusedThresholdBlockId(null)}
                                        disabled={!isEditing}
                                        className="w-full bg-ds-surface border border-ds-border rounded-ds-card px-4 py-3 text-sm font-bold focus:ring-2 ring-emerald-100 outline-none transition-all shadow-ds-1 disabled:bg-ds-subtle disabled:text-ds-text-secondary" 
                                      />
                                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-ds-text-tertiary font-bold">kW</span>
                                   </div>
                                 </div>
                               )}

                               {focusedThresholdBlockId === block.id && (
                                 <div className="absolute top-full left-1/2 -translate-x-1/2 mt-4 z-50 w-[640px] bg-ds-surface rounded-ds-card shadow-ds-2 border border-ds-border p-6 animate-in fade-in slide-in-from-top-2">
                                   <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-ds-surface border-t border-l border-ds-border rotate-45"></div>
                                   <div className="font-black text-ds-text-primary text-sm mb-4 text-center tracking-tight">电网功率边界与调控偏移量图解</div>
                                   
                                   <svg viewBox="0 0 600 440" className="w-full h-auto bg-ds-subtle rounded-ds-card border border-ds-border">
                                      <defs>
                                        <marker id="arrowDown" markerWidth="10" markerHeight="10" refX="5" refY="8" orient="auto-start-reverse">
                                          <path d="M 0 0 L 5 8 L 10 0 z" fill="var(--ds-primary)" />
                                        </marker>
                                        <marker id="arrowUp" markerWidth="10" markerHeight="10" refX="5" refY="2" orient="auto">
                                          <path d="M 0 10 L 5 2 L 10 10 z" fill="var(--ds-primary)" />
                                        </marker>
                                        <marker id="arrowDownBlue" markerWidth="10" markerHeight="10" refX="5" refY="8" orient="auto-start-reverse">
                                          <path d="M 0 0 L 5 8 L 10 0 z" fill="var(--ds-info)" />
                                        </marker>
                                        <marker id="arrowUpBlue" markerWidth="10" markerHeight="10" refX="5" refY="2" orient="auto">
                                          <path d="M 0 10 L 5 2 L 10 10 z" fill="var(--ds-info)" />
                                        </marker>
                                      </defs>

                                      {/* Axis Bar */}
                                      <rect x="30" y="30" width="12" height="380" rx="6" fill="var(--ds-border-default)" />
                                      {/* Zones coloring on the axis */}
                                      <rect x="30" y="30" width="12" height="70" rx="6" fill="var(--ds-danger)" /> {/* Top Red */}
                                      <rect x="30" y="100" width="12" height="70" fill="var(--ds-warning)" /> {/* Top Yellow */}
                                      <rect x="30" y="170" width="12" height="100" fill="var(--ds-primary)" /> {/* Middle Green */}
                                      <rect x="30" y="270" width="12" height="70" fill="var(--ds-warning)" /> {/* Bottom Yellow */}
                                      <rect x="30" y="340" width="12" height="70" rx="6" fill="var(--ds-danger)" /> {/* Bottom Red */}

                                      {/* Highlight Zone Background */}
                                      <rect x="42" y="170" width="378" height="100" fill="var(--ds-info)" fillOpacity="0.05" />

                                      {/* Lines from the axis to the right */}
                                      <line x1="42" y1="40" x2="580" y2="40" stroke="var(--ds-danger)" strokeWidth="2" strokeDasharray="4 4"/>
                                      <line x1="42" y1="100" x2="580" y2="100" stroke="var(--ds-warning)" strokeWidth="2" strokeDasharray="4 4"/>
                                      <line x1="42" y1="170" x2="420" y2="170" stroke="var(--ds-primary-border)" strokeWidth="2" strokeDasharray="2 2"/>
                                      <line x1="42" y1="270" x2="420" y2="270" stroke="var(--ds-primary-border)" strokeWidth="2" strokeDasharray="2 2"/>
                                      <line x1="42" y1="340" x2="580" y2="340" stroke="var(--ds-warning)" strokeWidth="2" strokeDasharray="4 4"/>
                                      <line x1="42" y1="400" x2="580" y2="400" stroke="var(--ds-danger)" strokeWidth="2" strokeDasharray="4 4"/>

                                      {/* Texts */}
                                      <foreignObject x="50" y="26" width="530" height="40">
                                        <div xmlns="http://www.w3.org/1999/xhtml" className="flex flex-col">
                                          <span className="text-ds-body font-black text-ds-danger-text">【红色禁区】变压器额定容量</span>
                                          <span className="text-ds-caption text-ds-text-secondary mt-0.5">物理极限，绝对不能碰，碰了就停电。</span>
                                        </div>
                                      </foreignObject>

                                      <foreignObject x="50" y="86" width="530" height="40">
                                        <div xmlns="http://www.w3.org/1999/xhtml" className="flex flex-col">
                                          <span className="text-ds-body font-black text-ds-warning-text">【黄色警戒】超容阈值</span>
                                          <span className="text-ds-caption text-ds-text-secondary mt-0.5">调控触发点。一旦功率达到这里，储能系统立即开始“干活”（削峰）。</span>
                                        </div>
                                      </foreignObject>

                                      <foreignObject x="50" y="156" width="370" height="60">
                                        <div xmlns="http://www.w3.org/1999/xhtml" className="flex flex-col">
                                          <span className="text-ds-body font-black text-ds-primary-text">【绿色安全】允许充电偏移量</span>
                                          <span className="text-ds-caption text-ds-text-secondary mt-0.5 leading-snug">策略缓冲带。储能充电时，目标是停在“超容阈值 - 偏移量”的位置，给突然增加的负荷留出空间。</span>
                                        </div>
                                      </foreignObject>

                                      <foreignObject x="50" y="256" width="370" height="60">
                                        <div xmlns="http://www.w3.org/1999/xhtml" className="flex flex-col">
                                          <span className="text-ds-body font-black text-ds-primary-text">【绿色安全】允许放电偏移量</span>
                                          <span className="text-ds-caption text-ds-text-secondary mt-0.5 leading-snug">策略缓冲带。储能放电时，目标是停在“逆流阈值 + 偏移量”的位置，给突然增加的光伏留出空间。</span>
                                        </div>
                                      </foreignObject>

                                      <foreignObject x="50" y="326" width="530" height="40">
                                        <div xmlns="http://www.w3.org/1999/xhtml" className="flex flex-col">
                                          <span className="text-ds-body font-black text-ds-warning-text">【黄色警戒】逆流阈值</span>
                                          <span className="text-ds-caption text-ds-text-secondary mt-0.5">调控触发点。一旦功率跌到这里，系统立即开始“干活”（限制放电或反向充电）。</span>
                                        </div>
                                      </foreignObject>

                                      <foreignObject x="50" y="386" width="530" height="40">
                                        <div xmlns="http://www.w3.org/1999/xhtml" className="flex flex-col">
                                          <span className="text-ds-body font-black text-ds-danger-text">【红色禁区】0kW 刻度线</span>
                                          <span className="text-ds-caption text-ds-text-secondary mt-0.5">防逆流极限，绝对不能掉下去（漏电上网）。</span>
                                        </div>
                                      </foreignObject>

                                      {/* Arrows */}
                                      <g>
                                        <line x1="440" y1="100" x2="440" y2="162" stroke="var(--ds-primary-border)" strokeWidth="2" strokeDasharray="3 3"/>
                                        <line x1="440" y1="162" x2="440" y2="168" stroke="var(--ds-primary-border)" strokeWidth="2" markerEnd="url(#arrowDown)"/>
                                        <foreignObject x="450" y="125" width="140" height="30">
                                          <div xmlns="http://www.w3.org/1999/xhtml" className="text-ds-secondary font-black text-ds-primary-text drop-shadow-ds-1">
                                            允许充电偏移量
                                          </div>
                                        </foreignObject>

                                        {/* Storage operating zone */}
                                        <line x1="440" y1="178" x2="440" y2="262" stroke="var(--ds-info-border)" strokeWidth="2" strokeDasharray="3 3"/>
                                        <line x1="440" y1="178" x2="440" y2="172" stroke="var(--ds-info-border)" strokeWidth="2" markerEnd="url(#arrowUpBlue)"/>
                                        <line x1="440" y1="262" x2="440" y2="268" stroke="var(--ds-info-border)" strokeWidth="2" markerEnd="url(#arrowDownBlue)"/>
                                        <foreignObject x="450" y="208" width="140" height="30">
                                          <div xmlns="http://www.w3.org/1999/xhtml" className="text-ds-secondary font-black text-ds-info-text drop-shadow-ds-1 bg-white/60 px-1 rounded-ds-tag inline-block">
                                            储能充放运行区间
                                          </div>
                                        </foreignObject>

                                        <line x1="440" y1="340" x2="440" y2="278" stroke="var(--ds-primary-border)" strokeWidth="2" strokeDasharray="3 3"/>
                                        <line x1="440" y1="278" x2="440" y2="272" stroke="var(--ds-primary-border)" strokeWidth="2" markerEnd="url(#arrowUp)"/>
                                        <foreignObject x="450" y="295" width="140" height="30">
                                          <div xmlns="http://www.w3.org/1999/xhtml" className="text-ds-secondary font-black text-ds-primary-text drop-shadow-ds-1">
                                            允许放电偏移量
                                          </div>
                                        </foreignObject>
                                      </g>
                                   </svg>
                                 </div>
                               )}
                             </div>
                          </div>
                        </div>
                      )}

                      {block.strategyType === '峰谷套利' && (
                        <div className="col-span-12 mt-12 border-t border-ds-border pt-10">
                          <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                              <div onClick={() => updateBlockValue(block.id, 'subPeriods', [...block.subPeriods, { start: '00:00', end: '01:00', type: '充电', power: 0 }])} className="p-2 bg-ds-primary-soft rounded-ds-card cursor-pointer hover:bg-ds-primary-soft">
                                <Plus className="w-4 h-4 text-ds-primary-text" />
                              </div>
                              <span className="text-xs font-black text-ds-primary-text uppercase tracking-widest">新增调度时段</span>
                            </div>
                          </div>
                          <div className="bg-ds-surface rounded-ds-card border border-ds-border overflow-hidden shadow-ds-1">
                            <table className="w-full text-left">
                              <thead><tr className="bg-ds-subtle border-b border-ds-border"><th className="px-6 py-5 text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest">适用时段</th><th className="px-6 py-5 text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest">调度模式</th><th className="px-6 py-5 text-ds-caption font-black text-ds-text-tertiary uppercase tracking-widest">执行功率</th>{isEditing && <th className="px-6 py-5 text-center">操作</th>}</tr></thead>
                              <tbody className="divide-y divide-slate-50">{block.subPeriods.map((p, idx) => (
                                <tr key={idx} className="group hover:bg-ds-subtle">
                                  <td className="px-6 py-5 text-sm font-bold text-ds-text-primary font-mono">{p.start} ~ {p.end}</td>
                                  <td className="px-6 py-5"><span className="px-4 py-1.5 rounded-ds-card text-ds-caption font-black uppercase bg-ds-info-soft text-ds-info-text border border-blue-100">{p.type}模式</span></td>
                                  <td className="px-6 py-5 text-sm font-mono font-black text-ds-text-primary">{p.power.toFixed(1)} kW</td>
                                  {isEditing && (
                                    <td className="px-6 py-5 text-center">
                                      <div className="flex items-center justify-center gap-2">
                                        <button onClick={() => {
                                          const newSub = [...block.subPeriods];
                                          newSub.splice(idx+1, 0, JSON.parse(JSON.stringify(p)));
                                          updateBlockValue(block.id, 'subPeriods', newSub);
                                        }} className="text-ds-disabled hover:text-ds-info-text transition-all p-1.5 hover:bg-ds-info-soft rounded-ds-block"><Copy className="w-4 h-4" /></button>
                                        <button onClick={() => {
                                          updateBlockValue(block.id, 'subPeriods', block.subPeriods.filter((_, i) => i !== idx));
                                        }} className="text-ds-disabled hover:text-ds-danger-text transition-all p-1.5 hover:bg-ds-danger-soft rounded-ds-block"><Trash2 className="w-4 h-4" /></button>
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              ))}</tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {isEditing && (
               <div className="flex justify-center border-t border-slate-50 pt-12">
                 <button onClick={handleAddNewBlock} className="flex items-center gap-3 px-10 py-4 bg-ds-surface border-2 border-dashed border-ds-border text-ds-text-tertiary hover:text-ds-primary-text hover:border-[var(--ds-primary-border)] hover:bg-ds-primary-soft rounded-ds-card font-black text-sm transition-all shadow-ds-1 group">
                   <Plus className="w-6 h-6 group-hover:scale-110 transition-transform" /> 添加新调度配置块
                 </button>
               </div>
            )}
          </div>
        </div>
        )}
      </div>
    </div>
      )}
    </div>
  );
};

export default StrategyConfigPage;
