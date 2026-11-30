import { describe, expect, it } from "vitest";
import type { Cmd } from "../engine/cmdKit";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import type { HeapVisual } from "../engine/types";
import { binaryHeap, reference as bhRef } from "./binaryHeap";
import { heapify, reference as hyRef } from "./heapify";
import { heapSort, reference as hsRef } from "./heapSort";
import { priorityQueue, reference as pqRef } from "./priorityQueue";
import { reference as tkRef, topK } from "./topK";
import { medianStream, reference as medRef } from "./medianStream";

export const lastHeap = (steps: { visual: unknown }[]) => steps[steps.length - 1].visual as HeapVisual;
export const heapValues = (v: HeapVisual, id: string) => {
  const p = v.parts.find((x) => x.id === id)!;
  return p.items.slice(0, p.size).map((i) => i.value);
};
const mk = (name: string, ...args: number[]): Cmd => ({ name, args, text: [name, ...args].join(" ") });

describe("Binary Heap trace vs reference (50 random command lists)", () => {
  const rand = rng(501);
  for (let idx = 0; idx < 50; idx++) {
    let cmds: Cmd[] = Array.from({ length: 3 + Math.floor(rand() * 9) }, () => {
      const r = rand();
      return r < 0.6 ? mk("insert", Math.floor(rand() * 40)) : r < 0.85 ? mk("extractMin") : mk("peek");
    });
    while (bhRef(cmds).error) cmds = cmds.slice(0, -1);
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = binaryHeap.trace(cmds);
      expectValidTrace(binaryHeap, steps);
      const ref = bhRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(heapValues(lastHeap(steps), "h")).toEqual(ref.heap);
    });
  }
  it("rejects bad input", () => {
    expect(binaryHeap.parseInput("insert").ok).toBe(false);
    expect(binaryHeap.parseInput("extractMax").ok).toBe(false);
    expect(binaryHeap.parseInput("insert 1, insert 2, insert 3, insert 4, insert 5, insert 6, insert 7, insert 8, insert 9, insert 10, insert 11").ok).toBe(false);
  });
  it("worst case stays within the step limit", () => {
    const cmds = [...[9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((v) => mk("insert", v)), mk("extractMin"), mk("extractMin")];
    expect(binaryHeap.trace(cmds).length).toBeLessThanOrEqual(500);
  });
});

describe("Heapify trace vs reference (50 random arrays)", () => {
  const rand = rng(502);
  for (let idx = 0; idx < 50; idx++) {
    const arr = Array.from({ length: 1 + Math.floor(rand() * 10) }, () => Math.floor(rand() * 40) - 10);
    it(`input ${idx}: ${arr.join(",")}`, () => {
      const steps = heapify.trace(arr);
      expectValidTrace(heapify, steps);
      const ref = hyRef(arr);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(heapValues(lastHeap(steps), "h")).toEqual(ref.heap);
    });
  }
  it("rejects bad input", () => {
    expect(heapify.parseInput("").ok).toBe(false);
    expect(heapify.parseInput("1,2,3,4,5,6,7,8,9,10,11").ok).toBe(false);
  });
});

describe("Heap Sort trace vs reference (50 random arrays)", () => {
  const rand = rng(503);
  for (let idx = 0; idx < 50; idx++) {
    const arr = Array.from({ length: 1 + Math.floor(rand() * 9) }, () => Math.floor(rand() * 40) - 10);
    it(`input ${idx}: ${arr.join(",")}`, () => {
      const steps = heapSort.trace(arr);
      expectValidTrace(heapSort, steps);
      const ref = hsRef(arr);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(ref.sorted).toEqual([...arr].sort((a, b) => a - b));
      const v = lastHeap(steps).parts[0];
      expect(v.items.map((i) => i.value)).toEqual(ref.sorted);
    });
  }
  it("longest inputs stay within the step limit", () => {
    for (const arr of [[1, 2, 3, 4, 5, 6, 7, 8, 9], [9, 8, 7, 6, 5, 4, 3, 2, 1], [1, 9, 2, 8, 3, 7, 4, 6, 5], [5, 5, 5, 5, 5, 5, 5, 5, 5]]) expect(heapSort.trace(arr).length).toBeLessThanOrEqual(500);
    expect(heapify.trace([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]).length).toBeLessThanOrEqual(500);
  });
});

