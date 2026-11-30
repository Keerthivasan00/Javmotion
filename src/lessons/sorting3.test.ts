import { describe, expect, it } from "vitest";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, fiftyArrays, rng, rowsCompareOps, sortedCopy } from "../engine/testkit";
import type { RowsVisual, Step } from "../engine/types";
import { countingSort } from "./countingSort";
import { mergeSort } from "./mergeSort";
import { radixSort } from "./radixSort";
import { searchOnAnswer } from "./searchOnAnswer";

const rows = (s: Step) => (s.visual as RowsVisual).rows;
const values = (s: Step, id: string) => rows(s).find((r) => r.id === id)?.cells.map((c) => c.value);
const lastArr = (steps: Step[]) => values(steps[steps.length - 1], "arr");

describe("merge-sort trace vs reference", () => {
  const inputs = [...fiftyArrays(14).map((a) => a.slice(0, 10)), Array.from({ length: 10 }, (_, k) => 10 - k), Array(10).fill(3), [1]];
  inputs.forEach((input, k) => {
    it(`input ${k}: [${input}]`, () => {
      const steps = mergeSort.trace(input);
      expectValidTrace(mergeSort, steps);
      // reference: same top-down merge sort, recording every `<=` comparison and merge
      const a = [...input];
      const cmps: { a: number; b: number; result: boolean }[] = [];
      let merges = 0;
      const sort = (lo: number, hi: number) => {
        if (lo >= hi) return;
        const mid = lo + Math.floor((hi - lo) / 2);
        sort(lo, mid);
        sort(mid + 1, hi);
        merges++;
        const tmp: number[] = [];
        let i = lo;
        let j = mid + 1;
        while (i <= mid && j <= hi) {
          const r = a[i] <= a[j];
          cmps.push({ a: a[i], b: a[j], result: r });
          tmp.push(r ? a[i++] : a[j++]);
        }
        while (i <= mid) tmp.push(a[i++]);
        while (j <= hi) tmp.push(a[j++]);
        tmp.forEach((v, q) => (a[lo + q] = v));
      };
      sort(0, input.length - 1);
      expect(a).toEqual(sortedCopy(input));
      expect(lastArr(steps)).toEqual(a);
      expect(fullOutput(steps)).toEqual([`[${a.join(", ")}]`]);
      expect(rowsCompareOps(steps)).toEqual(cmps);
      expect(steps.filter((s) => s.line === "mcall")).toHaveLength(merges);
    });
  });
  it("shows the split levels as nested brackets, and a tmp row only while merging", () => {
    const steps = mergeSort.trace([4, 3, 2, 1]);
    const levels = Math.max(...steps.map((s) => Math.max(...rows(s)[0].ranges.map((r) => (r.level ?? 0) + 1), 0)));
    expect(levels).toBe(3);
    // tmp exists from the `tmp` line of a merge until its copy-back loop finishes
    let open = false;
    for (const s of steps) {
      if (s.line === "tmp") open = true;
      expect(rows(s).some((r) => r.id === "tmp")).toBe(open);
      if (s.line === "copy" && s.loops.some((l) => l.id === "for-k" && l.finished)) open = false;
    }
    expect(steps.some((s) => rows(s).some((r) => r.id === "tmp"))).toBe(true);
    expect(rows(steps[steps.length - 1]).some((r) => r.id === "tmp")).toBe(false);
  });
});

describe("counting-sort trace vs reference", () => {
  const rand = rng(12);
  const inputs = [...Array.from({ length: 50 }, () => Array.from({ length: 1 + Math.floor(rand() * 10) }, () => Math.floor(rand() * 10))), [0], Array(10).fill(9)];
  inputs.forEach((input, k) => {
    it(`input ${k}: [${input}]`, () => {
      const steps = countingSort.trace(input);
      expectValidTrace(countingSort, steps);
      expect(lastArr(steps)).toEqual(sortedCopy(input));
      expect(fullOutput(steps)).toEqual([`[${sortedCopy(input).join(", ")}]`]);
      // count row after the counting pass = histogram; after prefix pass = cumulative
      const max = Math.max(...input);
      const hist = Array.from({ length: max + 1 }, (_, v) => input.filter((x) => x === v).length);
      const afterCount = steps.find((s) => s.line === "f2")!;
      expect(values(afterCount, "count")).toEqual(hist);
      const cum = hist.map((_, i) => hist.slice(0, i + 1).reduce((x, y) => x + y, 0));
      expect(values(steps.find((s) => s.line === "oalloc")!, "count")).toEqual(cum);
    });
  });
  it("rejects values outside 0..9", () => {
    expect(countingSort.parseInput("3, 10").ok).toBe(false);
    expect(countingSort.parseInput("-1, 2").ok).toBe(false);
  });
});

