import { BaseTracer } from "./baseTracer";
import type { CellState, Strip, TreeNodeV, TreeVisual } from "./types";

/** Tracer for trees: a small simulated heap of nodes plus the variables (tags) that point into it. */
export class TreeTracer extends BaseTracer<TreeVisual> {
  nodes: TreeNodeV[] = [];
  root: string | null = null;
  tags: Record<string, string> = {};
  ghosts: { from: string; to: string }[] = [];
  strips: Strip[] = [];
  note?: string;

  constructor(public layout: "inorder" | "leaves" = "inorder") {
    super();
  }

  node(id: string): TreeNodeV {
    const n = this.nodes.find((x) => x.id === id);
    if (!n) throw new Error(`no node ${id}`);
    return n;
  }
  has(id: string): boolean {
    return this.nodes.some((n) => n.id === id);
  }
  /** Create a node (not linked anywhere yet unless `parent` is given). */
  add(id: string, value: number | string, opts: { parent?: string; side?: 0 | 1; state?: CellState } = {}): TreeNodeV {
    const n: TreeNodeV = { id, value, kids: [null, null] };
    if (opts.state) n.state = opts.state;
    this.nodes.push(n);
    if (opts.parent !== undefined) this.kid(opts.parent, opts.side ?? 0, id);
    return n;
  }
  /** Set the left (0) / right (1) child. */
  kid(parent: string, side: 0 | 1, child: string | null): void {
    this.node(parent).kids[side] = child;
  }
  left(id: string): string | null {
    return this.node(id).kids[0] ?? null;
  }
  right(id: string): string | null {
    return this.node(id).kids[1] ?? null;
  }
  /** Remove nodes that are no longer reachable from the root (garbage collected). */
  sweep(): void {
    const keep = new Set<string>();
    const go = (id: string | null) => {
      if (id === null || keep.has(id) || !this.has(id)) return;
      keep.add(id);
      for (const k of this.node(id).kids) go(k);
    };
    go(this.root);
    this.nodes = this.nodes.filter((n) => keep.has(n.id));
    for (const [k, id] of Object.entries(this.tags)) if (!keep.has(id)) delete this.tags[k];
  }
  state(id: string, s: CellState | undefined): void {
    const n = this.node(id);
    if (s === undefined) delete n.state;
    else n.state = s;
  }
  edge(id: string, s: CellState | undefined): void {
    const n = this.node(id);
    if (s === undefined) delete n.edge;
    else n.edge = s;
  }
  clearStates(): void {
    for (const n of this.nodes) {
      delete n.state;
      delete n.edge;
    }
  }
  /** Point the variable `name` at a node (`null` removes the tag). */
  tag(name: string, id: string | null): void {
    if (id === null || !this.has(id)) delete this.tags[name];
    else this.tags[name] = id;
  }
  /** Values of the tree read in order (left, node, right). */
  inorder(id: string | null = this.root): (number | string)[] {
    if (id === null) return [];
    const n = this.node(id);
    return [...this.inorder(n.kids[0] ?? null), n.value, ...this.inorder(n.kids[1] ?? null)];
  }
  protected snapshot(): TreeVisual {
    return structuredClone({ kind: "tree" as const, layout: this.layout, root: this.root, nodes: this.nodes, tags: this.tags, ghosts: this.ghosts, strips: this.strips, note: this.note });
  }
}

/** Nodes of a trace's final visual as nested `[value, left, right]` triples (for tests). */
export function shape(v: TreeVisual, id: string | null = v.root): unknown {
  if (id === null) return null;
  const n = v.nodes.find((x) => x.id === id)!;
  return [n.value, shape(v, n.kids[0] ?? null), shape(v, n.kids[1] ?? null)];
}
