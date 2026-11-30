import { VisualTracer } from "../engine/baseTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, GridVisual, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class Grid2D {"],
  ["main", "    public static void main(String[] args) {"],
  ["gdecl", "        int[][] grid = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}}; // the input box replaces these values"],
  ["rfor", "        for (int r = 0; r < grid.length; r++) {"],
  ["rsum0", "            int rowSum = 0;"],
  ["rcfor", "            for (int c = 0; c < grid[r].length; c++) {"],
  ["radd", "                rowSum += grid[r][c];"],
  ["rcend", "            }"],
  ["rprint", "            System.out.println(\"Row \" + r + \" sum = \" + rowSum);"],
  ["rend", "        }"],
  ["cfor", "        for (int c = 0; c < grid[0].length; c++) {"],
  ["csum0", "            int colSum = 0;"],
  ["crfor", "            for (int r = 0; r < grid.length; r++) {"],
  ["cadd", "                colSum += grid[r][c];"],
  ["crend", "            }"],
  ["print", "            System.out.println(\"Column \" + c + \" sum = \" + colSum);"],
  ["cend", "        }"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["gdecl", "  SET grid TO the table of numbers (rows × columns)"],
  ["rfor", "  REPEAT for each row r FROM 0 WHILE r < number of rows"],
  ["rsum0", "    SET rowSum TO 0"],
  ["rcfor", "    REPEAT for each column c IN this row"],
  ["radd", "      ADD grid[r][c] TO rowSum"],
  ["rcend", "    END REPEAT"],
  ["rprint", "    PRINT the row's sum"],
  ["rend", "  END REPEAT"],
  ["cfor", "  REPEAT for each column c FROM 0 WHILE c < number of columns"],
  ["csum0", "    SET colSum TO 0"],
  ["crfor", "    REPEAT for each row r"],
  ["cadd", "      ADD grid[r][c] TO colSum"],
  ["crend", "    END REPEAT"],
  ["print", "    PRINT the column's sum"],
  ["cend", "  END REPEAT"],
];

export function trace(g: number[][]): Step[] {
  const R = g.length;
  const C = g[0].length;
  const t = new VisualTracer<GridVisual>({ kind: "grid", cells: g.map((row) => row.map((value) => ({ value }))) });
  const cell = (r: number, c: number) => t.visual.cells[r][c];
  const hl = (r: number, c: number) => ({ t: "highlight" as const, target: { id: `g${r}:${c}` } });
  const reset = () => {
    for (const row of t.visual.cells) for (const x of row) (x.state = undefined), (x.order = undefined);
    t.visual.row = t.visual.col = t.visual.markRow = t.visual.markCol = undefined;
  };

  t.emit({ line: "gdecl", tag: "CONCEPT", say: `A 2D array is an array of arrays: ${R} row${R > 1 ? "s" : ""} of ${C} value${C > 1 ? "s" : ""}. grid[r][c] means row r, column c, both counted from 0. grid.length is the number of rows; grid[r].length is the number of columns in row r.` });

  // ---------- row by row ----------
  let order = 0;
  const rctx = (r: number, fin: boolean): LoopCtx => ({ id: "for-r", label: "for r (rows)", iteration: fin ? R : r + 1, total: R, vars: { r }, finished: fin });
  for (let r = 0; ; r++) {
    const go = r < R;
    t.vars.r = r;
    t.loops = [rctx(r, !go)];
    t.visual.markRow = go ? r : undefined;
    t.emit({ line: "rfor", tag: go ? "LOOP" : "NOTICE", say: go ? (r === 0 ? `Row-by-row pass. r = 0: start with the first row. Check 0 < grid.length (0 < ${R}) → true.` : `r++ makes r = ${r}. Check ${r} < ${R} → true: next row.`) : `r++ makes r = ${r}. Check ${r} < ${R} → false. All rows done. Now the same table, column by column.` });
    if (!go) break;
    let rowSum = 0;
    t.vars.rowSum = rowSum;
    t.emit({ line: "rsum0", tag: "UPDATE", say: "rowSum = 0: a fresh total for this row." });
    const cctx = (c: number, fin: boolean): LoopCtx => ({ id: "for-c", label: "for c (columns)", iteration: fin ? C : c + 1, total: C, vars: { c }, finished: fin });
    for (let c = 0; ; c++) {
      const gc = c < C;
      t.vars.c = c;
      t.loops = [rctx(r, false), cctx(c, !gc)];
      t.visual.row = gc ? r : undefined;
      t.visual.col = gc ? c : undefined;
      t.emit({ line: "rcfor", tag: gc ? "LOOP" : "NOTICE", say: gc ? (c === 0 ? `Inner loop: c = 0, the first column of row ${r}. Check 0 < grid[${r}].length (0 < ${C}) → true.` : `c++ makes c = ${c}. Check ${c} < ${C} → true.`) : `c++ makes c = ${c}. Check ${c} < ${C} → false: row ${r} is finished.` });
      if (!gc) break;
      const before = rowSum;
      rowSum += g[r][c];
      t.vars.rowSum = rowSum;
      cell(r, c).state = "done";
      cell(r, c).order = ++order;
      t.emit({ line: "radd", tag: "UPDATE", say: `rowSum += grid[${r}][${c}] → ${before} + ${g[r][c]} = ${rowSum}. This is the ${order}${order === 1 ? "st" : order === 2 ? "nd" : order === 3 ? "rd" : "th"} cell visited (number in the corner): the table is read row by row, left to right.`, ops: [hl(r, c)] });
    }
    delete t.vars.c;
    t.visual.row = t.visual.col = undefined;
    t.loops = [rctx(r, false)];
    t.emit({ line: "rprint", tag: "RESULT", say: `Row ${r} sum = ${rowSum}.`, output: [`Row ${r} sum = ${rowSum}`] });
    delete t.vars.rowSum;
  }
  delete t.vars.r;
  t.loops = [];

  // ---------- column by column ----------
  reset();
  order = 0;
  const kctx = (c: number, fin: boolean): LoopCtx => ({ id: "for-cc", label: "for c (columns)", iteration: fin ? C : c + 1, total: C, vars: { c }, finished: fin });
  for (let c = 0; ; c++) {
    const go = c < C;
    t.vars.c = c;
    t.loops = [kctx(c, !go)];
    t.visual.markCol = go ? c : undefined;
    t.emit({ line: "cfor", tag: go ? "LOOP" : "RESULT", say: go ? (c === 0 ? `Column-by-column pass. c = 0: start with the first column. Check 0 < grid[0].length (0 < ${C}) → true.` : `c++ makes c = ${c}. Check ${c} < ${C} → true: next column.`) : `c++ makes c = ${c}. Check ${c} < ${C} → false. Both passes are done: the same cells were read twice. The loop on the outside decides the reading order, and row-major order (rows outside) matches how Java stores a 2D array.` });
    if (!go) break;
    let colSum = 0;
    t.vars.colSum = colSum;
    t.emit({ line: "csum0", tag: "UPDATE", say: "colSum = 0: a fresh total for this column." });
    const rctx2 = (r: number, fin: boolean): LoopCtx => ({ id: "for-rr", label: "for r (rows)", iteration: fin ? R : r + 1, total: R, vars: { r }, finished: fin });
    for (let r = 0; ; r++) {
      const gr = r < R;
      t.vars.r = r;
      t.loops = [kctx(c, false), rctx2(r, !gr)];
      t.visual.row = gr ? r : undefined;
      t.visual.col = gr ? c : undefined;
      t.emit({ line: "crfor", tag: gr ? "LOOP" : "NOTICE", say: gr ? (r === 0 ? `Inner loop: r = 0, the top of column ${c}. Check 0 < grid.length (0 < ${R}) → true.` : `r++ makes r = ${r}. Check ${r} < ${R} → true.`) : `r++ makes r = ${r}. Check ${r} < ${R} → false: column ${c} is finished.` });
      if (!gr) break;
      const before = colSum;
      colSum += g[r][c];
      t.vars.colSum = colSum;
      cell(r, c).state = "done";
      cell(r, c).order = ++order;
      t.emit({ line: "cadd", tag: "UPDATE", say: `colSum += grid[${r}][${c}] → ${before} + ${g[r][c]} = ${colSum}. Cell number ${order}: now the table is read top to bottom, column by column.`, ops: [hl(r, c)] });
    }
    delete t.vars.r;
    t.visual.row = t.visual.col = undefined;
    t.loops = [kctx(c, false)];
    t.emit({ line: "print", tag: "RESULT", say: `Column ${c} sum = ${colSum}.`, output: [`Column ${c} sum = ${colSum}`] });
    delete t.vars.colSum;
  }
  return t.steps;
}

