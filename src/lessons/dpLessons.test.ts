import { describe, expect, it } from "vitest";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import type { CallsVisual, GridVisual } from "../engine/types";
import { climbingStairs, reference as csRef } from "./climbingStairs";
import { coinChange, reference as ccRef } from "./coinChange";
import { editDistance, reference as edRef } from "./editDistance";
import { gridPaths, reference as gpRef } from "./gridPaths";
import { knapsack, reference as ksRef } from "./knapsack";
import { lcs, reference as lcsRef } from "./lcs";
import { lis, reference as lisRef } from "./lis";
import { memoization, reference as memRef } from "./memoization";
import { reference as tabRef, tabulation } from "./tabulation";

const last = (steps: { visual: unknown }[]) => steps[steps.length - 1].visual as GridVisual;
const word = (rand: () => number, len: number) => Array.from({ length: len }, () => "ABCD"[Math.floor(rand() * 4)]).join("");

describe("Memoization trace vs reference (n = 0..8)", () => {
  for (let n = 0; n <= 8; n++) {
    it(`n = ${n}`, () => {
      const steps = memoization.trace(n);
      expectValidTrace(memoization, steps);
      const ref = memRef(n);
      expect(fullOutput(steps)).toEqual([`fib(${n}) = ${ref.value}`, `calls = ${ref.calls}`]);
      const hits = Math.max(...steps.map((s) => (s.visual as CallsVisual).tree.filter((x) => x.hit).length));
      if (n >= 4) expect(hits).toBeGreaterThan(0);
    });
  }
});

describe("Tabulation trace vs reference", () => {
  for (let n = 1; n <= 12; n++) {
    it(`n = ${n}`, () => {
      const steps = tabulation.trace(n);
      expectValidTrace(tabulation, steps);
      expect(fullOutput(steps)).toEqual([`fib(${n}) = ${tabRef(n)}`]);
      expect(last(steps).cells[0][n].value).toBe(tabRef(n));
    });
  }
});

describe("Climbing Stairs trace vs reference (50 random inputs)", () => {
  const rand = rng(711);
  for (let idx = 0; idx < 50; idx++) {
    const n = 1 + Math.floor(rand() * 10);
    const k = 1 + Math.floor(rand() * 4);
    it(`input ${idx}: ${n} | ${k}`, () => {
      const steps = climbingStairs.trace({ n, k });
      expectValidTrace(climbingStairs, steps);
      expect(fullOutput(steps)).toEqual([`${csRef(n, k)}`]);
    });
  }
  it("rejects bad input", () => {
    expect(climbingStairs.parseInput("11 | 2").ok).toBe(false);
    expect(climbingStairs.parseInput("5 | 5").ok).toBe(false);
    expect(climbingStairs.parseInput("5").ok).toBe(false);
  });
});

describe("Grid Paths trace vs reference (50 random grids)", () => {
  const rand = rng(712);
  for (let idx = 0; idx < 50; idx++) {
    const R = 1 + Math.floor(rand() * 5);
    const C = 1 + Math.floor(rand() * 5);
    const g = Array.from({ length: R }, () => Array.from({ length: C }, () => (rand() < 0.25 ? 0 : 1)));
    it(`grid ${idx}: ${g.map((r) => r.join("")).join("/")}`, () => {
      const steps = gridPaths.trace(g);
      expectValidTrace(gridPaths, steps);
      expect(fullOutput(steps)).toEqual([`${gpRef(g)}`]);
    });
  }
  it("a 5x5 grid fits the step limit", () => {
    expect(gridPaths.trace(Array.from({ length: 5 }, () => Array(5).fill(1))).length).toBeLessThanOrEqual(500);
  });
  it("rejects bad input", () => {
    expect(gridPaths.parseInput("1 1; 1").ok).toBe(false);
    expect(gridPaths.parseInput("1 2").ok).toBe(false);
  });
});

describe("0/1 Knapsack trace vs reference (50 random inputs)", () => {
  const rand = rng(713);
  for (let idx = 0; idx < 50; idx++) {
    const n = 1 + Math.floor(rand() * 4);
    const wt = Array.from({ length: n }, () => 1 + Math.floor(rand() * 6));
    const val = Array.from({ length: n }, () => 1 + Math.floor(rand() * 20));
    const cap = 1 + Math.floor(rand() * 9);
    it(`input ${idx}: ${wt} | ${val} | ${cap}`, () => {
      const steps = knapsack.trace({ wt, val, cap });
      expectValidTrace(knapsack, steps);
      const ref = ksRef({ wt, val, cap });
      expect(fullOutput(steps)).toEqual([`best value = ${ref.best}`, ...ref.items.map((i) => `take item ${i}`)]);
      // the chosen items fit and add up to the best value
      expect(ref.items.reduce((s, i) => s + wt[i - 1], 0)).toBeLessThanOrEqual(cap);
      expect(ref.items.reduce((s, i) => s + val[i - 1], 0)).toBe(ref.best);
    });
  }
  it("worst case fits the step limit", () => {
    expect(knapsack.trace({ wt: [1, 1, 1, 1], val: [1, 2, 3, 4], cap: 9 }).length).toBeLessThanOrEqual(500);
  });
  it("rejects bad input", () => {
    expect(knapsack.parseInput("1 2 | 3 | 5").ok).toBe(false);
    expect(knapsack.parseInput("1 2 | 3 4").ok).toBe(false);
  });
});

