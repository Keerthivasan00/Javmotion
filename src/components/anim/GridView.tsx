import { useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { GridVisual } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf, mix, opIds } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";
import { useStageHeight } from "./stageSpace";

const GAP = 6;

type Pt = { x: number; y: number };

/** Path of an arrow from one cell to another: an arc above for the same row, to the left for the same column, a line otherwise. */
function arrowPath(a: Pt, b: Pt, size: number): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const half = size / 2;
  if (dy === 0) {
    const sgn = Math.sign(dx);
    const sx = a.x + sgn * (half - 6);
    const tx = b.x - sgn * (half - 6);
    const top = a.y - half + 2;
    const lift = Math.min(20, 8 + Math.abs(dx) / 10);
    return `M ${sx} ${top} Q ${(sx + tx) / 2} ${top - lift * 1.6} ${tx} ${top}`;
  }
  if (dx === 0) {
    const sgn = Math.sign(dy);
    const sy = a.y + sgn * (half - 6);
    const ty = b.y - sgn * (half - 6);
    const left = a.x - half + 2;
    const lift = Math.min(20, 8 + Math.abs(dy) / 10);
    return `M ${left} ${sy} Q ${left - lift * 1.6} ${(sy + ty) / 2} ${left} ${ty}`;
  }
  const len = Math.hypot(dx, dy);
  const trim = half * 0.78;
  const ux = dx / len;
  const uy = dy / len;
  return `M ${a.x + ux * trim} ${a.y + uy * trim} L ${b.x - ux * trim} ${b.y - uy * trim}`;
}

/**
 * A 2D table: row / column headers, the visited cell outlined and glowing, visit order in a corner badge.
 * DP upgrades: `deps` draw arrows from the cells a value is computed from, `caption` shows the formula,
 * `stack` lists the active recursive calls of a backtracking search.
 */
