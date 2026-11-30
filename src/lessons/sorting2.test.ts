import { describe, expect, it } from "vitest";
import { arrayVisual, javaArray } from "../engine/derive";
import { fullOutput } from "../engine/parse";
import { compareOps, expectValidTrace, fiftyArrays, rng, sortedCopy, worstCases, type Cmp } from "../engine/testkit";
import type { Step } from "../engine/types";
import { quickSort } from "./quickSort";
import { quickselect } from "./quickselect";

/** Lomuto partition, recording each `arr[j] < pivot` comparison and each real swap. */
function refPartition(a: number[], lo: number, hi: number, cmps: Cmp[], swaps: { n: number }): number {
  const pivot = a[hi];
  let i = lo;
  for (let j = lo; j < hi; j++) {
    const r = a[j] < pivot;
    cmps.push({ a: a[j], b: pivot, result: r });
    if (r) {
      if (i !== j) {
        [a[i], a[j]] = [a[j], a[i]];
        swaps.n++;
      }
      i++;
    }
  }
  if (i !== hi) {
    [a[i], a[hi]] = [a[hi], a[i]];
    swaps.n++;
  }
  return i;
}

const count = (steps: Step[], t: string) => steps.reduce((n, s) => n + s.ops.filter((o) => o.t === t).length, 0);

describe("quick-sort trace vs reference", () => {
  const inputs = [...fiftyArrays(3).map((a) => a.slice(0, 10)), ...worstCases().map((a) => a.slice(0, 10))];
  inputs.forEach((input, k) => {
    it(`${k < 50 ? "random" : "edge"} input ${k}: [${input}]`, () => {
      const steps = quickSort.trace(input);
      expectValidTrace(quickSort, steps);
      const a = [...input];
      const cmps: Cmp[] = [];
      const swaps = { n: 0 };
      const qs = (lo: number, hi: number) => {
        if (lo < hi) {
          const p = refPartition(a, lo, hi, cmps, swaps);
          qs(lo, p - 1);
          qs(p + 1, hi);
        }
      };
      qs(0, a.length - 1);
      expect(a).toEqual(sortedCopy(input));
      expect(javaArray(arrayVisual(steps[steps.length - 1]))).toEqual(a);
      expect(fullOutput(steps)).toEqual([`[${a.join(", ")}]`]);
      expect(compareOps(steps)).toEqual(cmps);
      expect(count(steps, "swap")).toBe(swaps.n);
    });
  });

  it("the call stack row lists the active recursive calls", () => {
    const steps = quickSort.trace([3, 1, 2]);
    const texts = steps.flatMap((s) => s.loops.filter((l) => l.id === "calls").map((l) => l.text));
    expect(texts[0]).toBe("quickSort(0, 2)");
    expect(texts.some((t) => t?.includes("›"))).toBe(true);
  });
});

describe("quickselect trace vs reference", () => {
  const rand = rng(8);
  const inputs = [...fiftyArrays(13).map((a) => a.slice(0, 10)), [4], [3, 3, 3]].map((arr) => ({ arr, k: 1 + Math.floor(rand() * arr.length) }));
  inputs.forEach(({ arr, k }, i) => {
    it(`input ${i}: [${arr}] | ${k}`, () => {
      const steps = quickselect.trace({ arr, k });
      expectValidTrace(quickselect, steps);
      const expected = sortedCopy(arr)[k - 1];
      expect(fullOutput(steps)).toEqual([`Smallest #${k} = ${expected}`]);

      // reference run: same partitions, same comparisons
      const a = [...arr];
      const cmps: Cmp[] = [];
      const swaps = { n: 0 };
      let lo = 0;
      let hi = a.length - 1;
      while (lo <= hi) {
        const p = refPartition(a, lo, hi, cmps, swaps);
        if (p === k - 1) {
          cmps.push({ a: a[p], b: a[k - 1], result: true });
          break;
        }
        cmps.push({ a: a[p], b: a[k - 1], result: false });
        const lt = p < k - 1;
        cmps.push({ a: a[p], b: a[k - 1], result: lt });
        if (lt) lo = p + 1;
        else hi = p - 1;
      }
      expect(compareOps(steps)).toEqual(cmps);
      expect(count(steps, "swap")).toBe(swaps.n);
      // the array is only rearranged, never changed
      expect(sortedCopy(javaArray(arrayVisual(steps[steps.length - 1])))).toEqual(sortedCopy(arr));
    });
  });

  it("rejects k outside 1..n", () => {
    expect(quickselect.parseInput("1, 2, 3 | 4").ok).toBe(false);
    expect(quickselect.parseInput("1, 2, 3 | 0").ok).toBe(false);
    expect(quickselect.parseInput("1, 2, 3 | 3").ok).toBe(true);
  });
});
