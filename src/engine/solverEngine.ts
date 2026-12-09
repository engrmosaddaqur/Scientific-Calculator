import { all, create } from 'mathjs';
import { preprocessExpression } from './mathCore';

const math = create(all);

export interface RootSolution {
  label: string;
  value: string;
  isComplex: boolean;
  numeric?: number;
}

export interface SolverOutput {
  ok: boolean;
  equationTitle: string;
  roots: RootSolution[];
  solutionCount: string;
  steps: string[];
  verification: string[];
  error?: string;
}

export function solveLinear(a: number, b: number, c = 0): SolverOutput {
  // ax + b = c -> ax + (b - c) = 0
  const effB = b - c;
  if (Math.abs(a) < 1e-14) {
    if (Math.abs(effB) < 1e-14) {
      return {
        ok: true,
        equationTitle: `${a}x + ${b} = ${c}`,
        roots: [{ label: 'x', value: 'All Real Numbers (∞ solutions)', isComplex: false }],
        solutionCount: 'Infinite solutions (Identity)',
        steps: ['0·x = 0 holds for every real x.'],
        verification: ['LHS = RHS for all x ∈ ℝ'],
      };
    }
    return {
      ok: true,
      equationTitle: `${a}x + ${b} = ${c}`,
      roots: [],
      solutionCount: '0 solutions (Inconsistent)',
      steps: [`${effB} = 0 is a contradiction.`],
      verification: ['No value of x satisfies the equation.'],
    };
  }
  const x = -effB / a;
  const xClean = Number(x.toPrecision(10));
  const check = a * x + b;
  return {
    ok: true,
    equationTitle: `${a}x + ${b} = ${c}`,
    roots: [{ label: 'x', value: String(xClean), isComplex: false, numeric: x }],
    solutionCount: '1 real solution',
    steps: [
      `Isolate x term: ${a}x = ${c} - (${b}) = ${Number((c - b).toPrecision(10))}`,
      `Divide by ${a}: x = ${Number((c - b).toPrecision(10))} / ${a} = ${xClean}`,
    ],
    verification: [`${a}(${xClean}) + ${b} = ${Number(check.toPrecision(10))} (expected ${c})`],
  };
}

export function solveQuadratic(a: number, b: number, c: number): SolverOutput {
  if (Math.abs(a) < 1e-14) return solveLinear(b, c, 0);
  const disc = b * b - 4 * a * c;
  const twoA = 2 * a;
  const discClean = Number(disc.toPrecision(10));

  if (disc > 1e-12) {
    const sqrtD = Math.sqrt(disc);
    const x1 = (-b + sqrtD) / twoA;
    const x2 = (-b - sqrtD) / twoA;
    const x1c = Number(x1.toPrecision(10));
    const x2c = Number(x2.toPrecision(10));
    return {
      ok: true,
      equationTitle: `${a}x² + ${b}x + ${c} = 0`,
      roots: [
        { label: 'x₁', value: String(x1c), isComplex: false, numeric: x1 },
        { label: 'x₂', value: String(x2c), isComplex: false, numeric: x2 },
      ],
      solutionCount: '2 distinct real roots',
      steps: [
        `Discriminant Δ = b² - 4ac = (${b})² - 4(${a})(${c}) = ${discClean}`,
        `Since Δ > 0, there are two real roots: x = (-b ± √Δ) / (2a)`,
        `x₁ = (${-b} + ${Number(sqrtD.toPrecision(8))}) / ${twoA} = ${x1c}`,
        `x₂ = (${-b} - ${Number(sqrtD.toPrecision(8))}) / ${twoA} = ${x2c}`,
      ],
      verification: [
        `f(${x1c}) = ${Number((a * x1 * x1 + b * x1 + c).toExponential(2))}`,
        `f(${x2c}) = ${Number((a * x2 * x2 + b * x2 + c).toExponential(2))}`,
      ],
    };
  }

  if (Math.abs(disc) <= 1e-12) {
    const x = -b / twoA;
    const xc = Number(x.toPrecision(10));
    return {
      ok: true,
      equationTitle: `${a}x² + ${b}x + ${c} = 0`,
      roots: [{ label: 'x₁ = x₂', value: String(xc), isComplex: false, numeric: x }],
      solutionCount: '1 repeated real root (multiplicity 2)',
      steps: [
        `Discriminant Δ = 0`,
        `x = -b / (2a) = ${-b} / ${twoA} = ${xc}`,
      ],
      verification: [`f(${xc}) = ${Number((a * x * x + b * x + c).toExponential(2))}`],
    };
  }

  const re = -b / twoA;
  const im = Math.sqrt(-disc) / Math.abs(twoA);
  const rec = Number(re.toPrecision(8));
  const imc = Number(im.toPrecision(8));
  return {
    ok: true,
    equationTitle: `${a}x² + ${b}x + ${c} = 0`,
    roots: [
      { label: 'x₁', value: `${rec} + ${imc}i`, isComplex: true },
      { label: 'x₂', value: `${rec} − ${imc}i`, isComplex: true },
    ],
    solutionCount: '2 complex conjugate roots',
    steps: [
      `Discriminant Δ = ${discClean} < 0`,
      `Real part: -b / (2a) = ${rec}`,
      `Imaginary part: √|Δ| / (2a) = ${imc}`,
    ],
    verification: [
      `Sum of roots x₁ + x₂ = ${Number((2 * re).toPrecision(8))} (equals -b/a = ${Number((-b / a).toPrecision(8))})`,
      `Product x₁·x₂ = ${Number((re * re + im * im).toPrecision(8))} (equals c/a = ${Number((c / a).toPrecision(8))})`,
    ],
  };
}

