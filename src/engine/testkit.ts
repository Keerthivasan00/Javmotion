import { expect } from "vitest";
import { arrayVisual, javaArray } from "./derive";
import { MAX_STEPS, type CellState, type Lesson, type Step } from "./types";

/** Deterministic PRNG so failures are reproducible. */
export const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

export const randomInts = (rand: () => number, len: number, lo: number, hi: number): number[] =>
  Array.from({ length: len }, () => lo + Math.floor(rand() * (hi - lo + 1)));

export const sortedCopy = (a: number[]) => [...a].sort((x, y) => x - y);

/** 50 deterministic random arrays (length 1..12, values -30..30, plenty of duplicates). */
export const fiftyArrays = (seed = 7): number[][] => {
  const rand = rng(seed);
  return Array.from({ length: 50 }, () => randomInts(rand, 1 + Math.floor(rand() * 12), -30, 30));
};

export const worstCases = (): number[][] => [
  Array.from({ length: 12 }, (_, k) => 12 - k), // reversed, 12 elements: the longest trace
  Array.from({ length: 12 }, (_, k) => k),
  Array(12).fill(5),
  [1],
];

export type Cmp = { a: number; b?: number; result: boolean };

/** The compare ops of a trace, with the values of the cells they refer to (b is undefined for non-cell refs like "target"). */
export function compareOps(steps: Step[]): Cmp[] {
  const out: Cmp[] = [];
  for (const s of steps) {
    for (const op of s.ops) {
      if (op.t !== "compare") continue;
      const cells = arrayVisual(s).cells;
      const val = (id: string) => cells.find((c) => c.id === id)?.value;
      out.push({ a: val(op.a.id) as number, b: val(op.b.id), result: op.result });
    }
  }
  return out;
}

