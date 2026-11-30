import { usePlayer } from "../../store/player";

type Cell = { id: string; value: number | string };

/**
 * PLACEHOLDER for Phase 3+. Proves that the visual state flows from the player
 * to the animation panel. Real renderers (ArrayView, …) replace this file's body.
 */
export function AnimationPlaceholder() {
  const step = usePlayer((s) => s.steps[s.index]);
  if (!step) return null;

  const cells = (step.visual.cells as Cell[] | undefined) ?? [];
  const pointers = (step.visual.pointers as Record<string, number> | undefined) ?? {};
  const done = new Set((step.visual.done as number[] | undefined) ?? []);

  return (
    <section
      aria-label="Animation"
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-surface-2"
    >
      <header className="flex h-10 shrink-0 items-center border-b border-border px-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">Animation</h2>
        <span className="ml-auto rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] text-faint">
          placeholder · real animation arrives in Phase 3
        </span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 overflow-auto p-4">
        <ul className="flex flex-wrap justify-center gap-2" aria-label="Array">
          {cells.map((c, k) => {
            const ptr = Object.entries(pointers).filter(([, at]) => at === k);
            const isDone = done.has(k);
            return (
              <li key={c.id} className="flex flex-col items-center gap-1">
                <div
                  className="grid h-12 min-w-12 place-items-center rounded-lg border-2 px-2 font-mono text-base font-semibold"
                  style={{
                    borderColor: ptr.length ? "var(--c-active)" : isDone ? "var(--c-done)" : "var(--border)",
                    background: ptr.length ? "color-mix(in srgb, var(--c-active) 22%, transparent)" : "var(--surface)",
                  }}
                >
                  {c.value}
                </div>
                <span className="font-mono text-sm text-faint">{k}</span>
                <span className="h-5 text-sm font-semibold text-ptr-i">{ptr.map(([n]) => n).join(" ")}</span>
              </li>
            );
          })}
        </ul>

        <dl className="flex flex-wrap justify-center gap-2 text-sm">
          {Object.entries(step.vars)
            .filter(([k]) => k !== "arr")
            .map(([k, v]) => (
              <div
                key={k}
                className={`flex items-center gap-2 rounded-lg border px-3 py-1 ${
                  step.changed.includes(k) ? "border-accent bg-accent/10" : "border-border bg-surface"
                }`}
              >
                <dt className="font-mono text-muted">{k}</dt>
                <dd className="font-mono font-semibold">{String(v)}</dd>
              </div>
            ))}
        </dl>
      </div>
    </section>
  );
}
