import { hl, DpTracer } from "../engine/dpKit";
import { parseOneInt } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class Tabulation {"],
  ["main", "    public static void main(String[] args) {"],
  ["ndecl", "        int n = 8; // the input box replaces this value"],
  ["alloc", "        int[] dp = new int[n + 1];"],
  ["d0", "        dp[0] = 0;"],
  ["d1", "        dp[1] = 1;"],
  ["for", "        for (int i = 2; i <= n; i++) {"],
  ["calc", "            dp[i] = dp[i - 1] + dp[i - 2];"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"fib(\" + n + \") = \" + dp[n]);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["ndecl", "  SET n TO the input"],
  ["alloc", "  CREATE a table dp with n + 1 cells"],
  ["d0", "  SET dp[0] TO 0   (smallest case)"],
  ["d1", "  SET dp[1] TO 1   (smallest case)"],
  ["for", "  REPEAT for each i FROM 2 WHILE i ≤ n"],
  ["calc", "    SET dp[i] TO dp[i − 1] + dp[i − 2]"],
  ["print", "  PRINT dp[n]"],
];

export const reference = (n: number): number => {
  const dp = [0, 1];
  for (let i = 2; i <= n; i++) dp[i] = dp[i - 1] + dp[i - 2];
  return dp[n];
};

export function trace(n: number): Step[] {
  const t = new DpTracer([Array.from({ length: n + 1 }, () => ({ value: 0 as number | string | null, state: "ruled" as const }))], { rowLabels: ["dp"], colLabels: Array.from({ length: n + 1 }, (_, k) => `[${k}]`) });
  const dp: number[] = Array(n + 1).fill(0);
  t.vars.n = n;
  t.emit({ line: "ndecl", tag: "CONCEPT", say: `Tabulation (bottom-up DP): instead of recursing from n down, fill a table from the smallest subproblem up, so every value needed is already there. Here n = ${n}.` });
  t.emit({ line: "alloc", tag: "UPDATE", say: `dp = new int[${n + 1}]: one cell per subproblem fib(0)..fib(${n}). Java starts them all at 0 (faint).` });
  dp[0] = 0;
  t.put(0, 0, 0, "done");
  t.step("d0", "UPDATE", "dp[0] = 0: the first base case.", { row: 0, col: 0, caption: "dp[0] = 0", ops: [hl(0, 0)] });
  dp[1] = 1;
  t.put(0, 1, 1, "done");
  t.step("d1", "UPDATE", "dp[1] = 1: the second base case. Everything else will be built from these two.", { row: 0, col: 1, caption: "dp[1] = 1", ops: [hl(0, 1)] });
  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? Math.max(n - 1, 0) : i - 1, total: Math.max(n - 1, 0), vars: { i }, finished: fin });
  for (let i = 2; ; i++) {
    const go = i <= n;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    t.step("for", go ? "LOOP" : "NOTICE", go ? `i = ${i}: fill cell ${i}. Check ${i} <= ${n} → true.` : `i = ${i}: ${i} <= ${n} → false. The table is complete.`, { markCol: go ? i : undefined });
    if (!go) break;
    dp[i] = dp[i - 1] + dp[i - 2];
    t.put(0, i, dp[i], "done");
    t.step("calc", "UPDATE", `dp[${i}] = dp[${i - 1}] + dp[${i - 2}] = ${dp[i - 1]} + ${dp[i - 2]} = ${dp[i]}. The two cells it needs were filled in earlier iterations: no recursion, no repeated work.`, {
      row: 0,
      col: i,
      deps: [{ row: 0, col: i - 1 }, { row: 0, col: i - 2 }],
      caption: `dp[${i}] = dp[${i - 1}] + dp[${i - 2}] = ${dp[i - 1]} + ${dp[i - 2]} = ${dp[i]}`,
      ops: [hl(0, i)],
    });
  }
  delete t.vars.i;
  t.loops = [];
  t.step("print", "RESULT", `Prints fib(${n}) = ${dp[n]}. The answer is the last cell.`, { row: 0, col: n, caption: `fib(${n}) = dp[${n}] = ${dp[n]}`, output: [`fib(${n}) = ${dp[n]}`] });
  return t.steps;
}

export const tabulation: Lesson<number> = {
  slug: "tabulation",
  title: "Tabulation",
  category: "Dynamic Programming",
  difficulty: "Medium",
  intro:
    "Tabulation is dynamic programming done bottom-up: create a table with one cell per subproblem, fill the smallest cases first, and let a plain loop compute each later cell from cells that are already filled. There is no recursion and no cache lookup, just an array and a loop.",
  notice:
    "The blue arrows point from the cells a value is computed from to the glowing cell being filled, and the formula under the table spells it out with the real numbers. Cells fill strictly left to right, so a cell's inputs are always ready.",
  complexity: {
    time: "O(n)",
    space: "O(n)",
    why: "The loop runs n − 1 times and each iteration does one addition. The table has n + 1 cells. (Only the last two cells are ever needed, so the space can be cut to O(1).)",
  },
  java,
  pseudocode,
  defaultInput: "8",
  inputHint: "n (1–12), e.g. 8",
  presets: [
    { label: "fib(8)", input: "8" },
    { label: "fib(12)", input: "12" },
    { label: "fib(2)", input: "2" },
    { label: "fib(1) (loop never runs)", input: "1" },
  ],
  parseInput: (raw) => parseOneInt(raw, "n", 1, 12),
  trace,
};

export default tabulation;
