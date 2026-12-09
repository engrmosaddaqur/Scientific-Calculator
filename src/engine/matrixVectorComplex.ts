import { AngleMode } from '../types/calculator';

export type Matrix = number[][];

export function createMatrix(rows: number, cols: number, fill = 0): Matrix {
  return Array.from({ length: rows }, () => Array(cols).fill(fill));
}

export function cloneMatrix(m: Matrix): Matrix {
  return m.map((r) => [...r]);
}

export function formatNumClean(n: number, digits = 6): string {
  if (Math.abs(n) < 1e-11) return '0';
  return String(Number(n.toPrecision(digits)));
}

export function matrixAdd(A: Matrix, B: Matrix): Matrix {
  if (A.length !== B.length || A[0].length !== B[0].length) {
    throw new Error(`Dimension mismatch: (${A.length}×${A[0].length}) vs (${B.length}×${B[0].length})`);
  }
  return A.map((r, i) => r.map((v, j) => v + B[i][j]));
}

export function matrixSub(A: Matrix, B: Matrix): Matrix {
  if (A.length !== B.length || A[0].length !== B[0].length) {
    throw new Error(`Dimension mismatch: (${A.length}×${A[0].length}) vs (${B.length}×${B[0].length})`);
  }
  return A.map((r, i) => r.map((v, j) => v - B[i][j]));
}

export function matrixMul(A: Matrix, B: Matrix): Matrix {
  if (A[0].length !== B.length) {
    throw new Error(`Incompatible for multiplication: (${A.length}×${A[0].length}) × (${B.length}×${B[0].length})`);
  }
  const out = createMatrix(A.length, B[0].length);
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < B[0].length; j++) {
      let sum = 0;
      for (let k = 0; k < B.length; k++) sum += A[i][k] * B[k][j];
      out[i][j] = sum;
    }
  }
  return out;
}

export function matrixScalar(A: Matrix, k: number): Matrix {
  return A.map((r) => r.map((v) => v * k));
}

export function matrixTranspose(A: Matrix): Matrix {
  return A[0].map((_, j) => A.map((row) => row[j]));
}

export function matrixTrace(A: Matrix): number {
  if (A.length !== A[0].length) throw new Error('Trace requires a square matrix.');
  return A.reduce((acc, row, i) => acc + row[i], 0);
}

export function matrixIdentity(n: number): Matrix {
  const m = createMatrix(n, n);
  for (let i = 0; i < n; i++) m[i][i] = 1;
  return m;
}

export function matrixPower(A: Matrix, p: number): Matrix {
  if (A.length !== A[0].length) throw new Error('Matrix power requires a square matrix.');
  if (p < 0 || !Number.isInteger(p)) throw new Error('Power must be a non-negative integer.');
  let result = matrixIdentity(A.length);
  let base = cloneMatrix(A);
  let exp = p;
  while (exp > 0) {
    if (exp % 2 === 1) result = matrixMul(result, base);
    base = matrixMul(base, base);
    exp = Math.floor(exp / 2);
  }
  return result;
}

export function matrixRREF(A: Matrix): { rref: Matrix; rank: number; steps: string[] } {
  const m = cloneMatrix(A);
  const rows = m.length;
  const cols = m[0].length;
  const steps: string[] = [];
  let lead = 0;
  let rank = 0;

  for (let r = 0; r < rows; r++) {
    if (lead >= cols) break;
    let i = r;
    while (Math.abs(m[i][lead]) < 1e-11) {
      i++;
      if (i === rows) {
        i = r;
        lead++;
        if (lead === cols) return { rref: m, rank, steps };
      }
    }
    if (i !== r) {
      [m[i], m[r]] = [m[r], m[i]];
      steps.push(`R${r + 1} ↔ R${i + 1}`);
    }
    const lv = m[r][lead];
    if (Math.abs(lv) > 1e-11) {
      rank++;
      for (let j = 0; j < cols; j++) m[r][j] /= lv;
      steps.push(`R${r + 1} ← R${r + 1} / ${formatNumClean(lv, 4)}`);
    }
    for (let k = 0; k < rows; k++) {
      if (k !== r && Math.abs(m[k][lead]) > 1e-11) {
        const factor = m[k][lead];
        for (let j = 0; j < cols; j++) m[k][j] -= factor * m[r][j];
        steps.push(`R${k + 1} ← R${k + 1} - (${formatNumClean(factor, 4)})·R${r + 1}`);
      }
    }
    lead++;
  }
  return { rref: m, rank, steps };
}

