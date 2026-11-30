import type { TreeTracer } from "../engine/treeTracer";

/** Plain reference BST used by the tests (and to compute expected shapes). */
export type RNode = { v: number; l: RNode | null; r: RNode | null };

export function refInsert(root: RNode | null, v: number): RNode {
  if (!root) return { v, l: null, r: null };
  if (v < root.v) root.l = refInsert(root.l, v);
  else if (v > root.v) root.r = refInsert(root.r, v);
  return root;
}

export function refDelete(root: RNode | null, v: number): RNode | null {
  if (!root) return null;
  if (v < root.v) root.l = refDelete(root.l, v);
  else if (v > root.v) root.r = refDelete(root.r, v);
  else {
    if (!root.l) return root.r;
    if (!root.r) return root.l;
    let s = root.r;
    while (s.l) s = s.l;
    root.v = s.v;
    root.r = refDelete(root.r, s.v);
  }
  return root;
}

export const refShape = (n: RNode | null): unknown => (n ? [n.v, refShape(n.l), refShape(n.r)] : null);
export const refSorted = (n: RNode | null): number[] => (n ? [...refSorted(n.l), n.v, ...refSorted(n.r)] : []);
export const refContains = (n: RNode | null, v: number): boolean => (n ? (v === n.v ? true : refContains(v < n.v ? n.l : n.r, v)) : false);

/** Silently insert `v` into the tracer's BST (no steps are emitted). Returns false for a duplicate. */
export function quietInsert(t: TreeTracer, v: number, newId: () => string): boolean {
  if (t.root === null) {
    const id = newId();
    t.add(id, v);
    t.root = id;
    return true;
  }
  let cur = t.root;
  for (;;) {
    const n = t.node(cur);
    if (v === n.value) return false;
    const side = v < (n.value as number) ? 0 : 1;
    const kid = n.kids[side];
    if (kid === null || kid === undefined) {
      const id = newId();
      t.add(id, v, { parent: cur, side });
      return true;
    }
    cur = kid;
  }
}

/** Give every node its in-order visit number (the sorted rank). */
export function numberInorder(t: TreeTracer): void {
  let k = 0;
  const go = (id: string | null) => {
    if (id === null) return;
    const n = t.node(id);
    go(n.kids[0] ?? null);
    n.order = ++k;
    go(n.kids[1] ?? null);
  };
  go(t.root);
}
