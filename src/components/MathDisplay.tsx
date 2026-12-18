import React, { useEffect, useRef, useState } from 'react';
import { Check, Clipboard, Copy, History, MoreVertical, Redo2, Trash2, Undo2 } from 'lucide-react';
import {
  AngleMode,
  DisplaySkin,
  HistoryEntry,
  NumberFormatMode,
} from '../types/calculator';
import { EvalResult } from '../engine/mathCore';
import {
  SLOT_CHAR,
  TemplateNode,
  matchTemplateAt,
  snapCursorPos,
} from '../engine/mathTemplates';

interface MathDisplayProps {
  expression: string;
  cursorPos: number;
  setCursorPos: (pos: number) => void;
  evalResult: EvalResult;
  submittedResult: EvalResult | null;
  showFractionMode: boolean;
  showDmsMode: boolean;
  shiftActive: boolean;
  alphaActive: boolean;
  secondActive: boolean;
  hypActive: boolean;
  stoMode: boolean;
  rclMode: boolean;
  memoryValue: number;
  angleMode: AngleMode;
  numberFormat: NumberFormatMode;
  precision: number;
  displaySkin: DisplaySkin;
  recentHistory: HistoryEntry[];
  canUndo: boolean;
  canRedo: boolean;
  toastMessage?: string | null;
  onUndo: () => void;
  onRedo: () => void;
  onReuseExpression: (expr: string) => void;
  onPasteExpression: (text: string) => void;
  onClearAll: () => void;
  onToggleFraction: () => void;
  onToggleDms: () => void;
  onClearShift?: () => void;
  onClearAlpha?: () => void;
  onClearHyp?: () => void;
  onClearVarPicker?: () => void;
  onRecallMemory?: () => void;
  onCycleAngle?: () => void;
  onOpenHistory?: () => void;
  onResultCopied?: (text: string) => void;
  ansValue?: number;
  preAnsValue?: number;
  onInsertToken?: (token: string) => void;
  historyBrowseStatus?: { index: number; total: number } | null;
}

type RenderScale = 'normal' | 'compact' | 'mini';

const nextScale = (s: RenderScale): RenderScale =>
  s === 'normal' ? 'compact' : 'mini';

const caretHeightClass: Record<RenderScale, string> = {
  normal: 'h-5 w-[2px]',
  compact: 'h-3.5 w-[1.5px]',
  mini: 'h-2.5 w-[1.5px]',
};

const slotSizeClass: Record<RenderScale, string> = {
  normal: 'min-w-[15px] h-[22px] rounded-[3px] px-[2px]',
  compact: 'min-w-[12px] h-[17px] rounded-[2.5px] px-[1.5px]',
  mini: 'min-w-[10px] h-[14px] rounded-[2px] px-[1px]',
};

const fontScaleClass: Record<RenderScale, string> = {
  normal: 'text-[20px] sm:text-[22px] leading-snug',
  compact: 'text-[13px] sm:text-[14px] leading-tight',
  mini: 'text-[10.5px] sm:text-[11px] leading-none',
};

const prettyChar = (ch: string): string => {
  if (ch === '*') return '×';
  if (ch === '/') return '÷';
  if (ch === '-') return '−';
  return ch;
};

