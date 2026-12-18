import React, { useState } from 'react';
import { ArrowRight, Copy, Check, Play } from 'lucide-react';
import { CasOperation, CasResult, runCasOperation } from '../engine/casEngine';

interface CasModuleProps {
  onSendToGraph: (expr: string) => void;
  onSaveHistory: (expr: string, res: string) => void;
  onInsertToCalc?: (expr: string) => void;
}

const CAS_BUTTONS: { op: CasOperation; label: string; hint: string }[] = [
  { op: 'FACTOR', label: 'FACTOR', hint: 'Factorize polynomials' },
  { op: 'EXPAND', label: 'EXPAND', hint: 'Expand brackets' },
  { op: 'SIMPLIFY', label: 'SIMPLIFY', hint: 'Algebraic simplify' },
  { op: 'SOLVE', label: 'SOLVE', hint: 'Solve for variable' },
  { op: 'DIFF', label: 'd/dx', hint: 'Symbolic derivative' },
  { op: 'INT', label: '∫ dx', hint: 'Symbolic / numeric integral' },
  { op: 'LIMIT', label: 'LIMIT', hint: 'Two-sided limit' },
  { op: 'PARTIAL', label: 'PARTIAL', hint: 'Partial fractions' },
  { op: 'TRIG', label: 'TRIG', hint: 'Trig identities' },
  { op: 'LOG', label: 'LOG', hint: 'Log simplification' },
];

const QUICK_TOKENS = ['x', 'y', 't', '^2', '^3', '(', ')', '+', '-', '*', '/', '=', 'sin(', 'cos(', 'ln(', 'sqrt('];

const SAMPLE_CAS_EXPRESSIONS = [
  { label: 'x^2 - 5*x + 6', op: 'FACTOR' as CasOperation },
  { label: '(x + 2)*(x - 3)^2', op: 'EXPAND' as CasOperation },
  { label: '3*x^3 - 2*x + 5', op: 'DIFF' as CasOperation },
  { label: 'x^2 + 2*x + 1', op: 'INT' as CasOperation },
  { label: '1 / ((x - 1)*(x + 2))', op: 'PARTIAL' as CasOperation },
  { label: 'sin(x)/x', op: 'LIMIT' as CasOperation },
];

