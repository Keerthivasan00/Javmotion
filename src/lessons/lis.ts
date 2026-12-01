import { cmp, DpTracer, hl } from "../engine/dpKit";
import { parseIntList } from "../engine/parse";
import type { CodeLines, GridCell, Lesson, LoopCtx, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class LIS {"],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        int[] a = {10, 9, 2, 5, 3, 7, 21, 18}; // the input box replaces these values"],
  ["n", "        int n = a.length;"],
  ["alloc", "        int[] dp = new int[n];"],
  ["fill", "        Arrays.fill(dp, 1); // every element alone is a sequence of length 1"],
  ["best0", "        int best = 1;"],
  ["ifor", "        for (int i = 1; i < n; i++) {"],
  ["jfor", "            for (int j = 0; j < i; j++) {"],
  ["cmp", "                if (a[j] < a[i]) {"],
  ["upd", "                    dp[i] = Math.max(dp[i], dp[j] + 1);"],
  ["endcmp", "                }"],
  ["endj", "            }"],
  ["best", "            best = Math.max(best, dp[i]);"],
  ["endi", "        }"],
  ["print", "        System.out.println(best);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["arr", "  SET a TO the input numbers"],
  ["n", "  SET n TO the number of elements"],
  ["alloc", "  CREATE a table dp with n cells"],
  ["fill", "  FILL dp with 1   (each element alone)"],
  ["best0", "  SET best TO 1"],
  ["ifor", "  REPEAT for each position i FROM 1 TO n − 1"],
  ["jfor", "    REPEAT for each earlier position j FROM 0 TO i − 1"],
  ["cmp", "      IF a[j] is smaller than a[i] THEN"],
  ["upd", "        SET dp[i] TO the larger of dp[i] and dp[j] + 1"],
  ["best", "    SET best TO the larger of best and dp[i]"],
  ["print", "  PRINT best"],
];

export function reference(a: number[]): number {
  const dp = a.map(() => 1);
  let best = 1;
  for (let i = 1; i < a.length; i++) {
    for (let j = 0; j < i; j++) if (a[j] < a[i]) dp[i] = Math.max(dp[i], dp[j] + 1);
    best = Math.max(best, dp[i]);
  }
  return best;
}

export function trace(a: number[]): Step[] {
  const n = a.length;
  const cells: GridCell[][] = [a.map((v) => ({ value: v as number | string | null })), a.map(() => ({ value: 1 as number | string | null, state: "ruled" as const }))];
  const t = new DpTracer(cells, { rowLabels: ["a", "dp"], colLabels: a.map((_, k) => `${k}`) });
  const dp = a.map(() => 1);
  t.vars.n = n;
  t.emit({ line: "arr", tag: "CONCEPT", say: `Longest increasing subsequence: pick elements, keeping their order, so that each is bigger than the one before; find the longest such pick. dp[i] = length of the longest increasing subsequence that ends exactly at a[i].` });
  t.emit({ line: "alloc", tag: "UPDATE", say: `dp = new int[${n}]: one length per position.` });
  t.emit({ line: "fill", tag: "UPDATE", say: "Arrays.fill(dp, 1): at the very least a[i] alone is an increasing subsequence of length 1." });
  let best = 1;
  t.vars.best = best;
  t.emit({ line: "best0", tag: "UPDATE", say: "best = 1: the longest length found so far." });
  const ictx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i (end of subsequence)", iteration: fin ? Math.max(n - 1, 0) : i, total: Math.max(n - 1, 0), vars: { i }, finished: fin });
  for (let i = 1; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [ictx(i, !go)];
    t.step("ifor", go ? "LOOP" : "NOTICE", go ? `i = ${i}: how long can an increasing subsequence be if it ends at a[${i}] = ${a[i]}? Check ${i} < ${n} → true.` : `i = ${i}: ${i} < ${n} → false. Every position is done.`, { markCol: go ? i : undefined });
    if (!go) break;
    const jctx = (j: number, fin: boolean): LoopCtx => ({ id: "for-j", label: "for j (earlier element)", iteration: fin ? i : j + 1, total: i, vars: { j }, finished: fin });
    for (let j = 0; ; j++) {
      const gj = j < i;
      t.vars.j = j;
      t.loops = [ictx(i, false), jctx(j, !gj)];
      t.step("jfor", gj ? "LOOP" : "NOTICE", gj ? `j = ${j}: look at the earlier element a[${j}] = ${a[j]}. Check ${j} < ${i} → true.` : `j = ${j}: ${j} < ${i} → false. All earlier elements were considered; dp[${i}] = ${dp[i]}.`, { row: 1, col: i, markCol: i, caption: gj ? undefined : `dp[${i}] = ${dp[i]}` });
      if (!gj) break;
      const smaller = a[j] < a[i];
      t.step("cmp", "COMPARE", smaller ? `a[${j}] < a[${i}]? ${a[j]} < ${a[i]} → true: a[${i}] can extend a subsequence that ends at a[${j}].` : `a[${j}] < a[${i}]? ${a[j]} < ${a[i]} → false: a[${i}] cannot follow a[${j}] in an increasing sequence.`, { row: 0, col: i, markCol: i, caption: `${a[j]} ${smaller ? "<" : "≥"} ${a[i]}`, ops: [cmp([0, j], [0, i], smaller, `${a[j]} < ${a[i]} → ${smaller}`)] });
      if (!smaller) continue;
      const before = dp[i];
      dp[i] = Math.max(before, dp[j] + 1);
      t.put(1, i, dp[i], "done");
      t.step("upd", "UPDATE", `dp[${i}] = max(dp[${i}], dp[${j}] + 1) = max(${before}, ${dp[j]} + 1) = ${dp[i]}. ${dp[i] > before ? `The best subsequence ending at a[${j}] (length ${dp[j]}) plus a[${i}] is longer.` : "Not longer than what dp[" + i + "] already has."}`, { row: 1, col: i, markCol: i, deps: [{ row: 1, col: j }], caption: `dp[${i}] = max(${before}, dp[${j}] + 1) = max(${before}, ${dp[j] + 1}) = ${dp[i]}`, ops: [hl(1, i)] });
    }
    delete t.vars.j;
    t.loops = [ictx(i, false)];
    t.state(1, i, "done");
    best = Math.max(best, dp[i]);
    t.vars.best = best;
    t.step("best", "UPDATE", `best = max(best, dp[${i}]) = ${best}.`, { row: 1, col: i, caption: `best = ${best}` });
  }
  delete t.vars.i;
  t.loops = [];
  t.state(1, 0, "done");
  t.step("print", "RESULT", `Prints ${best}: the length of the longest increasing subsequence.`, { caption: `LIS length = ${best}`, output: [`${best}`] });
  return t.steps;
}

export const lis: Lesson<number[]> = {
  slug: "lis",
  title: "LIS",
  category: "Dynamic Programming",
  difficulty: "Hard",
  intro:
    "The longest increasing subsequence keeps elements in their original order but skips some, so that the kept values strictly increase. dp[i] is the length of the longest such subsequence that ends at a[i]. To fill it, look at every earlier a[j] smaller than a[i] and extend the best subsequence ending there.",
  notice:
    "Two rows: the input a and the table dp. For the position i being computed, the compare step lights up a[j] and a[i]; when a[j] < a[i], an arrow runs from dp[j] to dp[i] and dp[i] grows to dp[j] + 1 if that is longer. The answer is the largest dp value, not the last.",
  complexity: {
    time: "O(n²)",
    space: "O(n)",
    why: "Every position i is compared with all j < i, about n²/2 comparisons, each with constant work. The table has n cells. (A smarter binary-search version reaches O(n log n).)",
  },
  java,
  pseudocode,
  defaultInput: "10, 9, 2, 5, 3, 7, 21, 18",
  inputHint: "1–8 numbers, e.g. 10, 9, 2, 5, 3, 7, 21, 18",
  presets: [
    { label: "Classic (answer 4)", input: "10, 9, 2, 5, 3, 7, 21, 18" },
    { label: "Already increasing", input: "1, 2, 3, 4, 5" },
    { label: "Decreasing (answer 1)", input: "9, 7, 5, 3, 1" },
    { label: "With duplicates", input: "4, 4, 5, 3, 5, 6" },
  ],
  parseInput: (raw) => parseIntList(raw, 8),
  trace,
};

export default lis;