describe("radix-sort trace vs reference", () => {
  const rand = rng(77);
  const inputs = [...Array.from({ length: 50 }, () => Array.from({ length: 1 + Math.floor(rand() * 8) }, () => Math.floor(rand() * 1000))), [0], [999, 999, 100, 0, 1, 10, 100, 11]];
  inputs.forEach((input, k) => {
    it(`input ${k}: [${input}]`, () => {
      const steps = radixSort.trace(input);
      expectValidTrace(radixSort, steps);
      expect(lastArr(steps)).toEqual(sortedCopy(input));
      // reference: LSD passes, each a stable sort by one digit; compare the array at the start of every pass
      let a = [...input];
      const max = Math.max(...input);
      const starts: number[][] = [];
      for (let exp = 1; Math.floor(max / exp) > 0; exp *= 10) {
        starts.push([...a]);
        a = a.map((v, i) => ({ v, i })).sort((x, y) => (Math.floor(x.v / exp) % 10) - (Math.floor(y.v / exp) % 10) || x.i - y.i).map((o) => o.v);
      }
      const passStarts = steps.filter((s) => s.line === "fexp").map((s) => values(s, "arr"));
      expect(passStarts.slice(0, starts.length)).toEqual(starts);
      expect(passStarts[passStarts.length - 1]).toEqual(a);
      // buckets always hold exactly the values placed so far, in arrival order
      let placed = 0;
      for (const s of steps) {
        if (s.line === "alloc") placed = 0;
        if (s.line !== "dist") continue;
        placed++;
        const items = (s.visual as RowsVisual).buckets!.flatMap((b) => b.items);
        expect(items).toHaveLength(placed);
        // the newest value sits last in the bucket of its digit
        const digit = rows(s).find((r) => r.id === "digit")!.cells[placed - 1].value as number;
        const bucket = (s.visual as RowsVisual).buckets![digit].items;
        expect(bucket[bucket.length - 1].value).toBe(s.vars.x);
      }
    });
  });
  it("rejects negatives and numbers above 999", () => {
    expect(radixSort.parseInput("-5, 3").ok).toBe(false);
    expect(radixSort.parseInput("1000, 3").ok).toBe(false);
  });
});

describe("binary-search-on-answer trace vs brute force", () => {
  const rand = rng(3);
  const inputs = Array.from({ length: 50 }, () => {
    const n = 1 + Math.floor(rand() * 7);
    const piles = Array.from({ length: n }, () => 1 + Math.floor(rand() * 12));
    return { piles, h: n + Math.floor(rand() * 20) };
  });
  inputs.forEach(({ piles, h }, k) => {
    it(`input ${k}: [${piles}] | ${h}`, () => {
      const steps = searchOnAnswer.trace({ piles, h });
      expectValidTrace(searchOnAnswer, steps);
      let best = 1;
      while (piles.reduce((s, p) => s + Math.ceil(p / best), 0) > h) best++;
      expect(fullOutput(steps)).toEqual([`Minimum speed = ${best}`]);
      // every feasibility test reports the right verdict
      for (const s of steps.filter((x) => x.line === "cret")) {
        const sp = s.vars.speed as number;
        const hrs = piles.reduce((a, p) => a + Math.ceil(p / sp), 0);
        expect(s.ops.find((o) => o.t === "return")).toEqual({ t: "return", value: hrs <= h });
      }
      expect(steps.filter((s) => s.line === "mid").length).toBeLessThanOrEqual(Math.ceil(Math.log2(Math.max(...piles))) + 1);
    });
  });
  it("needs h >= number of piles", () => {
    expect(searchOnAnswer.parseInput("3, 6, 7, 11 | 3").ok).toBe(false);
    expect(searchOnAnswer.parseInput("3, 6, 7, 11 | 4").ok).toBe(true);
  });
});
