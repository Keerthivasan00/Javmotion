import type { Op, Step } from "../../engine/types";

export type LegendLook = "active" | "comparing" | "moved" | "done" | "error" | "ruled";

/** Legend order. */
export const LEGEND_ORDER: LegendLook[] = ["active", "comparing", "moved", "done", "error", "ruled"];

const STATE_LOOKS = new Set<string>(LEGEND_ORDER);

/** Keys under which visuals store a cell / node colour state (single value, list or record). */
const STATE_KEYS = new Set(["state", "edge", "states", "marks"]);

/** Renderers that also colour cells from a step's ops (compare → comparing, swap/move/set/… → moved). */
const OP_KINDS = new Set(["array", "rows", "grid", "graph", "hash", "heap", "tree"]);
const MOVED_OPS = new Set<Op["t"]>(["move", "swap", "set", "highlight", "visit"]);

function collectStates(v: unknown, out: Set<LegendLook>, underStateKey = false): void {
  if (typeof v === "string") {
    if (underStateKey && STATE_LOOKS.has(v)) out.add(v as LegendLook);
    return;
  }
  if (!v || typeof v !== "object") return;
  if (Array.isArray(v)) {
    for (const x of v) collectStates(x, out, underStateKey);
    return;
  }
  for (const [k, x] of Object.entries(v)) collectStates(x, out, underStateKey || STATE_KEYS.has(k));
}

/** Colours some renderers draw from visual fields other than a `state`. */
function collectExtras(v: Step["visual"], out: Set<LegendLook>): void {
  switch (v.kind) {
    case "intervals":
      if (v.current) out.add("comparing"); // the interval being examined
      break;
    case "calls":
      if (v.tree.some((n) => n.hit)) out.add("moved"); // answered from the memo cache
      break;
    case "memory":
      if (v.objects.some((o) => o.unreachable)) out.add("error"); // garbage, no references left
      break;
    case "bits":
      if (v.focusBits?.length) out.add("comparing"); // bits the current operation looks at
      break;
  }
}

/** Which legend colours actually appear anywhere in this trace. */
export function usedLooks(steps: Step[]): Set<LegendLook> {
  const out = new Set<LegendLook>();
  for (const s of steps) {
    collectStates(s.visual, out);
    collectExtras(s.visual, out);
    if (!OP_KINDS.has(s.visual.kind)) continue;
    for (const o of s.ops) {
      if (o.t === "compare") out.add("comparing");
      else if (MOVED_OPS.has(o.t)) out.add("moved");
    }
  }
  return out;
}
