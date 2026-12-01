import { useMemo } from "react";
import { usePlayer } from "../../store/player";
import { LEGEND_ORDER, usedLooks, type LegendLook } from "./legendLooks";

const ITEMS: Record<LegendLook, { color: string; label: string; hint: string; dashed?: boolean }> = {
  active: { color: "var(--c-active)", label: "Active", hint: "The element the current line is reading or working on." },
  comparing: { color: "var(--c-comparing)", label: "Comparing", hint: "Two values being checked against each other." },
  moved: { color: "var(--c-moved)", label: "Swapped / moved", hint: "A value that was just swapped, moved or written." },
  done: { color: "var(--c-done)", label: "Done", hint: "Finished: in its final place or fully processed. It won't change again." },
  error: { color: "var(--c-error)", label: "False", hint: "A check came out false, or there is no match." },
  ruled: {
    color: "color-mix(in srgb, var(--text) 30%, transparent)",
    label: "Ruled out",
    hint: "No longer considered: the algorithm skips this part from now on.",
    dashed: true,
  },
};

/** What each colour in the animation means — only the colours this lesson's trace actually uses. */
export function Legend() {
  const steps = usePlayer((s) => s.steps);
  const looks = useMemo(() => {
    const used = usedLooks(steps);
    return LEGEND_ORDER.filter((l) => used.has(l));
  }, [steps]);

  if (looks.length === 0) return null;

  return (
    <ul aria-label="Colour legend" className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-surface px-3 py-1.5 text-sm text-muted">
      {looks.map((key, idx) => {
        const i = ITEMS[key];
        const tipId = `legend-tip-${key}`;
        // keep the tooltip inside the panel: left half opens rightwards, right half leftwards
        const side = idx < looks.length / 2 ? "left-0" : "right-0";
        return (
          <li
            key={key}
            tabIndex={0}
            aria-describedby={tipId}
            className="group relative flex cursor-help items-center gap-1.5 rounded outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-[4px] border-2"
              style={{ borderColor: i.color, background: `color-mix(in srgb, ${i.color} 28%, transparent)`, borderStyle: i.dashed ? "dashed" : "solid" }}
            />
            {i.label}
            <span
              id={tipId}
              role="tooltip"
              className={`pointer-events-none absolute bottom-full ${side} z-20 mb-2 w-56 rounded-lg border border-border bg-surface px-3 py-2 text-xs leading-snug text-text opacity-0 shadow-lg shadow-black/20 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100`}
            >
              <span className="font-semibold">{i.label}:</span> {i.hint}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
