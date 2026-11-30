import { BaseTracer } from "./baseTracer";
import type { Bucket, CellState, Op, RangeMark, Ref, Row, RowsVisual } from "./types";

type Value = number | string | null;

/** Tracer for several aligned rows of slots (see RowsVisual). */
export class RowsTracer extends BaseTracer<RowsVisual> {
  rows: Row[] = [];
  buckets?: Bucket[];
  private lastPointers: Record<string, number> = {};

  addRow(id: string, values: Value[], opts: { label?: string; offset?: number; index?: boolean; indexBase?: number; before?: string } = {}): Row {
    const row: Row = {
      id,
      label: opts.label ?? id,
      offset: opts.offset ?? 0,
      cells: values.map((value) => ({ value })),
      pointers: {},
      ranges: [],
      index: opts.index ?? true,
      indexBase: opts.indexBase ?? 0,
    };
    const at = opts.before ? this.rows.findIndex((r) => r.id === opts.before) : -1;
    if (at >= 0) this.rows.splice(at, 0, row);
    else this.rows.push(row);
    return row;
  }

  removeRow(id: string): void {
    this.rows = this.rows.filter((r) => r.id !== id);
    for (const k of Object.keys(this.lastPointers)) if (k.startsWith(`${id}.`)) delete this.lastPointers[k];
  }

  has(id: string): boolean {
    return this.rows.some((r) => r.id === id);
  }

  row(id: string): Row {
    const r = this.rows.find((x) => x.id === id);
    if (!r) throw new Error(`no row ${id}`);
    return r;
  }

  ref(rowId: string, slot: number): Ref {
    return { id: `${rowId}:${slot}` };
  }

  val(rowId: string, slot: number): Value {
    return this.row(rowId).cells[slot].value;
  }

  /** `row[slot] = value`; the value cross-fades in. */
  put(rowId: string, slot: number, value: Value): Op {
    const c = this.row(rowId).cells[slot];
    const old = c.value;
    c.value = value;
    return { t: "set", target: this.ref(rowId, slot), old, value };
  }

  /** A value travelling from one slot to another (and landing there). */
  move(fromRow: string, fromSlot: number, toRow: string, toSlot: number): Op[] {
    const value = this.val(fromRow, fromSlot);
    const old = this.val(toRow, toSlot);
    this.row(toRow).cells[toSlot].value = value;
    return [
      { t: "move", from: this.ref(fromRow, fromSlot), to: this.ref(toRow, toSlot), value },
      { t: "set", target: this.ref(toRow, toSlot), old, value },
    ];
  }

  state(rowId: string, slot: number, s: CellState | undefined): void {
    this.row(rowId).cells[slot].state = s;
  }

  /** Give every slot of the row (optionally only in from..to) the same state. */
  stateAll(rowId: string, s: CellState | undefined, from = 0, to = Infinity): void {
    this.row(rowId).cells.forEach((c, k) => {
      if (k >= from && k <= to) c.state = s;
    });
  }

  ptr(rowId: string, name: string, slot: number | undefined): void {
    const r = this.row(rowId);
    if (slot === undefined || slot < 0 || slot >= r.cells.length) delete r.pointers[name];
    else r.pointers[name] = slot;
  }

  clearPtrs(rowId: string): void {
    this.row(rowId).pointers = {};
  }

  setRanges(rowId: string, ranges: RangeMark[]): void {
    this.row(rowId).ranges = ranges;
  }

  protected autoOps(): Op[] {
    const ops: Op[] = [];
    const now: Record<string, number> = {};
    for (const r of this.rows)
      for (const [name, to] of Object.entries(r.pointers)) {
        const key = `${r.id}.${name}`;
        now[key] = to;
        if (this.lastPointers[key] !== to) ops.push({ t: "pointer", name: key, from: this.lastPointers[key], to });
      }
    this.lastPointers = now;
    return ops;
  }

  protected snapshot(): RowsVisual {
    return structuredClone({ kind: "rows" as const, rows: this.rows, buckets: this.buckets });
  }
}
