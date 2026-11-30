import { motion } from "motion/react";
import { usePlayer } from "../../store/player";
import { useStepTransition, useTiming } from "./hooks";

const COLORS: Record<string, string> = { o1: "var(--c-done)", olog: "var(--c-moved)", on: "var(--c-comparing)", on2: "var(--c-error)" };

/** Step-count bars for the current input size n: the bars stretch as n grows. */
export function BarsView() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const { t } = useTiming();
  const step = steps[index];
  if (!step || step.visual.kind !== "bars") return null;
  const v = step.visual;
  const max = Math.max(1, ...v.bars.map((b) => b.value ?? 0));

  return (
    <div className="w-full max-w-xl" role="img" aria-label="Steps needed by each complexity class">
      <div className="mb-3 flex items-baseline justify-center gap-2">
        <span className="text-sm text-muted">input size</span>
        <span className="font-mono text-3xl font-bold text-accent">n = {v.n ?? "?"}</span>
      </div>
      <ul className="space-y-2.5">
        {v.bars.map((b) => {
          const color = COLORS[b.id] ?? "var(--accent)";
          const pct = b.value === null ? 0 : Math.max(1.5, (b.value / max) * 100);
          return (
            <li key={b.id} className="grid grid-cols-[4.5rem_1fr_4.5rem] items-center gap-2">
              <span className="font-mono text-sm font-bold" style={{ color: `color-mix(in srgb, ${color} 70%, var(--text))` }}>
                {b.label}
              </span>
              <div className="h-7 overflow-hidden rounded-md border border-border bg-surface">
                <motion.div
                  className="h-full rounded-sm"
                  style={{ background: color }}
                  initial={false}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: t(0.6), ease: [0.4, 0, 0.2, 1] }}
                />
              </div>
              <span className="text-right font-mono text-sm font-semibold tabular-nums">{b.value === null ? "–" : b.value}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-center text-sm text-muted">Bar length = steps needed for this n (scaled to the longest bar)</p>
    </div>
  );
}
