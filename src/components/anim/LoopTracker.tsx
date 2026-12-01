import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CornerDownRight, Repeat } from "lucide-react";
import type { LoopCtx } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { useStepTransition, useTiming } from "./hooks";
import { pointerColor, pointerText } from "./pointerStyle";

const ROW_H = 34;

function Dots({ loop }: { loop: LoopCtx }) {
  const { t } = useTiming();
  const total = loop.total ?? 0;
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {Array.from({ length: total }, (_, k) => {
        const filled = k < loop.iteration;
        const latest = k === loop.iteration - 1 && !loop.finished;
        return (
          <motion.span
            key={k}
            animate={{ scale: latest ? [1, 1.7, 1] : 1 }}
            transition={{ duration: t(0.45), ease: "easeOut" }}
            className="h-3 w-3 rounded-full border-2"
            style={{
              borderColor: filled ? "var(--c-active)" : "color-mix(in srgb, var(--text) 30%, transparent)",
              background: filled ? "var(--c-active)" : "transparent",
              opacity: !filled && loop.totalIsMax ? 0.55 : 1,
              transition: `background-color ${t(0.25)}s, border-color ${t(0.25)}s`,
            }}
          />
        );
      })}
    </span>
  );
}

function LoopRow({ loop, depth }: { loop: LoopCtx; depth: number }) {
  const { t } = useTiming();
  const varNames = Object.keys(loop.vars);
  const color = pointerColor(varNames[0] ?? "");
  return (
    <motion.div
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: loop.finished ? 0.65 : 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: t(0.3) }}
      className="overflow-hidden"
      style={{ marginLeft: depth * 20 }}
    >
      <div
        className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border bg-surface px-3 py-0.5"
        style={{ borderColor: loop.finished ? "var(--border)" : `color-mix(in srgb, ${color} 55%, var(--border))`, minHeight: ROW_H - 6 }}
      >
        {depth > 0 ? <CornerDownRight size={14} className="text-faint" aria-hidden="true" /> : <Repeat size={14} className="text-faint" aria-hidden="true" />}
        <span className="font-mono text-sm font-semibold" style={{ color: pointerText(varNames[0] ?? "") }}>
          {loop.label}
        </span>
        {loop.text && <span className="font-mono text-sm text-text">{loop.text}</span>}
        <span className="font-mono text-sm text-muted">
          {Object.entries(loop.vars)
            .filter(([k]) => !loop.label.split(/\s+/).includes(k))
            .map(([k, val]) => `${k} = ${val}`)
            .join(", ")}
        </span>
        {loop.text === undefined && (
          <span className="text-sm text-muted">
            iteration {loop.iteration}
            {loop.total !== undefined && (loop.totalIsMax ? ` · at most ${loop.total}` : ` of ${loop.total}`)}
          </span>
        )}
        {loop.text === undefined && loop.total !== undefined && loop.total <= 24 && <Dots loop={loop} />}
        {loop.finished && <span className="text-sm font-medium text-done-text">loop finished (condition false)</span>}
      </div>
    </motion.div>
  );
}

/** Active loop stack: one row per loop, outermost first. Rows appear / fade as loops start / end. */
export function LoopTracker() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const maxDepth = useMemo(() => steps.reduce((m, s) => Math.max(m, s.loops.length), 0), [steps]);
  const loops = steps[index]?.loops ?? [];
  if (maxDepth === 0) return null;
  return (
    <div aria-label="Loops" className="space-y-1" style={{ minHeight: maxDepth * ROW_H }}>
      <AnimatePresence initial={false}>
        {loops.map((l, depth) => (
          <LoopRow key={l.id} loop={l} depth={depth} />
        ))}
      </AnimatePresence>
    </div>
  );
}
