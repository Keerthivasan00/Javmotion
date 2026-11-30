import { RowsTracer } from "../engine/rowsTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class Kadane {"],
  ["sig", "    static int[] maxSubarray(int[] arr) {"],
  ["cur0", "        int cur = arr[0];"],
  ["best0", "        int best = arr[0];"],
  ["idx0", "        int start = 0, bestStart = 0, bestEnd = 0;"],
  ["for", "        for (int i = 1; i < arr.length; i++) {"],
  ["ifneg", "            if (cur < 0) {"],
  ["restart", "                cur = arr[i];"],
  ["setstart", "                start = i;"],
  ["else", "            } else {"],
  ["extend", "                cur += arr[i];"],
  ["endif", "            }"],
  ["ifbest", "            if (cur > best) {"],
  ["setbest", "                best = cur;"],
  ["setbs", "                bestStart = start;"],
  ["setbe", "                bestEnd = i;"],
  ["endif2", "            }"],
  ["endfor", "        }"],
  ["ret", "        return new int[]{best, bestStart, bestEnd};"],
  ["endsig", "    }"],
  ["blank", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {-2, 1, -3, 4, -1, 2, 1, -5, 4}; // the input box replaces these values"],
  ["call", "        int[] r = maxSubarray(arr);"],
  ["print", "        System.out.println(\"Max sum \" + r[0] + \" from index \" + r[1] + \" to \" + r[2]);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION maxSubarray(arr)"],
  ["cur0", "  SET cur TO arr[0]   (best sum of a run ending here)"],
  ["best0", "  SET best TO arr[0]"],
  ["idx0", "  SET start, bestStart AND bestEnd TO 0"],
  ["for", "  REPEAT for i FROM 1 WHILE i < length(arr)"],
  ["ifneg", "    IF cur is negative THEN"],
  ["restart", "      DROP the old run: SET cur TO arr[i]"],
  ["setstart", "      SET start TO i"],
  ["else", "    ELSE"],
  ["extend", "      EXTEND the run: ADD arr[i] TO cur"],
  ["endif", "    END IF"],
  ["ifbest", "    IF cur > best THEN"],
  ["setbest", "      SET best TO cur"],
  ["setbs", "      SET bestStart TO start"],
  ["setbe", "      SET bestEnd TO i"],
  ["endif2", "    END IF"],
  ["endfor", "  END REPEAT"],
  ["ret", "  RETURN best, bestStart, bestEnd"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["call", "  SET r TO maxSubarray(arr)"],
  ["print", "  PRINT the best sum and where it is"],
];

export type KadaneRef = { best: number; bestStart: number; bestEnd: number };

export function trace(arr: number[]): Step[] {
  const t = new RowsTracer();
  const n = arr.length;
  t.addRow("arr", arr);
  let cur = arr[0];
  let best = arr[0];
  let start = 0;
  let bestStart = 0;
  let bestEnd = 0;
  let curTo = 0;

  const draw = () => {
    t.stateAll("arr", undefined);
    t.stateAll("arr", "active", start, curTo);
    t.setRanges("arr", [
      { id: "cur", from: start, to: curTo, label: `cur = ${cur}`, style: "box", tone: "active" },
      { id: "best", from: bestStart, to: bestEnd, label: `best = ${best}`, style: "brace", level: 0, tone: "done" },
    ]);
  };

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array [${arr.join(", ")}] (some values are negative). We want the contiguous run with the biggest sum.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls maxSubarray(arr). Kadane's idea: walk once, keeping the best sum of a run that ends at the current index. A negative running sum can only hurt, so it is dropped." });
  t.vars.cur = cur;
  t.setRanges("arr", [{ id: "cur", from: 0, to: 0, label: `cur = ${cur}`, style: "box", tone: "active" }]);
  t.stateAll("arr", "active", 0, 0);
  t.emit({ line: "cur0", tag: "UPDATE", say: `cur = arr[0] = ${cur}: the run that ends at index 0 is just that one value.` });
  t.vars.best = best;
  draw();
  t.emit({ line: "best0", tag: "UPDATE", say: `best = arr[0] = ${best}: the best run found so far (green bracket).` });
  t.vars.start = start;
  t.vars.bestStart = bestStart;
  t.vars.bestEnd = bestEnd;
  t.emit({ line: "idx0", tag: "UPDATE", say: "start, bestStart and bestEnd remember where the current run and the best run begin and end." });

  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? n - 1 : i, total: n - 1, vars: { i }, finished: fin });
  for (let i = 1; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    t.ptr("arr", "i", go ? i : undefined);
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? (i === 1 ? `The loop starts at i = 1 (index 0 is already counted). Check 1 < ${n} → true.` : `i++ makes i = ${i}. Check ${i} < ${n} → true.`) : `i++ makes i = ${i}. Check ${i} < ${n} → false. Every index was considered.` });
    if (!go) break;

    const neg = cur < 0;
    t.emit({ line: "ifneg", tag: "COMPARE", say: neg ? `cur < 0: ${cur} < 0 → true. A negative sum would only make arr[${i}] smaller, so the old run is not worth keeping.` : `cur < 0: ${cur} < 0 → false. The old run (sum ${cur}) helps, so keep it and extend it.` });
    if (neg) {
      cur = arr[i];
      start = i;
      curTo = i;
      t.vars.cur = cur;
      draw();
      t.emit({ line: "restart", tag: "UPDATE", say: `cur = arr[${i}] = ${cur}: start a brand new run at index ${i}.`, ops: [{ t: "highlight", target: t.ref("arr", i) }] });
      t.vars.start = start;
      t.emit({ line: "setstart", tag: "UPDATE", say: `start = ${i}: the current run now begins at index ${i}.` });
    } else {
      const before = cur;
      cur += arr[i];
      curTo = i;
      t.vars.cur = cur;
      draw();
      t.emit({ line: "extend", tag: "UPDATE", say: `cur += arr[${i}] → ${before} + ${arr[i]} = ${cur}. The run now covers indexes ${start} to ${i}.`, ops: [{ t: "highlight", target: t.ref("arr", i) }] });
    }

    const better = cur > best;
    t.emit({ line: "ifbest", tag: "COMPARE", say: better ? `cur > best: ${cur} > ${best} → true. The current run beats the best one.` : `cur > best: ${cur} > ${best} → false. The best run stays.` });
    if (better) {
      best = cur;
      t.vars.best = best;
      t.emit({ line: "setbest", tag: "UPDATE", say: `best = cur = ${best}.` });
      bestStart = start;
      t.vars.bestStart = bestStart;
      t.emit({ line: "setbs", tag: "UPDATE", say: `bestStart = start = ${bestStart}.` });
      bestEnd = i;
      t.vars.bestEnd = bestEnd;
      draw();
      t.emit({ line: "setbe", tag: "UPDATE", say: `bestEnd = i = ${bestEnd}. The green bracket now marks indexes ${bestStart} to ${bestEnd}.` });
    }
  }

  t.loops = [];
  delete t.vars.i;
  t.ptr("arr", "i", undefined);
  t.stateAll("arr", undefined);
  t.stateAll("arr", "done", bestStart, bestEnd);
  t.setRanges("arr", [{ id: "best", from: bestStart, to: bestEnd, label: `best = ${best}`, style: "box", tone: "done" }]);
  t.emit({ line: "ret", tag: "RESULT", say: `return {${best}, ${bestStart}, ${bestEnd}}: the best run is arr[${bestStart}..${bestEnd}] = [${arr.slice(bestStart, bestEnd + 1).join(", ")}] with sum ${best}.`, ops: [{ t: "return", value: best }] });
  t.vars = { result: `${best}, ${bestStart}, ${bestEnd}` };
  t.emit({ line: "print", tag: "RESULT", say: "println prints the best sum and where it starts and ends.", output: [`Max sum ${best} from index ${bestStart} to ${bestEnd}`] });
  return t.steps;
}

