import { Clock, Database, Lightbulb } from "lucide-react";
import type { AnyLesson } from "../../lessons";
import { DifficultyBadge } from "../Badges";

export function LessonHeader({ lesson, compact = false }: { lesson: AnyLesson; compact?: boolean }) {
  if (compact) {
    return (
      <header className="rounded-xl border border-border bg-surface px-3 py-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-bold tracking-tight">{lesson.title}</h1>
            <span className="text-xs text-muted">{lesson.category}</span>
            <DifficultyBadge level={lesson.difficulty} />
          </div>
          <dl title={lesson.complexity.why} className="flex flex-wrap items-center gap-1.5 text-xs">
            <div className="flex items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-0.5">
              <Clock size={12} className="text-accent" aria-hidden="true" />
              <dt className="text-muted">Time</dt>
              <dd className="font-mono font-semibold">{lesson.complexity.time}</dd>
            </div>
            <div className="flex items-center gap-1 rounded-md border border-border bg-surface-2 px-2 py-0.5">
              <Database size={12} className="text-accent" aria-hidden="true" />
              <dt className="text-muted">Space</dt>
              <dd className="font-mono font-semibold">{lesson.complexity.space}</dd>
            </div>
          </dl>
        </div>
        <details className="mt-1.5">
          <summary className="cursor-pointer select-none text-[11px] font-semibold uppercase tracking-wider text-faint hover:text-muted">
            About this lesson &amp; Notice
          </summary>
          <div className="mt-2 space-y-2 border-t border-border pt-2">
            <p className="text-xs leading-relaxed text-muted">{lesson.intro}</p>
            {lesson.notice && (
              <aside className="flex gap-2 rounded-lg border border-comparing/50 bg-comparing/12 p-2 text-xs">
                <Lightbulb size={15} className="mt-0.5 shrink-0 text-comparing-text" aria-hidden="true" />
                <p className="leading-relaxed">
                  <strong className="text-comparing-text">Notice: </strong>
                  {lesson.notice}
                </p>
              </aside>
            )}
            <p className="text-xs leading-relaxed text-muted">
              <strong className="text-text">Why {lesson.complexity.time}? </strong>
              {lesson.complexity.why}
            </p>
          </div>
        </details>
      </header>
    );
  }

  return (
    <header className="rounded-xl border border-border bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <span>{lesson.category}</span>
        <span className="text-faint">/</span>
        <DifficultyBadge level={lesson.difficulty} />
      </div>
      <h1 className="mt-1.5 text-xl font-bold tracking-tight">{lesson.title}</h1>
      <dl title={lesson.complexity.why} className="mt-2 flex flex-wrap gap-2 text-sm">
        <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 py-1">
          <Clock size={14} className="text-accent" aria-hidden="true" />
          <dt className="text-muted">Time</dt>
          <dd className="font-mono font-semibold">{lesson.complexity.time}</dd>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 py-1">
          <Database size={14} className="text-accent" aria-hidden="true" />
          <dt className="text-muted">Space</dt>
          <dd className="font-mono font-semibold">{lesson.complexity.space}</dd>
        </div>
      </dl>
    </header>
  );
}
