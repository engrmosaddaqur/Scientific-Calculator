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
                ? 'bg-gradient-to-b from-[#F49D4E] to-[#EA8C3A] text-slate-950 border border-[#d67a2e] border-b-[#b86722] keycap-dark dark:keycap-light'
                : k.variant === 'equals'
                  ? 'bg-gradient-to-b from-[#6F63F6] to-[#5648EB] dark:from-[#818CF8] dark:to-[#4F46E5] text-white border border-indigo-400 border-b-indigo-800 keycap-dark dark:keycap-light'
                  : k.variant === 'num'
                    ? 'bg-[#242936] dark:bg-gradient-to-b dark:from-white dark:via-[#F1F5F9] dark:to-[#DCE4F0] text-white dark:text-slate-950 border border-[#373E50] dark:border-white/90 border-b-[#11141B] dark:border-b-[#8A9BB3] keycap-dark dark:keycap-light'
                    : 'bg-[#1B1F29] dark:bg-gradient-to-b dark:from-[#E2E8F0] dark:to-[#C4D0E2] text-white dark:text-slate-900 border border-[#2E3444] dark:border-[#F1F5F9] border-b-[#0D1016] dark:border-b-[#7A8BA3] keycap-dark dark:keycap-light'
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
            ? 'text-[#B45309] dark:text-[#FDE047] font-bold opacity-100'
            : alphaActive
              ? 'opacity-35 text-[#D97706] dark:text-[#FACC15]'
              : 'text-[#D97706] dark:text-[#FACC15]'
        }`}
      >
        {k.shiftLabel || ''}
      </span>
      <span
        className={`truncate transition-opacity ${
          alphaActive && k.onAlpha
            ? 'text-[#5B21B6] dark:text-[#C4B5FD] font-bold opacity-100'
            : shiftActive
              ? 'opacity-35 text-[#6D28D9] dark:text-[#A5B4FC]'
              : 'text-[#6D28D9] dark:text-[#A5B4FC]'
        }`}
      >
        {k.alphaLabel || ''}
      </span>
    </div>
  );

  const isOperatorKey = (id: string) => ['mul', 'div', 'add', 'sub', 'exp', 'ans'].includes(id);

  const renderKeyCap = (k: SciKeyDef, tall = false) => {
    const labelText = secondActive && k.secondLabel ? k.secondLabel : k.primary;
    const isShiftHighlighted = shiftActive && !!k.onShift;
    const isAlphaHighlighted = alphaActive && !!k.onAlpha;
    const isSecondHighlighted = secondActive && !!k.onSecond;

    // Light mode: matches uploaded screenshot (crisp dark anodized keycaps on white chassis)
    // Dark mode: opposite with attractive sculpted Pearl-Titanium & Cool-Platinum 3D keycaps
    let colorClass = isOperatorKey(k.id)
      ? 'bg-[#1B1F29] text-white border border-[#2E3444] border-b-[2.5px] border-b-[#0D1016] hover:bg-[#252B38] keycap-dark dark:bg-gradient-to-b dark:from-[#E8ECFA] dark:to-[#CBD3EE] dark:text-[#1E1B4B] dark:border-[#EEF2FF] dark:border-b-[3px] dark:border-b-[#7985B2] dark:hover:from-[#F2F4FE] dark:hover:to-[#D8DFF6] dark:keycap-light'
      : 'bg-[#1B1F29] text-white border border-[#2E3444] border-b-[2.5px] border-b-[#0D1016] hover:bg-[#252B38] keycap-dark dark:bg-gradient-to-b dark:from-[#E2E8F0] dark:to-[#C4D0E2] dark:text-slate-900 dark:border-[#F1F5F9] dark:border-b-[2.5px] dark:border-b-[#7A8BA3] dark:hover:from-[#ECF1F8] dark:hover:to-[#CFD9E8] dark:keycap-light';

    if (k.variant === 'num') {
      colorClass =
        'bg-[#242936] text-white border border-[#373E50] border-b-[3px] border-b-[#11141B] hover:bg-[#2E3546] keycap-dark dark:bg-gradient-to-b dark:from-white dark:via-[#F1F5F9] dark:to-[#DCE4F0] dark:text-slate-950 dark:border-white/90 dark:border-b-[3px] dark:border-b-[#8A9BB3] dark:hover:from-white dark:hover:to-[#E8EFF8] dark:keycap-light';
    } else if (k.variant === 'accent') {
      colorClass =
        'bg-gradient-to-b from-[#F49D4E] to-[#EA8C3A] text-slate-950 border border-[#d67a2e] border-b-[3px] border-b-[#b8631d] hover:brightness-105 keycap-dark dark:from-[#FDBA74] dark:to-[#EA580C] dark:border-[#FED7AA] dark:border-b-[#9A3412] dark:keycap-light';
    } else if (k.variant === 'equals') {
      colorClass =
        'bg-gradient-to-b from-[#6F63F6] to-[#5648EB] text-white border border-[#847AF8] border-b-[3px] border-b-[#3C30B8] hover:brightness-110 keycap-dark dark:from-[#818CF8] dark:to-[#4F46E5] dark:border-[#A5B4FC] dark:border-b-[#312E81] dark:keycap-light';
    }

    const modifierRing = isShiftHighlighted
      ? 'ring-2 ring-amber-400/80'
      : isAlphaHighlighted
        ? 'ring-2 ring-indigo-400/80'
        : isSecondHighlighted
          ? 'ring-2 ring-cyan-400/80'
          : '';

    return (
      <div key={k.id} className="flex flex-col">
        {renderSubLabels(k)}
        <button
          type="button"
          onClick={() => handleKeyPress(k)}
          className={`w-full ${tall ? 'h-9 sm:h-11' : 'h-7 sm:h-9'} rounded-lg font-mono ${
            k.variant === 'num' || k.variant === 'equals' ? 'text-base sm:text-lg font-bold' : 'text-[11px] sm:text-xs font-semibold'
          } flex items-center justify-center cursor-pointer select-none ${colorClass} ${modifierRing}`}
        >
          {k.id === 'del' ? <Delete className="w-4 h-4" /> : labelText}
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-1 sm:gap-1.5 select-none">
      {/* Control + Sculpted Chamfered D-Pad Header Row */}
      <div className="grid grid-cols-6 gap-1.5 items-stretch">
        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            onClick={onToggleShift}
            className={`h-9 rounded-lg text-xs font-bold tracking-wide border border-b-[2.5px] transition-all cursor-pointer ${
              shiftActive
                ? 'bg-gradient-to-b from-[#FDE047] to-[#F4C430] text-slate-950 border-amber-300 border-b-[#b58c0c] ring-2 ring-amber-300/80 shadow-md'
                : 'bg-gradient-to-b from-[#F7CA3E] to-[#E5B01F] text-slate-950 border-[#FAD961] border-b-[#ad820a] hover:brightness-105 keycap-dark dark:from-[#FDE047] dark:to-[#F59E0B] dark:border-[#FEF08A] dark:border-b-[#B45309] dark:keycap-light'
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
            className={`h-9 rounded-lg text-xs font-bold tracking-wide border border-b-[2.5px] transition-all cursor-pointer ${
              alphaActive
                ? 'bg-gradient-to-b from-[#9D8DF8] to-[#7A6AF0] text-white border-indigo-300 border-b-[#5b4bc4] ring-2 ring-indigo-300/80 shadow-md'
                : 'bg-gradient-to-b from-[#8A7BF5] to-[#715FE8] text-white border-[#A598FA] border-b-[#4F3EC4] hover:brightness-105 keycap-dark dark:from-[#A78BFA] dark:to-[#7C3AED] dark:border-[#C4B5FD] dark:border-b-[#4C1D95] dark:keycap-light'
            }`}
          >
            ALPHA
          </button>
          {renderKeyCap(sciRowTopLeft[1])}
        </div>

        {/* Sculpted Chamfered 4-way Directional Pad (Light: dark charcoal; Dark: brushed platinum-silver) */}
        <div className="col-span-2 flex items-center justify-center px-0.5">
          <div className="w-full h-full min-h-[70px] sm:min-h-[80px] rounded-[20px] bg-gradient-to-b from-[#252A36] to-[#171B24] dark:from-[#EDF2F7] dark:to-[#CBD5E1] border border-[#343B4C] dark:border-slate-300 grid grid-cols-3 grid-rows-3 p-1 shadow-md">
            <div />
            <button
              type="button"
              aria-label="Cursor up"
              onClick={() => onMoveCursor('up')}
              className="flex items-center justify-center rounded-t-lg hover:bg-white/10 dark:hover:bg-black/10 text-slate-100 dark:text-slate-900 cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Cursor left"
              onClick={() => onMoveCursor('left')}
              className="flex items-center justify-center rounded-l-lg hover:bg-white/10 dark:hover:bg-black/10 text-slate-100 dark:text-slate-900 cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Execute"
              onClick={onEvaluate}
              className="flex items-center justify-center rounded-full bg-[#101319] dark:bg-[#1E2536] border border-[#3C4559] dark:border-slate-500 hover:bg-indigo-600 hover:border-indigo-400 text-[10px] font-bold text-white cursor-pointer shadow-xs transition-colors"
            >
              OK
            </button>
            <button
              type="button"
              aria-label="Cursor right"
              onClick={() => onMoveCursor('right')}
              className="flex items-center justify-center rounded-r-lg hover:bg-white/10 dark:hover:bg-black/10 text-slate-100 dark:text-slate-900 cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Cursor down"
              onClick={() => onMoveCursor('down')}
              className="flex items-center justify-center rounded-b-lg hover:bg-white/10 dark:hover:bg-black/10 text-slate-100 dark:text-slate-900 cursor-pointer active:scale-90 transition-transform"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            onClick={() => onNavigateModule('cas')}
            className="h-8 rounded-lg text-xs font-bold tracking-wide bg-[#1B1F29] text-white border border-[#2E3444] border-b-[2.5px] border-b-[#0D1016] hover:bg-[#252B38] keycap-dark dark:bg-gradient-to-b dark:from-[#E2E8F0] dark:to-[#C4D0E2] dark:text-slate-900 dark:border-[#F1F5F9] dark:border-b-[#7A8BA3] dark:hover:from-[#ECF1F8] dark:hover:to-[#CFD9E8] dark:keycap-light cursor-pointer"
          >
            MODE
          </button>
          {renderKeyCap(sciRowTopRight[0])}
        </div>

        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            onClick={onToggleSecond}
            title="Switch to 2nd Page (CAS, Algebra, Matrix & Categories)"
            className={`h-8 rounded-lg text-xs font-bold italic border border-b-[2.5px] transition-all cursor-pointer ${
              secondActive
                ? 'bg-cyan-600 text-white border-cyan-400 border-b-cyan-800 ring-2 ring-cyan-300/80'
                : 'bg-[#1B1F29] text-white border-[#2E3444] border-b-[#0D1016] hover:bg-cyan-700 keycap-dark dark:bg-gradient-to-b dark:from-[#E0F2FE] dark:to-[#BAE6FD] dark:text-slate-900 dark:border-white dark:border-b-[#0284C7] dark:hover:from-[#F0F9FF] dark:hover:to-[#D0ECFD] dark:keycap-light'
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
      <div className="mt-0.5 pt-1.5 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col gap-1 sm:gap-1.5">
        {lowerRows.map((row, rIdx) => (
          <div key={rIdx} className="grid grid-cols-5 gap-1.5">
            {row.map((k) => renderKeyCap(k, true))}
          </div>
        ))}
      </div>
    </div>
  );
};
