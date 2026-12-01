import { DpTracer, hl } from "../engine/dpKit";
import { parseIntList, splitParts, parseOneInt } from "../engine/parse";
import type { CodeLines, GridCell, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class Knapsack {"],
  ["main", "    public static void main(String[] args) {"],
  ["wt", "        int[] wt = {1, 3, 4, 5};  // weights (the input box replaces these values)"],
  ["val", "        int[] val = {1, 4, 5, 7}; // values"],
  ["cap", "        int cap = 7;"],
  ["n", "        int n = wt.length;"],
  ["alloc", "        int[][] dp = new int[n + 1][cap + 1];"],
  ["ifor", "        for (int i = 1; i <= n; i++) {"],
  ["wfor", "            for (int w = 0; w <= cap; w++) {"],
  ["skip", "                dp[i][w] = dp[i - 1][w];"],
  ["fit", "                if (wt[i - 1] <= w) {"],
  ["take", "                    int take = val[i - 1] + dp[i - 1][w - wt[i - 1]];"],
  ["best", "                    dp[i][w] = Math.max(dp[i][w], take);"],
  ["endfit", "                }"],
  ["endw", "            }"],
  ["endi", "        }"],
  ["print", "        System.out.println(\"best value = \" + dp[n][cap]);"],
  ["wdecl", "        int w = cap;"],
  ["tfor", "        for (int i = n; i >= 1; i--) {"],
  ["tif", "            if (dp[i][w] != dp[i - 1][w]) {"],
  ["tprint", "                System.out.println(\"take item \" + i);"],
  ["tw", "                w -= wt[i - 1];"],
  ["endtif", "            }"],
  ["endt", "        }"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["wt", "  SET wt TO the item weights"],
  ["val", "  SET val TO the item values"],
  ["cap", "  SET cap TO the bag capacity"],
  ["n", "  SET n TO the number of items"],
  ["alloc", "  CREATE a table dp: (n + 1) rows × (cap + 1) columns, all 0"],
  ["ifor", "  REPEAT for each item i FROM 1 TO n"],
  ["wfor", "    REPEAT for each capacity w FROM 0 TO cap"],
  ["skip", "      SET dp[i][w] TO dp[i − 1][w]   (leave item i out)"],
  ["fit", "      IF item i fits (its weight ≤ w) THEN"],
  ["take", "        SET take TO value + dp[i − 1][w − weight]   (put item i in)"],
  ["best", "        SET dp[i][w] TO the larger of leaving it and taking it"],
  ["print", "  PRINT dp[n][cap]"],
  ["wdecl", "  SET w TO cap"],
  ["tfor", "  REPEAT for each item i FROM n DOWN TO 1"],
  ["tif", "    IF dp[i][w] differs from dp[i − 1][w] THEN   (item i was taken)"],
  ["tprint", "      PRINT the item"],
  ["tw", "      SUBTRACT its weight FROM w"],
];

type Input = { wt: number[]; val: number[]; cap: number };

export function reference({ wt, val, cap }: Input): { best: number; items: number[] } {
  const n = wt.length;
  const dp = Array.from({ length: n + 1 }, () => Array(cap + 1).fill(0));
  for (let i = 1; i <= n; i++)
    for (let w = 0; w <= cap; w++) {
      dp[i][w] = dp[i - 1][w];
      if (wt[i - 1] <= w) dp[i][w] = Math.max(dp[i][w], val[i - 1] + dp[i - 1][w - wt[i - 1]]);
    }
  const items: number[] = [];
  let w = cap;
  for (let i = n; i >= 1; i--)
    if (dp[i][w] !== dp[i - 1][w]) {
      items.push(i);
      w -= wt[i - 1];
    }
  return { best: dp[n][cap], items };
}

export function trace({ wt, val, cap }: Input): Step[] {
  const n = wt.length;
  const cells: GridCell[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: cap + 1 }, () => ({ value: 0 as number | string | null, state: i === 0 ? ("done" as const) : ("ruled" as const) })));
  const t = new DpTracer(cells, { rowLabels: ["no items", ...wt.map((w, k) => `#${k + 1} w${w} v${val[k]}`)], colLabels: Array.from({ length: cap + 1 }, (_, w) => `${w}`) });
  const dp = Array.from({ length: n + 1 }, () => Array(cap + 1).fill(0));
  t.emit({ line: "wt", tag: "CONCEPT", say: `0/1 knapsack: ${n} items, each with a weight and a value, can be taken once or not at all; the bag holds at most ${cap}. dp[i][w] = the best value using only the first i items with capacity w. Columns are capacities, rows are items.` });
  t.vars.cap = cap;
  t.emit({ line: "cap", tag: "UPDATE", say: `cap = ${cap}: columns 0..${cap}.` });
  t.vars.n = n;
  t.emit({ line: "n", tag: "UPDATE", say: `n = ${n} items.` });
  t.emit({ line: "alloc", tag: "UPDATE", say: `dp is (${n + 1}) × (${cap + 1}). Row 0 means no items: the best value is 0 whatever the capacity (green). Everything else starts at 0 (faint).` });
  const ictx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i (item)", iteration: fin ? n : i, total: n, vars: { i }, finished: fin });
  for (let i = 1; ; i++) {
    const go = i <= n;
    t.vars.i = i;
    t.loops = [ictx(i, !go)];
    t.step("ifor", go ? "LOOP" : "NOTICE", go ? `i = ${i}: decide item ${i} (weight ${wt[i - 1]}, value ${val[i - 1]}). Check ${i} <= ${n} → true.` : `i = ${i}: ${i} <= ${n} → false. All items are decided.`, { markRow: go ? i : undefined });
    if (!go) break;
    const wctx = (w: number, fin: boolean): LoopCtx => ({ id: "for-w", label: "for w (capacity)", iteration: fin ? cap + 1 : w + 1, total: cap + 1, vars: { w }, finished: fin });
    for (let w = 0; ; w++) {
      const gw = w <= cap;
      t.vars.w = w;
      t.loops = [ictx(i, false), wctx(w, !gw)];
      t.step("wfor", gw ? "LOOP" : "NOTICE", gw ? `w = ${w}: best value for the first ${i} item${i > 1 ? "s" : ""} with capacity ${w}. Check ${w} <= ${cap} → true.` : `w = ${w}: ${w} <= ${cap} → false. Row ${i} is complete.`, { markRow: i, row: gw ? i : undefined, col: gw ? w : undefined, markCol: gw ? w : undefined });
      if (!gw) break;
      const here = { row: i, col: w, markRow: i, markCol: w };
      dp[i][w] = dp[i - 1][w];
      t.put(i, w, dp[i][w], "done");
      t.step("skip", "UPDATE", `dp[${i}][${w}] = dp[${i - 1}][${w}] = ${dp[i][w]}: first assume item ${i} is left out, so the best is whatever the first ${i - 1} item${i > 2 ? "s" : ""} achieve with the same capacity.`, { ...here, deps: [{ row: i - 1, col: w }], caption: `leave out: dp[${i}][${w}] = dp[${i - 1}][${w}] = ${dp[i][w]}`, ops: [hl(i, w)] });
      const fits = wt[i - 1] <= w;
      t.step("fit", "COMPARE", fits ? `wt[${i - 1}] <= w? ${wt[i - 1]} <= ${w} → true: item ${i} fits in this capacity.` : `wt[${i - 1}] <= w? ${wt[i - 1]} <= ${w} → false: item ${i} is too heavy for this capacity, so leaving it out is the only choice.`, { ...here, caption: fits ? `item ${i} (weight ${wt[i - 1]}) fits in ${w}` : `item ${i} (weight ${wt[i - 1]}) does not fit in ${w}` });
      if (!fits) continue;
      const rest = dp[i - 1][w - wt[i - 1]];
      const take = val[i - 1] + rest;
      t.vars.take = take;
      t.step("take", "UPDATE", `take = val[${i - 1}] + dp[${i - 1}][${w - wt[i - 1]}] = ${val[i - 1]} + ${rest} = ${take}: take item ${i} (value ${val[i - 1]}) and fill the remaining capacity ${w - wt[i - 1]} as well as the first ${i - 1} item${i > 2 ? "s" : ""} can.`, { ...here, deps: [{ row: i - 1, col: w - wt[i - 1] }], caption: `take: ${val[i - 1]} + dp[${i - 1}][${w - wt[i - 1]}] = ${val[i - 1]} + ${rest} = ${take}` });
      const before = dp[i][w];
      dp[i][w] = Math.max(before, take);
      t.put(i, w, dp[i][w], "done");
      t.step("best", "UPDATE", `dp[${i}][${w}] = max(${before}, ${take}) = ${dp[i][w]}: ${take > before ? "taking the item is better." : "leaving it out is at least as good."}`, { ...here, deps: [{ row: i - 1, col: w }, { row: i - 1, col: w - wt[i - 1] }], caption: `dp[${i}][${w}] = max(leave ${before}, take ${take}) = ${dp[i][w]}`, ops: [hl(i, w)] });
      delete t.vars.take;
    }
    delete t.vars.w;
    t.loops = [ictx(i, false)];
  }
  delete t.vars.i;
  t.loops = [];
  t.step("print", "RESULT", `Prints best value = ${dp[n][cap]}: the corner cell dp[${n}][${cap}] is the answer. Next: find which items make it up.`, { row: n, col: cap, caption: `best value = dp[${n}][${cap}] = ${dp[n][cap]}`, output: [`best value = ${dp[n][cap]}`] });
  let w = cap;
  t.vars.w = w;
  t.step("wdecl", "UPDATE", `w = ${cap}: walk back from the corner. Whenever the value differs from the row above, item i must have been taken.`, { row: n, col: w, caption: "walk back from the corner" });
  const picked: number[] = [];
  const tctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-t", label: "for i (item, backwards)", iteration: fin ? n : n - i + 1, total: n, vars: { i }, finished: fin });
  for (let i = n; ; i--) {
    const go = i >= 1;
    t.vars.i = i;
    t.loops = [tctx(i, !go)];
    t.step("tfor", go ? "LOOP" : "NOTICE", go ? `i = ${i}: was item ${i} taken? Check ${i} >= 1 → true.` : `i = ${i}: ${i} >= 1 → false. Done walking back.`, { row: go ? i : undefined, col: go ? w : undefined });
    if (!go) break;
    const took = dp[i][w] !== dp[i - 1][w];
    t.step("tif", "COMPARE", took ? `dp[${i}][${w}] != dp[${i - 1}][${w}]? ${dp[i][w]} != ${dp[i - 1][w]} → true: the value grew, so item ${i} was taken.` : `dp[${i}][${w}] != dp[${i - 1}][${w}]? ${dp[i][w]} != ${dp[i - 1][w]} → false: same value, item ${i} was not needed.`, { row: i, col: w, deps: [{ row: i - 1, col: w }], caption: took ? `${dp[i][w]} ≠ ${dp[i - 1][w]} → item ${i} taken` : `${dp[i][w]} = ${dp[i - 1][w]} → item ${i} skipped` });
    if (!took) continue;
    picked.push(i);
    t.state(i, w, "active");
    t.step("tprint", "RESULT", `Prints take item ${i} (weight ${wt[i - 1]}, value ${val[i - 1]}).`, { row: i, col: w, caption: `take item ${i}`, output: [`take item ${i}`] });
    w -= wt[i - 1];
    t.vars.w = w;
    t.step("tw", "UPDATE", `w -= wt[${i - 1}] → ${w + wt[i - 1]} - ${wt[i - 1]} = ${w}: the remaining capacity for the earlier items.`, { row: i, col: w + wt[i - 1], caption: `remaining capacity ${w}` });
  }
  t.loops = [{ id: "for-t", label: "for i (item, backwards)", iteration: n, total: n, vars: { i: 0 }, finished: true }];
  return t.steps;
}

