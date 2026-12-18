import { all, create } from 'mathjs';
import { preprocessExpression } from './mathCore';
import { toPlainMathExpression } from './mathTemplates';

const math = create(all);

export type CasOperation =
  | 'SIMPLIFY'
  | 'EXPAND'
  | 'FACTOR'
  | 'SOLVE'
  | 'DIFF'
  | 'INT'
  | 'LIMIT'
  | 'PARTIAL'
  | 'TRIG'
  | 'LOG';

export interface CasResult {
  ok: boolean;
  operation: CasOperation;
  symbolic: string;
  numerical?: string;
  steps: string[];
  error?: string;
}

// Parse polynomial coefficients up to degree 4 in variable `v`
// Returns array [c0, c1, c2, ...] where P(x) = sum c_i * x^i, or null if not polynomial
export function extractPolynomialCoeffs(expr: string, variable = 'x'): number[] | null {
  try {
    const pre = preprocessExpression(expr);
    const compiled = math.compile(pre);
    // Test whether expression is well-behaved and check degree via finite differences up to degree 5
    const evalAt = (val: number): number => {
      const r = compiled.evaluate({ [variable]: val, pi: Math.PI, e: Math.E });
      if (typeof r !== 'number' || !Number.isFinite(r)) throw new Error('non-poly');
      return r;
    };

    const points = [0, 1, 2, 3, 4, 5];
    const ys = points.map(evalAt);
    // Build forward difference table
    const table: number[][] = [ys];
    let deg = 0;
    for (let order = 1; order <= 5; order++) {
      const prev = table[order - 1];
      const next: number[] = [];
      for (let i = 0; i < prev.length - 1; i++) {
        next.push(prev[i + 1] - prev[i]);
      }
      table.push(next);
    }

    // Find highest non-zero difference order
    for (let order = 5; order >= 1; order--) {
      if (table[order].some((d) => Math.abs(d) > 1e-7)) {
        deg = order;
        break;
      }
    }

    // Verify if order 5 is non-zero -> maybe not polynomial <= 4 or transcendental
    if (deg === 5) return null;

    // Also verify at non-integer point x = 0.37 and x = -1.73 to rule out trig/periodic coincidence
    const testX = [0.37, -1.73];
    // Reconstruct polynomial from Newton forward differences
    const coeffs = new Array(deg + 1).fill(0);
    // Use Lagrange / Vandermonde on 0..deg
    const n = deg + 1;
    const mat: number[][] = [];
    for (let i = 0; i < n; i++) {
      const row: number[] = [];
      for (let j = 0; j < n; j++) row.push(Math.pow(points[i], j));
      row.push(ys[i]);
      mat.push(row);
    }
    // Gaussian elimination
    for (let col = 0; col < n; col++) {
      let piv = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(mat[r][col]) > Math.abs(mat[piv][col])) piv = r;
      }
      [mat[col], mat[piv]] = [mat[piv], mat[col]];
      const div = mat[col][col];
      for (let j = col; j <= n; j++) mat[col][j] /= div;
      for (let r = 0; r < n; r++) {
        if (r !== col) {
          const factor = mat[r][col];
          for (let j = col; j <= n; j++) mat[r][j] -= factor * mat[col][j];
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const c = mat[i][n];
      coeffs[i] = Math.abs(c) < 1e-9 ? 0 : Math.round(c * 1e9) / 1e9;
    }

    // Validate against test points
    for (const tx of testX) {
      let polyVal = 0;
      for (let i = 0; i < coeffs.length; i++) polyVal += coeffs[i] * Math.pow(tx, i);
      if (Math.abs(polyVal - evalAt(tx)) > 1e-5) return null;
    }

    return coeffs;
  } catch {
    return null;
  }
}

