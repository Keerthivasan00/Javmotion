import { expect } from "vitest";
import { javaArray } from "./derive";
import { MAX_STEPS, type CellState, type Lesson, type Step } from "./types";

/** Deterministic PRNG so failures are reproducible. */
export const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

export const randomInts = (rand: () => number, len: number, lo: number, hi: number): number[] =>
  Array.from({ length: len }, () => lo + Math.floor(rand() * (hi - lo + 1)));

export const sortedCopy = (a: number[]) => [...a].sort((x, y) => x - y);

/** 50 deterministic random arrays (length 1..12, values -30..30, plenty of duplicates). */
export const fiftyArrays = (seed = 7): number[][] => {
  const rand = rng(seed);
  return Array.from({ length: 50 }, () => randomInts(rand, 1 + Math.floor(rand() * 12), -30, 30));
};

export const worstCases = (): number[][] => [
  Array.from({ length: 12 }, (_, k) => 12 - k), // reversed, 12 elements: the longest trace
  Array.from({ length: 12 }, (_, k) => k),
  Array(12).fill(5),
  [1],
];

export type Cmp = { a: number; b?: number; result: boolean };

/** The compare ops of a trace, with the values of the cells they refer to (b is undefined for non-cell refs like "target"). */
export function compareOps(steps: Step[]): Cmp[] {
  const out: Cmp[] = [];
  for (const s of steps) {
    for (const op of s.ops) {
      if (op.t !== "compare") continue;
      const val = (id: string) => s.visual.cells.find((c) => c.id === id)?.value;
      out.push({ a: val(op.a.id) as number, b: val(op.b.id), result: op.result });
    }
  }
  return out;
}

/** Rules that every lesson trace must obey, whatever the algorithm. */
export function expectValidTrace<I>(lesson: Lesson<I>, steps: Step[]): void {
  expect(steps.length).toBeGreaterThan(0);
  expect(steps.length).toBeLessThanOrEqual(MAX_STEPS);

  const javaKeys = new Set(lesson.java.map(([k]) => k));
  const pseudoKeys = new Set(lesson.pseudocode.map(([k]) => k));
  const ids = steps[0].visual.cells.map((c) => c.id).sort();
  expect(new Set(ids).size).toBe(ids.length);

  steps.forEach((s) => {
    expect(javaKeys.has(s.line), `java has line "${s.line}"`).toBe(true);
    expect(pseudoKeys.has(s.line), `pseudocode has line "${s.line}"`).toBe(true);
    expect(s.say.length).toBeGreaterThan(10);
    for (const name of s.changed) expect(Object.keys(s.vars)).toContain(name);

    // Stable ids: the same cells exist in every step, only their order changes.
    expect(s.visual.cells.map((c) => c.id).sort()).toEqual(ids);
    for (const [name, slot] of Object.entries(s.visual.pointers)) {
      expect(slot, `pointer ${name} in range`).toBeGreaterThanOrEqual(0);
      expect(slot).toBeLessThan(ids.length);
    }
    for (const st of Object.values(s.visual.states) as CellState[]) expect(["default", "active", "done", "ruled"]).toContain(st);

    // Without a held cell the Java array is just the cells; with one, it differs only in the hole.
    if (!s.visual.held) {
      expect(s.visual.ghost).toBeUndefined();
      expect(javaArray(s.visual)).toEqual(s.visual.cells.map((c) => c.value));
    } else {
      expect(s.visual.ghost).toBeDefined();
    }

    for (const l of s.loops) {
      expect(l.iteration).toBeGreaterThanOrEqual(0);
      if (l.total !== undefined) expect(l.iteration).toBeLessThanOrEqual(l.total);
    }
    for (const op of s.ops) if (op.t === "compare") expect(typeof op.result).toBe("boolean");
  });

  const last = steps[steps.length - 1];
  expect(last.line).toBe("print");
  expect(last.output?.length).toBe(1);
  expect(last.loops).toEqual([]);
}