export const MathDisplay: React.FC<MathDisplayProps> = ({
  expression,
  cursorPos,
  setCursorPos,
  evalResult,
  submittedResult,
  showFractionMode,
  showDmsMode,
  shiftActive,
  alphaActive,
  secondActive,
  hypActive,
  stoMode,
  rclMode,
  memoryValue,
  angleMode,
  numberFormat,
  precision,
  displaySkin,
  recentHistory,
  canUndo,
  canRedo,
  toastMessage,
  onUndo,
  onRedo,
  onReuseExpression,
  onPasteExpression,
  onClearAll,
  onToggleFraction,
  onToggleDms,
  onClearShift,
  onClearAlpha,
  onClearHyp,
  onClearVarPicker,
  onRecallMemory,
  onCycleAngle,
  onOpenHistory,
  onResultCopied,
  ansValue = 0,
  preAnsValue = 0,
  onInsertToken,
  historyBrowseStatus = null,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedFlag, setCopiedFlag] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const activeResult = submittedResult || evalResult;

  const skinClasses =
    displaySkin === 'oled-dark'
      ? 'bg-gradient-to-b from-[#0A0D14] to-[#06080C] text-slate-100 border-slate-800'
      : displaySkin === 'paper-light'
        ? 'bg-gradient-to-b from-[#FFFFFF] to-[#F6F8FB] text-slate-900 border-slate-300'
        : 'bg-gradient-to-b from-[#DCEAE2] to-[#CEE0D6] dark:from-[#0E181E] dark:to-[#0A1116] text-[#0F172A] dark:text-[#ECFDF5] border-[#A7B9AF] dark:border-[#1E333E]';

  const selectCursor = (pos: number) => {
    setCursorPos(snapCursorPos(expression, pos));
  };

  const renderCaret = (scale: RenderScale, key: string) => (
    <span
      key={key}
      aria-hidden="true"
      className={`inline-block ${caretHeightClass[scale]} bg-indigo-600 dark:bg-indigo-400 cursor-blink align-middle rounded-full mx-[0.5px] shrink-0`}
    />
  );

  const renderSlotBox = (slotIdx: number, scale: RenderScale, key: string) => {
    const isActive = cursorPos === slotIdx;
    return (
      <button
        key={key}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          selectCursor(slotIdx);
        }}
        aria-label="Expression input slot"
        className={`inline-flex items-center justify-center align-middle mx-[1px] border-[1.4px] transition-all cursor-pointer shrink-0 ${slotSizeClass[scale]} ${
          isActive
            ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-500/18 dark:bg-indigo-400/20 shadow-[0_0_0_2px_rgba(99,102,241,0.18)]'
            : 'border-slate-600/65 dark:border-emerald-300/45 bg-black/[0.04] dark:bg-white/[0.06] hover:border-indigo-500'
        }`}
      >
        {isActive && (
          <span className="inline-block w-[2px] h-[74%] bg-indigo-600 dark:bg-indigo-400 cursor-blink rounded-full" />
        )}
      </button>
    );
  };

  const renderTemplateNode = (
    node: TemplateNode,
    scale: RenderScale,
    keyPrefix: string
  ): React.ReactNode => {
    const subScale = nextScale(scale);
    const microScale = 'mini' as RenderScale;

    switch (node.kind) {
      case 'frac': {
        const [num, den] = node.args;
        return (
          <span
            key={keyPrefix}
            className="inline-flex flex-col items-center align-middle mx-[3px] leading-none select-none"
          >
            <span className="px-1 pb-[2px] flex items-center justify-center min-w-[14px]">
              {renderRange(num.start, num.end, subScale, `${keyPrefix}_n`)}
            </span>
            <span className="w-full h-[1.5px] bg-current opacity-85 rounded-full" />
            <span className="px-1 pt-[2px] flex items-center justify-center min-w-[14px]">
              {renderRange(den.start, den.end, subScale, `${keyPrefix}_d`)}
            </span>
          </span>
        );
      }

      case 'mixed': {
        const [whole, num, den] = node.args;
        return (
          <span
            key={keyPrefix}
            className="inline-flex items-center align-middle mx-[3px] gap-[3px]"
          >
            <span className="opacity-55 font-normal text-[1.15em] leading-none select-none">[</span>
            <span className="inline-flex items-center">
              {renderRange(whole.start, whole.end, scale, `${keyPrefix}_w`)}
            </span>
            <span className="inline-flex flex-col items-center leading-none">
              <span className="px-1 pb-[2px] flex items-center justify-center min-w-[12px]">
                {renderRange(num.start, num.end, subScale, `${keyPrefix}_n`)}
              </span>
              <span className="w-full h-[1.5px] bg-current opacity-85 rounded-full" />
              <span className="px-1 pt-[2px] flex items-center justify-center min-w-[12px]">
                {renderRange(den.start, den.end, subScale, `${keyPrefix}_d`)}
              </span>
            </span>
            <span className="opacity-55 font-normal text-[1.15em] leading-none select-none">]</span>
          </span>
        );
      }

      case 'pow': {
        const [base, exp] = node.args;
        return (
          <span key={keyPrefix} className="inline-flex items-baseline align-baseline mx-[1px]">
            <span className="inline-flex items-center">
              {renderRange(base.start, base.end, scale, `${keyPrefix}_b`)}
            </span>
            <span className="inline-flex items-center -translate-y-[0.42em] ml-[1px]">
              {renderRange(exp.start, exp.end, subScale, `${keyPrefix}_e`)}
            </span>
          </span>
        );
      }

      case 'sqrt':
      case 'cbrt':
      case 'nroot': {
        const isNth = node.kind === 'nroot';
        const isCube = node.kind === 'cbrt';
        const radArg = isNth ? node.args[1] : node.args[0];
        return (
          <span key={keyPrefix} className="inline-flex items-stretch align-middle mx-[2px]">
            {isNth && (
              <span className="inline-flex items-start -mr-[4px] -mt-[3px] z-10">
                {renderRange(node.args[0].start, node.args[0].end, microScale, `${keyPrefix}_idx`)}
              </span>
            )}
            {isCube && (
              <span className="text-[0.58em] font-bold leading-none -mr-[4px] mt-[1px] self-start select-none">
                3
              </span>
            )}
            <svg
              viewBox="0 0 12 24"
              preserveAspectRatio="none"
              className="w-[10px] self-stretch shrink-0 overflow-visible"
              aria-hidden="true"
            >
              <path
                d="M1 14 L4.5 22 L11 1.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="border-t-[1.5px] border-current pt-[2px] pl-[2px] pr-[3px] inline-flex items-center">
              {renderRange(radArg.start, radArg.end, scale, `${keyPrefix}_r`)}
            </span>
          </span>
        );
      }

      case 'logBase': {
        const [base, arg] = node.args;
        return (
          <span key={keyPrefix} className="inline-flex items-baseline align-middle mx-[1px]">
            <span className="select-none">log</span>
            <span className="inline-flex items-center translate-y-[0.22em] mx-[1px]">
              {renderRange(base.start, base.end, microScale, `${keyPrefix}_lb`)}
            </span>
            <span className="select-none opacity-85">(</span>
            <span className="inline-flex items-center">
              {renderRange(arg.start, arg.end, scale, `${keyPrefix}_la`)}
            </span>
            <span className="select-none opacity-85">)</span>
          </span>
        );
      }

      case 'abs': {
        const [inner] = node.args;
        return (
          <span key={keyPrefix} className="inline-flex items-stretch align-middle mx-[2px]">
            <span className="w-[1.5px] bg-current opacity-85 mr-[3px] my-[1px] rounded-full" />
            <span className="inline-flex items-center">
              {renderRange(inner.start, inner.end, scale, `${keyPrefix}_abs`)}
            </span>
            <span className="w-[1.5px] bg-current opacity-85 ml-[3px] my-[1px] rounded-full" />
          </span>
        );
      }

      case 'integral': {
        const [body, v, low, high] = node.args;
        return (
          <span key={keyPrefix} className="inline-flex items-center align-middle mx-[2px] gap-[3px]">
            <span className="inline-flex items-center">
              <span className="text-[1.45em] leading-none font-serif italic pr-[1px] select-none">
                ∫
              </span>
              <span className="inline-flex flex-col justify-between gap-[3px]">
                <span className="flex items-center">
                  {renderRange(high.start, high.end, microScale, `${keyPrefix}_ih`)}
                </span>
                <span className="flex items-center">
                  {renderRange(low.start, low.end, microScale, `${keyPrefix}_il`)}
                </span>
              </span>
            </span>
            <span className="opacity-80 select-none">(</span>
            <span className="inline-flex items-center">
              {renderRange(body.start, body.end, subScale, `${keyPrefix}_ib`)}
            </span>
            <span className="opacity-80 select-none">)d</span>
            <span className="inline-flex items-center">
              {renderRange(v.start, v.end, subScale, `${keyPrefix}_iv`)}
            </span>
          </span>
        );
      }

      case 'diff': {
        const [body, v, x0] = node.args;
        return (
          <span key={keyPrefix} className="inline-flex items-center align-middle mx-[2px] gap-[3px]">
            <span className="inline-flex flex-col items-center leading-none text-[0.72em]">
              <span className="px-0.5 pb-[1px] select-none">d</span>
              <span className="w-full h-[1.2px] bg-current opacity-85" />
              <span className="px-0.5 pt-[1px] inline-flex items-center">
                <span className="select-none">d</span>
                {renderRange(v.start, v.end, microScale, `${keyPrefix}_dv`)}
              </span>
            </span>
            <span className="opacity-75 select-none">(</span>
            <span className="inline-flex items-center">
              {renderRange(body.start, body.end, subScale, `${keyPrefix}_db`)}
            </span>
            <span className="opacity-75 select-none">)</span>
            <span className="inline-flex items-baseline border-l border-current/70 pl-[3px] text-[0.72em]">
              <span className="select-none mr-[1px]">=</span>
              {renderRange(x0.start, x0.end, microScale, `${keyPrefix}_dx`)}
            </span>
          </span>
        );
      }

      case 'sum':
      case 'prod': {
        const [body, k, low, high] = node.args;
        const sym = node.kind === 'sum' ? '∑' : '∏';
        return (
          <span key={keyPrefix} className="inline-flex items-center align-middle mx-[2px] gap-1">
            <span className="inline-flex flex-col items-center leading-none">
              <span className="flex items-center mb-[1px]">
                {renderRange(high.start, high.end, microScale, `${keyPrefix}_sh`)}
              </span>
              <span className="text-[1.15em] font-semibold leading-none select-none">{sym}</span>
              <span className="inline-flex items-center mt-[1px] text-[0.65em]">
                {renderRange(k.start, k.end, microScale, `${keyPrefix}_sk`)}
                <span className="select-none mx-[0.5px]">=</span>
                {renderRange(low.start, low.end, microScale, `${keyPrefix}_sl`)}
              </span>
            </span>
            <span className="opacity-80 select-none">(</span>
            <span className="inline-flex items-center">
              {renderRange(body.start, body.end, subScale, `${keyPrefix}_sb`)}
            </span>
            <span className="opacity-80 select-none">)</span>
          </span>
        );
      }

      case 'matrix2': {
        const [a, b, c, d] = node.args;
        return (
          <span
            key={keyPrefix}
            className="inline-flex items-center align-middle mx-[3px] px-1.5 py-[2px] border-l-[1.6px] border-r-[1.6px] border-current rounded-[4px]"
          >
            <span className="grid grid-cols-2 gap-x-2.5 gap-y-1 items-center justify-items-center">
              {renderRange(a.start, a.end, subScale, `${keyPrefix}_m0`)}
              {renderRange(b.start, b.end, subScale, `${keyPrefix}_m1`)}
              {renderRange(c.start, c.end, subScale, `${keyPrefix}_m2`)}
              {renderRange(d.start, d.end, subScale, `${keyPrefix}_m3`)}
            </span>
          </span>
        );
      }

      case 'vector': {
        return (
          <span key={keyPrefix} className="inline-flex items-center align-middle mx-[1px]">
            <span className="opacity-80 select-none">[</span>
            {node.args.map((arg, idx) => (
              <React.Fragment key={`${keyPrefix}_v${idx}`}>
                {idx > 0 && <span className="opacity-65 mr-[2px] select-none">,</span>}
                {renderRange(arg.start, arg.end, subScale, `${keyPrefix}_va${idx}`)}
              </React.Fragment>
            ))}
            <span className="opacity-80 select-none">]</span>
          </span>
        );
      }

      case 'call': {
        return (
          <span key={keyPrefix} className="inline-flex items-center align-middle">
            <span
              onClick={(e) => {
                e.stopPropagation();
                selectCursor(node.start);
              }}
              className="cursor-pointer hover:opacity-80"
            >
              {node.name}
            </span>
            <span className="opacity-85 select-none">(</span>
            {node.args.map((arg, idx) => (
              <React.Fragment key={`${keyPrefix}_c${idx}`}>
                {idx > 0 && <span className="opacity-65 mr-[2px] select-none">,</span>}
                {renderRange(arg.start, arg.end, scale, `${keyPrefix}_ca${idx}`)}
              </React.Fragment>
            ))}
            <span
              onClick={(e) => {
                e.stopPropagation();
                selectCursor(node.end);
              }}
              className="opacity-85 cursor-pointer"
            >
              )
            </span>
          </span>
        );
      }

      case 'paren': {
        const [inner] = node.args;
        return (
          <span key={keyPrefix} className="inline-flex items-center align-middle">
            <span
              onClick={(e) => {
                e.stopPropagation();
                selectCursor(node.start);
              }}
              className="opacity-85 cursor-pointer select-none"
            >
              (
            </span>
            <span className="inline-flex items-center">
              {renderRange(inner.start, inner.end, scale, `${keyPrefix}_p`)}
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                selectCursor(node.end);
              }}
              className="opacity-85 cursor-pointer select-none"
            >
              )
            </span>
          </span>
        );
      }
    }
  };

  const renderRange = (
    start: number,
    end: number,
    scale: RenderScale,
    keyPrefix: string
  ): React.ReactNode => {
    // If the entire argument is a single empty □, render the interactive box directly
    if (end - start === 1 && expression[start] === SLOT_CHAR) {
      return (
        <span key={keyPrefix} className={`inline-flex items-center ${fontScaleClass[scale]}`}>
          {renderSlotBox(start, scale, `${keyPrefix}_slot_${start}`)}
        </span>
      );
    }

    const items: React.ReactNode[] = [];
    let i = start;

    while (i < end) {
      if (cursorPos === i && expression[i] !== SLOT_CHAR) {
        items.push(renderCaret(scale, `${keyPrefix}_caret_${i}`));
      }

      const t = matchTemplateAt(expression, i);
      if (t && t.end <= end) {
        items.push(renderTemplateNode(t, scale, `${keyPrefix}_tpl_${i}`));
        i = t.end;
        continue;
      }

      if (expression[i] === SLOT_CHAR) {
        items.push(renderSlotBox(i, scale, `${keyPrefix}_slot_${i}`));
        i++;
        continue;
      }

      const charIdx = i;
      const ch = expression[charIdx];
      items.push(
        <span
          key={`${keyPrefix}_ch_${charIdx}`}
          onClick={(e) => {
            e.stopPropagation();
            selectCursor(charIdx + 1);
          }}
          className="hover:bg-indigo-500/15 rounded-[2px] cursor-text"
        >
          {prettyChar(ch)}
        </span>
      );
      i++;
    }

    if (cursorPos >= end && start === 0 && end === expression.length) {
      // Top-level end caret (unless expression ends inside a single-slot or handled above)
      if (!(end === 1 && expression[0] === SLOT_CHAR)) {
        items.push(renderCaret(scale, `${keyPrefix}_caret_end`));
      }
    } else if (cursorPos === end && end > start && expression[end - 1] !== SLOT_CHAR) {
      items.push(renderCaret(scale, `${keyPrefix}_caret_end`));
    }

    return (
      <span className={`inline-flex items-center flex-wrap ${fontScaleClass[scale]}`}>
        {items}
      </span>
    );
  };

  const handleCopy = async (text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(true);
      onResultCopied?.(text);
      setTimeout(() => setCopiedFlag(false), 1500);
    } catch {
      // Clipboard fallback ignored
    }
    setMenuOpen(false);
  };

  const handlePaste = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) onPasteExpression(txt);
    } catch {
      // Clipboard fallback ignored
    }
    setMenuOpen(false);
  };

  const displayOutputText = (() => {
    if (!expression.trim() && !submittedResult) {
      return '';
    }
    if (!activeResult.ok) {
      if (submittedResult || /Division by Zero|Domain Error/i.test(activeResult.error || '')) {
        return activeResult.error || 'Error';
      }
      return '';
    }
    if (showDmsMode && activeResult.dmsStr) return activeResult.dmsStr;
    if (showFractionMode && activeResult.mixedFractionStr) return activeResult.mixedFractionStr;
    if (showFractionMode && activeResult.fractionStr) return activeResult.fractionStr;
    return activeResult.display || '';
  })();

  const isVisibleError =
    !activeResult.ok && (!!submittedResult || /Division by Zero|Domain Error/i.test(activeResult.error || ''));

  return (
    <div className="flex-1 flex flex-col gap-1 min-h-0 overflow-hidden">
      {/* Calibrated Instrument Status Ribbon */}
      <div className="flex items-center justify-between px-1.5 text-[10px] sm:text-[11px] font-mono tracking-wider text-slate-500 dark:text-slate-400 select-none shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
          <button
            type="button"
            onClick={shiftActive ? onClearShift : undefined}
            title={shiftActive ? 'Click to cancel SHIFT' : 'SHIFT modifier'}
            className={`${shiftActive ? 'text-amber-600 dark:text-[#F4C430] font-bold cursor-pointer hover:underline' : 'text-slate-400 dark:text-slate-600 cursor-default'}`}
          >
            S
          </button>
          <button
            type="button"
            onClick={alphaActive ? onClearAlpha : undefined}
            title={alphaActive ? 'Click to cancel ALPHA' : 'ALPHA modifier'}
            className={`${alphaActive ? 'text-indigo-600 dark:text-[#A5B4FC] font-bold cursor-pointer hover:underline' : 'text-slate-400 dark:text-slate-600 cursor-default'}`}
          >
            A
          </button>
          <span className={secondActive ? 'text-cyan-600 dark:text-cyan-400 font-bold' : 'text-slate-400 dark:text-slate-600'}>2ND</span>
          <button
            type="button"
            onClick={hypActive ? onClearHyp : undefined}
            title={hypActive ? 'Click to cancel HYP' : 'Hyperbolic trig mode'}
            className={`${hypActive ? 'text-emerald-600 dark:text-emerald-400 font-bold cursor-pointer hover:underline' : 'text-slate-400 dark:text-slate-600 cursor-default'}`}
          >
            HYP
          </button>
          <button
            type="button"
            onClick={stoMode ? onClearVarPicker : undefined}
            title={stoMode ? 'Click to cancel STO' : 'Store variable mode'}
            className={`${stoMode ? 'text-amber-600 font-bold cursor-pointer hover:underline' : 'text-slate-400 dark:text-slate-600 cursor-default'}`}
          >
            STO
          </button>
          <button
            type="button"
            onClick={rclMode ? onClearVarPicker : undefined}
            title={rclMode ? 'Click to cancel RCL' : 'Recall variable mode'}
            className={`${rclMode ? 'text-indigo-600 font-bold cursor-pointer hover:underline' : 'text-slate-400 dark:text-slate-600 cursor-default'}`}
          >
            RCL
          </button>
          {Math.abs(memoryValue) > 1e-12 && (
            <button
              type="button"
              onClick={onRecallMemory}
              title={`Memory M = ${Number(memoryValue.toPrecision(8))} (click to insert m)`}
              className="text-sky-600 dark:text-sky-400 font-bold cursor-pointer hover:underline"
            >
              M
            </button>
          )}
          {historyBrowseStatus && (
            <button
              type="button"
              onClick={onOpenHistory}
              title={`Browsing calculation ${historyBrowseStatus.index + 1} of ${historyBrowseStatus.total} (▲/▼ to step, tap to open full history)`}
              className="text-indigo-600 dark:text-emerald-400 font-bold cursor-pointer hover:underline"
            >
              ▲▼{historyBrowseStatus.index + 1}/{historyBrowseStatus.total}
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 text-slate-600 dark:text-slate-300">
          <span>{numberFormat}-{precision}</span>
          <span>MATH</span>
          <button
            type="button"
            onClick={onToggleFraction}
            title="Toggle Fraction / Decimal display (S⇄D)"
            className="cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            {showFractionMode ? 'FRAC' : 'DECI'}
          </button>
          <button
            type="button"
            onClick={onCycleAngle}
            title="Click to cycle DEG / RAD / GRAD"
            className="font-bold text-slate-900 dark:text-white cursor-pointer hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            {angleMode}
          </button>
        </div>
      </div>

      {/* Outer Bezel + Recessed LCD Glass (strict min-h-0 & overflow-hidden) */}
      <div className="flex-1 min-h-[60px] sm:min-h-[76px] min-w-0 flex flex-col overflow-hidden rounded-2xl p-[3px] sm:p-[4px] bg-gradient-to-b from-[#0E1118] to-[#080A0F] dark:from-[#2A3244] dark:to-[#1C2230] border border-[#1E2533] dark:border-[#3B465C] shadow-lg">
        <div className={`relative flex-1 min-h-0 overflow-hidden flex flex-col justify-between rounded-[12px] border p-2 sm:p-3 lcd-bezel transition-colors ${skinClasses}`}>
          {/* Transient Action Feedback Toast (auto-clears, zero permanent clutter) */}
          {toastMessage && (
            <div className="pointer-events-none absolute bottom-2 left-2 z-20 px-2 py-0.5 rounded-md bg-slate-900/85 dark:bg-emerald-500/90 text-white dark:text-slate-950 font-mono text-[10px] font-bold shadow-sm">
              {toastMessage}
            </div>
          )}

          {/* Quick Undo & 3-dot Menu */}
          <div ref={menuRef} className="absolute top-1.5 right-1.5 z-10 flex items-center gap-0.5">
            {canUndo && (
              <button
                type="button"
                onClick={onUndo}
                title="Undo last edit (Ctrl+Z)"
                aria-label="Undo last edit"
                className={`min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  displaySkin === 'oled-dark'
                    ? 'hover:bg-white/10 text-slate-300'
                    : displaySkin === 'paper-light'
                      ? 'hover:bg-black/10 text-slate-700'
                      : 'hover:bg-black/10 dark:hover:bg-white/10 text-slate-700 dark:text-emerald-100'
                }`}
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Display options"
              title="Copy, Paste, Undo & Quick History"
              className={`min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                displaySkin === 'oled-dark'
                  ? 'hover:bg-white/10 text-slate-300'
                  : displaySkin === 'paper-light'
                    ? 'hover:bg-black/10 text-slate-700'
                    : 'hover:bg-black/10 dark:hover:bg-white/10 text-slate-700 dark:text-emerald-100'
              }`}
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-8 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl py-1 text-xs text-slate-700 dark:text-slate-200 z-30 max-h-[260px] overflow-y-auto sifi-scroll">
                <button
                  type="button"
                  onClick={() => handleCopy(displayOutputText || '0')}
                  className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {copiedFlag ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>Copy Result</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Ctrl+C</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(expression)}
                  disabled={!expression}
                  className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-left cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Expression</span>
                </button>
                <button
                  type="button"
                  onClick={handlePaste}
                  className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Clipboard className="w-3.5 h-3.5" />
                    <span>Paste</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Ctrl+V</span>
                </button>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800 flex">
                  <button
                    type="button"
                    disabled={!canUndo}
                    onClick={() => {
                      onUndo();
                      setMenuOpen(false);
                    }}
                    className="flex-1 px-3 py-1.5 flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-left cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span>Undo</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canRedo}
                    onClick={() => {
                      onRedo();
                      setMenuOpen(false);
                    }}
                    className="flex-1 px-3 py-1.5 flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-left cursor-pointer border-l border-slate-100 dark:border-slate-800"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                    <span>Redo</span>
                  </button>
                </div>
                {onInsertToken && (
                  <div className="my-1 border-t border-slate-100 dark:border-slate-800 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onInsertToken('Ans');
                        setMenuOpen(false);
                      }}
                      className="w-full px-3 py-1.5 flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                    >
                      <span className="font-semibold text-indigo-600 dark:text-indigo-400">Use Ans</span>
                      <span className="font-mono text-[10px] text-slate-500 truncate max-w-[96px]">
                        ={Number(ansValue.toPrecision(6))}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onInsertToken('PreAns');
                        setMenuOpen(false);
                      }}
                      className="w-full px-3 py-1.5 flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                    >
                      <span className="font-semibold text-amber-600 dark:text-amber-400">Use PreAns</span>
                      <span className="font-mono text-[10px] text-slate-500 truncate max-w-[96px]">
                        ={Number(preAnsValue.toPrecision(6))}
                      </span>
                    </button>
                  </div>
                )}
                {recentHistory.length > 0 && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-1">
                    <div className="px-3 py-0.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <span>Recent</span>
                      {onOpenHistory && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenHistory();
                          }}
                          className="text-indigo-500 hover:underline cursor-pointer normal-case"
                        >
                          View all
                        </button>
                      )}
                    </div>
                    {recentHistory.slice(0, 4).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onReuseExpression(item.expression);
                          setMenuOpen(false);
                        }}
                        className="w-full px-3 py-1.5 flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <History className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span className="truncate font-mono text-[11px]">{item.expression}</span>
                        </span>
                        <span className="font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                          ={item.result}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setMenuOpen(false);
                  }}
                  className="w-full mt-1 border-t border-slate-100 dark:border-slate-800 px-3 py-1.5 flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Display</span>
                </button>
              </div>
            )}
          </div>

          {/* Scrollable Natural MathPrint Expression Zone */}
          <div
            onClick={() => selectCursor(expression.length)}
            className="flex-1 min-h-0 overflow-y-auto sifi-scroll pr-14 flex flex-col justify-start cursor-text"
          >
            <div className="min-h-[34px] font-mono font-semibold tracking-tight flex items-center flex-wrap gap-y-1.5 py-0.5">
              {expression.length === 0 ? (
                <span className="inline-block w-[2px] h-6 bg-indigo-600 dark:bg-indigo-400 cursor-blink rounded-full" />
              ) : (
                renderRange(0, expression.length, 'normal', 'root')
              )}
            </div>
          </div>

          {/* Result Output Row (completely hidden when display is clear/empty) */}
          {(displayOutputText !== '' || (activeResult.ok && (activeResult.fractionStr || activeResult.dmsStr))) && (
            <div className="shrink-0 mt-1.5 pt-1.5 border-t border-black/10 dark:border-white/10 flex items-end justify-between gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                {activeResult.ok && activeResult.fractionStr && expression.trim() !== '' && (
                  <button
                    type="button"
                    onClick={onToggleFraction}
                    title="Toggle Fraction ↔ Decimal (S⇄D)"
                    className={`text-[11px] font-mono px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                      showFractionMode
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : displaySkin === 'oled-dark'
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : displaySkin === 'paper-light'
                            ? 'border-black/15 text-slate-700 hover:bg-black/5'
                            : 'border-black/15 dark:border-emerald-700/60 text-slate-800 dark:text-emerald-200 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {showFractionMode ? `DECI ${activeResult.display}` : `S⇄D ${activeResult.fractionStr}`}
                  </button>
                )}
                {activeResult.ok && activeResult.dmsStr && typeof activeResult.rawNumber === 'number' && expression.trim() !== '' && (
                  <button
                    type="button"
                    onClick={onToggleDms}
                    title="Toggle Degrees · Minutes · Seconds"
                    className={`text-[11px] font-mono px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                      showDmsMode
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : displaySkin === 'oled-dark'
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : displaySkin === 'paper-light'
                            ? 'border-black/15 text-slate-700 hover:bg-black/5'
                            : 'border-black/15 dark:border-emerald-700/60 text-slate-800 dark:text-emerald-200 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    ° ′ ″
                  </button>
                )}
              </div>
              {isVisibleError ? (
                <div className="font-mono text-rose-600 dark:text-rose-400 text-sm sm:text-base font-semibold text-right truncate max-w-full">
                  {displayOutputText}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleCopy(displayOutputText)}
                  title="Click to copy result"
                  className="font-mono text-2xl sm:text-[30px] leading-tight font-bold text-right truncate max-w-full cursor-pointer hover:opacity-80 active:scale-[0.99] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded px-1 -mr-1"
                >
                  {displayOutputText}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