describe("PriorityQueue trace vs reference (50 random command lists)", () => {
  const rand = rng(504);
  for (let idx = 0; idx < 50; idx++) {
    let cmds: Cmd[] = Array.from({ length: 3 + Math.floor(rand() * 9) }, () => {
      const r = rand();
      return r < 0.6 ? mk("offer", Math.floor(rand() * 20) - 5) : r < 0.85 ? mk("poll") : mk("peek");
    });
    while (pqRef(cmds).error) cmds = cmds.slice(0, -1);
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = priorityQueue.trace(cmds);
      expectValidTrace(priorityQueue, steps);
      const ref = pqRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(heapValues(lastHeap(steps), "h")).toEqual(ref.heap);
    });
  }
  it("rejects bad input", () => {
    expect(priorityQueue.parseInput("offer").ok).toBe(false);
    expect(priorityQueue.parseInput("add 3").ok).toBe(false);
  });
  it("worst case stays within the step limit", () => {
    const cmds = [...[9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((v) => mk("offer", v)), mk("poll"), mk("poll")];
    expect(priorityQueue.trace(cmds).length).toBeLessThanOrEqual(500);
  });
});

describe("Top-K trace vs reference (50 random inputs)", () => {
  const rand = rng(505);
  for (let idx = 0; idx < 50; idx++) {
    const arr = Array.from({ length: 2 + Math.floor(rand() * 8) }, () => Math.floor(rand() * 30) - 5);
    const target = 1 + Math.floor(rand() * Math.min(5, arr.length));
    it(`input ${idx}: ${arr.join(",")} | ${target}`, () => {
      const steps = topK.trace({ arr, target });
      expectValidTrace(topK, steps);
      const ref = tkRef({ arr, target });
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(heapValues(lastHeap(steps), "h")).toEqual(ref.heap);
      expect([...heapValues(lastHeap(steps), "h")].sort((a, b) => b - a)).toEqual([...arr].sort((a, b) => b - a).slice(0, target));
    });
  }
  it("rejects bad input", () => {
    expect(topK.parseInput("1, 2, 3").ok).toBe(false);
    expect(topK.parseInput("1, 2, 3 | 0").ok).toBe(false);
    expect(topK.parseInput("1, 2, 3 | 4").ok).toBe(false);
    expect(topK.parseInput("1, 2, 3, 4, 5, 6, 7 | 6").ok).toBe(false);
  });
  it("longest input stays within the step limit", () => {
    expect(topK.trace({ arr: [1, 2, 3, 4, 5, 6, 7, 8, 9], target: 5 }).length).toBeLessThanOrEqual(500);
  });
});

describe("Median of Stream trace vs reference (50 random streams)", () => {
  const rand = rng(506);
  for (let idx = 0; idx < 50; idx++) {
    const arr = Array.from({ length: 1 + Math.floor(rand() * 8) }, () => Math.floor(rand() * 40) - 10);
    it(`input ${idx}: ${arr.join(",")}`, () => {
      const steps = medianStream.trace(arr);
      expectValidTrace(medianStream, steps);
      expect(fullOutput(steps)).toEqual(medRef(arr).out);
      const v = lastHeap(steps);
      const [lo, hi] = [heapValues(v, "lo"), heapValues(v, "hi")];
      expect(lo.length - hi.length).toBeGreaterThanOrEqual(0);
      expect(lo.length - hi.length).toBeLessThanOrEqual(1);
      if (lo.length && hi.length) expect(Math.max(...lo)).toBeLessThanOrEqual(Math.min(...hi));
    });
  }
  it("longest streams stay within the step limit", () => {
    for (const arr of [[1, 2, 3, 4, 5, 6, 7, 8], [8, 7, 6, 5, 4, 3, 2, 1], [4, 4, 4, 4, 4, 4, 4, 4], [1, 8, 2, 7, 3, 6, 4, 5]]) expect(medianStream.trace(arr).length).toBeLessThanOrEqual(500);
  });
  it("rejects bad input", () => {
    expect(medianStream.parseInput("").ok).toBe(false);
    expect(medianStream.parseInput("1,2,3,4,5,6,7,8,9").ok).toBe(false);
  });
});
