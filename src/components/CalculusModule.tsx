import React, { useState } from 'react';
import { all, create } from 'mathjs';
import { preprocessExpression } from '../engine/mathCore';
import { runCasOperation } from '../engine/casEngine';

const math = create(all);

export const CalculusModule: React.FC = () => {
  const [tab, setTab] = useState<'diff' | 'int' | 'limit'>('diff');
  const [expr, setExpr] = useState('x^3 * sin(x)');
  const [order, setOrder] = useState(1);
  const [evalPoint, setEvalPoint] = useState('1.5');
  const [lowerLim, setLowerLim] = useState('0');
  const [upperLim, setUpperLim] = useState('pi');
  const [limitApproach, setLimitApproach] = useState('0');
  const [limitSide, setLimitSide] = useState<'two' | 'left' | 'right' | '+inf' | '-inf'>('two');

  const computeDerivative = () => {
    try {
      const pre = preprocessExpression(expr);
      let node = math.parse(pre);
      for (let i = 0; i < Math.min(5, Math.max(1, order)); i++) {
        node = math.derivative(node, 'x');
      }
      const simplified = math.simplify(node).toString();
      const x0 = parseFloat(evalPoint);
      let numAtX0: string | null = null;
      if (!Number.isNaN(x0)) {
        const val = node.compile().evaluate({ x: x0, pi: Math.PI, e: Math.E });
        if (typeof val === 'number' && Number.isFinite(val)) numAtX0 = String(Number(val.toPrecision(10)));
      }
      return { ok: true, symbolic: simplified, numAtX0 };
    } catch (err) {
      return { ok: false, symbolic: '', error: err instanceof Error ? err.message : 'Invalid expression' };
    }
  };

  const computeIntegral = () => {
    try {
      const sym = runCasOperation(expr, 'INT', 'x');
      const a = Number(math.evaluate(preprocessExpression(lowerLim || '0')));
      const b = Number(math.evaluate(preprocessExpression(upperLim || '1')));
      const compiled = math.compile(preprocessExpression(expr));
      const f = (x: number) => Number(compiled.evaluate({ x, pi: Math.PI, e: Math.E }));
      // Composite Simpson n=400
      const n = 400;
      const h = (b - a) / n;
      let sum = f(a) + f(b);
      for (let i = 1; i < n; i++) {
        sum += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
      }
      const definiteVal = (h / 3) * sum;
      return {
        ok: true,
        indefinite: sym.ok ? sym.symbolic : 'Non-elementary antiderivative',
        definite: Number.isFinite(definiteVal) ? String(Number(definiteVal.toPrecision(10))) : 'Divergent / Undefined',
        a,
        b,
      };
    } catch (err) {
      return { ok: false, indefinite: '', definite: '', error: err instanceof Error ? err.message : 'Invalid integral' };
    }
  };

  const computeLimit = () => {
    try {
      const compiled = math.compile(preprocessExpression(expr));
      const f = (x: number) => Number(compiled.evaluate({ x, pi: Math.PI, e: Math.E }));

      if (limitSide === '+inf' || limitSide === '-inf') {
        const sign = limitSide === '+inf' ? 1 : -1;
        const pts = [1e2, 1e3, 1e4, 1e5, 1e6].map((m) => ({ x: sign * m, y: f(sign * m) }));
        const last = pts[pts.length - 1].y;
        const prev = pts[pts.length - 2].y;
        const converged = Number.isFinite(last) && Math.abs(last - prev) < 1e-4;
        return {
          ok: true,
          value: converged ? String(Number(last.toPrecision(8))) : Math.abs(last) > 1e8 ? (last > 0 ? '+∞' : '-∞') : 'Oscillates / Does not converge',
          samples: pts.map((p) => `f(${p.x}) = ${Number.isFinite(p.y) ? p.y.toPrecision(7) : 'undef'}`),
        };
      }

      const target = Number(math.evaluate(preprocessExpression(limitApproach || '0')));
      const hs = [1e-2, 1e-4, 1e-6, 1e-8];
      const left = hs.map((h) => f(target - h));
      const right = hs.map((h) => f(target + h));
      const lVal = left[left.length - 1];
      const rVal = right[right.length - 1];

      let summary = '';
      if (limitSide === 'left') summary = Number.isFinite(lVal) ? String(Number(lVal.toPrecision(8))) : 'Diverges';
      else if (limitSide === 'right') summary = Number.isFinite(rVal) ? String(Number(rVal.toPrecision(8))) : 'Diverges';
      else {
        if (Number.isFinite(lVal) && Number.isFinite(rVal) && Math.abs(lVal - rVal) < 1e-4) {
          summary = String(Number(((lVal + rVal) / 2).toPrecision(8)));
        } else {
          summary = `Does not exist (L⁻=${Number.isFinite(lVal) ? lVal.toPrecision(5) : '∞'}, L⁺=${Number.isFinite(rVal) ? rVal.toPrecision(5) : '∞'})`;
        }
      }

      return {
        ok: true,
        value: summary,
        samples: [
          `Left (x→${target}⁻): ${left.map((v) => (Number.isFinite(v) ? v.toPrecision(6) : 'undef')).join(' → ')}`,
          `Right (x→${target}⁺): ${right.map((v) => (Number.isFinite(v) ? v.toPrecision(6) : 'undef')).join(' → ')}`,
        ],
      };
    } catch (err) {
      return { ok: false, value: '', samples: [], error: err instanceof Error ? err.message : 'Invalid expression' };
    }
  };

  const diffRes = tab === 'diff' ? computeDerivative() : null;
  const intRes = tab === 'int' ? computeIntegral() : null;
  const limRes = tab === 'limit' ? computeLimit() : null;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Calculus Tools</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Symbolic & numerical differentiation, definite/indefinite integration, and directional limits
        </p>
      </div>

      <div className="flex gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#1B1F28] border border-slate-200 dark:border-slate-800 w-fit">
        {(
          [
            ['diff', 'Differentiation'],
            ['int', 'Integration'],
            ['limit', 'Limits'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === id
                ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-4">
        <label className="block space-y-1">
          <span className="text-xs text-slate-500">Function f(x)</span>
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3.5 py-2.5 font-mono text-sm"
          />
        </label>

        {tab === 'diff' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
            <label className="space-y-1">
              <span className="text-xs text-slate-500">Derivative Order (1st to 5th)</span>
              <select
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              >
                <option value={1}>1st Derivative (d/dx)</option>
                <option value={2}>2nd Derivative (d²/dx²)</option>
                <option value={3}>3rd Derivative (d³/dx³)</option>
                <option value={4}>4th Derivative (d⁴/dx⁴)</option>
                <option value={5}>5th Derivative (d⁵/dx⁵)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-500">Evaluate at x₀</span>
              <input
                type="number"
                value={evalPoint}
                onChange={(e) => setEvalPoint(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              />
            </label>
          </div>
        )}

        {tab === 'int' && (
          <div className="grid grid-cols-2 gap-3 font-mono">
            <label className="space-y-1">
              <span className="text-xs text-slate-500">Lower Limit (a)</span>
              <input
                type="text"
                value={lowerLim}
                onChange={(e) => setLowerLim(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-500">Upper Limit (b)</span>
              <input
                type="text"
                value={upperLim}
                onChange={(e) => setUpperLim(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              />
            </label>
          </div>
        )}

        {tab === 'limit' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
            <label className="space-y-1">
              <span className="text-xs text-slate-500">Direction / Type</span>
              <select
                value={limitSide}
                onChange={(e) => setLimitSide(e.target.value as typeof limitSide)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
              >
                <option value="two">Two-sided (x → a)</option>
                <option value="left">Left-hand (x → a⁻)</option>
                <option value="right">Right-hand (x → a⁺)</option>
                <option value="+inf">Positive Infinity (x → +∞)</option>
                <option value="-inf">Negative Infinity (x → -∞)</option>
              </select>
            </label>
            {(limitSide === 'two' || limitSide === 'left' || limitSide === 'right') && (
              <label className="space-y-1">
                <span className="text-xs text-slate-500">Target value (a)</span>
                <input
                  type="text"
                  value={limitApproach}
                  onChange={(e) => setLimitApproach(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-3 py-2 text-sm"
                />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Calculus Output */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
        {diffRes && (
          diffRes.ok ? (
            <>
              <div className="text-xs font-semibold text-indigo-500 uppercase tracking-wider">
                Order-{order} Symbolic Derivative
              </div>
              <div className="p-3 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] border border-slate-300 dark:border-slate-800 font-mono text-base font-bold text-slate-900 dark:text-emerald-300 break-all">
                d{order > 1 ? `^${order}` : ''}/dx{order > 1 ? `^${order}` : ''} = {diffRes.symbolic}
              </div>
              {diffRes.numAtX0 !== null && (
                <div className="text-sm font-mono text-slate-700 dark:text-slate-200">
                  Value at x = {evalPoint}: <span className="font-bold">{diffRes.numAtX0}</span>
                </div>
              )}
            </>
          ) : (
            <div className="text-sm font-mono text-rose-500">{diffRes.error}</div>
          )
        )}

        {intRes && (
          intRes.ok ? (
            <>
              <div className="text-xs font-semibold text-indigo-500 uppercase tracking-wider">
                Definite & Indefinite Integral
              </div>
              <div className="p-3 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] border border-slate-300 dark:border-slate-800 font-mono text-base font-bold text-slate-900 dark:text-emerald-300">
                ∫[{lowerLim}, {upperLim}] ({expr}) dx ≈ {intRes.definite}
              </div>
              <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                Symbolic Antiderivative: <span className="font-semibold">{intRes.indefinite}</span>
              </div>
            </>
          ) : (
            <div className="text-sm font-mono text-rose-500">{intRes.error}</div>
          )
        )}

        {limRes && (
          limRes.ok ? (
            <>
              <div className="text-xs font-semibold text-indigo-500 uppercase tracking-wider">Limit Evaluation</div>
              <div className="p-3 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] border border-slate-300 dark:border-slate-800 font-mono text-base font-bold text-slate-900 dark:text-emerald-300">
                lim = {limRes.value}
              </div>
              <div className="space-y-1">
                {limRes.samples.map((s, idx) => (
                  <div key={idx} className="text-xs font-mono text-slate-600 dark:text-slate-400">
                    {s}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-sm font-mono text-rose-500">{limRes.error}</div>
          )
        )}
      </div>
    </div>
  );
};
