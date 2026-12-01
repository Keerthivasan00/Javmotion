import { VisualTracer } from "./baseTracer";
import type { GridCell, GridVisual, Op, Tag } from "./types";

export type View = {
  row?: number;
  col?: number;
  deps?: { row: number; col: number }[];
  caption?: string;
  markRow?: number;
  markCol?: number;
  ops?: Op[];
  output?: string[];
};

export const INF_TEXT = "∞";
export const hl = (r: number, c: number): Op => ({ t: "highlight", target: { id: `g${r}:${c}` } });
export const cmp = (a: [number, number], b: [number, number], result: boolean, text: string): Op => ({ t: "compare", a: { id: `g${a[0]}:${a[1]}` }, b: { id: `g${b[0]}:${b[1]}` }, result, text });

/** Tracer for DP tables drawn as a grid: set cells, then emit a step with the visited cell, its dependency arrows and the formula caption. */
export class DpTracer extends VisualTracer<GridVisual> {
  constructor(cells: GridCell[][], labels: { rowLabels?: string[]; colLabels?: string[] } = {}) {
    super({ kind: "grid", cells, ...labels });
  }
  put(r: number, c: number, value: number | string | null, state?: GridCell["state"]): void {
    this.visual.cells[r][c] = { ...this.visual.cells[r][c], value, state };
    if (state === undefined) delete this.visual.cells[r][c].state;
  }
  state(r: number, c: number, state: GridCell["state"]): void {
    if (state === undefined) delete this.visual.cells[r][c].state;
    else this.visual.cells[r][c].state = state;
  }
  value(r: number, c: number): number | string | null {
    return this.visual.cells[r][c].value;
  }
  view(v: View): void {
    const g = this.visual;
    g.row = v.row;
    g.col = v.col;
    g.deps = v.deps;
    g.caption = v.caption;
    g.markRow = v.markRow;
    g.markCol = v.markCol;
    if (!g.deps) delete g.deps;
  }
  step(line: string, tag: Tag, say: string, v: View = {}): void {
    this.view(v);
    this.emit({ line, tag, say, ops: v.ops, output: v.output });
  }
}

export const zeros = (rows: number, cols: number, state: GridCell["state"] = "ruled"): GridCell[][] =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ value: 0 as number | string | null, state })));
