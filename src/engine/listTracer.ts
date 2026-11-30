import { BaseTracer } from "./baseTracer";
import type { CellState, LinkedListVisual, ListLane, ListNodeV, MapEntry, Op } from "./types";

type AddOpts = {
  /** Insert right after this node in the drawing order (default: at the end of the lane). */
  after?: string;
  /** Insert at the very start of the lane. */
  first?: boolean;
  next?: string | null;
  prev?: string | null;
  raised?: boolean;
  dummy?: boolean;
  state?: CellState;
};

/** Tracer for linked lists: a small simulated heap of nodes plus the variables (tags) that point into it. */
export class ListTracer extends BaseTracer<LinkedListVisual> {
  nodes: ListNodeV[] = [];
  tags: Record<string, string> = {};
  map?: { title: string; entries: MapEntry[] };
  private lastTags: Record<string, number> = {};

  constructor(
    public doubly: boolean,
    public lanes: ListLane[],
  ) {
    super();
  }

  node(id: string): ListNodeV {
    const n = this.nodes.find((x) => x.id === id);
    if (!n) throw new Error(`no node ${id}`);
    return n;
  }

  has(id: string): boolean {
    return this.nodes.some((n) => n.id === id);
  }

  inLane(lane: string): ListNodeV[] {
    return this.nodes.filter((n) => n.lane === lane);
  }

  private insertAt(n: ListNodeV, opts: { after?: string; first?: boolean }): void {
    if (opts.after !== undefined) {
      const at = this.nodes.findIndex((x) => x.id === opts.after);
      this.nodes.splice(at + 1, 0, n);
    } else if (opts.first) {
      const at = this.nodes.findIndex((x) => x.lane === n.lane);
      if (at < 0) this.nodes.push(n);
      else this.nodes.splice(at, 0, n);
    } else {
      // after the last node of the lane (or at the end when the lane is empty)
      let at = -1;
      this.nodes.forEach((x, k) => {
        if (x.lane === n.lane) at = k;
      });
      this.nodes.splice(at + 1 || this.nodes.length, 0, n);
    }
  }

  add(id: string, value: number | string, lane: string, opts: AddOpts = {}): ListNodeV {
    const n: ListNodeV = { id, value, lane, next: opts.next ?? null };
    if (this.doubly) n.prev = opts.prev ?? null;
    if (opts.raised) n.raised = true;
    if (opts.dummy) n.dummy = true;
    if (opts.state) n.state = opts.state;
    this.insertAt(n, opts);
    return n;
  }

  /** Take a node out of the drawing (it is garbage / removed). */
  remove(id: string): void {
    this.nodes = this.nodes.filter((n) => n.id !== id);
  }

  /** Move an existing node to a new place in the drawing order (it slides there). */
  place(id: string, opts: { lane?: string; after?: string; first?: boolean }): void {
    const n = this.node(id);
    this.nodes = this.nodes.filter((x) => x.id !== id);
    if (opts.lane) n.lane = opts.lane;
    this.insertAt(n, opts);
  }

  next(id: string, to: string | null): void {
    this.node(id).next = to;
  }

  prev(id: string, to: string | null): void {
    this.node(id).prev = to;
  }

  state(id: string, s: CellState | undefined): void {
    const n = this.node(id);
    if (s === undefined) delete n.state;
    else n.state = s;
  }

  clearStates(): void {
    for (const n of this.nodes) delete n.state;
  }

  raise(id: string, on: boolean): void {
    const n = this.node(id);
    if (on) n.raised = true;
    else delete n.raised;
  }

  setValue(id: string, value: number | string): void {
    this.node(id).value = value;
  }

  /** Point the variable `name` at a node (`null` = the null terminator of `lane`; `undefined` = variable gone). */
  tag(name: string, target: string | null | undefined, lane?: string): void {
    if (target === undefined) delete this.tags[name];
    else if (target === null) this.tags[name] = `null:${lane ?? this.lanes[0].id}`;
    else this.tags[name] = target;
  }

  /** The node ids reached by following `next` from `start` (stops at null or when a node repeats). */
  walk(start: string | null, limit = 100): string[] {
    const seen: string[] = [];
    let cur = start;
    while (cur !== null && !seen.includes(cur) && seen.length < limit) {
      seen.push(cur);
      cur = this.node(cur).next;
    }
    return seen;
  }

  /** Slot (position inside its lane) of a tag target. */
  private slotOf(target: string): number {
    if (target.startsWith("null:")) return this.inLane(target.slice(5)).length;
    const n = this.node(target);
    return this.inLane(n.lane).findIndex((x) => x.id === target);
  }

  protected autoOps(): Op[] {
    const ops: Op[] = [];
    const now: Record<string, number> = {};
    for (const [name, target] of Object.entries(this.tags)) {
      const to = this.slotOf(target);
      now[name] = to;
      if (this.lastTags[name] !== to) ops.push({ t: "pointer", name, from: this.lastTags[name], to });
    }
    this.lastTags = now;
    return ops;
  }

  protected snapshot(): LinkedListVisual {
    return structuredClone({ kind: "list" as const, doubly: this.doubly, lanes: this.lanes, nodes: this.nodes, tags: this.tags, map: this.map });
  }
}
