import { BaseTracer } from "./baseTracer";
import type { CellState, HeapItem, HeapPart, HeapVisual, Op, Strip } from "./types";

/** Tracer for binary heaps stored in arrays (one or several), drawn as a tree and as an array. */
export class HeapTracer extends BaseTracer<HeapVisual> {
  parts: HeapPart[] = [];
  strips: Strip[] = [];
  note?: string;
  private seq = 0;

  addPart(id: string, label: string, values: number[] = [], size = values.length): HeapPart {
    const p: HeapPart = { id, label, items: values.map((value) => ({ id: `${id}${this.seq++}`, value })), size, pointers: {} };
    this.parts.push(p);
    return p;
  }
  part(id: string): HeapPart {
    const p = this.parts.find((x) => x.id === id);
    if (!p) throw new Error(`no heap ${id}`);
    return p;
  }
  /** Append a new item (it takes slot `size`, and the heap grows to include it). */
  push(id: string, value: number): HeapItem {
    const p = this.part(id);
    const it: HeapItem = { id: `${id}${this.seq++}`, value };
    p.items.splice(p.size, 0, it);
    p.size++;
    return it;
  }
  /** Write a new item into array slot `size` WITHOUT growing the heap yet (`a[size] = v`); it replaces a stale item there. */
  place(id: string, value: number): HeapItem {
    const p = this.part(id);
    const it: HeapItem = { id: `${id}${this.seq++}`, value };
    p.items.splice(p.size, p.items.length > p.size ? 1 : 0, it);
    return it;
  }
  swap(id: string, i: number, j: number): void {
    const p = this.part(id);
    [p.items[i], p.items[j]] = [p.items[j], p.items[i]];
  }
  /** Drop the last heap slot (the item leaves the picture). Returns it. */
  dropLast(id: string): HeapItem {
    const p = this.part(id);
    p.size--;
    return p.items.splice(p.size, 1)[0];
  }
  values(id: string): number[] {
    const p = this.part(id);
    return p.items.slice(0, p.size).map((i) => i.value);
  }
  state(id: string, slot: number, s: CellState | undefined): void {
    const it = this.part(id).items[slot];
    if (s === undefined) delete it.state;
    else it.state = s;
  }
  clearStates(id?: string): void {
    for (const p of this.parts) if (!id || p.id === id) for (const it of p.items) delete it.state;
  }
  ptr(id: string, name: string, slot: number | undefined): void {
    const p = this.part(id);
    if (slot === undefined) delete p.pointers[name];
    else p.pointers[name] = slot;
  }
  ref(id: string, slot: number) {
    return { id: this.part(id).items[slot].id };
  }
  swapOp(id: string, i: number, j: number): Op {
    return { t: "swap", a: this.ref(id, i), b: this.ref(id, j) };
  }
  compareOp(id: string, i: number, j: number, result: boolean, text: string): Op {
    return { t: "compare", a: this.ref(id, i), b: this.ref(id, j), result, text };
  }
  protected snapshot(): HeapVisual {
    return structuredClone({ kind: "heap" as const, parts: this.parts, strips: this.strips, note: this.note });
  }
}

/**
 * A mirror of java.util.PriorityQueue (same sift-up / sift-down rules, so the array order matches what
 * `System.out.println(pq)` prints). `cmp(a, b) < 0` means a comes out before b.
 */
export class PQSim {
  a: number[] = [];
  constructor(public cmp: (a: number, b: number) => number = (x, y) => x - y) {}
  /** `onSwap(i, j)` is called for every exchange, before the arrays are changed. */
  offer(x: number, onSwap?: (child: number, parent: number) => void): number {
    this.a.push(x);
    let k = this.a.length - 1;
    while (k > 0) {
      const p = (k - 1) >>> 1;
      if (this.cmp(this.a[k], this.a[p]) >= 0) break;
      onSwap?.(k, p);
      [this.a[k], this.a[p]] = [this.a[p], this.a[k]];
      k = p;
    }
    return k;
  }
  poll(onSwap?: (parent: number, child: number) => void): number | undefined {
    if (!this.a.length) return undefined;
    const top = this.a[0];
    const last = this.a.pop()!;
    const n = this.a.length;
    if (n > 0) {
      this.a[0] = last;
      let k = 0;
      for (;;) {
        let c = 2 * k + 1;
        if (c >= n) break;
        if (c + 1 < n && this.cmp(this.a[c], this.a[c + 1]) > 0) c++;
        if (this.cmp(this.a[k], this.a[c]) <= 0) break;
        onSwap?.(k, c);
        [this.a[k], this.a[c]] = [this.a[c], this.a[k]];
        k = c;
      }
    }
    return top;
  }
  peek(): number | undefined {
    return this.a[0];
  }
  get size(): number {
    return this.a.length;
  }
  toString(): string {
    return `[${this.a.join(", ")}]`;
  }
}
