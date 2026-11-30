import type { CellState, Op } from "../../engine/types";

/** CSS colour mix helper: `c` at `pct`% over `base` (transparent by default). */
export const mix = (c: string, pct: number, base = "transparent") => `color-mix(in srgb, ${c} ${pct}%, ${base})`;

export type Look = "comparing" | "moved" | "done" | "active" | "ruled" | "error" | "default";

/** Brief section 2 semantic colours, shared by every renderer that draws cells. */
export const LOOKS: Record<Look, { border: string; bg: string; color: string }> = {
  comparing: { border: "var(--c-comparing)", bg: mix("var(--c-comparing)", 24, "var(--surface)"), color: "var(--text)" },
  moved: { border: "var(--c-moved)", bg: mix("var(--c-moved)", 22, "var(--surface)"), color: "var(--text)" },
  done: { border: "var(--c-done)", bg: mix("var(--c-done)", 20, "var(--surface)"), color: "var(--text)" },
  active: { border: "var(--c-active)", bg: mix("var(--c-active)", 35, "var(--surface)"), color: "var(--text)" },
  error: { border: "var(--c-error)", bg: mix("var(--c-error)", 18, "var(--surface)"), color: "var(--text)" },
  ruled: { border: mix("var(--text)", 18), bg: "transparent", color: "var(--c-ruled)" },
  default: { border: mix("var(--accent)", 38, "var(--border)"), bg: "var(--surface)", color: "var(--text)" },
};

export const lookOf = (comparing: boolean, moved: boolean, state: CellState | undefined): Look =>
  comparing ? "comparing" : moved ? "moved" : state === "done" ? "done" : state === "active" ? "active" : state === "error" ? "error" : state === "ruled" ? "ruled" : "default";

/** Ids of the cells an op list highlights as "moved" (move source, swap pair, set / highlight target). */
export const opIds = (ops: Op[], kinds: Op["t"][]): Set<string> => {
  const ids = new Set<string>();
  for (const o of ops) {
    if (!kinds.includes(o.t)) continue;
    if (o.t === "move") ids.add(o.from.id);
    else if (o.t === "swap") (ids.add(o.a.id), ids.add(o.b.id));
    else if (o.t === "set" || o.t === "highlight" || o.t === "visit") ids.add(o.target.id);
  }
  return ids;
};
