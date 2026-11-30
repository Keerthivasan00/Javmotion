import { AnimatePresence, motion } from "motion/react";
import type { IntervalItem } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";

const ROW_H = 30;

function Bar({ it, min, max, y, current, lane }: { it: IntervalItem; min: number; max: number; y: number; current: boolean; lane: "in" | "out" }) {
  const { t } = useTiming();
  const span = Math.max(1, max - min);
  const left = ((it.start - min) / span) * 100;
  const width = Math.max(1.5, ((it.end - it.start) / span) * 100);
  const look = LOOKS[lookOf(current, false, lane === "out" ? "done" : it.state)];
  const flip = left > 62;
  return (
    <motion.div
      className="absolute inset-x-0"
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y }}
      exit={{ opacity: 0 }}
      transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
      style={{ height: ROW_H - 4 }}
    >
      <motion.div
        className="absolute h-full rounded-md border-2"
        initial={false}
        animate={{ left: `${left}%`, width: `${width}%` }}
        transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
        style={{ borderColor: look.border, background: look.bg, transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s` }}
      />
      <motion.span
        className="absolute whitespace-nowrap font-mono text-sm font-semibold leading-6"
        initial={false}
        animate={flip ? { left: `${left}%`, x: "-100%" } : { left: `${left + width}%`, x: 0 }}
        transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
        style={{ paddingInline: 6, color: it.state === "ruled" ? "var(--c-ruled)" : "var(--text)" }}
      >
        [{it.start}, {it.end}]
      </motion.span>
    </motion.div>
  );
}

/** Intervals as bars on a number line; the merged result grows on its own row underneath. */
export function IntervalsView() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const step = steps[index];
  if (!step || step.visual.kind !== "intervals") return null;
  const v = step.visual;
  const maxItems = steps.reduce((m, s) => Math.max(m, s.visual.kind === "intervals" ? s.visual.items.length : 0), 1);
  const stepSize = Math.max(1, Math.ceil((v.max - v.min) / 10));
  const ticks: number[] = [];
  for (let x = v.min; x <= v.max; x += stepSize) ticks.push(x);
  const inH = maxItems * ROW_H;

  return (
    <div className="w-full max-w-xl px-2" role="img" aria-label="Intervals on a number line">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-faint">Intervals</div>
      <div className="relative" style={{ height: inH }}>
        <AnimatePresence initial={false}>
          {v.items.map((it, k) => (
            <Bar key={it.id} it={it} min={v.min} max={v.max} y={k * ROW_H} current={v.current === it.id} lane="in" />
          ))}
        </AnimatePresence>
      </div>
      <div className="relative mt-2 h-6 border-t-2 border-border" aria-hidden="true">
        {ticks.map((x) => (
          <span key={x} className="absolute -translate-x-1/2 font-mono text-sm text-faint" style={{ left: `${((x - v.min) / Math.max(1, v.max - v.min)) * 100}%` }}>
            {x}
          </span>
        ))}
      </div>
      <div className="mb-1 mt-2 text-xs font-semibold uppercase tracking-wider text-faint">Merged result</div>
      <div className="relative" style={{ height: ROW_H }}>
        <AnimatePresence initial={false}>
          {v.merged.map((it) => (
            <Bar key={it.id} it={it} min={v.min} max={v.max} y={0} current={false} lane="out" />
          ))}
        </AnimatePresence>
        {v.merged.length === 0 && <span className="text-sm text-faint">nothing merged yet</span>}
      </div>
    </div>
  );
}
