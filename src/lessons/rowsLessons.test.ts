import { describe, expect, it } from "vitest";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, fiftyArrays, rng } from "../engine/testkit";
import type { RowsVisual, Step } from "../engine/types";
import { arrayList } from "./arrayList";
import { kadane } from "./kadane";
import { kmp } from "./kmp";
import { prefixSums } from "./prefixSums";
import { slidingWindow } from "./slidingWindow";
import { stringMatch } from "./stringMatch";

const rowsOf = (s: Step) => (s.visual as RowsVisual).rows;
const rowValues = (s: Step, id: string) => rowsOf(s).find((r) => r.id === id)?.cells.map((c) => c.value);

describe("sliding-window trace vs reference (50 random inputs)", () => {
  const rand = rng(61);
  fiftyArrays(21).forEach((arr, idx) => {
    const k = 1 + Math.floor(rand() * arr.length);
    it(`input ${idx}: [${arr}] | ${k}`, () => {
      const steps = slidingWindow.trace({ arr, k });
      expectValidTrace(slidingWindow, steps);
      // reference: brute force every window
      let best = -Infinity;
      for (let s = 0; s + k <= arr.length; s++) best = Math.max(best, arr.slice(s, s + k).reduce((a, b) => a + b, 0));
      expect(fullOutput(steps)).toEqual([`Max sum of ${k} in a row = ${best}`]);
      // every windowSum shown equals the true sum of the window drawn
      for (const s of steps) {
        const win = rowsOf(s)[0].ranges.find((r) => r.id === "win");
        if (win && (s.line === "slide" || s.line === "bestmax" || s.line === "add1")) {
          expect(s.vars.windowSum).toBe(arr.slice(win.from, win.to + 1).reduce((a, b) => a + b, 0));
        }
      }
      // sliding does n - k slides
      expect(steps.filter((s) => s.line === "slide")).toHaveLength(arr.length - k);
    });
  });
  it("rejects k bigger than the array", () => {
    expect(slidingWindow.parseInput("1, 2 | 3").ok).toBe(false);
    expect(slidingWindow.parseInput("1, 2 | 0").ok).toBe(false);
  });
});

describe("prefix-sums trace vs reference (50 random inputs)", () => {
  const rand = rng(77);
  fiftyArrays(25).forEach((arr, idx) => {
    const l = Math.floor(rand() * arr.length);
    const r = l + Math.floor(rand() * (arr.length - l));
    it(`input ${idx}: [${arr}] | ${l}, ${r}`, () => {
      const steps = prefixSums.trace({ arr, l, r });
      expectValidTrace(prefixSums, steps);
      const prefix = [0];
      for (const v of arr) prefix.push(prefix[prefix.length - 1] + v);
      const sum = arr.slice(l, r + 1).reduce((a, b) => a + b, 0);
      expect(fullOutput(steps)).toEqual([`Sum of arr[${l}..${r}] = ${sum}`]);
      expect(rowValues(steps[steps.length - 1], "prefix")).toEqual(prefix);
      expect(prefix[r + 1] - prefix[l]).toBe(sum);
    });
  });
  it("validates the range", () => {
    expect(prefixSums.parseInput("1, 2, 3 | 2, 1").ok).toBe(false);
    expect(prefixSums.parseInput("1, 2, 3 | 0, 5").ok).toBe(false);
    expect(prefixSums.parseInput("1, 2, 3 | 1, 2").ok).toBe(true);
  });
});

describe("kadane trace vs reference (50 random inputs)", () => {
  fiftyArrays(33).forEach((arr, idx) => {
    it(`input ${idx}: [${arr}]`, () => {
      const steps = kadane.trace(arr);
      expectValidTrace(kadane, steps);
      let best = -Infinity;
      for (let s = 0; s < arr.length; s++) {
        let sum = 0;
        for (let e = s; e < arr.length; e++) {
          sum += arr[e];
          best = Math.max(best, sum);
        }
      }
      const m = /Max sum (-?\d+) from index (\d+) to (\d+)/.exec(fullOutput(steps)[0])!;
      expect(Number(m[1])).toBe(best);
      const [bs, be] = [Number(m[2]), Number(m[3])];
      expect(arr.slice(bs, be + 1).reduce((a, b) => a + b, 0)).toBe(best);
      expect(steps.filter((s) => s.line === "for" && !s.loops[0].finished)).toHaveLength(arr.length - 1);
    });
  });
});