export const CasModule: React.FC<CasModuleProps> = ({ onSendToGraph, onSaveHistory, onInsertToCalc }) => {
  const [expr, setExpr] = useState('x^2 - 5*x + 6');
  const [variable, setVariable] = useState('x');
  const [limitTarget, setLimitTarget] = useState('0');
  const [subVal, setSubVal] = useState('');
  const [activeOp, setActiveOp] = useState<CasOperation>('FACTOR');
  const [result, setResult] = useState<CasResult>(() => runCasOperation('x^2 - 5*x + 6', 'FACTOR', 'x'));
  const [copied, setCopied] = useState(false);

  const execute = (op: CasOperation = activeOp, customExpr = expr) => {
    setActiveOp(op);
    const res = runCasOperation(customExpr, op, variable, op === 'LIMIT' ? limitTarget : subVal);
    setResult(res);
    if (res.ok) {
      onSaveHistory(`${op}(${customExpr})`, res.symbolic);
    }
  };

  const handleSubstitute = () => {
    const val = parseFloat(subVal);
    if (Number.isNaN(val)) return;
    const replaced = expr.replace(new RegExp(`\\b${variable}\\b`, 'g'), `(${val})`);
    execute('SIMPLIFY', replaced);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            CAS — Computer Algebra System
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exact symbolic manipulation, factorization, expansion, differentiation, and equation solving
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onInsertToCalc && result.ok && (
            <button
              type="button"
              onClick={() => onInsertToCalc(result.symbolic)}
              className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1E222C] hover:border-indigo-500 flex items-center gap-1.5 cursor-pointer"
            >
              <span>Use Result</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSendToGraph(expr.split('=')[0].trim())}
            className="px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1.5 cursor-pointer"
          >
            <span>GRAPH</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expression Input & Variable Controls */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && execute(activeOp)}
            placeholder="Enter expression, e.g. (x+1)^2 or x^2 - 9 = 0"
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">Var:</label>
            <select
              value={variable}
              onChange={(e) => setVariable(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2.5 font-mono text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="x">x</option>
              <option value="y">y</option>
              <option value="t">t</option>
            </select>
            <button
              type="button"
              onClick={() => execute(activeOp)}
              className="px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run</span>
            </button>
          </div>
        </div>

        {/* CAS Quick Symbol Keypad */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_TOKENS.map((tok) => (
            <button
              key={tok}
              type="button"
              onClick={() => setExpr((prev) => prev + tok)}
              className="px-2.5 py-1.5 rounded-md bg-slate-100 dark:bg-[#222631] hover:bg-slate-200 dark:hover:bg-[#2d3240] font-mono text-xs font-medium text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              {tok}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setExpr('')}
            className="px-2.5 py-1.5 rounded-md bg-[#E68A3E] text-slate-950 font-mono text-xs font-bold cursor-pointer"
          >
            CLR
          </button>
        </div>

        {/* CAS Operation Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
          {CAS_BUTTONS.map((b) => (
            <button
              key={b.op}
              type="button"
              onClick={() => execute(b.op)}
              title={b.hint}
              className={`py-2 px-3 rounded-lg font-mono text-xs font-semibold border transition-colors cursor-pointer ${
                activeOp === b.op
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-slate-50 dark:bg-[#1E222B] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-[#272c38]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Limit / Substitution Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">Limit {variable} →</span>
            <input
              type="text"
              value={limitTarget}
              onChange={(e) => setLimitTarget(e.target.value)}
              className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-1.5 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => execute('LIMIT')}
              className="px-3 py-1.5 rounded-md bg-slate-200 dark:bg-[#2A2F3B] text-xs font-medium hover:bg-slate-300 dark:hover:bg-[#353b4a] cursor-pointer"
            >
              Eval Limit
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">Substitute {variable} =</span>
            <input
              type="text"
              value={subVal}
              onChange={(e) => setSubVal(e.target.value)}
              placeholder="e.g. 2"
              className="w-24 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-1.5 font-mono text-xs"
            />
            <button
              type="button"
              onClick={handleSubstitute}
              className="px-3 py-1.5 rounded-md bg-slate-200 dark:bg-[#2A2F3B] text-xs font-medium hover:bg-slate-300 dark:hover:bg-[#353b4a] cursor-pointer"
            >
              Substitute
            </button>
          </div>
        </div>
      </div>

      {/* Result Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-500 dark:text-indigo-400">
            {result.ok ? `Exact Symbolic (${result.operation})` : 'CAS Error'}
          </span>
          {result.ok && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(result.symbolic)?.catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}
        </div>

        {result.ok ? (
          <>
            <div className="p-3.5 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] border border-slate-300 dark:border-slate-800 font-mono text-lg font-bold text-slate-900 dark:text-emerald-300 break-all">
              {result.symbolic}
            </div>
            {result.numerical && (
              <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                Numerical Approximation: <span className="font-semibold">{result.numerical}</span>
              </div>
            )}
            <div className="space-y-1 pt-1">
              {result.steps.map((s, idx) => (
                <div key={idx} className="text-xs text-slate-600 dark:text-slate-400 font-mono">
                  {idx + 1}. {s}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-sm text-rose-600 dark:text-rose-400 font-mono">{result.error}</div>
        )}
      </div>

      {/* Quick Examples */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">Examples:</span>
        {SAMPLE_CAS_EXPRESSIONS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => {
              setExpr(s.label);
              execute(s.op, s.label);
            }}
            className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] hover:border-indigo-500 font-mono text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            {s.op}: {s.label}
          </button>
        ))}
      </div>
    </div>
  );
};
