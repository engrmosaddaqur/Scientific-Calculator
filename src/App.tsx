import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Box,
  Calculator,
  Compass,
  Cpu,
  FunctionSquare,
  Grid,
  History as HistoryIcon,
  Info,
  Languages,
  LineChart,
  Menu,
  Moon,
  Percent,
  Settings as SettingsIcon,
  Sigma,
  Sliders,
  Sun,
  X,
} from 'lucide-react';
import {
  AngleMode,
  CalculatorSettings,
  CustomConstant,
  FavoriteConversion,
  HistoryEntry,
  ModuleId,
  RecentConversion,
  VariableMap,
} from './types/calculator';
import { TRANSLATIONS } from './i18n/translations';
import { EvalResult, evaluateExpression } from './engine/mathCore';
import { triggerKeyFeedback } from './utils/feedback';
import { MathDisplay } from './components/MathDisplay';
import { ScientificKeypad } from './components/ScientificKeypad';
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
  angleMode: 'DEG',
  precision: 10,
  numberFormat: 'NORM',
  thousandsSeparator: false,
  soundEnabled: false,
  hapticsEnabled: true,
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

export default function App() {
  const [settings, setSettings] = useState<CalculatorSettings>(() =>
    loadLS('sifi_settings_v1', DEFAULT_SETTINGS)
  );
  const [activeModule, setActiveModule] = useState<ModuleId>('scientific');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Core Calculator State
  const [expression, setExpression] = useState('sin(30) + 5/2');
  const [cursorPos, setCursorPos] = useState(13);
  const [submittedResult, setSubmittedResult] = useState<EvalResult | null>(null);
  const [ansValue, setAnsValue] = useState<number>(() => loadLS('sifi_ans_v1', 0));
  const [preAnsValue, setPreAnsValue] = useState<number>(0);
  const [memoryValue, setMemoryValue] = useState<number>(() => loadLS('sifi_mem_v1', 0));
  const [variables, setVariables] = useState<VariableMap>(() =>
    loadLS('sifi_vars_v1', { a: 1, b: 2, c: 3, d: 0, e: Math.E, f: 0, x: 0, y: 0, t: 0, m: 0 })
  );

  // Keypad Modifiers
  const [shiftActive, setShiftActive] = useState(false);
  const [alphaActive, setAlphaActive] = useState(false);
  const [secondActive, setSecondActive] = useState(false);
  const [hypActive, setHypActive] = useState(false);
  const [showFractionMode, setShowFractionMode] = useState(settings.fractionDefault);
  const [showDmsMode, setShowDmsMode] = useState(false);
  const [varPickerMode, setVarPickerMode] = useState<'STO' | 'RCL' | null>(null);

  // Persistent Collections
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadLS('sifi_history_v1', []));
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

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('sifi_settings_v1', JSON.stringify(settings));
  }, [settings]);
  useEffect(() => {
    localStorage.setItem('sifi_history_v1', JSON.stringify(history.slice(0, 150)));
  }, [history]);
  useEffect(() => {
    localStorage.setItem('sifi_vars_v1', JSON.stringify(variables));
  }, [variables]);
  useEffect(() => {
    localStorage.setItem('sifi_ans_v1', JSON.stringify(ansValue));
  }, [ansValue]);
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

  const updateSettings = (patch: Partial<CalculatorSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const feedback = useCallback(() => {
    triggerKeyFeedback(settings.soundEnabled, settings.hapticsEnabled);
  }, [settings.soundEnabled, settings.hapticsEnabled]);

  const clearModifiers = () => {
    setShiftActive(false);
    setAlphaActive(false);
  };

  const insertToken = useCallback(
    (token: string, offsetBack = 0) => {
      feedback();
      setSubmittedResult(null);
      setExpression((prev) => {
        const next = prev.slice(0, cursorPos) + token + prev.slice(cursorPos);
        return next;
      });
      setCursorPos((pos) => pos + token.length - offsetBack);
      clearModifiers();
    },
    [cursorPos, feedback]
  );

  const handleBackspace = useCallback(() => {
    feedback();
    setSubmittedResult(null);
    if (cursorPos === 0) return;
    setExpression((prev) => prev.slice(0, cursorPos - 1) + prev.slice(cursorPos));
    setCursorPos((p) => Math.max(0, p - 1));
    clearModifiers();
  }, [cursorPos, feedback]);

  const handleAllClear = useCallback(() => {
    feedback();
    setExpression('');
    setCursorPos(0);
    setSubmittedResult(null);
    setShowDmsMode(false);
    clearModifiers();
  }, [feedback]);

  const handleEvaluate = useCallback(() => {
    feedback();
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
      if (typeof res.rawNumber === 'number' && Number.isFinite(res.rawNumber)) {
        setPreAnsValue(ansValue);
        setAnsValue(res.rawNumber);
      }
      setHistory((prev) => [
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          expression,
          result: res.display,
          exactResult: res.fractionStr,
          mode: activeModule,
          angleMode: settings.angleMode,
          timestamp: Date.now(),
        },
        ...prev,
      ]);
    }
    clearModifiers();
  }, [expression, settings, variables, ansValue, preAnsValue, activeModule, feedback]);

  const handleMoveCursor = (dir: 'left' | 'right' | 'up' | 'down') => {
    feedback();
    if (dir === 'left') setCursorPos((p) => Math.max(0, p - 1));
    else if (dir === 'right') setCursorPos((p) => Math.min(expression.length, p + 1));
    else if (dir === 'up' && history.length > 0) {
      setExpression(history[0].expression);
      setCursorPos(history[0].expression.length);
    } else if (dir === 'down') {
      setCursorPos(expression.length);
    }
  };

  // Physical Keyboard Support on Calculator screens
  useEffect(() => {
    if (activeModule !== 'scientific' && activeModule !== 'standard') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (/^[0-9.()+\-*/^,%]$/.test(e.key)) {
        e.preventDefault();
        const tok = e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key;
        insertToken(tok);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleAllClear();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCursorPos((p) => Math.max(0, p - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCursorPos((p) => Math.min(expression.length, p + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModule, expression.length, insertToken, handleEvaluate, handleBackspace, handleAllClear]);

  const cycleAngleMode = () => {
    feedback();
    const order: AngleMode[] = ['DEG', 'RAD', 'GRAD'];
    const next = order[(order.indexOf(settings.angleMode) + 1) % order.length];
    updateSettings({ angleMode: next });
  };

  const handleFactorInteger = () => {
    feedback();
    const val = (submittedResult || liveEval).rawNumber;
    if (typeof val === 'number' && Number.isFinite(val)) {
      const factored = primeFactorize(val);
      setSubmittedResult({ ok: true, display: factored, rawNumber: val });
    }
    clearModifiers();
  };

  const navGroups: { title: string; items: { id: ModuleId; icon: React.ReactNode }[] }[] = [
    {
      title: t.navGroups.calculators,
      items: [
        { id: 'scientific', icon: <Calculator className="w-4 h-4" /> },
        { id: 'standard', icon: <Grid className="w-4 h-4" /> },
        { id: 'cas', icon: <Sigma className="w-4 h-4" /> },
      ],
    },
    {
      title: t.navGroups.advancedMath,
      items: [
        { id: 'graphing', icon: <LineChart className="w-4 h-4" /> },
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

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 36 36" className="w-7 h-7 rounded-lg shrink-0" aria-hidden="true">
            <rect width="36" height="36" rx="8" fill="#1E293B" />
            <path d="M10 11 H24 L16 18.5 L24 26 H10" fill="none" stroke="#818CF8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="26" cy="11" r="2" fill="#F4C430" />
          </svg>
          <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            {t.appName}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto sifi-scroll px-3 py-3 space-y-4">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-2.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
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
                  className={`w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E222B]'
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

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500">
        <span className="truncate">{t.developer}</span>
        <button
          type="button"
          onClick={() => updateSettings({ language: settings.language === 'en' ? 'bn' : 'en' })}
          className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium cursor-pointer shrink-0"
        >
          {settings.language === 'en' ? 'বাংলা' : 'EN'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#0D0F13] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#12151B] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />
          <aside className="relative w-72 max-w-[82vw] bg-white dark:bg-[#12151B] h-full border-r border-slate-200 dark:border-slate-800 z-10 shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Bar (3-zone contract, <=56px) */}
        <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#12151B]/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-base tracking-tight whitespace-nowrap shrink-0">
              {t.appName}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
            {(['scientific', 'cas', 'graphing', 'solver', 'converter'] as ModuleId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveModule(id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  activeModule === id
                    ? 'border-indigo-500 text-slate-900 dark:text-white font-semibold'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.modules[id]}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModule('converter')}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.modules.converter}
            </button>
          </div>
        </header>

        {/* Workspace Stage */}
        <main className="flex-1 p-3 sm:p-5 lg:p-6 max-w-6xl w-full mx-auto">
          {(activeModule === 'scientific' || activeModule === 'standard') && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Primary Calculator Instrument */}
              <div className="lg:col-span-7 xl:col-span-7 rounded-[22px] border border-slate-200 dark:border-slate-800 chassis-light dark:chassis-dark p-3.5 sm:p-4 space-y-2.5">
                <MathDisplay
                  expression={expression}
                  cursorPos={cursorPos}
                  setCursorPos={setCursorPos}
                  evalResult={liveEval}
                  submittedResult={submittedResult}
                  showFractionMode={showFractionMode}
                  showDmsMode={showDmsMode}
                  shiftActive={shiftActive}
                  alphaActive={alphaActive}
                  secondActive={secondActive}
                  hypActive={hypActive}
                  stoMode={varPickerMode === 'STO'}
                  rclMode={varPickerMode === 'RCL'}
                  memoryValue={memoryValue}
                  angleMode={settings.angleMode}
                  numberFormat={settings.numberFormat}
                  precision={settings.precision}
                  displaySkin={settings.displaySkin}
                  recentHistory={history}
                  onReuseExpression={(expr) => {
                    setExpression(expr);
                    setCursorPos(expr.length);
                    setSubmittedResult(null);
                  }}
                  onPasteExpression={(txt) => insertToken(txt)}
                  onClearAll={handleAllClear}
                  onToggleFraction={() => setShowFractionMode((v) => !v)}
                  onToggleDms={() => setShowDmsMode((v) => !v)}
                />

                {/* Function Shortcut Toolbar (directly beneath LCD like reference) */}
                <div className="flex items-center justify-between gap-1.5 py-1 overflow-x-auto sifi-scroll">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveModule(activeModule === 'scientific' ? 'standard' : 'scientific')}
                      className="px-2.5 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1E222B] text-xs font-medium whitespace-nowrap hover:border-indigo-500 cursor-pointer"
                    >
                      {activeModule === 'scientific' ? 'Std' : 'Sci'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings({
                          theme: settings.theme === 'dark' ? 'light' : 'dark',
                        })
                      }
                      title="Toggle Theme"
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1E222B] flex items-center justify-center hover:border-indigo-500 cursor-pointer"
                    >
                      {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule('constants')}
                      title={t.modules.constants}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1E222B] flex items-center justify-center hover:border-indigo-500 cursor-pointer"
                    >
                      <Sigma className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule('converter')}
                      title={t.modules.converter}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1E222B] flex items-center justify-center hover:border-indigo-500 cursor-pointer"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule('history')}
                      title={t.modules.history}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1E222B] flex items-center justify-center hover:border-indigo-500 cursor-pointer"
                    >
                      <HistoryIcon className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule('settings')}
                      title={t.modules.settings}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1E222B] flex items-center justify-center hover:border-indigo-500 cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSettings({ language: settings.language === 'en' ? 'bn' : 'en' })}
                      title="Language EN/বাংলা"
                      className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1E222B] flex items-center gap-1 text-[11px] font-medium hover:border-indigo-500 cursor-pointer"
                    >
                      <Languages className="w-3.5 h-3.5" />
                      <span>{settings.language === 'en' ? 'EN' : 'বাং'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={cycleAngleMode}
                    className="h-8 px-3 rounded-lg bg-slate-900 dark:bg-[#222631] text-white border border-slate-700 font-mono text-xs font-bold hover:bg-indigo-600 transition-colors cursor-pointer shrink-0"
                  >
                    {settings.angleMode}
                  </button>
                </div>

                {/* STO / RCL Variable Picker Bar */}
                {varPickerMode && (
                  <div className="p-2.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                      {varPickerMode === 'STO'
                        ? `Store ${submittedResult?.rawNumber ?? liveEval.rawNumber ?? 0} into variable:`
                        : 'Recall variable:'}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {['a', 'b', 'c', 'd', 'e', 'f', 'x', 'y', 't', 'm'].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            if (varPickerMode === 'STO') {
                              const val = submittedResult?.rawNumber ?? liveEval.rawNumber ?? 0;
                              setVariables((prev) => ({ ...prev, [v]: val }));
                            } else {
                              insertToken(v);
                            }
                            setVarPickerMode(null);
                          }}
                          className="px-2.5 py-1 rounded bg-white dark:bg-[#161920] border border-slate-300 dark:border-slate-700 font-mono text-xs font-bold hover:border-indigo-500 cursor-pointer"
                        >
                          {v.toUpperCase()}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setVarPickerMode(null)}
                        className="px-2 py-1 text-xs text-slate-500 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                <ScientificKeypad
                  standardOnly={activeModule === 'standard'}
                  shiftActive={shiftActive}
                  alphaActive={alphaActive}
                  secondActive={secondActive}
                  hypActive={hypActive}
                  onToggleShift={() => {
                    feedback();
                    setShiftActive((s) => !s);
                    setAlphaActive(false);
                  }}
                  onToggleAlpha={() => {
                    feedback();
                    setAlphaActive((a) => !a);
                    setShiftActive(false);
                  }}
                  onToggleSecond={() => {
                    feedback();
                    setSecondActive((s) => !s);
                  }}
                  onToggleHyp={() => {
                    feedback();
                    setHypActive((h) => !h);
                  }}
                  onInsert={insertToken}
                  onBackspace={handleBackspace}
                  onClear={() => {
                    feedback();
                    setExpression('');
                    setCursorPos(0);
                    clearModifiers();
                  }}
                  onAllClear={handleAllClear}
                  onEvaluate={handleEvaluate}
                  onMoveCursor={handleMoveCursor}
                  onToggleSD={() => {
                    feedback();
                    setShowFractionMode((v) => !v);
                    clearModifiers();
                  }}
                  onToggleEng={() => {
                    feedback();
                    updateSettings({ numberFormat: settings.numberFormat === 'ENG' ? 'NORM' : 'ENG' });
                    clearModifiers();
                  }}
                  onToggleDMS={() => {
                    feedback();
                    setShowDmsMode((v) => !v);
                    clearModifiers();
                  }}
                  onMemoryAdd={() => {
                    feedback();
                    const v = submittedResult?.rawNumber ?? liveEval.rawNumber;
                    if (typeof v === 'number' && Number.isFinite(v)) {
                      setMemoryValue((m) => m + v);
                    }
                    clearModifiers();
                  }}
                  onMemorySub={() => {
                    feedback();
                    const v = submittedResult?.rawNumber ?? liveEval.rawNumber;
                    if (typeof v === 'number' && Number.isFinite(v)) {
                      setMemoryValue((m) => m - v);
                    }
                    clearModifiers();
                  }}
                  onStoTrigger={() => {
                    feedback();
                    setVarPickerMode((m) => (m === 'STO' ? null : 'STO'));
                    clearModifiers();
                  }}
                  onRclTrigger={() => {
                    feedback();
                    setVarPickerMode((m) => (m === 'RCL' ? null : 'RCL'));
                    clearModifiers();
                  }}
                  onCopyResult={() => {
                    const txt = (submittedResult || liveEval).display;
                    if (txt) navigator.clipboard?.writeText(txt);
                    clearModifiers();
                  }}
                  onPasteInput={async () => {
                    try {
                      const txt = await navigator.clipboard.readText();
                      if (txt) insertToken(txt);
                    } catch {
                      // ignore
                    }
                    clearModifiers();
                  }}
                  onNavigateModule={(mod) => {
                    clearModifiers();
                    setActiveModule(mod);
                  }}
                  onCycleAngle={cycleAngleMode}
                  onFactorInteger={handleFactorInteger}
                />
              </div>

              {/* Desktop / Tablet Companion Panel */}
              <div className="lg:col-span-5 xl:col-span-5 space-y-4">
                {/* Quick Modules Launchpad */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Mathematical Workspaces
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveModule('about')}
                      className="text-[11px] text-slate-400 hover:text-indigo-500 cursor-pointer"
                    >
                      v1.0
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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

                {/* Quick Expressions Strip */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F] p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Quick Expressions
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'sin(30) + 5/2',
                      '³√(27) + 5!',
                      '∫(x^2,x,0,3)',
                      'Σ(k,k,1,10)',
                      '5C2 + 5P2',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setExpression(preset);
                          setCursorPos(preset.length);
                          setSubmittedResult(null);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D0F13] hover:border-indigo-500 font-mono text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer transition-colors"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Inline-Editable Variables & Memory */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#14171F] p-4 space-y-3">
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
                  <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                    <button
                      type="button"
                      onClick={() => insertToken('Ans')}
                      className="p-2 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-left cursor-pointer"
                    >
                      <span className="text-slate-500">Ans</span>
                      <div className="font-bold truncate">{Number(ansValue.toPrecision(6))}</div>
                    </button>
                    {['a', 'b', 'c', 'x', 'y'].map((v) => (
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
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151820] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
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
                    <div className="space-y-1.5 max-h-56 overflow-y-auto sifi-scroll">
                      {history.slice(0, 8).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setExpression(item.expression);
                            setCursorPos(item.expression.length);
                            setSubmittedResult(null);
                          }}
                          className="w-full p-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0F13] hover:bg-slate-100 dark:hover:bg-[#1A1E27] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 font-mono text-xs text-left cursor-pointer"
                        >
                          <span className="truncate text-slate-600 dark:text-slate-300">{item.expression}</span>
                          <span className="font-bold text-slate-900 dark:text-emerald-300 shrink-0">
                            = {item.result}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeModule === 'cas' && (
            <CasModule
              onSendToGraph={(expr) => {
                setGraphSeedExpr(expr);
                setActiveModule('graphing');
              }}
              onSaveHistory={(expr, res) =>
                setHistory((prev) => [
                  {
                    id: `${Date.now()}`,
                    expression: expr,
                    result: res,
                    mode: 'cas',
                    angleMode: settings.angleMode,
                    timestamp: Date.now(),
                  },
                  ...prev,
                ])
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
              onRecordRecent={(rec) =>
                setRecentConversions((prev) => [
                  { ...rec, id: `${Date.now()}`, timestamp: Date.now() },
                  ...prev,
                ])
              }
              onClearRecents={() => setRecentConversions([])}
              onInsertToCalc={(val) => {
                setExpression(val);
                setCursorPos(val.length);
                setActiveModule('scientific');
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
                setActiveModule('scientific');
              }}
            />
          )}

          {activeModule === 'history' && (
            <HistoryModule
              history={history}
              language={settings.language}
              onReuse={(expr) => {
                setExpression(expr);
                setCursorPos(expr.length);
                setSubmittedResult(null);
                setActiveModule('scientific');
              }}
              onTogglePin={(id) =>
                setHistory((prev) => prev.map((h) => (h.id === id ? { ...h, pinned: !h.pinned } : h)))
              }
              onDelete={(id) => setHistory((prev) => prev.filter((h) => h.id !== id))}
              onClearAll={() => setHistory([])}
            />
          )}

          {activeModule === 'settings' && (
            <SettingsModule
              settings={settings}
              onUpdate={updateSettings}
              onResetSettings={() => setSettings(DEFAULT_SETTINGS)}
              onClearHistory={() => setHistory([])}
            />
          )}

          {activeModule === 'about' && <AboutModule language={settings.language} />}
        </main>
      </div>
    </div>
  );
}