// Durand-Kerner complex polynomial root finder: coeffs = [a_n, a_{n-1}, ..., a_0]
export function solvePolynomial(coeffsDesc: number[]): SolverOutput {
  const coeffs = [...coeffsDesc];
  while (coeffs.length > 1 && Math.abs(coeffs[0]) < 1e-12) coeffs.shift();
  const deg = coeffs.length - 1;
  if (deg <= 0) {
    return { ok: false, equationTitle: 'Polynomial', roots: [], solutionCount: '0', steps: [], verification: [], error: 'Degree must be ≥ 1.' };
  }
  if (deg === 1) return solveLinear(coeffs[0], coeffs[1], 0);
  if (deg === 2) return solveQuadratic(coeffs[0], coeffs[1], coeffs[2]);

  // Normalize monic
  const lead = coeffs[0];
  const monic = coeffs.map((c) => c / lead);
  const evalPoly = (z: { re: number; im: number }) => {
    let re = 1, im = 0;
    for (let i = 1; i < monic.length; i++) {
      const nextRe = re * z.re - im * z.im + monic[i];
      const nextIm = re * z.im + im * z.re;
      re = nextRe;
      im = nextIm;
    }
    return { re, im };
  };

  // Initialize roots on circle of Cauchy bound
  const R = 1 + Math.max(...monic.slice(1).map((c) => Math.abs(c)));
  const scale = Math.min(R, 3);
  const roots = Array.from({ length: deg }, (_, k) => {
    const angle = (2 * Math.PI * k) / deg + 0.37;
    return { re: scale * Math.cos(angle), im: scale * Math.sin(angle) };
  });

  for (let iter = 0; iter < 150; iter++) {
    let maxStep = 0;
    for (let i = 0; i < deg; i++) {
      const zi = roots[i];
      const pzi = evalPoly(zi);
      let denRe = 1, denIm = 0;
      for (let j = 0; j < deg; j++) {
        if (i === j) continue;
        const dx = zi.re - roots[j].re;
        const dy = zi.im - roots[j].im;
        const nr = denRe * dx - denIm * dy;
        const ni = denRe * dy + denIm * dx;
        denRe = nr;
        denIm = ni;
      }
      const denomMag2 = denRe * denRe + denIm * denIm || 1e-18;
      const dRe = (pzi.re * denRe + pzi.im * denIm) / denomMag2;
      const dIm = (pzi.im * denRe - pzi.re * denIm) / denomMag2;
      roots[i] = { re: zi.re - dRe, im: zi.im - dIm };
      maxStep = Math.max(maxStep, Math.hypot(dRe, dIm));
    }
    if (maxStep < 1e-12) break;
  }

  let realCount = 0;
  let complexCount = 0;
  const formatted: RootSolution[] = roots.map((z, idx) => {
    const re = Math.abs(z.re) < 1e-9 ? 0 : z.re;
    const im = Math.abs(z.im) < 1e-7 ? 0 : z.im;
    if (im === 0) {
      realCount++;
      return { label: `x${idx + 1}`, value: String(Number(re.toPrecision(8))), isComplex: false, numeric: re };
    }
    complexCount++;
    const sign = im >= 0 ? '+' : '−';
    return {
      label: `x${idx + 1}`,
      value: `${Number(re.toPrecision(7))} ${sign} ${Number(Math.abs(im).toPrecision(7))}i`,
      isComplex: true,
    };
  });

  const verification = roots.map((z, idx) => {
    const res = evalPoly(z);
    const err = Math.hypot(res.re, res.im);
    return `|P(x${idx + 1})| = ${err.toExponential(2)}`;
  });

  return {
    ok: true,
    equationTitle: `Degree-${deg} Polynomial Equation`,
    roots: formatted,
    solutionCount: `${deg} total (${realCount} real, ${complexCount} complex)`,
    steps: [
      `Normalized monic polynomial of degree ${deg}.`,
      `Computed all ${deg} roots via Durand-Kerner iterative complex root solver.`,
    ],
    verification,
  };
}

