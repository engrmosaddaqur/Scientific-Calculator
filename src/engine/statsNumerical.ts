import { all, create } from 'mathjs';
import { preprocessExpression } from './mathCore';

const math = create(all);

export interface StatsSummary {
  count: number;
  sum: number;
  mean: number;
  median: number;
  mode: number[];
  min: number;
  max: number;
  range: number;
  popVariance: number;
  sampleVariance: number;
  popStdDev: number;
  sampleStdDev: number;
  q1: number;
  q3: number;
  iqr: number;
  percentileVal: number;
  bins: { label: string; count: number }[];
}

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function computeStatistics(rawData: { value: number; freq: number }[], percentile = 90): StatsSummary | null {
  const expanded: number[] = [];
  for (const item of rawData) {
    if (!Number.isFinite(item.value) || !Number.isFinite(item.freq) || item.freq <= 0) continue;
    const f = Math.min(1000, Math.round(item.freq));
    for (let i = 0; i < f; i++) expanded.push(item.value);
  }
  if (expanded.length === 0) return null;

  const sorted = [...expanded].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const median = quantile(sorted, 0.5);

  const freqMap = new Map<number, number>();
  let maxFreq = 0;
  for (const x of sorted) {
    const c = (freqMap.get(x) || 0) + 1;
    freqMap.set(x, c);
    if (c > maxFreq) maxFreq = c;
  }
  const mode = maxFreq > 1 ? Array.from(freqMap.entries()).filter(([, c]) => c === maxFreq).map(([v]) => v) : [];

  const min = sorted[0];
  const max = sorted[n - 1];
  const range = max - min;
  const sqDiff = sorted.reduce((acc, x) => acc + (x - mean) ** 2, 0);
  const popVariance = sqDiff / n;
  const sampleVariance = n > 1 ? sqDiff / (n - 1) : 0;
  const popStdDev = Math.sqrt(popVariance);
  const sampleStdDev = Math.sqrt(sampleVariance);

  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1;
  const percentileVal = quantile(sorted, Math.min(100, Math.max(0, percentile)) / 100);

  // Build 5 histogram bins
  const binCount = Math.min(6, Math.max(1, new Set(sorted).size));
  const bins: { label: string; count: number }[] = [];
  if (range === 0) {
    bins.push({ label: String(min), count: n });
  } else {
    const width = range / binCount;
    for (let i = 0; i < binCount; i++) {
      const lo = min + i * width;
      const hi = i === binCount - 1 ? max : min + (i + 1) * width;
      const count = sorted.filter((x) => (i === binCount - 1 ? x >= lo && x <= hi : x >= lo && x < hi)).length;
      bins.push({
        label: `${Number(lo.toPrecision(3))}–${Number(hi.toPrecision(3))}`,
        count,
      });
    }
  }

  return {
    count: n,
    sum,
    mean,
    median,
    mode,
    min,
    max,
    range,
    popVariance,
    sampleVariance,
    popStdDev,
    sampleStdDev,
    q1,
    q3,
    iqr,
    percentileVal,
    bins,
  };
}

export function computeLinearRegression(points: { x: number; y: number }[]) {
  const n = points.length;
  if (n < 2) return null;
  const meanX = points.reduce((s, p) => s + p.x, 0) / n;
  const meanY = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const slope = sxx !== 0 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;
  const covariance = n > 1 ? sxy / (n - 1) : 0;
  const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
  const r2 = r * r;
  return { slope, intercept, r, r2, covariance, meanX, meanY };
}

// Error function for Normal CDF
function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
  return sign * y;
}

export function normalDist(x: number, mu: number, sigma: number) {
  if (sigma <= 0) throw new Error('Standard deviation σ must be > 0.');
  const z = (x - mu) / sigma;
  const pdf = Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  const cdf = 0.5 * (1 + erf(z / Math.SQRT2));
  return { z, pdf, cdf, upperTail: 1 - cdf };
}

function logFact(n: number): number {
  let s = 0;
  for (let i = 2; i <= n; i++) s += Math.log(i);
  return s;
}

export function binomialDist(k: number, n: number, p: number) {
  if (n < 0 || k < 0 || k > n || p < 0 || p > 1) throw new Error('Invalid Binomial parameters.');
  const pmfAt = (i: number) => {
    const logC = logFact(n) - logFact(i) - logFact(n - i);
    return Math.exp(logC + i * Math.log(p || 1e-300) + (n - i) * Math.log(1 - p || 1e-300));
  };
  const pmf = p === 0 ? (k === 0 ? 1 : 0) : p === 1 ? (k === n ? 1 : 0) : pmfAt(k);
  let cdf = 0;
  for (let i = 0; i <= k; i++) {
    cdf += p === 0 ? (i === 0 ? 1 : 0) : p === 1 ? (i === n ? 1 : 0) : pmfAt(i);
  }
  return { pmf, cdf, mean: n * p, variance: n * p * (1 - p) };
}

export function poissonDist(k: number, lambda: number) {
  if (k < 0 || lambda <= 0) throw new Error('Invalid Poisson parameters (k ≥ 0, λ > 0).');
  const pmfAt = (i: number) => Math.exp(-lambda + i * Math.log(lambda) - logFact(i));
  const pmf = pmfAt(k);
  let cdf = 0;
  for (let i = 0; i <= k; i++) cdf += pmfAt(i);
  return { pmf, cdf, mean: lambda, variance: lambda };
}

