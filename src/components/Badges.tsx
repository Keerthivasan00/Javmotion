import type { Difficulty } from "../data/topics";

const DIFF: Record<Difficulty, string> = {
  Easy: "text-done border-done/40 bg-done/10",
  Medium: "text-comparing border-comparing/40 bg-comparing/10",
  Hard: "text-error border-error/40 bg-error/10",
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
