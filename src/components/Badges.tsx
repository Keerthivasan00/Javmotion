import type { Difficulty } from "../data/topics";

const DIFF: Record<Difficulty, string> = {
  Easy: "text-done-text border-done/45 bg-done/12",
  Medium: "text-comparing-text border-comparing/55 bg-comparing/15",
  Hard: "text-error-text border-error/45 bg-error/12",
};

export function DifficultyBadge({ level }: { level: Difficulty }) {
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${DIFF[level]}`}>
      {level}
    </span>
  );
}

export function SoonBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`rounded-full border border-border bg-surface-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-faint ${className}`}
    >
      Soon
    </span>
  );
}
