import { describe, expect, it } from "vitest";
import type { WCmd } from "../engine/cmdKit";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import type { HashVisual } from "../engine/types";
import { collisions, reference as probeRef } from "./collisions";
import { WORDS } from "./hashKit";
import { hashMap, reference as mapRef } from "./hashMap";
import { rehashing, reference as rehashRef } from "./rehashing";
import { hashSet, reference as setRef } from "./hashSet";
import { reference as twoSumRef, twoSum } from "./twoSum";

const mk = (name: string, ...args: (string | number)[]): WCmd => ({ name, args, text: [name, ...args].join(" ") });
const lastHash = (steps: { visual: unknown }[]) => steps[steps.length - 1].visual as HashVisual;
const pick = <T,>(rand: () => number, xs: T[]): T => xs[Math.floor(rand() * xs.length)];

function randomMapCmds(rand: () => number, withRemove: boolean): WCmd[] {
  const pool = WORDS.slice(0, 7);
  const n = 3 + Math.floor(rand() * 9);
  return Array.from({ length: n }, () => {
    const r = rand();
    const w = pick(rand, pool);
    return r < 0.55 ? mk("put", w, 1 + Math.floor(rand() * 9)) : r < 0.8 || !withRemove ? mk("get", w) : mk("remove", w);
  });
}

describe("HashMap trace vs reference (50 random command lists)", () => {
  const rand = rng(301);
  for (let idx = 0; idx < 50; idx++) {
    let cmds = randomMapCmds(rand, true);
    while (mapRef(cmds).error) cmds = cmds.slice(0, -1);
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = hashMap.trace(cmds);
      expectValidTrace(hashMap, steps);
      const ref = mapRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(lastHash(steps).tables[0].buckets.map((b) => b.map((e) => `${e.key}:${e.value}`))).toEqual(ref.chains);
    });
  }
  it("rejects bad input", () => {
    expect(hashMap.parseInput("put cat").ok).toBe(false);
    expect(hashMap.parseInput("put Cat 4").ok).toBe(false);
    expect(hashMap.parseInput("push cat 4").ok).toBe(false);
    expect(hashMap.parseInput("put a 1, put b 2, put c 3, put d 4, put e 5, put f 6, put g 7, put h 8, put i 9").ok).toBe(false);
  });
  it("longest case stays within the step limit", () => {
    const cmds = ["cat", "tac", "pig", "ape", "gnu", "dog", "owl"].map((w) => mk("put", w, 1)).concat(["gnu", "ape", "gnu", "dog"].map((w) => mk("get", w)));
    const steps = hashMap.trace(cmds);
    expect(steps.length).toBeLessThanOrEqual(500);
  });
});

describe("Collision Handling (linear probing) trace vs reference (50 random command lists)", () => {
  const rand = rng(302);
  for (let idx = 0; idx < 50; idx++) {
    let cmds = randomMapCmds(rand, false);
    while (probeRef(cmds).error) cmds = cmds.slice(0, -1);
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = collisions.trace(cmds);
      expectValidTrace(collisions, steps);
      const ref = probeRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      const v = lastHash(steps).tables[0];
      expect(v.buckets.map((b) => b[0]?.key ?? null)).toEqual(ref.keys);
      expect(v.buckets.map((b) => b[0]?.value ?? 0)).toEqual(ref.vals);
    });
  }
  it("rejects a seventh key", () => {
    expect(collisions.parseInput("put a 1, put b 2, put c 3, put d 4, put e 5, put f 6, put g 7").ok).toBe(false);
  });
});

describe("Rehashing trace vs reference (50 random word lists)", () => {
  const rand = rng(303);
  for (let idx = 0; idx < 50; idx++) {
    const pool = [...WORDS, "tac", "act", "god", "rat"];
    const n = 1 + Math.floor(rand() * 8);
    const keys: string[] = [];
    while (keys.length < n) {
      const w = pick(rand, pool);
      if (!keys.includes(w)) keys.push(w);
    }
    it(`input ${idx}: ${keys.join(", ")}`, () => {
      const steps = rehashing.trace(keys);
      expectValidTrace(rehashing, steps);
      const ref = rehashRef(keys);
      expect(fullOutput(steps)).toEqual(ref.out);
      const v = lastHash(steps);
      expect(v.tables).toHaveLength(1);
      expect(v.tables[0].buckets.map((b) => b.map((e) => e.key))).toEqual(ref.chains);
    });
  }
  it("rejects duplicates and long words", () => {
    expect(rehashing.parseInput("cat, cat").ok).toBe(false);
    expect(rehashing.parseInput("elephants").ok).toBe(false);
    expect(rehashing.parseInput("a b c d e f g h i").ok).toBe(false);
  });
});

describe("HashSet trace vs reference (50 random command lists)", () => {
  const rand = rng(304);
  for (let idx = 0; idx < 50; idx++) {
    const pool = ["cat", "tac", "pig", "dog", "owl", "bee", "ant"];
    const n = 3 + Math.floor(rand() * 9);
    let cmds = Array.from({ length: n }, () => {
      const r = rand();
      return mk(r < 0.5 ? "add" : r < 0.75 ? "contains" : "remove", pick(rand, pool));
    });
    while (setRef(cmds).error) cmds = cmds.slice(0, -1);
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = hashSet.trace(cmds);
      expectValidTrace(hashSet, steps);
      const ref = setRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(lastHash(steps).tables[0].buckets.map((b) => b.map((e) => e.key))).toEqual(ref.chains);
    });
  }
  it("rejects a seventh word", () => {
    expect(hashSet.parseInput("add a, add b, add c, add d, add e, add f, add g").ok).toBe(false);
  });
});

describe("Two Sum trace vs reference (50 random inputs)", () => {
  const rand = rng(305);
  for (let idx = 0; idx < 50; idx++) {
    const arr = Array.from({ length: 2 + Math.floor(rand() * 5) }, () => Math.floor(rand() * 21) - 8);
    const target = Math.floor(rand() * 21) - 6;
    it(`input ${idx}: ${arr.join(", ")} | ${target}`, () => {
      const steps = twoSum.trace({ arr, target });
      expectValidTrace(twoSum, steps);
      expect(fullOutput(steps)).toEqual(twoSumRef({ arr, target }).out);
    });
  }
  it("rejects bad input", () => {
    expect(twoSum.parseInput("1, 2, 3").ok).toBe(false);
    expect(twoSum.parseInput("1, 2, 3, 4, 5, 6, 7 | 9").ok).toBe(false);
  });
});
