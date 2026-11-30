import { describe, expect, it } from "vitest";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import type { BarsVisual, GridVisual, IntervalsVisual, MemoryVisual } from "../engine/types";
import { bigO } from "./bigO";
import { grid2d } from "./grid2d";
import { memoryRefs } from "./memoryRefs";
import { mergeIntervals, type Interval } from "./mergeIntervals";

describe("big-o trace vs formulas (50 random inputs)", () => {
  const rand = rng(2);
  for (let k = 0; k < 50; k++) {
    const sizes = [...new Set(Array.from({ length: 1 + Math.floor(rand() * 8) }, () => 1 + Math.floor(rand() * 100)))].sort((a, b) => a - b);
    it(`input ${k}: ${sizes}`, () => {
      const steps = bigO.trace(sizes);
      expectValidTrace(bigO, steps);
      expect(fullOutput(steps)).toEqual(sizes.map((n) => `n=${n}  O(1)=1  O(log n)=${Math.floor(Math.log2(n)) + 1}  O(n)=${n}  O(n^2)=${n * n}`));
      // after the last print the bars hold the last size's step counts
      const bars = (steps[steps.length - 1].visual as BarsVisual).bars.map((b) => b.value);
      const n = sizes[sizes.length - 1];
      expect(bars).toEqual([1, Math.floor(Math.log2(n)) + 1, n, n * n]);
      // 1 + 6 steps per size (for, 4 counts, print) + the final failing loop check
      expect(steps).toHaveLength(1 + sizes.length * 6 + 1);
    });
  }
  it("bars are ordered O(1) < O(log n) < O(n) < O(n²) for n >= 4", () => {
    const v = bigO.trace([4, 8, 16]).at(-1)!.visual as BarsVisual;
    const [a, b, c, d] = v.bars.map((x) => x.value!);
    expect(a < b && b < c && c < d).toBe(true);
  });
  it("wants growing sizes", () => {
    expect(bigO.parseInput("4, 2").ok).toBe(false);
    expect(bigO.parseInput("0, 2").ok).toBe(false);
    expect(bigO.parseInput("1, 2, 4").ok).toBe(true);
  });
});

describe("memory-and-references trace (50 random inputs)", () => {
  const rand = rng(19);
  for (let k = 0; k < 50; k++) {
    const a = Math.floor(rand() * 200) - 99;
    const arr = Array.from({ length: 1 + Math.floor(rand() * 4) }, () => Math.floor(rand() * 40) - 10);
    const value = Math.floor(rand() * 200) - 99;
    it(`input ${k}: ${a} | ${arr} | ${value}`, () => {
      const steps = memoryRefs.trace({ a, arr, value });
      expectValidTrace(memoryRefs, steps);
      const shared = [value, ...arr.slice(1)];
      expect(fullOutput(steps)).toEqual([`a = ${a}, b = 20`, `x = [${shared.join(", ")}], y = [${shared.join(", ")}]`, `x = [${shared.join(", ")}], y = [7, 8]`, "x = null"]);
      const mem = (line: string) => steps.find((s) => s.line === line)!.visual as MemoryVisual;
      // primitives are copied by value
      expect(mem("bset").vars.map((v) => [v.name, v.value])).toEqual([["a", a], ["b", 20]]);
      // after `int[] y = x` both references point at the SAME object, and there is only one object
      expect(mem("ycopy").objects).toHaveLength(1);
      expect(mem("ycopy").vars.filter((v) => v.ref).map((v) => v.ref)).toEqual(["o1", "o1"]);
      // writing through y shows through x
      expect(mem("yset").objects[0].cells).toEqual(shared);
      // y = new int[]{7, 8} moves one arrow only
      expect(mem("ynew").vars.find((v) => v.name === "x")!.ref).toBe("o1");
      expect(mem("ynew").vars.find((v) => v.name === "y")!.ref).toBe("o2");
      expect(mem("ynew").objects[0].cells).toEqual(shared);
      // x = null leaves the first object unreachable
      const end = mem("print");
      expect(end.vars.find((v) => v.name === "x")!.ref).toBeNull();
      expect(end.objects.find((o) => o.id === "o1")!.unreachable).toBe(true);
      expect(end.objects.find((o) => o.id === "o2")!.unreachable).toBeUndefined();
    });
  }
  it("rejects bad parts", () => {
    expect(memoryRefs.parseInput("1 | 2, 3").ok).toBe(false);
    expect(memoryRefs.parseInput("1 | 2, 3, 4, 5, 6 | 7").ok).toBe(false);
    expect(memoryRefs.parseInput("x | 2 | 7").ok).toBe(false);
  });
});

