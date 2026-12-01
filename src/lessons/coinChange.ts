import { DpTracer, hl, INF_TEXT } from "../engine/dpKit";
import { parseIntList, parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, GridCell, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class CoinChange {"],
  ["main", "    public static void main(String[] args) {"],
  ["coins", "        int[] coins = {1, 2, 5}; // the input box replaces these values"],
  ["amount", "        int amount = 11;"],
  ["inf", "        int INF = amount + 1; // bigger than any possible answer"],
  ["alloc", "        int[] dp = new int[amount + 1];"],
  ["fill", "        Arrays.fill(dp, INF);"],
  ["d0", "        dp[0] = 0;"],
  ["afor", "        for (int a = 1; a <= amount; a++) {"],
  ["kfor", "            for (int k = 0; k < coins.length; k++) {"],
  ["coin", "                int coin = coins[k];"],
  ["fit", "                if (coin <= a) {"],
  ["upd", "                    dp[a] = Math.min(dp[a], dp[a - coin] + 1);"],
  ["endfit", "                }"],
  ["endk", "            }"],
  ["enda", "        }"],
  ["print", "        System.out.println(dp[amount] == INF ? -1 : dp[amount]);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["coins", "  SET coins TO the coin values"],
  ["amount", "  SET amount TO the target"],
  ["inf", "  SET INF TO amount + 1   (stands for “impossible”)"],
  ["alloc", "  CREATE a table dp with amount + 1 cells"],
  ["fill", "  FILL dp with INF"],
  ["d0", "  SET dp[0] TO 0   (zero coins make zero)"],
  ["afor", "  REPEAT for each sum a FROM 1 TO amount"],
  ["kfor", "    REPEAT for each coin k"],
  ["coin", "      SET coin TO the k-th coin value"],
  ["fit", "      IF the coin is not bigger than a THEN"],
  ["upd", "        SET dp[a] TO the smaller of dp[a] and dp[a − coin] + 1"],
  ["print", "  PRINT dp[amount], or −1 if it is still INF"],
];

type Input = { coins: number[]; amount: number };

export function reference({ coins, amount }: Input): number {
  const INF = amount + 1;
  const dp = Array(amount + 1).fill(INF);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) for (const c of coins) if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
  return dp[amount] === INF ? -1 : dp[amount];
}

export function trace({ coins, amount }: Input): Step[] {
  const INF = amount + 1;
  const show = (v: number) => (v >= INF ? INF_TEXT : v);
  const cells: GridCell[][] = [Array.from({ length: amount + 1 }, () => ({ value: INF_TEXT as number | string | null, state: "ruled" as const }))];
  const t = new DpTracer(cells, { rowLabels: ["coins"], colLabels: Array.from({ length: amount + 1 }, (_, a) => `${a}`) });
  const dp: number[] = Array(amount + 1).fill(INF);
  t.emit({ line: "coins", tag: "CONCEPT", say: `Coin change: the fewest coins from {${coins.join(", ")}} that add up to ${amount}, each coin usable any number of times. dp[a] = fewest coins that make the sum a. For each coin, dp[a − coin] + 1 is a candidate: the best way to make the rest, plus this coin.` });
  t.vars.amount = amount;
  t.emit({ line: "amount", tag: "UPDATE", say: `amount = ${amount}: the table has cells 0..${amount}.` });
  t.vars.INF = INF;
  t.emit({ line: "inf", tag: "UPDATE", say: `INF = ${INF}: no answer can need more than ${amount} coins, so ${INF} safely means “impossible” (shown as ∞).` });
  t.emit({ line: "alloc", tag: "UPDATE", say: `dp = new int[${amount + 1}].` });
  t.emit({ line: "fill", tag: "UPDATE", say: "Every sum starts as ∞: not reachable yet." });
  dp[0] = 0;
  t.put(0, 0, 0, "done");
  t.step("d0", "UPDATE", "dp[0] = 0: the sum 0 needs no coins. All other cells grow from this seed.", { row: 0, col: 0, caption: "dp[0] = 0", ops: [hl(0, 0)] });
  const actx = (a: number, fin: boolean): LoopCtx => ({ id: "for-a", label: "for a (sum)", iteration: fin ? amount : a, total: amount, vars: { a }, finished: fin });
  for (let a = 1; ; a++) {
    const go = a <= amount;
    t.vars.a = a;
    t.loops = [actx(a, !go)];
    t.step("afor", go ? "LOOP" : "NOTICE", go ? `a = ${a}: find the fewest coins that make ${a}. Check ${a} <= ${amount} → true.` : `a = ${a}: ${a} <= ${amount} → false. Every sum is solved.`, { markCol: go ? a : undefined });
    if (!go) break;
    const kctx = (k: number, fin: boolean): LoopCtx => ({ id: "for-k", label: "for k (coin)", iteration: fin ? coins.length : k + 1, total: coins.length, vars: { k }, finished: fin });
    for (let k = 0; ; k++) {
      const gk = k < coins.length;
      t.vars.k = k;
      t.loops = [actx(a, false), kctx(k, !gk)];
      t.step("kfor", gk ? "LOOP" : "NOTICE", gk ? `k = ${k}: try coin ${coins[k]} for sum ${a}. Check ${k} < ${coins.length} → true.` : `k = ${k}: ${k} < ${coins.length} → false. dp[${a}] = ${show(dp[a])} is final.`, { row: 0, col: a, markCol: a });
      if (!gk) break;
      const coin = coins[k];
      t.vars.coin = coin;
      t.step("coin", "UPDATE", `coin = coins[${k}] = ${coin}.`, { row: 0, col: a, markCol: a });
      const fits = coin <= a;
      t.step("fit", "COMPARE", fits ? `coin <= a? ${coin} <= ${a} → true: the coin is small enough to be the last coin of the sum.` : `coin <= a? ${coin} <= ${a} → false: the coin is bigger than the sum, so it cannot be used.`, { row: 0, col: a, markCol: a, caption: fits ? `coin ${coin} fits into ${a}` : `coin ${coin} > ${a}: skip` });
      if (!fits) continue;
      const before = dp[a];
      const cand = dp[a - coin] + 1;
      dp[a] = Math.min(before, cand);
      t.put(0, a, show(dp[a]), dp[a] >= INF ? "ruled" : "done");
      const changed = dp[a] < before;
      t.step("upd", "UPDATE", `dp[${a}] = min(dp[${a}], dp[${a - coin}] + 1) = min(${show(before)}, ${dp[a - coin] >= INF ? INF_TEXT : cand}) = ${show(dp[a])}. ${changed ? `Using a ${coin} coin on top of the best way to make ${a - coin} is better.` : dp[a - coin] >= INF ? `${a - coin} cannot be made, so this coin does not help.` : "Not better than what we already have."}`, {
        row: 0,
        col: a,
        markCol: a,
        deps: [{ row: 0, col: a - coin }],
        caption: `dp[${a}] = min(${show(before)}, dp[${a - coin}] + 1) = min(${show(before)}, ${dp[a - coin] >= INF ? INF_TEXT : cand}) = ${show(dp[a])}`,
        ops: [hl(0, a)],
      });
    }
    delete t.vars.k;
    delete t.vars.coin;
    t.loops = [actx(a, false)];
  }
  delete t.vars.a;
  t.loops = [];
  const ans = dp[amount] === INF ? -1 : dp[amount];
  t.step("print", "RESULT", ans === -1 ? `dp[${amount}] is still INF, so the amount cannot be made: prints -1.` : `Prints ${ans}: the fewest coins that make ${amount}.`, { row: 0, col: amount, caption: ans === -1 ? "impossible → -1" : `answer = dp[${amount}] = ${ans}`, output: [`${ans}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<Input> {
  const p = splitParts(raw, 2, "1, 2, 5 | 11");
  if (!p.ok) return p;
  const coins = parseIntList(p.value[0], 4, { min: 1, max: 12 });
  if (!coins.ok) return { ok: false, error: `Coins: ${coins.error}` };
  if (new Set(coins.value).size !== coins.value.length) return { ok: false, error: "Coins: every coin value must be different." };
  const amount = parseOneInt(p.value[1], "Amount", 1, 12);
  if (!amount.ok) return amount;
  return { ok: true, value: { coins: coins.value, amount: amount.value } };
}

export const coinChange: Lesson<Input> = {
  slug: "coin-change",
  title: "Coin Change",
  category: "Dynamic Programming",
  difficulty: "Medium",
  intro:
    "Given coin values (each usable any number of times) and a target amount, find the fewest coins that sum to it. dp[a] is the answer for amount a. The last coin used is one of the coins, so dp[a] = 1 + min over coins of dp[a − coin]. Cells that cannot be made stay at ∞.",
  notice:
    "For each sum a the inner loop tries every coin: the arrow goes from the cell dp[a − coin] (the rest of the sum) to the glowing cell dp[a]. A ∞ source gives ∞ + 1, which never beats the current value. A greedy choice (always the biggest coin) can be wrong, but this table tries all of them.",
  complexity: {
    time: "O(amount × coins)",
    space: "O(amount)",
    why: "Every one of the amount cells tries each coin once with a constant-time update. The table has amount + 1 cells.",
  },
  java,
  pseudocode,
  defaultInput: "1, 2, 5 | 11",
  inputHint: "coins (1–4 different values) | amount (1–12), e.g. 1, 2, 5 | 11",
  presets: [
    { label: "1, 2, 5 → 11", input: "1, 2, 5 | 11" },
    { label: "Greedy fails: 1, 3, 4 → 6", input: "1, 3, 4 | 6" },
    { label: "Impossible: 2, 4 → 7", input: "2, 4 | 7" },
    { label: "Single coin: 3 → 9", input: "3 | 9" },
  ],
  parseInput: parse,
  trace,
};

export default coinChange;
