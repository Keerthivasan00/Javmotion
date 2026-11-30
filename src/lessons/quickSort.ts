import { ArrayTracer } from "../engine/arrayTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { PARTITION_JAVA, PARTITION_PSEUDO, fmtArr, refreshRange, tracePartition } from "./partition";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class QuickSort {"],
  ["qsig", "    static void quickSort(int[] arr, int lo, int hi) {"],
  ["qsif", "        if (lo < hi) {"],
  ["pcall", "            int p = partition(arr, lo, hi);"],
  ["qsleft", "            quickSort(arr, lo, p - 1);"],
  ["qsright", "            quickSort(arr, p + 1, hi);"],
  ["qsendif", "        }"],
  ["qsend", "    }"],
  ["blank1", ""],
  ...PARTITION_JAVA,
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {7, 2, 9, 4, 3, 8}; // the input box replaces these values"],
  ["call", "        quickSort(arr, 0, arr.length - 1);"],
  ["print", "        System.out.println(Arrays.toString(arr));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["qsig", "FUNCTION quickSort(arr, lo, hi)"],
  ["qsif", "  IF the range has at least 2 values THEN"],
  ["pcall", "    SET p TO partition(arr, lo, hi)"],
  ["qsleft", "    CALL quickSort on the left part (lo .. p - 1)"],
  ["qsright", "    CALL quickSort on the right part (p + 1 .. hi)"],
  ["qsendif", "  END IF"],
  ...PARTITION_PSEUDO,
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["call", "  CALL quickSort(arr, 0, length - 1)"],
  ["print", "  PRINT arr"],
];

export type QuickSortRef = { compares: { a: number; b: number; result: boolean }[]; swaps: number };

export function trace(input: number[]): Step[] {
  const t = new ArrayTracer(input);
  const n = input.length;

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array ${fmtArr(input)}.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls quickSort for the whole array: indexes 0 to length - 1. Quick Sort picks a pivot, puts smaller values on its left and bigger values on its right, then sorts each side the same way." });

  type Frame = { lo: number; hi: number; p?: number };
  const stack: Frame[] = [];
  const callText = () => {
    const names = stack.map((f) => `quickSort(${f.lo}, ${f.hi})`);
    return (names.length > 3 ? ["…", ...names.slice(-3)] : names).join(" › ");
  };
  const callRow = (): LoopCtx[] => [{ id: "calls", label: "call stack", iteration: stack.length, vars: {}, text: callText() }];
  const frame = () => {
    const f = stack[stack.length - 1];
    t.vars.lo = f.lo;
    t.vars.hi = f.hi;
    if (f.p === undefined) delete t.vars.p;
    else t.vars.p = f.p;
    t.loops = callRow();
    refreshRange(t, f.lo, f.hi);
  };

  const qs = (lo: number, hi: number): void => {
    stack.push({ lo, hi });
    frame();
    const go = lo < hi;
    t.emit({
      line: "qsif",
      tag: go ? "LOOP" : "NOTICE",
      say: go ? `quickSort(${lo}, ${hi}): lo < hi is ${lo} < ${hi} → true, so the range has ${hi - lo + 1} values and needs sorting.` : lo === hi ? `quickSort(${lo}, ${hi}): lo < hi is false. A range with a single value is already sorted, so this call returns.` : `quickSort(${lo}, ${hi}): lo < hi is false. The range is empty, so there is nothing to sort and this call returns.`,
    });
    if (go) {
      t.emit({ line: "pcall", tag: "CONCEPT", say: `Call partition(arr, ${lo}, ${hi}) to arrange the range around a pivot. It returns the pivot's final index.` });
      const p = tracePartition(t, lo, hi, callRow());
      stack[stack.length - 1].p = p;
      frame();
      t.emit({ line: "qsleft", tag: "CONCEPT", say: `p = ${p}. Sort the left part: indexes ${lo} to ${p - 1}${p - 1 < lo ? " (empty)" : ""}.` });
      qs(lo, p - 1);
      frame();
      t.emit({ line: "qsright", tag: "CONCEPT", say: `Back in quickSort(${lo}, ${hi}). Sort the right part: indexes ${p + 1} to ${hi}${p + 1 > hi ? " (empty)" : ""}.` });
      qs(p + 1, hi);
    } else if (lo === hi) {
      t.setState(lo, "done");
    }
    stack.pop();
  };
  qs(0, n - 1);

  t.loops = [];
  t.vars = {};
  for (let k = 0; k < n; k++) t.setState(k, "done");
  t.emit({ line: "print", tag: "RESULT", say: `All calls have returned and every value is in its final place: ${fmtArr(t.values())}.`, output: [fmtArr(t.values())] });
  return t.steps;
}

export const quickSort: Lesson<number[]> = {
  slug: "quick-sort",
  title: "Quick Sort",
  category: "Sorting",
  difficulty: "Medium",
  intro:
    "Quick Sort picks one value as the pivot and partitions the range: everything smaller goes to the pivot's left, everything else to its right. The pivot is then in its final place, and each side is sorted by the same method (recursion).",
  notice:
    "Watch i and j in the partition: j scans, i marks where the next small value goes. Green values are final. The call stack row shows which sub-range the current call is sorting; the rest of the array is faded.",
  complexity: {
    time: "O(n log n) average, O(n²) worst",
    space: "O(log n) stack",
    why: "A good pivot splits the range in half, giving log n levels of n comparisons each. With this last-element pivot, an already sorted array splits as 1 and n - 1 every time, giving n levels. The recursion needs stack space for its depth.",
  },
  java,
  pseudocode,
  defaultInput: "7, 2, 9, 4, 3, 8",
  inputHint: "e.g. 7, 2, 9, 4, 3, 8",
  presets: [
    { label: "Mixed", input: "7, 2, 9, 4, 3, 8" },
    { label: "Already sorted (worst)", input: "1, 2, 3, 4, 5, 6" },
    { label: "Duplicates", input: "4, 2, 4, 1, 2, 4" },
    { label: "Single element", input: "5" },
  ],
  parseInput: (raw) => parseIntList(raw, 10),
  trace,
};

export default quickSort;
