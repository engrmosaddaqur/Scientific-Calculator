import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Box,
  Calculator,
  Compass,
  Cpu,
  FunctionSquare,
  History as HistoryIcon,
  Info,
  Languages,
  LineChart,
  Menu,
  Moon,
  Palette,
  Percent,
  Settings as SettingsIcon,
  Sigma,
  Sliders,
  Sun,
  Variable,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AngleMode,
  CalculatorMode,
  CalculatorSettings,
  CustomConstant,
  DisplaySkin,
  FavoriteConversion,
  HistoryEntry,
  ModuleId,
  RecentConversion,
  VariableMap,
} from './types/calculator';
import { TRANSLATIONS } from './i18n/translations';
import { EvalResult, evaluateExpression } from './engine/mathCore';
import {
  SLOT_CHAR,
  backspaceSmart,
  findNextEmptySlot,
  findVerticalTemplateTarget,
  insertSmartToken,
  isInsideVerticalTemplate,
  moveCursorSmart,
  snapCursorPos,
  toPlainMathExpression,
} from './engine/mathTemplates';
import { CasOperation, runCasOperation } from './engine/casEngine';
import { triggerKeyFeedback, triggerVibration } from './utils/feedback';
import { instantTapProps } from './utils/instantTap';
import { MathDisplay } from './components/MathDisplay';
import { ScientificKeypad } from './components/ScientificKeypad';
import { SecondPageKeypad } from './components/SecondPageKeypad';
import { CasModule } from './components/CasModule';
import { GraphingModule } from './components/GraphingModule';
import { SolverModule } from './components/SolverModule';
import { CalculusModule } from './components/CalculusModule';
import { MatrixModule } from './components/MatrixModule';
import { ComplexModule, VectorModule } from './components/VectorComplexModule';
import { NumericalModule, StatisticsModule } from './components/StatsNumericalModule';
import { UnitConverterModule } from './components/UnitConverterModule';
import {
  AboutModule,
  ConstantsModule,
  HistoryModule,
  SettingsModule,
} from './components/UtilityModules';

const DEFAULT_SETTINGS: CalculatorSettings = {
  theme: 'dark',
  displaySkin: 'classic-lcd',
  calculatorMode: 'scientific',
  angleMode: 'DEG',
  precision: 10,
  numberFormat: 'NORM',
  thousandsSeparator: false,
  soundEnabled: false,
  hapticsEnabled: true,
  hapticStrength: 'medium',
  language: 'en',
  fractionDefault: false,
};

function loadLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function primeFactorize(n: number): string {
  const num = Math.round(Math.abs(n));
  if (num < 2 || num > 1e12) return String(n);
  const factors: string[] = [];
  let rem = num;
  for (let p = 2; p * p <= rem; p++) {
    let count = 0;
    while (rem % p === 0) {
      rem /= p;
      count++;
    }
    if (count > 0) factors.push(count > 1 ? `${p}^${count}` : `${p}`);
  }
  if (rem > 1) factors.push(`${rem}`);
  return (n < 0 ? '-' : '') + factors.join(' × ');
}

function formatNumberForExpr(num: number, precision: number): string {
  if (!Number.isFinite(num)) return num > 0 ? 'Infinity' : '(-Infinity)';
  if (Object.is(num, -0) || Math.abs(num) < 1e-14) return '0';
  const abs = Math.abs(num);
  const sigDigits = Math.min(Math.max(precision, 6), 12);
  if (abs >= 1e-6 && abs < 1e12) {
    return String(Number(num.toPrecision(sigDigits)));
  }
  const expStr = Number(num.toPrecision(Math.min(sigDigits, 10))).toExponential();
  const match = expStr.match(/^(-?\d+(?:\.\d+)?)e([+-]?\d+)$/i);
  if (match) {
    const mantissa = match[1];
    const exponent = parseInt(match[2], 10);
    return `${mantissa}×pow(10,${exponent})`;
  }
  return String(num);
}

