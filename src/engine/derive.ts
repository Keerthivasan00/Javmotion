import type { ArrayVisual, Step } from "./types";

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
    const a = javaArray(s.visual);
    const b = javaArray(prev.visual);
    a.forEach((val, slot) => {
      if (val !== b[slot]) log.push({ step: k, text: `arr[${slot}]: ${b[slot]} → ${val}` });
    });
  });
  return log;
}

/** All System.out lines printed by steps 0..index. */
export function outputUpTo(steps: Step[], index: number): string[] {
  const out: string[] = [];
  for (let k = 0; k <= index && k < steps.length; k++) out.push(...(steps[k].output ?? []));
  return out;
}
