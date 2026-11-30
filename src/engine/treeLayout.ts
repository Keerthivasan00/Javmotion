import type { TreeVisual } from "./types";

export type Placed = { id: string; slot: number; depth: number; parent: string | null; floating: boolean };
export type TreeLayout = { placed: Map<string, Placed>; width: number; depth: number };

/**
 * Where every node of a tree goes: `slot` is the horizontal position in node-widths (0 = left edge),
 * `depth` the row. Nodes that cannot be reached from `root` (a node that is not linked in yet) are laid out as
 * extra trees to the right, so a half-finished edit never crashes the picture.
 */
export function layoutTree(v: Pick<TreeVisual, "layout" | "root" | "nodes">): TreeLayout {
  const byId = new Map(v.nodes.map((n) => [n.id, n]));
  const placed = new Map<string, Placed>();
  let cursor = 0;
  let maxDepth = 0;

  const place = (id: string, depth: number, parent: string | null, floating: boolean): number => {
    const n = byId.get(id);
    if (!n || placed.has(id)) return NaN;
    placed.set(id, { id, slot: 0, depth, parent, floating });
    maxDepth = Math.max(maxDepth, depth);
    const kids = n.kids.map((k) => (k !== null && byId.has(k) && !placed.has(k) ? k : null));
    let slot: number;
    if (v.layout === "inorder") {
      // left subtree, the node itself, right subtree
      const [l, ...rest] = kids;
      if (l) place(l, depth + 1, id, floating);
      slot = cursor++;
      for (const r of rest) if (r) place(r, depth + 1, id, floating);
    } else {
      const xs: number[] = [];
      for (const k of kids) {
        if (!k) continue;
        const x = place(k, depth + 1, id, floating);
        if (!Number.isNaN(x)) xs.push(x);
      }
      slot = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : cursor++;
    }
    placed.get(id)!.slot = slot;
    return slot;
  };

  if (v.root !== null) place(v.root, 0, null, false);
  // extra trees: start from nodes nobody points at, then anything left (cycles)
  const pointedAt = new Set(v.nodes.flatMap((n) => n.kids.filter((k): k is string => k !== null)));
  for (const n of v.nodes) if (!placed.has(n.id) && !pointedAt.has(n.id)) place(n.id, 0, null, true);
  for (const n of v.nodes) if (!placed.has(n.id)) place(n.id, 0, null, true);
  return { placed, width: Math.max(cursor, 1), depth: maxDepth };
}

/** Largest layout over a whole trace, so the stage keeps one size while the tree grows and shrinks. */
export function traceExtent(visuals: Pick<TreeVisual, "layout" | "root" | "nodes">[]): { width: number; depth: number } {
  let width = 1;
  let depth = 0;
  for (const v of visuals) {
    const l = layoutTree(v);
    let hi = 0;
    for (const p of l.placed.values()) hi = Math.max(hi, p.slot);
    width = Math.max(width, Math.ceil(hi) + 1);
    depth = Math.max(depth, l.depth);
  }
  return { width, depth };
}

/** Heap array index → (slot, depth) for a heap that may grow to `maxDepth` rows: the classic stable picture. */
export function heapPos(i: number, maxDepth: number): { slot: number; depth: number } {
  const depth = Math.floor(Math.log2(i + 1));
  const within = i + 1 - 2 ** depth;
  const span = 2 ** (maxDepth - depth);
  return { slot: within * span + (span - 1) / 2, depth };
}
