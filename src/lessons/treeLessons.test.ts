import { describe, expect, it } from "vitest";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import type { TreeVisual } from "../engine/types";
import { binaryTree, reference as btRef } from "./binaryTree";
import type { Cmd } from "../engine/cmdKit";
import { refShape } from "./bstKit";
import { bst, reference as bstRef } from "./bst";
import { treeShape } from "./treeKit";
import { bstDelete, reference as delRef } from "./bstDelete";
import { lca, reference as lcaRef } from "./lca";
import { avl, reference as avlRef, refShapeA } from "./avl";
import type { WCmd } from "../engine/cmdKit";
import { reference as trieRef, trie } from "./trie";
import { reference as segRef, segmentTree } from "./segmentTree";
import type { Level } from "./treeKit";
import { reference as travRef, traversals, type Mode } from "./traversals";

/** A random level-order tree: each position under a real node is real with probability p. */
export function randomLevel(rand: () => number, maxNodes: number, lo = 1, hi = 40, unique = false): Level {
  const a: Level = [lo + Math.floor(rand() * (hi - lo + 1))];
  let count = 1;
  const used = new Set<number>(a as number[]);
  const target = 1 + Math.floor(rand() * maxNodes);
  for (let k = 1; k < 15 && count < target; k++) {
    if (a[(k - 1) >> 1] === null) {
      a.push(null);
      continue;
    }
    if (rand() < 0.72) {
      let v = lo + Math.floor(rand() * (hi - lo + 1));
      if (unique) while (used.has(v)) v = lo + Math.floor(rand() * (hi - lo + 1));
      used.add(v);
      a.push(v);
      count++;
    } else a.push(null);
  }
  while (a.length && a[a.length - 1] === null) a.pop();
  return a;
}

export const lastTree = (steps: { visual: unknown }[]) => steps[steps.length - 1].visual as TreeVisual;

describe("Binary Tree trace vs reference (50 random trees)", () => {
  const rand = rng(401);
  for (let idx = 0; idx < 50; idx++) {
    const a = randomLevel(rand, 9);
    it(`input ${idx}: ${a.join(",")}`, () => {
      const steps = binaryTree.trace(a);
      expectValidTrace(binaryTree, steps);
      expect(fullOutput(steps)).toEqual(btRef(a).out);
      expect(lastTree(steps).nodes.length).toBe(a.filter((v) => v !== null).length);
    });
  }
  it("rejects bad input", () => {
    expect(binaryTree.parseInput("").ok).toBe(false);
    expect(binaryTree.parseInput("null, 1").ok).toBe(false);
    expect(binaryTree.parseInput("1, null, null, 4").ok).toBe(false); // 4 hangs under a null
    expect(binaryTree.parseInput("1, x").ok).toBe(false);
    expect(binaryTree.parseInput("1,2,3,4,5,6,7,8,9,10").ok).toBe(false);
  });
});

describe("Tree Traversals trace vs reference (50 random trees, every order)", () => {
  const rand = rng(402);
  const modes: Mode[] = ["inorder", "preorder", "postorder", "levelorder"];
  for (let idx = 0; idx < 50; idx++) {
    const a = randomLevel(rand, 9);
    const mode = modes[idx % 4];
    it(`input ${idx}: ${a.join(",")} | ${mode}`, () => {
      const steps = traversals.trace({ a, mode });
      expectValidTrace(traversals, steps);
      const ref = travRef({ a, mode });
      expect(fullOutput(steps)).toEqual(ref.out);
      // visit-order badges: the k-th visited node carries the number k
      const v = lastTree(steps);
      expect(v.nodes.map((n) => n.order).sort((x, y) => x! - y!)).toEqual(ref.order.map((_, k) => k + 1));
      expect([...v.nodes].sort((x, y) => x.order! - y.order!).map((n) => n.value)).toEqual(ref.order);
    });
  }
  it("rejects bad input", () => {
    expect(traversals.parseInput("1, 2, 3").ok).toBe(false);
    expect(traversals.parseInput("1, 2, 3 | sideways").ok).toBe(false);
    expect(traversals.parseInput("1, 2, 3 | level-order").ok).toBe(true);
  });
});

const mkc = (name: string, ...args: number[]): Cmd => ({ name, args, text: [name, ...args].join(" ") });

