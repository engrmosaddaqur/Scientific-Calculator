import React, { useMemo, useState } from 'react';
import { Check, Clipboard, Copy, MoreVertical, Trash2 } from 'lucide-react';
import {
  AngleMode,
  DisplaySkin,
  HistoryEntry,
  NumberFormatMode,
} from '../types/calculator';
import { EvalResult } from '../engine/mathCore';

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
  onReuseExpression: (expr: string) => void;
  onPasteExpression: (text: string) => void;
  onClearAll: () => void;
  onToggleFraction: () => void;
  onToggleDms: () => void;
}

function formatMathPretty(expr: string): string {
  return expr
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/\bpi\b/g, 'π')
    .replace(/sqrt\(/g, '√(')
    .replace(/cbrt\(/g, '³√(')
    .replace(/\^2\b/g, '²')
    .replace(/\^3\b/g, '³')
    .replace(/\^\(-1\)/g, '⁻¹');
}

// Natural MathPrint visual renderer for fractions, superscripts, and radicals
const NaturalMathPreview: React.FC<{ expr: string }> = ({ expr }) => {
  const tokens = useMemo(() => {
    const cleaned = expr.trim();
    if (!cleaned) return null;
    // Detect simple fraction patterns a/b, root patterns √(...), or power patterns x^y for rich textbook rendering
    const hasRich = /[\/^√]|³√|\*/.test(cleaned);
    if (!hasRich) return null;

    // Split on top-level + or - for clean stacked fraction rendering
    const parts: React.ReactNode[] = [];
    const segRegex = /([0-9a-zA-Zπ.()]+\/[0-9a-zA-Zπ.()]+)|([0-9a-zA-Zπ.()]+\^[0-9a-zA-Zπ.()\-]+)|(³?√\([^)]+\))|([^\/^√³]+)/g;
    let m: RegExpExecArray | null;
    let key = 0;
    while ((m = segRegex.exec(cleaned)) !== null) {
      if (m[1]) {
        const [num, den] = m[1].split('/');
        parts.push(
          <span key={key++} className="inline-flex flex-col items-center align-middle mx-1 leading-none text-[11px]">
            <span className="px-1 border-b border-current pb-[1px]">{formatMathPretty(num)}</span>
            <span className="px-1 pt-[1px]">{formatMathPretty(den)}</span>
          </span>
        );
      } else if (m[2]) {
        const idx = m[2].indexOf('^');
        const base = m[2].slice(0, idx);
        const exp = m[2].slice(idx + 1);
        parts.push(
          <span key={key++} className="inline-flex items-baseline">
            <span>{formatMathPretty(base)}</span>
            <sup className="text-[10px] leading-none ml-[1px]">{formatMathPretty(exp)}</sup>
          </span>
        );
      } else if (m[3]) {
        const isCube = m[3].startsWith('³');
        const inner = m[3].slice(isCube ? 3 : 2, -1);
        parts.push(
          <span key={key++} className="inline-flex items-center mx-0.5">
            <span className="text-[11px] font-bold">{isCube ? '³√' : '√'}</span>
            <span className="border-t border-current px-0.5">{formatMathPretty(inner)}</span>
          </span>
        );
      } else if (m[4]) {
        parts.push(<span key={key++}>{formatMathPretty(m[4])}</span>);
      }
    }
    return parts;
  }, [expr]);

  if (!tokens) return null;
  return (
    <div className="text-xs font-mono opacity-80 flex items-center flex-wrap gap-y-1 pb-1 mb-1 border-b border-black/10 dark:border-white/10">
      {tokens}
    </div>
  );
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
  onReuseExpression,
  onPasteExpression,
  onClearAll,
  onToggleFraction,
  onToggleDms,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copiedFlag, setCopiedFlag] = useState(false);

  const activeResult = submittedResult || evalResult;

  const skinClasses =
    displaySkin === 'oled-dark'
      ? 'bg-[#07090D] text-slate-100 border-slate-800'
      : displaySkin === 'paper-light'
        ? 'bg-white text-slate-900 border-slate-200'
        : 'bg-[#D6E4DC] dark:bg-[#0C1419] text-[#0F172A] dark:text-[#ECFDF5] border-[#AEBDB4] dark:border-[#1E313B]';

  const mutedTextClass =
    displaySkin === 'oled-dark'
      ? 'text-slate-400'
      : displaySkin === 'paper-light'
        ? 'text-slate-500'
        : 'text-[#3F514A] dark:text-[#8FB9A8]';

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(true);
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
          <span className={shiftActive ? 'text-amber-600 dark:text-[#F4C430] font-bold' : 'text-slate-400 dark:text-slate-600'}>S</span>
          <span className={alphaActive ? 'text-indigo-600 dark:text-[#A5B4FC] font-bold' : 'text-slate-400 dark:text-slate-600'}>A</span>
          <span className={secondActive ? 'text-cyan-600 dark:text-cyan-400 font-bold' : 'text-slate-400 dark:text-slate-600'}>2ND</span>
          <span className={hypActive ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400 dark:text-slate-600'}>HYP</span>
          <span className={stoMode ? 'text-amber-600 font-bold' : 'text-slate-400 dark:text-slate-600'}>STO</span>
          <span className={rclMode ? 'text-indigo-600 font-bold' : 'text-slate-400 dark:text-slate-600'}>RCL</span>
          {Math.abs(memoryValue) > 1e-12 && <span className="text-sky-600 dark:text-sky-400 font-bold">M</span>}
        </div>
        <div className="flex items-center gap-2 shrink-0 text-slate-600 dark:text-slate-300">
          <span>
            {numberFormat}-{precision}
          </span>
          <span>MATH</span>
          <span>{showFractionMode ? 'FRAC' : 'DECI'}</span>
          <span className="font-bold text-slate-900 dark:text-white">{angleMode}</span>
        </div>
      </div>

      {/* Outer Bezel + Recessed LCD Glass (strict min-h-0 & overflow-hidden so inner LCD never spills outside bezel) */}
      <div className="flex-1 min-h-[76px] min-w-0 flex flex-col overflow-hidden rounded-2xl p-1 bg-[#0B0D12] dark:bg-[#232A38] border border-[#1E2430] dark:border-[#394256] shadow-md">
        <div className={`relative flex-1 min-h-0 overflow-hidden flex flex-col justify-between rounded-xl border p-2.5 sm:p-3 lcd-bezel transition-colors ${skinClasses}`}>
          {/* 3-dot quick actions */}
          <div className="absolute top-1.5 right-1.5 z-10">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Display options"
              className={`min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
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
              <div className="absolute right-0 mt-1 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 text-xs text-slate-700 dark:text-slate-200 z-30">
                <button
                  type="button"
                  onClick={() => handleCopy(displayOutputText || '0')}
                  className="w-full px-3 py-2 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  {copiedFlag ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy Result</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(expression)}
                  className="w-full px-3 py-2 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Expression</span>
                </button>
                <button
                  type="button"
                  onClick={handlePaste}
                  className="w-full px-3 py-2 flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-left cursor-pointer"
                >
                  <Clipboard className="w-3.5 h-3.5" />
                  <span>Paste</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-left cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Display</span>
                </button>
              </div>
            )}
          </div>

          {/* Scrollable Active Expression Zone (clear cursor-only when empty) */}
          <div className="flex-1 min-h-0 overflow-y-auto sifi-scroll pr-7 flex flex-col justify-start">
            <NaturalMathPreview expr={expression} />

            <div
              onClick={(e) => {
                if (e.target === e.currentTarget) setCursorPos(expression.length);
              }}
              className="min-h-[30px] font-mono text-lg sm:text-[21px] font-semibold tracking-tight break-all cursor-text flex items-center flex-wrap"
            >
              {expression.length === 0 ? (
                <span className="inline-block w-[2px] h-6 bg-indigo-600 dark:bg-indigo-400 cursor-blink" />
              ) : (
                <span className="inline-flex items-center flex-wrap">
                  {Array.from(expression).map((ch, idx) => (
                    <React.Fragment key={idx}>
                      {cursorPos === idx && (
                        <span className="inline-block w-[2px] h-5 bg-indigo-600 dark:bg-indigo-400 cursor-blink align-middle mx-[0.5px]" />
                      )}
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setCursorPos(idx + 1);
                        }}
                        className="hover:bg-indigo-500/15 rounded-[2px]"
                      >
                        {ch === '*' ? '×' : ch === '/' ? '÷' : ch}
                      </span>
                    </React.Fragment>
                  ))}
                  {cursorPos >= expression.length && (
                    <span className="inline-block w-[2px] h-5 bg-indigo-600 dark:bg-indigo-400 cursor-blink align-middle ml-[1px]" />
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Result Output Row (empty & clean when display has no value) */}
          {(displayOutputText !== '' || (activeResult.ok && (activeResult.fractionStr || activeResult.dmsStr))) && (
            <div className="shrink-0 mt-1.5 pt-1.5 border-t border-black/10 dark:border-white/10 flex items-end justify-between gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                {activeResult.ok && activeResult.fractionStr && expression.trim() !== '' && (
                  <button
                    type="button"
                    onClick={onToggleFraction}
                    className={`text-[11px] font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                      showFractionMode
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : displaySkin === 'oled-dark'
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : displaySkin === 'paper-light'
                            ? 'border-black/15 text-slate-700 hover:bg-black/5'
                            : 'border-black/15 dark:border-emerald-700/60 text-slate-700 dark:text-emerald-200 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    {showFractionMode ? `DECI ${activeResult.display}` : `S⇄D ${activeResult.fractionStr}`}
                  </button>
                )}
                {activeResult.ok && activeResult.dmsStr && typeof activeResult.rawNumber === 'number' && expression.trim() !== '' && (
                  <button
                    type="button"
                    onClick={onToggleDms}
                    className={`text-[11px] font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                      showDmsMode
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : displaySkin === 'oled-dark'
                          ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          : displaySkin === 'paper-light'
                            ? 'border-black/15 text-slate-700 hover:bg-black/5'
                            : 'border-black/15 dark:border-emerald-700/60 text-slate-700 dark:text-emerald-200 hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    ° ′ ″
                  </button>
                )}
              </div>
              <div
                className={`font-mono text-2xl sm:text-[30px] leading-tight font-bold text-right truncate max-w-full ${
                  isVisibleError ? 'text-rose-600 dark:text-rose-400 text-base sm:text-lg font-semibold' : ''
                }`}
              >
                {displayOutputText}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
