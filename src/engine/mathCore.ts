import { all, create } from 'mathjs';
import { AngleMode, NumberFormatMode, VariableMap } from '../types/calculator';
import { SLOT_CHAR, toPlainMathExpression } from './mathTemplates';

const math = create(all, {
  number: 'number',
  precision: 64,
});

export interface EvalResult {
  ok: boolean;
  display: string;
  rawNumber?: number;
  fractionStr?: string;
  mixedFractionStr?: string;
  dmsStr?: string;
  isComplex?: boolean;
  complexObj?: { re: number; im: number };
  error?: string;
}

// Helper: Factorial supporting integers up to 170 and Gamma for non-integers if needed
function factorialNum(n: number): number {
  if (n < 0 || !Number.isFinite(n)) throw new Error('Domain Error: Factorial');
  if (Math.abs(n - Math.round(n)) < 1e-12) {
    const k = Math.round(n);
    if (k > 170) throw new Error('Overflow Error');
    let res = 1;
    for (let i = 2; i <= k; i++) res *= i;
    return res;
  }
  return math.gamma(n + 1) as number;
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcmNum(a: number, b: number): number {
  const x = Math.abs(Math.round(a));
  const y = Math.abs(Math.round(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcdNum(x, y)) * y;
}

function nPrNum(n: number, r: number): number {
  const ni = Math.round(n);
  const ri = Math.round(r);
  if (ni < 0 || ri < 0 || ri > ni) throw new Error('Domain Error: nPr');
  let res = 1;
  for (let i = 0; i < ri; i++) res *= ni - i;
  return res;
}

function nCrNum(n: number, r: number): number {
  const ni = Math.round(n);
  const ri = Math.round(r);
  if (ni < 0 || ri < 0 || ri > ni) throw new Error('Domain Error: nCr');
  const k = Math.min(ri, ni - ri);
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (ni - k + i)) / i;
  }
  return Math.round(res);
}

// Continued fraction converter for exact S⇄D display
export function decimalToFraction(value: number, maxDen = 100000): { num: number; den: number } | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value) > 1e9) return null;
  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);
  if (Math.abs(x - Math.round(x)) < 1e-11) {
    return { num: sign * Math.round(x), den: 1 };
  }

  let h1 = 1, h2 = 0;
  let k1 = 0, k2 = 1;
  let b = x;
  for (let i = 0; i < 24; i++) {
    const a = Math.floor(b);
    const auxH = h1;
    h1 = a * h1 + h2;
    h2 = auxH;
    const auxK = k1;
    k1 = a * k1 + k2;
    k2 = auxK;
    if (k1 > maxDen) return null;
    if (Math.abs(x - h1 / k1) < 1e-10) {
      return { num: sign * h1, den: k1 };
    }
    const rem = b - a;
    if (rem < 1e-12) break;
    b = 1 / rem;
  }
  if (k1 <= maxDen && Math.abs(x - h1 / k1) < 1e-8) {
    return { num: sign * h1, den: k1 };
  }
  return null;
}

export function formatFractionStrings(value: number): { fraction?: string; mixed?: string } {
  const f = decimalToFraction(value);
  if (!f || f.den === 1) return {};
  const fraction = `${f.num}/${f.den}`;
  if (Math.abs(f.num) > f.den) {
    const whole = Math.trunc(f.num / f.den);
    const rem = Math.abs(f.num % f.den);
    return { fraction, mixed: `${whole} ${rem}/${f.den}` };
  }
  return { fraction };
}

export function toDMS(degValue: number): string {
  const sign = degValue < 0 ? '-' : '';
  const absVal = Math.abs(degValue);
  const d = Math.floor(absVal);
  const minFloat = (absVal - d) * 60;
  const m = Math.floor(minFloat);
  const s = (minFloat - m) * 60;
  const sRound = Math.round(s * 100) / 100;
  return `${sign}${d}° ${m}' ${sRound}"`;
}

export function formatNumber(
  num: number,
  precision: number,
  formatMode: NumberFormatMode,
  thousandsSep: boolean
): string {
  if (Number.isNaN(num)) return 'NaN';
  if (!Number.isFinite(num)) return num > 0 ? '∞' : '-∞';
  if (Object.is(num, -0) || Math.abs(num) < 1e-14) return '0';

  const applySep = (str: string) => {
    if (!thousandsSep) return str;
    const parts = str.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  };

  if (formatMode === 'FIX') {
    const fixed = num.toFixed(Math.min(Math.max(precision, 0), 12));
    return applySep(fixed);
  }

  if (formatMode === 'SCI') {
    const exp = num.toExponential(Math.max(precision - 1, 1));
    return exp.replace('e+', '×10^').replace('e', '×10^');
  }

  if (formatMode === 'ENG') {
    const abs = Math.abs(num);
    const exp3 = Math.floor(Math.log10(abs) / 3) * 3;
    const mantissa = num / Math.pow(10, exp3);
    const rounded = Number(mantissa.toPrecision(precision));
    return `${rounded}×10^${exp3}`;
  }

  // NORM mode
  const abs = Math.abs(num);
  if ((abs >= 1e12 || (abs > 0 && abs < 1e-9))) {
    const exp = num.toExponential(Math.max(precision - 1, 2));
    return exp.replace(/\.?0+e/, 'e').replace('e+', '×10^').replace('e', '×10^');
  }

  const sig = Number(num.toPrecision(Math.min(Math.max(precision, 2), 13)));
  const str = String(sig);
  return applySep(str);
}

