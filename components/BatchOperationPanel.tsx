/* ==========================================================================
   策略运行 · 策略排期 —— 批量操作面板（右栏）
   --------------------------------------------------------------------------
   交互顺序和旧版反过来：先在左侧日历上框出区间，再在右栏挑动作与规则。

     1 区间   日历上点首日、再点末日，区间归日历管，这里只回显
     2 动作   新增 / 移除 / 生效 / 失效，四个按钮平铺，不下拉
     3 规则   只有「新增」需要：策略模式、循环方式、生效状态
     4 预览   循环命中哪几天，实时回传给日历高亮；这里再列一遍日期
     5 确认   提交后日历上留痕，可撤销

   区间是「窗口」，循环是「窗口里哪几天真正排上」，两件事分开算。
   ========================================================================== */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { readControlTierNames, subscribeControlTierNames } from './controlTierData';

export type BatchAction = '批量新增' | '批量移除' | '批量生效' | '批量失效';
type StrategyMode = '天盈AI专业版' | '天盈AI智控版' | '天盈AI轻量版' | '自定义';
type EffectState = '立即生效' | '暂不生效';
type CycleKind = '每天' | '按周';

export interface BatchResult {
  action: BatchAction;
  start: string;
  end: string;
  dates: string[];
  detail: string;
}

/* ---------------------------------- 日期 ---------------------------------- */

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** 闭区间内的每一天 */
export function datesBetween(start: string, end: string): string[] {
  if (!start || !end || end < start) return [];
  const out: string[] = [];
  const endDate = parseYmd(end);
  for (const d = parseYmd(start); d <= endDate; d.setDate(d.getDate() + 1)) out.push(ymd(d));
  return out;
}

export interface CycleRule {
  kind: CycleKind;
  week: boolean[]; // 周一..周日
  everyWeek: number; // 每 N 周
}

export const DEFAULT_CYCLE: CycleRule = {
  kind: '每天',
  week: [true, true, true, true, true, false, false],
  everyWeek: 1,
};

/** 窗口 + 循环 → 真正命中的日期 */
export function hitDatesOf(start: string, end: string, rule: CycleRule): string[] {
  const all = datesBetween(start, end);
  if (!all.length) return [];
  switch (rule.kind) {
    case '按周': {
      const first = parseYmd(all[0]);
      return all.filter(d => {
        const day = parseYmd(d);
        const idx = (day.getDay() + 6) % 7; // 周一 = 0
        const weekNo = Math.floor((day.getTime() - first.getTime()) / 86400000 / 7);
        return rule.week[idx] && weekNo % Math.max(1, rule.everyWeek) === 0;
      });
    }
    default:
      return all;
  }
}

/* ---------------------------------- 常量 ---------------------------------- */

const ACTIONS: BatchAction[] = ['批量新增', '批量移除', '批量生效', '批量失效'];

const ACTION_HINT: Record<BatchAction, string> = {
  批量新增: '给区间内的日子铺上新的排期',
  批量移除: '把区间内已有的排期清掉',
  批量生效: '让区间内已排的策略开始执行',
  批量失效: '让区间内已排的策略暂停执行',
};

const MODE_OPTIONS: StrategyMode[] = ['天盈AI专业版', '天盈AI智控版', '天盈AI轻量版', '自定义'];

const COMBO_OPTIONS = ['工作日储能套利', '周末光伏全额消纳', '需量控制优先'];

const CYCLE_KINDS: CycleKind[] = ['每天', '按周'];

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

/* 原型里「今天」固定在这一天，和日历上标的一致 */
const TODAY = '2026-07-10';

