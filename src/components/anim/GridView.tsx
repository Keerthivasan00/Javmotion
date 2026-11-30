import { useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf, mix, opIds } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";

/** A 2D table: row / column index headers, the visited cell outlined, visit order shown in a corner badge. */
export function GridView() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const { t } = useTiming();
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
  const v = step.visual;
  const rows = v.cells.length;
  const cols = v.cells[0]?.length ?? 0;
  const gap = 6;
  const head = 28;
  const size = Math.max(40, Math.min(56, Math.floor(((width || 480) - head - 8 - (cols - 1) * gap) / Math.max(cols, 1))));
  const moved = opIds(step.ops, ["set", "highlight", "visit"]);

  return (
    <div ref={wrapRef} className="w-full overflow-x-auto" role="img" aria-label={`Grid with ${rows} rows and ${cols} columns`}>
      <div className="mx-auto w-max p-1">
        <div className="flex" style={{ paddingLeft: head, gap }} aria-hidden="true">
          {Array.from({ length: cols }, (_, c) => (
            <span
              key={c}
              className="text-center font-mono text-sm font-semibold transition-colors"
              style={{ width: size, color: v.markCol === c ? "var(--c-active)" : "var(--text-faint)" }}
            >
              {c}
            </span>
          ))}
        </div>
        {v.cells.map((rowCells, r) => (
          <div key={r} className="flex items-center" style={{ marginTop: gap }}>
            <span
              aria-hidden="true"
              className="text-center font-mono text-sm font-semibold transition-colors"
              style={{ width: head, color: v.markRow === r ? "var(--c-active)" : "var(--text-faint)" }}
            >
              {r}
            </span>
            <div className="flex" style={{ gap }}>
              {rowCells.map((cell, c) => {
                const here = v.row === r && v.col === c;
                const look = lookOf(false, moved.has(`g${r}:${c}`), here ? "active" : cell.state);
                const band = v.markRow === r || v.markCol === c;
                const l = LOOKS[look];
                return (
                  <div key={c} className="relative" style={{ width: size, height: size }}>
                    <motion.div
                      className="absolute inset-0 grid place-items-center rounded-lg border-2 font-mono font-bold"
                      animate={{ scale: here ? 1.08 : 1 }}
                      transition={{ duration: t(0.25) }}
                      style={{
                        fontSize: 18,
                        borderColor: l.border,
                        background: band && look === "default" ? mix("var(--c-active)", 12, "var(--surface)") : l.bg,
                        color: l.color,
                        transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s`,
                        boxShadow: here ? `0 0 14px ${mix("var(--c-active)", 55)}` : undefined,
                      }}
                    >
                      {cell.value}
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
          </div>
        ))}
      </div>
    </div>
  );
}