export function matrixDet(A: Matrix): number {
  const n = A.length;
  if (n !== A[0].length) throw new Error('Determinant requires a square matrix.');
  const m = cloneMatrix(A);
  let det = 1;
  for (let i = 0; i < n; i++) {
    let piv = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(m[r][i]) > Math.abs(m[piv][i])) piv = r;
    }
    if (Math.abs(m[piv][i]) < 1e-12) return 0;
    if (piv !== i) {
      [m[i], m[piv]] = [m[piv], m[i]];
      det = -det;
    }
    det *= m[i][i];
    for (let r = i + 1; r < n; r++) {
      const f = m[r][i] / m[i][i];
      for (let c = i; c < n; c++) m[r][c] -= f * m[i][c];
    }
  }
  return det;
}

export function matrixInverse(A: Matrix): Matrix {
  const n = A.length;
  if (n !== A[0].length) throw new Error('Inverse requires a square matrix.');
  const aug = A.map((row, i) => [...row, ...matrixIdentity(n)[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[piv][col])) piv = r;
    }
    if (Math.abs(aug[piv][col]) < 1e-11) throw new Error('Matrix is singular (det = 0); inverse does not exist.');
    [aug[col], aug[piv]] = [aug[piv], aug[col]];
    const div = aug[col][col];
    for (let j = 0; j < 2 * n; j++) aug[col][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r !== col) {
        const f = aug[r][col];
        for (let j = 0; j < 2 * n; j++) aug[r][j] -= f * aug[col][j];
      }
    }
  }
  return aug.map((row) => row.slice(n));
}

export function matrixAdjoint(A: Matrix): Matrix {
  const n = A.length;
  if (n !== A[0].length) throw new Error('Adjoint requires a square matrix.');
  if (n === 1) return [[1]];
  const cofactors = createMatrix(n, n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const sub = A.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j));
      const sign = (i + j) % 2 === 0 ? 1 : -1;
      cofactors[i][j] = sign * matrixDet(sub);
    }
  }
  return matrixTranspose(cofactors);
}