export const kadane: Lesson<number[]> = {
  slug: "kadane",
  title: "Kadane (Max Subarray)",
  category: "Arrays",
  difficulty: "Medium",
  intro:
    "The maximum subarray problem asks for the contiguous part of an array with the biggest sum. Kadane's algorithm solves it in one pass: at every index, either extend the current run or, if its sum is negative, throw it away and start fresh.",
  notice:
    "The blue box is the current run and cur is its sum. The green bracket is the best run seen so far. Whenever cur turns negative, the box jumps to a new start: that is the whole trick.",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    why: "The loop visits every element exactly once and only keeps a handful of numbers. Checking every possible subarray would take O(n²) or O(n³).",
  },
  java,
  pseudocode,
  defaultInput: "-2, 1, -3, 4, -1, 2, 1, -5, 4",
  inputHint: "e.g. -2, 1, -3, 4, -1, 2, 1, -5, 4",
  presets: [
    { label: "Classic", input: "-2, 1, -3, 4, -1, 2, 1, -5, 4" },
    { label: "All negative", input: "-4, -2, -7, -1" },
    { label: "All positive", input: "3, 1, 4, 1, 5" },
    { label: "Single element", input: "-6" },
  ],
  parseInput: (raw) => parseIntList(raw, 12),
  trace,
};

export default kadane;
