import { describe, expect, it } from "vitest";
import { arrayVisual } from "../engine/derive";
import { compareOps, expectValidTrace, fiftyArrays, rng, sortedCopy } from "../engine/testkit";
import type { Step } from "../engine/types";
import { binarySearch } from "./binarySearch";
import { linearSearch } from "./linearSearch";

const returned = (steps: Step[]): number | undefined => {
  for (const s of steps) for (const op of s.ops) if (op.t === "return") return op.value as number;
  return undefined;
};
const printed = (steps: Step[]) => steps[steps.length - 1].output;

const refLinear = (arr: number[], target: number) => {
  const cmps: boolean[] = [];
  for (let i = 0; i < arr.length; i++) {
    cmps.push(arr[i] === target);
    if (arr[i] === target) return { idx: i, cmps };
  }
  return { idx: -1, cmps };
};

const refBinary = (arr: number[], target: number) => {
  const cmps: { eq: boolean; lt?: boolean; mid: number }[] = [];
  let low = 0;
  let high = arr.length - 1;
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) {
      cmps.push({ eq: true, mid });
      return { idx: mid, cmps };
    }
    const lt = arr[mid] < target;
    cmps.push({ eq: false, lt, mid });
    if (lt) low = mid + 1;
    else high = mid - 1;
  }
  return { idx: -1, cmps };
};

/** Half the targets come from the array, half are random (often missing). */
const withTargets = (arrays: number[][], seed: number) => {
  const rand = rng(seed);
  return arrays.map((arr, k) => ({ arr, target: k % 2 === 0 ? arr[Math.floor(rand() * arr.length)] : Math.floor(rand() * 61) - 30 }));
};

describe("linear-search trace vs reference (50 random inputs)", () => {
  withTargets(fiftyArrays(11), 3).forEach(({ arr, target }, k) => {
    it(`input ${k}: [${arr.join(",")}] | ${target}`, () => {
      const input = { arr, target };
      const steps = linearSearch.trace(input);
      const ref = refLinear(arr, target);
      expectValidTrace(linearSearch, steps);
      expect(returned(steps)).toBe(ref.idx);
      expect(printed(steps)).toEqual([`Index: ${ref.idx}`]);
      expect(compareOps(steps).map((c) => c.result)).toEqual(ref.cmps);
      // one `for` step per check: every compared index + the failing check when nothing matched
      expect(steps.filter((s) => s.line === "for")).toHaveLength(ref.idx === -1 ? arr.length + 1 : ref.idx + 1);
      if (ref.idx >= 0) {
        const last = steps[steps.length - 1];
        expect(arrayVisual(last).states[arrayVisual(last).cells[ref.idx].id]).toBe("done");
      }
    });
  });
});

describe("binary-search trace vs reference (50 random inputs)", () => {
  withTargets(fiftyArrays(23).map(sortedCopy), 5).forEach(({ arr, target }, k) => {
    it(`input ${k}: [${arr.join(",")}] | ${target}`, () => {
      const input = { arr, target };
      const steps = binarySearch.trace(input);
      const ref = refBinary(arr, target);
      expectValidTrace(binarySearch, steps);
      expect(returned(steps)).toBe(ref.idx);
      expect(printed(steps)).toEqual([`Index: ${ref.idx}`]);
      if (ref.idx >= 0) expect(arr[ref.idx]).toBe(target);
      else expect(arr).not.toContain(target);

      // The mid values compared, in order, match the reference (== always, then < when not equal).
      const expected = ref.cmps.flatMap((c) => (c.eq ? [{ a: arr[c.mid], result: true }] : [{ a: arr[c.mid], result: false }, { a: arr[c.mid], result: c.lt! }]));
      expect(compareOps(steps).map((c) => ({ a: c.a, result: c.result }))).toEqual(expected);
      // never more rounds than floor(log2 n) + 1
      expect(ref.cmps.length).toBeLessThanOrEqual(Math.floor(Math.log2(arr.length)) + 1);
      expect(steps.filter((s) => s.line === "mid")).toHaveLength(ref.cmps.length);
    });
  });
});

describe("search input parsing", () => {
  it("accepts 'array | target'", () => {
    expect(linearSearch.parseInput("7, 3, 9 | 3")).toEqual({ ok: true, value: { arr: [7, 3, 9], target: 3 } });
  });
  it("rejects a missing target, a non-number target and extra targets", () => {
    expect(linearSearch.parseInput("7, 3, 9").ok).toBe(false);
    expect(linearSearch.parseInput("7, 3, 9 |").ok).toBe(false);
    expect(linearSearch.parseInput("7, 3, 9 | x").ok).toBe(false);
    expect(linearSearch.parseInput("7, 3, 9 | 1, 2").ok).toBe(false);
  });
  it("binary search rejects unsorted arrays", () => {
    const r = binarySearch.parseInput("3, 1, 2 | 1");
    expect(r.ok).toBe(false);
    expect(binarySearch.parseInput("1, 2, 3 | 2").ok).toBe(true);
  });
});