function parse(raw: string): ParseResult<number[][]> {
  const rows = raw.split(/[;/\n]/).map((r) => r.trim()).filter(Boolean);
  if (rows.length === 0) return { ok: false, error: "Type the table with rows separated by “;”, e.g. 1 2 3; 4 5 6; 7 8 9." };
  if (rows.length > 4) return { ok: false, error: `Too many rows (${rows.length}). Use at most 4.` };
  const grid: number[][] = [];
  for (const [k, r] of rows.entries()) {
    const nums = parseIntList(r, 5);
    if (!nums.ok) return { ok: false, error: `Row ${k + 1}: ${nums.error}` };
    if (k > 0 && nums.value.length !== grid[0].length) return { ok: false, error: `Row ${k + 1} has ${nums.value.length} numbers but row 1 has ${grid[0].length}. Every row needs the same length.` };
    grid.push(nums.value);
  }
  return { ok: true, value: grid };
}

export const grid2d: Lesson<number[][]> = {
  slug: "2d-arrays",
  title: "2D Arrays",
  category: "Arrays",
  difficulty: "Easy",
  intro:
    "A 2D array is a table: an array whose elements are themselves arrays (the rows). grid[r][c] picks row r, then column c. Visiting every cell needs two nested loops, and which loop is on the outside decides whether you read the table row by row or column by column.",
  notice:
    "The corner number is the order in which cells are visited. In the first pass the row loop is outside, so the numbers run along rows; in the second pass the column loop is outside, so they run down columns. The tinted row or column is the one the outer loop is on.",
  complexity: {
    time: "O(rows × columns)",
    space: "O(1)",
    why: "Each pass visits every one of the rows × columns cells exactly once, doing a single addition per cell. Only a few counters and one running sum are stored.",
  },
  java,
  pseudocode,
  defaultInput: "1 2 3; 4 5 6; 7 8 9",
  inputHint: "rows separated by “;”, e.g. 1 2 3; 4 5 6; 7 8 9",
  presets: [
    { label: "3 × 3", input: "1 2 3; 4 5 6; 7 8 9" },
    { label: "Wide (2 × 4)", input: "1 2 3 4; 5 6 7 8" },
    { label: "Single row", input: "4 8 15 16 23" },
    { label: "Single column", input: "3; 1; 4" },
  ],
  parseInput: parse,
  trace,
};

export default grid2d;