function toRadians(val: number, angleMode: AngleMode): number {
  if (angleMode === 'DEG') return (val * Math.PI) / 180;
  if (angleMode === 'GRAD') return (val * Math.PI) / 200;
  return val;
}

function fromRadians(rad: number, angleMode: AngleMode): number {
  if (angleMode === 'DEG') return (rad * 180) / Math.PI;
  if (angleMode === 'GRAD') return (rad * 200) / Math.PI;
  return rad;
}

// Convert user-friendly scientific expression syntax to valid mathjs expression
export function preprocessExpression(raw: string): string {
  let s = toPlainMathExpression(raw.trim());
  if (!s) return '';

  // Insert implicit * after Ans / PreAns / phi / π before digits, functions, roots, parens, or variables (never before ³ power or boolean ops)
  s = s.replace(/(?<![a-zA-Z0-9_])(PreAns|Ans|phi|π)\s*(?=(?!and\b|or\b|xor\b)(?:³√|[0-9a-zA-Z(√\[π]))/g, '$1*');

  // Replace display symbols (handle multi-char tokens like ³√ before single-char ³)
  s = s
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/•/g, '*')
    .replace(/π/g, 'pi')
    .replace(/∞/g, 'Infinity')
    .replace(/≠/g, '!=')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/¬/g, 'not ')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')
    .replace(/³√\(/g, 'cbrt(')
    .replace(/³√([0-9a-zA-Z.]+)/g, 'cbrt($1)')
    .replace(/√\(/g, 'sqrt(')
    .replace(/√([0-9a-zA-Z.]+)/g, 'sqrt($1)')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁻¹/g, '^(-1)')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
    .replace(/\b(PreAns|Ans|pi|phi|[a-zA-Z])%/g, '($1/100)')
    .replace(/\)%/g, ')/100')
    .replace(/×10\^/g, '*10^')
    .replace(/(\d+(?:\.\d+)?)[eE]([+-]?\d+)(?![a-zA-Z0-9_(])/g, '$1*10^($2)')
    .replace(/(?<![a-zA-Z])log\(/gi, 'log10(')
    .replace(/(?<![a-zA-Z])ln\(/gi, 'log(')
    .replace(/(?<![a-zA-Z])Pol\(/g, 'pol(')
    .replace(/(?<![a-zA-Z])Rec\(/g, 'rec(')
    .replace(/Sin⁻¹\(/gi, 'asin(')
    .replace(/Cos⁻¹\(/gi, 'acos(')
    .replace(/Tan⁻¹\(/gi, 'atan(')
    .replace(/Cot⁻¹\(/gi, 'acot(')
    .replace(/Sinh⁻¹\(/gi, 'asinh(')
    .replace(/Cosh⁻¹\(/gi, 'acosh(')
    .replace(/Tanh⁻¹\(/gi, 'atanh(')
    .replace(/(?<![a-zA-Z])Sin\(/g, 'sin(')
    .replace(/(?<![a-zA-Z])Cos\(/g, 'cos(')
    .replace(/(?<![a-zA-Z])Tan\(/g, 'tan(')
    .replace(/(?<![a-zA-Z])Cot\(/g, 'cot(')
    .replace(/(?<![a-zA-Z])Sec\(/g, 'sec(')
    .replace(/(?<![a-zA-Z])Csc\(/g, 'csc(')
    .replace(/(?<![a-zA-Z])Sinh\(/g, 'sinh(')
    .replace(/(?<![a-zA-Z])Cosh\(/g, 'cosh(')
    .replace(/(?<![a-zA-Z])Tanh\(/g, 'tanh(');

  // Convert nPr / nCr infix syntax like 5P2 or 5C2
  s = s.replace(/(\d+(?:\.\d+)?|\([^)]+\))\s*P\s*(?=\d|\()(\d+(?:\.\d+)?|\([^)]+\))/g, 'nPr($1,$2)');
  s = s.replace(/(\d+(?:\.\d+)?|\([^)]+\))\s*C\s*(?=\d|\()(\d+(?:\.\d+)?|\([^)]+\))/g, 'nCr($1,$2)');

  // Implicit multiplication rules:
  // 1) standalone number followed by (, [, or letter (never split identifiers like log10)
  s = s.replace(/(?<![a-zA-Z0-9_])(\d+(?:\.\d+)?)\s*(?=(\(|\[))/g, '$1*');
  s = s.replace(/(?<![a-zA-Z0-9_])(\d+(?:\.\d+)?)\s*(?=[a-zA-Z_])/g, '$1*');
  // 2) ) followed by (, [, number, or letter
  s = s.replace(/\)\s*(?=(\(|\[))/g, ')*');
  s = s.replace(/\)\s*(?=[0-9a-zA-Z_])/g, ')*');
  // 3) single-letter variable followed by ( (e.g. x(x+1), a(b+c))
  s = s.replace(/(?<![a-zA-Z0-9_])([a-zA-Z])\s*(?=\()/g, '$1*');
  // 4) pi or Ans followed by ( or number
  s = s.replace(/\b(pi|Ans|PreAns)\s*(?=[0-9(])/g, '$1*');

  return s;
}

export function buildScope(
  angleMode: AngleMode,
  variables: VariableMap,
  ansValue: number,
  preAnsValue: number
): Record<string, unknown> {
  const scope: Record<string, unknown> = {
    Ans: ansValue,
    PreAns: preAnsValue,
    ans: ansValue,
    preans: preAnsValue,
    pi: Math.PI,
    e: Math.E,
    phi: (1 + Math.sqrt(5)) / 2,
    i: math.complex(0, 1),
    ln_fn: (x: unknown) => math.log(x as number),
    log10: (x: unknown) => {
      const val = typeof x === 'number' ? x : Number(x);
      if (typeof x === 'number' && val <= 0) throw new Error('Domain Error: log10(x ≤ 0)');
      return math.log10(x as number);
    },
    logBase: (b: number, x: number) => {
      if (b <= 0 || b === 1 || x <= 0) throw new Error('Domain Error: log_b(x)');
      return Math.log(x) / Math.log(b);
    },
    nroot: (n: number, x: number) => {
      if (n === 0) throw new Error('Math Error: 0th root');
      if (x < 0 && Math.abs(n % 2) === 1) return -Math.pow(-x, 1 / n);
      if (x < 0 && Math.abs(n % 2) === 0) return math.pow(math.complex(x, 0), 1 / n);
      return Math.pow(x, 1 / n);
    },
    sin: (x: unknown) => {
      if (typeof x === 'number') return Math.sin(toRadians(x, angleMode));
      return math.sin(x as math.Complex);
    },
    cos: (x: unknown) => {
      if (typeof x === 'number') return Math.cos(toRadians(x, angleMode));
      return math.cos(x as math.Complex);
    },
    tan: (x: unknown) => {
      if (typeof x === 'number') {
        const rad = toRadians(x, angleMode);
        const c = Math.cos(rad);
        if (Math.abs(c) < 1e-15) throw new Error('Domain Error: tan undefined');
        return Math.tan(rad);
      }
      return math.tan(x as math.Complex);
    },
    cot: (x: number) => {
      const rad = toRadians(x, angleMode);
      const s = Math.sin(rad);
      if (Math.abs(s) < 1e-15) throw new Error('Domain Error: cot undefined');
      return Math.cos(rad) / s;
    },
    sec: (x: number) => {
      const rad = toRadians(x, angleMode);
      const c = Math.cos(rad);
      if (Math.abs(c) < 1e-15) throw new Error('Domain Error: sec undefined');
      return 1 / c;
    },
    csc: (x: number) => {
      const rad = toRadians(x, angleMode);
      const s = Math.sin(rad);
      if (Math.abs(s) < 1e-15) throw new Error('Domain Error: csc undefined');
      return 1 / s;
    },
    asin: (x: unknown) => {
      if (typeof x === 'number') {
        if (x < -1 || x > 1) throw new Error('Domain Error: sin⁻¹(|x| > 1)');
        return fromRadians(Math.asin(x), angleMode);
      }
      return math.asin(x as math.Complex);
    },
    acos: (x: unknown) => {
      if (typeof x === 'number') {
        if (x < -1 || x > 1) throw new Error('Domain Error: cos⁻¹(|x| > 1)');
        return fromRadians(Math.acos(x), angleMode);
      }
      return math.acos(x as math.Complex);
    },
    atan: (x: unknown) => {
      if (typeof x === 'number') return fromRadians(Math.atan(x), angleMode);
      return math.atan(x as math.Complex);
    },
    acot: (x: number) => fromRadians(Math.atan(1 / x), angleMode),
    sinh: (x: number) => Math.sinh(x),
    cosh: (x: number) => Math.cosh(x),
    tanh: (x: number) => Math.tanh(x),
    asinh: (x: number) => Math.asinh(x),
    acosh: (x: number) => {
      if (x < 1) throw new Error('Domain Error: cosh⁻¹(x < 1)');
      return Math.acosh(x);
    },
    atanh: (x: number) => {
      if (x <= -1 || x >= 1) throw new Error('Domain Error: tanh⁻¹(|x| ≥ 1)');
      return Math.atanh(x);
    },
    factorial: factorialNum,
    gcd: gcdNum,
    lcm: lcmNum,
    nPr: nPrNum,
    nCr: nCrNum,
    mod: (a: number, b: number) => {
      if (b === 0) throw new Error('Math Error: Division by zero');
      return ((a % b) + b) % b;
    },
    floor: Math.floor,
    ceil: Math.ceil,
    abs: (x: unknown) => math.abs(x as number),
    ran: () => Math.random(),
    ranInt: (min: number, max: number) => {
      const lo = Math.ceil(Math.min(min, max));
      const hi = Math.floor(Math.max(min, max));
      return Math.floor(Math.random() * (hi - lo + 1)) + lo;
    },
    dms: (d: number, m = 0, s = 0) => {
      const sign = d < 0 ? -1 : 1;
      return sign * (Math.abs(d) + Math.abs(m) / 60 + Math.abs(s) / 3600);
    },
    pol: (x: number, y: number) => {
      const r = Math.hypot(x, y);
      const theta = fromRadians(Math.atan2(y, x), angleMode);
      return `r=${Number(r.toPrecision(8))}, θ=${Number(theta.toPrecision(8))}`;
    },
    rec: (r: number, theta: number) => {
      const rad = toRadians(theta, angleMode);
      const x = r * Math.cos(rad);
      const y = r * Math.sin(rad);
      return `x=${Number(x.toPrecision(8))}, y=${Number(y.toPrecision(8))}`;
    },
    // Numerical summation sum(exprStr, varName, start, end) or inline helper
    sumRange: (fn: (k: number) => number, start: number, end: number) => {
      let acc = 0;
      const s = Math.round(start);
      const e = Math.round(end);
      if (e - s > 50000) throw new Error('Range Error: Max 50,000 terms');
      for (let k = s; k <= e; k++) acc += fn(k);
      return acc;
    },
    round: Math.round,
    sign: Math.sign,
    gamma: (x: number) => math.gamma(x),
    erf: (x: number) => math.erf(x),
    rank: (m: unknown) => {
      const arr = math.isMatrix(m) ? (m as math.Matrix).toArray() : m;
      if (!Array.isArray(arr) || !Array.isArray(arr[0])) throw new Error('Expected 2D matrix');
      const mat = (arr as number[][]).map((r) => r.map(Number));
      let r = 0;
      const rows = mat.length;
      const cols = mat[0].length;
      let lead = 0;
      for (let row = 0; row < rows && lead < cols; row++) {
        let i = row;
        while (Math.abs(mat[i][lead]) < 1e-11) {
          i++;
          if (i === rows) {
            i = row;
            lead++;
            if (lead === cols) return r;
          }
        }
        [mat[i], mat[row]] = [mat[row], mat[i]];
        const div = mat[row][lead];
        if (Math.abs(div) > 1e-11) {
          r++;
          for (let j = 0; j < cols; j++) mat[row][j] /= div;
        }
        for (let k = 0; k < rows; k++) {
          if (k !== row && Math.abs(mat[k][lead]) > 1e-11) {
            const f = mat[k][lead];
            for (let j = 0; j < cols; j++) mat[k][j] -= f * mat[row][j];
          }
        }
        lead++;
      }
      return r;
    },
    rref: (m: unknown) => {
      const arr = math.isMatrix(m) ? (m as math.Matrix).toArray() : m;
      if (!Array.isArray(arr) || !Array.isArray(arr[0])) throw new Error('Expected 2D matrix');
      const mat = (arr as number[][]).map((r) => r.map(Number));
      const rows = mat.length;
      const cols = mat[0].length;
      let lead = 0;
      for (let row = 0; row < rows && lead < cols; row++) {
        let i = row;
        while (Math.abs(mat[i][lead]) < 1e-11) {
          i++;
          if (i === rows) {
            i = row;
            lead++;
            if (lead === cols) return mat;
          }
        }
        [mat[i], mat[row]] = [mat[row], mat[i]];
        const div = mat[row][lead];
        if (Math.abs(div) > 1e-11) {
          for (let j = 0; j < cols; j++) mat[row][j] /= div;
        }
        for (let k = 0; k < rows; k++) {
          if (k !== row && Math.abs(mat[k][lead]) > 1e-11) {
            const f = mat[k][lead];
            for (let j = 0; j < cols; j++) mat[k][j] -= f * mat[row][j];
          }
        }
        lead++;
      }
      return mat;
    },
  };

  for (const [k, v] of Object.entries(variables)) {
    const num = typeof v === 'number' ? v : parseFloat(String(v));
    if (!Number.isNaN(num)) {
      scope[k] = num;
    }
  }
  return scope;
}

// Handle special inline scientific functions like Σ(expr, x, a, b), Π(expr, x, a, b), ∫(expr, x, a, b), d/dx(expr, x, a)
function evaluateSpecialInline(
  expr: string,
  angleMode: AngleMode,
  variables: VariableMap,
  ans: number,
  preAns: number
): string {
  // Replace sum(body, var, start, end)
  const handleMacro = (
    source: string,
    prefix: string,
    compute: (body: string, v: string, a: number, b: number) => number
  ): string => {
    let out = source;
    let idx = out.indexOf(prefix + '(');
    while (idx !== -1) {
      let depth = 0;
      let endIdx = -1;
      for (let i = idx + prefix.length; i < out.length; i++) {
        if (out[i] === '(') depth++;
        else if (out[i] === ')') {
          depth--;
          if (depth === 0) {
            endIdx = i;
            break;
          }
        }
      }
      if (endIdx === -1) break;
      const inner = out.slice(idx + prefix.length + 1, endIdx);
      const args: string[] = [];
      let cur = '';
      let d = 0;
      for (const ch of inner) {
        if (ch === '(') d++;
        else if (ch === ')') d--;
        if (ch === ',' && d === 0) {
          args.push(cur.trim());
          cur = '';
        } else {
          cur += ch;
        }
      }
      args.push(cur.trim());
      if (args.length >= 3) {
        const body = args[0];
        let vName = 'x';
        let aVal = 0;
        let bVal = 0;
        if (args.length === 4) {
          vName = args[1] || 'x';
          aVal = Number(evaluateScalar(args[2], angleMode, variables, ans, preAns));
          bVal = Number(evaluateScalar(args[3], angleMode, variables, ans, preAns));
        } else if (/^[a-zA-Z]$/.test(args[1])) {
          vName = args[1];
          aVal = Number(evaluateScalar(args[2], angleMode, variables, ans, preAns));
          bVal = aVal;
        } else {
          aVal = Number(evaluateScalar(args[1], angleMode, variables, ans, preAns));
          bVal = Number(evaluateScalar(args[2], angleMode, variables, ans, preAns));
        }
        const val = compute(body, vName, aVal, bVal);
        out = out.slice(0, idx) + `(${val})` + out.slice(endIdx + 1);
      } else {
        break;
      }
      idx = out.indexOf(prefix + '(');
    }
    return out;
  };

  let res = expr;

  res = handleMacro(res, 'Σ', (body, v, a, b) => {
    const start = Math.round(a);
    const end = Math.round(b);
    if (end - start > 25000) throw new Error('Range Error: Σ max 25,000 steps');
    let total = 0;
    for (let k = start; k <= end; k++) {
      total += evaluateScalar(body, angleMode, { ...variables, [v]: k }, ans, preAns);
    }
    return total;
  });

  res = handleMacro(res, 'Π', (body, v, a, b) => {
    const start = Math.round(a);
    const end = Math.round(b);
    if (end - start > 5000) throw new Error('Range Error: Π max 5,000 steps');
    let total = 1;
    for (let k = start; k <= end; k++) {
      total *= evaluateScalar(body, angleMode, { ...variables, [v]: k }, ans, preAns);
    }
    return total;
  });

  res = handleMacro(res, '∫', (body, v, a, b) => {
    // Composite Simpson's rule (n = 200)
    const n = 200;
    const h = (b - a) / n;
    let sum =
      evaluateScalar(body, angleMode, { ...variables, [v]: a }, ans, preAns) +
      evaluateScalar(body, angleMode, { ...variables, [v]: b }, ans, preAns);
    for (let k = 1; k < n; k++) {
      const xk = a + k * h;
      const fx = evaluateScalar(body, angleMode, { ...variables, [v]: xk }, ans, preAns);
      sum += (k % 2 === 0 ? 2 : 4) * fx;
    }
    return (h / 3) * sum;
  });

  res = handleMacro(res, 'diff', (body, v, x0) => {
    const h = 1e-5;
    const fPlus = evaluateScalar(body, angleMode, { ...variables, [v]: x0 + h }, ans, preAns);
    const fMinus = evaluateScalar(body, angleMode, { ...variables, [v]: x0 - h }, ans, preAns);
    return (fPlus - fMinus) / (2 * h);
  });

  return res;
}

export function evaluateScalar(
  expr: string,
  angleMode: AngleMode,
  variables: VariableMap,
  ans: number,
  preAns: number
): number {
  const pre = preprocessExpression(expr);
  const scope = buildScope(angleMode, variables, ans, preAns);
  const compiled = math.compile(pre);
  const val = compiled.evaluate(scope);
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 're' in val && Math.abs((val as { im: number }).im) < 1e-12) {
    return (val as { re: number }).re;
  }
  throw new Error('Result is not a real scalar');
}

const BUILTIN_IDENTIFIERS = new Set([
  'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'asin', 'acos', 'atan', 'acot',
  'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
  'log10', 'log', 'logBase', 'sqrt', 'cbrt', 'nroot',
  'abs', 'ceil', 'floor', 'round', 'sign', 'gamma', 'erf',
  'factorial', 'gcd', 'lcm', 'nPr', 'nCr', 'mod', 'ran', 'ranInt',
  'dms', 'pol', 'rec', 'det', 'inv', 'transpose', 'trace', 'rank', 'rref',
  'dot', 'cross', 'sum', 'mean', 'median', 'min', 'max', 'std', 'exp',
  'pi', 'e', 'phi', 'i', 'Ans', 'PreAns', 'ans', 'preans',
  'Infinity', 'NaN', 'true', 'false', 'and', 'or', 'xor', 'not',
]);

function splitTopLevelEquals(expr: string): string[] | null {
  const parts: string[] = [];
  let depthParen = 0;
  let depthBracket = 0;
  let start = 0;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (ch === '(') depthParen++;
    else if (ch === ')') depthParen--;
    else if (ch === '[') depthBracket++;
    else if (ch === ']') depthBracket--;
    else if (ch === '=' && depthParen === 0 && depthBracket === 0) {
      const prev = expr[i - 1] || '';
      const next = expr[i + 1] || '';
      if (prev === '=' || prev === '!' || prev === '<' || prev === '>' || prev === ':' || next === '=') {
        continue;
      }
      parts.push(expr.slice(start, i));
      start = i + 1;
    }
  }

  if (parts.length === 0) return null;
  parts.push(expr.slice(start));
  return parts;
}

function extractUnknownVariables(preExpr: string): string[] {
  const found: string[] = [];
  const matches = preExpr.matchAll(/\b([a-zA-Z][a-zA-Z0-9_]*)\b/g);
  for (const m of matches) {
    const id = m[1];
    if (!BUILTIN_IDENTIFIERS.has(id) && !found.includes(id)) {
      found.push(id);
    }
  }
  return found;
}

function solveTopLevelEquation(
  lhsRaw: string,
  rhsRaw: string,
  options: {
    angleMode: AngleMode;
    precision: number;
    numberFormat: NumberFormatMode;
    thousandsSeparator: boolean;
    variables: VariableMap;
    ans: number;
    preAns: number;
  }
): EvalResult {
  const lhsTrim = lhsRaw.trim();
  const rhsTrim = rhsRaw.trim();
  if (!lhsTrim || !rhsTrim) {
    return { ok: false, display: '', error: 'Syntax Error: Incomplete equation' };
  }

  const balanceSide = (s: string): string => {
    let bal = 0;
    for (const ch of s) {
      if (ch === '(') bal++;
      if (ch === ')') bal--;
      if (bal < 0) throw new Error('Unmatched )');
    }
    return bal > 0 ? s + ')'.repeat(bal) : s;
  };

  const lhsExpanded = evaluateSpecialInline(
    balanceSide(lhsTrim),
    options.angleMode,
    options.variables,
    options.ans,
    options.preAns
  );
  const rhsExpanded = evaluateSpecialInline(
    balanceSide(rhsTrim),
    options.angleMode,
    options.variables,
    options.ans,
    options.preAns
  );

  const preLhs = preprocessExpression(lhsExpanded);
  const preRhs = preprocessExpression(rhsExpanded);
  const baseScope = buildScope(options.angleMode, options.variables, options.ans, options.preAns);

  const lhsVars = extractUnknownVariables(preLhs);
  const rhsVars = extractUnknownVariables(preRhs);
  const allVars = Array.from(new Set([...lhsVars, ...rhsVars]));

  // Case 1: No algebraic unknowns (e.g. 3/9 = 1/3) -> evaluate equality check
  if (allVars.length === 0) {
    const lVal = math.compile(preLhs).evaluate(baseScope);
    const rVal = math.compile(preRhs).evaluate(baseScope);
    if (typeof lVal === 'number' && typeof rVal === 'number') {
      const equal =
        (Number.isNaN(lVal) && Number.isNaN(rVal)) ||
        Math.abs(lVal - rVal) <= 1e-10 * Math.max(1, Math.abs(lVal), Math.abs(rVal));
      return { ok: true, display: equal ? 'True' : 'False' };
    }
    return { ok: true, display: Boolean(math.deepEqual(lVal, rVal)) ? 'True' : 'False' };
  }

  // Pick unknown variable to solve for:
  // - Single unknown: solve for that variable (even if it has a default in variables, e.g. 3/9 = a/6)
  // - Assignment-like `var = expr(otherVars)` where lhs var is absent from rhs: compute rhs directly
  // - Multi-variable with `x`: solve for `x` using stored parameter values; otherwise solve for first unknown
  const isSingleLhsVar = /^[a-zA-Z][a-zA-Z0-9_]*$/.test(preLhs.trim());
  if (isSingleLhsVar && !rhsVars.includes(preLhs.trim())) {
    const targetVar = preLhs.trim();
    const rVal = math.compile(preRhs).evaluate(baseScope);
    if (typeof rVal === 'number' && Number.isFinite(rVal)) {
      const clean = Math.abs(rVal) < 1e-14 ? 0 : rVal;
      const fracs = formatFractionStrings(clean);
      return {
        ok: true,
        display: `${targetVar} = ${formatNumber(clean, options.precision, options.numberFormat, options.thousandsSeparator)}`,
        rawNumber: clean,
        fractionStr: fracs.fraction,
        mixedFractionStr: fracs.mixed,
        dmsStr: toDMS(clean),
      };
    }
  }

  const solveVar =
    allVars.length === 1
      ? allVars[0]
      : allVars.includes('x')
        ? 'x'
        : allVars[0];

  const compiledDiff = math.compile(`(${preLhs}) - (${preRhs})`);
  const evalResidual = (v: number): number => {
    try {
      const res = compiledDiff.evaluate({ ...baseScope, [solveVar]: v });
      return typeof res === 'number' ? res : NaN;
    } catch {
      return NaN;
    }
  };

  const formatSingleRoot = (rootVal: number): EvalResult => {
    const clean = Math.abs(rootVal) < 1e-13 ? 0 : rootVal;
    const displayNum = formatNumber(
      clean,
      options.precision,
      options.numberFormat,
      options.thousandsSeparator
    );
    const fracs = formatFractionStrings(clean);
    return {
      ok: true,
      display: `${solveVar} = ${displayNum}`,
      rawNumber: clean,
      fractionStr: fracs.fraction,
      mixedFractionStr: fracs.mixed,
      dmsStr: toDMS(clean),
    };
  };

  // Fast exact linear check (handles 3/9 = a/6, 2x + 3 = 7, etc. cleanly at full precision)
  const y0 = evalResidual(0);
  const y1 = evalResidual(1);
  const ym1 = evalResidual(-1);
  const y2 = evalResidual(2.37);
  if (
    Number.isFinite(y0) &&
    Number.isFinite(y1) &&
    Number.isFinite(ym1) &&
    Number.isFinite(y2)
  ) {
    const slope1 = y1 - y0;
    const slope2 = y0 - ym1;
    const slope3 = (y2 - y0) / 2.37;
    const scale = Math.max(1, Math.abs(slope1), Math.abs(y0));
    if (
      Math.abs(slope1 - slope2) < 1e-9 * scale &&
      Math.abs(slope1 - slope3) < 1e-9 * scale
    ) {
      if (Math.abs(slope1) < 1e-12) {
        return Math.abs(y0) < 1e-10
          ? { ok: true, display: `Identity (all ${solveVar})` }
          : { ok: false, display: '', error: `No solution for ${solveVar}` };
      }
      const root = -y0 / slope1;
      const check = evalResidual(root);
      if (Number.isFinite(check) && Math.abs(check) < 1e-7 * Math.max(1, Math.abs(y0))) {
        return formatSingleRoot(root);
      }
    }
  }

  // General root finding: dense scan + bisection refinement + secant for tangent roots
  const roots: number[] = [];
  const pushRoot = (r: number) => {
    const clean = Math.abs(r) < 1e-12 ? 0 : r;
    const residual = evalResidual(clean);
    if (!Number.isFinite(residual) || Math.abs(residual) > 1e-5) return;
    if (!roots.some((existing) => Math.abs(existing - clean) < 1e-5)) {
      roots.push(clean);
    }
  };

  const grid: number[] = [-1000, -500, -250, -100, -50, -25];
  for (let x = -15; x <= 15; x += 0.25) grid.push(Number(x.toFixed(4)));
  grid.push(25, 50, 100, 250, 500, 1000);
  // Extra positive-side seeds close to 0 for log(a), 1/a, sqrt(a)
  for (const tiny of [0.001, 0.01, 0.05, 0.1, 0.5]) {
    if (!grid.includes(tiny)) grid.push(tiny);
  }
  grid.sort((a, b) => a - b);

  let prevX = grid[0];
  let prevY = evalResidual(prevX);
  for (let idx = 1; idx < grid.length; idx++) {
    const x = grid[idx];
    const y = evalResidual(x);
    if (Number.isFinite(y) && Math.abs(y) < 1e-11) {
      pushRoot(x);
    } else if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y < 0) {
      let a = prevX;
      let b = x;
      let fa = prevY;
      for (let iter = 0; iter < 64; iter++) {
        const mid = 0.5 * (a + b);
        const fm = evalResidual(mid);
        if (!Number.isFinite(fm)) break;
        if (Math.abs(fm) < 1e-13 || Math.abs(b - a) < 1e-13) {
          a = mid;
          b = mid;
          break;
        }
        if (fa * fm <= 0) {
          b = mid;
        } else {
          a = mid;
          fa = fm;
        }
      }
      const cand = 0.5 * (a + b);
      // Guard against vertical asymptote pole crossings (e.g. 1/a jumping across a = 0)
      if (Math.abs(evalResidual(cand)) < 1e-5) {
        pushRoot(cand);
      }
    }
    prevX = x;
    prevY = y;
  }

  // Numerical Secant / Newton fallback for even-multiplicity tangent roots like (x-3)^2 = 0
  if (roots.length === 0) {
    for (const seed of [0, 1, -1, 2, -2, 5, -5, 10, -10]) {
      let x = seed;
      for (let iter = 0; iter < 40; iter++) {
        const fx = evalResidual(x);
        if (!Number.isFinite(fx)) break;
        if (Math.abs(fx) < 1e-11) {
          pushRoot(x);
          break;
        }
        const h = 1e-6 * Math.max(1, Math.abs(x));
        const fp = evalResidual(x + h);
        const fm = evalResidual(x - h);
        const df = (fp - fm) / (2 * h);
        if (!Number.isFinite(df) || Math.abs(df) < 1e-13) break;
        const next = x - fx / df;
        if (!Number.isFinite(next) || Math.abs(next) > 1e8) break;
        x = next;
      }
    }
  }

  if (roots.length === 0) {
    return { ok: false, display: '', error: `No real solution for ${solveVar}` };
  }

  roots.sort((a, b) => a - b);
  if (roots.length === 1) {
    return formatSingleRoot(roots[0]);
  }

  const formattedList = roots
    .slice(0, 4)
    .map(
      (r, idx) =>
        `${solveVar}${idx + 1} = ${formatNumber(r, Math.min(options.precision, 8), options.numberFormat, options.thousandsSeparator)}`
    )
    .join(', ');
  return {
    ok: true,
    display: formattedList,
    rawNumber: roots[0],
  };
}

export function evaluateExpression(
  rawExpression: string,
  options: {
    angleMode: AngleMode;
    precision: number;
    numberFormat: NumberFormatMode;
    thousandsSeparator: boolean;
    variables: VariableMap;
    ans: number;
    preAns: number;
  }
): EvalResult {
  const trimmed = rawExpression.trim();
  if (!trimmed) {
    return { ok: true, display: '0', rawNumber: 0 };
  }
  if (trimmed.includes(SLOT_CHAR)) {
    return { ok: false, display: '', error: 'Fill empty input box □' };
  }

  try {
    const plainExpr = toPlainMathExpression(trimmed);

    // Handle algebraic equations and equality checks entered via '=' (e.g. 3/9 = a/6)
    const eqParts = splitTopLevelEquals(plainExpr);
    if (eqParts) {
      if (eqParts.length > 2) {
        return { ok: false, display: '', error: 'Syntax Error: Multiple = signs' };
      }
      return solveTopLevelEquation(eqParts[0], eqParts[1], options);
    }

    // Check for balanced parentheses
    let bal = 0;
    for (const ch of plainExpr) {
      if (ch === '(') bal++;
      if (ch === ')') bal--;
      if (bal < 0) return { ok: false, display: '', error: 'Syntax Error: Unmatched )' };
    }
    let balancedExpr = plainExpr;
    if (bal > 0) balancedExpr += ')'.repeat(bal);

    const macroExpanded = evaluateSpecialInline(
      balancedExpr,
      options.angleMode,
      options.variables,
      options.ans,
      options.preAns
    );

    const preprocessed = preprocessExpression(macroExpanded);
    const scope = buildScope(options.angleMode, options.variables, options.ans, options.preAns);
    const compiled = math.compile(preprocessed);
    const result = compiled.evaluate(scope);

    if (typeof result === 'string') {
      return { ok: true, display: result };
    }

    if (typeof result === 'number') {
      if (Number.isNaN(result)) {
        return { ok: false, display: '', error: 'Math Error: Indeterminate (NaN)' };
      }
      if (!Number.isFinite(result)) {
        // Detect division by zero explicitly
        return { ok: false, display: '', error: 'Math Error: Division by Zero / Overflow' };
      }
      const display = formatNumber(
        result,
        options.precision,
        options.numberFormat,
        options.thousandsSeparator
      );
      const fracs = formatFractionStrings(result);
      return {
        ok: true,
        display,
        rawNumber: result,
        fractionStr: fracs.fraction,
        mixedFractionStr: fracs.mixed,
        dmsStr: toDMS(result),
      };
    }

    // Complex number result
    if (result && typeof result === 'object' && 're' in result && 'im' in result) {
      const re = Number((result as { re: number }).re);
      const im = Number((result as { im: number }).im);
      if (Math.abs(im) < 1e-12) {
        const display = formatNumber(
          re,
          options.precision,
          options.numberFormat,
          options.thousandsSeparator
        );
        const fracs = formatFractionStrings(re);
        return {
          ok: true,
          display,
          rawNumber: re,
          fractionStr: fracs.fraction,
          mixedFractionStr: fracs.mixed,
          dmsStr: toDMS(re),
        };
      }
      const reStr = formatNumber(re, options.precision, 'NORM', false);
      const imAbsStr = formatNumber(Math.abs(im), options.precision, 'NORM', false);
      const sign = im >= 0 ? '+' : '−';
      const display = Math.abs(re) < 1e-12 ? `${im < 0 ? '−' : ''}${imAbsStr}i` : `${reStr} ${sign} ${imAbsStr}i`;
      return {
        ok: true,
        display,
        isComplex: true,
        complexObj: { re, im },
      };
    }

    if (typeof result === 'boolean') {
      return { ok: true, display: result ? 'True' : 'False' };
    }

    if (math.isMatrix(result) || Array.isArray(result)) {
      const arr = math.isMatrix(result) ? (result as math.Matrix).toArray() : result;
      return { ok: true, display: JSON.stringify(arr) };
    }

    return { ok: true, display: String(result) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax Error';
    if (/Divide by zero|Infinity/i.test(msg)) {
      return { ok: false, display: '', error: 'Math Error: Division by Zero' };
    }
    if (/Domain Error/i.test(msg)) {
      return { ok: false, display: '', error: msg };
    }
    if (/Undefined symbol/i.test(msg)) {
      return { ok: false, display: '', error: `Syntax Error: ${msg}` };
    }
    return { ok: false, display: '', error: `Syntax Error: ${msg}` };
  }
}

export function evaluateAtX(
  rawExpression: string,
  xValue: number,
  angleMode: AngleMode = 'RAD',
  variables: VariableMap = {}
): number {
  const pre = preprocessExpression(rawExpression);
  const scope = buildScope(angleMode, { ...variables, x: xValue }, 0, 0);
  const compiled = math.compile(pre);
  const val = compiled.evaluate(scope);
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 're' in val) {
    const c = val as { re: number; im: number };
    if (Math.abs(c.im) < 1e-9) return c.re;
  }
  return NaN;
}