function getLiftedResultToken(
  res: EvalResult | null,
  fallbackAns: number,
  options: {
    showFractionMode: boolean;
    precision: number;
    wrapAsAtomic: boolean;
    wrapCompoundForMulDiv: boolean;
  }
): string {
  const { showFractionMode, precision, wrapAsAtomic, wrapCompoundForMulDiv } = options;
  let base = '';

  if (res && res.ok) {
    if (showFractionMode && res.mixedFractionStr) {
      const m = res.mixedFractionStr.match(/^(-?\d+)\s+(\d+)\/(\d+)$/);
      if (m) base = `mixed(${m[1]},${m[2]},${m[3]})`;
    }
    if (!base && showFractionMode && res.fractionStr) {
      const f = res.fractionStr.match(/^(-?\d+)\/(\d+)$/);
      if (f) base = `frac(${f[1]},${f[2]})`;
    }
    if (!base && typeof res.rawNumber === 'number' && Number.isFinite(res.rawNumber)) {
      base = formatNumberForExpr(res.rawNumber, precision);
    } else if (!base && res.isComplex && res.complexObj) {
      const { re, im } = res.complexObj;
      const reZero = Math.abs(re) < 1e-12;
      const imAbs = Math.abs(im);
      const imCoef = Math.abs(imAbs - 1) < 1e-12 ? '' : formatNumberForExpr(imAbs, precision);
      if (reZero) {
        base = `${im < 0 ? '-' : ''}${imCoef}i`;
      } else {
        base = `(${formatNumberForExpr(re, precision)}${im >= 0 ? '+' : '-'}${imCoef}i)`;
      }
    } else if (!base && res.display) {
      const d = res.display.trim();
      if (!/^[rx]=.*,/.test(d)) {
        base = d;
      }
    }
  }

  if (!base) {
    base = formatNumberForExpr(fallbackAns, precision);
  }

  const isAlreadyGrouped =
    (base.startsWith('(') && base.endsWith(')')) ||
    (base.startsWith('[') && base.endsWith(']')) ||
    /^(frac|mixed)\(/.test(base);

  if (wrapAsAtomic && !isAlreadyGrouped && (base.startsWith('-') || /[+\-*/×÷^\s]/.test(base))) {
    return `(${base})`;
  }

  if (wrapCompoundForMulDiv && !isAlreadyGrouped && /\s[+-]\s/.test(base)) {
    return `(${base})`;
  }

  return base;
}

export default function App() {
  const [settings, setSettings] = useState<CalculatorSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadLS('sifi_settings_v1', DEFAULT_SETTINGS),
  }));
  const [activeModule, setActiveModule] = useState<ModuleId>(() => {
    const saved = loadLS<Partial<CalculatorSettings>>('sifi_settings_v1', DEFAULT_SETTINGS);
    return saved.calculatorMode === 'standard' ? 'standard' : 'scientific';
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [varModalOpen, setVarModalOpen] = useState(false);

  // Core Calculator State (clear display on launch; history stays in background)
  const [expression, setExpression] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [undoStack, setUndoStack] = useState<{ expression: string; cursorPos: number }[]>([]);
  const [redoStack, setRedoStack] = useState<{ expression: string; cursorPos: number }[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [submittedResult, setSubmittedResult] = useState<EvalResult | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [ansValue, setAnsValue] = useState<number>(() => loadLS('sifi_ans_v1', 0));
  const [preAnsValue, setPreAnsValue] = useState<number>(() => loadLS('sifi_preans_v1', 0));
  const [memoryValue, setMemoryValue] = useState<number>(() => loadLS('sifi_mem_v1', 0));
  const [variables, setVariables] = useState<VariableMap>(() =>
    loadLS('sifi_vars_v1', { a: 1, b: 2, c: 3, d: 0, e: Math.E, f: 0, x: 0, y: 0, t: 0, m: 0 })
  );

  // Keypad Modifiers & Page Toggle (1st page <-> 2nd page)
  const [keypadPage, setKeypadPage] = useState<1 | 2>(1);
  const [shiftActive, setShiftActive] = useState(false);
  const [alphaActive, setAlphaActive] = useState(false);
  const [hypActive, setHypActive] = useState(false);
  const [showFractionMode, setShowFractionMode] = useState(settings.fractionDefault);
  const [showDmsMode, setShowDmsMode] = useState(false);
  const [varPickerMode, setVarPickerMode] = useState<'STO' | 'RCL' | null>(null);

  // Persistent Collections
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadLS('sifi_history_v1', []));
  const [historyCursor, setHistoryCursor] = useState<number | null>(null);
  const historyDraftRef = useRef<{ expression: string; cursorPos: number } | null>(null);
  const [customConstants, setCustomConstants] = useState<CustomConstant[]>(() =>
    loadLS('sifi_custom_const_v1', [])
  );
  const [favConversions, setFavConversions] = useState<FavoriteConversion[]>(() =>
    loadLS('sifi_fav_conv_v1', [])
  );
  const [recentConversions, setRecentConversions] = useState<RecentConversion[]>(() =>
    loadLS('sifi_rec_conv_v1', [])
  );
  const [graphSeedExpr, setGraphSeedExpr] = useState<string>('x^2 - 2');

  const t = TRANSLATIONS[settings.language];
  const isNormalMode = activeModule === 'standard';
  const isCalculatorView = activeModule === 'scientific' || activeModule === 'standard';
  const preferredCalcMode: CalculatorMode =
    settings.calculatorMode === 'standard' ? 'standard' : 'scientific';
  const replayHistory = useMemo(
    () => history.filter((item) => item.mode !== 'converter' && item.expression.trim() !== ''),
    [history]
  );

  // Persist to localStorage (always retain pinned entries plus recent 300 unpinned)
  useEffect(() => {
    localStorage.setItem('sifi_settings_v1', JSON.stringify(settings));
  }, [settings]);
  useEffect(() => {
    const pinned = history.filter((h) => h.pinned);
    const unpinned = history.filter((h) => !h.pinned).slice(0, Math.max(0, 300 - pinned.length));
    const trimmed = [...pinned, ...unpinned].sort((a, b) => b.timestamp - a.timestamp);
    localStorage.setItem('sifi_history_v1', JSON.stringify(trimmed));
  }, [history]);
  useEffect(() => {
    localStorage.setItem('sifi_vars_v1', JSON.stringify(variables));
  }, [variables]);
  useEffect(() => {
    localStorage.setItem('sifi_ans_v1', JSON.stringify(ansValue));
  }, [ansValue]);
  useEffect(() => {
    localStorage.setItem('sifi_preans_v1', JSON.stringify(preAnsValue));
  }, [preAnsValue]);
  useEffect(() => {
    localStorage.setItem('sifi_mem_v1', JSON.stringify(memoryValue));
  }, [memoryValue]);
  useEffect(() => {
    localStorage.setItem('sifi_custom_const_v1', JSON.stringify(customConstants));
  }, [customConstants]);
  useEffect(() => {
    localStorage.setItem('sifi_fav_conv_v1', JSON.stringify(favConversions));
  }, [favConversions]);
  useEffect(() => {
    localStorage.setItem('sifi_rec_conv_v1', JSON.stringify(recentConversions.slice(0, 20)));
  }, [recentConversions]);

  // Apply Dark/Light theme class on <html>
  useEffect(() => {
    const apply = () => {
      const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      const isDark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', isDark);
    };
    apply();
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', apply);
    return () => mq?.removeEventListener?.('change', apply);
  }, [settings.theme]);

  // Live Preview Evaluation
  const liveEval = useMemo(
    () =>
      evaluateExpression(expression, {
        angleMode: settings.angleMode,
        precision: settings.precision,
        numberFormat: settings.numberFormat,
        thousandsSeparator: settings.thousandsSeparator,
        variables,
        ans: ansValue,
        preAns: preAnsValue,
      }),
    [expression, settings, variables, ansValue, preAnsValue]
  );

  const updateSettings = useCallback((patch: Partial<CalculatorSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const feedback = useCallback(() => {
    triggerKeyFeedback(
      settings.soundEnabled,
      settings.hapticsEnabled,
      settings.hapticStrength ?? 'medium'
    );
  }, [settings.soundEnabled, settings.hapticsEnabled, settings.hapticStrength]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 1500);
  }, []);

  const recordHistoryEntry = useCallback(
    (entry: Omit<HistoryEntry, 'id' | 'timestamp'>) => {
      setHistory((prev) => {
        const latest = prev[0];
        if (
          latest &&
          latest.expression === entry.expression &&
          latest.result === entry.result &&
          latest.mode === entry.mode
        ) {
          return prev;
        }
        return [
          {
            ...entry,
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            timestamp: Date.now(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const clearModifiers = useCallback(() => {
    setShiftActive(false);
    setAlphaActive(false);
  }, []);

  const applyExpressionEdit = useCallback(
    (nextExpr: string, nextCursor: number) => {
      if (nextExpr !== expression) {
        setUndoStack((prev) => [...prev.slice(-59), { expression, cursorPos }]);
        setRedoStack([]);
      }
      setHistoryCursor(null);
      historyDraftRef.current = null;
      setExpression(nextExpr);
      setCursorPos(snapCursorPos(nextExpr, nextCursor));
    },
    [expression, cursorPos]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    feedback();
    const prevState = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-59), { expression, cursorPos }]);
    setHistoryCursor(null);
    historyDraftRef.current = null;
    setExpression(prevState.expression);
    setCursorPos(snapCursorPos(prevState.expression, prevState.cursorPos));
    setSubmittedResult(null);
    setJustEvaluated(false);
    showToast('Undone');
  }, [undoStack, expression, cursorPos, feedback, showToast]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    feedback();
    const nextState = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-59), { expression, cursorPos }]);
    setHistoryCursor(null);
    historyDraftRef.current = null;
    setExpression(nextState.expression);
    setCursorPos(snapCursorPos(nextState.expression, nextState.cursorPos));
    setSubmittedResult(null);
    setJustEvaluated(false);
    showToast('Redone');
  }, [redoStack, expression, cursorPos, feedback, showToast]);

  const insertToken = useCallback(
    (
      token: string,
      offsetBack?: number,
      options?: { wrapPrecedingOperand?: boolean; noContinue?: boolean }
    ) => {
      feedback();
      setSubmittedResult(null);

      let baseExpr = expression;
      let baseCursor = cursorPos;

      if (justEvaluated) {
        const isChainOp =
          !options?.noContinue &&
          (Boolean(options?.wrapPrecedingOperand) ||
            [
              '+',
              '-',
              '×',
              '÷',
              '*',
              '/',
              '!',
              '%',
              '=',
              ',',
              '×pow(10,□)',
              ' == ',
              ' != ',
              ' ≠ ',
              ' < ',
              ' ≤ ',
              ' > ',
              ' ≥ ',
              ' and ',
              ' or ',
              ' xor ',
            ].includes(token) ||
            /^[+\-*/×÷^!%]/.test(token));

        if (isChainOp) {
          const wrapAsAtomic =
            Boolean(options?.wrapPrecedingOperand) || token === '!' || token === '%';
          const wrapCompoundForMulDiv = ['×', '÷', '*', '/'].includes(token);
          const lifted = getLiftedResultToken(submittedResult, ansValue, {
            showFractionMode,
            precision: settings.precision,
            wrapAsAtomic,
            wrapCompoundForMulDiv,
          });
          baseExpr = lifted;
          baseCursor = lifted.length;
        } else {
          baseExpr = '';
          baseCursor = 0;
        }
        setJustEvaluated(false);
      }

      const next = insertSmartToken(baseExpr, baseCursor, token, offsetBack, options);
      applyExpressionEdit(next.expression, next.cursorPos);
      clearModifiers();
    },
    [
      expression,
      cursorPos,
      justEvaluated,
      submittedResult,
      ansValue,
      showFractionMode,
      settings.precision,
      feedback,
      applyExpressionEdit,
    ]
  );

  const handleBackspace = useCallback(() => {
    feedback();
    setSubmittedResult(null);
    setJustEvaluated(false);
    const next = backspaceSmart(expression, cursorPos);
    applyExpressionEdit(next.expression, next.cursorPos);
    clearModifiers();
  }, [expression, cursorPos, feedback, applyExpressionEdit]);

  const handleAllClear = useCallback(() => {
    feedback();
    setJustEvaluated(false);
    setHistoryCursor(null);
    historyDraftRef.current = null;
    if (expression !== '') {
      applyExpressionEdit('', 0);
    } else {
      setExpression('');
      setCursorPos(0);
    }
    setSubmittedResult(null);
    setShowDmsMode(false);
    clearModifiers();
  }, [expression, feedback, applyExpressionEdit]);

  const handleEvaluate = useCallback(() => {
    feedback();
    setHistoryCursor(null);
    historyDraftRef.current = null;
    if (expression.includes(SLOT_CHAR)) {
      setJustEvaluated(false);
      const firstEmpty = findNextEmptySlot(expression, -1, 'next');
      if (firstEmpty !== null) {
        setCursorPos(firstEmpty);
      }
      setSubmittedResult({
        ok: false,
        display: '',
        error: 'Fill empty input box □',
      });
      clearModifiers();
      return;
    }
    const res = evaluateExpression(expression, {
      angleMode: settings.angleMode,
      precision: settings.precision,
      numberFormat: settings.numberFormat,
      thousandsSeparator: settings.thousandsSeparator,
      variables,
      ans: ansValue,
      preAns: preAnsValue,
    });
    setSubmittedResult(res);
    if (res.ok && expression.trim()) {
      const trimmedExpr = expression.trim();
      const shouldShiftAns =
        !justEvaluated ||
        (/\b(Ans|PreAns|ran|ranInt)\b/.test(trimmedExpr) &&
          trimmedExpr !== 'Ans' &&
          trimmedExpr !== 'PreAns');
      if (typeof res.rawNumber === 'number' && Number.isFinite(res.rawNumber) && shouldShiftAns) {
        setPreAnsValue(ansValue);
        setAnsValue(res.rawNumber);
      }
      const isLabeledCoord = /^[rx]=.*,/.test(res.display || '');
      setJustEvaluated(!isLabeledCoord);
      recordHistoryEntry({
        expression,
        result: res.display,
        exactResult: res.fractionStr,
        mode: activeModule,
        angleMode: settings.angleMode,
      });
    } else {
      setJustEvaluated(false);
    }
    clearModifiers();
  }, [expression, justEvaluated, settings, variables, ansValue, preAnsValue, activeModule, feedback, recordHistoryEntry]);

  const handleRunCasInline = useCallback(
    (op: CasOperation) => {
      feedback();
      setHistoryCursor(null);
      historyDraftRef.current = null;
      const rawTarget = expression.trim() || 'x^2 - 4';
      if (rawTarget.includes(SLOT_CHAR)) {
        const firstEmpty = findNextEmptySlot(expression, -1, 'next');
        if (firstEmpty !== null) setCursorPos(firstEmpty);
        setSubmittedResult({
          ok: false,
          display: '',
          error: 'Fill empty input box □ before running CAS',
        });
        clearModifiers();
        return;
      }
      const targetExpr = toPlainMathExpression(rawTarget);
      const casRes = runCasOperation(targetExpr, op, 'x');
      if (casRes.ok) {
        setSubmittedResult({
          ok: true,
          display: casRes.symbolic,
        });
        setJustEvaluated(true);
        recordHistoryEntry({
          expression: `${op.toLowerCase()}(${targetExpr})`,
          result: casRes.symbolic,
          mode: 'cas',
          angleMode: settings.angleMode,
        });
      } else {
        setJustEvaluated(false);
        setSubmittedResult({
          ok: false,
          display: '',
          error: casRes.error || 'CAS Evaluation Error',
        });
      }
      clearModifiers();
    },
    [expression, settings.angleMode, feedback, recordHistoryEntry]
  );

  const loadReplayEntry = useCallback(
    (idx: number, total: number, overrideToast?: string) => {
      const entry = replayHistory[idx];
      if (!entry) return;
      setExpression(entry.expression);
      setCursorPos(snapCursorPos(entry.expression, entry.expression.length));
      setJustEvaluated(false);
      setShowDmsMode(false);
      const needsSavedResult =
        entry.mode === 'cas' || /\b(Ans|PreAns|ran|ranInt)\b/.test(entry.expression);
      setSubmittedResult(
        needsSavedResult
          ? { ok: true, display: entry.result, fractionStr: entry.exactResult }
          : null
      );
      setHistoryCursor(idx);
      showToast(overrideToast ?? `History ${idx + 1}/${total}`);
    },
    [replayHistory, showToast]
  );

  const handleMoveCursor = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      feedback();
      clearModifiers();

      if (dir === 'up' || dir === 'down') {
        if (historyCursor !== null) {
          if (replayHistory.length === 0) {
            setHistoryCursor(null);
            historyDraftRef.current = null;
            return;
          }
          const clampedCursor = Math.min(historyCursor, replayHistory.length - 1);
          if (dir === 'up') {
            if (clampedCursor < replayHistory.length - 1) {
              loadReplayEntry(clampedCursor + 1, replayHistory.length);
            } else {
              loadReplayEntry(
                clampedCursor,
                replayHistory.length,
                `Oldest (${replayHistory.length}/${replayHistory.length})`
              );
            }
          } else {
            if (clampedCursor > 0) {
              loadReplayEntry(clampedCursor - 1, replayHistory.length);
            } else {
              const draft = historyDraftRef.current;
              setHistoryCursor(null);
              historyDraftRef.current = null;
              if (draft && draft.expression !== '') {
                setExpression(draft.expression);
                setCursorPos(snapCursorPos(draft.expression, draft.cursorPos));
                setSubmittedResult(null);
                setJustEvaluated(false);
                showToast('Restored input');
              } else {
                setExpression('');
                setCursorPos(0);
                setSubmittedResult(null);
                setJustEvaluated(false);
                showToast('New calculation');
              }
            }
          }
          return;
        }

        if (!justEvaluated) {
          const verticalTarget = findVerticalTemplateTarget(expression, cursorPos, dir);
          if (verticalTarget !== null) {
            setCursorPos(verticalTarget);
            return;
          }
          if (isInsideVerticalTemplate(expression, cursorPos)) {
            setCursorPos((p) => moveCursorSmart(expression, p, dir));
            return;
          }
        }

        if (dir === 'up' && replayHistory.length > 0) {
          if (expression !== '') {
            setUndoStack((prev) => [...prev.slice(-59), { expression, cursorPos }]);
            setRedoStack([]);
          }
          historyDraftRef.current = justEvaluated
            ? { expression: '', cursorPos: 0 }
            : { expression, cursorPos };

          const startIdx =
            justEvaluated &&
            replayHistory.length > 1 &&
            expression.trim() === replayHistory[0].expression.trim()
              ? 1
              : 0;
          loadReplayEntry(startIdx, replayHistory.length);
          return;
        }
      }

      if (historyCursor !== null) {
        setHistoryCursor(null);
        historyDraftRef.current = null;
      }
      setJustEvaluated(false);
      setCursorPos((p) => moveCursorSmart(expression, p, dir));
    },
    [
      feedback,
      historyCursor,
      replayHistory,
      justEvaluated,
      expression,
      cursorPos,
      loadReplayEntry,
      showToast,
    ]
  );

  // Physical Keyboard Support on Calculator screens
  useEffect(() => {
    const onGlobalEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (drawerOpen) {
        e.preventDefault();
        setDrawerOpen(false);
      } else if (varModalOpen) {
        e.preventDefault();
        setVarModalOpen(false);
      }
    };
    window.addEventListener('keydown', onGlobalEsc);
    return () => window.removeEventListener('keydown', onGlobalEsc);
  }, [drawerOpen, varModalOpen]);

  useEffect(() => {
    if (!isCalculatorView) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (drawerOpen || varModalOpen) return;

      const isMod = e.metaKey || e.ctrlKey;
      if (isMod && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (lower === 'z') {
          e.preventDefault();
          if (e.shiftKey) handleRedo();
          else handleUndo();
          return;
        }
        if (lower === 'y') {
          e.preventDefault();
          handleRedo();
          return;
        }
        if (lower === 'v') {
          e.preventDefault();
          navigator.clipboard?.readText().then((txt) => {
            if (txt) {
              insertToken(txt.trim());
              showToast('Pasted');
            }
          }).catch(() => {});
          return;
        }
        if (lower === 'c') {
          const sel = window.getSelection()?.toString();
          if (!sel) {
            const copyTarget = (submittedResult || liveEval).display || expression;
            if (copyTarget) {
              e.preventDefault();
              navigator.clipboard?.writeText(copyTarget).then(() => {
                showToast('Copied');
              }).catch(() => {});
            }
          }
          return;
        }
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'Tab' && expression.includes(SLOT_CHAR)) {
        e.preventDefault();
        const target = findNextEmptySlot(expression, cursorPos, e.shiftKey ? 'prev' : 'next');
        if (target !== null) setCursorPos(target);
      } else if (e.key === '^') {
        e.preventDefault();
        insertToken('pow(□,□)', undefined, { wrapPrecedingOperand: true });
      } else if (e.key === '(') {
        e.preventDefault();
        insertToken('(□)');
      } else if (e.key === '[') {
        e.preventDefault();
        insertToken('[□]');
      } else if (e.key === '!') {
        e.preventDefault();
        insertToken('!');
      } else if (e.key === 'p') {
        e.preventDefault();
        insertToken('π');
      } else if (/^[abcdeftxymi]$/.test(e.key)) {
        e.preventDefault();
        insertToken(e.key);
      } else if (/^[0-9.)+\-*/,%\]=]$/.test(e.key) && e.key !== '=') {
        e.preventDefault();
        const tok = e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key;
        insertToken(tok);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleAllClear();
      } else if (e.key === 'Home') {
        e.preventDefault();
        setCursorPos(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setCursorPos(snapCursorPos(expression, expression.length));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (varPickerMode) {
          setVarPickerMode(null);
        } else if (shiftActive || alphaActive) {
          clearModifiers();
        } else {
          handleAllClear();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleMoveCursor('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleMoveCursor('right');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleMoveCursor('up');
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleMoveCursor('down');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isCalculatorView,
    drawerOpen,
    varModalOpen,
    varPickerMode,
    shiftActive,
    alphaActive,
    expression,
    cursorPos,
    submittedResult,
    liveEval,
    insertToken,
    handleEvaluate,
    handleBackspace,
    handleAllClear,
    handleMoveCursor,
    handleUndo,
    handleRedo,
    showToast,
  ]);

  const cycleAngleMode = useCallback(() => {
    feedback();
    const order: AngleMode[] = ['DEG', 'RAD', 'GRAD'];
    const next = order[(order.indexOf(settings.angleMode) + 1) % order.length];
    updateSettings({ angleMode: next });
  }, [feedback, settings.angleMode, updateSettings]);

  const cycleSkin = useCallback(() => {
    feedback();
    const order: DisplaySkin[] = ['classic-lcd', 'oled-dark', 'paper-light'];
    const next = order[(order.indexOf(settings.displaySkin) + 1) % order.length];
    updateSettings({ displaySkin: next });
  }, [feedback, settings.displaySkin, updateSettings]);

  const handleFactorInteger = useCallback(() => {
    feedback();
    const val = (submittedResult || liveEval).rawNumber;
    if (typeof val === 'number' && Number.isFinite(val)) {
      const factored = primeFactorize(val);
      setSubmittedResult({ ok: true, display: factored, rawNumber: val });
    }
    clearModifiers();
  }, [feedback, submittedResult, liveEval, clearModifiers]);

  const handleToggleShift = useCallback(() => {
    feedback();
    setShiftActive((s) => !s);
    setAlphaActive(false);
  }, [feedback]);

  const handleToggleAlpha = useCallback(() => {
    feedback();
    setAlphaActive((a) => !a);
    setShiftActive(false);
  }, [feedback]);

  const handleToggleSecond = useCallback(() => {
    feedback();
    setKeypadPage(2);
    clearModifiers();
  }, [feedback, clearModifiers]);

  const handleSwitchToFirstPage = useCallback(() => {
    feedback();
    setKeypadPage(1);
    clearModifiers();
  }, [feedback, clearModifiers]);

  const handleToggleHyp = useCallback(() => {
    feedback();
    setHypActive((h) => !h);
  }, [feedback]);

  const handleToggleSD = useCallback(() => {
    feedback();
    setShowFractionMode((v) => !v);
    clearModifiers();
  }, [feedback, clearModifiers]);

  const handleToggleEng = useCallback(() => {
    feedback();
    const nextFmt = settings.numberFormat === 'ENG' ? 'NORM' : 'ENG';
    updateSettings({ numberFormat: nextFmt });
    showToast(`${nextFmt} format`);
    clearModifiers();
  }, [feedback, settings.numberFormat, updateSettings, showToast, clearModifiers]);

  const handleToggleDMS = useCallback(() => {
    feedback();
    setShowDmsMode((v) => !v);
    clearModifiers();
  }, [feedback, clearModifiers]);

  const handleMemoryAdd = useCallback(() => {
    feedback();
    const v = submittedResult?.rawNumber ?? liveEval.rawNumber;
    if (typeof v === 'number' && Number.isFinite(v)) {
      const nextM = memoryValue + v;
      setMemoryValue(nextM);
      setVariables((prev) => ({ ...prev, m: nextM }));
      showToast(`M = ${Number(nextM.toPrecision(6))}`);
    }
    clearModifiers();
  }, [feedback, submittedResult, liveEval, memoryValue, showToast, clearModifiers]);

  const handleMemorySub = useCallback(() => {
    feedback();
    const v = submittedResult?.rawNumber ?? liveEval.rawNumber;
    if (typeof v === 'number' && Number.isFinite(v)) {
      const nextM = memoryValue - v;
      setMemoryValue(nextM);
      setVariables((prev) => ({ ...prev, m: nextM }));
      showToast(`M = ${Number(nextM.toPrecision(6))}`);
    }
    clearModifiers();
  }, [feedback, submittedResult, liveEval, memoryValue, showToast, clearModifiers]);

  const handleMemoryClear = useCallback(() => {
    feedback();
    setMemoryValue(0);
    setVariables((prev) => ({ ...prev, m: 0 }));
    showToast('Memory cleared');
    clearModifiers();
  }, [feedback, showToast, clearModifiers]);

  const handleStoTrigger = useCallback(() => {
    feedback();
    setVarPickerMode((m) => (m === 'STO' ? null : 'STO'));
    clearModifiers();
  }, [feedback, clearModifiers]);

  const handleRclTrigger = useCallback(() => {
    feedback();
    setVarPickerMode((m) => (m === 'RCL' ? null : 'RCL'));
    clearModifiers();
  }, [feedback, clearModifiers]);

  const handleCopyResult = useCallback(() => {
    feedback();
    const txt = (submittedResult || liveEval).display;
    if (txt) {
      navigator.clipboard?.writeText(txt)?.catch(() => {});
      showToast('Copied');
    }
    clearModifiers();
  }, [feedback, submittedResult, liveEval, showToast, clearModifiers]);

  const handlePasteInput = useCallback(async () => {
    feedback();
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) {
        insertToken(txt.trim());
        showToast('Pasted');
      }
    } catch {
      // ignore
    }
    clearModifiers();
  }, [feedback, insertToken, showToast, clearModifiers]);

  const handleNavigateModule = useCallback(
    (mod: ModuleId) => {
      feedback();
      clearModifiers();
      setActiveModule(mod);
    },
    [feedback, clearModifiers]
  );

  const handleSendToGraph = useCallback(() => {
    feedback();
    const clean = expression.includes(SLOT_CHAR)
      ? 'x^2 - 2'
      : toPlainMathExpression(expression.trim()) || 'x^2 - 2';
    setGraphSeedExpr(clean);
    setActiveModule('graphing');
  }, [feedback, expression]);

  const switchCalculatorMode = useCallback(
    (mode: CalculatorMode) => {
      feedback();
      clearModifiers();
      setHypActive(false);
      setVarPickerMode(null);
      if (mode === 'standard') {
        setKeypadPage(1);
      }
      updateSettings({ calculatorMode: mode });
      setActiveModule(mode);
    },
    [feedback, clearModifiers, updateSettings]
  );

  const handleToggleSign = useCallback(() => {
    feedback();
    setSubmittedResult(null);

    if (justEvaluated) {
      const val = submittedResult?.rawNumber;
      const base =
        typeof val === 'number' && Number.isFinite(val)
          ? String(Number((-val).toPrecision(Math.min(Math.max(settings.precision, 6), 12))))
          : expression.startsWith('-')
            ? expression.slice(1)
            : `-(${expression || '0'})`;
      setJustEvaluated(false);
      applyExpressionEdit(base, base.length);
      return;
    }

    if (!expression) {
      applyExpressionEdit('-', 1);
      return;
    }

    // Toggle wrapped trailing negative number: 5+(-3) <-> 5+3
    const wrappedMatch = expression.match(/^(.*)\(-(\d+(?:\.\d+)?)\)$/);
    if (wrappedMatch) {
      const next = `${wrappedMatch[1]}${wrappedMatch[2]}`;
      applyExpressionEdit(next, next.length);
      return;
    }

    // Toggle leading negative number: -42 <-> 42
    if (/^-\d+(?:\.\d+)?$/.test(expression)) {
      const next = expression.slice(1);
      applyExpressionEdit(next, next.length);
      return;
    }

    if (/^\d+(?:\.\d+)?$/.test(expression)) {
      const next = `-${expression}`;
      applyExpressionEdit(next, next.length);
      return;
    }

    // Toggle trailing positive operand after an operator: 5+3 -> 5+(-3)
    const trailingMatch = expression.match(/^(.*[+\-×÷*/])(\d+(?:\.\d+)?)$/);
    if (trailingMatch) {
      const next = `${trailingMatch[1]}(-${trailingMatch[2]})`;
      applyExpressionEdit(next, next.length);
      return;
    }

    // Fallback: toggle leading minus on entire expression
    const next = expression.startsWith('-') ? expression.slice(1) : `-(${expression})`;
    applyExpressionEdit(next, next.length);
  }, [
    feedback,
    justEvaluated,
    submittedResult,
    settings.precision,
    expression,
    applyExpressionEdit,
  ]);

  const navGroups: { title: string; items: { id: ModuleId; icon: React.ReactNode }[] }[] = [
    {
      title: t.navGroups.advancedMath,
      items: [
        { id: 'graphing', icon: <LineChart className="w-4 h-4" /> },
        { id: 'cas', icon: <Sigma className="w-4 h-4" /> },
        { id: 'solver', icon: <FunctionSquare className="w-4 h-4" /> },
        { id: 'calculus', icon: <Activity className="w-4 h-4" /> },
        { id: 'matrix', icon: <Box className="w-4 h-4" /> },
        { id: 'vector', icon: <Compass className="w-4 h-4" /> },
        { id: 'complex', icon: <Percent className="w-4 h-4" /> },
        { id: 'statistics', icon: <BarChart3 className="w-4 h-4" /> },
        { id: 'numerical', icon: <Cpu className="w-4 h-4" /> },
      ],
    },
    {
      title: t.navGroups.utilities,
      items: [
        { id: 'converter', icon: <ArrowLeftRight className="w-4 h-4" /> },
        { id: 'constants', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'history', icon: <HistoryIcon className="w-4 h-4" /> },
      ],
    },
    {
      title: t.navGroups.system,
      items: [
        { id: 'settings', icon: <SettingsIcon className="w-4 h-4" /> },
        { id: 'about', icon: <Info className="w-4 h-4" /> },
      ],
    },
  ];

  // Screenshot-3 inspired Navigation Drawer
  const renderDrawerContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-[#171A21] text-slate-900 dark:text-slate-100">
      {/* Header + Quick Settings Strip (Sound | Theme | Skin | Language) */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="./favicon.png"
              alt="S-Calculator"
              referrerPolicy="no-referrer"
              className="w-8 h-8 shrink-0 object-contain drop-shadow-xs"
            />
            <span className="font-bold text-sm tracking-tight">{t.appName}</span>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Icon Toggle Strip */}
        <div className="grid grid-cols-5 gap-1">
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            className="py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#232732] flex flex-col items-center gap-1 text-[10px] font-medium cursor-pointer"
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-indigo-500" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span>Sound</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !settings.hapticsEnabled;
              updateSettings({ hapticsEnabled: next });
              if (next) triggerVibration(settings.hapticStrength ?? 'medium');
            }}
            className="py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#232732] flex flex-col items-center gap-1 text-[10px] font-medium cursor-pointer"
          >
            <Vibrate className={`w-4 h-4 ${settings.hapticsEnabled ? 'text-indigo-500' : 'text-slate-400'}`} />
            <span>{settings.language === 'bn' ? 'ভাইব্রেট' : 'Vibrate'}</span>
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className="py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#232732] flex flex-col items-center gap-1 text-[10px] font-medium cursor-pointer"
          >
            {settings.theme === 'dark' ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
            <span>Theme</span>
          </button>
          <button
            type="button"
            onClick={cycleSkin}
            className="py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#232732] flex flex-col items-center gap-1 text-[10px] font-medium cursor-pointer"
          >
            <Palette className="w-4 h-4 text-emerald-500" />
            <span>Skin</span>
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ language: settings.language === 'en' ? 'bn' : 'en' })}
            className="py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#232732] flex flex-col items-center gap-1 text-[10px] font-medium cursor-pointer"
          >
            <Languages className="w-4 h-4 text-cyan-500" />
            <span>{settings.language === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Navigation Groups */}
      <div className="flex-1 overflow-y-auto sifi-scroll p-2.5 space-y-2.5">
        {/* Card 1: Quick Calculator Actions + Full/Pocket Keyboard Switch */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#21252F] border border-slate-200 dark:border-slate-800 p-2 space-y-1">
          <button
            type="button"
            onClick={() => {
              setActiveModule('history');
              setDrawerOpen(false);
            }}
            className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium hover:bg-slate-200/60 dark:hover:bg-[#2B303D] cursor-pointer"
          >
            <HistoryIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>{t.modules.history}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setVarModalOpen(true);
              setDrawerOpen(false);
            }}
            className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium hover:bg-slate-200/60 dark:hover:bg-[#2B303D] cursor-pointer"
          >
            <Variable className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Variable values</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveModule('settings');
              setDrawerOpen(false);
            }}
            className="w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium hover:bg-slate-200/60 dark:hover:bg-[#2B303D] cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>{t.modules.settings}</span>
          </button>

          {/* Segmented Scientific Mode | Normal Mode switch */}
          <div className="pt-1">
            <div className="grid grid-cols-2 p-0.5 rounded-lg bg-slate-200 dark:bg-[#14171D] border border-slate-300 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  switchCalculatorMode('scientific');
                  setDrawerOpen(false);
                }}
                className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  preferredCalcMode === 'scientific'
                    ? 'bg-[#8B7CF6] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.settings.scientificMode}
              </button>
              <button
                type="button"
                onClick={() => {
                  switchCalculatorMode('standard');
                  setDrawerOpen(false);
                }}
                className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  preferredCalcMode === 'standard'
                    ? 'bg-[#8B7CF6] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.settings.normalMode}
              </button>
            </div>
          </div>

          {/* 1st Page / 2nd Page quick switch inside Drawer (Scientific Mode) */}
          {!isNormalMode && (
            <div className="pt-1">
              <div className="grid grid-cols-2 p-0.5 rounded-lg bg-slate-200 dark:bg-[#14171D] border border-slate-300 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    switchCalculatorMode('scientific');
                    setKeypadPage(1);
                    setDrawerOpen(false);
                  }}
                  className={`py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    isCalculatorView && keypadPage === 1
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  1st Page (Sci)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    switchCalculatorMode('scientific');
                    setKeypadPage(2);
                    setDrawerOpen(false);
                  }}
                  className={`py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    isCalculatorView && keypadPage === 2
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  2nd Page (CAS)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Grouped Module Cards */}
        {navGroups.map((group) => (
          <div
            key={group.title}
            className="rounded-xl bg-slate-50 dark:bg-[#21252F] border border-slate-200 dark:border-slate-800 p-2 space-y-0.5"
          >
            <div className="px-2 py-1 text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {group.title}
            </div>
            {group.items.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-[#2B303D]'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{t.modules[item.id]}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="px-3.5 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
        <span className="truncate">{t.developer}</span>
        <span className="font-mono">v1.0</span>
      </div>
    </div>
  );

  return (
    <div
      className={`${
        isCalculatorView ? 'h-dvh overflow-hidden' : 'min-h-dvh'
      } bg-[#E9EEF5] dark:bg-[#080A0F] text-slate-900 dark:text-slate-100 flex flex-col`}
    >
      {/* Slide-Over Navigation Drawer (available on all screen sizes via ≡ menu button) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />
          <aside className="relative w-72 max-w-[82vw] h-full border-r border-slate-200 dark:border-slate-800 z-10 shadow-2xl">
            {renderDrawerContent()}
          </aside>
        </div>
      )}

      {/* Variable Values Quick Editor Modal (accessible from Drawer & Page 1/2) */}
      {varModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#171A21] p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-2">
                <Variable className="w-4 h-4 text-indigo-500" />
                <span>Variable Values & Memory</span>
              </h2>
              <button
                type="button"
                onClick={() => setVarModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#0D0F14] font-mono text-xs">
              <span>Memory (M): {Number(memoryValue.toPrecision(8))}</span>
              <button
                type="button"
                onClick={() => setMemoryValue(0)}
                className="text-rose-500 hover:underline font-semibold cursor-pointer"
              >
                Clear M
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
              {['a', 'b', 'c', 'd', 'e', 'f', 'x', 'y', 't', 'm'].map((v) => (
                <div
                  key={v}
                  className="p-2 rounded-lg bg-slate-50 dark:bg-[#0D0F14] border border-slate-200 dark:border-slate-800 focus-within:border-indigo-500"
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="font-bold text-indigo-500">{v.toUpperCase()}</span>
                    <button
                      type="button"
                      onClick={() => {
                        insertToken(v);
                        setVarModalOpen(false);
                      }}
                      className="text-[10px] text-slate-400 hover:text-indigo-400 cursor-pointer"
                    >
                      Insert
                    </button>
                  </div>
                  <input
                    type="number"
                    value={variables[v] ?? 0}
                    onChange={(e) =>
                      setVariables((prev) => ({
                        ...prev,
                        [v]: parseFloat(e.target.value) || 0,
                      }))
                    }
                    aria-label={`Variable ${v.toUpperCase()}`}
                    className="w-full bg-transparent font-semibold text-slate-900 dark:text-slate-100 focus:outline-none text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CALCULATOR VIEW (Page 1 & Page 2) — Strict Fit-to-Screen (h-dvh, zero page scroll) */}
      {isCalculatorView ? (
        <main className="sifi-shell-main flex-1 h-full min-h-0 w-full max-w-7xl mx-auto p-1 sm:p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Primary Calculator Shell (Centered on Mobile/Tablet, Left Instrument on Desktop) */}
          <section className="sifi-shell-card lg:col-span-6 xl:col-span-5 h-full min-h-0 flex flex-col justify-between rounded-2xl border border-slate-300 dark:border-slate-800 chassis-light dark:chassis-dark p-1.5 sm:p-3 gap-1 sm:gap-1.5 max-w-lg w-full mx-auto">
            {/* LCD Display — flex-1 adapts cleanly to fill remaining height on any screen */}
            <MathDisplay
              expression={expression}
              cursorPos={cursorPos}
              setCursorPos={(pos) => {
                setJustEvaluated(false);
                setHistoryCursor(null);
                historyDraftRef.current = null;
                setCursorPos(pos);
              }}
              evalResult={liveEval}
              submittedResult={submittedResult}
              showFractionMode={showFractionMode}
              showDmsMode={showDmsMode}
              shiftActive={shiftActive}
              alphaActive={alphaActive}
              secondActive={keypadPage === 2}
              hypActive={hypActive}
              stoMode={varPickerMode === 'STO'}
              rclMode={varPickerMode === 'RCL'}
              memoryValue={memoryValue}
              angleMode={settings.angleMode}
              numberFormat={settings.numberFormat}
              precision={settings.precision}
              displaySkin={settings.displaySkin}
              recentHistory={history}
              canUndo={undoStack.length > 0}
              canRedo={redoStack.length > 0}
              toastMessage={toastMessage}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onReuseExpression={(expr) => {
                setJustEvaluated(false);
                applyExpressionEdit(expr, expr.length);
                setSubmittedResult(null);
              }}
              onPasteExpression={(txt) => {
                insertToken(txt.trim());
                showToast('Pasted');
              }}
              onClearAll={handleAllClear}
              onToggleFraction={handleToggleSD}
              onClearShift={() => {
                feedback();
                setShiftActive(false);
              }}
              onClearAlpha={() => {
                feedback();
                setAlphaActive(false);
              }}
              onClearHyp={() => {
                feedback();
                setHypActive(false);
              }}
              onClearVarPicker={() => {
                feedback();
                setVarPickerMode(null);
              }}
              onRecallMemory={() => {
                insertToken('m');
                showToast(`m = ${Number(memoryValue.toPrecision(6))}`);
              }}
              onCycleAngle={cycleAngleMode}
              onOpenHistory={() => {
                feedback();
                setActiveModule('history');
              }}
              onResultCopied={() => showToast('Copied')}
              ansValue={ansValue}
              preAnsValue={preAnsValue}
              onInsertToken={(tok) => insertToken(tok)}
              historyBrowseStatus={
                historyCursor !== null && replayHistory.length > 0
                  ? {
                      index: Math.min(historyCursor, replayHistory.length - 1),
                      total: replayHistory.length,
                    }
                  : null
              }
              normalMode={isNormalMode}
            />

            {/* Single-Row Shortcut Toolbar directly beneath LCD with 1-tap Scientific / Normal mode switcher */}
            <div className="flex items-center justify-between gap-1.5 py-0.5 shrink-0">
              <div className="flex items-center gap-1 overflow-x-auto sifi-scroll min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    feedback();
                    setDrawerOpen(true);
                  }}
                  aria-label="Open navigation menu"
                  title="Menu"
                  className="h-7 w-9 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                >
                  <Menu className="w-4 h-4" />
                </button>
                {isNormalMode && (
                  <button
                    type="button"
                    onClick={() => {
                      feedback();
                      setActiveModule('history');
                    }}
                    title={t.modules.history}
                    aria-label={t.modules.history}
                    className="h-7 w-7 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                  >
                    <HistoryIcon className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    feedback();
                    updateSettings({
                      theme: settings.theme === 'dark' ? 'light' : 'dark',
                    });
                  }}
                  title="Toggle Dark / Light Theme"
                  aria-label="Toggle Theme"
                  className="h-7 w-7 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                >
                  {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={cycleSkin}
                  title="Cycle Display Skin"
                  aria-label="Cycle Display Skin"
                  className="h-7 w-7 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                >
                  <Palette className="w-3.5 h-3.5" />
                </button>
                {!isNormalMode && (
                  <button
                    type="button"
                    onClick={() => {
                      feedback();
                      setActiveModule('constants');
                    }}
                    title={t.modules.constants}
                    aria-label={t.modules.constants}
                    className="h-7 w-7 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                  >
                    <Sigma className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    feedback();
                    setActiveModule('settings');
                  }}
                  title={t.modules.settings}
                  aria-label={t.modules.settings}
                  className="h-7 w-7 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>
                {!isNormalMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        feedback();
                        setActiveModule('converter');
                      }}
                      title={t.modules.converter}
                      aria-label={t.modules.converter}
                      className="h-7 w-7 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        feedback();
                        setActiveModule('graphing');
                      }}
                      title={t.modules.graphing}
                      aria-label={t.modules.graphing}
                      className="h-7 w-7 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center justify-center hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                    >
                      <LineChart className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    feedback();
                    updateSettings({ language: settings.language === 'en' ? 'bn' : 'en' });
                  }}
                  title="Switch English / বাংলা"
                  className="h-7 px-2 rounded-full border border-[#0B0E14] dark:border-slate-300 bg-gradient-to-b from-[#252B3A] to-[#171B25] dark:from-[#F8FAFC] dark:to-[#D5DFEE] text-white dark:text-slate-900 flex items-center gap-1 text-[10px] font-semibold hover:brightness-110 active:scale-95 transition-all cursor-pointer shrink-0 shadow-sm"
                >
                  <span>{settings.language === 'en' ? 'EN' : 'বাং'}</span>
                </button>
              </div>

              <div
                role="tablist"
                aria-label={t.settings.calculatorMode}
                className="flex items-center p-0.5 rounded-full bg-slate-200/90 dark:bg-[#161B26] border border-slate-300 dark:border-slate-700/80 shrink-0 shadow-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isNormalMode}
                  {...instantTapProps(() => switchCalculatorMode('scientific'))}
                  title={t.settings.scientificMode}
                  className={`h-6 px-2.5 rounded-full text-[10.5px] font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap ${
                    !isNormalMode
                      ? 'bg-[#6D5DF6] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.settings.scientificShort}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isNormalMode}
                  {...instantTapProps(() => switchCalculatorMode('standard'))}
                  title={t.settings.normalMode}
                  className={`h-6 px-2.5 rounded-full text-[10.5px] font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap ${
                    isNormalMode
                      ? 'bg-[#6D5DF6] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t.settings.normalShort}
                </button>
              </div>
            </div>

            {/* STO / RCL Variable Picker Bar */}
            {varPickerMode && (
              <div className="p-2 rounded-xl border border-indigo-500/40 bg-indigo-500/10 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                  {varPickerMode === 'STO'
                    ? `Store ${submittedResult?.rawNumber ?? liveEval.rawNumber ?? 0} →`
                    : 'Recall variable:'}
                </span>
                <div className="flex flex-wrap gap-1">
                  {['a', 'b', 'c', 'd', 'e', 'f', 'x', 'y', 't', 'm'].map((v) => (
                    <button
                      key={v}
                      type="button"
                      {...instantTapProps(() => {
                        if (varPickerMode === 'STO') {
                          feedback();
                          const val = submittedResult?.rawNumber ?? liveEval.rawNumber ?? 0;
                          setVariables((prev) => ({ ...prev, [v]: val }));
                          showToast(`Stored ${v.toUpperCase()} = ${Number(val.toPrecision(6))}`);
                        } else {
                          insertToken(v);
                        }
                        setVarPickerMode(null);
                      })}
                      className="px-2 py-0.5 rounded bg-white dark:bg-[#161920] border border-slate-300 dark:border-slate-700 font-mono text-[11px] font-bold hover:border-indigo-500 cursor-pointer"
                    >
                      {v.toUpperCase()}
                    </button>
                  ))}
                  <button
                    type="button"
                    {...instantTapProps(() => {
                      feedback();
                      setVarPickerMode(null);
                    })}
                    className="px-1.5 py-0.5 text-[11px] text-slate-500 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {/* Active Keypad: Page 1 (Scientific / Standard) OR Page 2 (CAS, Algebra, Matrix & Function Categories) */}
            <div className="shrink-0">
              {keypadPage === 1 || activeModule === 'standard' ? (
                <ScientificKeypad
                  standardOnly={activeModule === 'standard'}
                  shiftActive={shiftActive}
                  alphaActive={alphaActive}
                  secondActive={false}
                  hypActive={hypActive}
                  onToggleShift={handleToggleShift}
                  onToggleAlpha={handleToggleAlpha}
                  onToggleSecond={handleToggleSecond}
                  onToggleHyp={handleToggleHyp}
                  onInsert={insertToken}
                  onBackspace={handleBackspace}
                  onClear={handleAllClear}
                  onAllClear={handleAllClear}
                  onEvaluate={handleEvaluate}
                  onMoveCursor={handleMoveCursor}
                  onToggleSD={handleToggleSD}
                  onToggleEng={handleToggleEng}
                  onToggleDMS={handleToggleDMS}
                  onMemoryAdd={handleMemoryAdd}
                  onMemorySub={handleMemorySub}
                  onMemoryClear={handleMemoryClear}
                  onStoTrigger={handleStoTrigger}
                  onRclTrigger={handleRclTrigger}
                  onCopyResult={handleCopyResult}
                  onPasteInput={handlePasteInput}
                  onNavigateModule={handleNavigateModule}
                  onCycleAngle={cycleAngleMode}
                  onFactorInteger={handleFactorInteger}
                  onToggleSign={handleToggleSign}
                  hasMemory={Math.abs(memoryValue) > 1e-12}
                />
              ) : (
                <SecondPageKeypad
                  shiftActive={shiftActive}
                  alphaActive={alphaActive}
                  onToggleShift={handleToggleShift}
                  onToggleAlpha={handleToggleAlpha}
                  onSwitchToFirstPage={handleSwitchToFirstPage}
                  onInsert={insertToken}
                  onMoveCursor={handleMoveCursor}
                  onBackspace={handleBackspace}
                  onClear={handleAllClear}
                  onEvaluate={handleEvaluate}
                  onRunCasInline={handleRunCasInline}
                  onSendToGraph={handleSendToGraph}
                  onNavigateModule={handleNavigateModule}
                />
              )}
            </div>
          </section>

          {/* Desktop Companion Panel (strictly contained in h-full, never scrolls the viewport) */}
          <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 h-full min-h-0 flex-col gap-3 overflow-y-auto sifi-scroll pr-1">
            {/* Page Switch & Quick Modules */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-indigo-500" />
                  <span className="text-xs font-bold tracking-tight">
                    {t.appName} — Mathematical Workspaces
                  </span>
                </div>
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => switchCalculatorMode('standard')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      isNormalMode ? 'bg-indigo-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    {t.settings.normalShort}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      switchCalculatorMode('scientific');
                      setKeypadPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      !isNormalMode && keypadPage === 1 ? 'bg-indigo-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    {t.settings.scientificShort}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      switchCalculatorMode('scientific');
                      setKeypadPage(2);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      !isNormalMode && keypadPage === 2 ? 'bg-cyan-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    CAS
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['cas', <Sigma className="w-3.5 h-3.5 text-indigo-500" />],
                    ['graphing', <LineChart className="w-3.5 h-3.5 text-emerald-500" />],
                    ['solver', <FunctionSquare className="w-3.5 h-3.5 text-amber-500" />],
                    ['calculus', <Activity className="w-3.5 h-3.5 text-cyan-500" />],
                    ['matrix', <Box className="w-3.5 h-3.5 text-violet-500" />],
                    ['vector', <Compass className="w-3.5 h-3.5 text-sky-500" />],
                    ['complex', <Percent className="w-3.5 h-3.5 text-pink-500" />],
                    ['statistics', <BarChart3 className="w-3.5 h-3.5 text-teal-500" />],
                    ['converter', <ArrowLeftRight className="w-3.5 h-3.5 text-orange-500" />],
                  ] as [ModuleId, React.ReactNode][]
                ).map(([m, icon]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setActiveModule(m)}
                    className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#1B1F2A] hover:border-indigo-500 flex items-center gap-2 text-xs font-medium text-left truncate cursor-pointer transition-colors"
                  >
                    <span className="shrink-0">{icon}</span>
                    <span className="truncate">{t.modules[m]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Expressions */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F] p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Quick Expressions
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Sin(30) + frac(5,2)',
                  '³√(27) + 5!',
                  '∫(pow(x,2),x,0,3)',
                  'Σ(k,k,1,10)',
                  'det([[4,2],[1,3]])',
                  'mixed(1,2,3) + frac(1,3)',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setJustEvaluated(false);
                      applyExpressionEdit(preset, preset.length);
                      setSubmittedResult(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D0F13] hover:border-indigo-500 font-mono text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Inline Variables & Memory */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Memory & Variables
                </span>
                <button
                  type="button"
                  onClick={() => setMemoryValue(0)}
                  className="text-[11px] font-mono text-slate-500 hover:text-rose-500 cursor-pointer"
                >
                  MC (M = {Number(memoryValue.toPrecision(6))})
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => insertToken('Ans')}
                  title="Insert current answer (Ans)"
                  className="p-2 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-left cursor-pointer"
                >
                  <span className="text-indigo-500 font-bold">Ans</span>
                  <div className="font-bold truncate">{Number(ansValue.toPrecision(6))}</div>
                </button>
                <button
                  type="button"
                  onClick={() => insertToken('PreAns')}
                  title="Insert previous answer (PreAns)"
                  className="p-2 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800 hover:border-amber-500 text-left cursor-pointer"
                >
                  <span className="text-amber-500 font-bold">PreAns</span>
                  <div className="font-bold truncate">{Number(preAnsValue.toPrecision(6))}</div>
                </button>
                {['a', 'b', 'c', 'x', 'y', 't'].map((v) => (
                  <div
                    key={v}
                    className="p-2 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800 focus-within:border-indigo-500"
                  >
                    <button
                      type="button"
                      onClick={() => insertToken(v)}
                      title={`Insert ${v}`}
                      className="text-indigo-500 font-bold hover:underline cursor-pointer block"
                    >
                      {v.toUpperCase()}
                    </button>
                    <input
                      type="number"
                      value={variables[v] ?? 0}
                      onChange={(e) =>
                        setVariables((prev) => ({
                          ...prev,
                          [v]: parseFloat(e.target.value) || 0,
                        }))
                      }
                      aria-label={`Variable ${v.toUpperCase()}`}
                      className="w-full bg-transparent font-semibold text-slate-900 dark:text-slate-100 focus:outline-none text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Calculation Tape */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F] p-4 space-y-2 flex-1 min-h-[140px] flex flex-col">
              <div className="flex items-center justify-between shrink-0">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t.modules.history}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveModule('history')}
                  className="text-xs text-indigo-500 hover:underline cursor-pointer"
                >
                  View All
                </button>
              </div>
              {history.length === 0 ? (
                <div className="text-xs text-slate-500 py-3">{t.common.noHistory}</div>
              ) : (
                <div className="space-y-1.5 overflow-y-auto sifi-scroll flex-1">
                  {history.slice(0, 10).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setJustEvaluated(false);
                        applyExpressionEdit(item.expression, item.expression.length);
                        setSubmittedResult(null);
                      }}
                      className="w-full p-2 rounded-lg bg-slate-50 dark:bg-[#0D0F13] hover:bg-slate-100 dark:hover:bg-[#1A1E27] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 font-mono text-xs text-left cursor-pointer"
                    >
                      <span className="truncate text-slate-600 dark:text-slate-300">
                        {item.note ? `[${item.note}] ` : ''}
                        {item.expression}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-emerald-300 shrink-0">
                        = {item.result}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </main>
      ) : (
        /* NON-CALCULATOR MODULE VIEW (CAS, Graphing, Solver, Converter, etc.) */
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-12 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#12151B]/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="h-8 w-8 flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveModule(preferredCalcMode)}
                className="h-8 px-2.5 rounded-lg bg-slate-100 dark:bg-[#1E222C] hover:bg-indigo-600 hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Calculator</span>
              </button>
              <span className="font-bold text-sm tracking-tight truncate">
                {t.modules[activeModule]}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={cycleAngleMode}
                className="h-8 px-2.5 rounded-lg bg-slate-900 dark:bg-[#222631] text-white border border-slate-700 font-mono text-xs font-bold cursor-pointer"
              >
                {settings.angleMode}
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
                }
                aria-label="Toggle theme"
                className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:border-indigo-500 cursor-pointer"
              >
                {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSettings({ language: settings.language === 'en' ? 'bn' : 'en' })
                }
                className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                {settings.language === 'en' ? 'EN' : 'বাং'}
              </button>
            </div>
          </header>

          <main className="flex-1 p-3 sm:p-5 lg:p-6 max-w-6xl w-full mx-auto">
            {activeModule === 'cas' && (
              <CasModule
                onSendToGraph={(expr) => {
                  setGraphSeedExpr(expr);
                  setActiveModule('graphing');
                }}
                onInsertToCalc={(expr) => {
                  setJustEvaluated(false);
                  applyExpressionEdit(expr, expr.length);
                  setSubmittedResult(null);
                  setActiveModule('scientific');
                }}
                onSaveHistory={(expr, res) =>
                  recordHistoryEntry({
                    expression: expr,
                    result: res,
                    mode: 'cas',
                    angleMode: settings.angleMode,
                  })
                }
              />
            )}

            {activeModule === 'graphing' && (
              <GraphingModule angleMode={settings.angleMode} initialExpr={graphSeedExpr} />
            )}

            {activeModule === 'solver' && <SolverModule />}

            {activeModule === 'calculus' && <CalculusModule />}

            {activeModule === 'matrix' && <MatrixModule />}

            {activeModule === 'vector' && <VectorModule angleMode={settings.angleMode} />}

            {activeModule === 'complex' && <ComplexModule angleMode={settings.angleMode} />}

            {activeModule === 'statistics' && <StatisticsModule />}

            {activeModule === 'numerical' && <NumericalModule />}

            {activeModule === 'converter' && (
              <UnitConverterModule
                language={settings.language}
                favorites={favConversions}
                recents={recentConversions}
                onToggleFavorite={(fav) =>
                  setFavConversions((prev) =>
                    prev.some((f) => f.id === fav.id) ? prev.filter((f) => f.id !== fav.id) : [fav, ...prev]
                  )
                }
                onRecordRecent={(rec) => {
                  setRecentConversions((prev) => [
                    { ...rec, id: `${Date.now()}`, timestamp: Date.now() },
                    ...prev,
                  ]);
                  recordHistoryEntry({
                    expression: `${rec.inputValue} ${rec.fromId} → ${rec.toId}`,
                    result: rec.outputValue,
                    mode: 'converter',
                    angleMode: settings.angleMode,
                  });
                }}
                onClearRecents={() => setRecentConversions([])}
                onInsertToCalc={(val) => {
                  setJustEvaluated(false);
                  applyExpressionEdit(val, val.length);
                  setSubmittedResult(null);
                  setActiveModule(preferredCalcMode);
                }}
              />
            )}

            {activeModule === 'constants' && (
              <ConstantsModule
                language={settings.language}
                customConstants={customConstants}
                onAddCustom={(c) => setCustomConstants((prev) => [...prev, { ...c, id: `${Date.now()}` }])}
                onDeleteCustom={(id) => setCustomConstants((prev) => prev.filter((c) => c.id !== id))}
                onInsertConstant={(val) => {
                  insertToken(val);
                  setActiveModule(preferredCalcMode);
                }}
              />
            )}

            {activeModule === 'history' && (
              <HistoryModule
                history={history}
                language={settings.language}
                onReuse={(expr) => {
                  setJustEvaluated(false);
                  applyExpressionEdit(expr, expr.length);
                  setSubmittedResult(null);
                  setActiveModule(preferredCalcMode);
                }}
                onUseResult={(result) => {
                  const normalized = result.replace(/,/g, '').replace(/−/g, '-').trim();
                  setJustEvaluated(false);
                  applyExpressionEdit(normalized, normalized.length);
                  setSubmittedResult(null);
                  setActiveModule(preferredCalcMode);
                }}
                onTogglePin={(id) =>
                  setHistory((prev) => prev.map((h) => (h.id === id ? { ...h, pinned: !h.pinned } : h)))
                }
                onUpdateNote={(id, note) =>
                  setHistory((prev) =>
                    prev.map((h) => (h.id === id ? { ...h, note: note || undefined } : h))
                  )
                }
                onDelete={(id) => {
                  setHistoryCursor(null);
                  historyDraftRef.current = null;
                  setHistory((prev) => prev.filter((h) => h.id !== id));
                }}
                onClearUnpinned={() => {
                  setHistoryCursor(null);
                  historyDraftRef.current = null;
                  setHistory((prev) => prev.filter((h) => h.pinned));
                }}
                onClearAll={() => {
                  setHistoryCursor(null);
                  historyDraftRef.current = null;
                  setHistory([]);
                }}
                onImportEntries={(entries) => {
                  const seen = new Set(history.map((p) => `${p.expression}::${p.result}::${p.timestamp}`));
                  const fresh = entries.filter((e) => {
                    const k = `${e.expression}::${e.result}::${e.timestamp}`;
                    if (seen.has(k)) return false;
                    seen.add(k);
                    return true;
                  });
                  if (fresh.length > 0) {
                    setHistoryCursor(null);
                    historyDraftRef.current = null;
                    setHistory((prev) =>
                      [...fresh, ...prev].sort((a, b) => b.timestamp - a.timestamp)
                    );
                  }
                  return fresh.length;
                }}
              />
            )}

            {activeModule === 'settings' && (
              <SettingsModule
                settings={settings}
                onUpdate={updateSettings}
                onResetSettings={() => setSettings(DEFAULT_SETTINGS)}
                onClearHistory={() => {
                  setHistoryCursor(null);
                  historyDraftRef.current = null;
                  setHistory([]);
                }}
              />
            )}

            {activeModule === 'about' && <AboutModule language={settings.language} />}
          </main>
        </div>
      )}
    </div>
  );
}
