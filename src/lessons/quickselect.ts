import { ArrayTracer } from "../engine/arrayTracer";
import { parseIntList, parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";
import { PARTITION_JAVA, PARTITION_PSEUDO, fmtArr, refreshRange, tracePartition } from "./partition";

export type SelectInput = { arr: number[]; k: number };

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class Quickselect {"],
  ["sig", "    static int quickSelect(int[] arr, int k) {   // k-th smallest, k starts at 1"],
  ["lo", "        int lo = 0;"],
  ["hi", "        int hi = arr.length - 1;"],
  ["target", "        int target = k - 1;"],
  ["while", "        while (lo <= hi) {"],
  ["pcall", "            int p = partition(arr, lo, hi);"],
  ["ifeq", "            if (p == target) {"],
  ["ret", "                return arr[p];"],
  ["iflt", "            } else if (p < target) {"],
  ["setlo", "                lo = p + 1;"],
  ["else", "            } else {"],
  ["sethi", "                hi = p - 1;"],
  ["endif", "            }"],
  ["endwhile", "        }"],
  ["retnf", "        return -1;"],
  ["endsig", "    }"],
  ["blank1", ""],
  ...PARTITION_JAVA,
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {7, 2, 9, 4, 3, 8}; // the input box replaces these values"],
  ["kdecl", "        int k = 2;"],
  ["call", "        int value = quickSelect(arr, k);"],
  ["print", "        System.out.println(\"Smallest #\" + k + \" = \" + value);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION quickSelect(arr, k)"],
  ["lo", "  SET lo TO the first index"],
  ["hi", "  SET hi TO the last index"],
  ["target", "  SET target TO k - 1   (where the k-th smallest belongs)"],
  ["while", "  WHILE lo <= hi"],
  ["pcall", "    SET p TO partition(arr, lo, hi)"],
  ["ifeq", "    IF p equals target THEN"],
  ["ret", "      RETURN arr[p]"],
  ["iflt", "    ELSE IF p < target THEN"],
  ["setlo", "      KEEP only the right part: lo = p + 1"],
  ["else", "    ELSE"],
  ["sethi", "      KEEP only the left part: hi = p - 1"],
  ["endif", "    END IF"],
  ["endwhile", "  END WHILE"],
  ["retnf", "  RETURN -1"],
  ...PARTITION_PSEUDO,
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["kdecl", "  SET k TO which smallest value we want"],
  ["call", "  SET value TO quickSelect(arr, k)"],
  ["print", "  PRINT value"],
];

export function trace({ arr, k }: SelectInput): Step[] {
  const t = new ArrayTracer(arr);
  const n = arr.length;

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array ${fmtArr(arr)}.` });
  t.vars.k = k;
  t.emit({ line: "kdecl", tag: "CONCEPT", say: `We want the ${k}${k === 1 ? "st" : k === 2 ? "nd" : k === 3 ? "rd" : "th"} smallest value (k = ${k}). Sorting everything would be wasteful: Quickselect only sorts the part that matters.` });
  t.emit({ line: "call", tag: "CONCEPT", say: `main calls quickSelect(arr, ${k}).` });

  let lo = 0;
  t.vars.lo = lo;
  t.emit({ line: "lo", tag: "UPDATE", say: "lo = 0: the search range starts at the first index." });
  let hi = n - 1;
  t.vars.hi = hi;
  t.emit({ line: "hi", tag: "UPDATE", say: `hi = arr.length - 1 = ${hi}.` });
  const target = k - 1;
  t.vars.target = target;
  t.emit({ line: "target", tag: "UPDATE", say: `target = k - 1 = ${target}: in a sorted array, the ${k}${k === 1 ? "st" : k === 2 ? "nd" : k === 3 ? "rd" : "th"} smallest value would sit at index ${target}. Partition will tell us whether we are there yet.` });

  const whileCtx = (round: number, fin: boolean): LoopCtx => ({ id: "while-range", label: "while lo <= hi", iteration: fin ? round : round + 1, total: Math.floor(Math.log2(n)) + n, totalIsMax: true, vars: { lo, hi }, finished: fin });
  let result = -1;
  for (let round = 0; ; round++) {
    const go = lo <= hi;
    t.loops = [whileCtx(round, !go)];
    t.vars.lo = lo;
    t.vars.hi = hi;
    delete t.vars.p;
    refreshRange(t, lo, hi);
    if (!go) {
      t.emit({ line: "while", tag: "RESULT", say: `Check lo <= hi: ${lo} <= ${hi} is false. The range is empty (this cannot happen for a valid k).` });
      break;
    }
    t.emit({ line: "while", tag: "LOOP", say: `Check lo <= hi: ${lo} <= ${hi} → true. The k-th smallest value must be somewhere in indexes ${lo} to ${hi}.` });
    t.emit({ line: "pcall", tag: "CONCEPT", say: `Call partition(arr, ${lo}, ${hi}): it puts one value (the pivot) in its final sorted place and returns that index.` });
    const p = tracePartition(t, lo, hi, [whileCtx(round, false)]);
    t.vars.p = p;
    t.loops = [whileCtx(round, false)];

    const eq = p === target;
    const pv = t.cells[p].value;
    t.emit({
      line: "ifeq",
      tag: "COMPARE",
      say: eq ? `p == target: ${p} == ${target} is true. The pivot sits exactly where the ${k}-th smallest value belongs, so ${pv} is the answer.` : `p == target: ${p} == ${target} is false. The pivot is at index ${p}, not at index ${target}.`,
      ops: [{ t: "compare", a: t.ref(p), b: t.ref(target), result: eq, text: `${p} == ${target} → ${eq}` }],
    });
    if (eq) {
      result = pv;
      t.emit({ line: "ret", tag: "RESULT", say: `return arr[${p}] = ${pv}.`, ops: [{ t: "return", value: pv }] });
      break;
    }
    const lt = p < target;
    t.emit({
      line: "iflt",
      tag: "COMPARE",
      say: lt ? `p < target: ${p} < ${target} is true. The answer is to the right of the pivot, so the left part can be thrown away.` : `p < target: ${p} < ${target} is false. The answer is to the left of the pivot, so the right part can be thrown away.`,
      ops: [{ t: "compare", a: t.ref(p), b: t.ref(target), result: lt, text: `${p} < ${target} → ${lt}` }],
    });
    if (lt) {
      lo = p + 1;
      t.vars.lo = lo;
      refreshRange(t, lo, hi);
      t.loops = [whileCtx(round, false)];
      t.emit({ line: "setlo", tag: "UPDATE", say: `lo = p + 1 = ${lo}. Indexes 0 to ${p} are ruled out. Unlike Quick Sort, we never sort them.` });
    } else {
      hi = p - 1;
      t.vars.hi = hi;
      refreshRange(t, lo, hi);
      t.loops = [whileCtx(round, false)];
      t.emit({ line: "sethi", tag: "UPDATE", say: `hi = p - 1 = ${hi}. Indexes ${p} to ${n - 1} are ruled out. Unlike Quick Sort, we never sort them.` });
    }
  }

  t.loops = [];
  t.vars = { k, value: result };
  t.emit({ line: "print", tag: "RESULT", say: `value = ${result}, so println prints “Smallest #${k} = ${result}”. The array is only partly sorted, and that was enough.`, output: [`Smallest #${k} = ${result}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<SelectInput> {
  const p = splitParts(raw, 2, "7, 2, 9, 4, 3, 8 | 2");
  if (!p.ok) return p;
  const list = parseIntList(p.value[0], 10);
  if (!list.ok) return list;
  const k = parseOneInt(p.value[1], "k", 1, list.value.length);
  if (!k.ok) return { ok: false, error: `${k.error} (the array has ${list.value.length} value${list.value.length > 1 ? "s" : ""})` };
  return { ok: true, value: { arr: list.value, k: k.value } };
}

export const quickselect: Lesson<SelectInput> = {
  slug: "quickselect",
  title: "Quickselect",
  category: "Sorting",
  difficulty: "Hard",
  intro:
    "Quickselect finds the k-th smallest value without sorting everything. It uses Quick Sort's partition, but after each partition it keeps only the one side that can contain the answer, so it does about half the work each round.",
  notice:
    "After each partition the pivot is in its final place. If that place is index k - 1 we are done; otherwise one whole side (faded) is discarded and never touched again.",
  complexity: {
    time: "O(n) average, O(n²) worst",
    space: "O(1)",
    why: "On average each partition halves the range, so the work is n + n/2 + n/4 + … = 2n. A bad pivot every time shrinks the range by just one, giving n²/2. No recursion is used, only a few variables.",
  },
  java,
  pseudocode,
  defaultInput: "7, 2, 9, 4, 3, 8 | 2",
  inputHint: "array | k, e.g. 7, 2, 9, 4, 3, 8 | 2",
  presets: [
    { label: "2nd smallest", input: "7, 2, 9, 4, 3, 8 | 2" },
    { label: "Smallest (k = 1)", input: "9, 4, 7, 1, 8 | 1" },
    { label: "Largest (k = n)", input: "9, 4, 7, 1, 8 | 5" },
    { label: "Duplicates", input: "5, 5, 2, 5, 2 | 3" },
  ],
  parseInput: parse,
  trace,
};

export default quickselect;
