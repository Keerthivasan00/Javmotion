import { BaseTracer } from "./baseTracer";
import type { ArrayCell, ArrayVisual, CellState, Op, Ref } from "./types";

export type { StepSpec } from "./baseTracer";

/**
 * Builds the Step list for array algorithms. A lesson mutates the tracer's state (vars, loops,
 * pointers, cells …) exactly like the Java code mutates memory, then calls `emit` once per
 * executed Java line. `emit` snapshots everything, so later mutation never touches old steps.
 */
export class ArrayTracer extends BaseTracer<ArrayVisual> {
  cells: ArrayCell[];
  pointers: Record<string, number> = {};
  states: Record<string, CellState> = {};
  held?: { id: string; label: string };
  ghost?: { slot: number; value: number };
  private lastPointers: Record<string, number> = {};

  constructor(values: readonly number[]) {
    super();
    this.cells = values.map((value, k) => ({ id: `c${k}`, value }));
  }

  get n(): number {
    return this.cells.length;
  }

  /** The Java array contents right now (a held slot still stores its stale value). */
  values(): number[] {
    return this.cells.map((c, k) => (this.ghost && this.ghost.slot === k ? this.ghost.value : c.value));
  }

  ref(slot: number): Ref {
    return { id: this.cells[slot].id };
  }

  slotOf(id: string): number {
    return this.cells.findIndex((c) => c.id === id);
  }

  setState(slot: number, s: CellState): void {
    this.states[this.cells[slot].id] = s;
  }

  /** Pass `undefined` to remove the pointer tag. */
  setPointer(name: string, slot: number | undefined): void {
    if (slot === undefined || slot < 0 || slot >= this.n) delete this.pointers[name];
    else this.pointers[name] = slot;
  }

  /** `int temp = arr[slot]` / `int key = arr[slot]`: the cell is lifted out; its slot becomes the hole. */
  lift(slot: number, label: string): Op {
    const c = this.cells[slot];
    this.held = { id: c.id, label };
    this.ghost = { slot, value: c.value };
    return { t: "highlight", target: { id: c.id } };
  }

  /** `arr[hole] = arr[from]`: the cell at `from` travels into the hole; the hole moves to `from`. */
  shiftIntoHole(from: number): Op {
    if (!this.held) throw new Error("shiftIntoHole needs a held cell");
    const hole = this.slotOf(this.held.id);
    const heldCell = this.cells[hole];
    const elem = this.cells[from];
    this.cells[hole] = elem;
    this.cells[from] = heldCell;
    this.ghost = { slot: from, value: elem.value };
    return { t: "move", from: { id: elem.id }, to: { id: `slot-${hole}` }, value: elem.value };
  }

  /** `arr[hole] = temp`: the held cell drops into the hole. */
  drop(): Op {
    if (!this.held) throw new Error("drop needs a held cell");
    const id = this.held.id;
    const slot = this.slotOf(id);
    const old = this.ghost?.value;
    this.held = undefined;
    this.ghost = undefined;
    return { t: "set", target: { id }, old, value: this.cells[slot].value };
  }

  /** Exchange two cells in one step (used when a swap is a single operation). */
  swapSlots(a: number, b: number): Op {
    const ca = this.cells[a];
    this.cells[a] = this.cells[b];
    this.cells[b] = ca;
    return { t: "swap", a: { id: ca.id }, b: { id: this.cells[a].id } };
  }

  /** `arr[slot] = value` on a cell that stays in place (the value cross-fades). */
  setValue(slot: number, value: number): Op {
    const old = this.cells[slot].value;
    this.cells[slot] = { ...this.cells[slot], value };
    return { t: "set", target: { id: this.cells[slot].id }, old, value };
  }

  protected autoOps(): Op[] {
    const ops: Op[] = [];
    for (const [name, to] of Object.entries(this.pointers)) {
      const from = this.lastPointers[name];
      if (from !== to) ops.push({ t: "pointer", name, from, to });
    }
    this.lastPointers = { ...this.pointers };
    return ops;
  }

  protected snapshot(): ArrayVisual {
    return {
      kind: "array",
      cells: this.cells.map((c) => ({ ...c })),
      pointers: { ...this.pointers },
      states: { ...this.states },
      held: this.held ? { ...this.held } : undefined,
      ghost: this.ghost ? { ...this.ghost } : undefined,
    };
  }
}
