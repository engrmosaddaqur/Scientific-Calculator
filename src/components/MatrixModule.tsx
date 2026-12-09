import React, { useState } from 'react';
import {
  createMatrix,
  formatNumClean,
  Matrix,
  matrixAdd,
  matrixAdjoint,
  matrixDet,
  matrixEigen,
  matrixIdentity,
  matrixInverse,
  matrixMul,
  matrixPower,
  matrixRREF,
  matrixScalar,
  matrixSub,
  matrixTrace,
  matrixTranspose,
} from '../engine/matrixVectorComplex';

export const MatrixModule: React.FC = () => {
  const [rowsA, setRowsA] = useState(3);
  const [colsA, setColsA] = useState(3);
  const [matA, setMatA] = useState<Matrix>([
    [4, 1, 0],
    [1, 3, 1],
    [0, 1, 2],
  ]);

  const [rowsB, setRowsB] = useState(3);
  const [colsB, setColsB] = useState(3);
  const [matB, setMatB] = useState<Matrix>([
    [1, 0, 2],
    [0, 1, 0],
    [2, 0, 1],
  ]);

  const [scalarK, setScalarK] = useState('2');
  const [powerP, setPowerP] = useState('2');
  const [outTitle, setOutTitle] = useState('Result');
  const [outMatrix, setOutMatrix] = useState<Matrix | null>(null);
  const [outText, setOutText] = useState<string>('');
  const [outSteps, setOutSteps] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const resizeMatrix = (mat: Matrix, r: number, c: number): Matrix => {
    const next = createMatrix(r, c, 0);
    for (let i = 0; i < Math.min(r, mat.length); i++) {
      for (let j = 0; j < Math.min(c, mat[0].length); j++) {
        next[i][j] = mat[i][j];
      }
    }
    return next;
  };

  const runOp = (title: string, fn: () => void) => {
    setErrorMsg('');
    setOutMatrix(null);
    setOutText('');
    setOutSteps([]);
    setOutTitle(title);
    try {
      fn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Matrix error');
    }
  };

  const renderGridEditor = (
    label: string,
    mat: Matrix,
    rows: number,
    cols: number,
    setRows: (n: number) => void,
    setCols: (n: number) => void,
    setMat: (m: Matrix) => void
  ) => (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{label}</span>
        <div className="flex items-center gap-1.5 text-xs font-mono">
          <select
            value={rows}
            onChange={(e) => {
              const r = Number(e.target.value);
              setRows(r);
              setMat(resizeMatrix(mat, r, cols));
            }}
            className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-1.5 py-1"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <span>×</span>
          <select
            value={cols}
            onChange={(e) => {
              const c = Number(e.target.value);
              setCols(c);
              setMat(resizeMatrix(mat, rows, c));
            }}
            className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-1.5 py-1"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setMat(rows === cols ? matrixIdentity(rows) : createMatrix(rows, cols, 0))}
            className="px-2 py-1 rounded bg-slate-100 dark:bg-[#222631] hover:bg-slate-200 dark:hover:bg-[#2c3140] cursor-pointer"
          >
            {rows === cols ? 'I' : '0'}
          </button>
          <button
            type="button"
            onClick={() => setMat(createMatrix(rows, cols, 0))}
            className="px-2 py-1 rounded bg-slate-100 dark:bg-[#222631] hover:bg-slate-200 dark:hover:bg-[#2c3140] cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div
          className="grid gap-1.5 w-fit"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(52px, 1fr))` }}
        >
          {mat.map((row, r) =>
            row.map((val, c) => (
              <input
                key={`${r}-${c}`}
                type="number"
                value={val}
                onChange={(e) => {
                  const next = mat.map((rw) => [...rw]);
                  next[r][c] = parseFloat(e.target.value) || 0;
                  setMat(next);
                }}
                className="w-14 sm:w-16 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-1.5 py-1.5 font-mono text-xs text-center focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            ))
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Matrix Calculator</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Operations up to 6×6: Determinant, Inverse, RREF, Rank, Trace, Adjoint, Powers, and Eigenvalues
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderGridEditor('Matrix A', matA, rowsA, colsA, setRowsA, setColsA, setMatA)}
        {renderGridEditor('Matrix B', matB, rowsB, colsB, setRowsB, setColsB, setMatB)}
      </div>

      {/* Operation Buttons */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-3.5 space-y-3">
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'A + B', fn: () => runOp('A + B', () => setOutMatrix(matrixAdd(matA, matB))) },
            { label: 'A − B', fn: () => runOp('A − B', () => setOutMatrix(matrixSub(matA, matB))) },
            { label: 'A × B', fn: () => runOp('A × B', () => setOutMatrix(matrixMul(matA, matB))) },
            { label: 'Aᵀ', fn: () => runOp('Transpose Aᵀ', () => setOutMatrix(matrixTranspose(matA))) },
            { label: 'A⁻¹', fn: () => runOp('Inverse A⁻¹', () => setOutMatrix(matrixInverse(matA))) },
            { label: 'det(A)', fn: () => runOp('Determinant det(A)', () => setOutText(`det(A) = ${formatNumClean(matrixDet(matA), 10)}`)) },
            { label: 'rank(A)', fn: () => runOp('Rank of A', () => setOutText(`rank(A) = ${matrixRREF(matA).rank}`)) },
            { label: 'trace(A)', fn: () => runOp('Trace of A', () => setOutText(`tr(A) = ${formatNumClean(matrixTrace(matA), 10)}`)) },
            { label: 'adj(A)', fn: () => runOp('Adjoint adj(A)', () => setOutMatrix(matrixAdjoint(matA))) },
            {
              label: 'RREF(A)',
              fn: () =>
                runOp('Reduced Row Echelon Form (RREF)', () => {
                  const res = matrixRREF(matA);
                  setOutMatrix(res.rref);
                  setOutText(`rank(A) = ${res.rank}`);
                  setOutSteps(res.steps);
                }),
            },
            {
              label: 'Eigen(A)',
              fn: () =>
                runOp('Eigenvalues & Eigenvectors of A', () => {
                  const res = matrixEigen(matA);
                  setOutText(`λ = [ ${res.eigenvalues.join(',  ')} ] — ${res.note}`);
                  if (res.eigenvectors) setOutMatrix(res.eigenvectors);
                }),
            },
          ].map((btn) => (
            <button
              key={btn.label}
              type="button"
              onClick={btn.fn}
              className="px-3 py-2 rounded-lg font-mono text-xs font-semibold bg-slate-100 dark:bg-[#222631] hover:bg-indigo-600 hover:text-white text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span>k =</span>
            <input
              type="number"
              value={scalarK}
              onChange={(e) => setScalarK(e.target.value)}
              className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1"
            />
            <button
              type="button"
              onClick={() => runOp(`${scalarK} · A`, () => setOutMatrix(matrixScalar(matA, parseFloat(scalarK) || 0)))}
              className="px-3 py-1.5 rounded-md bg-indigo-600 text-white font-semibold cursor-pointer"
            >
              k·A
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span>n =</span>
            <input
              type="number"
              min={0}
              max={12}
              value={powerP}
              onChange={(e) => setPowerP(e.target.value)}
              className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1"
            />
            <button
              type="button"
              onClick={() => runOp(`A^${powerP}`, () => setOutMatrix(matrixPower(matA, parseInt(powerP, 10) || 0)))}
              className="px-3 py-1.5 rounded-md bg-indigo-600 text-white font-semibold cursor-pointer"
            >
              Aⁿ
            </button>
          </div>
        </div>
      </div>

      {/* Output Panel */}
      {(outMatrix || outText || errorMsg) && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-indigo-500">{outTitle}</div>
          {errorMsg && <div className="text-sm font-mono text-rose-500">{errorMsg}</div>}
          {outText && (
            <div className="p-3 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] font-mono text-sm font-bold text-slate-900 dark:text-emerald-300">
              {outText}
            </div>
          )}
          {outMatrix && (
            <div className="overflow-x-auto">
              <div className="inline-block p-3 rounded-lg bg-[#DCE7E0] dark:bg-[#0D1015] border border-slate-300 dark:border-slate-800">
                <table className="font-mono text-sm text-slate-900 dark:text-slate-100">
                  <tbody>
                    {outMatrix.map((row, r) => (
                      <tr key={r}>
                        {row.map((val, c) => (
                          <td key={c} className="px-3 py-1 text-right">
                            {formatNumClean(val, 6)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {outSteps.length > 0 && (
            <div className="space-y-1 text-xs font-mono text-slate-500 dark:text-slate-400">
              {outSteps.map((s, i) => (
                <div key={i}>
                  {i + 1}. {s}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
