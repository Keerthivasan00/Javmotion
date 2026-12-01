import { DpTracer, hl } from "../engine/dpKit";
import { parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class ClimbingStairs {"],
  ["main", "    public static void main(String[] args) {"],
  ["ndecl", "        int n = 5; // the input box replaces these values"],
  ["kdecl", "        int k = 2; // you may climb 1..k stairs at a time"],
  ["alloc", "        int[] dp = new int[n + 1];"],
  ["d0", "        dp[0] = 1;"],
  ["for", "        for (int i = 1; i <= n; i++) {"],
  ["jfor", "            for (int j = 1; j <= k && j <= i; j++) {"],
  ["add", "                dp[i] += dp[i - j];"],
  ["endj", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(dp[n]);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["ndecl", "  SET n TO the number of stairs"],
  ["kdecl", "  SET k TO the largest step size"],
  ["alloc", "  CREATE a table dp with n + 1 cells (all 0)"],
  ["d0", "  SET dp[0] TO 1   (one way to stand at the bottom: do nothing)"],
  ["for", "  REPEAT for each stair i FROM 1 WHILE i ≤ n"],
  ["jfor", "    REPEAT for each step size j FROM 1 WHILE j ≤ k and j ≤ i"],
  ["add", "      ADD dp[i − j] TO dp[i]   (last step was j stairs)"],
  ["print", "  PRINT dp[n]"],
];

export function reference(n: number, k: number): number {
  const dp = Array(n + 1).fill(0);
  dp[0] = 1;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= k && j <= i; j++) dp[i] += dp[i - j];
  return dp[n];
}

type Input = { n: number; k: number };

export function trace({ n, k }: Input): Step[] {
  const t = new DpTracer([Array.from({ length: n + 1 }, () => ({ value: 0 as number | string | null, state: "ruled" as const }))], { rowLabels: ["ways"], colLabels: Array.from({ length: n + 1 }, (_, s) => `${s}`) });
  const dp: number[] = Array(n + 1).fill(0);
  t.vars.n = n;
  t.emit({ line: "ndecl", tag: "CONCEPT", say: `How many different ways are there to climb ${n} stairs taking 1 to ${k} stairs per move? dp[i] = number of ways to reach stair i. The last move came from stair i − j for some step size j, so dp[i] is the sum of dp[i − j].` });
  t.vars.k = k;
  t.emit({ line: "kdecl", tag: "UPDATE", say: `k = ${k}: a move may be 1${k > 1 ? `, …, ${k}` : ""} stair${k > 1 ? "s" : ""}.` });
  t.emit({ line: "alloc", tag: "UPDATE", say: `dp = new int[${n + 1}]: cell i will hold the number of ways to reach stair i; Java starts all cells at 0 (faint).` });
  dp[0] = 1;
  t.put(0, 0, 1, "done");
  t.step("d0", "UPDATE", "dp[0] = 1: there is exactly one way to be at the bottom: don't move. Every other cell is built from this seed.", { row: 0, col: 0, caption: "dp[0] = 1", ops: [hl(0, 0)] });
  const octx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i (stair)", iteration: fin ? n : i, total: n, vars: { i }, finished: fin });
  for (let i = 1; ; i++) {
    const go = i <= n;
    t.vars.i = i;
    t.loops = [octx(i, !go)];
    t.step("for", go ? "LOOP" : "NOTICE", go ? `i = ${i}: count the ways to reach stair ${i}. Check ${i} <= ${n} → true.` : `i = ${i}: ${i} <= ${n} → false. Every stair is counted.`, { markCol: go ? i : undefined });
    if (!go) break;
    const steps = Math.min(k, i);
    const jctx = (j: number, fin: boolean): LoopCtx => ({ id: "for-j", label: "for j (step size)", iteration: fin ? steps : j, total: steps, vars: { j }, finished: fin });
    const used: number[] = [];
    for (let j = 1; ; j++) {
      const gj = j <= k && j <= i;
      t.vars.j = j;
      t.loops = [octx(i, false), jctx(j, !gj)];
      const cond = `${j} <= ${k} && ${j} <= ${i}`;
      if (!gj) {
        const terms = used.map((u) => `dp[${i - u}]`).join(" + ");
        const nums = used.map((u) => dp[i - u]).join(" + ");
        t.step("jfor", "NOTICE", `j = ${j}: ${cond} → false (${j > k ? `a move is at most ${k} stairs` : `cannot step below stair 0`}). Stair ${i} is done.`, {
          row: 0,
          col: i,
          deps: used.map((u) => ({ row: 0, col: i - u })),
          caption: `dp[${i}] = ${terms} = ${nums} = ${dp[i]}`,
          markCol: i,
        });
        break;
      }
      t.step("jfor", "LOOP", `j = ${j}: ${cond} → true. Consider a last move of ${j} stair${j > 1 ? "s" : ""}, coming from stair ${i - j}.`, { row: 0, col: i, markCol: i });
      const before = dp[i];
      dp[i] += dp[i - j];
      used.push(j);
      t.put(0, i, dp[i], "done");
      t.step("add", "UPDATE", `dp[${i}] += dp[${i - j}] → ${before} + ${dp[i - j]} = ${dp[i]}. There are ${dp[i - j]} way${dp[i - j] === 1 ? "" : "s"} to reach stair ${i - j}, and each extends by one ${j}-stair move.`, {
        row: 0,
        col: i,
        deps: [{ row: 0, col: i - j }],
        caption: `dp[${i}] += dp[${i - j}]  →  ${before} + ${dp[i - j]} = ${dp[i]}`,
        ops: [hl(0, i)],
      });
    }
    delete t.vars.j;
    t.loops = [octx(i, false)];
  }
  delete t.vars.i;
  t.loops = [];
  t.step("print", "RESULT", `Prints ${dp[n]}: there are ${dp[n]} way${dp[n] === 1 ? "" : "s"} to climb ${n} stairs.`, { row: 0, col: n, caption: `answer = dp[${n}] = ${dp[n]}`, output: [`${dp[n]}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<Input> {
  const p = splitParts(raw, 2, "5 | 2");
  if (!p.ok) return p;
  const n = parseOneInt(p.value[0], "Number of stairs", 1, 10);
  if (!n.ok) return n;
  const k = parseOneInt(p.value[1], "Largest step size", 1, 4);
  if (!k.ok) return k;
  return { ok: true, value: { n: n.value, k: k.value } };
}

export const climbingStairs: Lesson<Input> = {
  slug: "climbing-stairs",
  title: "Climbing Stairs",
  category: "Dynamic Programming",
  difficulty: "Easy",
  intro:
    "You climb n stairs, taking 1 to k stairs per move. How many different sequences of moves reach the top? The key: the last move came from some earlier stair, so ways(i) is the sum of ways(i − j) over every allowed move size j. With k = 2 this is the Fibonacci sequence.",
  notice:
    "While the inner loop runs, one arrow at a time points from stair i − j to stair i and the cell grows by that many ways. When the loop ends, all the arrows light up together and the caption shows the full formula for the cell. Faint 0s are cells Java has not touched yet.",
  complexity: {
    time: "O(n · k)",
    space: "O(n)",
    why: "Each of the n stairs adds up at most k earlier cells. The table has n + 1 cells.",
  },
  java,
  pseudocode,
  defaultInput: "5 | 2",
  inputHint: "stairs (1–10) | largest step (1–4), e.g. 5 | 2",
  presets: [
    { label: "5 stairs, 1 or 2", input: "5 | 2" },
    { label: "7 stairs, 1 to 3", input: "7 | 3" },
    { label: "10 stairs, 1 or 2", input: "10 | 2" },
    { label: "4 stairs, one at a time", input: "4 | 1" },
  ],
  parseInput: parse,
  trace,
};

export default climbingStairs;
