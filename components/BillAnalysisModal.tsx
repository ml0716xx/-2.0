/* ==========================================================================
   上传电费账单 · 大模型 + skill 解析 → 分时用户结算电价确认
   --------------------------------------------------------------------------
   流程：选择账单文件 → 分阶段解析（大模型 + 电费账单电价提取 skill）
        → 预览/微调 24 或 48 点电价与峰谷时段 → 客户确认后作为「用户结算电价」应用
   ========================================================================== */

import React, { useRef, useState } from 'react';
import { Check, FileText, FileUp, Loader2, RefreshCw, Sparkles, Upload } from 'lucide-react';
import { Badge, Button, Input } from '../design-system/components';
import { Modal } from '../design-system/components/Overlay';
import { cx } from '../design-system/components/shared';
import {
  ANALYSIS_STAGES, analyzeElectricityBill, BillAnalysisResult, derivePeriods, Granularity,
} from './billAnalysis';
import { SettlementBill, slotPointRangeText, TOU_TYPE_CLS, TouType } from './tariffData';

type StageStatus = 'idle' | 'running' | 'done';

const CELL_BG: Record<TouType, string> = {
  尖峰: 'bg-ds-danger-soft',
  高峰: 'bg-ds-warning-soft',
  平段: 'bg-[var(--ds-primary-soft)]',
  低谷: 'bg-ds-info-soft',
  深谷: 'bg-ds-secondary-soft',
};

const pad2 = (n: number) => String(n).padStart(2, '0');

export interface BillAnalysisModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (bill: SettlementBill) => void;
}

