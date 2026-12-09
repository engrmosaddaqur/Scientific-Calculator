import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Delete, Search, X } from 'lucide-react';
import { CasOperation } from '../engine/casEngine';
import { ModuleId } from '../types/calculator';

interface SecondPageKeypadProps {
  shiftActive: boolean;
  alphaActive: boolean;
  onToggleShift: () => void;
  onToggleAlpha: () => void;
  onSwitchToFirstPage: () => void;
  onInsert: (token: string, cursorOffsetBack?: number) => void;
  onMoveCursor: (dir: 'left' | 'right') => void;
  onBackspace: () => void;
  onClear: () => void;
  onEvaluate: () => void;
  onRunCasInline: (op: CasOperation) => void;
  onSendToGraph: () => void;
  onNavigateModule: (mod: ModuleId) => void;
}

interface Page2Key {
  id: string;
  primary: string;
  shiftLabel?: string;
  alphaLabel?: string;
  variant?: 'default' | 'accent' | 'cat';
  onPress: () => void;
  onShift?: () => void;
  onAlpha?: () => void;
}

interface FunctionCatalogItem {
  category: string;
  label: string;
  token: string;
  offsetBack?: number;
  desc: string;
}

const FUNCTION_CATALOG: FunctionCatalogItem[] = [
  // arith
  { category: 'arith', label: 'gcd(a,b)', token: 'gcd(,)', offsetBack: 2, desc: 'Greatest common divisor' },
  { category: 'arith', label: 'lcm(a,b)', token: 'lcm(,)', offsetBack: 2, desc: 'Least common multiple' },
  { category: 'arith', label: 'mod(a,b)', token: 'mod(,)', offsetBack: 2, desc: 'Modulo remainder' },
  { category: 'arith', label: 'abs(x)', token: 'abs(', desc: 'Absolute value' },
  { category: 'arith', label: 'floor(x)', token: 'floor(', desc: 'Floor integer' },
  { category: 'arith', label: 'ceil(x)', token: 'ceil(', desc: 'Ceiling integer' },
  { category: 'arith', label: 'round(x)', token: 'round(', desc: 'Nearest integer' },
  { category: 'arith', label: 'sign(x)', token: 'sign(', desc: 'Sign (-1, 0, +1)' },
  // algebra
  { category: 'algebra', label: 'x²', token: '^2', desc: 'Square' },
  { category: 'algebra', label: 'x³', token: '^3', desc: 'Cube' },
  { category: 'algebra', label: 'sqrt(x)', token: '√(', desc: 'Square root' },
  { category: 'algebra', label: 'nroot(n,x)', token: 'nroot(,)', offsetBack: 2, desc: 'nth root' },
  { category: 'algebra', label: 'logBase(b,x)', token: 'logBase(,)', offsetBack: 2, desc: 'Logarithm base b' },
  // list
  { category: 'list', label: 'sum([...])', token: 'sum([])', offsetBack: 2, desc: 'Sum of list' },
  { category: 'list', label: 'mean([...])', token: 'mean([])', offsetBack: 2, desc: 'Arithmetic mean' },
  { category: 'list', label: 'median([...])', token: 'median([])', offsetBack: 2, desc: 'Median value' },
  { category: 'list', label: 'min([...])', token: 'min([])', offsetBack: 2, desc: 'Minimum element' },
  { category: 'list', label: 'max([...])', token: 'max([])', offsetBack: 2, desc: 'Maximum element' },
  { category: 'list', label: 'std([...])', token: 'std([])', offsetBack: 2, desc: 'Standard deviation' },
  // linear algebra
  { category: 'linear algebra', label: '[[1,2],[3,4]]', token: '[[1,2],[3,4]]', desc: '2×2 Matrix literal' },
  { category: 'linear algebra', label: 'det(M)', token: 'det([[1,2],[3,4]])', desc: 'Matrix determinant' },
  { category: 'linear algebra', label: 'inv(M)', token: 'inv([[1,2],[3,4]])', desc: 'Matrix inverse' },
  { category: 'linear algebra', label: 'transpose(M)', token: 'transpose([[1,2],[3,4]])', desc: 'Matrix transpose' },
  { category: 'linear algebra', label: 'trace(M)', token: 'trace([[1,2],[3,4]])', desc: 'Matrix trace' },
  { category: 'linear algebra', label: 'rank(M)', token: 'rank([[1,2],[3,4]])', desc: 'Matrix rank' },
  { category: 'linear algebra', label: 'rref(M)', token: 'rref([[1,2],[3,4]])', desc: 'Reduced row echelon' },
  { category: 'linear algebra', label: 'dot(u,v)', token: 'dot([1,2,3],[4,5,6])', desc: 'Vector dot product' },
  { category: 'linear algebra', label: 'cross(u,v)', token: 'cross([1,0,0],[0,1,0])', desc: '3D cross product' },
  // combinatorics
  { category: 'combinatorics', label: 'nPr(n,r)', token: 'nPr(,)', offsetBack: 2, desc: 'Permutations' },
  { category: 'combinatorics', label: 'nCr(n,r)', token: 'nCr(,)', offsetBack: 2, desc: 'Combinations' },
  { category: 'combinatorics', label: 'factorial(n)', token: '!', desc: 'Factorial n!' },
  // stat dist
  { category: 'stat dist', label: 'ran()', token: 'ran()', desc: 'Random float [0,1)' },
  { category: 'stat dist', label: 'ranInt(a,b)', token: 'ranInt(1,100)', desc: 'Random integer' },
  // number
  { category: 'number', label: 'dms(d,m,s)', token: 'dms(,,)', offsetBack: 3, desc: 'Degrees minutes seconds' },
  { category: 'number', label: 'pol(x,y)', token: 'pol(,)', offsetBack: 2, desc: 'Cartesian to Polar' },
  { category: 'number', label: 'rec(r,θ)', token: 'rec(,)', offsetBack: 2, desc: 'Polar to Cartesian' },
  // boolean
  { category: 'boolean', label: 'and', token: ' and ', desc: 'Logical AND' },
  { category: 'boolean', label: 'or', token: ' or ', desc: 'Logical OR' },
  { category: 'boolean', label: 'xor', token: ' xor ', desc: 'Logical XOR' },
  { category: 'boolean', label: 'not', token: 'not ', desc: 'Logical NOT' },
  { category: 'boolean', label: '==', token: ' == ', desc: 'Equality test' },
  { category: 'boolean', label: '!=', token: ' != ', desc: 'Inequality test' },
  // special
  { category: 'special', label: 'gamma(x)', token: 'gamma(', desc: 'Euler Gamma function' },
  { category: 'special', label: 'erf(x)', token: 'erf(', desc: 'Gauss error function' },
  { category: 'special', label: 'Σ(expr,k,a,b)', token: 'Σ(,k,1,5)', offsetBack: 7, desc: 'Summation' },
  { category: 'special', label: 'Π(expr,k,a,b)', token: 'Π(,k,1,5)', offsetBack: 7, desc: 'Product' },
];

