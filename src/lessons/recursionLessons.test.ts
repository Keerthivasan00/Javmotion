import { describe, expect, it } from "vitest";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import type { CallsVisual } from "../engine/types";
import { recursion, refFact, refFib } from "./recursion";

describe("Recursion trace vs reference (50 random inputs)", () => {
  const rand = rng(701);
  for (let idx = 0; idx < 50; idx++) {
    const n = 1 + Math.floor(rand() * 6);
    const m = Math.floor(rand() * 7);
    it(`input ${idx}: fact ${n}, fib ${m}`, () => {
      const steps = recursion.trace({ n, m });
      expectValidTrace(recursion, steps);
      expect(fullOutput(steps)).toEqual([`fact(${n}) = ${refFact(n)}`, `fib(${m}) = ${refFib(m)}`]);
      // the stack is back to main at the end and every call pushed was popped
      const last = steps[steps.length - 1].visual as CallsVisual;
      expect(last.frames.map((f) => f.title)).toEqual(["main()"]);
      const ops = steps.flatMap((s) => s.ops);
      expect(ops.filter((o) => o.t === "push").length).toBe(ops.filter((o) => o.t === "pop").length + 1);
      expect(ops.some((o) => o.t === "return")).toBe(true);
    });
  }
  it("worst case stays within the step limit", () => {
    expect(recursion.trace({ n: 6, m: 6 }).length).toBeLessThanOrEqual(500);
  });
  it("rejects bad input", () => {
    expect(recursion.parseInput("7 | 3").ok).toBe(false);
    expect(recursion.parseInput("3").ok).toBe(false);
    expect(recursion.parseInput("3 | x").ok).toBe(false);
  });
});

import { divideConquer, reference as dcRef } from "./divideConquer";
import { permutations, reference as permRef } from "./permutations";
import { reference as subRef, subsets } from "./subsets";

describe("Divide & Conquer trace vs reference (50 random arrays)", () => {
  const rand = rng(702);
  for (let idx = 0; idx < 50; idx++) {
    const arr = Array.from({ length: 1 + Math.floor(rand() * 8) }, () => Math.floor(rand() * 60) - 20);
    it(`input ${idx}: ${arr.join(", ")}`, () => {
      const steps = divideConquer.trace(arr);
      expectValidTrace(divideConquer, steps);
      expect(fullOutput(steps)).toEqual([`max = ${dcRef(arr)}`]);
      // the tree has exactly 2n - 1 calls
      const tree = Math.max(...steps.map((s) => (s.visual as CallsVisual).tree.length));
      expect(tree).toBe(2 * arr.length - 1);
    });
  }
});

describe("Subsets trace vs reference (50 random arrays)", () => {
  const rand = rng(703);
  for (let idx = 0; idx < 50; idx++) {
    const arr = Array.from({ length: 1 + Math.floor(rand() * 4) }, () => Math.floor(rand() * 10));
    it(`input ${idx}: ${arr.join(", ")}`, () => {
      const steps = subsets.trace(arr);
      expectValidTrace(subsets, steps);
      const out = fullOutput(steps);
      expect(out).toEqual(subRef(arr));
      expect(out.length).toBe(2 ** arr.length);
    });
  }
  it("rejects bad input", () => {
    expect(subsets.parseInput("1, 2, 3, 4, 5").ok).toBe(false);
    expect(subsets.parseInput("12").ok).toBe(false);
  });
});

describe("Permutations trace vs reference (50 random arrays)", () => {
  const rand = rng(704);
  for (let idx = 0; idx < 50; idx++) {
    const len = 1 + Math.floor(rand() * 3);
    const arr: number[] = [];
    while (arr.length < len) {
      const v = Math.floor(rand() * 20);
      if (!arr.includes(v)) arr.push(v);
    }
    it(`input ${idx}: ${arr.join(", ")}`, () => {
      const steps = permutations.trace(arr);
      expectValidTrace(permutations, steps);
      const out = fullOutput(steps);
      expect(out).toEqual(permRef(arr));
      expect(new Set(out).size).toBe(out.length);
    });
  }
  it("rejects duplicates", () => {
    expect(permutations.parseInput("1, 1, 2").ok).toBe(false);
    expect(permutations.parseInput("1, 2, 3, 4").ok).toBe(false);
  });
});