/** 站点上已有的策略，和日历上画出来的策略条对齐；移除/生效/失效都得先勾 */
const EXISTING_STRATEGIES: {
  id: string;
  name: string;
  tone: 'indigo' | 'emerald' | 'slate' | 'amber';
  dates: string[];
}[] = [
  {
    id: 'std',
    name: '天盈AI智控版',
    tone: 'indigo',
    dates: [
      '2026-07-13', '2026-07-14', '2026-07-15', '2026-07-16', '2026-07-17',
      '2026-07-20', '2026-07-21', '2026-07-22', '2026-07-23', '2026-07-24',
      '2026-07-27', '2026-07-28', '2026-07-29', '2026-07-30', '2026-07-31',
    ],
  },
  {
    id: 'pro',
    name: '天盈AI专业版',
    tone: 'emerald',
    dates: ['2026-07-07', '2026-07-08', '2026-07-13', '2026-07-14'],
  },
  {
    id: 'tpl',
    name: '七月策略模板',
    tone: 'slate',
    dates: ['2026-07-04', '2026-07-05', '2026-07-11', '2026-07-12', '2026-07-18', '2026-07-19'],
  },
  {
    id: 'light',
    name: '天盈AI轻量版',
    tone: 'amber',
    dates: ['2026-07-01', '2026-07-02', '2026-07-03'],
  },
];

const TONE_CLASS: Record<string, string> = {
  indigo: 'bg-ds-secondary',
  emerald: 'bg-ds-primary',
  slate: 'bg-slate-400',
  amber: 'bg-ds-warning',
};

/* ---------------------------------- 面板 ---------------------------------- */

interface Props {
  start: string;
  end: string;
  action: BatchAction | null;
  onActionChange: (a: BatchAction) => void;
  /** 右栏改日期 → 回传页面，左侧日历同步高亮 */
  onRangeChange: (start: string, end: string) => void;
  /** 命中的日期回传给日历高亮 */
  onPreviewChange: (dates: string[]) => void;
  onClearSelection: () => void;
  onSubmit: (r: BatchResult) => void;
  onClose: () => void;
}

