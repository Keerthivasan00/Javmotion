import { VisualTracer } from "../engine/baseTracer";
import { parseOneInt } from "../engine/parse";
import type { CodeLines, GridVisual, Lesson, LoopCtx, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class NQueens {"],
  ["n", "    static int n = 4; // the input box replaces this value"],
  ["qc", "    static int[] queenCol = new int[n];"],
  ["ct", "    static boolean[] colTaken = new boolean[n];"],
  ["dd", "    static boolean[] diagDown = new boolean[2 * n - 1]; // row - col + n - 1"],
  ["du", "    static boolean[] diagUp = new boolean[2 * n - 1];   // row + col"],
  ["blank1", ""],
  ["decl", "    static boolean solve(int row) {"],
  ["base", "        if (row == n) {"],
  ["found", "            return true;"],
  ["endbase", "        }"],
  ["for", "        for (int col = 0; col < n; col++) {"],
  ["check", "            if (colTaken[col] || diagDown[row - col + n - 1] || diagUp[row + col]) {"],
  ["skip", "                continue;"],
  ["endcheck", "            }"],
  ["place", "            queenCol[row] = col;"],
  ["mark", "            colTaken[col] = diagDown[row - col + n - 1] = diagUp[row + col] = true;"],
  ["rec", "            if (solve(row + 1)) {"],
  ["yes", "                return true;"],
  ["endrec", "            }"],
  ["unmark", "            colTaken[col] = diagDown[row - col + n - 1] = diagUp[row + col] = false;"],
  ["endfor", "        }"],
  ["fail", "        return false;"],
  ["end", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["go", "        boolean ok = solve(0);"],
  ["print", "        System.out.println(ok ? Arrays.toString(queenCol) : \"no solution\");"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["n", "SET n TO the board size"],
  ["qc", "SET queenCol TO a list: the column of the queen in each row"],
  ["ct", "SET colTaken TO n flags: column has a queen"],
  ["dd", "SET diagDown TO flags for the ↘ diagonals"],
  ["du", "SET diagUp TO flags for the ↙ diagonals"],
  ["decl", "FUNCTION solve(row)"],
  ["base", "  IF row is past the last row THEN"],
  ["found", "    RETURN true   (every row has a queen)"],
  ["for", "  REPEAT for each column col of this row"],
  ["check", "    IF the column or a diagonal already has a queen THEN"],
  ["skip", "      SKIP this column"],
  ["place", "    PLACE a queen: queenCol[row] = col"],
  ["mark", "    MARK its column and both diagonals as taken"],
  ["rec", "    IF solve(row + 1) succeeds THEN"],
  ["yes", "      RETURN true"],
  ["unmark", "    UNMARK the column and diagonals   (backtrack: remove the queen)"],
  ["fail", "  RETURN false   (no column works in this row)"],
  ["main", "MAIN"],
  ["go", "  SET ok TO solve(0)"],
  ["print", "  PRINT the queen columns, or \"no solution\""],
];

/** First solution found by the same search (queen column of every row), or null. */
export function reference(n: number): number[] | null {
  const q: number[] = [];
  const go = (row: number): boolean => {
    if (row === n) return true;
    for (let c = 0; c < n; c++) {
      if (q.some((qc, r) => qc === c || Math.abs(qc - c) === row - r)) continue;
      q.push(c);
      if (go(row + 1)) return true;
      q.pop();
    }
    return false;
  };
  return go(0) ? q : null;
}

export function trace(n: number): Step[] {
  const t = new VisualTracer<GridVisual>({ kind: "grid", cells: [], rowLabels: undefined });
  const queenCol: number[] = Array(n).fill(0);
  const colTaken: boolean[] = Array(n).fill(false);
  const dd: boolean[] = Array(2 * n - 1).fill(false);
  const du: boolean[] = Array(2 * n - 1).fill(false);
  const placed: number[] = Array(n).fill(-1);
  const frames: string[] = [];
  const loops: LoopCtx[] = [];
  const ddi = (r: number, c: number) => r - c + n - 1;
  let curRow: number | undefined;
  let curCol: number | undefined;
  let bad: { r: number; c: number } | undefined;

  const draw = (caption: string, focus = true) => {
    const cells = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => {
        if (placed[r] === c) return { value: "♛", state: "done" as const };
        if (bad && bad.r === r && bad.c === c) return { value: "✗", state: "error" as const };
        const attacked = placed[r] !== -1 || colTaken[c] || dd[ddi(r, c)] || du[r + c];
        return { value: "", state: attacked ? ("ruled" as const) : undefined };
      }),
    );
    t.visual.cells = cells;
    t.visual.row = focus ? curRow : undefined;
    t.visual.col = focus ? curCol : undefined;
    t.visual.markRow = curRow;
    t.visual.caption = caption;
    t.visual.stack = [...frames];
    t.loops = loops.map((l) => ({ ...l, vars: { ...l.vars } }));
    t.vars.queens = `[${placed.map((p) => (p < 0 ? "·" : p)).join(", ")}]`;
  };
  const emit = (line: string, tag: Step["tag"], say: string, caption: string, focus = true, output?: string[]) => {
    draw(caption, focus);
    t.emit({ line, tag, say, output });
  };

  function solve(row: number): boolean {
    curRow = row;
    curCol = undefined;
    t.vars.row = row;
    delete t.vars.col;
    const atEnd = row === n;
    emit("base", "COMPARE" as Step["tag"], atEnd ? `row == n? ${row} == ${n} → true: every row has a queen.` : `row == n? ${row} == ${n} → false: row ${row} still needs a queen.`, atEnd ? "all rows filled" : `placing a queen in row ${row}`, false);
    if (atEnd) {
      emit("found", "RESULT", "return true: a complete placement was found. The true travels back up through every waiting call, and nobody undoes anything.", "solution found!", false);
      return true;
    }
    const ctx = (col: number, fin: boolean): LoopCtx => ({ id: `for-col@${row}`, label: `row ${row}: for col`, iteration: fin ? n : col + 1, total: n, vars: { col }, finished: fin });
    for (let col = 0; ; col++) {
      const go = col < n;
      t.vars.col = col;
      curCol = go ? col : undefined;
      loops[row] = ctx(col, !go);
      emit("for", go ? "LOOP" : "NOTICE", go ? `col = ${col}: try a queen at row ${row}, column ${col}. Check ${col} < ${n} → true.` : `col = ${col}: ${col} < ${n} → false. No column of row ${row} works, so the previous queen must move.`, go ? `try (${row}, ${col})` : `row ${row}: every column tried`, go);
      if (!go) break;
      const why = colTaken[col] ? `colTaken[${col}] is true: column ${col} already has a queen` : dd[ddi(row, col)] ? `diagDown[${ddi(row, col)}] is true: a queen on the same ↘ diagonal` : du[row + col] ? `diagUp[${row + col}] is true: a queen on the same ↙ diagonal` : "";
      const conflict = why !== "";
      if (conflict) bad = { r: row, c: col };
      emit("check", "COMPARE", conflict ? `colTaken[${col}] || diagDown[${ddi(row, col)}] || diagUp[${row + col}] → true. Another queen attacks this square.` : `colTaken[${col}] = false, diagDown[${ddi(row, col)}] = false, diagUp[${row + col}] = false → the condition is false: the square is safe.`, conflict ? `✗ ${why}` : "✓ column and both diagonals are free");
      if (conflict) {
        emit("skip", "NOTICE", `continue: skip column ${col} and try the next one.`, `skip (${row}, ${col})`);
        bad = undefined;
        continue;
      }
      queenCol[row] = col;
      placed[row] = col;
      t.vars.queens = `[${placed.map((p) => (p < 0 ? "·" : p)).join(", ")}]`;
      emit("place", "UPDATE", `queenCol[${row}] = ${col}: put the queen of row ${row} in column ${col}.`, `♛ at (${row}, ${col})`);
      colTaken[col] = dd[ddi(row, col)] = du[row + col] = true;
      emit("mark", "UPDATE", `Mark column ${col}, diagDown[${ddi(row, col)}] and diagUp[${row + col}] as taken. The faint squares are the ones this queen now attacks.`, "column + diagonals marked");
      frames.push(`solve(${row + 1})`);
      curCol = undefined;
      emit("rec", "LOOP", `Recurse: solve(${row + 1}) places the queen of the next row.`, `calling solve(${row + 1})`, false);
      const ok = solve(row + 1);
      frames.pop();
      curRow = row;
      curCol = col;
      t.vars.row = row;
      t.vars.col = col;
      if (ok) {
        emit("yes", "RESULT", `solve(${row + 1}) returned true, so this row's queen stays too: return true.`, `queen of row ${row} stays`, false);
        return true;
      }
      emit("rec", "NOTICE", `solve(${row + 1}) returned false: row ${row + 1} had no safe square with the queen at (${row}, ${col}). Undo that queen.`, `solve(${row + 1}) failed → backtrack`, false);
      colTaken[col] = dd[ddi(row, col)] = du[row + col] = false;
      placed[row] = -1;
      emit("unmark", "UPDATE", `BACKTRACK: clear column ${col} and both diagonals; the queen leaves row ${row}. The loop moves on to column ${col + 1}.`, `queen removed from (${row}, ${col})`);
    }
    loops.length = row;
    emit("fail", "RESULT", `return false: row ${row} cannot hold a queen with the queens above it.`, `row ${row} impossible`, false);
    return false;
  }

  frames.push("solve(0)");
  emit("go", "CONCEPT", `Place ${n} queens on a ${n}×${n} board so that none attacks another (same row, column or diagonal). Fill one row at a time; when a row has no safe square, go back and move the previous queen (backtracking).`, `${n} queens, ${n}×${n} board`, false);
  const ok = solve(0);
  frames.pop();
  curRow = curCol = undefined;
  loops.length = 0;
  t.vars.ok = ok;
  delete t.vars.row;
  delete t.vars.col;
  const text = ok ? `[${queenCol.join(", ")}]` : "no solution";
  emit("print", "RESULT", ok ? `Prints ${text}: the queen of each row is in that column.` : `Prints "no solution": every placement was tried and failed.`, ok ? `columns ${text}` : "no solution", false, [text]);
  return t.steps;
}

export const nQueens: Lesson<number> = {
  slug: "n-queens",
  title: "N-Queens",
  category: "Backtracking",
  difficulty: "Hard",
  intro:
    "Place n queens on an n×n board so that no two attack each other. Backtracking puts one queen per row: for each column it checks the column and both diagonals, places the queen, and recurses to the next row. When a row has no safe square, the recursion returns and the previous queen is moved.",
  notice:
    "♛ is a placed queen. Faint dashed squares are attacked by a queen already on the board, and the check line tests exactly those flags. ✗ marks the square that was just rejected. When a row runs out of columns, the queen above is removed (backtrack) and moves one column to the right. The call stack lists the rows that are still waiting.",
  complexity: {
    time: "O(n!)",
    space: "O(n)",
    why: "Row 0 has n choices, row 1 at most n − 1 safe ones, and so on, so the search tree has at most about n! leaves; the pruning only makes it smaller. The flags make each safety check O(1), and only the n queens plus the recursion depth are stored.",
  },
  java,
  pseudocode,
  defaultInput: "4",
  inputHint: "board size n (1–5), e.g. 4",
  presets: [
    { label: "4 × 4", input: "4" },
    { label: "5 × 5", input: "5" },
    { label: "3 × 3 (no solution)", input: "3" },
    { label: "1 × 1", input: "1" },
  ],
  parseInput: (raw) => parseOneInt(raw, "Board size", 1, 5),
  trace,
};

export default nQueens;
