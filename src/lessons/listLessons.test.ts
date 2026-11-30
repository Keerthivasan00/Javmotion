import { describe, expect, it } from "vitest";
import type { Cmd } from "../engine/cmdKit";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import type { LinkedListVisual } from "../engine/types";
import { fastSlow } from "./fastSlow";
import { lruCache, reference as lruRef } from "./lruCache";
import { mergeLists } from "./mergeLists";
import { reverseList } from "./reverseList";
import { doublyLinkedList, reference as doublyRef } from "./doublyLinkedList";
import { reference, singlyLinkedList } from "./singlyLinkedList";

const lastList = (steps: { visual: unknown }[]) => steps[steps.length - 1].visual as LinkedListVisual;

/** Follow `next` from the node a tag points at and return the values. */
const valuesFrom = (v: LinkedListVisual, tag: string): (number | string)[] => {
  const out: (number | string)[] = [];
  let cur: string | null = v.tags[tag] ?? null;
  if (cur?.startsWith("null:")) cur = null;
  const seen = new Set<string>();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const n = v.nodes.find((x) => x.id === cur)!;
    out.push(n.value);
    cur = n.next;
  }
  return out;
};

function randomSinglyCommands(rand: () => number): Cmd[] {
  const cmds: Cmd[] = [];
  let size = 0;
  const n = 3 + Math.floor(rand() * 6);
  const mk = (name: string, args: number[]): Cmd => ({ name, args, text: [name, ...args].join(" ") });
  for (let k = 0; k < n; k++) {
    const val = Math.floor(rand() * 9) + 1;
    const r = rand();
    if (r < 0.2 && size < 7) (cmds.push(mk("addFirst", [val])), size++);
    else if (r < 0.45 && size < 7) (cmds.push(mk("addLast", [val])), size++);
    else if (r < 0.6 && size < 7) (cmds.push(mk("insert", [Math.floor(rand() * (size + 1)), val])), size++);
    else if (r < 0.8) cmds.push(mk("delete", [val]));
    else cmds.push(mk("search", [val]));
    const ref = reference(cmds);
    if (ref.error) cmds.pop();
    else size = ref.out[ref.out.length - 1] === "null" ? 0 : ref.out[ref.out.length - 1].split(" -> ").length - 1;
  }
  return cmds.length ? cmds : [mk("addLast", [1])];
}

describe("singly linked list trace vs reference (50 random command lists)", () => {
  const rand = rng(101);
  for (let idx = 0; idx < 50; idx++) {
    const cmds = randomSinglyCommands(rand);
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = singlyLinkedList.trace(cmds);
      expectValidTrace(singlyLinkedList, steps);
      const ref = reference(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      const text = ref.out[ref.out.length - 1];
      const expected = text === "null" ? [] : text.split(" -> ").slice(0, -1).map(Number);
      expect(valuesFrom(lastList(steps), "head")).toEqual(expected);
      // the drawing holds exactly the nodes of the list (garbage was removed)
      expect(lastList(steps).nodes).toHaveLength(expected.length);
    });
  }
  it("rejects bad commands", () => {
    expect(singlyLinkedList.parseInput("fly 3").ok).toBe(false);
    expect(singlyLinkedList.parseInput("insert 5 1").ok).toBe(false);
    expect(singlyLinkedList.parseInput("addLast").ok).toBe(false);
    expect(singlyLinkedList.parseInput("addLast 1, addLast 2, addLast 3, addLast 4, addLast 5, addLast 6, addLast 7, addLast 8").ok).toBe(false);
  });
});

describe("doubly linked list trace vs reference (50 random command lists)", () => {
  const rand = rng(202);
  const mk = (name: string, args: number[]): Cmd => ({ name, args, text: [name, ...args].join(" ") });
  for (let idx = 0; idx < 50; idx++) {
    const cmds: Cmd[] = [];
    const n = 3 + Math.floor(rand() * 7);
    for (let k = 0; k < n; k++) {
      const val = 1 + Math.floor(rand() * 9);
      const r = rand();
      cmds.push(r < 0.25 ? mk("addFirst", [val]) : r < 0.5 ? mk("addLast", [val]) : r < 0.8 ? mk("delete", [val]) : mk("removeLast", []));
      if (doublyRef(cmds).error) cmds.pop();
    }
    if (!cmds.length) cmds.push(mk("addLast", [1]));
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = doublyLinkedList.trace(cmds);
      expectValidTrace(doublyLinkedList, steps);
      const ref = doublyRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      const v = lastList(steps);
      expect(valuesFrom(v, "head")).toEqual(ref.list);
      // every node's prev is the node whose next it is (the two directions agree)
      for (const node of v.nodes) {
        if (node.next !== null) expect(v.nodes.find((x) => x.id === node.next)!.prev).toBe(node.id);
        else expect(v.tags.tail).toBe(node.id);
        if (node.prev === null) expect(v.tags.head).toBe(node.id);
      }
      expect(v.nodes).toHaveLength(ref.list.length);
    });
  }
});