export function GridView() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const { t } = useTiming();
  const stageH = useStageHeight();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const step = steps[index];
  if (!step || step.visual.kind !== "grid") return null;
  const v: GridVisual = step.visual;
  const rows = v.cells.length;
  const cols = v.cells[0]?.length ?? 0;
  const labelled = steps.some((s) => s.visual.kind === "grid" && !!s.visual.rowLabels);
  const longest = labelled ? Math.max(...steps.flatMap((s) => (s.visual.kind === "grid" ? (s.visual.rowLabels ?? []).map((x) => x.length) : [0]))) : 0;
  const hasDeps = steps.some((s) => s.visual.kind === "grid" && (s.visual.deps?.length ?? 0) > 0);
  const headH = hasDeps ? 44 : 34;
  const colLabelTop = hasDeps ? 2 : headH - 24;
  const head = labelled ? Math.max(52, Math.ceil(longest * 8.6) + 14) : hasDeps ? 34 : 28;
  const hasStack = steps.some((s) => s.visual.kind === "grid" && s.visual.stack !== undefined);
  const stackW = hasStack ? 150 : 0;
  const bySpace = stageH > 0 ? Math.floor((stageH - headH - 44) / Math.max(rows, 1)) - GAP : 56;
  const size = Math.max(36, Math.min(56, bySpace, Math.floor(((width || 480) - head - stackW - 8 - (cols - 1) * GAP) / Math.max(cols, 1))));
  const pitch = size + GAP;
  const moved = opIds(step.ops, ["set", "highlight", "visit"]);
  const comparing = new Set<string>();
  for (const o of step.ops) if (o.t === "compare") (comparing.add(o.a.id), comparing.add(o.b.id));
  const deps = v.deps ?? [];
  const depKeys = new Set(deps.map((d) => `${d.row}:${d.col}`));
  const center = (r: number, c: number): Pt => ({ x: head + c * pitch + size / 2, y: headH + r * pitch + size / 2 });
  const gridW = head + cols * pitch;
  const gridH = headH + rows * pitch;
  const target = v.row !== undefined && v.col !== undefined ? center(v.row, v.col) : null;
  const hasCaption = steps.some((s) => s.visual.kind === "grid" && s.visual.caption !== undefined);

  return (
    <div ref={wrapRef} className="w-full overflow-x-auto" role="img" aria-label={`Grid with ${rows} rows and ${cols} columns`}>
      <div className="mx-auto flex w-max items-start gap-4 p-1">
        <div>
          <div className="relative" style={{ width: gridW, height: gridH, marginTop: 6 }}>
            {Array.from({ length: cols }, (_, c) => (
              <span
                key={`h${c}`}
                aria-hidden="true"
                className="absolute text-center font-mono text-sm font-semibold leading-5 transition-colors"
                style={{ left: head + c * pitch, top: colLabelTop, width: size, color: v.markCol === c ? "var(--c-active)" : "var(--text-faint)" }}
              >
                {v.colLabels?.[c] ?? c}
              </span>
            ))}
            {v.cells.map((rowCells, r) => (
              <div key={r}>
                <span
                  aria-hidden="true"
                  className="absolute text-center font-mono text-sm font-semibold transition-colors"
                  style={{ left: 0, top: headH + r * pitch + size / 2 - 10, width: head - 4, lineHeight: "20px", color: v.markRow === r ? "var(--c-active)" : "var(--text-faint)" }}
                >
                  {v.rowLabels?.[r] ?? r}
                </span>
                {rowCells.map((cell, c) => {
                  const here = v.row === r && v.col === c;
                  const isDep = depKeys.has(`${r}:${c}`);
                  const id = `g${r}:${c}`;
                  const look = lookOf(comparing.has(id), moved.has(id) || isDep, here ? "active" : cell.state);
                  const band = v.markRow === r || v.markCol === c;
                  const l = LOOKS[look];
                  return (
                    <div key={c} className="absolute" style={{ left: head + c * pitch, top: headH + r * pitch, width: size, height: size }}>
                      <motion.div
                        className="absolute inset-0 grid place-items-center rounded-lg border-2 font-mono font-bold"
                        animate={{ scale: here ? 1.08 : 1 }}
                        transition={{ duration: t(0.25) }}
                        style={{
                          fontSize: String(cell.value ?? "").length > 3 ? 14 : 18,
                          borderColor: l.border,
                          borderStyle: cell.state === "ruled" ? "dashed" : "solid",
                          background: band && look === "default" ? mix("var(--c-active)", 12, "var(--surface)") : l.bg,
                          color: l.color,
                          transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s`,
                          boxShadow: here ? `0 0 ${deps.length ? 22 : 14}px ${mix("var(--c-active)", deps.length ? 75 : 55)}` : undefined,
                        }}
                      >
                        <AnimatePresence mode="popLayout" initial={false}>
                          {cell.value !== null && cell.value !== "" && (
                            <motion.span
                              key={String(cell.value)}
                              initial={{ opacity: 0, scale: 0.85 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.85 }}
                              transition={{ duration: t(0.22) }}
                            >
                              {cell.value}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.div>
                      {cell.order !== undefined && (
                        <span
                          aria-hidden="true"
                          className="absolute -right-1 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-primary px-1 text-[14px] font-bold leading-none text-on-primary"
                        >
                          {cell.order}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
            <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={gridW} height={gridH} aria-hidden="true">
              <defs>
                <marker id="grid-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" style={{ fill: "var(--c-moved)" }} />
                </marker>
              </defs>
              {target &&
                deps.map((d) => {
                  const path = arrowPath(center(d.row, d.col), target, size);
                  return (
                    <motion.path
                      key={`${d.row}:${d.col}->${v.row}:${v.col}`}
                      d={path}
                      fill="none"
                      stroke="var(--c-moved)"
                      strokeWidth={2.5}
                      markerEnd="url(#grid-arrow)"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: t(0.45), ease: "easeOut" }}
                    />
                  );
                })}
            </svg>
          </div>
          {hasCaption && (
            <div className="mt-2 min-h-[24px] max-w-full text-center font-mono text-sm font-semibold text-text" style={{ maxWidth: Math.max(gridW, 260) }}>
              {v.caption ?? ""}
            </div>
          )}
        </div>
        {hasStack && (
          <div style={{ width: stackW }} className="pt-1">
            <div className="mb-1 font-mono text-sm font-semibold text-faint">call stack</div>
            <div className="flex flex-col-reverse gap-1" style={{ minHeight: 28 }}>
              <AnimatePresence initial={false}>
                {(v.stack ?? []).map((f, k, all) => (
                  <motion.div
                    key={`${k}:${f}`}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: t(0.25) }}
                    className="rounded-md border px-2 font-mono text-sm leading-6"
                    style={{
                      borderColor: k === all.length - 1 ? "var(--c-active)" : "var(--border)",
                      background: k === all.length - 1 ? mix("var(--c-active)", 22, "var(--surface)") : "var(--surface)",
                      color: "var(--text)",
                    }}
                  >
                    {f}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