/** Rules that every lesson trace must obey, whatever the algorithm or renderer. */
export function expectValidTrace<I>(lesson: Lesson<I>, steps: Step[]): void {
  expect(steps.length).toBeGreaterThan(0);
  expect(steps.length).toBeLessThanOrEqual(MAX_STEPS);

  const javaKeys = new Set(lesson.java.map(([k]) => k));
  const pseudoKeys = new Set(lesson.pseudocode.map(([k]) => k));
  expect(javaKeys.size).toBe(lesson.java.length); // line keys are unique
  expect(pseudoKeys.size).toBe(lesson.pseudocode.length);

  const first = steps[0].visual;
  const ids = first.kind === "array" ? first.cells.map((c) => c.id).sort() : [];
  expect(new Set(ids).size).toBe(ids.length);

  steps.forEach((s) => {
    expect(javaKeys.has(s.line), `java has line "${s.line}"`).toBe(true);
    expect(pseudoKeys.has(s.line), `pseudocode has line "${s.line}"`).toBe(true);
    expect(s.say.length).toBeGreaterThan(10);
    for (const name of s.changed) expect(Object.keys(s.vars)).toContain(name);
    for (const l of s.loops) {
      expect(l.iteration).toBeGreaterThanOrEqual(0);
      if (l.total !== undefined) expect(l.iteration).toBeLessThanOrEqual(l.total);
    }
    for (const op of s.ops) if (op.t === "compare") expect(typeof op.result).toBe("boolean");

    const v = s.visual;
    if (v.kind === "array") {
      // Stable ids: the same cells exist in every step, only their order changes.
      expect(v.cells.map((c) => c.id).sort()).toEqual(ids);
      for (const [name, slot] of Object.entries(v.pointers)) {
        expect(slot, `pointer ${name} in range`).toBeGreaterThanOrEqual(0);
        expect(slot).toBeLessThan(ids.length);
      }
      for (const st of Object.values(v.states) as CellState[]) expect(["default", "active", "done", "ruled", "error"]).toContain(st);
      // Without a held cell the Java array is just the cells; with one, it differs only in the hole.
      if (!v.held) {
        expect(v.ghost).toBeUndefined();
        expect(javaArray(v)).toEqual(v.cells.map((c) => c.value));
      } else {
        expect(v.ghost).toBeDefined();
      }
    } else if (v.kind === "rows") {
      const rowIds = new Set<string>();
      for (const r of v.rows) {
        expect(rowIds.has(r.id), `row id ${r.id} unique`).toBe(false);
        rowIds.add(r.id);
        for (const [name, slot] of Object.entries(r.pointers)) {
          expect(slot, `pointer ${r.id}.${name} in range`).toBeGreaterThanOrEqual(0);
          expect(slot).toBeLessThan(r.cells.length);
        }
        for (const m of r.ranges) expect(m.from).toBeLessThanOrEqual(m.to);
      }
      // every compare / move / set ref points at a slot that exists in this step
      for (const op of s.ops) {
        const refs = op.t === "compare" ? [op.a, op.b] : op.t === "move" ? [op.from, op.to] : op.t === "set" ? [op.target] : [];
        for (const ref of refs) {
          const [rid, slot] = ref.id.split(":");
          const row = v.rows.find((r) => r.id === rid);
          expect(row, `row for ref ${ref.id}`).toBeDefined();
          expect(row!.cells[Number(slot)], `slot for ref ${ref.id}`).toBeDefined();
        }
      }
    }
    else if (v.kind === "list") {
      const ids = new Set(v.nodes.map((n) => n.id));
      expect(ids.size, "node ids unique").toBe(v.nodes.length);
      const lanes = new Set(v.lanes.map((l) => l.id));
      for (const n of v.nodes) {
        expect(lanes.has(n.lane), `lane of ${n.id}`).toBe(true);
        if (n.next !== null) expect(ids.has(n.next), `${n.id}.next → ${n.next} exists`).toBe(true);
        if (n.prev) expect(ids.has(n.prev), `${n.id}.prev → ${n.prev} exists`).toBe(true);
      }
      for (const [name, target] of Object.entries(v.tags)) {
        if (target.startsWith("null:")) expect(lanes.has(target.slice(5)), `tag ${name}`).toBe(true);
        else expect(ids.has(target), `tag ${name} → ${target} exists`).toBe(true);
      }
      for (const e of v.map?.entries ?? []) if (e.node !== null) expect(ids.has(e.node), `map ${e.key}`).toBe(true);
    } else if (v.kind === "tree") {
      const nodeIds = new Set(v.nodes.map((n) => n.id));
      expect(nodeIds.size, "tree node ids unique").toBe(v.nodes.length);
      if (v.root !== null) expect(nodeIds.has(v.root), "root exists").toBe(true);
      for (const n of v.nodes) for (const k of n.kids) if (k !== null) expect(nodeIds.has(k), `${n.id} kid ${k} exists`).toBe(true);
      for (const [name, id] of Object.entries(v.tags)) expect(nodeIds.has(id), `tag ${name} → ${id}`).toBe(true);
      for (const g of v.ghosts) (expect(nodeIds.has(g.from)).toBe(true), expect(nodeIds.has(g.to)).toBe(true));
      for (const op of s.ops) {
        const refs = op.t === "compare" ? [op.a, op.b] : op.t === "visit" || op.t === "highlight" ? [op.target] : [];
        for (const r of refs) expect(nodeIds.has(r.id), `op ref ${r.id}`).toBe(true);
      }
    } else if (v.kind === "heap") {
      const itemIds = new Set<string>();
      for (const p of v.parts) {
        expect(p.size).toBeLessThanOrEqual(p.items.length);
        for (const it of p.items) (expect(itemIds.has(it.id), `item ${it.id} unique`).toBe(false), itemIds.add(it.id));
        for (const [name, slot] of Object.entries(p.pointers)) expect(slot, `heap pointer ${name}`).toBeLessThan(p.items.length);
      }
      for (const op of s.ops) {
        const refs = op.t === "compare" || op.t === "swap" ? [op.a, op.b] : [];
        for (const r of refs) expect(itemIds.has(r.id), `op ref ${r.id}`).toBe(true);
      }
    } else if (v.kind === "hash") {
      const entryIds = new Set<string>();
      for (const t of v.tables)
        for (const b of t.buckets) for (const e of b) (expect(entryIds.has(e.id), `entry ${e.id} unique`).toBe(false), entryIds.add(e.id));
      for (const t of v.tables) {
        for (const slot of Object.values(t.pointers)) expect(slot).toBeLessThan(t.buckets.length);
        for (const slot of Object.keys(t.marks)) expect(Number(slot)).toBeLessThan(t.buckets.length);
      }
      for (const op of s.ops) {
        const refs = op.t === "compare" ? [op.a, op.b] : [];
        for (const r of refs) expect(entryIds.has(r.id), `op ref ${r.id}`).toBe(true);
      }
    } else if (v.kind === "stack" || v.kind === "queue") {
      expect(new Set(v.items.map((i) => i.id)).size, "item ids unique").toBe(v.items.length);
      if (v.kind === "queue" && v.ring) {
        expect(v.ring.slots.length).toBe(v.capacity);
        for (const p of [v.ring.front, v.ring.rear]) if (p !== null) expect(p).toBeLessThan(v.ring.slots.length);
      }
      for (const st of v.strips) for (const [name, slot] of Object.entries(st.pointers)) expect(slot, `strip pointer ${name}`).toBeLessThan(st.cells.length);
    } else if (v.kind === "grid") {
      const rows = v.cells.length;
      const cols = v.cells[0]?.length ?? 0;
      for (const row of v.cells) expect(row.length).toBe(cols);
      for (const d of v.deps ?? []) {
        expect(d.row).toBeGreaterThanOrEqual(0);
        expect(d.row).toBeLessThan(rows);
        expect(d.col).toBeGreaterThanOrEqual(0);
        expect(d.col).toBeLessThan(cols);
      }
      for (const op of s.ops) {
        const refs = op.t === "compare" ? [op.a, op.b] : op.t === "highlight" || op.t === "visit" || op.t === "set" ? [op.target] : [];
        for (const r of refs) {
          const m = /^g(\d+):(\d+)$/.exec(r.id);
          if (m) {
            expect(Number(m[1])).toBeLessThan(rows);
            expect(Number(m[2])).toBeLessThan(cols);
          }
        }
      }
    } else if (v.kind === "calls") {
      expect(new Set(v.frames.map((f) => f.id)).size, "frame ids unique").toBe(v.frames.length);
      const treeIds = new Set(v.tree.map((n) => n.id));
      expect(treeIds.size, "rec tree ids unique").toBe(v.tree.length);
      for (const n of v.tree) if (n.parent !== null) expect(treeIds.has(n.parent), `rec parent ${n.parent}`).toBe(true);
      for (const st of v.strips) {
        for (const [name, slot] of Object.entries(st.pointers)) {
          expect(slot, `strip pointer ${name}`).toBeGreaterThanOrEqual(0);
          expect(slot, `strip pointer ${name}`).toBeLessThan(st.cells.length);
        }
      }
    } else if (v.kind === "graph") {
      const nodeIds = new Set(v.nodes.map((n) => n.id));
      expect(nodeIds.size, "graph node ids unique").toBe(v.nodes.length);
      const edgeIds = new Set(v.edges.map((e) => e.id));
      expect(edgeIds.size, "graph edge ids unique").toBe(v.edges.length);
      for (const e of v.edges) {
        expect(nodeIds.has(e.from), `edge ${e.id} from ${e.from}`).toBe(true);
        expect(nodeIds.has(e.to), `edge ${e.id} to ${e.to}`).toBe(true);
      }
      for (const [name, id] of Object.entries(v.tags ?? {})) expect(nodeIds.has(id), `graph tag ${name} → ${id}`).toBe(true);
      for (const st of v.strips ?? []) {
        for (const [name, slot] of Object.entries(st.pointers)) {
          expect(slot, `strip pointer ${name}`).toBeGreaterThanOrEqual(0);
          expect(slot, `strip pointer ${name}`).toBeLessThan(st.cells.length);
        }
      }
      for (const op of s.ops) {
        const refs = op.t === "compare" ? [op.a, op.b] : op.t === "visit" || op.t === "highlight" || op.t === "set" ? [op.target] : [];
        for (const r of refs) expect(nodeIds.has(r.id) || edgeIds.has(r.id), `graph op ref ${r.id}`).toBe(true);
      }
    } else if (v.kind === "bits") {
      expect(v.width).toBeGreaterThan(0);
      expect(new Set(v.rows.map((r) => r.id)).size, "bit row ids unique").toBe(v.rows.length);
      for (const r of v.rows) expect(r.bits.length).toBe(v.width);
      for (const [name, bitPos] of Object.entries(v.pointers ?? {})) {
        expect(bitPos, `bit pointer ${name}`).toBeGreaterThanOrEqual(0);
        expect(bitPos, `bit pointer ${name}`).toBeLessThan(v.width);
      }
    }
  });

  // The program printed something, and it ended outside every loop (or on a loop whose condition just turned false).
  const last = steps[steps.length - 1];
  expect(steps.flatMap((s) => s.output ?? []).length).toBeGreaterThanOrEqual(1);
  expect(last.loops.every((l) => l.finished)).toBe(true);
}

/** compare ops of a rows-visual trace, resolved to the values of the slots they point at. */
export function rowsCompareOps(steps: Step[]): { a: number | string | null; b: number | string | null; result: boolean }[] {
  const out: { a: number | string | null; b: number | string | null; result: boolean }[] = [];
  for (const s of steps) {
    if (s.visual.kind !== "rows") continue;
    const rows = s.visual.rows;
    const val = (id: string) => {
      const [rid, slot] = id.split(":");
      return rows.find((r) => r.id === rid)?.cells[Number(slot)]?.value ?? null;
    };
    for (const op of s.ops) if (op.t === "compare") out.push({ a: val(op.a.id), b: val(op.b.id), result: op.result });
  }
  return out;
}
