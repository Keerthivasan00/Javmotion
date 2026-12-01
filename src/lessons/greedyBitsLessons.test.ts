import { describe, expect, it } from "vitest";
import { toBits } from "../engine/bitsKit";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import { bitBasics, reference as bbRef } from "./bitBasics";
import { bitTricks, reference as btRef } from "./bitTricks";
import { huffmanCoding, reference as huffRef } from "./huffmanCoding";
import { intervalScheduling, reference as ivRef } from "./intervalScheduling";
import type { Interval } from "./mergeIntervals";

describe("Interval Scheduling trace vs reference (50 random inputs)", () => {
  const rand = rng(820);
  for (let idx = 0; idx < 50; idx++) {
    const len = 1 + Math.floor(rand() * 8);
    const ivs: Interval[] = Array.from({ length: len }, () => {
      const a = Math.floor(rand() * 20);
      return [a, a + 1 + Math.floor(rand() * 8)] as Interval;
    });
    it(`input ${idx}`, () => {
      const steps = intervalScheduling.trace(ivs);
      expectValidTrace(intervalScheduling, steps);
      const picked = ivRef(ivs);
      const list = `[${picked.map(([a, b]) => `[${a}, ${b}]`).join(", ")}]`;
      expect(fullOutput(steps)).toEqual([`count = ${picked.length} picked = ${list}`]);
    });
  }
});

describe("Huffman Coding trace vs reference (50 random inputs)", () => {
  const rand = rng(821);
  const alpha = "ABCDEF";
  for (let idx = 0; idx < 50; idx++) {
    const count = 2 + Math.floor(rand() * 5);
    const items = Array.from({ length: count }, (_, k) => ({ ch: alpha[k], freq: 1 + Math.floor(rand() * 40) }));
    it(`input ${idx}`, () => {
      const steps = huffmanCoding.trace(items);
      expectValidTrace(huffmanCoding, steps);
      const out = fullOutput(steps);
      expect(out).toEqual(huffRef(items));
      // Prefix-free check: no code is a prefix of another
      const codes = out.map((line) => line.split(": ")[1]);
      for (let i = 0; i < codes.length; i++) {
        for (let j = 0; j < codes.length; j++) {
          if (i !== j) expect(codes[j].startsWith(codes[i])).toBe(false);
        }
      }
    });
  }
});

describe("Bit Basics & Masks trace vs reference (50 random inputs)", () => {
  const rand = rng(822);
  for (let idx = 0; idx < 50; idx++) {
    const n = Math.floor(rand() * 256);
    const i = Math.floor(rand() * 8);
    it(`input ${idx}: n=${n}, i=${i}`, () => {
      const steps = bitBasics.trace({ n, i });
      expectValidTrace(bitBasics, steps);
      const r = bbRef({ n, i });
      expect(fullOutput(steps)).toEqual([`bit=${r.bit} set=${r.set} clear=${r.clear} toggle=${r.toggle}`]);
    });
  }
  it("toBits produces exact 8-bit MSB-first arrays", () => {
    expect(toBits(13)).toEqual([0, 0, 0, 0, 1, 1, 0, 1]);
    expect(toBits(0)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(toBits(255)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
  });
});

describe("Bit Tricks trace vs reference (50 random inputs)", () => {
  const rand = rng(823);
  for (let idx = 0; idx < 50; idx++) {
    const n = 1 + Math.floor(rand() * 255);
    it(`input ${idx}: n=${n}`, () => {
      const steps = bitTricks.trace(n);
      expectValidTrace(bitTricks, steps);
      const r = btRef(n);
      expect(fullOutput(steps)).toEqual([`odd=${r.isOdd} pow2=${r.isPow2} lowBit=${r.lowBit} ones=${r.ones}`]);
    });
  }
});