describe("BST trace vs reference (50 random command lists)", () => {
  const rand = rng(403);
  for (let idx = 0; idx < 50; idx++) {
    let cmds: Cmd[] = Array.from({ length: 3 + Math.floor(rand() * 8) }, () => (rand() < 0.7 ? mkc("insert", 1 + Math.floor(rand() * 30)) : mkc("search", 1 + Math.floor(rand() * 30))));
    while (bstRef(cmds).count > 9) cmds = cmds.slice(0, -1);
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = bst.trace(cmds);
      expectValidTrace(bst, steps);
      const ref = bstRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(treeShape(lastTree(steps))).toEqual(refShape(ref.root));
    });
  }
  it("worst case (sorted inserts + searches) stays within the step limit", () => {
    const cmds = [...[10, 20, 30, 40, 50, 60, 70, 80, 90].map((v) => mkc("insert", v))].slice(0, 10);
    expect(bst.trace(cmds).length).toBeLessThanOrEqual(500);
    expect(bst.trace([...cmds.slice(0, 9)]).length).toBeLessThanOrEqual(500);
  });
  it("rejects bad input", () => {
    expect(bst.parseInput("insert").ok).toBe(false);
    expect(bst.parseInput("delete 3").ok).toBe(false);
    expect(bst.parseInput("insert 1, insert 2, insert 3, insert 4, insert 5, insert 6, insert 7, insert 8, insert 9, insert 10").ok).toBe(false);
  });
});

describe("BST Deletion trace vs reference (50 random trees and delete lists)", () => {
  const rand = rng(404);
  for (let idx = 0; idx < 50; idx++) {
    const vals: number[] = [];
    const n = 3 + Math.floor(rand() * 7);
    while (vals.length < n) {
      const v = 1 + Math.floor(rand() * 40);
      if (!vals.includes(v)) vals.push(v);
    }
    const dels = Array.from({ length: 1 + Math.floor(rand() * 5) }, () => (rand() < 0.8 ? vals[Math.floor(rand() * vals.length)] : 1 + Math.floor(rand() * 40)));
    it(`input ${idx}: ${vals.join(",")} | ${dels.join(",")}`, () => {
      const steps = bstDelete.trace({ vals, dels });
      expectValidTrace(bstDelete, steps);
      const ref = delRef({ vals, dels });
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(treeShape(lastTree(steps))).toEqual(refShape(ref.root));
    });
  }
  it("rejects bad input", () => {
    expect(bstDelete.parseInput("1, 2, 3").ok).toBe(false);
    expect(bstDelete.parseInput("1, 1 | delete 1").ok).toBe(false);
    expect(bstDelete.parseInput("1, 2 | remove 1").ok).toBe(false);
  });
});

describe("Lowest Common Ancestor trace vs reference (50 random trees)", () => {
  const rand = rng(405);
  let idx = 0;
  while (idx < 50) {
    const a = randomLevel(rand, 9, 1, 60, true);
    const vals = a.filter((v): v is number => v !== null);
    if (vals.length < 2) continue;
    const p = vals[Math.floor(rand() * vals.length)];
    let q = vals[Math.floor(rand() * vals.length)];
    while (q === p) q = vals[Math.floor(rand() * vals.length)];
    const k = idx++;
    it(`input ${k}: ${a.join(",")} | ${p}, ${q}`, () => {
      const steps = lca.trace({ a, p, q });
      expectValidTrace(lca, steps);
      expect(fullOutput(steps)).toEqual(lcaRef({ a, p, q }).out);
    });
  }
  it("rejects bad input", () => {
    expect(lca.parseInput("1, 2, 3 | 2, 2").ok).toBe(false);
    expect(lca.parseInput("1, 2, 3 | 2, 9").ok).toBe(false);
    expect(lca.parseInput("1, 2, 2 | 1, 2").ok).toBe(false);
    expect(lca.parseInput("1, 2, 3").ok).toBe(false);
  });
});

describe("AVL Tree trace vs reference (50 random insert lists)", () => {
  const rand = rng(406);
  for (let idx = 0; idx < 50; idx++) {
    const vals = Array.from({ length: 2 + Math.floor(rand() * 7) }, () => 1 + Math.floor(rand() * 30));
    it(`input ${idx}: ${vals.join(",")}`, () => {
      const steps = avl.trace(vals);
      expectValidTrace(avl, steps);
      const ref = avlRef(vals);
      expect(fullOutput(steps)).toEqual(ref.out);
      expect(treeShape(lastTree(steps))).toEqual(refShapeA(ref.root));
      // the picture is balanced after the last insert: every balance factor is -1, 0 or +1
      for (const n of lastTree(steps).nodes) expect(["b=-1", "b=0", "b=+1"]).toContain(n.sub);
    });
  }
  it("sorted inserts (many rotations) stay within the step limit", () => {
    expect(avl.trace([1, 2, 3, 4, 5, 6, 7, 8]).length).toBeLessThanOrEqual(500);
    expect(avl.trace([8, 1, 7, 2, 6, 3, 5, 4]).length).toBeLessThanOrEqual(500);
  });
  it("rejects bad input", () => {
    expect(avl.parseInput("").ok).toBe(false);
    expect(avl.parseInput("1,2,3,4,5,6,7,8,9").ok).toBe(false);
  });
});

