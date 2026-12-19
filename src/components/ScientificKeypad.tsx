import React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Delete } from 'lucide-react';
import { ModuleId } from '../types/calculator';
import { instantTapProps } from '../utils/instantTap';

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
  onInsert: (
    token: string,
    cursorOffsetBack?: number,
    options?: { wrapPrecedingOperand?: boolean; noContinue?: boolean }
  ) => void;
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
  onMemoryClear?: () => void;
  onStoTrigger: () => void;
  onRclTrigger: () => void;
  onCopyResult: () => void;
  onPasteInput: () => void;
  onNavigateModule: (mod: ModuleId) => void;
  onCycleAngle: () => void;
  onFactorInteger: () => void;
  onToggleSign?: () => void;
  hasMemory?: boolean;
}

interface SciKeyDef {
  id: string;
  primary: string;
  primaryNode?: React.ReactNode;
  shiftLabel?: string;
  alphaLabel?: string;
  secondLabel?: string;
  variant?: 'default' | 'num' | 'accent' | 'equals';
  onPress: () => void;
  onShift?: () => void;
  onAlpha?: () => void;
  onSecond?: () => void;
}

export const ScientificKeypad: React.FC<ScientificKeypadProps> = React.memo(({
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
  onMemoryClear,
  onStoTrigger,
  onRclTrigger,
  onCopyResult,
  onPasteInput,
  onNavigateModule,
  onCycleAngle,
  onFactorInteger,
  onToggleSign,
  hasMemory = false,
}) => {
  if (standardOnly) {
    const memKeys: { label: string; title: string; active?: boolean; action: () => void }[] = [
      { label: 'MC', title: 'Clear Memory (M = 0)', active: hasMemory, action: () => (onMemoryClear ? onMemoryClear() : onMemorySub()) },
      { label: 'MR', title: 'Recall Memory (M)', active: hasMemory, action: () => (hasMemory ? onInsert('m') : onRclTrigger()) },
      { label: 'M−', title: 'Subtract from Memory (M−)', action: () => onMemorySub() },
      { label: 'M+', title: 'Add to Memory (M+)', action: () => onMemoryAdd() },
    ];

    const stdKeys: {
      id: string;
      label: React.ReactNode;
      title: string;
      ariaLabel: string;
      variant?: 'num' | 'accent' | 'op' | 'equals' | 'fn';
      action: () => void;
    }[] = [
      { id: 'ac', label: 'AC', title: 'All Clear (Esc)', ariaLabel: 'All Clear', variant: 'accent', action: onAllClear },
      { id: 'del', label: <Delete className="w-5 h-5" />, title: 'Backspace (DEL)', ariaLabel: 'Backspace', variant: 'accent', action: onBackspace },
      { id: 'pct', label: '%', title: 'Percent', ariaLabel: 'Percent', variant: 'fn', action: () => onInsert('%') },
      { id: 'div', label: '÷', title: 'Divide', ariaLabel: 'Divide', variant: 'op', action: () => onInsert('÷') },
      { id: '7', label: '7', title: '7', ariaLabel: '7', variant: 'num', action: () => onInsert('7') },
      { id: '8', label: '8', title: '8', ariaLabel: '8', variant: 'num', action: () => onInsert('8') },
      { id: '9', label: '9', title: '9', ariaLabel: '9', variant: 'num', action: () => onInsert('9') },
      { id: 'mul', label: '×', title: 'Multiply', ariaLabel: 'Multiply', variant: 'op', action: () => onInsert('×') },
      { id: '4', label: '4', title: '4', ariaLabel: '4', variant: 'num', action: () => onInsert('4') },
      { id: '5', label: '5', title: '5', ariaLabel: '5', variant: 'num', action: () => onInsert('5') },
      { id: '6', label: '6', title: '6', ariaLabel: '6', variant: 'num', action: () => onInsert('6') },
      { id: 'sub', label: '−', title: 'Subtract', ariaLabel: 'Subtract', variant: 'op', action: () => onInsert('-') },
      { id: '1', label: '1', title: '1', ariaLabel: '1', variant: 'num', action: () => onInsert('1') },
      { id: '2', label: '2', title: '2', ariaLabel: '2', variant: 'num', action: () => onInsert('2') },
      { id: '3', label: '3', title: '3', ariaLabel: '3', variant: 'num', action: () => onInsert('3') },
      { id: 'add', label: '+', title: 'Add', ariaLabel: 'Add', variant: 'op', action: () => onInsert('+') },
      { id: 'sign', label: '±', title: 'Toggle Plus / Minus', ariaLabel: 'Toggle sign', variant: 'fn', action: () => (onToggleSign ? onToggleSign() : onInsert('(-')) },
      { id: '0', label: '0', title: '0', ariaLabel: '0', variant: 'num', action: () => onInsert('0') },
      { id: 'dot', label: '.', title: 'Decimal point', ariaLabel: 'Decimal point', variant: 'num', action: () => onInsert('.') },
      { id: 'eq', label: '=', title: 'Calculate (Enter)', ariaLabel: 'Equals', variant: 'equals', action: onEvaluate },
    ];

    return (
      <div className="flex flex-col gap-2 pt-1 select-none">
        {/* Compact Memory Row */}
        <div className="grid grid-cols-4 gap-2">
          {memKeys.map((k) => (
            <button
              key={k.label}
              type="button"
              title={k.title}
              aria-label={k.title}
              {...instantTapProps(k.action)}
              className={`h-9 sm:h-10 rounded-xl font-mono text-xs sm:text-sm font-bold border border-b-[2.5px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 flex items-center justify-center ${
                k.active
                  ? 'bg-sky-500/20 dark:bg-sky-500/25 text-sky-700 dark:text-sky-200 border-sky-400/70 border-b-sky-600/80 keycap-dark dark:keycap-light'
                  : 'bg-gradient-to-b from-[#202532] to-[#161A23] text-slate-100 border-[#313849] border-b-[#0B0E14] hover:brightness-110 keycap-dark dark:from-[#E5EBF3] dark:to-[#C6D2E3] dark:text-slate-800 dark:border-[#F4F7FB] dark:border-b-[#7A8BA3] dark:hover:brightness-105 dark:keycap-light'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>

        {/* Main Everyday 4×5 Normal Calculator Grid */}
        <div className="grid grid-cols-4 gap-2">
          {stdKeys.map((k) => (
            <button
              key={k.id}
              type="button"
              title={k.title}
              aria-label={k.ariaLabel}
              {...instantTapProps(k.action)}
              className={`min-h-[54px] sm:min-h-[62px] rounded-2xl font-mono ${
                k.variant === 'num'
                  ? 'text-2xl font-bold'
                  : k.variant === 'op' || k.variant === 'equals'
                    ? 'text-2xl font-bold'
                    : 'text-lg sm:text-xl font-bold'
              } flex items-center justify-center border border-b-[3px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                k.variant === 'accent'
                  ? 'bg-gradient-to-b from-[#F5A358] to-[#E6852E] text-slate-950 border-[#F7B679] border-b-[#B05E17] hover:brightness-105 keycap-dark dark:from-[#FDBA74] dark:to-[#EA580C] dark:border-[#FED7AA] dark:border-b-[#9A3412] dark:keycap-light'
                  : k.variant === 'equals'
                    ? 'bg-gradient-to-b from-[#796EF9] to-[#5648EB] dark:from-[#818CF8] dark:to-[#4F46E5] text-white border-[#968DFB] dark:border-[#A5B4FC] border-b-[#3A2EB5] dark:border-b-[#312E81] hover:brightness-110 keycap-dark dark:keycap-light'
                    : k.variant === 'op'
                      ? 'bg-gradient-to-b from-[#232836] to-[#171B25] text-indigo-200 border-[#343C50] border-b-[#0B0E14] hover:brightness-110 keycap-dark dark:from-[#EBEEFC] dark:to-[#CBD3EE] dark:text-[#1E1B4B] dark:border-[#F5F7FF] dark:border-b-[#7985B2] dark:hover:brightness-105 dark:keycap-light'
                      : k.variant === 'num'
                        ? 'bg-gradient-to-b from-[#2C3343] to-[#202532] text-white border-[#3F485E] border-b-[#0E1118] hover:brightness-110 keycap-dark dark:from-white dark:via-[#F3F6FA] dark:to-[#DCE4F0] dark:text-slate-950 dark:border-white/95 dark:border-b-[#8A9BB3] dark:hover:brightness-105 dark:keycap-light'
                        : 'bg-gradient-to-b from-[#202532] to-[#161A23] text-slate-100 border-[#313849] border-b-[#0B0E14] hover:brightness-110 keycap-dark dark:from-[#E5EBF3] dark:to-[#C6D2E3] dark:text-slate-900 dark:border-[#F4F7FB] dark:border-b-[#7A8BA3] dark:hover:brightness-105 dark:keycap-light'
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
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
      onPress: () => onInsert('∫(□,x,□,□)'),
      onShift: () => onInsert('diff(□,x,□)'),
      onAlpha: () => onInsert(','),
    },
  ];

  const sciRowTopRight: SciKeyDef[] = [
    {
      id: 'inv',
      primary: 'x⁻¹',
      primaryNode: (
        <span className="inline-flex items-baseline">
          <span>x</span>
          <sup className="text-[9px] leading-none ml-[0.5px]">−1</sup>
        </span>
      ),
      shiftLabel: 'x!',
      alphaLabel: 'mod',
      onPress: () => onInsert('pow(□,-1)', undefined, { wrapPrecedingOperand: true }),
      onShift: () => onInsert('!'),
      onAlpha: () => onInsert('mod(□,□)', undefined, { wrapPrecedingOperand: true }),
    },
    {
      id: 'logxy',
      primary: 'Logₓy',
      primaryNode: (
        <span className="inline-flex items-baseline">
          <span>Log</span>
          <sub className="text-[8.5px] leading-none mx-[0.5px]">x</sub>
          <span>y</span>
        </span>
      ),
      shiftLabel: 'Σ',
      alphaLabel: 'Π',
      onPress: () => onInsert('logBase(□,□)'),
      onShift: () => onInsert('Σ(□,k,□,□)'),
      onAlpha: () => onInsert('Π(□,k,□,□)'),
    },
  ];

  const sciRows: SciKeyDef[][] = [
    [
      {
        id: 'frac',
        primary: 'x/y',
        primaryNode: (
          <span className="inline-flex flex-col items-center leading-none text-[9.5px] font-bold">
            <span className="px-1 border-b border-current pb-[1px]">x</span>
            <span className="px-1 pt-[1px]">y</span>
          </span>
        ),
        shiftLabel: 'x y/z',
        alphaLabel: '÷R',
        onPress: () => onInsert('frac(□,□)', undefined, { wrapPrecedingOperand: true }),
        onShift: () => onInsert('mixed(□,□,□)'),
        onAlpha: () => onInsert('mod(□,□)', undefined, { wrapPrecedingOperand: true }),
      },
      {
        id: 'sqrt',
        primary: '√x',
        shiftLabel: '³√x',
        alphaLabel: 'mod',
        onPress: () => onInsert('√(□)'),
        onShift: () => onInsert('³√(□)'),
        onAlpha: () => onInsert('mod(□,□)', undefined, { wrapPrecedingOperand: true }),
      },
      {
        id: 'sq',
        primary: 'x²',
        primaryNode: (
          <span className="inline-flex items-baseline">
            <span>x</span>
            <sup className="text-[9px] leading-none ml-[0.5px]">2</sup>
          </span>
        ),
        shiftLabel: 'x³',
        alphaLabel: 'Ceil',
        onPress: () => onInsert('pow(□,2)', undefined, { wrapPrecedingOperand: true }),
        onShift: () => onInsert('pow(□,3)', undefined, { wrapPrecedingOperand: true }),
        onAlpha: () => onInsert('ceil(□)'),
      },
      {
        id: 'pow',
        primary: 'xʸ',
        primaryNode: (
          <span className="inline-flex items-baseline">
            <span>x</span>
            <sup className="text-[9px] leading-none ml-[0.5px]">y</sup>
          </span>
        ),
        shiftLabel: 'ⁿ√x',
        alphaLabel: 'Floor',
        onPress: () => onInsert('pow(□,□)', undefined, { wrapPrecedingOperand: true }),
        onShift: () => onInsert('nroot(□,□)'),
        onAlpha: () => onInsert('floor(□)'),
      },
      {
        id: 'log',
        primary: 'Log',
        shiftLabel: '10ˣ',
        alphaLabel: 'Abs',
        onPress: () => onInsert('Log(□)'),
        onShift: () => onInsert('pow(10,□)'),
        onAlpha: () => onInsert('abs(□)'),
      },
      {
        id: 'ln',
        primary: 'Ln',
        shiftLabel: 'eˣ',
        alphaLabel: 't',
        onPress: () => onInsert('Ln(□)'),
        onShift: () => onInsert('pow(e,□)'),
        onAlpha: () => onInsert('t'),
      },
    ],
    [
      {
        id: 'neg',
        primary: '(−)',
        shiftLabel: '∠',
        alphaLabel: 'a',
        onPress: () => onInsert('-', undefined, { noContinue: true }),
        onShift: () => onInsert('pol(□,□)'),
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
        onShift: () => onInsert('abs(□)'),
        onAlpha: () => onInsert('c'),
      },
      {
        id: 'sin',
        primary: hypActive ? 'Sinh' : 'Sin',
        shiftLabel: hypActive ? 'Sinh⁻¹' : 'Sin⁻¹',
        alphaLabel: 'd',
        secondLabel: 'Csc',
        onPress: () => onInsert(hypActive ? 'Sinh(□)' : 'Sin(□)'),
        onShift: () => onInsert(hypActive ? 'Sinh⁻¹(□)' : 'Sin⁻¹(□)'),
        onAlpha: () => onInsert('d'),
        onSecond: () => onInsert('Csc(□)'),
      },
      {
        id: 'cos',
        primary: hypActive ? 'Cosh' : 'Cos',
        shiftLabel: hypActive ? 'Cosh⁻¹' : 'Cos⁻¹',
        alphaLabel: 'e',
        secondLabel: 'Sec',
        onPress: () => onInsert(hypActive ? 'Cosh(□)' : 'Cos(□)'),
        onShift: () => onInsert(hypActive ? 'Cosh⁻¹(□)' : 'Cos⁻¹(□)'),
        onAlpha: () => onInsert('e'),
        onSecond: () => onInsert('Sec(□)'),
      },
      {
        id: 'tan',
        primary: hypActive ? 'Tanh' : 'Tan',
        shiftLabel: hypActive ? 'Tanh⁻¹' : 'Tan⁻¹',
        alphaLabel: 'f',
        secondLabel: 'Cot',
        onPress: () => onInsert(hypActive ? 'Tanh(□)' : 'Tan(□)'),
        onShift: () => onInsert(hypActive ? 'Tanh⁻¹(□)' : 'Tan⁻¹(□)'),
        onAlpha: () => onInsert('f'),
        onSecond: () => onInsert('Cot(□)'),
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
        onAlpha: () => onInsert('Cot(□)'),
      },
      {
        id: 'lparen',
        primary: '(',
        shiftLabel: '%',
        alphaLabel: 'Cot⁻¹',
        onPress: () => onInsert('(□)'),
        onShift: () => onInsert('%'),
        onAlpha: () => onInsert('Cot⁻¹(□)'),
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
        onShift: () => onInsert('nPr(□,□)', undefined, { wrapPrecedingOperand: true }),
        onAlpha: () => onInsert('gcd(□,□)'),
      },
      {
        id: 'div',
        primary: '÷',
        shiftLabel: 'nCr',
        alphaLabel: 'LCM',
        onPress: () => onInsert('÷'),
        onShift: () => onInsert('nCr(□,□)', undefined, { wrapPrecedingOperand: true }),
        onAlpha: () => onInsert('lcm(□,□)'),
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
        onShift: () => onInsert('pol(□,□)'),
        onAlpha: () => onInsert('ceil(□)'),
      },
      {
        id: 'sub',
        primary: '−',
        shiftLabel: 'Rec',
        alphaLabel: 'Floor',
        onPress: () => onInsert('-'),
        onShift: () => onInsert('rec(□,□)'),
        onAlpha: () => onInsert('floor(□)'),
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
        onAlpha: () => onInsert('ranInt(□,□)'),
      },
      {
        id: 'exp',
        primary: 'Exp',
        shiftLabel: 'π',
        alphaLabel: 'e',
        onPress: () => onInsert('×pow(10,□)'),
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
    <div className="sifi-sub flex items-center justify-between gap-1 px-0.5 text-[9.5px] sm:text-[10px] leading-none font-semibold tracking-tight mb-0.5 h-3.5 select-none">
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

    // Light mode: matches uploaded CalcES screenshot (sleek dark anodized keycaps on crisp light chassis)
    // Dark mode: opposite chassis with sculpted Pearl-Titanium & Cool-Platinum 3D keycaps
    let colorClass = isOperatorKey(k.id)
      ? 'bg-gradient-to-b from-[#232836] to-[#171B25] text-white border border-[#32394B] border-b-[2.5px] border-b-[#0B0E14] hover:brightness-110 keycap-dark dark:from-[#EBEEFC] dark:to-[#CBD3EE] dark:text-[#1E1B4B] dark:border-[#F5F7FF] dark:border-b-[3px] dark:border-b-[#7985B2] dark:hover:brightness-105 dark:keycap-light'
      : 'bg-gradient-to-b from-[#202532] to-[#161A23] text-white border border-[#313849] border-b-[2.5px] border-b-[#0B0E14] hover:brightness-110 keycap-dark dark:from-[#E5EBF3] dark:to-[#C6D2E3] dark:text-slate-900 dark:border-[#F4F7FB] dark:border-b-[2.5px] dark:border-b-[#7A8BA3] dark:hover:brightness-105 dark:keycap-light';

    if (k.variant === 'num') {
      colorClass =
        'bg-gradient-to-b from-[#2C3343] to-[#202532] text-white border border-[#3F485E] border-b-[3px] border-b-[#0E1118] hover:brightness-110 keycap-dark dark:from-white dark:via-[#F3F6FA] dark:to-[#DCE4F0] dark:text-slate-950 dark:border-white/95 dark:border-b-[3px] dark:border-b-[#8A9BB3] dark:hover:brightness-105 dark:keycap-light';
    } else if (k.variant === 'accent') {
      colorClass =
        'bg-gradient-to-b from-[#F5A358] to-[#E6852E] text-slate-950 border border-[#F7B679] border-b-[3px] border-b-[#B05E17] hover:brightness-105 keycap-dark dark:from-[#FDBA74] dark:to-[#EA580C] dark:border-[#FED7AA] dark:border-b-[#9A3412] dark:keycap-light';
    } else if (k.variant === 'equals') {
      colorClass =
        'bg-gradient-to-b from-[#796EF9] to-[#5648EB] text-white border border-[#968DFB] border-b-[3px] border-b-[#3A2EB5] hover:brightness-110 keycap-dark dark:from-[#818CF8] dark:to-[#4F46E5] dark:border-[#A5B4FC] dark:border-b-[#312E81] dark:keycap-light';
    }

    const modifierRing = isShiftHighlighted
      ? 'ring-2 ring-amber-400/85'
      : isAlphaHighlighted
        ? 'ring-2 ring-indigo-400/85'
        : isSecondHighlighted
          ? 'ring-2 ring-cyan-400/85'
          : '';

    const tooltipParts = [
      labelText,
      k.shiftLabel ? `SHIFT: ${k.shiftLabel}` : null,
      k.alphaLabel ? `ALPHA: ${k.alphaLabel}` : null,
      k.secondLabel ? `2nd: ${k.secondLabel}` : null,
    ].filter(Boolean);

    return (
      <div key={k.id} className="flex flex-col">
        {renderSubLabels(k)}
        <button
          type="button"
          title={tooltipParts.join(' · ')}
          aria-label={tooltipParts.join(', ')}
          {...instantTapProps(() => handleKeyPress(k))}
          className={`w-full ${tall ? 'h-9 sm:h-11 sifi-key-tall' : 'h-7 sm:h-9 sifi-key-std'} rounded-[9px] font-mono ${
            k.variant === 'num' || k.variant === 'equals' ? 'text-base sm:text-lg font-bold' : 'text-[11px] sm:text-xs font-semibold'
          } flex items-center justify-center cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${colorClass} ${modifierRing}`}
        >
          {k.id === 'del'
            ? <Delete className="w-4 h-4" />
            : !secondActive && k.primaryNode
              ? k.primaryNode
              : labelText}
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
            {...instantTapProps(onToggleShift)}
            className={`h-8 sm:h-9 sifi-key-ctrl rounded-[9px] text-xs font-bold tracking-wide border border-b-[2.5px] transition-colors cursor-pointer ${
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
            {...instantTapProps(onToggleAlpha)}
            className={`h-8 sm:h-9 sifi-key-ctrl rounded-[9px] text-xs font-bold tracking-wide border border-b-[2.5px] transition-colors cursor-pointer ${
              alphaActive
                ? 'bg-gradient-to-b from-[#9D8DF8] to-[#7A6AF0] text-white border-indigo-300 border-b-[#5b4bc4] ring-2 ring-indigo-300/80 shadow-md'
                : 'bg-gradient-to-b from-[#8A7BF5] to-[#715FE8] text-white border-[#A598FA] border-b-[#4F3EC4] hover:brightness-105 keycap-dark dark:from-[#A78BFA] dark:to-[#7C3AED] dark:border-[#C4B5FD] dark:border-b-[#4C1D95] dark:keycap-light'
            }`}
          >
            ALPHA
          </button>
          {renderKeyCap(sciRowTopLeft[1])}
        </div>

        {/* Sculpted Chamfered 4-way Directional Pad with Subtle Radial Geometry */}
        <div className="col-span-2 flex items-center justify-center px-0.5">
          <div className="sifi-dpad relative w-full h-full min-h-[72px] sm:min-h-[82px] rounded-[22px] bg-gradient-to-b from-[#2A303E] to-[#171B24] dark:from-[#F1F5F9] dark:to-[#CBD5E1] border border-[#3C4458] dark:border-slate-300 border-b-[3px] border-b-[#0B0E14] dark:border-b-[#8A9BB3] grid grid-cols-3 grid-rows-3 p-1 shadow-md overflow-hidden">
            {/* Subtle diagonal facet lines */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full opacity-20 text-slate-400 dark:text-slate-600"
              aria-hidden="true"
            >
              <line x1="12" y1="12" x2="88" y2="88" stroke="currentColor" strokeWidth="1" />
              <line x1="88" y1="12" x2="12" y2="88" stroke="currentColor" strokeWidth="1" />
            </svg>
            <div />
            <button
              type="button"
              title="Cursor up / Previous history (▲)"
              aria-label="Cursor up or previous history"
              {...instantTapProps(() => onMoveCursor('up'))}
              className="relative z-10 flex items-center justify-center rounded-t-xl hover:bg-white/10 dark:hover:bg-black/10 text-slate-100 dark:text-slate-900 cursor-pointer active:scale-90 transition-transform duration-75"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <div />
            <button
              type="button"
              title="Cursor left (◀)"
              aria-label="Cursor left"
              {...instantTapProps(() => onMoveCursor('left'))}
              className="relative z-10 flex items-center justify-center rounded-l-xl hover:bg-white/10 dark:hover:bg-black/10 text-slate-100 dark:text-slate-900 cursor-pointer active:scale-90 transition-transform duration-75"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Execute (=)"
              aria-label="Execute"
              {...instantTapProps(onEvaluate)}
              className="relative z-10 flex items-center justify-center rounded-full bg-gradient-to-b from-[#1A1F2B] to-[#0D1016] dark:from-[#262F44] dark:to-[#131826] border border-[#444E66] dark:border-slate-500 hover:from-indigo-600 hover:to-indigo-700 hover:border-indigo-400 active:scale-95 text-[10px] font-bold text-white cursor-pointer shadow-sm transition-transform duration-75"
            >
              OK
            </button>
            <button
              type="button"
              title="Cursor right (▶)"
              aria-label="Cursor right"
              {...instantTapProps(() => onMoveCursor('right'))}
              className="relative z-10 flex items-center justify-center rounded-r-xl hover:bg-white/10 dark:hover:bg-black/10 text-slate-100 dark:text-slate-900 cursor-pointer active:scale-90 transition-transform duration-75"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <div />
            <button
              type="button"
              title="Cursor down / Next history (▼)"
              aria-label="Cursor down or next history"
              {...instantTapProps(() => onMoveCursor('down'))}
              className="relative z-10 flex items-center justify-center rounded-b-xl hover:bg-white/10 dark:hover:bg-black/10 text-slate-100 dark:text-slate-900 cursor-pointer active:scale-90 transition-transform duration-75"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div />
          </div>
        </div>

        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            {...instantTapProps(() => onNavigateModule('cas'))}
            className="h-8 sm:h-9 sifi-key-ctrl rounded-[9px] text-xs font-bold tracking-wide bg-gradient-to-b from-[#202532] to-[#161A23] text-white border border-[#313849] border-b-[2.5px] border-b-[#0B0E14] hover:brightness-110 keycap-dark dark:from-[#E5EBF3] dark:to-[#C6D2E3] dark:text-slate-900 dark:border-[#F4F7FB] dark:border-b-[#7A8BA3] dark:hover:brightness-105 dark:keycap-light cursor-pointer"
          >
            MODE
          </button>
          {renderKeyCap(sciRowTopRight[0])}
        </div>

        <div className="flex flex-col justify-between gap-1">
          <button
            type="button"
            {...instantTapProps(onToggleSecond)}
            title="Switch to 2nd Page (CAS, Algebra, Matrix & Categories)"
            className={`h-8 sm:h-9 sifi-key-ctrl rounded-[9px] text-xs font-bold italic border border-b-[2.5px] transition-colors cursor-pointer ${
              secondActive
                ? 'bg-cyan-600 text-white border-cyan-400 border-b-cyan-800 ring-2 ring-cyan-300/80'
                : 'bg-gradient-to-b from-[#202532] to-[#161A23] text-white border-[#313849] border-b-[#0B0E14] hover:bg-cyan-700 keycap-dark dark:from-[#E0F2FE] dark:to-[#BAE6FD] dark:text-slate-900 dark:border-white dark:border-b-[#0284C7] dark:hover:brightness-105 dark:keycap-light'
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
});

ScientificKeypad.displayName = 'ScientificKeypad';
