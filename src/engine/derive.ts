import type { ArrayVisual, Step } from "./types";

/** Narrow a step's visual to the array renderer's state (throws for other kinds). */
export function arrayVisual(step: Step): ArrayVisual {
  if (step.visual.kind !== "array") throw new Error(`expected an array visual, got ${step.visual.kind}`);
  return step.visual;
}

/** The contents of the Java array: like `cells`, but a held slot shows the stale value Java still stores. */
export function javaArray(v: ArrayVisual): number[] {
  return v.cells.map((c, k) => (v.ghost && v.ghost.slot === k ? v.ghost.value : c.value));
}

export type LogEntry = { step: number; text: string };

const fmt = (v: unknown): string => (v === undefined ? "–" : String(v));

/** Every variable / array-slot change in the trace, in order. The UI shows the last 5 up to the current step. */
export function buildChangeLog(steps: Step[]): LogEntry[] {
  const log: LogEntry[] = [];
  steps.forEach((s, k) => {
    const prev = steps[k - 1];
    if (!prev) return;
    for (const name of s.changed) {
      const old = prev.vars[name];
      log.push({ step: k, text: old === undefined ? `${name} = ${fmt(s.vars[name])}` : `${name}: ${fmt(old)} → ${fmt(s.vars[name])}` });
    }
    if (s.visual.kind === "array" && prev.visual.kind === "array") {
      const a = javaArray(s.visual);
      const b = javaArray(prev.visual);
      a.forEach((val, slot) => {
        if (val !== b[slot]) log.push({ step: k, text: `arr[${slot}]: ${b[slot]} → ${val}` });
      });
    } else if (s.visual.kind === "rows" && prev.visual.kind === "rows") {
      const before = new Map(prev.visual.rows.map((r) => [r.id, r]));
      for (const row of s.visual.rows) {
        const old = before.get(row.id);
        if (!old) continue;
        row.cells.forEach((c, slot) => {
          const was = old.cells[slot]?.value;
          if (c.value !== was && c.value !== null && row.label !== "") {
            log.push({ step: k, text: was === null || was === undefined ? `${row.id}[${slot}] = ${c.value}` : `${row.id}[${slot}]: ${was} → ${c.value}` });
          }
        });
      }
    }
  });
  return log;
}

/** All System.out lines printed by steps 0..index. */
export function outputUpTo(steps: Step[], index: number): string[] {
  const out: string[] = [];
  for (let k = 0; k <= index && k < steps.length; k++) out.push(...(steps[k].output ?? []));
  return out;
}
