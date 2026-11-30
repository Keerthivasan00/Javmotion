import { AnimatePresence, motion } from "motion/react";
import { usePlayer } from "../../store/player";
import { useStepTransition, useTiming } from "./hooks";

const show = (v: unknown): string => (v === undefined || v === null ? "–" : String(v));

/** One value that rolls like an odometer: the old value slides out, the new one slides in. */
function Odometer({ value, dir }: { value: string; dir: number }) {
  const { t } = useTiming();
  return (
    <span className="relative inline-flex h-7 min-w-[1.2ch] items-center justify-center overflow-hidden font-mono text-lg font-bold">
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.span
          key={value}
          custom={dir}
          variants={{
            enter: (d: number) => ({ y: d >= 0 ? "100%" : "-100%", opacity: 0 }),
            center: { y: 0, opacity: 1 },
            exit: (d: number) => ({ y: d >= 0 ? "-100%" : "100%", opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: t(0.3), ease: "easeOut" }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** One chip per variable: odometer value, ~400ms accent flash and a "3 → 4" caption when it changes. */
export function WatchPanel() {
  const steps = usePlayer((s) => s.steps);
  const { index, delta } = useStepTransition();
  const { t } = useTiming();
  const step = steps[index];
  if (!step) return null;
  const prev = steps[index - 1];
  const entries = Object.entries(step.vars);
  const dir = delta < 0 ? -1 : 1;

  return (
    <section aria-label="Variables" className="min-h-[2.5rem] pt-2.5">
      <ul className="flex flex-wrap gap-x-2 gap-y-3">
        <AnimatePresence initial={false}>
          {entries.map(([name, value]) => {
            const changed = step.changed.includes(name);
            const before = prev?.vars[name];
            return (
              <motion.li
                key={name}
                layout
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: t(0.25) }}
                className="relative rounded-lg border bg-surface px-3 py-0.5"
                style={{
                  borderColor: changed ? "var(--accent)" : "var(--border)",
                  transition: `border-color ${t(0.3)}s`,
                }}
              >
                {changed && (
                  <motion.span
                    key={`flash-${index}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[7px] bg-accent"
                    initial={{ opacity: 0.45 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: t(0.4), ease: "easeOut" }}
                  />
                )}
                <div className="relative flex items-center gap-2">
                  <span className="font-mono text-sm text-muted">{name}</span>
                  <Odometer value={show(value)} dir={dir} />
                </div>
                <AnimatePresence>
                  {changed && (
                    <motion.span
                      key={`cap-${index}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: t(0.25) }}
                      className="absolute -top-3 right-1 whitespace-nowrap rounded-md border border-accent bg-surface px-1.5 font-mono text-sm font-semibold leading-5 text-accent"
                      aria-live="polite"
                    >
                      {before === undefined ? "new" : `${show(before)} → ${show(value)}`}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </section>
  );
}
