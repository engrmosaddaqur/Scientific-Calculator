import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Copy, Search, Star, Trash2 } from 'lucide-react';
import {
  convertUnitValue,
  ENGINEERING_PRESETS,
  UNIT_CATEGORIES,
} from '../engine/unitConverterData';
import { FavoriteConversion, LanguageCode, RecentConversion } from '../types/calculator';

interface UnitConverterModuleProps {
  language: LanguageCode;
  favorites: FavoriteConversion[];
  recents: RecentConversion[];
  onToggleFavorite: (fav: FavoriteConversion) => void;
  onRecordRecent: (rec: Omit<RecentConversion, 'id' | 'timestamp'>) => void;
  onClearRecents: () => void;
  onInsertToCalc: (val: string) => void;
}

export const UnitConverterModule: React.FC<UnitConverterModuleProps> = ({
  language,
  favorites,
  recents,
  onToggleFavorite,
  onRecordRecent,
  onClearRecents,
  onInsertToCalc,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<string>('length');
  const [fromId, setFromId] = useState<string>('m');
  const [toId, setToId] = useState<string>('ft');
  const [inputValue, setInputValue] = useState<string>('1');
  const [copied, setCopied] = useState(false);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return UNIT_CATEGORIES;
    return UNIT_CATEGORIES.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        cat.nameBn.includes(q) ||
        cat.units.some((u) => u.name.toLowerCase().includes(q) || u.symbol.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const activeCategory = useMemo(
    () => UNIT_CATEGORIES.find((c) => c.id === selectedCatId) || UNIT_CATEGORIES[0],
    [selectedCatId]
  );

  const selectCategory = (catId: string) => {
    const cat = UNIT_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    setSelectedCatId(catId);
    setFromId(cat.units[0].id);
    setToId(cat.units[1]?.id || cat.units[0].id);
  };

  const compatibleToUnits = useMemo(() => {
    const fromU = activeCategory.units.find((u) => u.id === fromId);
    if (!fromU?.dimension) return activeCategory.units;
    return activeCategory.units.filter((u) => u.dimension === fromU.dimension);
  }, [activeCategory, fromId]);

  const numericInput = parseFloat(inputValue);
  const conversion = useMemo(() => {
    if (Number.isNaN(numericInput)) {
      return { result: NaN, formulaText: '', compatible: true };
    }
    return convertUnitValue(activeCategory, fromId, toId, numericInput);
  }, [activeCategory, fromId, toId, numericInput]);

  const formattedOutput =
    conversion.compatible && Number.isFinite(conversion.result)
      ? Math.abs(conversion.result) >= 1e9 || (Math.abs(conversion.result) > 0 && Math.abs(conversion.result) < 1e-6)
        ? conversion.result.toExponential(8)
        : String(Number(conversion.result.toPrecision(10)))
      : '—';

  const favId = `${selectedCatId}:${fromId}:${toId}`;
  const isFav = favorites.some((f) => f.id === favId);

  const handleSwap = () => {
    const prevFrom = fromId;
    setFromId(toId);
    setToId(prevFrom);
  };

  const handleCopyAndSave = () => {
    if (!Number.isFinite(conversion.result)) return;
    navigator.clipboard?.writeText(formattedOutput)?.catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
    onRecordRecent({
      categoryId: selectedCatId,
      fromId,
      toId,
      inputValue,
      outputValue: formattedOutput,
    });
  };

  const fromUnitObj = activeCategory.units.find((u) => u.id === fromId);
  const toUnitObj = activeCategory.units.find((u) => u.id === toId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {language === 'bn' ? 'ইউনিভার্সাল ইউনিট কনভার্টার' : 'Universal Unit Converter'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            17 categories including SI/IEC Digital Storage, Electrical, and Engineering conversions
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'bn' ? 'ক্যাটাগরি বা একক খুঁজুন...' : 'Search category or unit...'}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161920] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Category Selector Pills */}
      <div className="flex flex-wrap gap-1.5">
        {filteredCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => selectCategory(cat.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              selectedCatId === cat.id
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-white dark:bg-[#161920] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
            }`}
          >
            {language === 'bn' ? cat.nameBn : cat.name}
          </button>
        ))}
      </div>

      {/* Main Converter Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
          {/* From */}
          <div className="md:col-span-5 space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase">From</label>
            <select
              value={fromId}
              onChange={(e) => {
                const nextFrom = e.target.value;
                setFromId(nextFrom);
                const nextU = activeCategory.units.find((u) => u.id === nextFrom);
                const curTo = activeCategory.units.find((u) => u.id === toId);
                if (nextU?.dimension && curTo?.dimension && nextU.dimension !== curTo.dimension) {
                  const compat = activeCategory.units.find((u) => u.dimension === nextU.dimension && u.id !== nextFrom);
                  if (compat) setToId(compat.id);
                }
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2.5 text-sm font-medium"
            >
              {activeCategory.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {language === 'bn' ? `${u.nameBn} (${u.symbol})` : `${u.name} (${u.symbol})`}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3.5 py-2.5 font-mono text-lg font-bold"
            />
          </div>

          {/* Swap Button */}
          <div className="md:col-span-1 flex justify-center pb-1">
            <button
              type="button"
              onClick={handleSwap}
              title="Swap Units"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-[#222631] hover:bg-indigo-600 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          {/* To */}
          <div className="md:col-span-5 space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase">To</label>
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2.5 text-sm font-medium"
            >
              {compatibleToUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {language === 'bn' ? `${u.nameBn} (${u.symbol})` : `${u.name} (${u.symbol})`}
                </option>
              ))}
            </select>
            <div className="w-full rounded-lg border border-slate-300 dark:border-slate-800 bg-[#DCE7E0] dark:bg-[#0D1015] px-3.5 py-2.5 font-mono text-lg font-bold text-slate-900 dark:text-emerald-300 truncate">
              {formattedOutput} {toUnitObj?.symbol}
            </div>
          </div>
        </div>

        {/* Formula, Notes & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400 space-y-0.5">
            <div>{conversion.formulaText}</div>
            {(fromUnitObj?.note || toUnitObj?.note) && (
              <div className="text-[11px] text-amber-600 dark:text-amber-400">
                Note: {fromUnitObj?.note || toUnitObj?.note}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setInputValue('')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() =>
                onToggleFavorite({
                  id: favId,
                  categoryId: selectedCatId,
                  fromId,
                  toId,
                })
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 cursor-pointer ${
                isFav
                  ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
              <span>{isFav ? 'Favorited' : 'Favorite'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyAndSave}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() => formattedOutput !== '—' && onInsertToCalc(formattedOutput)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 cursor-pointer"
            >
              Use in Calc
            </button>
          </div>
        </div>
      </div>

      {/* Category Q: Engineering-Specific Quick Conversions */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Engineering Quick Conversions
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {ENGINEERING_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setSelectedCatId(preset.categoryId);
                setFromId(preset.fromId);
                setToId(preset.toId);
              }}
              title={preset.formulaNote}
              className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D0F13] hover:border-indigo-500 text-left transition-colors cursor-pointer"
            >
              <div className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">{preset.label}</div>
              <div className="text-[11px] text-slate-500 truncate mt-0.5">{preset.formulaNote}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Favorites & Recent Conversions */}
      {(favorites.length > 0 || recents.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {favorites.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-2">
              <div className="text-xs font-semibold uppercase text-slate-500">Favorite Conversions</div>
              <div className="space-y-1.5">
                {favorites.map((fav) => {
                  const cat = UNIT_CATEGORIES.find((c) => c.id === fav.categoryId);
                  const fU = cat?.units.find((u) => u.id === fav.fromId);
                  const tU = cat?.units.find((u) => u.id === fav.toId);
                  if (!cat || !fU || !tU) return null;
                  return (
                    <button
                      key={fav.id}
                      type="button"
                      onClick={() => {
                        setSelectedCatId(fav.categoryId);
                        setFromId(fav.fromId);
                        setToId(fav.toId);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0F13] hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-xs font-mono cursor-pointer"
                    >
                      <span>
                        {cat.name}: {fU.symbol} → {tU.symbol}
                      </span>
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {recents.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase text-slate-500">Recent Conversions</span>
                <button
                  type="button"
                  onClick={onClearRecents}
                  className="text-xs text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
              <div className="space-y-1.5">
                {recents.slice(0, 6).map((rec) => {
                  const cat = UNIT_CATEGORIES.find((c) => c.id === rec.categoryId);
                  const fU = cat?.units.find((u) => u.id === rec.fromId);
                  const tU = cat?.units.find((u) => u.id === rec.toId);
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        setSelectedCatId(rec.categoryId);
                        setFromId(rec.fromId);
                        setToId(rec.toId);
                        setInputValue(rec.inputValue);
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0F13] flex items-center justify-between text-xs font-mono cursor-pointer"
                    >
                      <span>
                        {rec.inputValue} {fU?.symbol} = {rec.outputValue} {tU?.symbol}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
