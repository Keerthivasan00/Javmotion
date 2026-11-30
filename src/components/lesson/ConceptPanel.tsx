import { AnimatePresence, motion } from "motion/react";
import { Lightbulb } from "lucide-react";
import type { Tag } from "../../engine/types";
import type { AnyLesson } from "../../lessons";
import { usePlayer } from "../../store/player";

/** Tag → semantic animation color (brief section 2). */
const TAG_COLOR: Record<Tag, string> = {
  CONCEPT: "var(--accent)",
  LOOP: "var(--c-active)",
  COMPARE: "var(--c-comparing)",
  SWAP: "var(--c-moved)",
  UPDATE: "var(--c-moved)",
  NOTICE: "var(--c-comparing)",
  RESULT: "var(--c-done)",
};

export function TagChip({ tag }: { tag: Tag }) {
  const c = TAG_COLOR[tag];
  return (
    <span
      className="rounded-md border px-2 py-0.5 text-xs font-bold tracking-wider"
      style={{ color: c, borderColor: `color-mix(in srgb, ${c} 45%, transparent)`, background: `color-mix(in srgb, ${c} 14%, transparent)` }}
    >
      {tag}
    </span>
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
function About({ lesson }: { lesson: AnyLesson }) {
  return (
    <details open className="group rounded-xl border border-border bg-surface-2 p-3">
      <summary className="cursor-pointer select-none text-xs font-semibold uppercase tracking-wider text-faint">
        About this lesson
      </summary>
      <div className="mt-2 space-y-3">
        <p className="text-sm leading-relaxed text-muted">{lesson.intro}</p>
        {lesson.notice && (
          <aside className="flex gap-3 rounded-lg border border-comparing/40 bg-comparing/10 p-3 text-sm">
            <Lightbulb size={18} className="mt-0.5 shrink-0 text-comparing" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-comparing">Notice: </strong>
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
