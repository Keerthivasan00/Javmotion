import { describe, expect, it } from "vitest";
import type { Cmd } from "../engine/cmdKit";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, fiftyArrays, rng } from "../engine/testkit";
import type { QueueVisual, StackVisual } from "../engine/types";
import { balancedBrackets, reference as bracketsRef } from "./balancedBrackets";
import { circularQueue, reference as ringRef } from "./circularQueue";
import { deque, reference as dequeRef } from "./deque";
import { monotonicQueue, reference as mqRef } from "./monotonicQueue";
import { monotonicStack, reference as msRef } from "./monotonicStack";
import { queue, reference as seqRef, stack } from "./stackQueue";

const mk = (name: string, args: number[]): Cmd => ({ name, args, text: [name, ...args].join(" ") });

function randomCmds(rand: () => number, kind: "stack" | "queue" | "deque" | "ring"): Cmd[] {
  const n = 3 + Math.floor(rand() * 9);
  const cmds: Cmd[] = [];
  for (let k = 0; k < n; k++) {
    const v = Math.floor(rand() * 90) + 1;
    const r = rand();
    if (kind === "stack") cmds.push(r < 0.5 ? mk("push", [v]) : r < 0.8 ? mk("pop", []) : mk("peek", []));
    else if (kind === "queue") cmds.push(r < 0.5 ? mk("enqueue", [v]) : r < 0.8 ? mk("dequeue", []) : mk("peek", []));
    else if (kind === "ring") cmds.push(r < 0.55 ? mk("enqueue", [v]) : mk("dequeue", []));
    else cmds.push(r < 0.25 ? mk("addFirst", [v]) : r < 0.5 ? mk("addLast", [v]) : r < 0.75 ? mk("removeFirst", []) : mk("removeLast", []));
  }
  return cmds;
}

const last = <T>(steps: { visual: unknown }[]) => steps[steps.length - 1].visual as T;

describe("stack trace vs reference (50 random command lists)", () => {
  const rand = rng(11);
  for (let idx = 0; idx < 50; idx++) {
    let cmds = randomCmds(rand, "stack");
    while (seqRef("stack", cmds).error) cmds = cmds.slice(0, -1);
    if (!cmds.length) cmds = [mk("push", [1])];
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = stack.trace(cmds);
      expectValidTrace(stack, steps);
      const ref = seqRef("stack", cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(last<StackVisual>(steps).items.map((i) => i.value)).toEqual(ref.items); // bottom → top
    });
  }
  it("rejects bad input", () => {
    expect(stack.parseInput("push").ok).toBe(false);
    expect(stack.parseInput("enqueue 3").ok).toBe(false);
    expect(stack.parseInput("push 1, push 2, push 3, push 4, push 5, push 6, push 7").ok).toBe(false);
  });
});

describe("queue trace vs reference (50 random command lists)", () => {
  const rand = rng(12);
  for (let idx = 0; idx < 50; idx++) {
    let cmds = randomCmds(rand, "queue");
    while (seqRef("queue", cmds).error) cmds = cmds.slice(0, -1);
    if (!cmds.length) cmds = [mk("enqueue", [1])];
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = queue.trace(cmds);
      expectValidTrace(queue, steps);
      const ref = seqRef("queue", cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(last<QueueVisual>(steps).items.map((i) => i.value)).toEqual(ref.items); // front → rear
    });
  }
});

describe("deque trace vs reference (50 random command lists)", () => {
  const rand = rng(13);
  for (let idx = 0; idx < 50; idx++) {
    let cmds = randomCmds(rand, "deque");
    while (dequeRef(cmds).error) cmds = cmds.slice(0, -1);
    if (!cmds.length) cmds = [mk("addFirst", [1])];
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = deque.trace(cmds);
      expectValidTrace(deque, steps);
      const ref = dequeRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(last<QueueVisual>(steps).items.map((i) => i.value)).toEqual(ref.items);
    });
  }
});