export function matrixEigen(A: Matrix): { eigenvalues: string[]; eigenvectors?: Matrix; note: string } {
  const n = A.length;
  if (n !== A[0].length) throw new Error('Eigenvalues require a square matrix.');
  if (n === 1) {
    return { eigenvalues: [formatNumClean(A[0][0])], eigenvectors: [[1]], note: 'Exact 1×1' };
  }
  if (n === 2) {
    const tr = A[0][0] + A[1][1];
    const det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    const disc = tr * tr - 4 * det;
    if (disc >= 0) {
      const l1 = (tr + Math.sqrt(disc)) / 2;
      const l2 = (tr - Math.sqrt(disc)) / 2;
      const getVec = (lam: number): [number, number] => {
        if (Math.abs(A[0][1]) > 1e-10) {
          const v = [A[0][1], lam - A[0][0]];
          const mag = Math.hypot(v[0], v[1]) || 1;
          return [v[0] / mag, v[1] / mag];
        }
        if (Math.abs(A[1][0]) > 1e-10) {
          const v = [lam - A[1][1], A[1][0]];
          const mag = Math.hypot(v[0], v[1]) || 1;
          return [v[0] / mag, v[1] / mag];
        }
        return Math.abs(lam - A[0][0]) < 1e-10 ? [1, 0] : [0, 1];
      };
      const v1 = getVec(l1);
      const v2 = getVec(l2);
      return {
        eigenvalues: [formatNumClean(l1), formatNumClean(l2)],
        eigenvectors: [
          [v1[0], v2[0]],
          [v1[1], v2[1]],
        ],
        note: 'Exact 2×2 characteristic equation (columns are unit eigenvectors)',
      };
    }
    const re = tr / 2;
    const im = Math.sqrt(-disc) / 2;
    return {
      eigenvalues: [`${formatNumClean(re)} + ${formatNumClean(im)}i`, `${formatNumClean(re)} − ${formatNumClean(im)}i`],
      note: 'Complex conjugate eigenvalues',
    };
  }

  // Symmetric check for Jacobi eigenvalue algorithm
  const isSym = A.every((row, i) => row.every((v, j) => Math.abs(v - A[j][i]) < 1e-9));
  if (isSym) {
    const D = cloneMatrix(A);
    let V = matrixIdentity(n);
    for (let iter = 0; iter < 80; iter++) {
      let p = 0, q = 1, maxOff = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (Math.abs(D[i][j]) > maxOff) {
            maxOff = Math.abs(D[i][j]);
            p = i;
            q = j;
          }
        }
      }
      if (maxOff < 1e-11) break;
      const app = D[p][p], aqq = D[q][q], apq = D[p][q];
      const phi = 0.5 * Math.atan2(2 * apq, aqq - app);
      const c = Math.cos(phi), s = Math.sin(phi);
      for (let i = 0; i < n; i++) {
        if (i !== p && i !== q) {
          const dip = D[i][p], diq = D[i][q];
          D[i][p] = D[p][i] = c * dip - s * diq;
          D[i][q] = D[q][i] = s * dip + c * diq;
        }
      }
      D[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
      D[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
      D[p][q] = D[q][p] = 0;

      const rot = matrixIdentity(n);
      rot[p][p] = c; rot[q][q] = c; rot[p][q] = s; rot[q][p] = -s;
      V = matrixMul(V, rot);
    }
    return {
      eigenvalues: D.map((r, i) => formatNumClean(r[i])),
      eigenvectors: V,
      note: 'Real symmetric Jacobi diagonalization (columns are orthonormal eigenvectors)',
    };
  }

  // General real matrix QR iteration (Householder / Gram-Schmidt QR)
  let Ak = cloneMatrix(A);
  for (let iter = 0; iter < 120; iter++) {
    // Gram-Schmidt QR
    const Q = createMatrix(n, n);
    const R = createMatrix(n, n);
    for (let j = 0; j < n; j++) {
      const v = Ak.map((row) => row[j]);
      for (let i = 0; i < j; i++) {
        let dot = 0;
        for (let k = 0; k < n; k++) dot += Q[k][i] * v[k];
        R[i][j] = dot;
        for (let k = 0; k < n; k++) v[k] -= dot * Q[k][i];
      }
      const norm = Math.hypot(...v) || 1e-12;
      R[j][j] = norm;
      for (let k = 0; k < n; k++) Q[k][j] = v[k] / norm;
    }
    Ak = matrixMul(R, Q);
  }
  return {
    eigenvalues: Ak.map((r, i) => formatNumClean(r[i])),
    note: 'QR algorithm approximation (real eigenvalues along diagonal)',
  };
}

