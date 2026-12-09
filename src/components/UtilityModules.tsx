import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Monitor, Pin, Plus, Search, Smartphone, Trash2 } from 'lucide-react';
import { MATH_CONSTANTS } from '../engine/constantsData';
import {
  AngleMode,
  CalculatorSettings,
  CustomConstant,
  DisplaySkin,
  HistoryEntry,
  LanguageCode,
  NumberFormatMode,
  ThemePreference,
} from '../types/calculator';
import { TRANSLATIONS } from '../i18n/translations';

export const ConstantsModule: React.FC<{
  language: LanguageCode;
  customConstants: CustomConstant[];
  onAddCustom: (c: Omit<CustomConstant, 'id'>) => void;
  onDeleteCustom: (id: string) => void;
  onInsertConstant: (val: string) => void;
}> = ({ language, customConstants, onAddCustom, onDeleteCustom, onInsertConstant }) => {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newSymbol, setNewSymbol] = useState('');
  const [newVal, setNewVal] = useState('');
  const [newUnit, setNewUnit] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MATH_CONSTANTS;
    return MATH_CONSTANTS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.nameBn.includes(q) ||
        c.symbol.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {language === 'bn' ? 'গাণিতিক ও বৈজ্ঞানিক ধ্রুবক' : 'Mathematical & Physical Constants'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Searchable CODATA & mathematical constants plus custom user constants
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search π, Planck, Avogadro..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-3.5 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{c.category}</span>
                <span>·</span>
                <span>{c.unit}</span>
              </div>
              <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                {c.symbol} — {language === 'bn' ? c.nameBn : c.name}
              </div>
              <div className="font-mono text-xs text-indigo-600 dark:text-emerald-300 mt-0.5">{c.value}</div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(c.value);
                  setCopiedId(c.id);
                  setTimeout(() => setCopiedId(null), 1200);
                }}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                title="Copy value"
              >
                {copiedId === c.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => onInsertConstant(c.value)}
                className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-500 cursor-pointer"
              >
                Use
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Constants */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
        <div className="text-xs font-semibold uppercase text-slate-500">Custom User Constants</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono">
          <input
            type="text"
            placeholder="Name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2"
          />
          <input
            type="text"
            placeholder="Symbol"
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value)}
            className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2"
          />
          <input
            type="text"
            placeholder="Value"
            value={newVal}
            onChange={(e) => setNewVal(e.target.value)}
            className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2"
          />
          <input
            type="text"
            placeholder="Unit"
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2"
          />
          <button
            type="button"
            onClick={() => {
              if (!newName.trim() || !newVal.trim()) return;
              onAddCustom({
                name: newName.trim(),
                symbol: newSymbol.trim() || newName.trim().slice(0, 3),
                value: newVal.trim(),
                unit: newUnit.trim() || 'custom',
              });
              setNewName('');
              setNewSymbol('');
              setNewVal('');
              setNewUnit('');
            }}
            className="rounded-lg bg-indigo-600 text-white font-sans font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {customConstants.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {customConstants.map((cc) => (
              <div
                key={cc.id}
                className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
              >
                <div className="font-mono">
                  <span className="font-bold">{cc.symbol}</span> ({cc.name}) ={' '}
                  <span className="text-indigo-500">{cc.value}</span> {cc.unit}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onInsertConstant(cc.value)}
                    className="px-2 py-1 rounded bg-indigo-600 text-white cursor-pointer"
                  >
                    Use
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustom(cc.id)}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const HistoryModule: React.FC<{
  history: HistoryEntry[];
  language: LanguageCode;
  onReuse: (expr: string) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}> = ({ history, language, onReuse, onTogglePin, onDelete, onClearAll }) => {
  const [search, setSearch] = useState('');
  const t = TRANSLATIONS[language];

  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? history.filter((h) => h.expression.toLowerCase().includes(q) || h.result.toLowerCase().includes(q))
      : history;
    return [...list].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.timestamp - a.timestamp);
  }, [history, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.modules.history}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Stored locally on device · {history.length} entries
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="pl-8 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] text-xs"
            />
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-500 cursor-pointer"
            >
              {t.settings.clearHistory}
            </button>
          )}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-8 text-center text-sm text-slate-500">
          {t.common.noHistory}
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span>{item.mode.toUpperCase()}</span>
                  <span>·</span>
                  <span>{item.angleMode}</span>
                  <span>·</span>
                  <span>{new Date(item.timestamp).toLocaleString()}</span>
                </div>
                <div className="font-mono text-sm text-slate-700 dark:text-slate-300 break-all mt-0.5">
                  {item.expression}
                </div>
                <div className="font-mono text-base font-bold text-slate-900 dark:text-emerald-300">
                  = {item.result}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onTogglePin(item.id)}
                  title={item.pinned ? t.common.unpin : t.common.pin}
                  className={`p-2 rounded-lg border cursor-pointer ${
                    item.pinned
                      ? 'border-amber-400 text-amber-500 bg-amber-50 dark:bg-amber-950/30'
                      : 'border-slate-200 dark:border-slate-700 text-slate-400'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(item.result)}
                  title={t.common.copy}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onReuse(item.expression)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-500 cursor-pointer"
                >
                  {t.common.reuse}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  title={t.common.delete}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const SettingsModule: React.FC<{
  settings: CalculatorSettings;
  onUpdate: (patch: Partial<CalculatorSettings>) => void;
  onResetSettings: () => void;
  onClearHistory: () => void;
}> = ({ settings, onUpdate, onResetSettings, onClearHistory }) => {
  const t = TRANSLATIONS[settings.language];
  const [resetBanner, setResetBanner] = useState(false);

  return (
    <div className="space-y-4 max-w-3xl">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.settings.title}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Preferences are persisted automatically across sessions
        </p>
      </div>

      {resetBanner && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-medium">
          {t.settings.confirmReset}
        </div>
      )}

      {/* Appearance & Language */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
          {t.settings.appearance}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">{t.settings.themeLabel}</span>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
            {(['dark', 'light', 'system'] as ThemePreference[]).map((th) => (
              <button
                key={th}
                type="button"
                onClick={() => onUpdate({ theme: th })}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                  settings.theme === th ? 'bg-indigo-600 text-white' : 'text-slate-500'
                }`}
              >
                {th === 'dark' ? t.settings.themeDark : th === 'light' ? t.settings.themeLight : t.settings.themeSystem}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">{t.settings.displaySkin}</span>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
            {(
              [
                ['classic-lcd', 'Classic LCD'],
                ['oled-dark', 'OLED Dark'],
                ['paper-light', 'Paper White'],
              ] as [DisplaySkin, string][]
            ).map(([skin, lbl]) => (
              <button
                key={skin}
                type="button"
                onClick={() => onUpdate({ displaySkin: skin })}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  settings.displaySkin === skin ? 'bg-indigo-600 text-white' : 'text-slate-500'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">{t.settings.language}</span>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
            {(
              [
                ['en', 'English'],
                ['bn', 'বাংলা (Bangla)'],
              ] as [LanguageCode, string][]
            ).map(([lang, lbl]) => (
              <button
                key={lang}
                type="button"
                onClick={() => onUpdate({ language: lang })}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  settings.language === lang ? 'bg-indigo-600 text-white' : 'text-slate-500'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Calculation Engine */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
          {t.settings.mathBehavior}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">{t.settings.defaultAngle}</span>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
            {(['DEG', 'RAD', 'GRAD'] as AngleMode[]).map((ang) => (
              <button
                key={ang}
                type="button"
                onClick={() => onUpdate({ angleMode: ang })}
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer ${
                  settings.angleMode === ang ? 'bg-indigo-600 text-white' : 'text-slate-500'
                }`}
              >
                {ang}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">{t.settings.numberFormat}</span>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
            {(['NORM', 'FIX', 'SCI', 'ENG'] as NumberFormatMode[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => onUpdate({ numberFormat: fmt })}
                className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold cursor-pointer ${
                  settings.numberFormat === fmt ? 'bg-indigo-600 text-white' : 'text-slate-500'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium">
            {t.settings.decimalPrecision}: <span className="font-mono font-bold">{settings.precision}</span>
          </span>
          <input
            type="range"
            min={2}
            max={12}
            value={settings.precision}
            onChange={(e) => onUpdate({ precision: Number(e.target.value) })}
            className="w-40 accent-indigo-600"
          />
        </div>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium">{t.settings.thousandsSep}</span>
          <input
            type="checkbox"
            checked={settings.thousandsSeparator}
            onChange={(e) => onUpdate({ thousandsSeparator: e.target.checked })}
            className="w-4 h-4 accent-indigo-600"
          />
        </label>

        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium">{t.settings.fractionPrefer}</span>
          <input
            type="checkbox"
            checked={settings.fractionDefault}
            onChange={(e) => onUpdate({ fractionDefault: e.target.checked })}
            className="w-4 h-4 accent-indigo-600"
          />
        </label>
      </div>

      {/* Feedback & Storage */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-indigo-500">
          {t.settings.feedback}
        </div>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium">{t.settings.buttonSound}</span>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => onUpdate({ soundEnabled: e.target.checked })}
            className="w-4 h-4 accent-indigo-600"
          />
        </label>
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm font-medium">{t.settings.hapticFeedback}</span>
          <input
            type="checkbox"
            checked={settings.hapticsEnabled}
            onChange={(e) => onUpdate({ hapticsEnabled: e.target.checked })}
            className="w-4 h-4 accent-indigo-600"
          />
        </label>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onClearHistory}
            className="px-4 py-2 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/10 cursor-pointer"
          >
            {t.settings.clearHistory}
          </button>
          <button
            type="button"
            onClick={() => {
              onResetSettings();
              setResetBanner(true);
              setTimeout(() => setResetBanner(false), 2500);
            }}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {t.settings.resetSettings}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AboutModule: React.FC<{ language: LanguageCode }> = ({ language }) => {
  const t = TRANSLATIONS[language];
  const [repoUrl, setRepoUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('sifi_github_repo_v1') || 'https://github.com/engrmosaddaqur/Scientific-Calculator';
    } catch {
      return 'https://github.com/engrmosaddaqur/Scientific-Calculator';
    }
  });

  const cleanRepoUrl = repoUrl.trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  const isValidGithubUrl = /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+$/i.test(cleanRepoUrl);

  const handleRepoChange = (val: string) => {
    setRepoUrl(val);
    try {
      localStorage.setItem('sifi_github_repo_v1', val);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        {/* Original Vector Brand Icon */}
        <svg viewBox="0 0 80 80" className="w-20 h-20 rounded-2xl shrink-0 shadow-lg" aria-label="SIFI CALCULATOR Icon">
          <defs>
            <linearGradient id="sifiGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id="sifiAccent" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#38BDF8" />
            </linearGradient>
          </defs>
          <rect width="80" height="80" rx="18" fill="url(#sifiGrad)" />
          <rect x="8" y="8" width="64" height="64" rx="13" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="1.5" />
          <path d="M22 24 H54 L36 41 L54 57 H22" fill="none" stroke="url(#sifiAccent)" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="57" cy="24" r="3.5" fill="#F4C430" />
        </svg>

        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{t.appName}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">{t.subtitle}</p>
          <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
            <span>{t.developer}</span>
            <span>·</span>
            <span>{t.version}</span>
            <span>·</span>
            <span>Offline-Capable Mathematics Suite</span>
          </div>
        </div>
      </div>

      {/* GitHub Releases Download Section (Android APK & Windows EXE) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-indigo-500" />
            <h3 className="font-bold text-base text-slate-900 dark:text-white">
              {language === 'bn'
                ? 'GitHub ডাউনলোড (Android APK ও Windows EXE)'
                : 'GitHub Downloads (Android APK & Windows EXE)'}
            </h3>
          </div>
          {isValidGithubUrl && (
            <a
              href={`${cleanRepoUrl}/releases`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              <span>{language === 'bn' ? 'সব রিলিজ দেখুন' : 'All Releases'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
            {language === 'bn'
              ? 'আপনার GitHub Repository URL দিন:'
              : 'Your GitHub Repository URL:'}
          </label>
          <input
            type="url"
            value={repoUrl}
            onChange={(e) => handleRepoChange(e.target.value)}
            placeholder="https://github.com/username/sifi-calculator"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <a
            href={
              isValidGithubUrl
                ? `${cleanRepoUrl}/releases/latest/download/SIFI-CALCULATOR-android.apk`
                : '#releases'
            }
            target={isValidGithubUrl ? '_blank' : undefined}
            rel="noopener noreferrer"
            className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
              isValidGithubUrl
                ? 'border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-800 opacity-50 pointer-events-none'
            }`}
          >
            <Smartphone className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">Android APK</div>
              <div className="text-[11px] opacity-80 truncate">SIFI-CALCULATOR-android.apk</div>
            </div>
          </a>

          <a
            href={
              isValidGithubUrl
                ? `${cleanRepoUrl}/releases/latest/download/SIFI-CALCULATOR-Setup-win-x64.exe`
                : '#releases'
            }
            target={isValidGithubUrl ? '_blank' : undefined}
            rel="noopener noreferrer"
            className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
              isValidGithubUrl
                ? 'border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-800 opacity-50 pointer-events-none'
            }`}
          >
            <Monitor className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">Windows Setup (.exe)</div>
              <div className="text-[11px] opacity-80 truncate">Installer (64-bit)</div>
            </div>
          </a>

          <a
            href={
              isValidGithubUrl
                ? `${cleanRepoUrl}/releases/latest/download/SIFI-CALCULATOR-Portable-win-x64.exe`
                : '#releases'
            }
            target={isValidGithubUrl ? '_blank' : undefined}
            rel="noopener noreferrer"
            className={`p-3 rounded-xl border flex items-center gap-3 transition-colors ${
              isValidGithubUrl
                ? 'border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-800 opacity-50 pointer-events-none'
            }`}
          >
            <Monitor className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">Windows Portable (.exe)</div>
              <div className="text-[11px] opacity-80 truncate">No-install EXE</div>
            </div>
          </a>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
          <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-2">
            <span>
              {language === 'bn'
                ? 'GitHub-এ APK ও EXE বিল্ড করার নিয়ম:'
                : 'How GitHub builds your APK & EXE automatically:'}
            </span>
            {isValidGithubUrl && (
              <a
                href={`${cleanRepoUrl}/actions/workflows/build-releases.yml`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 shrink-0"
              >
                <span>GitHub Actions</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          {language === 'bn' ? (
            <ol className="list-decimal list-inside space-y-1 leading-relaxed">
              <li>প্রজেক্টটি আপনার GitHub রিপোজিটরিতে Push/Export করুন।</li>
              <li>GitHub-এর <strong>Actions</strong> ট্যাবে গিয়ে <strong>Build Android APK & Windows EXE</strong> রান করুন (অথবা <code className="font-mono">v1.0.0</code> ট্যাগ পুশ করুন)।</li>
              <li>বিল্ড শেষ হলে <strong>Releases</strong> পেজে এবং উপরের বাটনে ক্লিক করে সরাসরি <code className="font-mono">.apk</code> ও <code className="font-mono">.exe</code> ডাউনলোড করুন।</li>
            </ol>
          ) : (
            <ol className="list-decimal list-inside space-y-1 leading-relaxed">
              <li>Push or export this project to your GitHub repository.</li>
              <li>Open the <strong>Actions</strong> tab on GitHub and run <strong>Build Android APK & Windows EXE</strong> (or push a tag like <code className="font-mono">v1.0.0</code>).</li>
              <li>Download <code className="font-mono">.apk</code> and <code className="font-mono">.exe</code> directly from GitHub Releases or the buttons above.</li>
            </ol>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-5 space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
        <h3 className="font-bold text-slate-900 dark:text-white">Implemented Mathematical Capabilities</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
          <div>• Standard & Scientific Keypad (SHIFT / ALPHA / 2nd / HYP)</div>
          <div>• Symbolic CAS (Factor, Expand, Simplify, Solve, d/dx, ∫)</div>
          <div>• 2D Graphing (Cartesian, Polar, Parametric, Roots & Extrema)</div>
          <div>• Equation Solver (Linear, Quadratic, Poly, 2×2 & 3×3 Systems)</div>
          <div>• Calculus (1st–5th Derivatives, Definite Integrals, Limits)</div>
          <div>• Matrix (up to 6×6, Det, Inverse, RREF, Rank, Adjoint, Eigen)</div>
          <div>• Vector (2D/3D Dot, Cross, Angle, Unit, Projection)</div>
          <div>• Complex Numbers (Rect, Polar, Euler, Powers, nth Roots)</div>
          <div>• Statistics (1-Var, Histogram, Regression, Normal/Binomial/Poisson)</div>
          <div>• Numerical Analysis (Newton, Bisection, Secant, Quadrature)</div>
          <div>• Universal Unit Converter (17 Categories A–Q)</div>
          <div>• Constants Library, History, Variables & Bilingual EN/বাংলা</div>
        </div>
      </div>
    </div>
  );
};
