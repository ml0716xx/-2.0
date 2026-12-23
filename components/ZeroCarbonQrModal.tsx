import React from 'react';
import { X, QrCode, CheckCircle2 } from 'lucide-react';

/* ==========================================================================
   开通的扫码弹层
   --------------------------------------------------------------------------
   开通不是系统内的自助动作：站点由运营侧配权限，
   所以 CTA 点下去弹「扫码加零碳云管家，由顾问开通」。
   生命周期只有两态（未开通 / 正式运行），没有试用期，开通即正式。

   ⚠️ 二维码是占位素材（编码内容为「零碳云管家」四个字），
      拿到真实的加好友 / 小程序码后，直接替换 public/qr-lingtan.svg 即可，
      尺寸和留白已经按 1:1 画好，替换后不用改样式。
   ========================================================================== */

const COPY = {
  title: '开通 AI 智能调度',
  tag: 'AI 智能托管',
  desc: '扫码添加专属顾问，核对站点信息后为你开通。',
  note: '开通完成后本页切换为正式运行口径，收益按累积统计。',
};

const STEPS = ['扫码添加顾问', '报站点名称 / 编号', '顾问完成开通'];

const ZeroCarbonQrModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  if (!open) return null;
  const copy = COPY;

  return (
    <div className="ds-overlay ">
      <div className="absolute inset-0 bg-[var(--ds-bg-elevated)]/55 backdrop-blur-[2px]" onClick={onClose} />

      <div className="relative w-full max-w-[400px] bg-ds-surface rounded-ds-card shadow-ds-2 border border-[#DCE3EB] overflow-hidden">
        {/* 头：与报告弹窗同一套深色渐变 */}
        <div className="relative bg-gradient-to-br from-[#1A2A3A] via-[#1E3A46] to-[#17705A] px-5 py-4 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-1.5 rounded-ds-block hover:bg-white/10 text-white/70 transition-colors"
          >
            <X size={16} />
          </button>

          <div className="flex items-center gap-2">
            <QrCode size={16} className="text-[#7BE0C0]" />
            <h3 className="text-ds-h2 font-bold tracking-tight">{copy.title}</h3>
            <span className="px-1.5 py-0.5 rounded-ds-control bg-[#7BE0C0]/15 border border-[#7BE0C0]/35 text-[#9DECD3] text-ds-caption font-bold">
              {copy.tag}
            </span>
          </div>
          <p className="mt-1 text-ds-caption text-white/70">
            开通由零碳云管家顾问完成，扫码后请告知站点信息
          </p>
        </div>

        {/* 二维码 */}
        <div className="px-5 pt-5 pb-4">
          <div className="flex flex-col items-center">
            <div className="p-2.5 rounded-ds-card border border-[#E3E8EE] bg-ds-surface shadow-ds-1">
              <img
                src="/qr-lingtan.svg"
                alt="零碳云管家二维码"
                className="w-[165px] h-[165px] block"
              />
            </div>
            <div className="mt-3 text-ds-body font-bold text-[var(--ds-text-primary)]">
              微信扫码添加「零碳云管家」
            </div>
            <p className="mt-1 text-ds-caption text-[var(--ds-text-secondary)] leading-relaxed text-center">
              {copy.desc}
            </p>
          </div>

          {/* 三步说明 */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {STEPS.map((s, i) => (
              <div
                key={s}
                className="rounded-ds-block border border-[var(--ds-bg-subtle)] bg-[#F9FBFC] px-2 py-2 text-center"
              >
                <div className="mx-auto mb-1 w-5 h-5 rounded-full bg-[#E8F7F1] text-[var(--ds-primary-text)] text-ds-caption font-black flex items-center justify-center">
                  {i + 1}
                </div>
                <div className="text-ds-caption text-[var(--ds-text-secondary)] font-bold leading-tight">{s}</div>
              </div>
            ))}
          </div>

          <div className="mt-3.5 flex items-start gap-1.5 text-ds-caption text-[var(--ds-text-tertiary)] leading-relaxed">
            <CheckCircle2 size={11} className="text-[var(--ds-primary-text)] mt-0.5 shrink-0" />
            <span>{copy.note}</span>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[var(--ds-bg-subtle)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-ds-block text-ds-secondary font-bold bg-[var(--ds-primary)] hover:bg-[var(--ds-primary-text)] text-white transition-colors"
          >
            知道了
          </button>
        </div>
      </div>
    </div>
  );
};

export default ZeroCarbonQrModal;
