import { describe, expect, it } from "vitest";
import { arrayVisual, javaArray } from "../engine/derive";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, fiftyArrays, rng, sortedCopy } from "../engine/testkit";
import { arraysLesson } from "./arrays";
import { twoPointers } from "./twoPointers";

describe("arrays trace vs reference (50 random inputs)", () => {
  const rand = rng(99);
  fiftyArrays(5).forEach((arr0, k) => {
    const arr = arr0.slice(0, 10);
    const index = Math.floor(rand() * (arr.length + 6)) - 3; // includes out-of-range on both sides
    const value = Math.floor(rand() * 199) - 99;
    it(`input ${k}: [${arr}] | ${index} | ${value}`, () => {
      const input = { arr, index, value };
      const steps = arraysLesson.trace(input);
      expectValidTrace(arraysLesson, steps);

      // reference
      const expected = [...arr];
      const lines = [`length = ${arr.length}`, `first = ${arr[0]}, last = ${arr[arr.length - 1]}`];
      if (index >= 0 && index < arr.length) {
        lines.push(`arr[${index}]: ${arr[index]} -> ${value}`);
        expected[index] = value;
      } else {
        lines.push(`Error: Index ${index} out of bounds for length ${arr.length}`);
      }
      lines.push(`[${expected.join(", ")}] sum = ${expected.reduce((a, b) => a + b, 0)}`);
      expect(fullOutput(steps)).toEqual(lines);
      expect(javaArray(arrayVisual(steps[steps.length - 1]))).toEqual(expected);
      // the write step exists only for a valid index
      expect(steps.some((s) => s.line === "write")).toBe(index >= 0 && index < arr.length);
      expect(steps.some((s) => s.line === "catch")).toBe(!(index >= 0 && index < arr.length));
    });
  });

  it("parses array | index | value and explains bad input", () => {
    expect(arraysLesson.parseInput("1, 2 | 1 | 9")).toEqual({ ok: true, value: { arr: [1, 2], index: 1, value: 9 } });
    expect(arraysLesson.parseInput("1, 2 | 1").ok).toBe(false);
    expect(arraysLesson.parseInput("1, 2 | x | 3").ok).toBe(false);
  });
});

/** Independent two-pointer implementation recording each round. */
function refTwoPointers(arr: number[], target: number) {
  let l = 0;
  let r = arr.length - 1;
  const rounds: { sum: number; eq: boolean; lt?: boolean }[] = [];
  while (l < r) {
    const sum = arr[l] + arr[r];
    if (sum === target) {
      rounds.push({ sum, eq: true });
      return { pair: [l, r], rounds };
    }
    const lt = sum < target;
    rounds.push({ sum, eq: false, lt });
    if (lt) l++;
    else r--;
  }
  return { pair: [-1, -1], rounds };
}

describe("two-pointers trace vs reference (50 random inputs)", () => {
  const rand = rng(31);
  fiftyArrays(17).forEach((a, k) => {
    const arr = sortedCopy(a);
    const target = k % 2 === 0 && arr.length > 1 ? arr[0] + arr[arr.length - 1 - Math.floor(rand() * (arr.length - 1))] : Math.floor(rand() * 61) - 30;
    it(`input ${k}: [${arr}] | ${target}`, () => {
      const input = { arr, target };
      const steps = twoPointers.trace(input);
      expectValidTrace(twoPointers, steps);
      const ref = refTwoPointers(arr, target);
      expect(fullOutput(steps)).toEqual([`[${ref.pair.join(", ")}]`]);
      // a valid answer: really sums to target, or truly no pair exists
      let exists = false;
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) if (arr[i] + arr[j] === target) exists = true;
      expect(ref.pair[0] !== -1).toBe(exists);
      if (exists) expect(arr[ref.pair[0]] + arr[ref.pair[1]]).toBe(target);
      // one `sum` step per round, same sums in the same order
      const sums = steps.filter((s) => s.line === "sum").map((s) => s.vars.sum);
      expect(sums).toEqual(ref.rounds.map((r) => r.sum));
      expect(steps.filter((s) => s.line === "iflt")).toHaveLength(ref.rounds.filter((r) => !r.eq).length);
    });
  });
});
