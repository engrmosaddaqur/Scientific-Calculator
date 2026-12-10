import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { AngleMode } from '../types/calculator';
import { evaluateAtX } from '../engine/mathCore';
import { all, create } from 'mathjs';
import { preprocessExpression } from '../engine/mathCore';

const math = create(all);

export interface PlotFunction {
  id: string;
  expr: string;
  exprY?: string; // used for parametric
  color: string;
  dashed: boolean;
  visible: boolean;
}

interface GraphingModuleProps {
  angleMode: AngleMode;
  initialExpr?: string;
}

const PALETTE = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#06B6D4'];

export const GraphingModule: React.FC<GraphingModuleProps> = ({ angleMode, initialExpr }) => {
  const [plotMode, setPlotMode] = useState<'cartesian' | 'polar' | 'parametric'>('cartesian');
  const [functions, setFunctions] = useState<PlotFunction[]>([
    { id: 'f1', expr: initialExpr || 'x^2 - 2', color: PALETTE[0], dashed: false, visible: true },
    { id: 'f2', expr: 'sin(x)', color: PALETTE[1], dashed: false, visible: true },
  ]);

  const [xMin, setXMin] = useState(-8);
  const [xMax, setXMax] = useState(8);
  const [yMin, setYMin] = useState(-5);
  const [yMax, setYMax] = useState(5);
  const [showGrid, setShowGrid] = useState(true);
  const [hoverCoord, setHoverCoord] = useState<{ x: number; y: number; fVals: { label: string; y: number; color: string }[] } | null>(null);
  const [tableStart, setTableStart] = useState(-4);
  const [tableStep, setTableStep] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({ active: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    if (initialExpr && initialExpr.trim()) {
      setFunctions((prev) => {
        if (prev[0]?.expr === initialExpr) return prev;
        return [{ id: 'f1', expr: initialExpr, color: PALETTE[0], dashed: false, visible: true }, ...prev.slice(1)];
      });
    }
  }, [initialExpr]);

  // Compute roots, extrema, and intersections for visible Cartesian functions
  const analysis = useMemo(() => {
    if (plotMode !== 'cartesian') return { roots: [], extrema: [], intersections: [] };
    const visibleFns = functions.filter((f) => f.visible && f.expr.trim());
    const roots: { fnId: string; x: number; color: string }[] = [];
    const extrema: { fnId: string; kind: 'Max' | 'Min'; x: number; y: number; color: string }[] = [];
    const intersections: { x: number; y: number }[] = [];

    const samples = 240;
    const dx = (xMax - xMin) / samples;

    for (const fn of visibleFns) {
      let prevX = xMin;
      let prevY = evaluateAtX(fn.expr, prevX, angleMode);
      let prevSlope = NaN;

      for (let i = 1; i <= samples; i++) {
        const x = xMin + i * dx;
        const y = evaluateAtX(fn.expr, x, angleMode);
        if (Number.isFinite(prevY) && Number.isFinite(y)) {
          // Root crossing
          if (prevY * y < 0 && Math.abs(y - prevY) < (yMax - yMin) * 2) {
            // Bisection refine
            let a = prevX, b = x, fa = prevY;
            for (let k = 0; k < 20; k++) {
              const m = 0.5 * (a + b);
              const fm = evaluateAtX(fn.expr, m, angleMode);
              if (!Number.isFinite(fm)) break;
              if (fa * fm <= 0) b = m;
              else {
                a = m;
                fa = fm;
              }
            }
            const r = 0.5 * (a + b);
            if (!roots.some((rt) => rt.fnId === fn.id && Math.abs(rt.x - r) < dx)) {
              roots.push({ fnId: fn.id, x: r, color: fn.color });
            }
          } else if (Math.abs(y) < 1e-3 && !roots.some((rt) => rt.fnId === fn.id && Math.abs(rt.x - x) < dx)) {
            roots.push({ fnId: fn.id, x, color: fn.color });
          }

          const slope = (y - prevY) / dx;
          if (Number.isFinite(prevSlope) && prevSlope * slope < 0) {
            const kind = prevSlope > 0 && slope < 0 ? 'Max' : 'Min';
            const ex = prevX;
            const ey = prevY;
            if (Math.abs(ey) < 1e4 && !extrema.some((e) => e.fnId === fn.id && Math.abs(e.x - ex) < dx * 2)) {
              extrema.push({ fnId: fn.id, kind, x: ex, y: ey, color: fn.color });
            }
          }
          prevSlope = slope;
        }
        prevX = x;
        prevY = y;
      }
    }

    // Intersections between pairs of functions
    for (let aIdx = 0; aIdx < visibleFns.length; aIdx++) {
      for (let bIdx = aIdx + 1; bIdx < visibleFns.length; bIdx++) {
        const fA = visibleFns[aIdx];
        const fB = visibleFns[bIdx];
        let pDiff = evaluateAtX(fA.expr, xMin, angleMode) - evaluateAtX(fB.expr, xMin, angleMode);
        for (let i = 1; i <= samples; i++) {
          const x = xMin + i * dx;
          const yA = evaluateAtX(fA.expr, x, angleMode);
          const yB = evaluateAtX(fB.expr, x, angleMode);
          const diff = yA - yB;
          if (Number.isFinite(pDiff) && Number.isFinite(diff) && pDiff * diff <= 0 && Math.abs(diff - pDiff) < (yMax - yMin) * 2) {
            let lo = x - dx, hi = x, fLo = pDiff;
            for (let k = 0; k < 20; k++) {
              const m = 0.5 * (lo + hi);
              const fm = evaluateAtX(fA.expr, m, angleMode) - evaluateAtX(fB.expr, m, angleMode);
              if (fLo * fm <= 0) hi = m;
              else {
                lo = m;
                fLo = fm;
              }
            }
            const ix = 0.5 * (lo + hi);
            const iy = evaluateAtX(fA.expr, ix, angleMode);
            if (Number.isFinite(iy) && !intersections.some((pt) => Math.abs(pt.x - ix) < dx)) {
              intersections.push({ x: ix, y: iy });
            }
          }
          pDiff = diff;
        }
      }
    }

    return {
      roots: roots.slice(0, 12),
      extrema: extrema.slice(0, 12),
      intersections: intersections.slice(0, 10),
    };
  }, [functions, xMin, xMax, yMin, yMax, angleMode, plotMode]);

  // Draw Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    const W = rect.width;
    const H = rect.height;

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#0B0E14' : '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toPxY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    // Nice grid step
    const niceStep = (span: number) => {
      const raw = span / 8;
      const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
      const norm = raw / pow10;
      if (norm < 1.5) return pow10;
      if (norm < 3.5) return 2 * pow10;
      if (norm < 7.5) return 5 * pow10;
      return 10 * pow10;
    };

    const stepX = niceStep(xMax - xMin);
    const stepY = niceStep(yMax - yMin);

    if (showGrid) {
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 1;
      const startX = Math.ceil(xMin / stepX) * stepX;
      for (let x = startX; x <= xMax; x += stepX) {
        const px = toPxX(x);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, H);
        ctx.stroke();
      }
      const startY = Math.ceil(yMin / stepY) * stepY;
      for (let y = startY; y <= yMax; y += stepY) {
        const py = toPxY(y);
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(W, py);
        ctx.stroke();
      }
    }

    // Axes
    ctx.strokeStyle = isDark ? 'rgba(226,232,240,0.45)' : 'rgba(15,23,42,0.5)';
    ctx.lineWidth = 1.5;
    if (xMin <= 0 && xMax >= 0) {
      const px0 = toPxX(0);
      ctx.beginPath();
      ctx.moveTo(px0, 0);
      ctx.lineTo(px0, H);
      ctx.stroke();
    }
    if (yMin <= 0 && yMax >= 0) {
      const py0 = toPxY(0);
      ctx.beginPath();
      ctx.moveTo(0, py0);
      ctx.lineTo(W, py0);
      ctx.stroke();
    }

    // Tick Labels
    ctx.fillStyle = isDark ? 'rgba(148,163,184,0.85)' : 'rgba(71,85,105,0.9)';
    ctx.font = '11px "JetBrains Mono", monospace';
    const axisY = Math.min(Math.max(toPxY(0) + 14, 14), H - 6);
    const startX = Math.ceil(xMin / stepX) * stepX;
    for (let x = startX; x <= xMax; x += stepX) {
      if (Math.abs(x) < 1e-9) continue;
      ctx.fillText(String(Number(x.toPrecision(4))), toPxX(x) + 3, axisY);
    }
    const axisX = Math.min(Math.max(toPxX(0) + 6, 6), W - 36);
    const startY = Math.ceil(yMin / stepY) * stepY;
    for (let y = startY; y <= yMax; y += stepY) {
      if (Math.abs(y) < 1e-9) continue;
      ctx.fillText(String(Number(y.toPrecision(4))), axisX, toPxY(y) - 4);
    }

    // Plot Functions
    for (const fn of functions) {
      if (!fn.visible || !fn.expr.trim()) continue;
      ctx.strokeStyle = fn.color;
      ctx.lineWidth = 2.2;
      ctx.setLineDash(fn.dashed ? [6, 4] : []);

      try {
        if (plotMode === 'cartesian') {
          ctx.beginPath();
          let started = false;
          let prevPy = 0;
          const steps = Math.max(320, Math.round(W));
          for (let i = 0; i <= steps; i++) {
            const x = xMin + (i / steps) * (xMax - xMin);
            const y = evaluateAtX(fn.expr, x, angleMode);
            if (!Number.isFinite(y)) {
              started = false;
              continue;
            }
            const px = toPxX(x);
            const py = toPxY(y);
            if (!started || Math.abs(py - prevPy) > H * 0.85) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
            prevPy = py;
          }
          ctx.stroke();
        } else if (plotMode === 'polar') {
          const pre = preprocessExpression(fn.expr);
          const compiled = math.compile(pre);
          ctx.beginPath();
          let started = false;
          for (let i = 0; i <= 720; i++) {
            const t = (i / 720) * Math.PI * 4;
            const r = Number(compiled.evaluate({ theta: t, t, x: t, pi: Math.PI, e: Math.E }));
            if (!Number.isFinite(r)) {
              started = false;
              continue;
            }
            const px = toPxX(r * Math.cos(t));
            const py = toPxY(r * Math.sin(t));
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
          }
          ctx.stroke();
        } else {
          // Parametric
          const cX = math.compile(preprocessExpression(fn.expr));
          const cY = math.compile(preprocessExpression(fn.exprY || 'sin(t)'));
          ctx.beginPath();
          let started = false;
          for (let i = 0; i <= 500; i++) {
            const t = -10 + (i / 500) * 20;
            const x = Number(cX.evaluate({ t, pi: Math.PI, e: Math.E }));
            const y = Number(cY.evaluate({ t, pi: Math.PI, e: Math.E }));
            if (!Number.isFinite(x) || !Number.isFinite(y)) {
              started = false;
              continue;
            }
            const px = toPxX(x);
            const py = toPxY(y);
            if (!started) {
              ctx.moveTo(px, py);
              started = true;
            } else {
              ctx.lineTo(px, py);
            }
          }
          ctx.stroke();
        }
      } catch {
        // Invalid expression skipped gracefully
      }
      ctx.setLineDash([]);
    }

    // Plot key analysis points (roots, extrema, intersections)
    for (const rt of analysis.roots) {
      ctx.fillStyle = rt.color;
      ctx.beginPath();
      ctx.arc(toPxX(rt.x), toPxY(0), 4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ex of analysis.extrema) {
      ctx.strokeStyle = ex.color;
      ctx.fillStyle = isDark ? '#0B0E14' : '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toPxX(ex.x), toPxY(ex.y), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const inter of analysis.intersections) {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(toPxX(inter.x), toPxY(inter.y), 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crosshair if hovering
    if (hoverCoord) {
      const px = toPxX(hoverCoord.x);
      const py = toPxY(hoverCoord.y);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.moveTo(0, py);
      ctx.lineTo(W, py);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [functions, xMin, xMax, yMin, yMax, showGrid, angleMode, plotMode, analysis, hoverCoord]);

  const zoomBy = (factor: number) => {
    const cx = (xMin + xMax) / 2;
    const cy = (yMin + yMax) / 2;
    const hw = ((xMax - xMin) / 2) * factor;
    const hh = ((yMax - yMin) / 2) * factor;
    setXMin(cx - hw);
    setXMax(cx + hw);
    setYMin(cy - hh);
    setYMax(cy + hh);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.15 : 0.87;
      const cx = (xMin + xMax) / 2;
      const cy = (yMin + yMax) / 2;
      const hw = ((xMax - xMin) / 2) * factor;
      const hh = ((yMax - yMin) / 2) * factor;
      setXMin(cx - hw);
      setXMax(cx + hw);
      setYMin(cy - hh);
      setYMax(cy + hh);
    };
    canvas.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onNativeWheel);
  }, [xMin, xMax, yMin, yMax]);

  const resetView = () => {
    setXMin(-8);
    setXMax(8);
    setYMin(-5);
    setYMax(5);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (dragRef.current.active) {
      const dxPx = e.clientX - dragRef.current.lastX;
      const dyPx = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      const dxWorld = (dxPx / rect.width) * (xMax - xMin);
      const dyWorld = (dyPx / rect.height) * (yMax - yMin);
      setXMin((v) => v - dxWorld);
      setXMax((v) => v - dxWorld);
      setYMin((v) => v + dyWorld);
      setYMax((v) => v + dyWorld);
      return;
    }

    const wx = xMin + (px / rect.width) * (xMax - xMin);
    const wy = yMax - (py / rect.height) * (yMax - yMin);
    const fVals =
      plotMode === 'cartesian'
        ? functions
            .filter((f) => f.visible && f.expr.trim())
            .map((f, idx) => ({
              label: `f${idx + 1}`,
              y: evaluateAtX(f.expr, wx, angleMode),
              color: f.color,
            }))
            .filter((v) => Number.isFinite(v.y))
        : [];
    setHoverCoord({ x: wx, y: wy, fVals });
  };

  const tableRows = useMemo(() => {
    const rows: { x: number; vals: string[] }[] = [];
    for (let i = 0; i < 9; i++) {
      const x = tableStart + i * tableStep;
      const vals = functions.map((f) => {
        if (!f.expr.trim()) return '—';
        try {
          const y = evaluateAtX(f.expr, x, angleMode);
          return Number.isFinite(y) ? String(Number(y.toPrecision(6))) : 'undef';
        } catch {
          return 'err';
        }
      });
      rows.push({ x, vals });
    }
    return rows;
  }, [functions, tableStart, tableStep, angleMode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">2D Graphing Calculator</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Interactive Cartesian, Polar, and Parametric plotter with roots, extrema, and intersections
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#1B1F28] border border-slate-200 dark:border-slate-800">
          {(['cartesian', 'polar', 'parametric'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setPlotMode(m);
                if (m === 'polar') {
                  setFunctions([{ id: 'p1', expr: '2 * cos(3 * t)', color: PALETTE[0], dashed: false, visible: true }]);
                } else if (m === 'parametric') {
                  setFunctions([{ id: 'pm1', expr: '3 * cos(t)', exprY: '2 * sin(2*t)', color: PALETTE[0], dashed: false, visible: true }]);
                } else {
                  setFunctions([
                    { id: 'f1', expr: 'x^2 - 2', color: PALETTE[0], dashed: false, visible: true },
                    { id: 'f2', expr: 'sin(x)', color: PALETTE[1], dashed: false, visible: true },
                  ]);
                }
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                plotMode === m
                  ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Asymmetric Split Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Controls */}
        <div className="lg:col-span-4 space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Functions
            </span>
            <button
              type="button"
              onClick={() =>
                setFunctions((prev) => [
                  ...prev,
                  {
                    id: `f_${Date.now()}`,
                    expr: plotMode === 'polar' ? '1 + sin(t)' : 'cos(x)',
                    exprY: 'sin(t)',
                    color: PALETTE[prev.length % PALETTE.length],
                    dashed: false,
                    visible: true,
                  },
                ])
              }
              className="px-2.5 py-1 rounded-md bg-indigo-600 text-white text-xs font-medium flex items-center gap-1 hover:bg-indigo-500 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          <div className="space-y-2">
            {functions.map((fn, idx) => (
              <div
                key={fn.id}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D0F13] space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={fn.visible}
                    onChange={(e) =>
                      setFunctions((prev) => prev.map((f) => (f.id === fn.id ? { ...f, visible: e.target.checked } : f)))
                    }
                    className="accent-indigo-600"
                  />
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: fn.color }} />
                  <span className="font-mono text-xs text-slate-500 shrink-0">
                    {plotMode === 'polar' ? `r${idx + 1}(t)=` : plotMode === 'parametric' ? `x${idx + 1}(t)=` : `y${idx + 1}=`}
                  </span>
                  <input
                    type="text"
                    value={fn.expr}
                    onChange={(e) =>
                      setFunctions((prev) => prev.map((f) => (f.id === fn.id ? { ...f, expr: e.target.value } : f)))
                    }
                    className="flex-1 min-w-0 bg-transparent font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFunctions((prev) => prev.map((f) => (f.id === fn.id ? { ...f, dashed: !f.dashed } : f)))
                    }
                    title="Toggle dashed/solid"
                    className="px-1.5 py-0.5 text-[10px] font-mono border border-slate-300 dark:border-slate-700 rounded cursor-pointer"
                  >
                    {fn.dashed ? '---' : '───'}
                  </button>
                  {functions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setFunctions((prev) => prev.filter((f) => f.id !== fn.id))}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {plotMode === 'parametric' && (
                  <div className="flex items-center gap-2 pl-6">
                    <span className="font-mono text-xs text-slate-500">y{idx + 1}(t)=</span>
                    <input
                      type="text"
                      value={fn.exprY || ''}
                      onChange={(e) =>
                        setFunctions((prev) => prev.map((f) => (f.id === fn.id ? { ...f, exprY: e.target.value } : f)))
                      }
                      className="flex-1 min-w-0 bg-transparent font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Axis Range Controls */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-mono">
            <label className="flex items-center justify-between gap-1">
              <span className="text-slate-500">X min</span>
              <input
                type="number"
                value={Number(xMin.toFixed(2))}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v)) setXMin(v);
                }}
                className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1 text-right"
              />
            </label>
            <label className="flex items-center justify-between gap-1">
              <span className="text-slate-500">X max</span>
              <input
                type="number"
                value={Number(xMax.toFixed(2))}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v)) setXMax(v);
                }}
                className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1 text-right"
              />
            </label>
            <label className="flex items-center justify-between gap-1">
              <span className="text-slate-500">Y min</span>
              <input
                type="number"
                value={Number(yMin.toFixed(2))}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v)) setYMin(v);
                }}
                className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1 text-right"
              />
            </label>
            <label className="flex items-center justify-between gap-1">
              <span className="text-slate-500">Y max</span>
              <input
                type="number"
                value={Number(yMax.toFixed(2))}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  if (!Number.isNaN(v)) setYMax(v);
                }}
                className="w-20 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1 text-right"
              />
            </label>
          </div>

          {/* Detected Features Summary */}
          {plotMode === 'cartesian' && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs font-mono">
              <div className="text-slate-500 dark:text-slate-400 font-sans font-semibold">Key Points in View</div>
              {analysis.roots.length > 0 && (
                <div className="text-slate-700 dark:text-slate-300">
                  Roots: {analysis.roots.map((r) => `(${r.x.toFixed(3)}, 0)`).join(', ')}
                </div>
              )}
              {analysis.extrema.length > 0 && (
                <div className="text-slate-700 dark:text-slate-300">
                  Extrema: {analysis.extrema.map((e) => `${e.kind}(${e.x.toFixed(2)}, ${e.y.toFixed(2)})`).join(', ')}
                </div>
              )}
              {analysis.intersections.length > 0 && (
                <div className="text-rose-500 dark:text-rose-400">
                  Intersections: {analysis.intersections.map((pt) => `(${pt.x.toFixed(3)}, ${pt.y.toFixed(3)})`).join(', ')}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Canvas Viewport */}
        <div className="lg:col-span-8 space-y-3">
          <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#0B0E14]">
            {/* HUD Toolbar */}
            <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg p-1 shadow-sm">
              <button
                type="button"
                onClick={() => zoomBy(0.75)}
                title="Zoom In"
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => zoomBy(1.35)}
                title="Zoom Out"
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetView}
                title="Reset Range"
                className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                className="px-2 py-1 text-xs font-mono rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Grid
              </button>
            </div>

            {/* Live Coordinate HUD */}
            {hoverCoord && (
              <div className="absolute bottom-3 left-3 z-10 rounded-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-mono pointer-events-none space-y-0.5">
                <div>
                  x: {hoverCoord.x.toFixed(3)} · y: {hoverCoord.y.toFixed(3)}
                </div>
                {hoverCoord.fVals.map((fv) => (
                  <div key={fv.label} style={{ color: fv.color }}>
                    {fv.label}({hoverCoord.x.toFixed(2)}) = {fv.y.toFixed(4)}
                  </div>
                ))}
              </div>
            )}

            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragRef.current.active = false;
                setHoverCoord(null);
              }}
              className="w-full h-[360px] sm:h-[420px] cursor-crosshair touch-none block"
            />
          </div>

          {/* Table of Values */}
          {plotMode === 'cartesian' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161920] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Table of Values</span>
                <div className="flex items-center gap-2 font-mono">
                  <span>Start:</span>
                  <input
                    type="number"
                    value={tableStart}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) setTableStart(v);
                    }}
                    className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1"
                  />
                  <span>Step:</span>
                  <input
                    type="number"
                    value={tableStep}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) setTableStep(v);
                    }}
                    className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D0F13] px-2 py-1"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-1.5 pr-3">x</th>
                      {functions.map((f, idx) => (
                        <th key={f.id} className="py-1.5 pr-3" style={{ color: f.color }}>
                          y{idx + 1} ({f.expr})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-100 dark:border-slate-800/60">
                        <td className="py-1 pr-3 font-semibold">{Number(row.x.toPrecision(4))}</td>
                        {row.vals.map((v, i) => (
                          <td key={i} className="py-1 pr-3">
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
