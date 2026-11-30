import { describe, expect, it } from "vitest";
import { heapPos, layoutTree } from "./treeLayout";
import type { TreeNodeV } from "./types";

const n = (id: string, l: string | null, r: string | null): TreeNodeV => ({ id, value: id, kids: [l, r] });

describe("layoutTree", () => {
  it("in-order layout puts a BST in sorted order left to right", () => {
    const nodes = [n("5", "3", "8"), n("3", "2", null), n("8", null, "9"), n("2", null, null), n("9", null, null)];
    const { placed, width, depth } = layoutTree({ layout: "inorder", root: "5", nodes });
    const order = [...placed.values()].sort((a, b) => a.slot - b.slot).map((p) => p.id);
    expect(order).toEqual(["2", "3", "5", "8", "9"]);
    expect(width).toBe(5);
    expect(depth).toBe(2);
    expect(placed.get("3")!.depth).toBe(1);
    expect(placed.get("3")!.parent).toBe("5");
  });
  it("leaves layout centres a parent over its children", () => {
    const nodes = [n("r", "a", "b"), n("a", null, null), n("b", null, null)];
    const { placed } = layoutTree({ layout: "leaves", root: "r", nodes });
    expect(placed.get("a")!.slot).toBe(0);
    expect(placed.get("b")!.slot).toBe(1);
    expect(placed.get("r")!.slot).toBe(0.5);
  });
  it("places unreachable nodes as floating trees and survives cycles", () => {
    const nodes = [n("a", "b", null), n("b", "a", null), n("x", "y", null), n("y", null, null)];
    const { placed } = layoutTree({ layout: "inorder", root: "a", nodes });
    expect(placed.size).toBe(4);
    expect(placed.get("x")!.floating).toBe(true);
    expect(placed.get("a")!.floating).toBe(false);
  });
  it("an empty tree has width 1", () => {
    expect(layoutTree({ layout: "inorder", root: null, nodes: [] }).width).toBe(1);
  });
});

describe("heapPos", () => {
  it("is the classic complete-tree picture", () => {
    expect(heapPos(0, 2)).toEqual({ slot: 1.5, depth: 0 });
    expect(heapPos(1, 2)).toEqual({ slot: 0.5, depth: 1 });
    expect(heapPos(2, 2)).toEqual({ slot: 2.5, depth: 1 });
    expect(heapPos(3, 2)).toEqual({ slot: 0, depth: 2 });
    expect(heapPos(6, 2)).toEqual({ slot: 3, depth: 2 });
  });
});
