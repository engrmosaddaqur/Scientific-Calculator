import React, { useState } from 'react';
import { AngleMode } from '../types/calculator';
import {
  complexAnalysis,
  formatComplex,
  formatNumClean,
  vectorOps,
} from '../engine/matrixVectorComplex';

export const VectorModule: React.FC<{ angleMode: AngleMode }> = ({ angleMode }) => {
  const [dim, setDim] = useState<2 | 3>(3);
  const [u, setU] = useState<[string, string, string]>(['3', '4', '0']);
  const [v, setV] = useState<[string, string, string]>(['1', '-2', '5']);
  const [scalar, setScalar] = useState('2');

  const uNums = u.slice(0, dim).map((x) => parseFloat(x) || 0);
  const vNums = v.slice(0, dim).map((x) => parseFloat(x) || 0);
  const k = parseFloat(scalar) || 1;
  const res = vectorOps(uNums, vNums, angleMode);
  const fmtVec = (arr: number[]) => `⟨ ${arr.map((n) => formatNumClean(n, 6)).join(', ')} ⟩`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Vector Calculator</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            2D & 3D vector algebra, dot/cross product, magnitude, normalization, angle, and projection
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1B1F28] border border-slate-200 dark:border-slate-800">
          {([2, 3] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDim(d)}
              className={`px-3 py-1 rounded-md text-xs font-mono font-semibold cursor-pointer ${
                dim === d
                  ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white'
                  : 'text-slate-500'
              }`}
            >
              {d}D
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { label: 'Vector u', vals: u, setter: setU },
          { label: 'Vector v', vals: v, setter: setV },
        ].map((vec) => (
          <div
            key={vec.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-slate-500 uppercase">{vec.label}</div>
            <div className="grid grid-cols-3 gap-2 font-mono">
              {['x (î)', 'y (ĵ)', 'z (k̂)'].slice(0, dim).map((comp, idx) => (
                <label key={comp} className="space-y-1">
                  <span className="text-[11px] text-slate-500">{comp}</span>
                  <input
                    type="number"
                    value={vec.vals[idx]}
                    onChange={(e) => {
                      const next = [...vec.vals] as [string, string, string];
                      next[idx] = e.target.value;
                      vec.setter(next);
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm"
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-slate-500">Scalar k:</span>
          <input
            type="number"
            value={scalar}
            onChange={(e) => setScalar(e.target.value)}
            className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs">
          {[
            ['u + v', fmtVec(res.add)],
            ['u − v', fmtVec(res.sub)],
            [`${k}·u`, fmtVec(uNums.map((x) => x * k))],
            ['Dot Product (u · v)', formatNumClean(res.dot, 8)],
            ['Cross Product (u × v)', res.cross ? fmtVec(res.cross) : '—'],
            ['Magnitude |u|, |v|', `|u| = ${formatNumClean(res.magU, 7)},  |v| = ${formatNumClean(res.magV, 7)}`],
            ['Unit Vector û', fmtVec(res.unitU)],
            [`Angle θ (${angleMode})`, `${formatNumClean(res.angle, 7)}${angleMode === 'DEG' ? '°' : ''}`],
            ['Scalar Proj comp_v(u)', formatNumClean(res.projScalar, 7)],
            ['Vector Proj proj_v(u)', fmtVec(res.projVec)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800 flex flex-col gap-1"
            >
              <span className="text-slate-500 font-sans text-[11px]">{label}</span>
              <span className="font-bold text-sm text-slate-900 dark:text-emerald-300">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ComplexModule: React.FC<{ angleMode: AngleMode }> = ({ angleMode }) => {
  const [inputMode, setInputMode] = useState<'rect' | 'polar'>('rect');
  const [re1, setRe1] = useState('3');
  const [im1, setIm1] = useState('4');
  const [r1, setR1] = useState('5');
  const [th1, setTh1] = useState('53.13');
  const [re2, setRe2] = useState('1');
  const [im2, setIm2] = useState('-2');
  const [nPow, setNPow] = useState('3');

  const toRad = (ang: number) =>
    angleMode === 'DEG' ? (ang * Math.PI) / 180 : angleMode === 'GRAD' ? (ang * Math.PI) / 200 : ang;

  const z1 =
    inputMode === 'rect'
      ? { re: parseFloat(re1) || 0, im: parseFloat(im1) || 0 }
      : {
          re: (parseFloat(r1) || 0) * Math.cos(toRad(parseFloat(th1) || 0)),
          im: (parseFloat(r1) || 0) * Math.sin(toRad(parseFloat(th1) || 0)),
        };
  const z2 = { re: parseFloat(re2) || 0, im: parseFloat(im2) || 0 };
  const n = parseInt(nPow, 10) || 2;
  const res = complexAnalysis(z1, z2, n, angleMode);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Complex Number Calculator</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Rectangular, Polar, Euler forms, arithmetic, powers, and all nth complex roots
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1B1F28] border border-slate-200 dark:border-slate-800">
          {(['rect', 'polar'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setInputMode(m)}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                inputMode === m ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white' : 'text-slate-500'
              }`}
            >
              {m === 'rect' ? 'Rectangular (a + bi)' : 'Polar (r ∠ θ)'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-2.5 font-mono">
          <div className="text-xs font-sans font-semibold text-slate-500">z₁ Input</div>
          {inputMode === 'rect' ? (
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Re(z₁)</span>
                <input
                  type="number"
                  value={re1}
                  onChange={(e) => setRe1(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Im(z₁)</span>
                <input
                  type="number"
                  value={im1}
                  onChange={(e) => setIm1(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Modulus r</span>
                <input
                  type="number"
                  value={r1}
                  onChange={(e) => setR1(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-slate-500">Angle θ ({angleMode})</span>
                <input
                  type="number"
                  value={th1}
                  onChange={(e) => setTh1(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm"
                />
              </label>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-2.5 font-mono">
          <div className="text-xs font-sans font-semibold text-slate-500">z₂ & Power/Root Order n</div>
          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Re(z₂)</span>
              <input
                type="number"
                value={re2}
                onChange={(e) => setRe2(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">Im(z₂)</span>
              <input
                type="number"
                value={im2}
                onChange={(e) => setIm2(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-slate-500">n</span>
              <input
                type="number"
                value={nPow}
                onChange={(e) => setNPow(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2.5 py-2 text-sm"
              />
            </label>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 font-mono">
        {[
          ['Rectangular z₁', formatComplex(z1)],
          ['Modulus |z₁|', formatNumClean(res.mod1, 8)],
          [`Argument arg(z₁) (${angleMode})`, formatNumClean(res.argDisplay1, 7)],
          ['Conjugate z̄₁', formatComplex(res.conj1)],
          ['Polar Form', res.polar1],
          ['Euler Form', res.euler1],
          ['z₁ + z₂', formatComplex(res.add)],
          ['z₁ − z₂', formatComplex(res.sub)],
          ['z₁ × z₂', formatComplex(res.mul)],
          ['z₁ ÷ z₂', res.div ? formatComplex(res.div) : 'Undefined (div by 0)'],
          [`z₁^${n}`, formatComplex(res.powResult)],
        ].map(([lbl, val]) => (
          <div
            key={lbl}
            className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D0F13] border border-slate-200 dark:border-slate-800"
          >
            <div className="text-[11px] font-sans text-slate-500">{lbl}</div>
            <div className="text-sm font-bold text-slate-900 dark:text-emerald-300 mt-0.5 break-all">{val}</div>
          </div>
        ))}
      </div>

      {/* nth roots */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-2">
        <div className="text-xs font-semibold text-slate-500 uppercase">
          All {res.rootN}-th Complex Roots of z₁
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 font-mono text-xs">
          {res.roots.map((rt, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            >
              w{idx} = <span className="font-bold">{formatComplex(rt, 5)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
