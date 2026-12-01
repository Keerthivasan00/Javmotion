import type { CellState, LoopCtx, Strip } from "../engine/types";

export const listText = (a: (number | string)[]): string => `[${a.join(", ")}]`;
/** Recursion-tree label of a path: `1,2` or `∅` for the empty path. */
export const pathLabel = (a: (number | string)[]): string => (a.length ? a.join(",") : "∅");

export function strip(label: string, values: (number | string)[], states: Record<number, CellState> = {}, pointers: Record<string, number> = {}): Strip {
  return { label, cells: values.map((value, k) => ({ value, ...(states[k] ? { state: states[k] } : {}) })), pointers };
}

/** A strip for a list that can be empty: an empty list shows one faint ∅ cell so the row never collapses. */
export function listStrip(label: string, values: (number | string)[]): Strip {
  return values.length ? strip(label, values, Object.fromEntries(values.map((_, k) => [k, "done" as CellState]))) : strip(label, ["∅"], { 0: "ruled" });
}

export const forLoop = (label: string, v: string, i: number, total: number, finished = false): LoopCtx => ({
  id: `for-${v}`,
  label,
  iteration: finished ? total : i + 1,
  total,
  vars: { [v]: i },
  finished,
});
