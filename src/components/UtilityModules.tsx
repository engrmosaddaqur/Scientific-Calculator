import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ClipboardCopy,
  Copy,
  FileSpreadsheet,
  Pencil,
  Pin,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MATH_CONSTANTS } from '../engine/constantsData';
import {
  AngleMode,
  CalculatorMode,
  CalculatorSettings,
  CustomConstant,
  DisplaySkin,
  HapticStrength,
  HistoryEntry,
  LanguageCode,
  ModuleId,
  NumberFormatMode,
  ThemePreference,
} from '../types/calculator';
import { TRANSLATIONS } from '../i18n/translations';
import { triggerVibration } from '../utils/feedback';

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
            className="w-full pl-9 pr-8 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] text-xs"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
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
                  navigator.clipboard?.writeText(c.value)?.catch(() => {});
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

type HistoryFilter = 'all' | 'pinned' | ModuleId;

function getDateGroupLabel(ts: number, language: LanguageCode): string {
  const d = new Date(ts);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  if (ts >= startOfToday) return language === 'bn' ? 'আজ' : 'Today';
  if (ts >= startOfYesterday) return language === 'bn' ? 'গতকাল' : 'Yesterday';
  return d.toLocaleDateString(language === 'bn' ? 'bn-BD' : undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const HistoryModule: React.FC<{
  history: HistoryEntry[];
  language: LanguageCode;
  onReuse: (expr: string) => void;
  onUseResult: (result: string) => void;
  onTogglePin: (id: string) => void;
  onUpdateNote: (id: string, note: string) => void;
  onDelete: (id: string) => void;
  onClearUnpinned: () => void;
  onClearAll: () => void;
  onImportEntries: (entries: HistoryEntry[]) => number;
}> = ({
  history,
  language,
  onReuse,
  onUseResult,
  onTogglePin,
  onUpdateNote,
  onDelete,
  onClearUnpinned,
  onClearAll,
  onImportEntries,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmClear, setConfirmClear] = useState<'unpinned' | 'all' | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const t = TRANSLATIONS[language];

  const notify = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner((prev) => (prev === msg ? null : prev)), 2400);
  };

  const availableModes = useMemo(() => {
    const set = new Set<ModuleId>();
    history.forEach((h) => set.add(h.mode));
    return Array.from(set);
  }, [history]);

  const pinnedCount = useMemo(() => history.filter((h) => h.pinned).length, [history]);
  const unpinnedCount = history.length - pinnedCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history
      .filter((h) => {
        if (filter === 'pinned' && !h.pinned) return false;
        if (filter !== 'all' && filter !== 'pinned' && h.mode !== filter) return false;
        if (!q) return true;
        return (
          h.expression.toLowerCase().includes(q) ||
          h.result.toLowerCase().includes(q) ||
          (h.exactResult || '').toLowerCase().includes(q) ||
          (h.note || '').toLowerCase().includes(q) ||
          h.mode.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.timestamp - a.timestamp);
  }, [history, filter, search]);

  const groupedSections = useMemo(() => {
    const pinnedItems = filtered.filter((h) => h.pinned);
    const regularItems = filtered.filter((h) => !h.pinned);
    const sections: { key: string; title: string; items: HistoryEntry[] }[] = [];

    if (pinnedItems.length > 0 && filter !== 'pinned') {
      sections.push({
        key: '__pinned__',
        title: language === 'bn' ? 'পিন করা হিসাব' : 'Pinned Calculations',
        items: pinnedItems,
      });
    }

    const byDate = new Map<string, HistoryEntry[]>();
    const targetList = filter === 'pinned' ? pinnedItems : regularItems;
    for (const item of targetList) {
      const label = getDateGroupLabel(item.timestamp, language);
      const bucket = byDate.get(label);
      if (bucket) bucket.push(item);
      else byDate.set(label, [item]);
    }
    for (const [label, items] of byDate.entries()) {
      sections.push({ key: label, title: label, items });
    }
    return sections;
  }, [filtered, filter, language]);

  const copyText = async (text: string, key: string, bannerMsg?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (bannerMsg) notify(bannerMsg);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1300);
    } catch {
      notify(language === 'bn' ? 'ক্লিপবোর্ডে কপি করা যায়নি' : 'Clipboard unavailable');
    }
  };

  const handleCopyBulk = (format: 'text' | 'csv' | 'json') => {
    if (filtered.length === 0) return;
    if (format === 'json') {
      copyText(JSON.stringify(filtered, null, 2), 'bulk-json', `Copied ${filtered.length} entries as JSON`);
      return;
    }
    if (format === 'csv') {
      const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
      const rows = [
        'Date,Mode,Angle,Expression,Result,Exact,Note,Pinned',
        ...filtered.map((h) =>
          [
            esc(new Date(h.timestamp).toISOString()),
            esc(h.mode),
            esc(h.angleMode),
            esc(h.expression),
            esc(h.result),
            esc(h.exactResult || ''),
            esc(h.note || ''),
            h.pinned ? 'true' : 'false',
          ].join(',')
        ),
      ];
      copyText(rows.join('\n'), 'bulk-csv', `Copied ${filtered.length} entries as CSV`);
      return;
    }
    const lines = filtered.map(
      (h) => `${h.note ? `[${h.note}] ` : ''}${h.expression} = ${h.result} (${h.mode.toUpperCase()})`
    );
    copyText(lines.join('\n'), 'bulk-text', `Copied ${filtered.length} entries as Text`);
  };

  const handleImportSubmit = () => {
    try {
      const parsed = JSON.parse(importText);
      const rawList: unknown[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.history)
          ? parsed.history
          : [];
      const valid: HistoryEntry[] = rawList
        .filter((x: unknown): x is Partial<HistoryEntry> => Boolean(x && typeof x === 'object'))
        .filter((x: Partial<HistoryEntry>) => typeof x.expression === 'string' && typeof x.result === 'string')
        .map((x: Partial<HistoryEntry>, idx: number) => ({
          id: typeof x.id === 'string' ? x.id : `imp_${Date.now()}_${idx}`,
          expression: x.expression!,
          result: x.result!,
          exactResult: typeof x.exactResult === 'string' ? x.exactResult : undefined,
          mode: (x.mode as ModuleId) || 'scientific',
          angleMode: (x.angleMode as AngleMode) || 'DEG',
          timestamp: typeof x.timestamp === 'number' ? x.timestamp : Date.now(),
          pinned: Boolean(x.pinned),
          note: typeof x.note === 'string' ? x.note : undefined,
        }));
      if (valid.length === 0) {
        notify('No valid history entries found in JSON.');
        return;
      }
      const added = onImportEntries(valid);
      setImportText('');
      setImportOpen(false);
      notify(`Imported ${added} entries`);
    } catch {
      notify('Invalid JSON format');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.modules.history}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {history.length} total · {pinnedCount} pinned · stored locally across sessions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              aria-label="Search calculation history"
              className="w-48 sm:w-56 pl-8 pr-7 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setImportOpen((v) => !v)}
            className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] hover:border-indigo-500 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>

          {filtered.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => handleCopyBulk('text')}
                title="Copy visible history as plain text"
                className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] hover:border-indigo-500 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'bulk-text' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
                <span>Copy Text</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyBulk('csv')}
                title="Copy visible history as CSV"
                className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] hover:border-indigo-500 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'bulk-csv' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopyBulk('json')}
                title="Copy visible history as JSON backup"
                className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] hover:border-indigo-500 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'bulk-json' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>JSON</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Status Toast / Banner */}
      {statusBanner && (
        <div className="px-3 py-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300 text-xs font-medium">
          {statusBanner}
        </div>
      )}

      {/* Import JSON Panel */}
      {importOpen && (
        <div className="rounded-xl border border-indigo-500/40 bg-white dark:bg-[#161920] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">
              Paste Exported History JSON
            </span>
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={4}
            placeholder='[{"expression":"25+25","result":"50","mode":"scientific","angleMode":"DEG"}]'
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] p-2.5 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleImportSubmit}
              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 cursor-pointer"
            >
              Merge Entries
            </button>
          </div>
        </div>
      )}

      {/* Mode Filters & Safe Clear Controls */}
      {history.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${history.length})`],
                ['pinned', `Pinned (${pinnedCount})`],
                ...availableModes.map((m) => [m, m.toUpperCase()] as [HistoryFilter, string]),
              ] as [HistoryFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  filter === key
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-[#161920] border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {unpinnedCount > 0 &&
              (confirmClear === 'unpinned' ? (
                <button
                  type="button"
                  onClick={() => {
                    onClearUnpinned();
                    setConfirmClear(null);
                    notify('Cleared unpinned entries');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Clear Unpinned ({unpinnedCount})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear('unpinned')}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:border-amber-500 cursor-pointer"
                >
                  Clear Unpinned
                </button>
              ))}

            {confirmClear === 'all' ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(null)}
                  className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear('all')}
                className="px-2.5 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-medium cursor-pointer"
              >
                {t.settings.clearHistory}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Grouped Timeline List */}
      {groupedSections.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-8 text-center text-sm text-slate-500">
          {search || filter !== 'all' ? 'No matching history entries.' : t.common.noHistory}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSections.map((section) => (
            <div key={section.key} className="space-y-2">
              <div className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span>{section.title}</span>
                <span className="font-mono text-[10px] opacity-70">({section.items.length})</span>
              </div>

              {section.items.map((item) => {
                const isEditing = editingNoteId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border bg-white dark:bg-[#161920] p-3.5 space-y-2 ${
                      item.pinned
                        ? 'border-amber-400/60 dark:border-amber-500/40'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                            {item.mode.toUpperCase()}
                          </span>
                          <span>·</span>
                          <span>{item.angleMode}</span>
                          <span>·</span>
                          <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {item.note && !isEditing && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 font-medium">
                              <Tag className="w-2.5 h-2.5" />
                              {item.note}
                            </span>
                          )}
                        </div>

                        <div className="font-mono text-sm text-slate-700 dark:text-slate-300 break-all mt-1">
                          {item.expression}
                        </div>
                        <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                          <span className="font-mono text-base font-bold text-slate-900 dark:text-emerald-300">
                            = {item.result}
                          </span>
                          {item.exactResult && item.exactResult !== item.result && (
                            <span className="font-mono text-xs text-slate-500">
                              ({item.exactResult})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onTogglePin(item.id)}
                          title={item.pinned ? t.common.unpin : t.common.pin}
                          className={`p-2 rounded-lg border cursor-pointer ${
                            item.pinned
                              ? 'border-amber-400 text-amber-500 bg-amber-50 dark:bg-amber-950/30'
                              : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingNoteId(null);
                            } else {
                              setEditingNoteId(item.id);
                              setNoteDraft(item.note || '');
                            }
                          }}
                          title="Add or edit note"
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-indigo-500 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyText(item.result, `res-${item.id}`, 'Result copied')}
                          title="Copy Result"
                          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          {copiedKey === `res-${item.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onReuse(item.expression)}
                          title="Load expression into calculator"
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-500 cursor-pointer"
                        >
                          {t.common.reuse}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUseResult(item.result)}
                          title="Use result value in calculator"
                          className="px-2.5 py-1.5 rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <span>Result</span>
                          <ArrowUpRight className="w-3 h-3" />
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

                    {isEditing && (
                      <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              onUpdateNote(item.id, noteDraft.trim());
                              setEditingNoteId(null);
                            } else if (e.key === 'Escape') {
                              setEditingNoteId(null);
                            }
                          }}
                          placeholder="Label this calculation (e.g. Lab 2, Tax, Area)..."
                          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateNote(item.id, noteDraft.trim());
                            setEditingNoteId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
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
          <span className="text-sm font-medium">{t.settings.calculatorMode}</span>
          <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
            {(
              [
                ['scientific', t.settings.scientificShort],
                ['standard', t.settings.normalShort],
              ] as [CalculatorMode, string][]
            ).map(([mode, lbl]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onUpdate({ calculatorMode: mode })}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  (settings.calculatorMode ?? 'scientific') === mode
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-500'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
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

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium">{t.settings.hapticFeedback}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.settings.hapticDesc}</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hapticsEnabled}
              aria-label={t.settings.hapticFeedback}
              onClick={() => {
                const next = !settings.hapticsEnabled;
                onUpdate({ hapticsEnabled: next });
                if (next) {
                  triggerVibration(settings.hapticStrength ?? 'medium');
                }
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                settings.hapticsEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  settings.hapticsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {settings.hapticsEnabled && (
            <div className="flex flex-wrap items-center justify-between gap-3 pl-2 border-l-2 border-indigo-500/40">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.settings.hapticStrength}
              </span>
              <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                {(
                  [
                    ['light', t.settings.hapticLight],
                    ['medium', t.settings.hapticMedium],
                    ['strong', t.settings.hapticStrong],
                  ] as [HapticStrength, string][]
                ).map(([lvl, label]) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      onUpdate({ hapticStrength: lvl });
                      triggerVibration(lvl);
                    }}
                    className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      (settings.hapticStrength ?? 'medium') === lvl
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">{t.settings.buttonSound}</span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.soundEnabled}
            aria-label={t.settings.buttonSound}
            onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              settings.soundEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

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

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <img
          src="./favicon.png"
          alt="S-Calculator Icon"
          referrerPolicy="no-referrer"
          className="w-20 h-20 shrink-0 object-contain drop-shadow-lg"
        />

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
