import React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Delete } from 'lucide-react';
import { ModuleId } from '../types/calculator';

interface ScientificKeypadProps {
  standardOnly?: boolean;
  shiftActive: boolean;
  alphaActive: boolean;
  secondActive: boolean;
  hypActive: boolean;
  onToggleShift: () => void;
  onToggleAlpha: () => void;
  onToggleSecond: () => void;
  onToggleHyp: () => void;
  onInsert: (token: string, cursorOffsetBack?: number) => void;
  onBackspace: () => void;
  onClear: () => void;
  onAllClear: () => void;
  onEvaluate: () => void;
  onMoveCursor: (dir: 'left' | 'right' | 'up' | 'down') => void;
  onToggleSD: () => void;
  onToggleEng: () => void;
  onToggleDMS: () => void;
  onMemoryAdd: () => void;
  onMemorySub: () => void;
  onStoTrigger: () => void;
  onRclTrigger: () => void;
  onCopyResult: () => void;
  onPasteInput: () => void;
  onNavigateModule: (mod: ModuleId) => void;
  onCycleAngle: () => void;
  onFactorInteger: () => void;
}

interface SciKeyDef {
  id: string;
  primary: string;
  shiftLabel?: string;
  alphaLabel?: string;
  secondLabel?: string;
  variant?: 'default' | 'num' | 'accent' | 'equals';
  onPress: () => void;
  onShift?: () => void;
  onAlpha?: () => void;
  onSecond?: () => void;
}

