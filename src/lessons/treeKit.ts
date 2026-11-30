import type { BaseTracer } from "../engine/baseTracer";
import type { TreeTracer } from "../engine/treeTracer";
import type { LoopCtx, ParseResult, TreeVisual, VisualState } from "../engine/types";

export type Level = (number | null)[];

/**
 * "1, 2, 3, null, 5" → level-order array. Position k has its children at 2k+1 and 2k+2
 * (so a `null` leaves a gap), exactly how the Java `build(a, i)` reads it.
 */
export function parseLevel(raw: string, opts: { maxNodes: number; maxLen?: number; unique?: boolean; min?: number; max?: number }): ParseResult<Level> {
  const lo = opts.min ?? -99;
  const hi = opts.max ?? 99;
  const maxLen = opts.maxLen ?? 15;
  const text = raw.trim().replace(/^\[|\]$/g, "").trim();
  if (text === "") return { ok: false, error: "Enter the tree in level order, e.g. 1, 2, 3, 4, 5, null, 6." };
  const out: Level = [];
  for (const tok of text.split(/[\s,]+/).filter(Boolean)) {
    if (/^(null|n|-)$/i.test(tok)) out.push(null);
    else if (/^-?\d+$/.test(tok)) {
      const n = Number(tok);
      if (n < lo || n > hi) return { ok: false, error: `${n} is out of range. Keep values between ${lo} and ${hi}.` };
      out.push(n);
    } else return { ok: false, error: `“${tok}” is not a whole number or null.` };
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  if (out.length === 0 || out[0] === null) return { ok: false, error: "The first value is the root, so it cannot be null." };
  if (out.length > maxLen) return { ok: false, error: `Too many positions (${out.length}). Use at most ${maxLen}, counting null gaps.` };
  const count = out.filter((v) => v !== null).length;
  if (count > opts.maxNodes) return { ok: false, error: `Too many nodes (${count}). Use at most ${opts.maxNodes}.` };
  for (let k = 1; k < out.length; k++)
    if (out[k] !== null && out[(k - 1) >> 1] === null) return { ok: false, error: `Position ${k} (value ${out[k]}) has a null parent at position ${(k - 1) >> 1}. A null node cannot have children.` };
  if (opts.unique) {
    const vals = out.filter((v): v is number => v !== null);
    if (new Set(vals).size !== vals.length) return { ok: false, error: "Every value must be different in this lesson." };
  }
  return { ok: true, value: out };
}

export const levelText = (a: Level): string => a.map((v) => (v === null ? "null" : v)).join(", ");

/** Create every node of a level-order tree at once. Node ids are `n<position>`. */
export function buildAll(t: TreeTracer, a: Level): void {
  a.forEach((v, k) => {
    if (v === null) return;
    t.add(`n${k}`, v);
  });
  a.forEach((v, k) => {
    if (v === null) return;
    const l = 2 * k + 1;
    const r = 2 * k + 2;
    if (l < a.length && a[l] !== null) t.kid(`n${k}`, 0, `n${l}`);
    if (r < a.length && a[r] !== null) t.kid(`n${k}`, 1, `n${r}`);
  });
  t.root = "n0";
}

/** Plain recursive reference helpers on level-order arrays. */
export const refHeight = (a: Level, i = 0): number => (i >= a.length || a[i] === null ? 0 : 1 + Math.max(refHeight(a, 2 * i + 1), refHeight(a, 2 * i + 2)));
export const refInorder = (a: Level, i = 0): number[] => (i >= a.length || a[i] === null ? [] : [...refInorder(a, 2 * i + 1), a[i]!, ...refInorder(a, 2 * i + 2)]);
export const refPreorder = (a: Level, i = 0): number[] => (i >= a.length || a[i] === null ? [] : [a[i]!, ...refPreorder(a, 2 * i + 1), ...refPreorder(a, 2 * i + 2)]);
export const refPostorder = (a: Level, i = 0): number[] => (i >= a.length || a[i] === null ? [] : [...refPostorder(a, 2 * i + 1), ...refPostorder(a, 2 * i + 2), a[i]!]);
export function refLevelOrder(a: Level): number[] {
  const out: number[] = [];
  const q = [0];
  while (q.length) {
    const i = q.shift()!;
    out.push(a[i]!);
    for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && a[c] !== null) q.push(c);
  }
  return out;
}

/** The call stack of a recursive method: each frame has its own local variables, shown in the watch panel. */
export class Frames {
  stack: { text: string; vars: Record<string, string | number> }[] = [];
  private names = new Set<string>();

  push(text: string, vars: Record<string, string | number> = {}): void {
    this.stack.push({ text, vars: { ...vars } });
    for (const k of Object.keys(vars)) this.names.add(k);
  }
  pop(): void {
    this.stack.pop();
  }
  set(name: string, value: string | number | undefined): void {
    const top = this.stack[this.stack.length - 1];
    if (value === undefined) delete top.vars[name];
    else top.vars[name] = value;
    this.names.add(name);
  }
  get depth(): number {
    return this.stack.length;
  }
  /** Loop-tracker row for the recursion (empty when nothing is running). */
  ctx(): LoopCtx[] {
    if (!this.stack.length) return [];
    const shown = this.stack.slice(-4).map((f) => f.text);
    return [{ id: "calls", label: "call stack", iteration: this.stack.length, vars: {}, text: (this.stack.length > 4 ? "… → " : "") + shown.join(" → ") }];
  }
  /** Make the watch panel show the variables of the frame that is running now. */
  apply<V extends VisualState>(t: BaseTracer<V>, extra: Record<string, unknown> = {}): void {
    for (const n of this.names) delete t.vars[n];
    const top = this.stack[this.stack.length - 1];
    if (top) Object.assign(t.vars, top.vars);
    Object.assign(t.vars, extra);
    t.loops = this.ctx();
  }
}

export const treeShape = (v: TreeVisual, id: string | null = v.root): unknown => {
  if (id === null) return null;
  const n = v.nodes.find((x) => x.id === id)!;
  return [n.value, treeShape(v, n.kids[0] ?? null), treeShape(v, n.kids[1] ?? null)];
};
