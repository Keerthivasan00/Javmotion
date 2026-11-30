import { describe, expect, it } from "vitest";
import { MAX_STEPS } from "../engine/types";
import { parseArray, sumOfArray, trace } from "./sumOfArray";

// Deterministic PRNG so failures are reproducible.
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const reference = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

describe("sum-of-array trace vs reference (50 random inputs)", () => {
  const rand = rng(42);
  for (let t = 0; t < 50; t++) {
    const len = 1 + Math.floor(rand() * 12);
    const arr = Array.from({ length: len }, () => Math.floor(rand() * 199) - 99);
    it(`input ${t}: [${arr.join(",")}]`, () => {
      const steps = trace(arr);
      const last = steps[steps.length - 1];
      expect(last.line).toBe("ret");
      expect(last.ops).toEqual([{ t: "return", value: reference(arr) }]);
      // 1 call + 1 init + (n body + n+1 for-checks)*… = 2 + (n+1) + n + 1
      expect(steps).toHaveLength(2 + (len + 1) + len + 1);
      expect(steps.length).toBeLessThanOrEqual(MAX_STEPS);
    });
  }

  it("every step line key exists in both java and pseudocode (or is a structural line)", () => {
    const javaKeys = new Set(sumOfArray.java.map(([k]) => k));
    const pseudoKeys = new Set(sumOfArray.pseudocode.map(([k]) => k));
    for (const s of trace([1, 2, 3])) {
      expect(javaKeys.has(s.line)).toBe(true);
      expect(pseudoKeys.has(s.line)).toBe(true);
    }
  });
});

describe("parseArray", () => {
  it("parses lists with commas, spaces and brackets", () => {
    expect(parseArray("[1, 2,3  4]")).toEqual({ ok: true, value: [1, 2, 3, 4] });
  });
  it("rejects empty, non-numeric, huge and too-long input", () => {
    expect(parseArray("  ").ok).toBe(false);
    expect(parseArray("1, a").ok).toBe(false);
    expect(parseArray("1.5").ok).toBe(false);
    expect(parseArray("5000").ok).toBe(false);
    expect(parseArray(Array(13).fill("1").join(",")).ok).toBe(false);
  });
});