export const BillAnalysisModal: React.FC<BillAnalysisModalProps> = ({ open, onClose, onConfirm }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [granularity, setGranularity] = useState<Granularity>(48);
  const [dragOver, setDragOver] = useState(false);
  const [stages, setStages] = useState<StageStatus[]>(ANALYSIS_STAGES.map(() => 'idle'));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BillAnalysisResult | null>(null);
  const [points, setPoints] = useState<number[]>([]);
  const [billMonth, setBillMonth] = useState('');

  const reset = () => {
    setFile(null);
    setGranularity(48);
    setStages(ANALYSIS_STAGES.map(() => 'idle'));
    setBusy(false);
    setResult(null);
    setPoints([]);
    setBillMonth('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const close = () => {
    reset();
    onClose();
  };

  const selectFile = (f: File | null) => {
    if (!f) return;
    setFile(f);
    setResult(null);
    setPoints([]);
    setStages(ANALYSIS_STAGES.map(() => 'idle'));
  };

  const run = async (target: File | null) => {
    setBusy(true);
    setResult(null);
    setPoints([]);
    setStages(ANALYSIS_STAGES.map(() => 'idle'));
    const res = await analyzeElectricityBill(target, (index, status) => {
      setStages((prev) => prev.map((s, i) => (i === index ? status : s)));
    }, granularity);
    setResult(res);
    setPoints([...res.points]);
    setBillMonth(res.billMonth);
    setBusy(false);
  };

  const patchPoint = (i: number, text: string) => {
    const v = Number(text);
    setPoints((prev) => prev.map((p, k) => (k === i ? (Number.isFinite(v) && v >= 0 ? v : 0) : p)));
  };

  const confirm = () => {
    if (!result || points.length !== result.granularity || points.some((p) => !(p > 0)) || !billMonth) return;
    const t = new Date();
    const now = `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())} ${pad2(t.getHours())}:${pad2(t.getMinutes())}:${pad2(t.getSeconds())}`;
    onConfirm({
      id: `bill_${Date.now()}`,
      fileName: file?.name ?? `电费账单_${billMonth}.pdf`,
      billMonth,
      analyzedAt: now,
      granularity: result.granularity,
      points: points.map((p) => Math.round(p * 10000) / 10000),
      periods: derivePeriods(points, result.labels),
      skillName: result.skillName,
      confidence: result.confidence,
    });
    close();
  };

  const canRun = !busy && (!!file || !result);
  const canConfirm = !!result && billMonth.length === 7 && points.length === result.granularity && points.every((p) => p > 0);
  const periods = result ? derivePeriods(points, result.labels) : [];
  const stepText = result?.granularity === 24 ? '60 分钟' : '30 分钟';

  return (
    <Modal
      open={open}
      onClose={close}
      width="lg"
      title="上传电费账单"
      subtitle="调用大模型与「电费账单电价提取」skill，识别用户结算电价与峰谷时段"
      footer={
        <>
          <Button variant="tertiary" onClick={close}>取消</Button>
          {!result ? (
            <Button variant="primary" disabled={!canRun} onClick={() => run(file)}>
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {busy ? '解析中…' : '开始解析'}
            </Button>
          ) : (
            <>
              <Button variant="tertiary" disabled={busy} onClick={() => run(file)}>
                <RefreshCw className="w-3.5 h-3.5" />
                重新解析
              </Button>
              <Button variant="primary" disabled={!canConfirm} onClick={confirm}>
                <Check className="w-3.5 h-3.5" />
                确认并应用
              </Button>
            </>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {/* 点数粒度选择 */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-ds-label text-ds-text shrink-0">账单发布粒度：</span>
          <div className="inline-flex items-center rounded-ds-control border border-ds-primary overflow-hidden">
            {([48, 24] as Granularity[]).map((g) => {
              const active = granularity === g;
              return (
                <button
                  key={g}
                  type="button"
                  disabled={busy || !!result}
                  onClick={() => setGranularity(g)}
                  className={cx(
                    'h-7 px-3 text-ds-label font-medium transition-colors cursor-pointer border-r border-ds-primary last:border-r-0 disabled:cursor-default',
                    active
                      ? 'bg-ds-primary text-ds-text-inverse'
                      : 'bg-ds-surface text-ds-primary-text hover:bg-[var(--ds-primary-soft)]'
                  )}
                >
                  {g} 点（{g === 48 ? '30 分钟' : '60 分钟'}）
                </button>
              );
            })}
          </div>
          <span className="text-ds-caption text-ds-text-tertiary">部分省份按小时发布电价，可选择 24 点</span>
        </div>

        {/* 上传区 */}
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv,.txt"
          className="hidden"
          aria-label="选择电费账单文件"
          onChange={(e) => selectFile(e.target.files?.[0] ?? null)}
        />
        {!file ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              selectFile(e.dataTransfer.files?.[0] ?? null);
            }}
            className={cx(
              'rounded-ds-card border border-dashed px-6 py-7 flex flex-col items-center justify-center gap-2 text-center transition-colors',
              dragOver ? 'border-ds-primary bg-[var(--ds-primary-soft)]' : 'border-ds-border-2 bg-ds-subtle'
            )}
          >
            <div className="w-10 h-10 rounded-ds-block bg-ds-surface border border-ds-border flex items-center justify-center">
              <Upload className="w-5 h-5 text-ds-primary-text" />
            </div>
            <div className="text-ds-body font-medium text-ds-text">拖拽电费账单到此处，或点击选择文件</div>
            <div className="text-ds-caption text-ds-text-tertiary">
              支持 PDF / 图片 / Excel / CSV，单个文件不超过 20MB
            </div>
            <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
              <FileUp className="w-3.5 h-3.5" />选择账单文件
            </Button>
            <button
              type="button"
              onClick={() => run(null)}
              disabled={busy}
              className="text-ds-caption text-ds-primary-text hover:underline cursor-pointer mt-1"
            >
              使用示例账单体验解析流程
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-ds-block border border-ds-border bg-ds-subtle px-3.5 py-2.5">
            <div className="w-8 h-8 rounded-ds-control bg-ds-surface border border-ds-border flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-ds-primary-text" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-ds-body text-ds-text truncate">{file.name}</div>
              <div className="text-ds-caption text-ds-text-tertiary">
                {(file.size / 1024).toFixed(1)} KB · 账单文件已就绪
              </div>
            </div>
            <Button variant="tertiary" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
              重新选择
            </Button>
          </div>
        )}

        {/* 解析流水线 */}
        {stages.some((s) => s !== 'idle') && (
          <div className="rounded-ds-card border border-ds-border p-4 flex flex-col gap-2.5">
            <div className="text-ds-label font-semibold text-ds-text flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-ds-primary-text" />
              大模型 + skill 解析进度
            </div>
            {ANALYSIS_STAGES.map((st, i) => (
              <div key={st.key} className="flex items-start gap-2.5">
                <span
                  className={cx(
                    'w-4 h-4 rounded-ds-pill flex items-center justify-center shrink-0 mt-0.5',
                    stages[i] === 'done'
                      ? 'bg-ds-primary text-ds-text-inverse'
                      : stages[i] === 'running'
                        ? 'bg-[var(--ds-primary-soft)] text-ds-primary-text'
                        : 'bg-ds-subtle text-ds-text-tertiary'
                  )}
                >
                  {stages[i] === 'done' ? (
                    <Check className="w-3 h-3" />
                  ) : stages[i] === 'running' ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <span className="w-1 h-1 rounded-ds-pill bg-current" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className={cx('text-ds-body', stages[i] === 'idle' ? 'text-ds-text-tertiary' : 'text-ds-text')}>
                    {st.label}
                  </div>
                  <div className="text-ds-caption text-ds-text-tertiary">{st.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 解析结果预览与确认 */}
        {result && canConfirm && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 flex-wrap rounded-ds-block bg-ds-subtle px-3 py-2">
              <Badge className="bg-[var(--ds-primary-soft)] text-ds-primary-text border-[var(--ds-primary-border)]">
                用户结算电价
              </Badge>
              <span className="flex items-center gap-1.5 text-ds-caption text-ds-text-secondary">
                账单月份
                <Input
                  type="month"
                  size="sm"
                  value={billMonth}
                  onChange={(e) => setBillMonth(e.target.value)}
                  wrapperClassName="w-[136px]"
                  className="!h-6 !text-ds-caption"
                  aria-label="账单月份"
                />
              </span>
              <span className="text-ds-caption text-ds-text-secondary">
                {result.granularity} 点（{stepText}粒度）
              </span>
              <span className="text-ds-caption text-ds-text-secondary">{periods.length} 个峰谷时段</span>
            </div>

            <div className="text-ds-caption text-ds-text-tertiary">{result.sourceNote}</div>

            <div>
              <div className="text-ds-label font-semibold text-ds-text mb-2">峰谷时段识别结果</div>
              <div className="flex flex-wrap gap-2">
                {periods.map((p) => (
                  <div
                    key={`${p.type}-${p.ranges}`}
                    className="flex items-center gap-2 rounded-ds-control border border-ds-border bg-ds-surface px-2.5 py-1.5"
                  >
                    <Badge className={cx('!px-1.5 !py-0', TOU_TYPE_CLS[p.type])}>{p.type}</Badge>
                    <span className="text-ds-caption font-mono text-ds-text-secondary">{p.ranges}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-ds-label font-semibold text-ds-text">
                  {result.granularity} 点电价明细（元/kWh，可微调）
                </span>
                <span className="text-ds-caption text-ds-text-tertiary">
                  00:00 – 24:00，每 {stepText} 一点
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                {points.map((p, i) => {
                  const type = result.labels[i];
                  return (
                    <div
                      key={i}
                      title={`${slotPointRangeText(result.granularity, i)}${type ? ` · ${type}` : ''}`}
                      className={cx(
                        'rounded-ds-control border border-ds-border-subtle px-1 py-1 flex flex-col gap-0.5',
                        type ? CELL_BG[type] : 'bg-ds-surface'
                      )}
                    >
                      <span className="text-[11px] font-mono text-ds-text-tertiary leading-3">
                        {pad2(Math.floor((i * (1440 / result.granularity)) / 60))}:
                        {pad2((i * (1440 / result.granularity)) % 60)}
                      </span>
                      <Input
                        type="number"
                        step="0.0001"
                        min="0"
                        value={p}
                        onChange={(e) => patchPoint(i, e.target.value)}
                        wrapperClassName="w-full"
                        className="!h-5 !px-0.5 !text-[11px] !text-center !bg-ds-surface"
                        aria-label={`${slotPointRangeText(result.granularity, i)}电价`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