export function solveLinearSystem(matrixA: number[][], vecB: number[]): SolverOutput {
  const n = vecB.length;
  const aug = matrixA.map((row, i) => [...row, vecB[i]]);
  const steps: string[] = [];

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivot][col])) pivot = r;
    }
    if (Math.abs(aug[pivot][col]) < 1e-12) {
      return {
        ok: false,
        equationTitle: `${n}×${n} Linear System`,
        roots: [],
        solutionCount: 'Singular System (0 or ∞ solutions)',
        steps: ['Coefficient matrix is singular (det = 0). No unique solution exists.'],
        verification: [],
        error: 'System is singular or linearly dependent.',
      };
    }
    if (pivot !== col) {
      [aug[col], aug[pivot]] = [aug[pivot], aug[col]];
      steps.push(`Swapped row R${col + 1} ↔ R${pivot + 1}`);
    }
    const pivVal = aug[col][col];
    for (let j = col; j <= n; j++) aug[col][j] /= pivVal;
    for (let r = 0; r < n; r++) {
      if (r !== col && Math.abs(aug[r][col]) > 1e-12) {
        const factor = aug[r][col];
        for (let j = col; j <= n; j++) aug[r][j] -= factor * aug[col][j];
      }
    }
    steps.push(`Eliminated column ${col + 1} using pivot R${col + 1}`);
  }

  const varNames = n === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
  const sol = aug.map((row) => row[n]);
  const roots: RootSolution[] = sol.map((val, i) => ({
    label: varNames[i] || `x${i + 1}`,
    value: String(Number(val.toPrecision(10))),
    isComplex: false,
    numeric: val,
  }));

  const verification = matrixA.map((row, i) => {
    const lhs = row.reduce((acc, aij, j) => acc + aij * sol[j], 0);
    return `Eq ${i + 1}: LHS = ${Number(lhs.toPrecision(8))} (expected ${vecB[i]})`;
  });

  return {
    ok: true,
    equationTitle: `${n}×${n} Simultaneous Linear System`,
    roots,
    solutionCount: `Unique solution (${n} variables)`,
    steps,
    verification,
  };
}

export function solveGeneralEquation(lhs: string, rhs: string, xMin = -50, xMax = 50): SolverOutput {
  try {
    const diffExpr = preprocessExpression(`(${lhs}) - (${rhs || '0'})`);
    const compiled = math.compile(diffExpr);
    const f = (x: number) => {
      const v = compiled.evaluate({ x, pi: Math.PI, e: Math.E });
      return typeof v === 'number' ? v : NaN;
    };

    const roots: number[] = [];
    const samples = 400;
    const step = (xMax - xMin) / samples;
    let prevX = xMin;
    let prevY = f(prevX);

    const refineRoot = (a0: number, b0: number): number | null => {
      let a = a0, b = b0;
      let fa = f(a);
      for (let i = 0; i < 60; i++) {
        const mid = 0.5 * (a + b);
        const fm = f(mid);
        if (!Number.isFinite(fm)) return null;
        if (Math.abs(fm) < 1e-12 || Math.abs(b - a) < 1e-12) return mid;
        if (fa * fm <= 0) {
          b = mid;
        } else {
          a = mid;
          fa = fm;
        }
      }
      return 0.5 * (a + b);
    };

    for (let i = 1; i <= samples; i++) {
      const x = xMin + i * step;
      const y = f(x);
      if (Number.isFinite(prevY) && Number.isFinite(y)) {
        if (Math.abs(y) < 1e-10) {
          if (!roots.some((r) => Math.abs(r - x) < 1e-5)) roots.push(x);
        } else if (prevY * y < 0) {
          const r = refineRoot(prevX, x);
          if (r !== null && Math.abs(f(r)) < 1e-5 && !roots.some((ex) => Math.abs(ex - r) < 1e-5)) {
            roots.push(r);
          }
        }
      }
      prevX = x;
      prevY = y;
    }

    if (roots.length === 0) {
      return {
        ok: true,
        equationTitle: `${lhs} = ${rhs}`,
        roots: [],
        solutionCount: `0 real roots found in [${xMin}, ${xMax}]`,
        steps: [`Scanned [${xMin}, ${xMax}] with ${samples} subintervals.`],
        verification: [],
      };
    }

    return {
      ok: true,
      equationTitle: `${lhs} = ${rhs}`,
      roots: roots.map((r, i) => ({
        label: `x${i + 1}`,
        value: String(Number(r.toPrecision(10))),
        isComplex: false,
        numeric: r,
      })),
      solutionCount: `${roots.length} real root(s) in [${xMin}, ${xMax}]`,
      steps: [
        `Bracketed sign changes over [${xMin}, ${xMax}] across ${samples} intervals.`,
        `Refined each root to 1e-12 tolerance via Bisection.`,
      ],
      verification: roots.map((r, i) => `Residual f(x${i + 1}) = ${f(r).toExponential(2)}`),
    };
  } catch (err) {
    return {
      ok: false,
      equationTitle: `${lhs} = ${rhs}`,
      roots: [],
      solutionCount: '0',
      steps: [],
      verification: [],
      error: err instanceof Error ? err.message : 'Invalid equation',
    };
  }
}