// NUMERICAL ANALYSIS
export interface IterationRow {
  iter: number;
  x: number;
  fx: number;
  error: number;
}

export function runRootFindingMethod(
  method: 'newton' | 'bisection' | 'secant',
  expr: string,
  a: number,
  b: number,
  tol = 1e-7,
  maxIter = 50
): { ok: boolean; root?: number; converged: boolean; rows: IterationRow[]; error?: string } {
  try {
    const pre = preprocessExpression(expr);
    const compiled = math.compile(pre);
    const f = (x: number) => Number(compiled.evaluate({ x, pi: Math.PI, e: Math.E }));
    const rows: IterationRow[] = [];

    if (method === 'newton') {
      const dfCompiled = math.derivative(pre, 'x').compile();
      const df = (x: number) => Number(dfCompiled.evaluate({ x, pi: Math.PI, e: Math.E }));
      let x = a;
      for (let i = 1; i <= maxIter; i++) {
        const fx = f(x);
        const dfx = df(x);
        if (!Number.isFinite(fx) || !Number.isFinite(dfx) || Math.abs(dfx) < 1e-14) {
          return { ok: false, converged: false, rows, error: 'Derivative vanished or non-finite value.' };
        }
        const next = x - fx / dfx;
        const err = Math.abs(next - x);
        rows.push({ iter: i, x: next, fx: f(next), error: err });
        x = next;
        if (err < tol || Math.abs(f(x)) < tol) {
          return { ok: true, root: x, converged: true, rows };
        }
      }
      return { ok: true, root: x, converged: false, rows };
    }

    if (method === 'bisection') {
      let lo = a, hi = b;
      let flo = f(lo);
      const fhi = f(hi);
      if (flo * fhi > 0) {
        return { ok: false, converged: false, rows: [], error: 'f(a) and f(b) must have opposite signs for Bisection.' };
      }
      let mid = lo;
      for (let i = 1; i <= maxIter; i++) {
        mid = 0.5 * (lo + hi);
        const fmid = f(mid);
        const err = 0.5 * Math.abs(hi - lo);
        rows.push({ iter: i, x: mid, fx: fmid, error: err });
        if (err < tol || Math.abs(fmid) < tol) {
          return { ok: true, root: mid, converged: true, rows };
        }
        if (flo * fmid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          flo = fmid;
        }
      }
      return { ok: true, root: mid, converged: false, rows };
    }

    // Secant method
    let x0 = a, x1 = b;
    for (let i = 1; i <= maxIter; i++) {
      const f0 = f(x0), f1 = f(x1);
      if (Math.abs(f1 - f0) < 1e-14) {
        return { ok: false, converged: false, rows, error: 'Secant denominator too small.' };
      }
      const x2 = x1 - (f1 * (x1 - x0)) / (f1 - f0);
      const err = Math.abs(x2 - x1);
      rows.push({ iter: i, x: x2, fx: f(x2), error: err });
      if (err < tol || Math.abs(f(x2)) < tol) {
        return { ok: true, root: x2, converged: true, rows };
      }
      x0 = x1;
      x1 = x2;
    }
    return { ok: true, root: x1, converged: false, rows };
  } catch (err) {
    return { ok: false, converged: false, rows: [], error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}

export function numericalIntegrateRules(expr: string, a: number, b: number, n: number) {
  const pre = preprocessExpression(expr);
  const compiled = math.compile(pre);
  const f = (x: number) => Number(compiled.evaluate({ x, pi: Math.PI, e: Math.E }));
  const steps = Math.max(2, n % 2 === 0 ? n : n + 1);
  const h = (b - a) / steps;

  // Trapezoidal
  let trap = 0.5 * (f(a) + f(b));
  for (let i = 1; i < steps; i++) trap += f(a + i * h);
  trap *= h;

  // Simpson's 1/3
  let simp = f(a) + f(b);
  for (let i = 1; i < steps; i++) {
    simp += (i % 2 === 0 ? 2 : 4) * f(a + i * h);
  }
  simp *= h / 3;

  // Simpson's 3/8 (n divisible by 3)
  const n3 = Math.max(3, Math.round(n / 3) * 3);
  const h3 = (b - a) / n3;
  let simp38 = f(a) + f(b);
  for (let i = 1; i < n3; i++) {
    simp38 += (i % 3 === 0 ? 2 : 3) * f(a + i * h3);
  }
  simp38 *= (3 * h3) / 8;

  return { trapezoidal: trap, simpson13: simp, simpson38: simp38, stepsUsed: steps };
}

export function lagrangeInterpolation(points: { x: number; y: number }[], targetX: number): { y: number; terms: string[] } {
  let result = 0;
  const terms: string[] = [];
  for (let i = 0; i < points.length; i++) {
    let li = 1;
    for (let j = 0; j < points.length; j++) {
      if (i !== j) {
        if (Math.abs(points[i].x - points[j].x) < 1e-12) throw new Error('Duplicate x coordinates.');
        li *= (targetX - points[j].x) / (points[i].x - points[j].x);
      }
    }
    result += points[i].y * li;
    terms.push(`L${i}(${targetX}) = ${Number(li.toPrecision(6))} · y${i}(${points[i].y})`);
  }
  return { y: result, terms };
}