describe("Trie trace vs reference (50 random command lists)", () => {
  const rand = rng(407);
  const letters = "abcd";
  const word = () => Array.from({ length: 1 + Math.floor(rand() * 4) }, () => letters[Math.floor(rand() * letters.length)]).join("");
  for (let idx = 0; idx < 50; idx++) {
    const cmds: WCmd[] = Array.from({ length: 3 + Math.floor(rand() * 7) }, () => {
      const r = rand();
      const w = word();
      const name = r < 0.5 ? "insert" : r < 0.75 ? "search" : "startsWith";
      return { name, args: [w], text: `${name} ${w}` };
    });
    it(`input ${idx}: ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = trie.trace(cmds);
      expectValidTrace(trie, steps);
      const ref = trieRef(cmds);
      expect(fullOutput(steps)).toEqual(ref.out);
      // the words spelled by the end-marked nodes are exactly the inserted words
      const v = lastTree(steps);
      const words: string[] = [];
      const go = (id: string, prefix: string) => {
        const n = v.nodes.find((x) => x.id === id)!;
        const w = id === v.root ? "" : prefix + n.value;
        if (n.end) words.push(w);
        for (const k of n.kids) if (k) go(k, w);
      };
      go(v.root!, "");
      expect(words.sort()).toEqual(ref.words);
      expect(v.nodes.length).toBe(ref.prefixes);
    });
  }
  it("rejects bad input", () => {
    expect(trie.parseInput("insert Car").ok).toBe(false);
    expect(trie.parseInput("insert car, find car").ok).toBe(false);
    expect(trie.parseInput("insert abcde, insert fghij, insert klmno, insert pqrst, insert uvwxy").ok).toBe(false);
  });
});

describe("Segment Tree trace vs reference (50 random inputs)", () => {
  const rand = rng(408);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 7);
    const arr = Array.from({ length: n }, () => Math.floor(rand() * 20));
    const cmds: Cmd[] = Array.from({ length: 1 + Math.floor(rand() * 5) }, () => {
      if (rand() < 0.6) {
        const l = Math.floor(rand() * n);
        const r = l + Math.floor(rand() * (n - l));
        return mkc("query", l, r);
      }
      return mkc("update", Math.floor(rand() * n), Math.floor(rand() * 20));
    });
    it(`input ${idx}: ${arr.join(",")} | ${cmds.map((c) => c.text).join(", ")}`, () => {
      const steps = segmentTree.trace({ arr, cmds });
      expectValidTrace(segmentTree, steps);
      const ref = segRef({ arr, cmds });
      expect(fullOutput(steps)).toEqual(ref.out);
      const v = lastTree(steps);
      // leaves hold the (updated) array in order; the root holds the total
      const leaves = v.nodes.filter((x) => x.kids.every((k) => k === null)).map((x) => ({ id: x.id, value: x.value }));
      expect(leaves.map((l) => l.value)).toEqual(ref.arr);
      expect(v.nodes.find((x) => x.id === v.root)!.value).toBe(ref.arr.reduce((a, b) => a + b, 0));
    });
  }
  it("worst case stays within the step limit", () => {
    const arr = [3, 1, 4, 1, 5, 9, 2, 6];
    const cmds = [mkc("query", 1, 6), mkc("update", 3, 8), mkc("query", 2, 5), mkc("query", 0, 7), mkc("update", 7, 1)];
    expect(segmentTree.trace({ arr, cmds }).length).toBeLessThanOrEqual(500);
  });
  it("rejects bad input", () => {
    expect(segmentTree.parseInput("1, 2, 3").ok).toBe(false);
    expect(segmentTree.parseInput("1, 2, 3 | query 2 1").ok).toBe(false);
    expect(segmentTree.parseInput("1, 2, 3 | query 0 3").ok).toBe(false);
    expect(segmentTree.parseInput("1, 2, 3 | update 5 1").ok).toBe(false);
  });
});
