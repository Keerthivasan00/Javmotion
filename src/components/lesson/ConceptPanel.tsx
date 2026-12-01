import { AnimatePresence, motion } from "motion/react";
import { Lightbulb } from "lucide-react";
import type { Tag } from "../../engine/types";
import type { AnyLesson } from "../../lessons";
import { usePlayer } from "../../store/player";

/** Tag → semantic animation color (brief section 2). */
const TAG_COLOR: Record<Tag, { text: string; border: string }> = {
  CONCEPT: { text: "var(--accent)", border: "var(--accent)" },
  LOOP: { text: "var(--t-active)", border: "var(--c-active)" },
  COMPARE: { text: "var(--t-comparing)", border: "var(--c-comparing)" },
  SWAP: { text: "var(--t-moved)", border: "var(--c-moved)" },
  UPDATE: { text: "var(--t-moved)", border: "var(--c-moved)" },
  NOTICE: { text: "var(--t-comparing)", border: "var(--c-comparing)" },
  RESULT: { text: "var(--t-done)", border: "var(--c-done)" },
};

export function TagChip({ tag }: { tag: Tag }) {
  const c = TAG_COLOR[tag];
  return (
    <span
      className="rounded-md border px-2 py-0.5 text-xs font-bold tracking-wider"
      style={{ color: c.text, borderColor: `color-mix(in srgb, ${c.border} 50%, transparent)`, background: `color-mix(in srgb, ${c.border} 14%, transparent)` }}
    >
      {tag}
    </span>
  );
}

/** Compact step explanation strip designed to sit right inside the Java Code panel. */
export function StepBanner() {
  const step = usePlayer((s) => s.steps[s.index]);
  const index = usePlayer((s) => s.index);

  return (
    <div aria-label="What this step does" className="shrink-0 border-b border-border bg-surface/90 px-3 py-2">
      {step ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="flex items-start gap-2"
          >
            <span className="shrink-0 pt-0.5">
              <TagChip tag={step.tag} />
            </span>
            <p className="text-sm leading-snug text-text">{step.say}</p>
          </motion.div>
        </AnimatePresence>
      ) : (
        <p className="text-xs text-muted">Fix the input above and press Run to start.</p>
      )}
    </div>
  );
}

/** Explanation of the step that is currently highlighted. */
function StepCard() {
  const step = usePlayer((s) => s.steps[s.index]);
  const index = usePlayer((s) => s.index);

  return (
    <section aria-label="What this step does" className="rounded-xl border border-border bg-surface p-4 shadow-glow">
      {step ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <TagChip tag={step.tag} />
            <p className="mt-2 text-base leading-relaxed">{step.say}</p>
          </motion.div>
        </AnimatePresence>
      ) : (
        <p className="text-sm text-muted">Fix the input above and press Run to start.</p>
      )}
    </section>
  );
}

/** Lesson intro, the "notice" box and the complexity explanation. */
export function About({ lesson, defaultOpen = true }: { lesson: AnyLesson; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group rounded-xl border border-border bg-surface-2 px-3 py-2">
      <summary className="cursor-pointer select-none text-xs font-semibold uppercase tracking-wider text-faint">
        About this lesson
      </summary>
      <div className="mt-2 space-y-3">
        <p className="text-sm leading-relaxed text-muted">{lesson.intro}</p>
        {lesson.notice && (
          <aside className="flex gap-3 rounded-lg border border-comparing/50 bg-comparing/12 p-3 text-sm">
            <Lightbulb size={18} className="mt-0.5 shrink-0 text-comparing-text" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-comparing-text">Notice: </strong>
              {lesson.notice}
            </p>
          </aside>
        )}
        <p className="text-sm leading-relaxed text-muted">
          <strong className="text-text">Why {lesson.complexity.time}? </strong>
          {lesson.complexity.why}
        </p>
      </div>
    </details>
  );
}

export function ConceptPanel({ lesson }: { lesson: AnyLesson }) {
  return (
    <div className="space-y-3">
      <StepCard />
      <About lesson={lesson} />
    </div>
  );
}
