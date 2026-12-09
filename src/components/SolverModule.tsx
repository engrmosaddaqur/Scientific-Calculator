import React, { useState } from 'react';
import {
  solveGeneralEquation,
  solveLinear,
  solveLinearSystem,
  solvePolynomial,
  solveQuadratic,
  SolverOutput,
} from '../engine/solverEngine';

type SolverMode = 'linear' | 'quadratic' | 'poly' | 'sys2' | 'sys3' | 'general';

export const SolverModule: React.FC = () => {
  const [mode, setMode] = useState<SolverMode>('quadratic');
  // Linear & Quadratic
  const [a, setA] = useState('1');
  const [b, setB] = useState('-5');
  const [c, setC] = useState('6');
  // Polynomial degree 3..4
  const [polyCoeffs, setPolyCoeffs] = useState('1, -6, 11, -6');
  // 2x2 / 3x3 system
  const [sysMat, setSysMat] = useState<string[][]>([
    ['2', '1', '1'],
    ['1', '-1', '2'],
    ['1', '2', '-1'],
  ]);
  const [sysB, setSysB] = useState<string[]>(['7', '3', '4']);
  // General
  const [lhs, setLhs] = useState('cos(x)');
  const [rhs, setRhs] = useState('x');

  const [output, setOutput] = useState<SolverOutput>(() => solveQuadratic(1, -5, 6));

  const handleSolve = () => {
    const nA = parseFloat(a) || 0;
    const nB = parseFloat(b) || 0;
    const nC = parseFloat(c) || 0;

    if (mode === 'linear') setOutput(solveLinear(nA, nB, nC));
    else if (mode === 'quadratic') setOutput(solveQuadratic(nA, nB, nC));
    else if (mode === 'poly') {
      const nums = polyCoeffs
        .split(',')
        .map((s) => parseFloat(s.trim()))
        .filter((v) => !Number.isNaN(v));
      setOutput(solvePolynomial(nums));
    } else if (mode === 'sys2') {
      const mat = [0, 1].map((r) => [0, 1].map((col) => parseFloat(sysMat[r][col]) || 0));
      const vec = [0, 1].map((r) => parseFloat(sysB[r]) || 0);
      setOutput(solveLinearSystem(mat, vec));
    } else if (mode === 'sys3') {
      const mat = [0, 1, 2].map((r) => [0, 1, 2].map((col) => parseFloat(sysMat[r][col]) || 0));
      const vec = [0, 1, 2].map((r) => parseFloat(sysB[r]) || 0);
      setOutput(solveLinearSystem(mat, vec));
    } else {
      setOutput(solveGeneralEquation(lhs, rhs));
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Equation Solver</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Linear, Quadratic, High-Degree Polynomials, Simultaneous Systems, and General f(x) = g(x)
        </p>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#1B1F28] border border-slate-200 dark:border-slate-800">
        {(
          [
            ['linear', 'ax + b = c'],
            ['quadratic', 'ax² + bx + c = 0'],
            ['poly', 'Polynomial'],
            ['sys2', '2×2 System'],
            ['sys3', '3×3 System'],
            ['general', 'f(x) = g(x)'],
          ] as [SolverMode, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              mode === id
                ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Input Card */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-4">
        {(mode === 'linear' || mode === 'quadratic') && (
          <div className="grid grid-cols-3 gap-3 font-mono">
            <label className="space-y-1">
              <span className="text-xs text-slate-500">a</span>
              <input
                type="number"
                value={a}
                onChange={(e) => setA(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-500">b</span>
              <input
                type="number"
                value={b}
                onChange={(e) => setB(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-500">c</span>
              <input
                type="number"
                value={c}
                onChange={(e) => setC(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              />
            </label>
          </div>
        )}

        {mode === 'poly' && (
          <div className="space-y-1.5">
            <label className="text-xs text-slate-500">
              Coefficients from highest degree to constant (comma-separated, e.g. 1, -6, 11, -6 for x³ − 6x² + 11x − 6 = 0)
            </label>
            <input
              type="text"
              value={polyCoeffs}
              onChange={(e) => setPolyCoeffs(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 font-mono text-sm"
            />
          </div>
        )}

        {(mode === 'sys2' || mode === 'sys3') && (
          <div className="space-y-2 font-mono text-sm">
            {(mode === 'sys2' ? [0, 1] : [0, 1, 2]).map((r) => (
              <div key={r} className="flex flex-wrap items-center gap-2">
                {(mode === 'sys2' ? [0, 1] : [0, 1, 2]).map((col) => (
                  <React.Fragment key={col}>
                    <input
                      type="number"
                      value={sysMat[r][col]}
                      onChange={(e) => {
                        const copy = sysMat.map((row) => [...row]);
                        copy[r][col] = e.target.value;
                        setSysMat(copy);
                      }}
                      className="w-16 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1.5 text-center"
                    />
                    <span className="text-xs text-slate-500">
                      {col === 0 ? 'x +' : col === 1 ? (mode === 'sys2' ? 'y =' : 'y +') : 'z ='}
                    </span>
                  </React.Fragment>
                ))}
                <input
                  type="number"
                  value={sysB[r]}
                  onChange={(e) => {
                    const copy = [...sysB];
                    copy[r] = e.target.value;
                    setSysB(copy);
                  }}
                  className="w-16 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1.5 text-center"
                />
              </div>
            ))}
          </div>
        )}

        {mode === 'general' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
            <label className="space-y-1">
              <span className="text-xs text-slate-500">Left Hand Side f(x)</span>
              <input
                type="text"
                value={lhs}
                onChange={(e) => setLhs(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-500">Right Hand Side g(x)</span>
              <input
                type="text"
                value={rhs}
                onChange={(e) => setRhs(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              />
            </label>
          </div>
        )}

        <button
          type="button"
          onClick={handleSolve}
          className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 cursor-pointer"
        >
          Solve Equation
        </button>
      </div>

      {/* Results Panel */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100">{output.equationTitle}</span>
          <span className="text-xs font-mono text-indigo-500 dark:text-indigo-400">{output.solutionCount}</span>
        </div>

        {output.error ? (
          <div className="text-sm font-mono text-rose-500">{output.error}</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {output.roots.map((r) => (
                <div
                  key={r.label}
                  className="p-3 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] border border-slate-300 dark:border-slate-800 font-mono flex items-center justify-between"
                >
                  <span className="text-xs text-slate-500">{r.label}</span>
                  <span className="text-base font-bold text-slate-900 dark:text-emerald-300">{r.value}</span>
                </div>
              ))}
            </div>

            {output.steps.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-xs font-semibold text-slate-500">Solution Steps</div>
                {output.steps.map((s, idx) => (
                  <div key={idx} className="text-xs font-mono text-slate-700 dark:text-slate-300">
                    {idx + 1}. {s}
                  </div>
                ))}
              </div>
            )}

            {output.verification.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-xs font-semibold text-slate-500">Verification</div>
                {output.verification.map((v, idx) => (
                  <div key={idx} className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                    {v}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
