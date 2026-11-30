import { RowsTracer } from "../engine/rowsTracer";
import { parseIntList, parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

export type WindowInput = { arr: number[]; k: number };

const java: CodeLines = [
  ["class", "public class SlidingWindow {"],
  ["sig", "    static int maxWindowSum(int[] arr, int k) {"],
  ["sum0", "        int windowSum = 0;"],
  ["for1", "        for (int i = 0; i < k; i++) {"],
  ["add1", "            windowSum += arr[i];"],
  ["end1", "        }"],
  ["best0", "        int best = windowSum;"],
  ["for2", "        for (int i = k; i < arr.length; i++) {"],
  ["slide", "            windowSum += arr[i] - arr[i - k];"],
  ["bestmax", "            best = Math.max(best, windowSum);"],
  ["end2", "        }"],
  ["ret", "        return best;"],
  ["endsig", "    }"],
  ["blank", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {2, 1, 5, 1, 3, 2}; // the input box replaces these values"],
  ["kdecl", "        int k = 3;"],
  ["call", "        int result = maxWindowSum(arr, k);"],
  ["print", "        System.out.println(\"Max sum of \" + k + \" in a row = \" + result);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION maxWindowSum(arr, k)"],
  ["sum0", "  SET windowSum TO 0"],
  ["for1", "  REPEAT for i FROM 0 WHILE i < k"],
  ["add1", "    ADD arr[i] TO windowSum"],
  ["end1", "  END REPEAT"],
  ["best0", "  SET best TO windowSum   (the first window)"],
  ["for2", "  REPEAT for i FROM k WHILE i < length(arr)"],
  ["slide", "    ADD the entering value arr[i], SUBTRACT the leaving value arr[i - k]"],
  ["bestmax", "    SET best TO the larger of best and windowSum"],
  ["end2", "  END REPEAT"],
  ["ret", "  RETURN best"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["kdecl", "  SET k TO the window size"],
  ["call", "  SET result TO maxWindowSum(arr, k)"],
  ["print", "  PRINT result"],
];

export function trace({ arr, k }: WindowInput): Step[] {
  const t = new RowsTracer();
  const n = arr.length;
  t.addRow("arr", arr);
  const mark = (from: number, to: number, sum: number) => {
    t.stateAll("arr", undefined);
    t.stateAll("arr", "active", from, to);
    return { id: "win", from, to, label: `sum = ${sum}`, style: "box" as const, tone: "active" as const };
  };
  let bestRange: { from: number; to: number } | undefined;
  const setRanges = (win?: ReturnType<typeof mark>) => {
    const r = [];
    if (win) r.push(win);
    if (bestRange) r.push({ id: "best", from: bestRange.from, to: bestRange.to, label: `best = ${t.vars.best}`, style: "brace" as const, level: 0, tone: "done" as const });
    t.setRanges("arr", r);
  };

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array [${arr.join(", ")}].` });
  t.vars.k = k;
  t.emit({ line: "kdecl", tag: "CONCEPT", say: `k = ${k}: we look at every block of ${k} neighbouring numbers (a “window”) and want the biggest sum.` });
  t.emit({ line: "call", tag: "CONCEPT", say: `main calls maxWindowSum(arr, ${k}). Adding up each window from scratch would cost k per window; a sliding window reuses the previous sum.` });

  let sum = 0;
  t.vars.windowSum = sum;
  t.emit({ line: "sum0", tag: "UPDATE", say: "windowSum = 0: the running sum of the window." });

  const c1 = (i: number, fin: boolean): LoopCtx => ({ id: "for1", label: "for i", iteration: fin ? k : i + 1, total: k, vars: { i }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i < k;
    t.vars.i = i;
    t.loops = [c1(i, !go)];
    t.ptr("arr", "i", go ? i : undefined);
    t.emit({ line: "for1", tag: go ? "LOOP" : "NOTICE", say: go ? `i = ${i}. Check ${i} < k (${i} < ${k}) → true: add arr[${i}] to the first window.` : `i = ${i}. Check ${i} < ${k} → false. The first window (the first ${k} values) is complete.` });
    if (!go) break;
    const before = sum;
    sum += arr[i];
    t.vars.windowSum = sum;
    setRanges(mark(0, i, sum));
    t.emit({ line: "add1", tag: "UPDATE", say: `windowSum += arr[${i}] → ${before} + ${arr[i]} = ${sum}. The window box covers indexes 0 to ${i}.`, ops: [{ t: "highlight", target: t.ref("arr", i) }] });
  }
  delete t.vars.i;
  t.ptr("arr", "i", undefined);
  t.loops = [];
  let best = sum;
  let bs = 0;
  t.vars.best = best;
  bestRange = { from: 0, to: k - 1 };
  setRanges(mark(0, k - 1, sum));
  t.emit({ line: "best0", tag: "UPDATE", say: `best = windowSum = ${best}: the first window is the best one seen so far.` });

  const c2 = (i: number, fin: boolean): LoopCtx => ({ id: "for2", label: "for i", iteration: fin ? n - k : i - k + 1, total: n - k, vars: { i }, finished: fin });
  for (let i = k; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [c2(i, !go)];
    t.ptr("arr", "i", go ? i : undefined);
    t.emit({ line: "for2", tag: go ? "LOOP" : "NOTICE", say: go ? (i === k ? `The loop starts at i = k = ${k}. Check ${i} < ${n} → true: slide the window one step right.` : `i++ makes i = ${i}. Check ${i} < ${n} → true: slide again.`) : `i++ makes i = ${i}. Check ${i} < ${n} → false. The window has reached the end of the array.` });
    if (!go) break;
    const before = sum;
    sum += arr[i] - arr[i - k];
    t.vars.windowSum = sum;
    setRanges(mark(i - k + 1, i, sum));
    t.emit({
      line: "slide",
      tag: "UPDATE",
      say: `The window slides: arr[${i}] = ${arr[i]} enters on the right and arr[${i - k}] = ${arr[i - k]} leaves on the left. windowSum = ${before} + ${arr[i]} - ${arr[i - k]} = ${sum}. Only 2 operations, not ${k}.`,
      ops: [{ t: "highlight", target: t.ref("arr", i) }, { t: "highlight", target: t.ref("arr", i - k) }],
    });
    const better = sum > best;
    const prevBest = best;
    if (better) {
      best = sum;
      bs = i - k + 1;
      bestRange = { from: bs, to: i };
    }
    t.vars.best = best;
    setRanges(mark(i - k + 1, i, sum));
    t.emit({
      line: "bestmax",
      tag: "COMPARE",
      say: better ? `best = max(${prevBest}, ${sum}) = ${sum}: the new window sum is bigger, so it becomes the best (green bracket).` : `best = max(${prevBest}, ${sum}) = ${prevBest}: this window is not better, so best stays.`,
    });
  }

  t.loops = [];
  t.stateAll("arr", undefined);
  setRanges();
  t.ptr("arr", "i", undefined);
  delete t.vars.i;
  t.emit({ line: "ret", tag: "RESULT", say: `return best = ${best}: the window at indexes ${bs} to ${bs + k - 1}.`, ops: [{ t: "return", value: best }] });
  t.vars.result = best;
  delete t.vars.best;
  delete t.vars.windowSum;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “Max sum of ${k} in a row = ${best}”.`, output: [`Max sum of ${k} in a row = ${best}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<WindowInput> {
  const p = splitParts(raw, 2, "2, 1, 5, 1, 3, 2 | 3");
  if (!p.ok) return p;
  const list = parseIntList(p.value[0], 12);
  if (!list.ok) return list;
  const k = parseOneInt(p.value[1], "Window size k", 1, list.value.length);
  if (!k.ok) return { ok: false, error: `${k.error} (the array has ${list.value.length} value${list.value.length > 1 ? "s" : ""})` };
  return { ok: true, value: { arr: list.value, k: k.value } };
}

export const slidingWindow: Lesson<WindowInput> = {
  slug: "sliding-window",
  title: "Sliding Window",
  category: "Arrays",
  difficulty: "Medium",
  intro:
    "A sliding window looks at k neighbouring values at a time. When the window moves one step right, one value enters and one leaves, so the new sum is the old sum plus the entering value minus the leaving value: no need to add all k values again.",
  notice:
    "The blue box is the window and its sum is written on top. The green bracket under the array remembers the best window so far. Every slide costs exactly two operations, however large k is.",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    why: "The first window costs k additions and every later slide costs one addition and one subtraction, so the whole array is passed over once. Adding each window from scratch would cost O(n × k).",
  },
  java,
  pseudocode,
  defaultInput: "2, 1, 5, 1, 3, 2 | 3",
  inputHint: "array | window size k, e.g. 2, 1, 5, 1, 3, 2 | 3",
  presets: [
    { label: "k = 3", input: "2, 1, 5, 1, 3, 2 | 3" },
    { label: "Negatives", input: "-3, 4, -1, 2, -5, 6, 1 | 2" },
    { label: "k = 1", input: "4, 9, 2 | 1" },
    { label: "k = n (one window)", input: "5, 1, 4 | 3" },
  ],
  parseInput: parse,
  trace,
};

export default slidingWindow;