const CATEGORY_TO_MODULE: Partial<Record<string, { label: string; module: ModuleId }>> = {
  algebra: { label: 'Open Full CAS', module: 'cas' },
  solver: { label: 'Open Equation Solver', module: 'solver' },
  calculus: { label: 'Open Calculus Suite', module: 'calculus' },
  'linear algebra': { label: 'Open Matrix Tool', module: 'matrix' },
  'stat dist': { label: 'Open Statistics Tool', module: 'statistics' },
  special: { label: 'Open Complex / Numerical', module: 'complex' },
  others: { label: 'Open Unit Converter', module: 'converter' },
};

export const SecondPageKeypad: React.FC<SecondPageKeypadProps> = ({
  shiftActive,
  alphaActive,
  onToggleShift,
  onToggleAlpha,
  onSwitchToFirstPage,
  onInsert,
  onMoveCursor,
  onBackspace,
  onClear,
  onEvaluate,
  onRunCasInline,
  onSendToGraph,
  onNavigateModule,
}) => {
  const [searchText, setSearchText] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (q) {
      return FUNCTION_CATALOG.filter(
        (f) => f.label.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q) || f.category.includes(q)
      );
    }
    if (activeCategory) {
      return FUNCTION_CATALOG.filter((f) => f.category === activeCategory);
    }
    return [];
  }, [searchText, activeCategory]);

  const handleKey = (k: Page2Key) => {
    if (shiftActive && k.onShift) {
      k.onShift();
      return;
    }
    if (alphaActive && k.onAlpha) {
      k.onAlpha();
      return;
    }
    k.onPress();
  };

  // Row 1: CAS & Calculus Quick Actions
  const row1: Page2Key[] = [
    { id: 'factor', primary: 'FACTOR', onPress: () => onRunCasInline('FACTOR') },
    { id: 'expand', primary: 'EXPAND', onPress: () => onRunCasInline('EXPAND') },
    { id: 'simply', primary: 'SIMPLY', onPress: () => onRunCasInline('SIMPLIFY') },
    { id: 'graph', primary: 'GRAPH', onPress: onSendToGraph },
    {
      id: 'intbox',
      primary: '∫■dx',
      onPress: () => onInsert('∫(,x,0,1)', 7),
      onShift: () => onNavigateModule('calculus'),
    },
    {
      id: 'ddxbox',
      primary: 'd/dx ■',
      onPress: () => onRunCasInline('DIFF'),
      onShift: () => onInsert('diff(,x,1)', 5),
    },
  ];

  // Row 2: Variables & Sets
  const row2: Page2Key[] = [
    { id: 'vt', primary: 't', shiftLabel: 's', alphaLabel: 'r', onPress: () => onInsert('t'), onShift: () => onInsert('s'), onAlpha: () => onInsert('r') },
    { id: 'vx', primary: 'x', shiftLabel: 'v', alphaLabel: 'w', onPress: () => onInsert('x'), onShift: () => onInsert('v'), onAlpha: () => onInsert('w') },
    { id: 'vy', primary: 'y', shiftLabel: 'u', alphaLabel: 'z', onPress: () => onInsert('y'), onShift: () => onInsert('u'), onAlpha: () => onInsert('z') },
    { id: 'lbrace', primary: '{', shiftLabel: '(', onPress: () => onInsert('['), onShift: () => onInsert('(') },
    { id: 'rbrace', primary: '}', shiftLabel: ')', onPress: () => onInsert(']'), onShift: () => onInsert(')') },
    { id: 'comma', primary: ',', onPress: () => onInsert(',') },
  ];

  // Row 3: Logic & Relations
  const row3: Page2Key[] = [
    { id: 'eq', primary: '=', shiftLabel: '≠', alphaLabel: 'and', onPress: () => onInsert(' == '), onShift: () => onInsert(' ≠ '), onAlpha: () => onInsert(' and ') },
    { id: 'lt', primary: '<', shiftLabel: '≤', alphaLabel: 'or', onPress: () => onInsert(' < '), onShift: () => onInsert(' ≤ '), onAlpha: () => onInsert(' or ') },
    { id: 'gt', primary: '>', shiftLabel: '≥', alphaLabel: 'xor', onPress: () => onInsert(' > '), onShift: () => onInsert(' ≥ '), onAlpha: () => onInsert(' xor ') },
    { id: 'true', primary: 'True', shiftLabel: 'False', alphaLabel: '¬', onPress: () => onInsert('True'), onShift: () => onInsert('False'), onAlpha: () => onInsert('not ') },
    { id: 'arrow', primary: '→', shiftLabel: '∈', alphaLabel: '∉', onPress: () => onRunCasInline('SOLVE'), onShift: () => onInsert(' == '), onAlpha: () => onInsert(' != ') },
    { id: 'assign', primary: ':=', shiftLabel: '/.', onPress: () => onInsert('='), onShift: () => onNavigateModule('cas') },
  ];

  // Row 4: Matrix & Vector Linear Algebra
  const row4: Page2Key[] = [
    {
      id: 'mat',
      primary: '[::]',
      shiftLabel: 'v2',
      alphaLabel: 'v3',
      onPress: () => onInsert('[[1,2],[3,4]]'),
      onShift: () => onNavigateModule('vector'),
      onAlpha: () => onNavigateModule('vector'),
    },
    {
      id: 'dot',
      primary: '•',
      shiftLabel: 'Cross',
      onPress: () => onInsert('dot([1,2],[3,4])'),
      onShift: () => onInsert('cross([1,0,0],[0,1,0])'),
    },
    {
      id: 'det',
      primary: 'Det',
      shiftLabel: 'Transpose',
      onPress: () => onInsert('det([[1,2],[3,4]])'),
      onShift: () => onInsert('transpose([[1,2],[3,4]])'),
    },
    {
      id: 'rank',
      primary: 'Rank',
      shiftLabel: 'Trace',
      onPress: () => onInsert('rank([[1,2],[3,4]])'),
      onShift: () => onInsert('trace([[1,2],[3,4]])'),
    },
    {
      id: 'minv',
      primary: '[ ]⁻¹',
      shiftLabel: 'RowReduce',
      onPress: () => onInsert('inv([[1,2],[3,4]])'),
      onShift: () => onInsert('rref([[1,2],[3,4]])'),
    },
    {
      id: 'eigen',
      primary: 'EiValues',
      shiftLabel: 'EiVectors',
      onPress: () => onNavigateModule('matrix'),
      onShift: () => onNavigateModule('matrix'),
    },
  ];

  // Rows 6-8: 4-Column Category Drawers
  const catRows: Page2Key[][] = [
    [
      { id: 'c_arith', primary: 'arith', shiftLabel: 'constant', variant: 'cat', onPress: () => setActiveCategory('arith'), onShift: () => onNavigateModule('constants') },
      { id: 'c_alg', primary: 'algebra', shiftLabel: 'domain', variant: 'cat', onPress: () => setActiveCategory('algebra'), onShift: () => onNavigateModule('cas') },
      { id: 'c_solv', primary: 'solver', variant: 'cat', onPress: () => onNavigateModule('solver') },
      { id: 'c_calc', primary: 'calculus', variant: 'cat', onPress: () => onNavigateModule('calculus') },
    ],
    [
      { id: 'c_list', primary: 'list', variant: 'cat', onPress: () => setActiveCategory('list') },
      { id: 'c_la', primary: 'linear algebra', shiftLabel: 'clustering', variant: 'cat', onPress: () => setActiveCategory('linear algebra'), onShift: () => onNavigateModule('matrix') },
      { id: 'c_comb', primary: 'combinatorics', variant: 'cat', onPress: () => setActiveCategory('combinatorics') },
      { id: 'c_stat', primary: 'stat dist', shiftLabel: 'random', variant: 'cat', onPress: () => onNavigateModule('statistics'), onShift: () => onInsert('ranInt(1,100)') },
    ],
    [
      { id: 'c_num', primary: 'number', variant: 'cat', onPress: () => setActiveCategory('number') },
      { id: 'c_bool', primary: 'boolean', shiftLabel: 'predicate', variant: 'cat', onPress: () => setActiveCategory('boolean'), onShift: () => setActiveCategory('boolean') },
      { id: 'c_spec', primary: 'special', variant: 'cat', onPress: () => setActiveCategory('special') },
      { id: 'c_oth', primary: 'others', variant: 'cat', onPress: () => setActiveCategory('others') },
    ],
  ];

  const renderKey = (k: Page2Key, tall = false, reserveSubLabel = true) => (
    <div key={k.id} className="flex flex-col justify-end min-w-0">
      {(reserveSubLabel || k.shiftLabel || k.alphaLabel) && (
        <div className="flex items-center justify-between gap-0.5 px-0.5 text-[10px] leading-none font-semibold mb-0.5 h-3 select-none">
          <span className={`truncate ${shiftActive && k.onShift ? 'text-[#B45309] dark:text-[#FDE047] font-bold' : 'text-[#D97706] dark:text-[#FACC15]'}`}>
            {k.shiftLabel || ''}
          </span>
          <span className={`truncate ${alphaActive && k.onAlpha ? 'text-[#5B21B6] dark:text-[#C4B5FD] font-bold' : 'text-[#6D28D9] dark:text-[#A5B4FC]'}`}>
            {k.alphaLabel || ''}
          </span>
        </div>
      )}
      <button
        type="button"
        onClick={() => handleKey(k)}
        className={`w-full ${tall ? 'h-9 sm:h-10' : 'h-8 sm:h-9'} rounded-lg px-1 font-mono text-[11px] sm:text-xs font-semibold leading-tight flex items-center justify-center text-center cursor-pointer select-none border border-b-[2.5px] ${
          k.variant === 'cat'
            ? 'bg-[#242936] text-white border-[#373E50] border-b-[#11141B] hover:bg-[#2E3546] keycap-dark dark:bg-gradient-to-b dark:from-white dark:via-[#F1F5F9] dark:to-[#DCE4F0] dark:text-slate-950 dark:border-white/90 dark:border-b-[#8A9BB3] dark:hover:to-[#E8EFF8] dark:keycap-light'
            : 'bg-[#1B1F29] text-white border-[#2E3444] border-b-[#0D1016] hover:bg-[#252B38] keycap-dark dark:bg-gradient-to-b dark:from-[#E2E8F0] dark:to-[#C4D0E2] dark:text-slate-900 dark:border-[#F1F5F9] dark:border-b-[#7A8BA3] dark:hover:from-[#ECF1F8] dark:hover:to-[#CFD9E8] dark:keycap-light'
        }`}
      >
        <span className="truncate">{k.primary}</span>
      </button>
    </div>
  );

  return (
    <div className="relative flex flex-col gap-1.5 select-none">
      {/* Inline Category / Search Drawer Popover */}
      {(activeCategory || searchText.trim().length > 0) && (
        <div className="absolute inset-x-0 bottom-0 z-30 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#191D26] shadow-2xl p-3 max-h-[250px] flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-500">
              {searchText.trim() ? `Search: "${searchText}"` : activeCategory}
            </span>
            <div className="flex items-center gap-2">
              {activeCategory && CATEGORY_TO_MODULE[activeCategory] && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigateModule(CATEGORY_TO_MODULE[activeCategory]!.module);
                    setActiveCategory(null);
                  }}
                  className="px-2 py-1 rounded bg-indigo-600 text-white text-[11px] font-medium cursor-pointer"
                >
                  {CATEGORY_TO_MODULE[activeCategory]!.label}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveCategory(null);
                  setSearchText('');
                }}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto sifi-scroll grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {filteredCatalog.length === 0 ? (
              <div className="text-xs text-slate-500 py-2 col-span-full">No matching functions.</div>
            ) : (
              filteredCatalog.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    onInsert(item.token, item.offsetBack || 0);
                    setActiveCategory(null);
                    setSearchText('');
                  }}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0E1117] hover:border-indigo-500 text-left cursor-pointer"
                >
                  <div className="font-mono text-xs font-bold text-indigo-600 dark:text-emerald-300">{item.label}</div>
                  <div className="text-[11px] text-slate-500 truncate">{item.desc}</div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Top Row: SHIFT | ALPHA | ◀ | ▶ | = | 1st */}
      <div className="grid grid-cols-6 gap-1.5">
        <button
          type="button"
          onClick={onToggleShift}
          className={`h-8 sm:h-9 rounded-lg text-xs font-bold border border-b-[2.5px] cursor-pointer ${
            shiftActive
              ? 'bg-gradient-to-b from-[#FDE047] to-[#F4C430] text-slate-950 border-amber-300 border-b-[#b58c0c] ring-2 ring-amber-300/80'
              : 'bg-gradient-to-b from-[#F7CA3E] to-[#E5B01F] text-slate-950 border-[#FAD961] border-b-[#ad820a] keycap-dark dark:from-[#FDE047] dark:to-[#F59E0B] dark:border-[#FEF08A] dark:border-b-[#B45309] dark:keycap-light'
          }`}
        >
          SHIFT
        </button>
        <button
          type="button"
          onClick={onToggleAlpha}
          className={`h-8 sm:h-9 rounded-lg text-xs font-bold border border-b-[2.5px] cursor-pointer ${
            alphaActive
              ? 'bg-gradient-to-b from-[#9D8DF8] to-[#7A6AF0] text-white border-indigo-300 border-b-[#5b4bc4] ring-2 ring-indigo-300/80'
              : 'bg-gradient-to-b from-[#8A7BF5] to-[#715FE8] text-white border-[#A598FA] border-b-[#4F3EC4] keycap-dark dark:from-[#A78BFA] dark:to-[#7C3AED] dark:border-[#C4B5FD] dark:border-b-[#4C1D95] dark:keycap-light'
          }`}
        >
          ALPHA
        </button>
        <button
          type="button"
          onClick={() => onMoveCursor('left')}
          aria-label="Cursor left"
          className="h-8 sm:h-9 rounded-lg bg-[#1B1F29] text-white border border-[#2E3444] border-b-[2.5px] border-b-[#0D1016] keycap-dark dark:bg-gradient-to-b dark:from-[#E2E8F0] dark:to-[#C4D0E2] dark:text-slate-900 dark:border-[#F1F5F9] dark:border-b-[#7A8BA3] dark:keycap-light flex items-center justify-center cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onMoveCursor('right')}
          aria-label="Cursor right"
          className="h-8 sm:h-9 rounded-lg bg-[#1B1F29] text-white border border-[#2E3444] border-b-[2.5px] border-b-[#0D1016] keycap-dark dark:bg-gradient-to-b dark:from-[#E2E8F0] dark:to-[#C4D0E2] dark:text-slate-900 dark:border-[#F1F5F9] dark:border-b-[#7A8BA3] dark:keycap-light flex items-center justify-center cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onEvaluate}
          className="h-8 sm:h-9 rounded-lg bg-gradient-to-b from-[#6F63F6] to-[#5648EB] dark:from-[#818CF8] dark:to-[#4F46E5] text-white border border-[#847AF8] dark:border-[#A5B4FC] border-b-[2.5px] border-b-[#3C30B8] dark:border-b-[#312E81] font-mono text-sm font-bold keycap-dark dark:keycap-light cursor-pointer"
        >
          =
        </button>
        <button
          type="button"
          onClick={onSwitchToFirstPage}
          className="h-8 sm:h-9 rounded-lg bg-gradient-to-b from-cyan-500 to-cyan-600 dark:from-[#E0F2FE] dark:to-[#BAE6FD] text-white dark:text-slate-900 border border-cyan-400 dark:border-white border-b-[2.5px] border-b-cyan-800 dark:border-b-[#0284C7] text-xs font-bold italic hover:brightness-105 keycap-dark dark:keycap-light cursor-pointer"
        >
          1st
        </button>
      </div>

      {/* Rows 1-4 */}
      <div className="grid grid-cols-6 gap-1.5">{row1.map((k) => renderKey(k, false, false))}</div>
      <div className="grid grid-cols-6 gap-1.5">{row2.map((k) => renderKey(k))}</div>
      <div className="grid grid-cols-6 gap-1.5">{row3.map((k) => renderKey(k))}</div>
      <div className="grid grid-cols-6 gap-1.5">{row4.map((k) => renderKey(k))}</div>

      {/* Row 5: Search Bar | Backspace | CLR */}
      <div className="grid grid-cols-6 gap-1.5 pt-0.5">
        <div className="col-span-4 relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search functions..."
            className="w-full h-9 rounded-lg border border-[#2E3444] dark:border-slate-300 bg-[#1B1F29] dark:bg-gradient-to-b dark:from-white dark:to-[#E2E8F0] pl-8 pr-2 text-xs font-mono text-white dark:text-slate-900 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <button
          type="button"
          onClick={onBackspace}
          aria-label="Backspace"
          className="h-9 rounded-lg bg-gradient-to-b from-[#F49D4E] to-[#EA8C3A] dark:from-[#FDBA74] dark:to-[#EA580C] text-slate-950 border border-[#d67a2e] dark:border-[#FED7AA] border-b-[3px] border-b-[#b8631d] dark:border-b-[#9A3412] flex items-center justify-center keycap-dark dark:keycap-light cursor-pointer"
        >
          <Delete className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onClear}
          className="h-9 rounded-lg bg-gradient-to-b from-[#F49D4E] to-[#EA8C3A] dark:from-[#FDBA74] dark:to-[#EA580C] text-slate-950 border border-[#d67a2e] dark:border-[#FED7AA] border-b-[3px] border-b-[#b8631d] dark:border-b-[#9A3412] font-mono text-xs font-bold keycap-dark dark:keycap-light cursor-pointer"
        >
          CLR
        </button>
      </div>

      {/* Rows 6-8: 4-Column Category Drawers */}
      <div className="flex flex-col gap-1">
        {catRows.map((row, idx) => (
          <div key={idx} className="grid grid-cols-4 gap-1.5">
            {row.map((k) => renderKey(k, true))}
          </div>
        ))}
      </div>
    </div>
  );
};