describe("2d-arrays trace vs reference (50 random grids)", () => {
  const rand = rng(8);
  for (let k = 0; k < 50; k++) {
    const R = 1 + Math.floor(rand() * 4);
    const C = 1 + Math.floor(rand() * 5);
    const g = Array.from({ length: R }, () => Array.from({ length: C }, () => Math.floor(rand() * 40) - 10));
    it(`grid ${k}: ${R}x${C}`, () => {
      const steps = grid2d.trace(g);
      expectValidTrace(grid2d, steps);
      const rows = g.map((r, i) => `Row ${i} sum = ${r.reduce((a, b) => a + b, 0)}`);
      const cols = Array.from({ length: C }, (_, c) => `Column ${c} sum = ${g.reduce((a, r) => a + r[c], 0)}`);
      expect(fullOutput(steps)).toEqual([...rows, ...cols]);
      // visit order: row pass numbers cells row-major, column pass column-major
      const orderAt = (line: string, stepNo: number) => {
        const s = steps.filter((x) => x.line === line)[stepNo];
        return (s.visual as GridVisual).cells.map((r) => r.map((c) => c.order));
      };
      const rowOrder = orderAt("radd", R * C - 1);
      expect(rowOrder).toEqual(g.map((r, i) => r.map((_, c) => i * C + c + 1)));
      const colOrder = orderAt("cadd", R * C - 1);
      expect(colOrder).toEqual(g.map((r, i) => r.map((_, c) => c * R + i + 1)));
      // both loop rows are on screen for every inner step
      for (const s of steps.filter((x) => x.line === "radd" || x.line === "cadd")) expect(s.loops).toHaveLength(2);
    });
  }
  it("parses tables and explains ragged rows", () => {
    expect(grid2d.parseInput("1 2; 3 4")).toEqual({ ok: true, value: [[1, 2], [3, 4]] });
    expect(grid2d.parseInput("1 2; 3").ok).toBe(false);
    expect(grid2d.parseInput("1 2; 3 4; 5 6; 7 8; 9 9").ok).toBe(false);
    expect(grid2d.parseInput("1 2 3 4 5 6").ok).toBe(false);
  });
});

const refMerge = (input: Interval[]): Interval[] => {
  const s = input.map((i) => [...i] as Interval).sort((a, b) => a[0] - b[0]);
  const out: Interval[] = [];
  for (const cur of s) {
    const last = out[out.length - 1];
    if (!last || last[1] < cur[0]) out.push([cur[0], cur[1]]);
    else last[1] = Math.max(last[1], cur[1]);
  }
  return out;
};

describe("merge-intervals trace vs reference (50 random inputs)", () => {
  const rand = rng(44);
  for (let k = 0; k < 50; k++) {
    const input: Interval[] = Array.from({ length: 1 + Math.floor(rand() * 6) }, () => {
      const a = Math.floor(rand() * 30);
      return [a, a + Math.floor(rand() * 8)] as Interval;
    });
    it(`input ${k}: ${input.map((i) => i.join("-"))}`, () => {
      const steps = mergeIntervals.trace(input);
      expectValidTrace(mergeIntervals, steps);
      const expected = refMerge(input);
      expect(fullOutput(steps)).toEqual([`[${expected.map((i) => `[${i[0]}, ${i[1]}]`).join(", ")}]`]);
      const final = steps.at(-1)!.visual as IntervalsVisual;
      expect(final.merged.map((m) => [m.start, m.end])).toEqual(expected);
      // after the sort step the bars are ordered by start
      const sorted = (steps.find((s) => s.line === "sort")!.visual as IntervalsVisual).items.map((i) => i.start);
      expect(sorted).toEqual([...sorted].sort((a, b) => a - b));
      // merged intervals never overlap each other
      for (let i = 1; i < final.merged.length; i++) expect(final.merged[i - 1].end).toBeLessThan(final.merged[i].start);
    });
  }
  it("parses both notations and rejects garbage", () => {
    expect(mergeIntervals.parseInput("1-3, 2-6")).toEqual({ ok: true, value: [[1, 3], [2, 6]] });
    expect(mergeIntervals.parseInput("[1,3] [2,6]")).toEqual({ ok: true, value: [[1, 3], [2, 6]] });
    expect(mergeIntervals.parseInput("5-2").ok).toBe(false);
    expect(mergeIntervals.parseInput("1-3, x").ok).toBe(false);
    expect(mergeIntervals.parseInput("1-50").ok).toBe(false);
  });
  it("touching intervals merge", () => {
    expect(fullOutput(mergeIntervals.trace([[1, 4], [4, 5]]))).toEqual(["[[1, 5]]"]);
  });
});