describe("arraylist trace vs reference (50 random inputs)", () => {
  fiftyArrays(41).forEach((a, idx) => {
    const arr = a.slice(0, 8);
    it(`input ${idx}: [${arr}]`, () => {
      const steps = arrayList.trace(arr);
      expectValidTrace(arrayList, steps);
      let cap = 2;
      let grows = 0;
      for (let k = 0; k < arr.length; k++)
        if (k === cap) {
          cap *= 2;
          grows++;
        }
      expect(fullOutput(steps)).toEqual([`size = ${arr.length}, capacity = ${cap}`]);
      expect(steps.filter((s) => s.line === "assign")).toHaveLength(grows);
      // the final backing array holds the values in order, the rest of the slots are empty
      const data = rowValues(steps[steps.length - 2], "d" + (grows + 1));
      expect(data).toEqual([...arr, ...Array(cap - arr.length).fill(null)]);
      // exactly one data row (plus the input row) is on screen once grow() has finished
      for (const s of steps) if (s.line === "write") expect(rowsOf(s).map((r) => r.id)).toEqual(["input", "d" + (grows === 0 ? 1 : rowsOf(s)[1].id.slice(1))]);
    });
  });
  it("doubling: capacity is 2, 4, 8, 16", () => {
    const caps = arrayList.trace([1, 2, 3, 4, 5, 6, 7, 8]).map((s) => s.vars.capacity).filter(Boolean);
    expect(new Set(caps)).toEqual(new Set([2, 4, 8]));
  });
});

const rnd = rng(5);
const word = (len: number, alphabet: string) => Array.from({ length: len }, () => alphabet[Math.floor(rnd() * alphabet.length)]).join("");
const stringCases = Array.from({ length: 50 }, (_, k) => {
  const text = word(1 + Math.floor(rnd() * 12), k % 3 === 0 ? "ab" : "abc");
  const m = 1 + Math.floor(rnd() * Math.min(5, text.length));
  const pattern = k % 2 === 0 ? text.slice(Math.floor(rnd() * (text.length - m + 1))).slice(0, m) : word(m, "abc");
  return { text, pattern };
});

describe("string-pattern-matching trace vs String.indexOf (50 random inputs)", () => {
  stringCases.forEach(({ text, pattern }, idx) => {
    it(`input ${idx}: ${text} | ${pattern}`, () => {
      const steps = stringMatch.trace({ text, pattern });
      expectValidTrace(stringMatch, steps);
      expect(fullOutput(steps)).toEqual([`Found at index ${text.indexOf(pattern)}`]);
      // the pattern row offset equals the alignment i at every `for` step
      for (const s of steps) if (s.line === "for" && !s.loops[0].finished) expect(rowsOf(s).find((r) => r.id === "pat")!.offset).toBe(s.vars.i);
    });
  });
});

const lpsRef = (p: string) => {
  const lps = Array(p.length).fill(0);
  for (let i = 1; i < p.length; i++) {
    let k = lps[i - 1];
    while (k > 0 && p[i] !== p[k]) k = lps[k - 1];
    if (p[i] === p[k]) k++;
    lps[i] = k;
  }
  return lps;
};

describe("kmp trace vs reference (50 random inputs)", () => {
  stringCases.forEach(({ text, pattern }, idx) => {
    it(`input ${idx}: ${text} | ${pattern}`, () => {
      const steps = kmp.trace({ text, pattern });
      expectValidTrace(kmp, steps);
      expect(fullOutput(steps)).toEqual([`Found at index ${text.indexOf(pattern)}`]);
      // the lps table the trace builds equals the textbook one
      const bret = steps.find((s) => s.line === "bret")!;
      expect(rowValues(bret, "lps")).toEqual(lpsRef(pattern));
      // KMP never moves i backwards
      const is = steps.filter((s) => s.line === "swhile").map((s) => s.vars.i as number);
      for (let k = 1; k < is.length; k++) expect(is[k]).toBeGreaterThanOrEqual(is[k - 1]);
      // never more than 2n loop passes in the search
      expect(is.length).toBeLessThanOrEqual(2 * text.length + 1);
    });
  });
  it("the pattern row slides right on a fall-back while i stays", () => {
    const steps = kmp.trace({ text: "abxabcabcaby", pattern: "abcaby" });
    const k = steps.findIndex((s) => s.line === "sfall");
    expect(k).toBeGreaterThan(0);
    const before = rowsOf(steps[k - 1]).find((r) => r.id === "pat")!.offset;
    const after = rowsOf(steps[k]).find((r) => r.id === "pat")!.offset;
    expect(after).toBeGreaterThan(before);
    expect(steps[k].vars.i).toBe(steps[k - 1].vars.i);
  });
});
