import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { buildChangeLog, outputUpTo } from "../../engine/derive";
import { usePlayer } from "../../store/player";
import { useStepTransition, useTiming } from "./hooks";

const box = "rounded-lg border border-border bg-surface px-3 py-2";
const title = "mb-1 text-xs font-semibold uppercase tracking-wider text-faint";

/** The 5 most recent changes up to the current step ("i: 2 → 3", "arr[1]: 7 → 3"). */
export function ChangesLog() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const { t } = useTiming();
  const log = useMemo(() => buildChangeLog(steps), [steps]);
  const shown = log.filter((e) => e.step <= index).slice(-5);

  return (
    <section aria-label="Changes" className={box}>
      <h3 className={title}>Changes</h3>
      <ul className="min-h-[6.5rem] space-y-0 font-mono text-sm">
        <AnimatePresence initial={false}>
          {shown.map((e, k) => (
            <motion.li
              key={`${e.step}-${e.text}`}
              layout
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: k === shown.length - 1 ? 1 : 0.7, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: t(0.25) }}
              className="flex gap-2 leading-5"
            >
              <span className="w-8 shrink-0 text-right text-faint">{e.step + 1}</span>
              <span className={k === shown.length - 1 ? "text-accent" : "text-text"}>{e.text}</span>
            </motion.li>
          ))}
        </AnimatePresence>
        {shown.length === 0 && <li className="text-faint">Nothing has changed yet.</li>}
      </ul>
    </section>
  );
}

/** What System.out.println has printed so far. */
export function OutputConsole() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const { t } = useTiming();
  const lines = useMemo(() => outputUpTo(steps, index), [steps, index]);
  const box_ = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box_.current?.scrollTo({ top: box_.current.scrollHeight });
  }, [lines.length]);

  return (
    <section aria-label="Output" className={box}>
      <h3 className={title}>Output · System.out</h3>
      <div ref={box_} className="min-h-[6.5rem] max-h-[6.5rem] overflow-y-auto rounded-md bg-bg-deep px-2 py-1 font-mono text-sm" aria-live="polite">
        <AnimatePresence initial={false}>
          {lines.map((l, k) => (
            <motion.div key={`${k}-${l}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: t(0.3) }} className="leading-5 text-done-text">
              <span className="select-none text-faint">&gt; </span>
              {l}
            </motion.div>
          ))}
        </AnimatePresence>
        {lines.length === 0 && <div className="leading-5 text-faint">(nothing printed yet)</div>}
      </div>
    </section>
  );
}