describe("Coin Change trace vs reference (50 random inputs)", () => {
  const rand = rng(714);
  for (let idx = 0; idx < 50; idx++) {
    const pool = [1, 2, 3, 4, 5, 6, 7, 9, 10, 12].sort(() => rand() - 0.5);
    const coins = pool.slice(0, 1 + Math.floor(rand() * 4));
    const amount = 1 + Math.floor(rand() * 12);
    it(`input ${idx}: ${coins} | ${amount}`, () => {
      const steps = coinChange.trace({ coins, amount });
      expectValidTrace(coinChange, steps);
      expect(fullOutput(steps)).toEqual([`${ccRef({ coins, amount })}`]);
    });
  }
  it("worst case fits the step limit", () => {
    expect(coinChange.trace({ coins: [1, 2, 3, 4], amount: 12 }).length).toBeLessThanOrEqual(500);
  });
});

describe("LIS trace vs reference (50 random arrays)", () => {
  const rand = rng(715);
  for (let idx = 0; idx < 50; idx++) {
    const a = Array.from({ length: 1 + Math.floor(rand() * 8) }, () => Math.floor(rand() * 30) - 5);
    it(`input ${idx}: ${a}`, () => {
      const steps = lis.trace(a);
      expectValidTrace(lis, steps);
      expect(fullOutput(steps)).toEqual([`${lisRef(a)}`]);
    });
  }
});

describe("LCS trace vs reference (50 random word pairs)", () => {
  const rand = rng(716);
  for (let idx = 0; idx < 50; idx++) {
    const a = word(rand, 1 + Math.floor(rand() * 6));
    const b = word(rand, 1 + Math.floor(rand() * 6));
    it(`input ${idx}: ${a} | ${b}`, () => {
      const steps = lcs.trace({ a, b });
      expectValidTrace(lcs, steps);
      const ref = lcsRef({ a, b });
      expect(fullOutput(steps)).toEqual([`length = ${ref.length}`, `LCS = ${ref.lcs}`]);
      expect(ref.lcs.length).toBe(ref.length);
    });
  }
  it("worst case fits the step limit", () => {
    expect(lcs.trace({ a: "ABCDAB", b: "ABCDAB" }).length).toBeLessThanOrEqual(500);
    expect(lcs.trace({ a: "AAAAAA", b: "BBBBBB" }).length).toBeLessThanOrEqual(500);
  });
  it("rejects bad input", () => {
    expect(lcs.parseInput("ABCDEFG | AB").ok).toBe(false);
    expect(lcs.parseInput("AB").ok).toBe(false);
  });
});

describe("Edit Distance trace vs reference (50 random word pairs)", () => {
  const rand = rng(717);
  for (let idx = 0; idx < 50; idx++) {
    const a = word(rand, 1 + Math.floor(rand() * 5));
    const b = word(rand, 1 + Math.floor(rand() * 5));
    it(`input ${idx}: ${a} | ${b}`, () => {
      const steps = editDistance.trace({ a, b });
      expectValidTrace(editDistance, steps);
      expect(fullOutput(steps)).toEqual([`${edRef({ a, b })}`]);
    });
  }
  it("worst case fits the step limit", () => {
    expect(editDistance.trace({ a: "ABCDE", b: "VWXYZ" }).length).toBeLessThanOrEqual(500);
  });
});

describe("DP grids: dependency arrows point at real cells", () => {
  it("every dep is inside the table", () => {
    const all = [
      ...knapsack.trace({ wt: [1, 3, 4, 5], val: [1, 4, 5, 7], cap: 7 }),
      ...lcs.trace({ a: "ABCBD", b: "BDCAB" }),
      ...editDistance.trace({ a: "horse", b: "ros" }),
      ...gridPaths.trace([[1, 1], [1, 1]]),
    ];
    for (const s of all) {
      const v = s.visual as GridVisual;
      for (const d of v.deps ?? []) {
        expect(d.row).toBeGreaterThanOrEqual(0);
        expect(d.row).toBeLessThan(v.cells.length);
        expect(d.col).toBeGreaterThanOrEqual(0);
        expect(d.col).toBeLessThan(v.cells[0].length);
      }
    }
  });
});