import type { GridVisual } from "../engine/types";
import { nQueens, reference as nqRef } from "./nQueens";
import { ratMaze, reference as mazeRef } from "./ratMaze";

describe("N-Queens trace vs reference", () => {
  for (let n = 1; n <= 5; n++) {
    it(`n = ${n}`, () => {
      const steps = nQueens.trace(n);
      expectValidTrace(nQueens, steps);
      const ref = nqRef(n);
      expect(fullOutput(steps)).toEqual([ref ? `[${ref.join(", ")}]` : "no solution"]);
      const last = steps[steps.length - 1].visual as GridVisual;
      const queens = last.cells.flat().filter((c) => c.value === "♛").length;
      expect(queens).toBe(ref ? n : 0);
      // never two queens attack each other in any step
      for (const s of steps) {
        const g = (s.visual as GridVisual).cells;
        const qs: [number, number][] = [];
        g.forEach((row, r) => row.forEach((c, k) => c.value === "♛" && qs.push([r, k])));
        for (const [r1, c1] of qs) for (const [r2, c2] of qs) if (r1 !== r2) expect(c1 !== c2 && Math.abs(c1 - c2) !== Math.abs(r1 - r2)).toBe(true);
      }
    });
  }
  it("rejects bad input", () => {
    expect(nQueens.parseInput("0").ok).toBe(false);
    expect(nQueens.parseInput("6").ok).toBe(false);
  });
});

describe("Rat in a Maze trace vs reference (50 random mazes)", () => {
  const rand = rng(705);
  let accepted = 0;
  for (let idx = 0; idx < 50; idx++) {
    const R = 2 + Math.floor(rand() * 3);
    const C = 2 + Math.floor(rand() * 3);
    const maze = Array.from({ length: R }, () => Array.from({ length: C }, () => (rand() < 0.3 ? 0 : 1)));
    maze[0][0] = 1;
    maze[R - 1][C - 1] = 1;
    const text = maze.map((r) => r.join(" ")).join("; ");
    it(`maze ${idx}: ${text}`, () => {
      const parsed = ratMaze.parseInput(text);
      if (!parsed.ok) return; // too many steps for the animation limit
      accepted++;
      const steps = ratMaze.trace(parsed.value);
      expectValidTrace(ratMaze, steps);
      const ok = mazeRef(maze);
      expect(fullOutput(steps)).toEqual([ok ? "path found" : "no path"]);
      const last = steps[steps.length - 1].visual as GridVisual;
      const path = last.cells.flat().filter((c) => c.state === "done").length;
      if (ok) expect(path).toBeGreaterThanOrEqual(R + C - 1);
      else expect(path).toBe(0);
    });
  }
  it("most random mazes are accepted", () => expect(accepted).toBeGreaterThan(40));
  it("rejects bad mazes", () => {
    expect(ratMaze.parseInput("0 1; 1 1").ok).toBe(false);
    expect(ratMaze.parseInput("1 1; 1 0").ok).toBe(false);
    expect(ratMaze.parseInput("1 1; 1").ok).toBe(false);
    expect(ratMaze.parseInput("1 2; 1 1").ok).toBe(false);
  });
  it("a blocked 4x4 stays inside the limit or is rejected with a message", () => {
    const r = ratMaze.parseInput("1 1 1 1; 1 1 1 1; 1 1 1 0; 1 1 0 1");
    if (r.ok) expect(ratMaze.trace(r.value).length).toBeLessThanOrEqual(500);
    else expect(r.error).toMatch(/too many/i);
  });
});