export function formatPolynomial(coeffs: number[], variable = 'x'): string {
  const terms: string[] = [];
  for (let p = coeffs.length - 1; p >= 0; p--) {
    const c = coeffs[p];
    if (Math.abs(c) < 1e-9) continue;
    const absC = Math.abs(c);
    const cClean = Math.abs(absC - Math.round(absC)) < 1e-7 ? Math.round(absC) : Number(absC.toPrecision(6));
    const sign = c < 0 ? '-' : '+';

    let term = '';
    if (p === 0) {
      term = `${cClean}`;
    } else if (p === 1) {
      term = cClean === 1 ? variable : `${cClean}${variable}`;
    } else {
      term = cClean === 1 ? `${variable}^${p}` : `${cClean}${variable}^${p}`;
    }

    if (terms.length === 0) {
      terms.push(c < 0 ? `-${term}` : term);
    } else {
      terms.push(`${sign} ${term}`);
    }
  }
  return terms.length > 0 ? terms.join(' ') : '0';
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    [x, y] = [y, x % y];
  }
  return x || 1;
}

function factorPolynomial(coeffs: number[], v = 'x'): string | null {
  // Trim trailing zeros
  const c = [...coeffs];
  while (c.length > 1 && Math.abs(c[c.length - 1]) < 1e-9) c.pop();
  const deg = c.length - 1;
  if (deg <= 0) return formatPolynomial(c, v);

  // Extract common power of x
  let minPow = 0;
  while (minPow < c.length && Math.abs(c[minPow]) < 1e-9) minPow++;
  const shifted = c.slice(minPow);
  const sDeg = shifted.length - 1;

  // Check if all integer coefficients
  const allInt = shifted.every((val) => Math.abs(val - Math.round(val)) < 1e-7);
  let commonFactor = 1;
  if (allInt) {
    commonFactor = shifted.reduce((acc, val) => gcdInt(acc, Math.round(val)), 0);
    if (shifted[sDeg] < 0) commonFactor = -commonFactor;
  } else {
    commonFactor = shifted[sDeg];
  }

  const norm = shifted.map((val) => val / commonFactor);
  const prefixParts: string[] = [];
  if (commonFactor !== 1) {
    prefixParts.push(commonFactor === -1 ? '-' : `${Number(commonFactor.toPrecision(6))}`);
  }
  if (minPow === 1) prefixParts.push(v);
  else if (minPow > 1) prefixParts.push(`${v}^${minPow}`);

  const formatLin = (a: number, b: number) => {
    // a*x + b
    const aPart = a === 1 ? v : a === -1 ? `-${v}` : `${a}${v}`;
    if (Math.abs(b) < 1e-9) return aPart;
    return b > 0 ? `(${aPart} + ${b})` : `(${aPart} - ${Math.abs(b)})`;
  };

  if (sDeg === 0) {
    return prefixParts.join('') || '1';
  }
  if (sDeg === 1) {
    const b = Math.round(norm[0] * 1e6) / 1e6;
    const factorStr = formatLin(1, b);
    return `${prefixParts.join('')}${prefixParts.length ? '' : ''}${factorStr}`;
  }
  if (sDeg === 2) {
    const c0 = norm[0];
    const c1 = norm[1];
    const disc = c1 * c1 - 4 * c0;
    if (disc >= -1e-9) {
      const sqrtD = Math.sqrt(Math.max(0, disc));
      const r1 = (-c1 + sqrtD) / 2;
      const r2 = (-c1 - sqrtD) / 2;
      // Check if nice rational / integer roots
      if (Math.abs(r1 - Math.round(r1 * 100) / 100) < 1e-6) {
        const f1 = formatLin(1, Number((-r1).toPrecision(6)));
        const f2 = formatLin(1, Number((-r2).toPrecision(6)));
        if (Math.abs(r1 - r2) < 1e-7) {
          return `${prefixParts.join('')}${f1}^2`;
        }
        return `${prefixParts.join('')}${f1}${f2}`;
      }
    }
  }
  if (sDeg === 3) {
    // Check rational roots p/q or sum/diff of cubes
    const c0 = norm[0], c1 = norm[1], c2 = norm[2];
    if (Math.abs(c1) < 1e-8 && Math.abs(c2) < 1e-8) {
      const a = Math.cbrt(-c0);
      if (Math.abs(a - Math.round(a)) < 1e-6) {
        const ai = Math.round(a);
        const lin = ai > 0 ? `(${v} - ${ai})` : `(${v} + ${Math.abs(ai)})`;
        const quad = ai > 0 ? `(${v}^2 + ${ai}${v} + ${ai * ai})` : `(${v}^2 - ${Math.abs(ai)}${v} + ${ai * ai})`;
        return `${prefixParts.join('')}${lin}${quad}`;
      }
    }
    // Search integer root
    for (let r = -50; r <= 50; r++) {
      if (Math.abs(r * r * r + c2 * r * r + c1 * r + c0) < 1e-7) {
        // Synthetic division: (x - r)(x^2 + (c2+r)x + (c1 + r*(c2+r)))
        const b1 = c2 + r;
        const b0 = c1 + r * b1;
        const lin = formatLin(1, -r);
        const remPoly = factorPolynomial([b0, b1, 1], v);
        return `${prefixParts.join('')}${lin}(${remPoly})`;
      }
    }
  }

  const polyBody = formatPolynomial(norm, v);
  return prefixParts.length > 0 ? `${prefixParts.join('')}(${polyBody})` : polyBody;
}

