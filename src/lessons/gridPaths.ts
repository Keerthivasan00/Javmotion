import { DpTracer, hl } from "../engine/dpKit";
import { parseIntList } from "../engine/parse";
import type { CodeLines, GridCell, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class GridPaths {"],
  ["main", "    public static void main(String[] args) {"],
  ["open", "        int[][] open = {{1, 1, 1}, {1, 0, 1}, {1, 1, 1}}; // 1 = free, 0 = blocked (the input box replaces these)"],
  ["rows", "        int rows = open.length;"],
  ["cols", "        int cols = open[0].length;"],
  ["alloc", "        int[][] dp = new int[rows][cols];"],
  ["rfor", "        for (int r = 0; r < rows; r++) {"],
  ["cfor", "            for (int c = 0; c < cols; c++) {"],
  ["blocked", "                if (open[r][c] == 0) {"],
  ["setz", "                    dp[r][c] = 0;"],
  ["start", "                } else if (r == 0 && c == 0) {"],
  ["setone", "                    dp[r][c] = 1;"],
  ["else", "                } else {"],
  ["top", "                    int fromTop = r > 0 ? dp[r - 1][c] : 0;"],
  ["left", "                    int fromLeft = c > 0 ? dp[r][c - 1] : 0;"],
  ["sum", "                    dp[r][c] = fromTop + fromLeft;"],
  ["endif", "                }"],
  ["endc", "            }"],
  ["endr", "        }"],
  ["print", "        System.out.println(dp[rows - 1][cols - 1]);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["open", "  SET open TO the grid (1 = free, 0 = blocked)"],
  ["rows", "  SET rows TO the number of rows"],
  ["cols", "  SET cols TO the number of columns"],
  ["alloc", "  CREATE a table dp the same size (all 0)"],
  ["rfor", "  REPEAT for each row r"],
  ["cfor", "    REPEAT for each column c"],
  ["blocked", "      IF the cell is blocked THEN"],
  ["setz", "        SET dp[r][c] TO 0"],
  ["start", "      ELSE IF it is the start cell THEN"],
  ["setone", "        SET dp[r][c] TO 1"],
  ["top", "        SET fromTop TO dp of the cell above (0 if none)"],
  ["left", "        SET fromLeft TO dp of the cell to the left (0 if none)"],
  ["sum", "        SET dp[r][c] TO fromTop + fromLeft"],
  ["print", "  PRINT dp of the bottom-right cell"],
];

export function reference(g: number[][]): number {
  const R = g.length;
  const C = g[0].length;
  const dp = g.map((row) => row.map(() => 0));
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      if (g[r][c] === 0) dp[r][c] = 0;
      else if (r === 0 && c === 0) dp[r][c] = 1;
      else dp[r][c] = (r > 0 ? dp[r - 1][c] : 0) + (c > 0 ? dp[r][c - 1] : 0);
    }
  return dp[R - 1][C - 1];
}

export function trace(g: number[][]): Step[] {
  const R = g.length;
  const C = g[0].length;
  const cells: GridCell[][] = g.map((row) => row.map((v) => (v === 0 ? { value: "■", state: "ruled" as const } : { value: 0, state: undefined })));
  const t = new DpTracer(cells);
  const dp = g.map((row) => row.map(() => 0));
  t.emit({ line: "open", tag: "CONCEPT", say: `Count the paths from the top-left to the bottom-right corner moving only right or down; ■ cells are blocked. dp[r][c] = number of paths that end in cell (r, c). A cell can only be entered from above or from the left, so its count is the sum of those two cells' counts.` });
  t.vars.rows = R;
  t.emit({ line: "rows", tag: "UPDATE", say: `rows = ${R}: the grid has ${R} row${R > 1 ? "s" : ""}.` });
  t.vars.cols = C;
  t.emit({ line: "cols", tag: "UPDATE", say: `cols = ${C}: the grid has ${C} column${C > 1 ? "s" : ""}.` });
  t.emit({ line: "alloc", tag: "UPDATE", say: `dp = new int[${R}][${C}]: one counter per cell, all 0 at first.` });
  const rctx = (r: number, fin: boolean): LoopCtx => ({ id: "for-r", label: "for r (row)", iteration: fin ? R : r + 1, total: R, vars: { r }, finished: fin });
  const cctx = (c: number, fin: boolean): LoopCtx => ({ id: "for-c", label: "for c (column)", iteration: fin ? C : c + 1, total: C, vars: { c }, finished: fin });
  for (let r = 0; ; r++) {
    const go = r < R;
    t.vars.r = r;
    t.loops = [rctx(r, !go)];
    t.step("rfor", go ? "LOOP" : "NOTICE", go ? `r = ${r}: start row ${r}. Check ${r} < ${R} → true.` : `r = ${r}: ${r} < ${R} → false. The table is complete.`, { markRow: go ? r : undefined });
    if (!go) break;
    for (let c = 0; ; c++) {
      const gc = c < C;
      t.vars.c = c;
      t.loops = [rctx(r, false), cctx(c, !gc)];
      t.step("cfor", gc ? "LOOP" : "NOTICE", gc ? `c = ${c}: visit cell (${r}, ${c}). Check ${c} < ${C} → true.` : `c = ${c}: ${c} < ${C} → false. Row ${r} is finished.`, { row: gc ? r : undefined, col: gc ? c : undefined, markRow: r });
      if (!gc) break;
      const view = { row: r, col: c };
      const wall = g[r][c] === 0;
      t.step("blocked", "COMPARE", wall ? `open[${r}][${c}] == 0 → true: the cell is blocked, so no path can pass through it.` : `open[${r}][${c}] == 0 → false: the cell is free.`, { ...view, caption: wall ? `(${r}, ${c}) is blocked` : `(${r}, ${c}) is free` });
      if (wall) {
        t.step("setz", "UPDATE", "dp = 0: zero paths go through a blocked cell.", { ...view, caption: `dp[${r}][${c}] = 0 (blocked)`, ops: [hl(r, c)] });
        continue;
      }
      const isStart = r === 0 && c === 0;
      t.step("start", "COMPARE", isStart ? "r == 0 && c == 0 → true: this is the start cell." : "r == 0 && c == 0 → false: not the start, so count the ways to arrive.", { ...view, caption: isStart ? "start cell" : `(${r}, ${c}) is entered from above or from the left` });
      if (isStart) {
        dp[r][c] = 1;
        t.put(r, c, 1, "done");
        t.step("setone", "UPDATE", "dp[0][0] = 1: one way to start where you already are.", { ...view, caption: "dp[0][0] = 1", ops: [hl(r, c)] });
        continue;
      }
      const top = r > 0 ? dp[r - 1][c] : 0;
      t.vars.fromTop = top;
      t.step("top", "UPDATE", r > 0 ? `fromTop = dp[${r - 1}][${c}] = ${top}: every path to the cell above can step down into this cell.` : "fromTop = 0: this is the first row, there is no cell above.", { ...view, deps: r > 0 ? [{ row: r - 1, col: c }] : undefined, caption: r > 0 ? `fromTop = dp[${r - 1}][${c}] = ${top}` : "fromTop = 0 (no cell above)" });
      const left = c > 0 ? dp[r][c - 1] : 0;
      t.vars.fromLeft = left;
      t.step("left", "UPDATE", c > 0 ? `fromLeft = dp[${r}][${c - 1}] = ${left}: every path to the cell on the left can step right into this cell.` : "fromLeft = 0: this is the first column, there is no cell on the left.", { ...view, deps: c > 0 ? [{ row: r, col: c - 1 }] : undefined, caption: c > 0 ? `fromLeft = dp[${r}][${c - 1}] = ${left}` : "fromLeft = 0 (no cell on the left)" });
      dp[r][c] = top + left;
      t.put(r, c, dp[r][c], "done");
      const deps = [...(r > 0 ? [{ row: r - 1, col: c }] : []), ...(c > 0 ? [{ row: r, col: c - 1 }] : [])];
      t.step("sum", "UPDATE", `dp[${r}][${c}] = fromTop + fromLeft = ${top} + ${left} = ${dp[r][c]}.`, { ...view, deps, caption: `dp[${r}][${c}] = ${top} + ${left} = ${dp[r][c]}`, ops: [hl(r, c)] });
      delete t.vars.fromTop;
      delete t.vars.fromLeft;
    }
    delete t.vars.c;
    t.loops = [rctx(r, false)];
  }
  delete t.vars.r;
  t.loops = [];
  t.step("print", "RESULT", `Prints ${dp[R - 1][C - 1]}: the number of paths from the top-left to the bottom-right.`, { row: R - 1, col: C - 1, caption: `answer = ${dp[R - 1][C - 1]}`, output: [`${dp[R - 1][C - 1]}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<number[][]> {
  const rows = raw.split(/[;/\n]/).map((r) => r.trim()).filter(Boolean);
  if (rows.length === 0) return { ok: false, error: "Type the grid with rows separated by “;”, e.g. 1 1 1; 1 0 1; 1 1 1 (1 = free, 0 = blocked)." };
  if (rows.length > 5) return { ok: false, error: `Too many rows (${rows.length}). Use at most 5.` };
  const g: number[][] = [];
  for (const [k, r] of rows.entries()) {
    const nums = parseIntList(r.replace(/(?<=[01])(?=[01])/g, " "), 5, { min: 0, max: 1 });
    if (!nums.ok) return { ok: false, error: `Row ${k + 1}: use only 0 (blocked) and 1 (free), at most 5 per row.` };
    if (k > 0 && nums.value.length !== g[0].length) return { ok: false, error: `Row ${k + 1} has ${nums.value.length} cells but row 1 has ${g[0].length}. Every row needs the same length.` };
    g.push(nums.value);
  }
  return { ok: true, value: g };
}

export const gridPaths: Lesson<number[][]> = {
  slug: "grid-paths",
  title: "Grid Paths",
  category: "Dynamic Programming",
  difficulty: "Medium",
  intro:
    "How many ways are there to walk from the top-left to the bottom-right of a grid if you may only move right or down, and some cells are blocked? Every cell can be entered from above or from the left, so its path count is the sum of those two neighbours' counts. This is dynamic programming on a 2D table.",
  notice:
    "Two arrows point into the glowing cell: one from the cell above and one from the cell on the left (the fromTop and fromLeft values), and the caption adds them. ■ cells are blocked and always count 0. Faint 0s have not been visited yet; green cells are final.",
  complexity: {
    time: "O(rows × cols)",
    space: "O(rows × cols)",
    why: "Every cell is filled once from two neighbours, so the work is proportional to the table size. The table has one cell per grid cell.",
  },
  java,
  pseudocode,
  defaultInput: "1 1 1; 1 0 1; 1 1 1",
  inputHint: "rows separated by “;”, 1 = free, 0 = blocked, e.g. 1 1 1; 1 0 1; 1 1 1",
  presets: [
    { label: "3 × 3, one obstacle", input: "1 1 1; 1 0 1; 1 1 1" },
    { label: "3 × 4, all free", input: "1 1 1 1; 1 1 1 1; 1 1 1 1" },
    { label: "4 × 4 with walls", input: "1 1 1 1; 1 0 1 0; 1 1 1 1; 0 1 1 1" },
    { label: "Blocked (0 paths)", input: "1 0 1; 0 1 1; 1 1 1" },
  ],
  parseInput: parse,
  trace,
};

export default gridPaths;