describe("circular queue trace vs reference (50 random command lists)", () => {
  const rand = rng(14);
  for (let idx = 0; idx < 50; idx++) {
    const cmds = randomCmds(rand, "ring");
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = circularQueue.trace(cmds);
      expectValidTrace(circularQueue, steps);
      const ref = ringRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      const ring = last<QueueVisual>(steps).ring!;
      expect(ring.front).toBe(ref.front);
      expect(ring.size).toBe(ref.size);
      ring.slots.forEach((slot, k) => expect(slot ? slot.value : 0).toBe(ref.data[k]));
      // live elements are exactly the `size` slots starting at front
      const live = ring.slots.filter((s) => s && s.state !== "ruled").length;
      expect(live).toBe(ref.size);
      if (ref.size > 0) expect(ring.rear).toBe((ref.front + ref.size - 1) % 5);
    });
  }
});

describe("balanced brackets trace vs reference (50 random strings)", () => {
  const rand = rng(15);
  const open = "([{";
  const close = ")]}";
  const strings: string[] = [];
  for (let k = 0; k < 50; k++) {
    const len = 1 + Math.floor(rand() * 12);
    let s = "";
    if (k % 2 === 0) {
      // mostly valid: build a nested string, then maybe corrupt one character
      const stack: number[] = [];
      while (s.length < len) {
        if (stack.length && (rand() < 0.5 || s.length + stack.length >= len)) s += close[stack.pop()!];
        else {
          const t = Math.floor(rand() * 3);
          stack.push(t);
          s += open[t];
        }
      }
      if (rand() < 0.4) s = s.slice(0, -1);
    } else for (let j = 0; j < len; j++) s += (open + close)[Math.floor(rand() * 6)];
    strings.push(s.length ? s : "()");
  }
  strings.forEach((s, idx) =>
    it(`input ${idx}: ${s}`, () => {
      const steps = balancedBrackets.trace(s);
      expectValidTrace(balancedBrackets, steps);
      expect(fullOutput(steps)).toEqual([`${s}${bracketsRef(s) ? " is balanced" : " is NOT balanced"}`]);
    }),
  );
  it("validates characters", () => {
    expect(balancedBrackets.parseInput("(a)").ok).toBe(false);
    expect(balancedBrackets.parseInput("").ok).toBe(false);
    expect(balancedBrackets.parseInput("{[()]}").ok).toBe(true);
  });
});

describe("monotonic stack trace vs reference (50 random arrays)", () => {
  fiftyArrays(41).forEach((arr0, idx) => {
    const arr = arr0.slice(0, 8);
    it(`input ${idx}: [${arr}]`, () => {
      const steps = monotonicStack.trace(arr);
      expectValidTrace(monotonicStack, steps);
      expect(fullOutput(steps)).toEqual([`[${msRef(arr).join(", ")}]`]);
      // the stack never breaks its rule: values strictly decrease from bottom to top... or stay (equal values) – never increase
      for (const s of steps) {
        const v = s.visual as StackVisual;
        if (s.line === "push") for (let k = 1; k < v.items.length; k++) expect(Number(v.items[k].value)).toBeLessThanOrEqual(Number(v.items[k - 1].value));
      }
    });
  });
});

describe("monotonic queue trace vs reference (50 random arrays)", () => {
  const rand = rng(16);
  fiftyArrays(43).forEach((arr0, idx) => {
    const arr = arr0.slice(0, 9);
    const k = 1 + Math.floor(rand() * arr.length);
    it(`input ${idx}: [${arr}] | ${k}`, () => {
      const steps = monotonicQueue.trace({ arr, k });
      expectValidTrace(monotonicQueue, steps);
      expect(fullOutput(steps)).toEqual([`[${mqRef({ arr, k }).join(", ")}]`]);
      for (const s of steps) {
        const v = s.visual as QueueVisual;
        if (s.line === "offer") for (let p = 1; p < v.items.length; p++) expect(Number(v.items[p].value)).toBeLessThan(Number(v.items[p - 1].value));
      }
    });
  });
  it("validates k", () => {
    expect(monotonicQueue.parseInput("1, 2, 3 | 4").ok).toBe(false);
    expect(monotonicQueue.parseInput("1, 2, 3 | 0").ok).toBe(false);
    expect(monotonicQueue.parseInput("1, 2, 3 | 3").ok).toBe(true);
  });
});
