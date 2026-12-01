import { VisualTracer } from "../engine/baseTracer";
import { parseIntList } from "../engine/parse";
import { MAX_STEPS, type CodeLines, type GridVisual, type Lesson, type ParseResult, type Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class RatInAMaze {"],
  ["maze", "    static int[][] maze = {{1, 1, 0}, {0, 1, 1}, {1, 0, 1}}; // 1 = open, 0 = wall (the input box replaces these)"],
  ["rows", "    static int rows = maze.length;"],
  ["cols", "    static int cols = maze[0].length;"],
  ["path", "    static boolean[][] onPath = new boolean[rows][cols];"],
  ["blank0", ""],
  ["decl", "    static boolean solve(int r, int c) {"],
  ["guard", "        if (r >= rows || c >= cols || maze[r][c] == 0) {"],
  ["gret", "            return false;"],
  ["endguard", "        }"],
  ["mark", "        onPath[r][c] = true;"],
  ["goal", "        if (r == rows - 1 && c == cols - 1) {"],
  ["found", "            return true;"],
  ["endgoal", "        }"],
  ["down", "        if (solve(r + 1, c)) {"],
  ["dret", "            return true;"],
  ["enddown", "        }"],
  ["right", "        if (solve(r, c + 1)) {"],
  ["rret", "            return true;"],
  ["endright", "        }"],
  ["back", "        onPath[r][c] = false;"],
  ["fail", "        return false;"],
  ["end", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["go", "        boolean ok = solve(0, 0);"],
  ["print", "        System.out.println(ok ? \"path found\" : \"no path\");"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["maze", "SET maze TO the grid (1 = open, 0 = wall)"],
  ["rows", "SET rows TO the number of rows"],
  ["cols", "SET cols TO the number of columns"],
  ["path", "SET onPath TO a grid of false (the current path)"],
  ["decl", "FUNCTION solve(r, c)"],
  ["guard", "  IF (r, c) is off the grid or a wall THEN"],
  ["gret", "    RETURN false"],
  ["mark", "  ADD (r, c) to the path"],
  ["goal", "  IF (r, c) is the bottom-right cell THEN"],
  ["found", "    RETURN true"],
  ["down", "  IF solve(r + 1, c) (move down) succeeds THEN"],
  ["dret", "    RETURN true"],
  ["right", "  IF solve(r, c + 1) (move right) succeeds THEN"],
  ["rret", "    RETURN true"],
  ["back", "  REMOVE (r, c) from the path   (backtrack)"],
  ["fail", "  RETURN false   (both moves are dead ends)"],
  ["main", "MAIN"],
  ["go", "  SET ok TO solve(0, 0)"],
  ["print", "  PRINT whether a path was found"],
];

export function reference(maze: number[][]): boolean {
  const R = maze.length;
  const C = maze[0].length;
  const go = (r: number, c: number): boolean => {
    if (r >= R || c >= C || maze[r][c] === 0) return false;
    if (r === R - 1 && c === C - 1) return true;
    return go(r + 1, c) || go(r, c + 1);
  };
  return go(0, 0);
}

export function trace(maze: number[][]): Step[] {
  const R = maze.length;
  const C = maze[0].length;
  const onPath = maze.map((row) => row.map(() => false));
  const order: number[][] = maze.map((row) => row.map(() => 0));
  const t = new VisualTracer<GridVisual>({ kind: "grid", cells: [] });
  const frames: string[] = [];
  let depth = 0;
  let cur: { r: number; c: number } | undefined;
  let flash: { r: number; c: number } | undefined;

  const emit = (line: string, tag: Step["tag"], say: string, caption: string, output?: string[]) => {
    t.visual.cells = maze.map((row, r) =>
      row.map((v, c) => {
        const mark = r === 0 && c === 0 ? "S" : r === R - 1 && c === C - 1 ? "E" : "";
        if (flash && flash.r === r && flash.c === c) return { value: "✗", state: "error" as const };
        if (v === 0) return { value: "■", state: "ruled" as const };
        if (onPath[r][c]) return { value: mark, state: "done" as const, order: order[r][c] };
        return { value: mark };
      }),
    );
    t.visual.row = cur?.r;
    t.visual.col = cur?.c;
    t.visual.caption = caption;
    t.visual.stack = [...frames];
    if (cur) (t.vars.r = cur.r, t.vars.c = cur.c);
    else (delete t.vars.r, delete t.vars.c);
    t.emit({ line, tag, say, output });
  };
  const at = (r: number, c: number) => `(${r}, ${c})`;

  function solve(r: number, c: number): boolean {
    cur = { r, c };
    const out = r >= R || c >= C;
    const wall = !out && maze[r][c] === 0;
    emit("guard", "COMPARE", out ? `r >= rows || c >= cols → ${out ? "true" : "false"}: ${at(r, c)} is off the grid.` : wall ? `Not off the grid, but maze[${r}][${c}] == 0 → true: ${at(r, c)} is a wall.` : `Off the grid? no. maze[${r}][${c}] == 0? no → the condition is false: ${at(r, c)} is an open cell.`, out ? `${at(r, c)} is outside the maze` : wall ? `${at(r, c)} is a wall` : `${at(r, c)} is open`);
    if (out || wall) {
      emit("gret", "NOTICE", "return false: this move is blocked. Go back to the cell we came from and try its next move.", `blocked → return false`);
      return false;
    }
    depth++;
    onPath[r][c] = true;
    order[r][c] = depth;
    emit("mark", "UPDATE", `onPath[${r}][${c}] = true: ${at(r, c)} joins the path (step ${depth}).`, `path length ${depth}`);
    const goal = r === R - 1 && c === C - 1;
    emit("goal", "COMPARE", goal ? `r == rows - 1 && c == cols - 1 → true: this is the exit.` : `Is ${at(r, c)} the exit ${at(R - 1, C - 1)}? No.`, goal ? "exit reached!" : `${at(r, c)} is not the exit`);
    if (goal) {
      emit("found", "RESULT", "return true: the exit is reached. The true travels back up the stack and the path stays marked.", "path found");
      return true;
    }
    for (const [dir, line, rline, nr, nc, name] of [["down", "down", "dret", r + 1, c, "down"], ["right", "right", "rret", r, c + 1, "right"]] as const) {
      frames.push(`solve${at(nr, nc)}`);
      emit(line, "LOOP", `Try moving ${name}: solve(${nr}, ${nc}).`, `try ${name} → ${at(nr, nc)}`);
      const ok = solve(nr, nc);
      frames.pop();
      cur = { r, c };
      if (ok) {
        emit(rline, "RESULT", `solve${at(nr, nc)} returned true: moving ${dir} leads to the exit. Keep ${at(r, c)} on the path and return true.`, "part of the path");
        return true;
      }
      emit(line, "NOTICE", `solve${at(nr, nc)} returned false: moving ${name} is a dead end${dir === "down" ? ", try right next." : "."}`, `${name} is a dead end`);
    }
    onPath[r][c] = false;
    flash = { r, c };
    depth--;
    emit("back", "UPDATE", `BACKTRACK: both moves failed, so onPath[${r}][${c}] = false. ${at(r, c)} leaves the path (✗).`, `${at(r, c)} removed from the path`);
    flash = undefined;
    emit("fail", "RESULT", `return false: no path from ${at(r, c)}. The caller will try its other move.`, "dead end → return false");
    return false;
  }

  frames.push("solve(0, 0)");
  cur = { r: 0, c: 0 };
  emit("go", "CONCEPT", `A rat starts at the top-left (S) and wants the bottom-right (E), moving only down or right through open cells (1). Backtracking: try down first, then right; if both fail, step back and let the previous cell try its other move.`, `maze ${R}×${C}`);
  const ok = solve(0, 0);
  frames.pop();
  cur = undefined;
  t.vars.ok = ok;
  emit("print", "RESULT", ok ? "Prints path found: the green cells are the route." : "Prints no path: every route was a dead end.", ok ? "path found" : "no path", [ok ? "path found" : "no path"]);
  return t.steps;
}

function parse(raw: string): ParseResult<number[][]> {
  const rows = raw.split(/[;/\n]/).map((r) => r.trim()).filter(Boolean);
  if (rows.length === 0) return { ok: false, error: "Type the maze with rows separated by “;”, e.g. 1 1 0; 0 1 1; 1 0 1 (1 = open, 0 = wall)." };
  if (rows.length > 4) return { ok: false, error: `Too many rows (${rows.length}). Use at most 4.` };
  const maze: number[][] = [];
  for (const [k, r] of rows.entries()) {
    const nums = parseIntList(r.replace(/(?<=[01])(?=[01])/g, " "), 4, { min: 0, max: 1 });
    if (!nums.ok) return { ok: false, error: `Row ${k + 1}: use only 0 (wall) and 1 (open), at most 4 per row.` };
    if (k > 0 && nums.value.length !== maze[0].length) return { ok: false, error: `Row ${k + 1} has ${nums.value.length} cells but row 1 has ${maze[0].length}. Every row needs the same length.` };
    maze.push(nums.value);
  }
  if (maze[0][0] === 0) return { ok: false, error: "The start (top-left cell) must be open (1)." };
  if (maze[maze.length - 1][maze[0].length - 1] === 0) return { ok: false, error: "The exit (bottom-right cell) must be open (1)." };
  if (trace(maze).length > MAX_STEPS) return { ok: false, error: "This maze needs too many animation steps. Use a smaller or more open maze." };
  return { ok: true, value: maze };
}

export const ratMaze: Lesson<number[][]> = {
  slug: "rat-in-a-maze",
  title: "Rat in a Maze",
  category: "Backtracking",
  difficulty: "Medium",
  intro:
    "A rat must get from the top-left corner to the bottom-right corner of a maze, moving only down or right through open cells. Backtracking tries a move, follows it as far as it goes, and if it hits a wall or a dead end, retreats and tries the next move.",
  notice:
    "Green cells with numbers are the current path (the number is the step). The glowing cell is where the running call is. ■ is a wall. When both moves of a cell fail, it flashes ✗ and is removed from the path: that is the backtrack. The call stack on the right lists the cells that are still waiting for their moves.",
  complexity: {
    time: "O(2^(r + c))",
    space: "O(r + c)",
    why: "Each cell tries two moves, so without remembering failures the search can visit the same cell by many different routes: up to 2^(r + c) calls in the worst case. The path never grows beyond r + c cells, which bounds the recursion depth.",
  },
  java,
  pseudocode,
  defaultInput: "1 1 0; 0 1 1; 1 0 1",
  inputHint: "rows separated by “;”, 1 = open, 0 = wall, e.g. 1 1 0; 0 1 1; 1 0 1",
  presets: [
    { label: "3 × 3 with a detour", input: "1 1 0; 0 1 1; 1 0 1" },
    { label: "Dead ends first", input: "1 1 1 0; 1 0 1 1; 1 1 0 1; 0 1 1 1" },
    { label: "Open 3 × 3", input: "1 1 1; 1 1 1; 1 1 1" },
    { label: "Blocked (no path)", input: "1 0 1; 1 1 0; 0 1 1" },
  ],
  parseInput: parse,
  trace,
};

export default ratMaze;