// Symbolic elementary integration helper
function symbolicIntegrate(expr: string, v = 'x'): string | null {
  const coeffs = extractPolynomialCoeffs(expr, v);
  if (coeffs) {
    const intCoeffs = [0, ...coeffs.map((c, idx) => c / (idx + 1))];
    return `${formatPolynomial(intCoeffs, v)} + C`;
  }

  const clean = preprocessExpression(expr).replace(/\s+/g, '');
  if (clean === `sin(${v})`) return `-cos(${v}) + C`;
  if (clean === `cos(${v})`) return `sin(${v}) + C`;
  if (clean === `tan(${v})`) return `-ln(|cos(${v})|) + C`;
  if (clean === `e^${v}` || clean === `exp(${v})`) return `e^${v} + C`;
  if (clean === `1/${v}`) return `ln(|${v}|) + C`;
  if (clean === `log(${v})` || clean === `ln(${v})`) return `${v}·ln(${v}) - ${v} + C`;
  if (clean === `sec(${v})^2`) return `tan(${v}) + C`;
  if (clean === `1/(1+${v}^2)`) return `atan(${v}) + C`;
  if (clean === `1/sqrt(1-${v}^2)`) return `asin(${v}) + C`;

  // Try linear chain rule on sin(ax+b), cos(ax+b), e^(ax)
  const sinLin = clean.match(new RegExp(`^sin\\(([+-]?\\d*\\.?\\d*)\\*?${v}([+-]\\d+\\.?\\d*)?\\)$`));
  if (sinLin) {
    const a = sinLin[1] === '' || sinLin[1] === '+' ? 1 : sinLin[1] === '-' ? -1 : parseFloat(sinLin[1]);
    return `(-1/${a})·cos(${a}${v}${sinLin[2] || ''}) + C`;
  }
  const cosLin = clean.match(new RegExp(`^cos\\(([+-]?\\d*\\.?\\d*)\\*?${v}([+-]\\d+\\.?\\d*)?\\)$`));
  if (cosLin) {
    const a = cosLin[1] === '' || cosLin[1] === '+' ? 1 : cosLin[1] === '-' ? -1 : parseFloat(cosLin[1]);
    return `(1/${a})·sin(${a}${v}${cosLin[2] || ''}) + C`;
  }

  return null;
}