function parse(raw: string): ParseResult<Input> {
  const p = splitParts(raw, 3, "1 3 4 5 | 1 4 5 7 | 7");
  if (!p.ok) return p;
  const wt = parseIntList(p.value[0], 4, { min: 1, max: 9 });
  if (!wt.ok) return { ok: false, error: `Weights: ${wt.error}` };
  const val = parseIntList(p.value[1], 4, { min: 1, max: 99 });
  if (!val.ok) return { ok: false, error: `Values: ${val.error}` };
  if (wt.value.length !== val.value.length) return { ok: false, error: `You gave ${wt.value.length} weights but ${val.value.length} values. Every item needs one of each.` };
  const cap = parseOneInt(p.value[2], "Capacity", 1, 9);
  if (!cap.ok) return cap;
  return { ok: true, value: { wt: wt.value, val: val.value, cap: cap.value } };
}

export const knapsack: Lesson<Input> = {
  slug: "0-1-knapsack",
  title: "0/1 Knapsack",
  category: "Dynamic Programming",
  difficulty: "Hard",
  intro:
    "A bag holds at most cap weight. Each item has a weight and a value and can be taken once or left. dp[i][w] is the best value using only the first i items with capacity w. For each cell there are two choices: leave item i out (the value above) or take it (its value plus the best for the remaining capacity in the row above).",
  notice:
    "Rows are items, columns are capacities. Two arrows show the two options for the glowing cell: straight up (leave the item) and up-and-left (take it, so capacity shrinks by its weight). The cell keeps the larger. After the table is full, the walk back from the corner tells which items were taken.",
  complexity: {
    time: "O(n · cap)",
    space: "O(n · cap)",
    why: "Each of the n × cap cells is computed from two cells of the row above in constant time. The table has (n + 1) × (cap + 1) cells.",
  },
  java,
  pseudocode,
  defaultInput: "1 3 4 5 | 1 4 5 7 | 7",
  inputHint: "weights | values | capacity, e.g. 1 3 4 5 | 1 4 5 7 | 7",
  presets: [
    { label: "Classic (cap 7)", input: "1 3 4 5 | 1 4 5 7 | 7" },
    { label: "Heavy item wins", input: "2 3 4 | 3 4 8 | 5" },
    { label: "Three items (cap 6)", input: "2 2 3 | 6 10 12 | 6" },
    { label: "Nothing fits", input: "5 6 | 10 20 | 4" },
  ],
  parseInput: parse,
  trace,
};

export default knapsack;
