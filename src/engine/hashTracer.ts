import { BaseTracer } from "./baseTracer";
import type { CellState, HashEntryV, HashTableV, HashVisual, Strip } from "./types";

/** Java's String.hashCode(): s[0]*31^(n-1) + … + s[n-1], wrapping in 32 bits. */
export function javaStringHash(s: string): number {
  let h = 0;
  for (let k = 0; k < s.length; k++) h = (Math.imul(31, h) + s.charCodeAt(k)) | 0;
  return h;
}

/** Math.floorMod: the result is never negative. */
export const floorMod = (a: number, b: number): number => ((a % b) + b) % b;

/** HashMap.hash(): the high bits are mixed into the low bits, h ^ (h >>> 16). */
export const spread = (h: number): number => (h ^ (h >>> 16)) | 0;

export const statsText = (size: number, capacity: number): string => `size ${size} · capacity ${capacity} · load factor ${(size / capacity).toFixed(2)}`;

/** Tracer for hash tables: bucket arrays with chains of entries whose ids stay stable while they move between buckets / tables. */
export class HashTracer extends BaseTracer<HashVisual> {
  tables: HashTableV[] = [];
  calc?: string;
  stats?: string;
  strips: Strip[] = [];
  note?: string;
  private seq = 0;

  addTable(id: string, label: string, capacity: number, opts: { dim?: boolean } = {}): HashTableV {
    const t: HashTableV = { id, label, buckets: Array.from({ length: capacity }, () => []), marks: {}, pointers: {} };
    if (opts.dim) t.dim = true;
    this.tables.push(t);
    return t;
  }
  table(id: string): HashTableV {
    const t = this.tables.find((x) => x.id === id);
    if (!t) throw new Error(`no table ${id}`);
    return t;
  }
  removeTable(id: string): void {
    this.tables = this.tables.filter((t) => t.id !== id);
  }
  /** Create an entry in bucket `i` of table `tid` (`at` = position in the chain, default the end). */
  add(tid: string, i: number, key: string, value?: number | string, at?: number): HashEntryV {
    const e: HashEntryV = { id: `e${this.seq++}`, key };
    if (value !== undefined) e.value = value;
    const chain = this.table(tid).buckets[i];
    chain.splice(at ?? chain.length, 0, e);
    return e;
  }
  find(id: string): { table: HashTableV; bucket: number; pos: number; entry: HashEntryV } | undefined {
    for (const table of this.tables)
      for (let bucket = 0; bucket < table.buckets.length; bucket++) {
        const pos = table.buckets[bucket].findIndex((e) => e.id === id);
        if (pos >= 0) return { table, bucket, pos, entry: table.buckets[bucket][pos] };
      }
    return undefined;
  }
  /** Take an entry out of whatever chain holds it. */
  take(id: string): HashEntryV {
    const f = this.find(id);
    if (!f) throw new Error(`no entry ${id}`);
    f.table.buckets[f.bucket].splice(f.pos, 1);
    return f.entry;
  }
  /** Move an existing entry into bucket `i` of table `tid` (default: becomes the new head of the chain). */
  move(id: string, tid: string, i: number, at = 0): void {
    const e = this.take(id);
    this.table(tid).buckets[i].splice(at, 0, e);
  }
  size(tid: string): number {
    return this.table(tid).buckets.reduce((n, b) => n + b.length, 0);
  }
  mark(tid: string, i: number, s: CellState | undefined): void {
    const t = this.table(tid);
    if (s === undefined) delete t.marks[i];
    else t.marks[i] = s;
  }
  clearMarks(): void {
    for (const t of this.tables) {
      t.marks = {};
      for (const b of t.buckets) for (const e of b) delete e.state;
    }
  }
  protected snapshot(): HashVisual {
    return structuredClone({ kind: "hash" as const, tables: this.tables, calc: this.calc, stats: this.stats, strips: this.strips, note: this.note });
  }
}