export function runCasOperation(
  rawExpr: string,
  operation: CasOperation,
  variable = 'x',
  substituteValue = ''
): CasResult {
  const expr = rawExpr.trim();
  if (!expr) {
    return { ok: false, operation, symbolic: '', steps: [], error: 'Please enter a mathematical expression.' };
  }

  try {
    const pre = preprocessExpression(expr);

    if (operation === 'SIMPLIFY') {
      const simplified = math.simplify(pre).toString();
      const poly = extractPolynomialCoeffs(expr, variable);
      const best = poly ? formatPolynomial(poly, variable) : simplified;
      let numerical: string | undefined;
      try {
        const val = math.evaluate(pre);
        if (typeof val === 'number' && Number.isFinite(val)) numerical = String(Number(val.toPrecision(10)));
      } catch {
        // Contains free symbolic variable
      }
      return {
        ok: true,
        operation,
        symbolic: best,
        numerical,
        steps: [
          `Input expression: ${expr}`,
          `Combined like terms & algebraic identities: ${best}`,
        ],
      };
    }

    if (operation === 'EXPAND') {
      const poly = extractPolynomialCoeffs(expr, variable);
      if (poly) {
        const expanded = formatPolynomial(poly, variable);
        return {
          ok: true,
          operation,
          symbolic: expanded,
          steps: [
            `Input: ${expr}`,
            `Applied distributive expansion and collected powers of ${variable}`,
            `Expanded form: ${expanded}`,
          ],
        };
      }
      const simplified = math.simplify(pre, {}, { exactFractions: true }).toString();
      return {
        ok: true,
        operation,
        symbolic: simplified,
        steps: [`Input: ${expr}`, `Expanded / simplified: ${simplified}`],
      };
    }

    if (operation === 'FACTOR') {
      const poly = extractPolynomialCoeffs(expr, variable);
      if (poly) {
        const factored = factorPolynomial(poly, variable);
        if (factored) {
          return {
            ok: true,
            operation,
            symbolic: factored,
            steps: [
              `Expanded polynomial: ${formatPolynomial(poly, variable)}`,
              `Extracted common factors & roots over ${variable}`,
              `Factored form: ${factored}`,
            ],
          };
        }
      }
      return {
        ok: true,
        operation,
        symbolic: math.simplify(pre).toString(),
        steps: [`Factored / simplified form for ${expr}`],
      };
    }

    if (operation === 'DIFF') {
      const deriv = math.derivative(pre, variable);
      const simplified = math.simplify(deriv).toString();
      const poly = extractPolynomialCoeffs(simplified, variable);
      const symbolic = poly ? formatPolynomial(poly, variable) : simplified;
      return {
        ok: true,
        operation,
        symbolic,
        steps: [
          `Differentiating with respect to ${variable}: d/d${variable}(${expr})`,
          `Raw derivative: ${deriv.toString()}`,
          `Simplified: ${symbolic}`,
        ],
      };
    }

    if (operation === 'INT') {
      const sym = symbolicIntegrate(expr, variable);
      if (sym) {
        return {
          ok: true,
          operation,
          symbolic: sym,
          steps: [
            `Indefinite integral: ∫ (${expr}) d${variable}`,
            `Symbolic antiderivative: ${sym}`,
          ],
        };
      }
      // Fallback: numeric definite value on [0, 1]
      const compiled = math.compile(pre);
      let sum = 0;
      const n = 200;
      const a = 0, b = 1, h = (b - a) / n;
      for (let i = 0; i <= n; i++) {
        const x = a + i * h;
        const w = i === 0 || i === n ? 1 : i % 2 === 0 ? 2 : 4;
        sum += w * Number(compiled.evaluate({ [variable]: x, pi: Math.PI, e: Math.E }));
      }
      const numVal = (h / 3) * sum;
      return {
        ok: true,
        operation,
        symbolic: `∫ (${expr}) d${variable} (non-elementary symbolic form)`,
        numerical: `Definite on [0, 1] ≈ ${Number(numVal.toPrecision(8))}`,
        steps: [
          `No closed-form elementary antiderivative detected.`,
          `Computed definite integral on [0, 1] via Simpson's Rule: ${Number(numVal.toPrecision(8))}`,
        ],
      };
    }

    if (operation === 'SOLVE') {
      // Handle lhs = rhs, lhs == rhs, or expr = 0
      const parts = expr.split(/==|=/);
      const targetExpr = parts.length === 2 ? `(${parts[0]}) - (${parts[1]})` : expr;
      const preTarget = preprocessExpression(targetExpr);
      let solveVar = variable;
      if (!new RegExp(`\\b${solveVar}\\b`).test(preTarget)) {
        const reserved = new Set([
          'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'asin', 'acos', 'atan', 'acot',
          'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh', 'log10', 'log', 'logBase',
          'sqrt', 'cbrt', 'nroot', 'abs', 'ceil', 'floor', 'round', 'sign', 'gamma',
          'erf', 'factorial', 'gcd', 'lcm', 'nPr', 'nCr', 'mod', 'exp', 'pi', 'e', 'phi', 'i',
        ]);
        const ids = Array.from(preTarget.matchAll(/\b([a-zA-Z][a-zA-Z0-9_]*)\b/g)).map((m) => m[1]);
        const detected = ids.find((id) => !reserved.has(id));
        if (detected) solveVar = detected;
      }
      const compiledTarget = math.compile(preTarget);
      let derivTarget: math.EvalFunction | null = null;
      try {
        derivTarget = math.derivative(preTarget, solveVar).compile();
      } catch {
        derivTarget = null;
      }
      const polishRoot = (seed: number): number => {
        let val = seed;
        if (derivTarget) {
          for (let i = 0; i < 4; i++) {
            try {
              const fx = Number(compiledTarget.evaluate({ [solveVar]: val, pi: Math.PI, e: Math.E }));
              const dfx = Number(derivTarget.evaluate({ [solveVar]: val, pi: Math.PI, e: Math.E }));
              if (!Number.isFinite(fx) || !Number.isFinite(dfx) || Math.abs(dfx) < 1e-14) break;
              val = val - fx / dfx;
            } catch {
              break;
            }
          }
        }
        const snapped = Math.round(val);
        if (Math.abs(val - snapped) < 1e-10) return snapped;
        return Number(val.toPrecision(10));
      };

      const poly = extractPolynomialCoeffs(targetExpr, solveVar);
      if (poly) {
        const c = [...poly];
        while (c.length > 1 && Math.abs(c[c.length - 1]) < 1e-9) c.pop();
        if (c.length === 2) {
          const root = polishRoot(-c[0] / c[1]);
          return {
            ok: true,
            operation,
            symbolic: `${solveVar} = ${root}`,
            numerical: String(root),
            steps: [
              `Standard form: ${formatPolynomial(c, solveVar)} = 0`,
              `${solveVar} = -(${c[0]}) / (${c[1]}) = ${root}`,
            ],
          };
        }
        if (c.length === 3) {
          const [c0, c1, c2] = c;
          const disc = c1 * c1 - 4 * c2 * c0;
          if (disc >= 0) {
            const r1 = polishRoot((-c1 + Math.sqrt(disc)) / (2 * c2));
            const r2 = polishRoot((-c1 - Math.sqrt(disc)) / (2 * c2));
            return {
              ok: true,
              operation,
              symbolic: `${solveVar}₁ = ${r1},  ${solveVar}₂ = ${r2}`,
              steps: [
                `Quadratic equation: ${formatPolynomial(c, solveVar)} = 0`,
                `Discriminant Δ = b² - 4ac = ${Number(disc.toPrecision(8))}`,
                `Roots: ${r1}, ${r2}`,
              ],
            };
          } else {
            const re = -c1 / (2 * c2);
            const im = Math.sqrt(-disc) / (2 * c2);
            return {
              ok: true,
              operation,
              symbolic: `${solveVar} = ${Number(re.toPrecision(6))} ± ${Number(im.toPrecision(6))}i`,
              steps: [
                `Quadratic equation: ${formatPolynomial(c, solveVar)} = 0`,
                `Discriminant Δ = ${Number(disc.toPrecision(8))} < 0 (Complex conjugate roots)`,
              ],
            };
          }
        }
      }

      // Numerical Newton-Raphson multi-start
      const preT = preprocessExpression(targetExpr);
      const compiled = math.compile(preT);
      const deriv = math.derivative(preT, solveVar).compile();
      const roots: number[] = [];
      for (const seed of [-10, -3, -1, 0, 0.5, 1, 3, 10]) {
        let x = seed;
        for (let iter = 0; iter < 40; iter++) {
          const fx = Number(compiled.evaluate({ [solveVar]: x, pi: Math.PI, e: Math.E }));
          const dfx = Number(deriv.evaluate({ [solveVar]: x, pi: Math.PI, e: Math.E }));
          if (!Number.isFinite(fx) || !Number.isFinite(dfx) || Math.abs(dfx) < 1e-12) break;
          const next = x - fx / dfx;
          if (Math.abs(next - x) < 1e-10) {
            x = next;
            if (Math.abs(Number(compiled.evaluate({ [solveVar]: x, pi: Math.PI, e: Math.E }))) < 1e-6) {
              if (!roots.some((r) => Math.abs(r - x) < 1e-5)) roots.push(x);
            }
            break;
          }
          x = next;
        }
      }
      if (roots.length > 0) {
        const sorted = roots.sort((a, b) => a - b).map((r) => `${solveVar} ≈ ${Number(r.toPrecision(8))}`);
        return {
          ok: true,
          operation,
          symbolic: sorted.join(',  '),
          numerical: sorted.join(', '),
          steps: [`Solved ${targetExpr} = 0 numerically via Newton-Raphson.`],
        };
      }
      return { ok: false, operation, symbolic: '', steps: [], error: 'No real roots found in search interval.' };
    }

    if (operation === 'LIMIT') {
      const target = substituteValue ? parseFloat(substituteValue) : 0;
      const compiled = math.compile(pre);
      const epsilons = [1e-2, 1e-4, 1e-6, 1e-8];
      const left = epsilons.map((h) => Number(compiled.evaluate({ [variable]: target - h, pi: Math.PI, e: Math.E })));
      const right = epsilons.map((h) => Number(compiled.evaluate({ [variable]: target + h, pi: Math.PI, e: Math.E })));
      const lVal = left[left.length - 1];
      const rVal = right[right.length - 1];
      const exists = Number.isFinite(lVal) && Number.isFinite(rVal) && Math.abs(lVal - rVal) < 1e-4;
      const cleanVal = exists ? Number(((lVal + rVal) / 2).toPrecision(8)) : null;
      return {
        ok: true,
        operation,
        symbolic: exists ? `lim(${variable}→${target}) = ${cleanVal}` : `L⁻ = ${lVal.toPrecision(6)}, L⁺ = ${rVal.toPrecision(6)}`,
        numerical: cleanVal !== null ? String(cleanVal) : undefined,
        steps: [
          `Approaching ${variable} → ${target}⁻: ${left.map((v) => Number(v.toPrecision(6))).join(' → ')}`,
          `Approaching ${variable} → ${target}⁺: ${right.map((v) => Number(v.toPrecision(6))).join(' → ')}`,
          exists ? `Two-sided limit converges to ${cleanVal}` : 'Left and right limits diverge or differ.',
        ],
      };
    }

    if (operation === 'PARTIAL') {
      // Unwrap outer parentheses (e.g., from frac(a, b) -> ((a)/(b))) and split on top-level '/'
      let target = toPlainMathExpression(expr).trim();
      while (target.startsWith('(') && target.endsWith(')')) {
        let d = 0;
        let wrapsAll = true;
        for (let i = 0; i < target.length; i++) {
          if (target[i] === '(') d++;
          else if (target[i] === ')') d--;
          if (d === 0 && i < target.length - 1) {
            wrapsAll = false;
            break;
          }
        }
        if (!wrapsAll) break;
        target = target.slice(1, -1).trim();
      }
      let depth = 0;
      let slashIdx = -1;
      for (let i = 0; i < target.length; i++) {
        if (target[i] === '(') depth++;
        else if (target[i] === ')') depth--;
        else if (target[i] === '/' && depth === 0) {
          slashIdx = i;
          break;
        }
      }
      if (slashIdx !== -1) {
        const numStr = target.slice(0, slashIdx).trim();
        const denStr = target.slice(slashIdx + 1).trim();
        const numPoly = extractPolynomialCoeffs(numStr, variable);
        const denPoly = extractPolynomialCoeffs(denStr, variable);
        if (numPoly && denPoly && denPoly.length === 3 && numPoly.length <= 2) {
          const [c0, c1, c2] = denPoly;
          const disc = c1 * c1 - 4 * c2 * c0;
          if (disc > 1e-8) {
            const r1 = (-c1 + Math.sqrt(disc)) / (2 * c2);
            const r2 = (-c1 - Math.sqrt(disc)) / (2 * c2);
            const evalNum = (x: number) => (numPoly[0] || 0) + (numPoly[1] || 0) * x;
            const A = evalNum(r1) / (c2 * (r1 - r2));
            const B = evalNum(r2) / (c2 * (r2 - r1));
            const Aclean = Number(A.toPrecision(6));
            const Bclean = Number(B.toPrecision(6));
            const f1 = r1 >= 0 ? `(${variable} - ${Number(r1.toPrecision(5))})` : `(${variable} + ${Number(Math.abs(r1).toPrecision(5))})`;
            const f2 = r2 >= 0 ? `(${variable} - ${Number(r2.toPrecision(5))})` : `(${variable} + ${Number(Math.abs(r2).toPrecision(5))})`;
            return {
              ok: true,
              operation,
              symbolic: `${Aclean} / ${f1}  +  ${Bclean} / ${f2}`,
              steps: [
                `Factored denominator roots: r₁ = ${Number(r1.toPrecision(5))}, r₂ = ${Number(r2.toPrecision(5))}`,
                `Heaviside cover-up residues: A = ${Aclean}, B = ${Bclean}`,
              ],
            };
          }
        }
      }
      return {
        ok: true,
        operation,
        symbolic: math.rationalize(pre).toString(),
        steps: [`Rationalized expression: ${math.rationalize(pre).toString()}`],
      };
    }

    if (operation === 'TRIG' || operation === 'LOG') {
      let s = pre;
      // Known trig identities
      s = s
        .replace(/sin\(([^)]+)\)\^2\s*\+\s*cos\(\1\)\^2/g, '1')
        .replace(/cos\(([^)]+)\)\^2\s*\+\s*sin\(\1\)\^2/g, '1')
        .replace(/sin\(([^)]+)\)\s*\/\s*cos\(\1\)/g, 'tan($1)');
      const simplified = math.simplify(s).toString();
      return {
        ok: true,
        operation,
        symbolic: simplified,
        steps: [`Applied algebraic & ${operation === 'TRIG' ? 'trigonometric' : 'logarithmic'} simplification`, `Result: ${simplified}`],
      };
    }

    return { ok: false, operation, symbolic: '', steps: [], error: 'Unsupported CAS operation.' };
  } catch (err) {
    return {
      ok: false,
      operation,
      symbolic: '',
      steps: [],
      error: err instanceof Error ? err.message : 'CAS evaluation error',
    };
  }
}