// VECTOR CALCULATOR
export function vectorOps(u: number[], v: number[], angleMode: AngleMode) {
  const dim = u.length;
  const add = u.map((x, i) => x + v[i]);
  const sub = u.map((x, i) => x - v[i]);
  const dot = u.reduce((acc, x, i) => acc + x * v[i], 0);
  const magU = Math.hypot(...u);
  const magV = Math.hypot(...v);
  const unitU = magU > 0 ? u.map((x) => x / magU) : u.map(() => 0);
  const unitV = magV > 0 ? v.map((x) => x / magV) : v.map(() => 0);

  let angleRad = 0;
  if (magU > 0 && magV > 0) {
    const cosT = Math.min(1, Math.max(-1, dot / (magU * magV)));
    angleRad = Math.acos(cosT);
  }
  const angle =
    angleMode === 'DEG' ? (angleRad * 180) / Math.PI : angleMode === 'GRAD' ? (angleRad * 200) / Math.PI : angleRad;

  const projScalar = magV > 0 ? dot / magV : 0;
  const projVec = magV > 0 ? v.map((x) => (dot / (magV * magV)) * x) : v.map(() => 0);

  let cross: number[] | null = null;
  if (dim === 3) {
    cross = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
  } else if (dim === 2) {
    // 2D scalar z-component of cross product
    cross = [0, 0, u[0] * v[1] - u[1] * v[0]];
  }

  return { add, sub, dot, cross, magU, magV, unitU, unitV, angle, projScalar, projVec };
}

// COMPLEX NUMBER CALCULATOR
export interface ComplexVal {
  re: number;
  im: number;
}

export function formatComplex(z: ComplexVal, digits = 6): string {
  const re = Math.abs(z.re) < 1e-11 ? 0 : z.re;
  const im = Math.abs(z.im) < 1e-11 ? 0 : z.im;
  if (im === 0) return formatNumClean(re, digits);
  if (re === 0) return `${formatNumClean(im, digits)}i`;
  const sign = im >= 0 ? '+' : '−';
  return `${formatNumClean(re, digits)} ${sign} ${formatNumClean(Math.abs(im), digits)}i`;
}

export function complexAnalysis(z1: ComplexVal, z2: ComplexVal, nPow: number, angleMode: AngleMode) {
  const add = { re: z1.re + z2.re, im: z1.im + z2.im };
  const sub = { re: z1.re - z2.re, im: z1.im - z2.im };
  const mul = { re: z1.re * z2.re - z1.im * z2.im, im: z1.re * z2.im + z1.im * z2.re };
  const denom = z2.re * z2.re + z2.im * z2.im;
  const div = denom > 1e-14
    ? { re: (z1.re * z2.re + z1.im * z2.im) / denom, im: (z1.im * z2.re - z1.re * z2.im) / denom }
    : null;

  const mod1 = Math.hypot(z1.re, z1.im);
  const argRad1 = Math.atan2(z1.im, z1.re);
  const argDisplay1 =
    angleMode === 'DEG' ? (argRad1 * 180) / Math.PI : angleMode === 'GRAD' ? (argRad1 * 200) / Math.PI : argRad1;

  const conj1 = { re: z1.re, im: -z1.im };
  const polar1 = `${formatNumClean(mod1)} ∠ ${formatNumClean(argDisplay1)}${angleMode === 'DEG' ? '°' : angleMode === 'GRAD' ? 'ᵍ' : ' rad'}`;
  const euler1 = `${formatNumClean(mod1)} · e^(${formatNumClean(argRad1)}i)`;

  // z1 ^ nPow
  const rPow = Math.pow(mod1, nPow);
  const thetaPow = argRad1 * nPow;
  const powResult = { re: rPow * Math.cos(thetaPow), im: rPow * Math.sin(thetaPow) };

  // All k-th roots for integer nPow >= 2 (cap at 8)
  const rootN = Math.max(2, Math.min(8, Math.round(Math.abs(nPow)) || 2));
  const rRoot = Math.pow(mod1, 1 / rootN);
  const roots: ComplexVal[] = [];
  for (let k = 0; k < rootN; k++) {
    const th = (argRad1 + 2 * Math.PI * k) / rootN;
    roots.push({ re: rRoot * Math.cos(th), im: rRoot * Math.sin(th) });
  }

  return { add, sub, mul, div, mod1, argRad1, argDisplay1, conj1, polar1, euler1, powResult, rootN, roots };
}