export default function BatchOperationPanel({
  start,
  end,
  action,
  onActionChange,
  onRangeChange,
  onPreviewChange,
  onClearSelection,
  onSubmit,
  onClose,
}: Props) {
  const [mode, setMode] = useState<StrategyMode>('天盈AI专业版');
  const [combo, setCombo] = useState('');
  /* 智控版里可能挂了好几条策略，批量新增得指明铺哪一条 */
  const [ctlStrategy, setCtlStrategy] = useState('');
  const [ctlNames, setCtlNames] = useState<string[]>(readControlTierNames);
  const [effect, setEffect] = useState<EffectState>('立即生效');
  const [cycle, setCycle] = useState<CycleRule>(DEFAULT_CYCLE);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => subscribeControlTierNames(() => setCtlNames(readControlTierNames())), []);

  /* 只点了起始日时按单日算，免得「共 0 天」卡住确认 */
  const effEnd = end || start;
  const range = useMemo(() => datesBetween(start, effEnd), [start, effEnd]);
  const isCreate = action === '批量新增';

  /** 每个已有策略在区间内落在哪几天；0 天的不让勾 */
  const strategyRows = useMemo(() => {
    const inRange = new Set(range);
    return EXISTING_STRATEGIES.map(s => ({
      ...s,
      hits: s.dates.filter(d => inRange.has(d)),
    }));
  }, [range]);

  const pickedNames = EXISTING_STRATEGIES.filter(s => picked.includes(s.id)).map(s => s.name);

  /** 新增按循环算命中；其余动作取「选中策略 ∩ 区间」的日子 */
  const hit = useMemo(() => {
    if (!action) return [];
    if (isCreate) return hitDatesOf(start, effEnd, cycle);
    const inRange = new Set(range);
    const set = new Set<string>();
    strategyRows
      .filter(r => picked.includes(r.id))
      .forEach(r => r.hits.forEach(d => inRange.has(d) && set.add(d)));
    return [...set].sort();
  }, [action, isCreate, start, effEnd, cycle, range, strategyRows, picked]);

  /* 命中集合回传给日历 */
  useEffect(() => {
    onPreviewChange(hit);
  }, [hit, onPreviewChange]);

  const canSubmit = !!action && hit.length > 0 && (isCreate || picked.length > 0);
  const cycleNote = isCreate
    ? cycle.kind === '每天'
      ? `区间 ${range.length} 天，每天命中`
      : `区间 ${range.length} 天，按周命中 ${hit.length} 天`
    : `选中 ${picked.length} 个策略，命中 ${hit.length} 天`;

  /** 提交摘要里显示的模式名：自定义带组合名，智控版带选中的那条策略名 */
  const modeLabel =
    mode === '自定义'
      ? `${mode}·${combo}`
      : mode === '天盈AI智控版' && ctlStrategy
        ? `${mode}·${ctlStrategy}`
        : mode;

  const togglePick = (id: string) => {
    setPicked(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
    setError('');
  };

  const submit = () => {
    if (!action) {
      setError('先选一个动作');
      return;
    }
    if (isCreate && mode === '自定义' && !combo) {
      setError('请选择策略组合');
      return;
    }
    if (isCreate && mode === '天盈AI智控版' && !ctlStrategy) {
      setError('请选择一条智控版策略');
      return;
    }
    if (!isCreate && picked.length === 0) {
      setError('请至少勾选一个策略');
      return;
    }
    if (!hit.length) {
      setError('这个区间里没有命中的日期');
      return;
    }
    onSubmit({
      action,
      start,
      end,
      dates: hit,
      detail: isCreate
        ? `${modeLabel} · ${cycleText(cycle)} · ${effect} · 命中 ${hit.length} 天`
        : `${pickedNames.join('、')} · 命中 ${hit.length} 天`,
    });
    /* 提交完把勾选清掉，免得下一次操作带着上次的策略 */
    setPicked([]);
  };

  return (
    <div className="bg-ds-surface rounded-ds-card shadow-[0_2px_10px_rgba(0,0,0,0.02)] border border-slate-100 flex flex-col h-full max-h-[calc(100vh-196px)] overflow-hidden">
      {/* 头部 */}
      <div className="p-4 pb-3 border-b border-slate-100 shrink-0 flex justify-between items-start">
        <div className="min-w-0">
          <h3 className="text-base font-black text-ds-text-primary">批量操作</h3>
          <p className="text-ds-caption text-ds-text-tertiary mt-0.5">选时间段，批量铺排期</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 shrink-0 rounded-ds-block flex items-center justify-center text-ds-text-tertiary hover:bg-ds-subtle hover:text-ds-text-secondary transition-colors"
          title="退出批量"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-5" style={{ scrollbarWidth: 'none' }}>
        {/* 目标时间：右栏仍是主入口，左侧日历只做同步回显 */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-ds-body font-bold text-ds-text-primary">
              <span className="text-ds-danger-text mr-0.5">*</span>目标时间
            </p>
            {start && (
              <button
                type="button"
                onClick={onClearSelection}
                className="text-ds-caption font-bold text-ds-text-tertiary hover:text-ds-text-secondary"
              >
                清除
              </button>
            )}
          </div>

          <RangePicker start={start} end={end} today={TODAY} onChange={onRangeChange} />

          <p className="mt-1.5 text-ds-caption text-ds-text-tertiary">
            {start
              ? `共 ${range.length} 天；也可以直接在左侧日历上点起止日`
              : '可在上面选区间，或直接在左侧日历上点起止日'}
          </p>
        </div>

        {!start ? (
          <EmptyState />
        ) : (
          <>
            {/* 动作 */}
            <div>
              <p className="mb-1.5 text-ds-body font-bold text-ds-text-primary">要做什么</p>
              <div className="grid grid-cols-2 gap-2">
                {ACTIONS.map(a => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      onActionChange(a);
                      setError('');
                    }}
                    className={`h-9 rounded-ds-block text-ds-body font-bold border transition-colors ${
                      action === a
                        ? 'bg-ds-primary border-emerald-500 text-white shadow-ds-1'
                        : 'bg-ds-surface border-ds-border text-ds-text-secondary hover:border-[var(--ds-primary-border)] hover:text-ds-primary-text'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
              {action && <p className="mt-1.5 text-ds-caption text-ds-text-tertiary">{ACTION_HINT[action]}</p>}
            </div>

            {/* 移除 / 生效 / 失效：先勾要操作哪些策略，可多选 */}
            {action && !isCreate && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-ds-body font-bold text-ds-text-primary">
                    <span className="text-ds-danger-text mr-0.5">*</span>要操作的策略
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const all = strategyRows.filter(r => r.hits.length > 0).map(r => r.id);
                      setPicked(picked.length === all.length ? [] : all);
                      setError('');
                    }}
                    className="text-ds-caption font-bold text-ds-primary-text hover:text-ds-primary-text"
                  >
                    {picked.length === strategyRows.filter(r => r.hits.length > 0).length ? '取消全选' : '全选'}
                  </button>
                </div>

                <div className="space-y-1.5">
                  {strategyRows.map(r => {
                    const checked = picked.includes(r.id);
                    const disabled = r.hits.length === 0;
                    return (
                      <label
                        key={r.id}
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-ds-block border transition-colors ${
                          disabled
                            ? 'border-slate-100 bg-ds-subtle cursor-not-allowed'
                            : checked
                              ? 'border-[var(--ds-primary-border)] bg-emerald-50/60 cursor-pointer'
                              : 'border-ds-border hover:border-ds-border-2 cursor-pointer'
                        }`}
                      >
                        <span
                          className={`w-[15px] h-[15px] rounded-[3px] border flex items-center justify-center shrink-0 ${
                            checked && !disabled
                              ? 'bg-ds-primary border-emerald-500'
                              : 'border-ds-border-2 bg-ds-surface'
                          }`}
                        >
                          {checked && !disabled && (
                            <svg viewBox="0 0 10 8" className="w-2.5 h-2" fill="none">
                              <path
                                d="M1 4l2.5 2.5L9 1"
                                stroke="white"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          )}
                        </span>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked && !disabled}
                          disabled={disabled}
                          onChange={() => !disabled && togglePick(r.id)}
                        />
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${TONE_CLASS[r.tone]}`} />
                        <span
                          className={`text-ds-body truncate ${
                            disabled ? 'text-ds-text-tertiary' : 'text-ds-text-primary font-medium'
                          }`}
                        >
                          {r.name}
                        </span>
                        <span className="ml-auto text-ds-caption text-ds-text-tertiary shrink-0">
                          {disabled ? '区间内无排期' : `${r.hits.length} 天`}
                        </span>
                      </label>
                    );
                  })}
                </div>

                {picked.length === 0 && (
                  <p className="mt-1.5 text-ds-caption text-ds-text-tertiary">勾选后，只有这些策略的排期会被处理</p>
                )}
              </div>
            )}

            {/* 新增规则 */}
            {isCreate && (
              <>
                <div>
                  <p className="mb-1.5 text-ds-body font-bold text-ds-text-primary">策略模式</p>
                  <div className="flex items-center gap-x-4 gap-y-2 flex-wrap">
                    {MODE_OPTIONS.map(m => (
                      <label
                        key={m}
                        className="flex items-center gap-1.5 cursor-pointer select-none"
                      >
                        <span
                          className={`w-[15px] h-[15px] rounded-full border flex items-center justify-center ${
                            mode === m ? 'border-emerald-500' : 'border-ds-border-2'
                          }`}
                        >
                          {mode === m && <span className="w-[7px] h-[7px] rounded-full bg-ds-primary" />}
                        </span>
                        <input
                          type="radio"
                          className="sr-only"
                          checked={mode === m}
                          onChange={() => {
                            setMode(m);
                            /* 换了模式，上一条模式留下的报错就不作数了 */
                            setError('');
                          }}
                        />
                        <span className={`text-ds-body ${mode === m ? 'text-ds-text-primary font-bold' : 'text-ds-text-secondary'}`}>
                          {m}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {mode === '自定义' && (
                  <div>
                    <p className="mb-1.5 text-ds-body font-bold text-ds-text-primary">
                      <span className="text-ds-danger-text mr-0.5">*</span>策略组合
                    </p>
                    <ComboSelect
                      value={combo}
                      options={COMBO_OPTIONS}
                      onChange={c => {
                        setCombo(c);
                        setError('');
                      }}
                    />
                  </div>
                )}

                {/* 智控版是个入口，里面挂了好几条策略，铺排期前得指明是哪一条 */}
                {mode === '天盈AI智控版' && (
                  <div>
                    <p className="mb-1.5 text-ds-body font-bold text-ds-text-primary">
                      <span className="text-ds-danger-text mr-0.5">*</span>智控版策略
                    </p>
                    <ComboSelect
                      value={ctlStrategy}
                      options={ctlNames}
                      placeholder="请选择一条智控版策略"
                      onChange={c => {
                        setCtlStrategy(c);
                        setError('');
                      }}
                    />
                    <p className="mt-1.5 text-ds-caption text-ds-text-tertiary">
                      智控版可以配多条策略，这里选中的那条才会铺到区间里的每一天
                    </p>
                  </div>
                )}

                <div>
                  <p className="mb-1.5 text-ds-body font-bold text-ds-text-primary">循环方式</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {CYCLE_KINDS.map(k => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setCycle(c => ({ ...c, kind: k }))}
                        className={`h-7 px-2.5 rounded-ds-control text-ds-secondary font-bold border transition-colors ${
                          cycle.kind === k
                            ? 'border-emerald-500 bg-ds-primary-soft text-ds-primary-text'
                            : 'border-ds-border text-ds-text-secondary hover:border-ds-border-2'
                        }`}
                      >
                        {k}
                      </button>
                    ))}
                  </div>

                  {cycle.kind === '按周' && (
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center gap-1">
                        {WEEK_LABELS.map((w, i) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() =>
                              setCycle(c => ({ ...c, week: c.week.map((v, j) => (j === i ? !v : v)) }))
                            }
                            className={`w-7 h-7 rounded-ds-control text-ds-secondary font-bold border transition-colors ${
                              cycle.week[i]
                                ? 'border-emerald-500 bg-ds-primary text-white'
                                : 'border-ds-border text-ds-text-secondary hover:border-ds-border-2'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 text-ds-secondary text-ds-text-secondary">
                        <span>每</span>
                        <Stepper
                          value={cycle.everyWeek}
                          min={1}
                          max={4}
                          onChange={v => setCycle(c => ({ ...c, everyWeek: v }))}
                        />
                        <span>周重复一次</span>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 text-ds-body font-bold text-ds-text-primary">生效状态</p>
                  <div className="flex items-center gap-x-6">
                    {(['立即生效', '暂不生效'] as EffectState[]).map(s => (
                      <label key={s} className="flex items-center gap-1.5 cursor-pointer select-none">
                        <span
                          className={`w-[15px] h-[15px] rounded-full border flex items-center justify-center ${
                            effect === s ? 'border-emerald-500' : 'border-ds-border-2'
                          }`}
                        >
                          {effect === s && <span className="w-[7px] h-[7px] rounded-full bg-ds-primary" />}
                        </span>
                        <input
                          type="radio"
                          className="sr-only"
                          checked={effect === s}
                          onChange={() => setEffect(s)}
                        />
                        <span className={`text-ds-body ${effect === s ? 'text-ds-text-primary font-bold' : 'text-ds-text-secondary'}`}>
                          {s}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 预览 */}
            {action && (
              <div className="rounded-ds-block border border-ds-border p-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-ds-body font-bold text-ds-text-primary">会落到哪几天</span>
                  <span className="text-ds-secondary text-ds-text-tertiary">{cycleNote}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {hit.length === 0 ? (
                    <span className="text-ds-secondary text-ds-disabled">这个区间里没有可操作的日子</span>
                  ) : (
                    hit.map(d => (
                      <span
                        key={d}
                        className="px-1.5 py-0.5 rounded-ds-tag bg-ds-primary-soft text-ds-primary-text text-ds-caption font-mono font-bold"
                      >
                        {d.slice(5)}
                      </span>
                    ))
                  )}
                </div>
                {isCreate && hit.length > 0 && (
                  <p className="mt-2 text-ds-caption text-ds-text-tertiary">
                    已在执行的日子会被覆盖，确认后可在提示条上撤销。
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* 底部 */}
      <div className="shrink-0 px-4 py-3 border-t border-slate-100 flex items-center justify-between gap-3">
        <span className="text-ds-caption text-ds-danger-text flex-1 min-w-0 truncate">{error}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-ds-control text-ds-body font-bold text-ds-text-secondary border border-ds-border hover:bg-ds-subtle transition-colors"
          >
            取消
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!canSubmit}
            className={`px-4 py-2 rounded-ds-control text-ds-body font-bold shadow-ds-1 transition-colors ${
              canSubmit
                ? 'text-white bg-ds-primary hover:bg-ds-primary-hover'
                : 'text-white bg-ds-border-2 cursor-not-allowed'
            }`}
          >
            确认
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- 零件 ---------------------------------- */

function EmptyState() {
  return (
    <div className="flex flex-col items-center text-center gap-2 py-8">
      <div className="w-11 h-11 rounded-full bg-ds-primary-soft flex items-center justify-center">
        <CalendarDays className="w-5 h-5 text-ds-primary-text" />
      </div>
      <p className="text-ds-body font-bold text-ds-text-primary">选好时间，再挑一个动作</p>
      <div className="mt-1 flex items-center gap-1 text-ds-caption text-ds-disabled">
        <span>选时间</span>
        <ChevronRight className="w-3 h-3" />
        <span>选动作</span>
        <ChevronRight className="w-3 h-3" />
        <span>确认</span>
      </div>
    </div>
  );
}

/* ------------------------------- 日期区间选择 ------------------------------- */

function RangePicker({
  start,
  end,
  today,
  onChange,
}: {
  start: string;
  end: string;
  today: string;
  onChange: (start: string, end: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const b = start ? parseYmd(start) : parseYmd(`${TODAY.slice(0, 7)}-01`);
    return { y: b.getFullYear(), m: b.getMonth() };
  });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const shift = (delta: number) => {
    const d = new Date(view.y, view.m + delta, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  /** 第一次点定起点，第二次点定终点；点早于起点的日子则重定起点 */
  const pick = (d: string) => {
    if (!start || (start && end)) {
      onChange(d, '');
      return;
    }
    if (d < start) {
      onChange(d, '');
      return;
    }
    onChange(start, d);
    setOpen(false);
  };

  return (
    <div ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`w-full h-9 px-3 rounded-ds-control border bg-ds-surface flex items-center justify-between gap-2 text-ds-body transition-colors ${
          open ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-ds-border-2 hover:border-slate-400'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <CalendarDays className="w-3.5 h-3.5 text-ds-text-tertiary shrink-0" />
          {start ? (
            <>
              <span className="text-ds-text-primary font-mono">{start}</span>
              <span className="text-ds-disabled">→</span>
              <span className={`font-mono ${end ? 'text-ds-text-primary' : 'text-ds-text-tertiary'}`}>
                {end || '结束日期'}
              </span>
            </>
          ) : (
            <span className="text-ds-text-tertiary">开始日期　→　结束日期</span>
          )}
        </span>
        <ChevronRight className={`w-3.5 h-3.5 text-ds-text-tertiary shrink-0 transition-transform ${open ? 'rotate-90' : ''}`} />
      </button>

      {open && (
        <div className="mt-2 rounded-ds-block border border-ds-border bg-ds-surface p-2">
          <MonthGrid
            year={view.y}
            month={view.m}
            start={start}
            end={end}
            today={today}
            pick={pick}
            onPrev={() => shift(-1)}
            onPrevYear={() => shift(-12)}
            onNext={() => shift(1)}
            onNextYear={() => shift(12)}
          />
        </div>
      )}
    </div>
  );
}

function MonthGrid({
  year,
  month,
  start,
  end,
  today,
  pick,
  onPrev,
  onPrevYear,
  onNext,
  onNextYear,
}: {
  year: number;
  month: number;
  start: string;
  end: string;
  today: string;
  pick: (d: string) => void;
  onPrev: () => void;
  onPrevYear: () => void;
  onNext: () => void;
  onNextYear: () => void;
}) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // 周一为第一列
  const total = new Date(year, month + 1, 0).getDate();

  const cells: (string | null)[] = [];
  for (let i = 0; i < offset; i++) cells.push(null);
  for (let d = 1; d <= total; d++) cells.push(ymd(new Date(year, month, d)));
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <div className="flex items-center gap-1 text-ds-text-tertiary">
          <button type="button" onClick={onPrevYear} className="p-0.5 hover:text-ds-text-secondary">
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onPrev} className="p-0.5 hover:text-ds-text-secondary">
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
        <span className="text-ds-body font-bold text-ds-text-primary">
          {year}年 {pad(month + 1)}月
        </span>
        <div className="flex items-center gap-1 text-ds-text-tertiary">
          <button type="button" onClick={onNext} className="p-0.5 hover:text-ds-text-secondary">
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button type="button" onClick={onNextYear} className="p-0.5 hover:text-ds-text-secondary">
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 mb-1">
        {WEEK_LABELS.map(w => (
          <span key={w} className="text-center text-ds-caption text-ds-text-tertiary font-bold">
            {w}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((d, i) => {
          if (!d) return <div key={`e${i}`} className="h-8" />;
          const inRange = !!start && !!end && d >= start && d <= end;
          const isStart = d === start;
          const isEnd = d === end;
          const isToday = d === today;
          return (
            <button
              key={d}
              type="button"
              onClick={() => pick(d)}
              className={`h-8 text-ds-secondary rounded-ds-control transition-colors ${
                isStart || isEnd
                  ? 'bg-ds-primary text-white font-bold'
                  : inRange
                    ? 'bg-ds-primary-soft text-ds-primary-text'
                    : 'text-ds-text-secondary hover:bg-ds-subtle'
              } ${isToday && !isStart && !isEnd ? 'ring-1 ring-emerald-400' : ''}`}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* 策略组合：下拉选，收起时只占一行 */
function ComboSelect({
  value,
  options,
  onChange,
  placeholder = '请选择策略组合',
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  return (
    <div ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`w-full h-9 px-3 rounded-ds-control border bg-ds-surface flex items-center justify-between gap-2 text-ds-body transition-colors ${
          open ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-ds-border-2 hover:border-slate-400'
        }`}
      >
        <span className={value ? 'text-ds-text-primary font-medium' : 'text-ds-text-tertiary'}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-ds-text-tertiary shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="mt-1 rounded-ds-control border border-ds-border bg-ds-surface shadow-ds-1 overflow-hidden">
          {options.map(o => (
            <button
              key={o}
              type="button"
              onClick={() => {
                onChange(o);
                setOpen(false);
              }}
              className={`w-full h-8 px-3 text-ds-body text-left flex items-center justify-between transition-colors ${
                o === value ? 'bg-ds-primary-soft text-ds-primary-text font-bold' : 'text-ds-text-secondary hover:bg-ds-subtle'
              }`}
            >
              {o}
              {o === value && <Check className="w-3.5 h-3.5" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Stepper({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="inline-flex items-center border border-ds-border rounded-ds-control h-7 overflow-hidden">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        className="w-6 h-full flex items-center justify-center text-ds-text-secondary hover:bg-ds-subtle"
      >
        <Minus className="w-3 h-3" />
      </button>
      <span className="w-7 text-center font-mono font-bold text-ds-text-primary">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        className="w-6 h-full flex items-center justify-center text-ds-text-secondary hover:bg-ds-subtle"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
}

/** 循环规则的一句话描述，给提交回执用 */
function cycleText(c: CycleRule) {
  if (c.kind === '按周') {
    const days = WEEK_LABELS.filter((_, i) => c.week[i]).map(w => `周${w}`).join('、');
    return `${days || '未选'} · 每 ${c.everyWeek} 周`;
  }
  return c.kind;
}
