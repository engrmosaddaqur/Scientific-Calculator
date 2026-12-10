import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  binomialDist,
  computeLinearRegression,
  computeStatistics,
  lagrangeInterpolation,
  normalDist,
  numericalIntegrateRules,
  poissonDist,
  runRootFindingMethod,
} from '../engine/statsNumerical';
import { preprocessExpression } from '../engine/mathCore';
import { all, create } from 'mathjs';

const math = create(all);

const parseNumOr = (s: string, fallback: number): number => {
  const n = parseFloat(s);
  return Number.isNaN(n) ? fallback : n;
};

const parseIntOr = (s: string, fallback: number): number => {
  const n = parseInt(s, 10);
  return Number.isNaN(n) ? fallback : n;
};

export const StatisticsModule: React.FC = () => {
  const [subTab, setSubTab] = useState<'single' | 'regression' | 'dist'>('single');
  const [rows, setRows] = useState<{ value: string; freq: string }[]>([
    { value: '12', freq: '2' },
    { value: '15', freq: '3' },
    { value: '18', freq: '4' },
    { value: '21', freq: '2' },
    { value: '25', freq: '1' },
  ]);
  const [percentileInput, setPercentileInput] = useState('90');

  const [xyPoints, setXyPoints] = useState<{ x: string; y: string }[]>([
    { x: '1', y: '2.1' },
    { x: '2', y: '3.9' },
    { x: '3', y: '6.2' },
    { x: '4', y: '7.8' },
    { x: '5', y: '10.1' },
  ]);

  const [distType, setDistType] = useState<'normal' | 'binomial' | 'poisson'>('normal');
  const [normX, setNormX] = useState('1.96');
  const [normMu, setNormMu] = useState('0');
  const [normSigma, setNormSigma] = useState('1');
  const [binK, setBinK] = useState('3');
  const [binN, setBinN] = useState('10');
  const [binP, setBinP] = useState('0.4');
  const [poisK, setPoisK] = useState('4');
  const [poisLam, setPoisLam] = useState('3.5');

  const stats = useMemo(() => {
    const parsed = rows
      .map((r) => ({ value: parseFloat(r.value), freq: parseNumOr(r.freq, 1) }))
      .filter((r) => !Number.isNaN(r.value));
    return computeStatistics(parsed, parseNumOr(percentileInput, 90));
  }, [rows, percentileInput]);

  const regression = useMemo(() => {
    const pts = xyPoints
      .map((p) => ({ x: parseFloat(p.x), y: parseFloat(p.y) }))
      .filter((p) => !Number.isNaN(p.x) && !Number.isNaN(p.y));
    return computeLinearRegression(pts);
  }, [xyPoints]);

  const distRes = useMemo(() => {
    try {
      if (distType === 'normal') {
        return { ok: true, data: normalDist(parseNumOr(normX, 0), parseNumOr(normMu, 0), parseNumOr(normSigma, 1)) };
      }
      if (distType === 'binomial') {
        return { ok: true, data: binomialDist(parseIntOr(binK, 0), parseIntOr(binN, 1), parseNumOr(binP, 0.5)) };
      }
      return { ok: true, data: poissonDist(parseIntOr(poisK, 0), parseNumOr(poisLam, 1)) };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Invalid distribution parameters' };
    }
  }, [distType, normX, normMu, normSigma, binK, binN, binP, poisK, poisLam]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Statistics Calculator</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Descriptive statistics, frequency data, linear regression, and probability distributions
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1B1F28] border border-slate-200 dark:border-slate-800">
          {(
            [
              ['single', '1-Var Stats'],
              ['regression', 'Regression'],
              ['dist', 'Distributions'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                subTab === id ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'single' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">Data Table (Value & Freq)</span>
              <button
                type="button"
                onClick={() => setRows((p) => [...p, { value: '0', freq: '1' }])}
                className="px-2.5 py-1 rounded-md bg-indigo-600 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto sifi-scroll">
              {rows.map((r, i) => (
                <div key={i} className="flex items-center gap-2 font-mono text-xs">
                  <input
                    type="number"
                    value={r.value}
                    onChange={(e) =>
                      setRows((prev) => prev.map((it, idx) => (idx === i ? { ...it, value: e.target.value } : it)))
                    }
                    className="flex-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-1.5"
                    placeholder="x"
                  />
                  <input
                    type="number"
                    min={1}
                    value={r.freq}
                    onChange={(e) =>
                      setRows((prev) => prev.map((it, idx) => (idx === i ? { ...it, freq: e.target.value } : it)))
                    }
                    className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-1.5"
                    placeholder="freq"
                  />
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-500 font-sans">Target Percentile (0–100):</span>
              <input
                type="number"
                min={0}
                max={100}
                value={percentileInput}
                onChange={(e) => setPercentileInput(e.target.value)}
                className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {stats && (
              <>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono">
                  {[
                    ['Count (n)', String(stats.count)],
                    ['Sum (Σx)', stats.sum.toPrecision(7)],
                    ['Mean (x̄)', stats.mean.toPrecision(7)],
                    ['Median', stats.median.toPrecision(7)],
                    ['Mode', stats.mode.length ? stats.mode.join(', ') : 'None'],
                    ['Range', stats.range.toPrecision(7)],
                    ['Pop Variance (σ²)', stats.popVariance.toPrecision(7)],
                    ['Sample Var (s²)', stats.sampleVariance.toPrecision(7)],
                    ['Pop Std Dev (σ)', stats.popStdDev.toPrecision(7)],
                    ['Sample Std (s)', stats.sampleStdDev.toPrecision(7)],
                    ['Q1 / Q3 / IQR', `${stats.q1.toPrecision(4)} / ${stats.q3.toPrecision(4)} / ${stats.iqr.toPrecision(4)}`],
                    [`P${percentileInput}`, stats.percentileVal.toPrecision(7)],
                  ].map(([k, v]) => (
                    <div key={k} className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                      <div className="text-[11px] font-sans text-slate-500">{k}</div>
                      <div className="text-sm font-bold text-slate-900 dark:text-emerald-300 mt-0.5">{v}</div>
                    </div>
                  ))}
                </div>

                {/* Frequency Distribution Histogram */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-2">
                  <div className="text-xs font-semibold text-slate-500 uppercase">Frequency Distribution</div>
                  <div className="space-y-1.5 font-mono text-xs">
                    {stats.bins.map((b) => {
                      const maxC = Math.max(...stats.bins.map((x) => x.count), 1);
                      return (
                        <div key={b.label} className="flex items-center gap-2">
                          <span className="w-24 text-slate-500 truncate">{b.label}</span>
                          <div className="flex-1 h-4 bg-slate-100 dark:bg-[#0D0F13] rounded overflow-hidden">
                            <div
                              className="h-full bg-indigo-500 rounded"
                              style={{ width: `${(b.count / maxC) * 100}%` }}
                            />
                          </div>
                          <span className="w-8 text-right font-semibold">{b.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {subTab === 'regression' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">Paired Points (X, Y)</span>
              <button
                type="button"
                onClick={() => setXyPoints((p) => [...p, { x: '6', y: '12' }])}
                className="px-2.5 py-1 rounded-md bg-indigo-600 text-white text-xs cursor-pointer"
              >
                + Point
              </button>
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              {xyPoints.map((pt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="number"
                    value={pt.x}
                    onChange={(e) =>
                      setXyPoints((prev) => prev.map((p, i) => (i === idx ? { ...p, x: e.target.value } : p)))
                    }
                    className="flex-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    value={pt.y}
                    onChange={(e) =>
                      setXyPoints((prev) => prev.map((p, i) => (i === idx ? { ...p, y: e.target.value } : p)))
                    }
                    className="flex-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-1.5"
                  />
                  {xyPoints.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setXyPoints((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-2.5 font-mono">
            {regression && (
              <>
                <div className="p-3 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] text-slate-900 dark:text-emerald-300 font-bold text-base">
                  ŷ = {regression.slope.toPrecision(6)}x {regression.intercept >= 0 ? '+' : '−'}{' '}
                  {Math.abs(regression.intercept).toPrecision(6)}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                    <div className="text-slate-500 font-sans">Correlation (r)</div>
                    <div className="text-sm font-bold">{regression.r.toPrecision(7)}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                    <div className="text-slate-500 font-sans">R² Determination</div>
                    <div className="text-sm font-bold">{regression.r2.toPrecision(7)}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                    <div className="text-slate-500 font-sans">Covariance s_xy</div>
                    <div className="text-sm font-bold">{regression.covariance.toPrecision(7)}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                    <div className="text-slate-500 font-sans">Centroids (x̄, ȳ)</div>
                    <div className="text-sm font-bold">
                      ({regression.meanX.toPrecision(4)}, {regression.meanY.toPrecision(4)})
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {subTab === 'dist' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-4">
          <div className="flex gap-2">
            {(['normal', 'binomial', 'poisson'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDistType(d)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                  distType === d
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-50 dark:bg-[#0D0F13] border-slate-200 dark:border-slate-800'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          {distType === 'normal' && (
            <div className="grid grid-cols-3 gap-3 font-mono text-xs">
              <label className="space-y-1">
                <span>x</span>
                <input type="number" value={normX} onChange={(e) => setNormX(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2" />
              </label>
              <label className="space-y-1">
                <span>Mean (μ)</span>
                <input type="number" value={normMu} onChange={(e) => setNormMu(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2" />
              </label>
              <label className="space-y-1">
                <span>Std Dev (σ)</span>
                <input type="number" value={normSigma} onChange={(e) => setNormSigma(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2" />
              </label>
            </div>
          )}

          {distType === 'binomial' && (
            <div className="grid grid-cols-3 gap-3 font-mono text-xs">
              <label className="space-y-1">
                <span>Successes (k)</span>
                <input type="number" value={binK} onChange={(e) => setBinK(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2" />
              </label>
              <label className="space-y-1">
                <span>Trials (n)</span>
                <input type="number" value={binN} onChange={(e) => setBinN(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2" />
              </label>
              <label className="space-y-1">
                <span>Prob (p)</span>
                <input type="number" step="0.01" value={binP} onChange={(e) => setBinP(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2" />
              </label>
            </div>
          )}

          {distType === 'poisson' && (
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              <label className="space-y-1">
                <span>Events (k)</span>
                <input type="number" value={poisK} onChange={(e) => setPoisK(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2" />
              </label>
              <label className="space-y-1">
                <span>Rate (λ)</span>
                <input type="number" step="0.1" value={poisLam} onChange={(e) => setPoisLam(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2" />
              </label>
            </div>
          )}

          {distRes.ok && distRes.data ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
              {Object.entries(distRes.data).map(([k, v]) => (
                <div key={k} className="p-2.5 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] border border-slate-300 dark:border-slate-800">
                  <div className="text-[11px] uppercase text-slate-500">{k}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-emerald-300">
                    {Number(Number(v).toPrecision(7))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs font-mono text-rose-500">{distRes.error}</div>
          )}
        </div>
      )}
    </div>
  );
};

export const NumericalModule: React.FC = () => {
  const [tab, setTab] = useState<'roots' | 'integ' | 'interp'>('roots');
  const [method, setMethod] = useState<'newton' | 'bisection' | 'secant'>('newton');
  const [expr, setExpr] = useState('x^3 - x - 2');
  const [x0, setX0] = useState('1');
  const [x1, setX1] = useState('2');
  const [tol, setTol] = useState('1e-7');

  const [intExpr, setIntExpr] = useState('exp(-x^2)');
  const [intA, setIntA] = useState('0');
  const [intB, setIntB] = useState('1');
  const [intN, setIntN] = useState('12');

  const [interpPts, setInterpPts] = useState('0,1; 1,3; 2,7; 3,13');
  const [interpX, setInterpX] = useState('1.5');
  const [diffH, setDiffH] = useState('0.001');

  const rootRes = useMemo(
    () => runRootFindingMethod(method, expr, parseNumOr(x0, 0), parseNumOr(x1, 1), parseNumOr(tol, 1e-7)),
    [method, expr, x0, x1, tol]
  );

  const intRes = useMemo(() => {
    try {
      return {
        ok: true,
        ...numericalIntegrateRules(intExpr, parseNumOr(intA, 0), parseNumOr(intB, 1), parseIntOr(intN, 12)),
      };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Error' };
    }
  }, [intExpr, intA, intB, intN]);

  const diffNum = useMemo(() => {
    try {
      const c = math.compile(preprocessExpression(expr));
      const x = parseNumOr(x0, 1);
      const h = parseNumOr(diffH, 0.001);
      const fx = Number(c.evaluate({ x, pi: Math.PI, e: Math.E }));
      const fph = Number(c.evaluate({ x: x + h, pi: Math.PI, e: Math.E }));
      const fmh = Number(c.evaluate({ x: x - h, pi: Math.PI, e: Math.E }));
      return {
        forward: (fph - fx) / h,
        backward: (fx - fmh) / h,
        central: (fph - fmh) / (2 * h),
      };
    } catch {
      return null;
    }
  }, [expr, x0, diffH]);

  const interpRes = useMemo(() => {
    try {
      const pts = interpPts
        .split(';')
        .map((pair) => pair.trim().split(',').map((s) => parseFloat(s.trim())))
        .filter((arr) => arr.length === 2 && !Number.isNaN(arr[0]) && !Number.isNaN(arr[1]))
        .map(([x, y]) => ({ x, y }));
      if (pts.length < 2) return null;
      return lagrangeInterpolation(pts, parseNumOr(interpX, 0));
    } catch {
      return null;
    }
  }, [interpPts, interpX]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Numerical Analysis</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Newton-Raphson, Bisection, Secant root finding, Finite Differences, Simpson Quadrature & Lagrange Interpolation
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1B1F28] border border-slate-200 dark:border-slate-800">
          {(
            [
              ['roots', 'Root Finding & Diff'],
              ['integ', 'Quadrature'],
              ['interp', 'Interpolation'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                tab === id ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {tab === 'roots' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3 font-mono text-xs">
            <div className="flex flex-wrap gap-2">
              {(['newton', 'bisection', 'secant'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`px-3 py-1.5 rounded-lg capitalize font-sans font-medium cursor-pointer ${
                    method === m ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-[#222631]'
                  }`}
                >
                  {m === 'newton' ? 'Newton-Raphson' : m}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <label className="sm:col-span-2 space-y-1">
                <span className="text-slate-500 font-sans">f(x) = 0</span>
                <input type="text" value={expr} onChange={(e) => setExpr(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-500 font-sans">{method === 'newton' ? 'Initial x₀' : 'a / x₀'}</span>
                <input type="number" value={x0} onChange={(e) => setX0(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
              </label>
              {method !== 'newton' ? (
                <label className="space-y-1">
                  <span className="text-slate-500 font-sans">b / x₁</span>
                  <input type="number" value={x1} onChange={(e) => setX1(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
                </label>
              ) : (
                <label className="space-y-1">
                  <span className="text-slate-500 font-sans">Tolerance</span>
                  <input type="text" value={tol} onChange={(e) => setTol(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
                </label>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
            {rootRes.ok ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                  <div className="text-base font-bold text-slate-900 dark:text-emerald-300">
                    Root ≈ {rootRes.root?.toPrecision(10)}
                  </div>
                  <div className="text-xs text-slate-500">
                    {rootRes.converged ? 'Converged' : 'Max Iterations'} · {rootRes.rows.length} iterations
                  </div>
                </div>
                <div className="overflow-x-auto max-h-56 overflow-y-auto sifi-scroll">
                  <table className="w-full text-xs font-mono text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-1.5 pr-3">Iter</th>
                        <th className="py-1.5 pr-3">xₙ</th>
                        <th className="py-1.5 pr-3">f(xₙ)</th>
                        <th className="py-1.5">Error</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rootRes.rows.map((r) => (
                        <tr key={r.iter} className="border-b border-slate-100 dark:border-slate-800/60">
                          <td className="py-1 pr-3">{r.iter}</td>
                          <td className="py-1 pr-3 font-semibold">{r.x.toPrecision(8)}</td>
                          <td className="py-1 pr-3">{r.fx.toExponential(3)}</td>
                          <td className="py-1">{r.error.toExponential(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="text-xs font-mono text-rose-500">{rootRes.error}</div>
            )}

            {diffNum && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-500">Finite Difference Derivative at x = {x0}</span>
                  <label className="font-mono flex items-center gap-1">
                    h = <input type="number" step="0.0001" value={diffH} onChange={(e) => setDiffH(e.target.value)} className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-1.5 py-0.5" />
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                  <div className="p-2 rounded bg-slate-50 dark:bg-[#0D0F13]">Forward: {diffNum.forward.toPrecision(7)}</div>
                  <div className="p-2 rounded bg-slate-50 dark:bg-[#0D0F13]">Backward: {diffNum.backward.toPrecision(7)}</div>
                  <div className="p-2 rounded bg-slate-50 dark:bg-[#0D0F13] font-bold">Central: {diffNum.central.toPrecision(7)}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'integ' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-4 font-mono text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <label className="col-span-2 sm:col-span-1 space-y-1">
              <span className="text-slate-500 font-sans">f(x)</span>
              <input type="text" value={intExpr} onChange={(e) => setIntExpr(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 font-sans">Lower a</span>
              <input type="number" value={intA} onChange={(e) => setIntA(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 font-sans">Upper b</span>
              <input type="number" value={intB} onChange={(e) => setIntB(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 font-sans">Subintervals n</span>
              <input type="number" min={2} value={intN} onChange={(e) => setIntN(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
            </label>
          </div>
          {'trapezoidal' in intRes ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 font-sans">Trapezoidal Rule</div>
                <div className="text-base font-bold text-slate-900 dark:text-emerald-300">{intRes.trapezoidal.toPrecision(9)}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 font-sans">Simpson's 1/3 Rule</div>
                <div className="text-base font-bold text-slate-900 dark:text-emerald-300">{intRes.simpson13.toPrecision(9)}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 font-sans">Simpson's 3/8 Rule</div>
                <div className="text-base font-bold text-slate-900 dark:text-emerald-300">{intRes.simpson38.toPrecision(9)}</div>
              </div>
            </div>
          ) : (
            <div className="text-rose-500">{intRes.error}</div>
          )}
        </div>
      )}

      {tab === 'interp' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3 font-mono text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <label className="sm:col-span-2 space-y-1">
              <span className="text-slate-500 font-sans">Points (x,y separated by semicolon ;)</span>
              <input type="text" value={interpPts} onChange={(e) => setInterpPts(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
            </label>
            <label className="space-y-1">
              <span className="text-slate-500 font-sans">Interpolate at x</span>
              <input type="number" value={interpX} onChange={(e) => setInterpX(e.target.value)} className="w-full rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm" />
            </label>
          </div>
          {interpRes && (
            <div className="p-3 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] text-slate-900 dark:text-emerald-300 font-bold text-base">
              P({interpX}) = {Number(interpRes.y.toPrecision(10))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