describe("fast & slow pointers trace vs reference (50 random lists)", () => {
  const rand = rng(303);
  for (let idx = 0; idx < 50; idx++) {
    const len = 1 + Math.floor(rand() * 8);
    const vals = Array.from({ length: len }, () => 1 + Math.floor(rand() * 40));
    const pos = Math.floor(rand() * (len + 1)) - 1;
    it(`input ${idx}: [${vals}] | ${pos}`, () => {
      const steps = fastSlow.trace({ vals, pos });
      expectValidTrace(fastSlow, steps);
      // brute force: follow next with a visited set
      const next = (k: number) => (k + 1 < len ? k + 1 : pos >= 0 ? pos : -1);
      const seen = new Set<number>();
      let k = 0;
      let start = -1;
      while (k !== -1) {
        if (seen.has(k)) {
          start = k;
          break;
        }
        seen.add(k);
        k = next(k);
      }
      expect(fullOutput(steps)).toEqual([start === -1 ? "No cycle" : `Cycle starts at the node holding ${vals[start]}`]);
      expect(start).toBe(pos >= 0 ? pos : -1);
    });
  }
  it("validates the cycle index", () => {
    expect(fastSlow.parseInput("1, 2, 3 | 3").ok).toBe(false);
    expect(fastSlow.parseInput("1, 2, 3 | -1").ok).toBe(true);
    expect(fastSlow.parseInput("1, 2, 3").ok).toBe(false);
  });
});

describe("reverse a list trace vs reference (50 random lists)", () => {
  const rand = rng(404);
  for (let idx = 0; idx < 50; idx++) {
    const len = 1 + Math.floor(rand() * 7);
    const vals = Array.from({ length: len }, () => Math.floor(rand() * 30));
    it(`input ${idx}: [${vals}]`, () => {
      const steps = reverseList.trace(vals);
      expectValidTrace(reverseList, steps);
      const out = fullOutput(steps);
      expect(out).toEqual([`before: ${[...vals, "null"].join(" -> ")}`, `after:  ${[...[...vals].reverse(), "null"].join(" -> ")}`]);
      expect(valuesFrom(lastList(steps), "reversed")).toEqual([...vals].reverse());
      // one arrow flip per node
      expect(steps.filter((s) => s.line === "flip")).toHaveLength(len);
    });
  }
});

describe("merge sorted lists trace vs reference (50 random pairs)", () => {
  const rand = rng(505);
  for (let idx = 0; idx < 50; idx++) {
    const mkList = () => Array.from({ length: 1 + Math.floor(rand() * 4) }, () => Math.floor(rand() * 12)).sort((x, y) => x - y);
    const a = mkList();
    const b = mkList();
    it(`input ${idx}: [${a}] | [${b}]`, () => {
      const steps = mergeLists.trace({ a, b });
      expectValidTrace(mergeLists, steps);
      const sorted = [...a, ...b].sort((x, y) => x - y);
      expect(fullOutput(steps)).toEqual([[...sorted, "null"].join(" -> ")]);
      const v = lastList(steps);
      expect(valuesFrom(v, "merged")).toEqual(sorted);
      expect(v.nodes).toHaveLength(a.length + b.length);
      // every node ended up in the merged row
      expect(v.nodes.every((n) => n.lane === "m")).toBe(true);
    });
  }
  it("rejects unsorted lists", () => {
    expect(mergeLists.parseInput("3, 1 | 2").ok).toBe(false);
    expect(mergeLists.parseInput("1, 2 | 3, 4").ok).toBe(true);
    expect(mergeLists.parseInput("1, 2").ok).toBe(false);
  });
});

describe("LRU cache trace vs reference (50 random command lists)", () => {
  const rand = rng(606);
  for (let idx = 0; idx < 50; idx++) {
    const n = 3 + Math.floor(rand() * 7);
    const cmds: Cmd[] = Array.from({ length: n }, () => {
      const key = 1 + Math.floor(rand() * 5);
      return rand() < 0.55 ? { name: "put", args: [key, 10 * key + Math.floor(rand() * 9)], text: "" } : { name: "get", args: [key], text: "" };
    }).map((c) => ({ ...c, text: [c.name, ...c.args].join(" ") }));
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = lruCache.trace(cmds);
      expectValidTrace(lruCache, steps);
      const ref = lruRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      const v = lastList(steps);
      // walking the list from HEAD gives the reference order, and the HashMap agrees with the list
      const vals = valuesFrom(v, "n").length; // no stray tags left
      expect(vals).toBe(0);
      const walked: string[] = [];
      let cur = v.nodes.find((x) => x.value === "HEAD")!.next;
      while (cur && cur !== v.nodes.find((x) => x.value === "TAIL")!.id) {
        const nd = v.nodes.find((x) => x.id === cur)!;
        walked.push(String(nd.value));
        cur = nd.next;
      }
      expect(walked).toEqual(ref.order.map(([k, val]) => `${k}:${val}`));
      expect(v.map!.entries.map((e) => e.key).sort()).toEqual(ref.order.map(([k]) => String(k)).sort());
      expect(v.nodes).toHaveLength(ref.order.length + 2);
    });
  }
});
