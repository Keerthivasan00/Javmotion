import { Clock, Database } from "lucide-react";
import type { AnyLesson } from "../../lessons";
import { DifficultyBadge } from "../Badges";

export function LessonHeader({ lesson }: { lesson: AnyLesson }) {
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