export const ScientificKeypad: React.FC<ScientificKeypadProps> = ({
  standardOnly = false,
  shiftActive,
  alphaActive,
  secondActive,
  hypActive,
  onToggleShift,
  onToggleAlpha,
  onToggleSecond,
  onToggleHyp,
  onInsert,
  onBackspace,
  onClear,
  onAllClear,
  onEvaluate,
  onMoveCursor,
  onToggleSD,
  onToggleEng,
  onToggleDMS,
  onMemoryAdd,
  onMemorySub,
  onStoTrigger,
  onRclTrigger,
  onCopyResult,
  onPasteInput,
  onNavigateModule,
  onCycleAngle,
  onFactorInteger,
}) => {
  if (standardOnly) {
    const stdKeys: { label: string; variant?: 'num' | 'accent' | 'equals' | 'default'; action: () => void }[] = [
      { label: 'MC', action: () => onMemorySub() },
      { label: 'MR', action: () => onRclTrigger() },
      { label: 'M+', action: () => onMemoryAdd() },
      { label: 'AC', variant: 'accent', action: onAllClear },
      { label: '(', action: () => onInsert('(') },
      { label: ')', action: () => onInsert(')') },
      { label: '%', action: () => onInsert('%') },
      { label: '÷', action: () => onInsert('÷') },
      { label: '7', variant: 'num', action: () => onInsert('7') },
      { label: '8', variant: 'num', action: () => onInsert('8') },
      { label: '9', variant: 'num', action: () => onInsert('9') },
      { label: '×', action: () => onInsert('×') },
      { label: '4', variant: 'num', action: () => onInsert('4') },
      { label: '5', variant: 'num', action: () => onInsert('5') },
      { label: '6', variant: 'num', action: () => onInsert('6') },
      { label: '−', action: () => onInsert('-') },
      { label: '1', variant: 'num', action: () => onInsert('1') },
      { label: '2', variant: 'num', action: () => onInsert('2') },
      { label: '3', variant: 'num', action: () => onInsert('3') },
      { label: '+', action: () => onInsert('+') },
      { label: '0', variant: 'num', action: () => onInsert('0') },
      { label: '.', variant: 'num', action: () => onInsert('.') },
      { label: '⌫', variant: 'accent', action: onBackspace },
      { label: '=', variant: 'equals', action: onEvaluate },
    ];

    return (
      <div className="grid grid-cols-4 gap-2 pt-2 select-none">
        {stdKeys.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={k.action}
            className={`min-h-[54px] rounded-xl font-mono text-lg font-bold border-b-[3px] cursor-pointer ${
              k.variant === 'accent'
                ? 'bg-[#EA8C3A] text-slate-950 border-b-[#b86722] hover:bg-[#f1994c] keycap-dark'
                : k.variant === 'equals'
                  ? 'bg-indigo-600 text-white border-b-indigo-800 hover:bg-indigo-500 keycap-dark'
                  : k.variant === 'num'
                    ? 'bg-white dark:bg-[#2B303D] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700/80 border-b-slate-300 dark:border-b-[#191c24] keycap-light dark:keycap-dark'
                    : 'bg-slate-100 dark:bg-[#1E222C] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 border-b-slate-300 dark:border-b-[#11141a] keycap-light dark:keycap-dark'
            }`}
          >
            {k.label}
          </button>
        ))}
      </div>
    );
  }

  const handleKeyPress = (k: SciKeyDef) => {
    if (shiftActive && k.onShift) {
      k.onShift();
      return;
    }
    if (alphaActive && k.onAlpha) {
      k.onAlpha();
      return;
    }
    if (secondActive && k.onSecond) {
      k.onSecond();
      return;
    }
    k.onPress();
  };

  const sciRowTopLeft: SciKeyDef[] = [
    {
      id: 'calc',
      primary: 'CALC',
      shiftLabel: 'SOLVE',
      alphaLabel: '=',
      onPress: onEvaluate,
      onShift: () => onNavigateModule('solver'),
      onAlpha: () => onInsert('='),
    },
    {
      id: 'int',
      primary: '∫dx',
      shiftLabel: 'd/dx',
      alphaLabel: ';',
      onPress: () => onInsert('∫(,x,0,1)', 7),
      onShift: () => onInsert('diff(,x,1)', 5),
      onAlpha: () => onInsert(','),
    },
  ];

  const sciRowTopRight: SciKeyDef[] = [
    {
      id: 'inv',
      primary: 'x⁻¹',
      shiftLabel: 'x!',
      alphaLabel: 'mod',
      onPress: () => onInsert('⁻¹'),
      onShift: () => onInsert('!'),
      onAlpha: () => onInsert(' mod '),
    },
    {
      id: 'logxy',
      primary: 'Logₓy',
      shiftLabel: 'Σ',
      alphaLabel: 'Π',
      onPress: () => onInsert('logBase(,)', 2),
      onShift: () => onInsert('Σ(,x,1,5)', 7),
      onAlpha: () => onInsert('Π(,x,1,5)', 7),
    },
  ];

  const sciRows: SciKeyDef[][] = [
    [
      {
        id: 'frac',
        primary: 'x/y',
        shiftLabel: 'x y/z',
        alphaLabel: '÷R',
        onPress: () => onInsert('/'),
        onShift: onToggleSD,
        onAlpha: () => onInsert(' mod '),
      },
      {
        id: 'sqrt',
        primary: '√x',
        shiftLabel: '³√x',
        alphaLabel: 'mod',
        onPress: () => onInsert('√(', 0),
        onShift: () => onInsert('³√(', 0),
        onAlpha: () => onInsert('mod(,)', 2),
      },
      {
        id: 'sq',
        primary: 'x²',
        shiftLabel: 'x³',
        alphaLabel: 'Ceil',
        onPress: () => onInsert('²'),
        onShift: () => onInsert('³'),
        onAlpha: () => onInsert('ceil(', 0),
      },
      {
        id: 'pow',
        primary: 'xʸ',
        shiftLabel: 'ⁿ√x',
        alphaLabel: 'Floor',
        onPress: () => onInsert('^'),
        onShift: () => onInsert('nroot(,)', 2),
        onAlpha: () => onInsert('floor(', 0),
      },
      {
        id: 'log',
        primary: 'Log',
        shiftLabel: '10ˣ',
        alphaLabel: 'Abs',
        onPress: () => onInsert('log(', 0),
        onShift: () => onInsert('10^('),
        onAlpha: () => onInsert('abs(', 0),
      },
      {
        id: 'ln',
        primary: 'Ln',
        shiftLabel: 'eˣ',
        alphaLabel: 't',
        onPress: () => onInsert('ln(', 0),
        onShift: () => onInsert('e^('),
        onAlpha: () => onInsert('t'),
      },
    ],
    [
      {
        id: 'neg',
        primary: '(−)',
        shiftLabel: '∠',
        alphaLabel: 'a',
        onPress: () => onInsert('-'),
        onShift: () => onInsert('Pol(,)', 2),
        onAlpha: () => onInsert('a'),
      },
      {
        id: 'dms',
        primary: '° ′ ″',
        shiftLabel: 'FACT',
        alphaLabel: 'b',
        onPress: onToggleDMS,
        onShift: onFactorInteger,
        onAlpha: () => onInsert('b'),
      },
      {
        id: 'hyp',
        primary: 'hyp',
        shiftLabel: '|x|',
        alphaLabel: 'c',
        onPress: onToggleHyp,
        onShift: () => onInsert('abs(', 0),
        onAlpha: () => onInsert('c'),
      },
      {
        id: 'sin',
        primary: hypActive ? 'Sinh' : 'Sin',
        shiftLabel: hypActive ? 'Sinh⁻¹' : 'Sin⁻¹',
        alphaLabel: 'd',
        secondLabel: 'Csc',
        onPress: () => onInsert(hypActive ? 'sinh(' : 'Sin('),
        onShift: () => onInsert(hypActive ? 'asinh(' : 'Sin⁻¹('),
        onAlpha: () => onInsert('d'),
        onSecond: () => onInsert('Csc('),
      },
      {
        id: 'cos',
        primary: hypActive ? 'Cosh' : 'Cos',
        shiftLabel: hypActive ? 'Cosh⁻¹' : 'Cos⁻¹',
        alphaLabel: 'e',
        secondLabel: 'Sec',
        onPress: () => onInsert(hypActive ? 'cosh(' : 'Cos('),
        onShift: () => onInsert(hypActive ? 'acosh(' : 'Cos⁻¹('),
        onAlpha: () => onInsert('e'),
        onSecond: () => onInsert('Sec('),
      },
      {
        id: 'tan',
        primary: hypActive ? 'Tanh' : 'Tan',
        shiftLabel: hypActive ? 'Tanh⁻¹' : 'Tan⁻¹',
        alphaLabel: 'f',
        secondLabel: 'Cot',
        onPress: () => onInsert(hypActive ? 'tanh(' : 'Tan('),
        onShift: () => onInsert(hypActive ? 'atanh(' : 'Tan⁻¹('),
        onAlpha: () => onInsert('f'),
        onSecond: () => onInsert('Cot('),
      },
    ],
    [
      {
        id: 'rcl',
        primary: 'RCL',
        shiftLabel: 'STO',
        alphaLabel: 'DRG',
        onPress: onRclTrigger,
        onShift: onStoTrigger,
        onAlpha: onCycleAngle,
      },
      {
        id: 'eng',
        primary: 'ENG',
        shiftLabel: 'i',
        alphaLabel: 'Cot',
        onPress: onToggleEng,
        onShift: () => onInsert('i'),
        onAlpha: () => onInsert('Cot('),
      },
      {
        id: 'lparen',
        primary: '(',
        shiftLabel: '%',
        alphaLabel: 'Cot⁻¹',
        onPress: () => onInsert('('),
        onShift: () => onInsert('%'),
        onAlpha: () => onInsert('acot('),
      },
      {
        id: 'rparen',
        primary: ')',
        shiftLabel: ',',
        alphaLabel: 'x',
        onPress: () => onInsert(')'),
        onShift: () => onInsert(','),
        onAlpha: () => onInsert('x'),
      },
      {
        id: 'sd',
        primary: 'S⇄D',
        shiftLabel: 'a b/c',
        alphaLabel: 'y',
        onPress: onToggleSD,
        onShift: onToggleSD,
        onAlpha: () => onInsert('y'),
      },
      {
        id: 'mplus',
        primary: 'M+',
        shiftLabel: 'M−',
        alphaLabel: 'm',
        onPress: onMemoryAdd,
        onShift: onMemorySub,
        onAlpha: () => onInsert('m'),
      },
    ],
  ];

  const lowerRows: SciKeyDef[][] = [
    [
      {
        id: 'n7',
        primary: '7',
        shiftLabel: 'CONST',
        variant: 'num',
        onPress: () => onInsert('7'),
        onShift: () => onNavigateModule('constants'),
      },
      {
        id: 'n8',
        primary: '8',
        shiftLabel: 'CONV',
        alphaLabel: 'SI',
        variant: 'num',
        onPress: () => onInsert('8'),
        onShift: () => onNavigateModule('converter'),
        onAlpha: () => onNavigateModule('converter'),
      },
      {
        id: 'n9',
        primary: '9',
        shiftLabel: 'Limit',
        alphaLabel: '∞',
        variant: 'num',
        onPress: () => onInsert('9'),
        onShift: () => onNavigateModule('calculus'),
        onAlpha: () => onInsert('∞'),
      },
      {
        id: 'del',
        primary: '⌫',
        shiftLabel: 'CLR',
        variant: 'accent',
        onPress: onBackspace,
        onShift: onClear,
      },
      {
        id: 'ac',
        primary: 'AC',
        shiftLabel: 'CLR ALL',
        variant: 'accent',
        onPress: onAllClear,
        onShift: onAllClear,
      },
    ],
    [
      {
        id: 'n4',
        primary: '4',
        shiftLabel: 'MATRIX',
        variant: 'num',
        onPress: () => onInsert('4'),
        onShift: () => onNavigateModule('matrix'),
      },
      {
        id: 'n5',
        primary: '5',
        shiftLabel: 'VECTOR',
        variant: 'num',
        onPress: () => onInsert('5'),
        onShift: () => onNavigateModule('vector'),
      },
      {
        id: 'n6',
        primary: '6',
        shiftLabel: 'CAS',
        alphaLabel: 'GRAPH',
        variant: 'num',
        onPress: () => onInsert('6'),
        onShift: () => onNavigateModule('cas'),
        onAlpha: () => onNavigateModule('graphing'),
      },
      {
        id: 'mul',
        primary: '×',
        shiftLabel: 'nPr',
        alphaLabel: 'GCD',
        onPress: () => onInsert('×'),
        onShift: () => onInsert('P'),
        onAlpha: () => onInsert('gcd(,)', 2),
      },
      {
        id: 'div',
        primary: '÷',
        shiftLabel: 'nCr',
        alphaLabel: 'LCM',
        onPress: () => onInsert('÷'),
        onShift: () => onInsert('C'),
        onAlpha: () => onInsert('lcm(,)', 2),
      },
    ],
    [
      {
        id: 'n1',
        primary: '1',
        shiftLabel: 'STAT',
        variant: 'num',
        onPress: () => onInsert('1'),
        onShift: () => onNavigateModule('statistics'),
      },
      {
        id: 'n2',
        primary: '2',
        shiftLabel: 'CMPLX',
        variant: 'num',
        onPress: () => onInsert('2'),
        onShift: () => onNavigateModule('complex'),
      },
      {
        id: 'n3',
        primary: '3',
        shiftLabel: 'NUM',
        variant: 'num',
        onPress: () => onInsert('3'),
        onShift: () => onNavigateModule('numerical'),
      },
      {
        id: 'add',
        primary: '+',
        shiftLabel: 'Pol',
        alphaLabel: 'Ceil',
        onPress: () => onInsert('+'),
        onShift: () => onInsert('pol(,)', 2),
        onAlpha: () => onInsert('ceil(', 0),
      },
      {
        id: 'sub',
        primary: '−',
        shiftLabel: 'Rec',
        alphaLabel: 'Floor',
        onPress: () => onInsert('-'),
        onShift: () => onInsert('rec(,)', 2),
        onAlpha: () => onInsert('floor(', 0),
      },
    ],
    [
      {
        id: 'n0',
        primary: '0',
        shiftLabel: 'COPY',
        alphaLabel: 'PASTE',
        variant: 'num',
        onPress: () => onInsert('0'),
        onShift: onCopyResult,
        onAlpha: onPasteInput,
      },
      {
        id: 'dot',
        primary: '.',
        shiftLabel: 'Ran#',
        alphaLabel: 'RanInt',
        variant: 'num',
        onPress: () => onInsert('.'),
        onShift: () => onInsert('ran()'),
        onAlpha: () => onInsert('ranInt(1,100)'),
      },
      {
        id: 'exp',
        primary: 'Exp',
        shiftLabel: 'π',
        alphaLabel: 'e',
        onPress: () => onInsert('×10^'),
        onShift: () => onInsert('π'),
        onAlpha: () => onInsert('e'),
      },
      {
        id: 'ans',
        primary: 'Ans',
        shiftLabel: 'PreAns',
        alphaLabel: 'phi',
        onPress: () => onInsert('Ans'),
        onShift: () => onInsert('PreAns'),
        onAlpha: () => onInsert('phi'),
      },
      {
        id: 'eq',
        primary: '=',
        shiftLabel: 'History',
        variant: 'equals',
        onPress: onEvaluate,
        onShift: () => onNavigateModule('history'),
      },
    ],
  ];

  const renderSubLabels = (k: SciKeyDef) => (
    <div className="flex items-center justify-between gap-1 px-0.5 text-[10px] leading-none font-semibold tracking-tight mb-0.5 h-3.5 select-none">
      <span
        className={`truncate transition-opacity ${
          shiftActive && k.onShift
            ? 'text-amber-500 dark:text-[#F4C430] font-bold opacity-100'
            : alphaActive
              ? 'opacity-35 text-amber-500/70 dark:text-[#F4C430]/70'
              : 'text-amber-600 dark:text-[#F4C430]'
        }`}
      >
        {k.shiftLabel || ''}
      </span>
      <span
        className={`truncate transition-opacity ${
          alphaActive && k.onAlpha
            ? 'text-indigo-500 dark:text-[#A799FF] font-bold opacity-100'
            : shiftActive
              ? 'opacity-35 text-indigo-500/70 dark:text-[#9E8CFC]/70'
              : 'text-indigo-600 dark:text-[#9E8CFC]'
        }`}
      >
        {k.alphaLabel || ''}
      </span>
    </div>
  );

  const renderKeyCap = (k: SciKeyDef, tall = false) => {
    const labelText = secondActive && k.secondLabel ? k.secondLabel : k.primary;
    const isShiftHighlighted = shiftActive && !!k.onShift;
    const isAlphaHighlighted = alphaActive && !!k.onAlpha;
    const isSecondHighlighted = secondActive && !!k.onSecond;

    let colorClass =
      'bg-slate-100 dark:bg-[#222631] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 border-b-[2.5px] border-b-slate-300 dark:border-b-[#12151c] hover:bg-slate-200/80 dark:hover:bg-[#2b303e] keycap-light dark:keycap-dark';

    if (k.variant === 'num') {
      colorClass =
        'bg-white dark:bg-[#2E3340] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700/80 border-b-[3px] border-b-slate-300 dark:border-b-[#171a22] hover:bg-slate-50 dark:hover:bg-[#373d4c] keycap-light dark:keycap-dark';
    } else if (k.variant === 'accent') {
      colorClass =
        'bg-[#EA8C3A] text-slate-950 border border-[#d67a2e] border-b-[3px] border-b-[#b8631d] hover:bg-[#f19b4d] keycap-light dark:keycap-dark';
    } else if (k.variant === 'equals') {
      colorClass =
        'bg-indigo-600 text-white border border-indigo-500 border-b-[3px] border-b-indigo-800 hover:bg-indigo-500 keycap-dark';
    }

    const modifierRing = isShiftHighlighted
      ? 'ring-1 ring-amber-400/70'
      : isAlphaHighlighted
        ? 'ring-1 ring-indigo-400/70'
        : isSecondHighlighted
          ? 'ring-1 ring-cyan-400/70'
          : '';

    return (
      <div key={k.id} className="flex flex-col">
        {renderSubLabels(k)}
        <button
          type="button"
          onClick={() => handleKeyPress(k)}
          className={`w-full ${tall ? 'h-11 sm:h-12' : 'h-9 sm:h-10'} rounded-lg font-mono ${
            k.variant === 'num' || k.variant === 'equals' ? 'text-base sm:text-lg font-bold' : 'text-xs sm:text-[13px] font-semibold'
          } flex items-center justify-center cursor-pointer select-none ${colorClass} ${modifierRing}`}
        >
          {k.id === 'del' ? <Delete className="w-4 h-4" /> : labelText}
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-1.5 select-none">
      {/* Control + Sculpted Chamfered D-Pad Header Row */}
      <div className="grid grid-cols-6 gap-1.5 items-stretch">
        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            onClick={onToggleShift}
            className={`h-9 rounded-lg text-xs font-bold tracking-wide border-b-[2.5px] transition-all cursor-pointer ${
              shiftActive
                ? 'bg-[#F4C430] text-slate-950 border-b-[#b58c0c] ring-2 ring-amber-300/80 shadow-md'
                : 'bg-[#E5B01F] text-slate-950 border-b-[#ad820a] hover:bg-[#f0be2d] keycap-dark'
            }`}
          >
            SHIFT
          </button>
          {renderKeyCap(sciRowTopLeft[0])}
        </div>

        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            onClick={onToggleAlpha}
            className={`h-9 rounded-lg text-xs font-bold tracking-wide border-b-[2.5px] transition-all cursor-pointer ${
              alphaActive
                ? 'bg-[#8B7CF6] text-white border-b-[#5b4bc4] ring-2 ring-indigo-300/80 shadow-md'
                : 'bg-[#7A6AF0] text-white border-b-[#5444bd] hover:bg-[#8a7bf5] keycap-dark'
            }`}
          >
            ALPHA
          </button>
          {renderKeyCap(sciRowTopLeft[1])}
        </div>

        {/* Sculpted Chamfered 4-way Directional Pad */}
        <div className="col-span-2 flex items-center justify-center px-0.5">
          <div className="w-full h-full min-h-[84px] rounded-[22px] bg-gradient-to-b from-slate-200 to-slate-300 dark:from-[#2b303c] dark:to-[#1e222b] border border-slate-300 dark:border-slate-700/90 grid grid-cols-3 grid-rows-3 p-1.5 shadow-inner">
            <div />
            <button
              type="button"
              aria-label="Cursor up"
              onClick={() => onMoveCursor('up')}
              className="flex items-center justify-center rounded-t-lg hover:bg-black/10 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Cursor left"
              onClick={() => onMoveCursor('left')}
              className="flex items-center justify-center rounded-l-lg hover:bg-black/10 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Execute"
              onClick={onEvaluate}
              className="flex items-center justify-center rounded-full bg-white dark:bg-[#14171f] border border-slate-300 dark:border-slate-700 hover:bg-indigo-600 hover:text-white hover:border-indigo-500 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer shadow-xs transition-colors"
            >
              OK
            </button>
            <button
              type="button"
              aria-label="Cursor right"
              onClick={() => onMoveCursor('right')}
              className="flex items-center justify-center rounded-r-lg hover:bg-black/10 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Cursor down"
              onClick={() => onMoveCursor('down')}
              className="flex items-center justify-center rounded-b-lg hover:bg-black/10 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <div />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            onClick={() => onNavigateModule('cas')}
            className="h-9 rounded-lg text-xs font-bold tracking-wide bg-slate-200 dark:bg-[#2A2F3B] text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 border-b-[2.5px] border-b-slate-400 dark:border-b-[#151820] hover:bg-slate-300 dark:hover:bg-[#353b4a] keycap-light dark:keycap-dark cursor-pointer"
          >
            MODE
          </button>
          {renderKeyCap(sciRowTopRight[0])}
        </div>

        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            onClick={onToggleSecond}
            className={`h-9 rounded-lg text-xs font-bold italic border-b-[2.5px] transition-all cursor-pointer ${
              secondActive
                ? 'bg-cyan-600 text-white border-b-cyan-800 ring-2 ring-cyan-300/80'
                : 'bg-slate-200 dark:bg-[#2A2F3B] text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 border-b-slate-400 dark:border-b-[#151820] hover:bg-slate-300 dark:hover:bg-[#353b4a] keycap-light dark:keycap-dark'
            }`}
          >
            2nd
          </button>
          {renderKeyCap(sciRowTopRight[1])}
        </div>
      </div>

      {/* Scientific 6-Column Rows */}
      {sciRows.map((row, rIdx) => (
        <div key={rIdx} className="grid grid-cols-6 gap-1.5">
          {row.map((k) => renderKeyCap(k))}
        </div>
      ))}

      {/* Lower 5-Column Numeric & Core Operations Deck */}
      <div className="mt-1 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col gap-1.5">
        {lowerRows.map((row, rIdx) => (
          <div key={rIdx} className="grid grid-cols-5 gap-1.5">
            {row.map((k) => renderKeyCap(k, true))}
          </div>
        ))}
      </div>
    </div>
  );
};
