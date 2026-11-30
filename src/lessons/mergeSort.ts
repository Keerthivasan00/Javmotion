import { RowsTracer } from "../engine/rowsTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, RangeMark, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class MergeSort {"],
  ["msig", "    static void mergeSort(int[] arr, int lo, int hi) {"],
  ["base", "        if (lo >= hi) {"],
  ["baseret", "            return;"],
  ["baseend", "        }"],
  ["mid", "        int mid = lo + (hi - lo) / 2;"],
  ["mleft", "        mergeSort(arr, lo, mid);"],
  ["mright", "        mergeSort(arr, mid + 1, hi);"],
  ["mcall", "        merge(arr, lo, mid, hi);"],
  ["mend", "    }"],
  ["blank1", ""],
  ["gsig", "    static void merge(int[] arr, int lo, int mid, int hi) {"],
  ["tmp", "        int[] tmp = new int[hi - lo + 1];"],
  ["ijk", "        int i = lo, j = mid + 1, k = 0;"],
  ["mwhile", "        while (i <= mid && j <= hi) {"],
  ["mif", "            if (arr[i] <= arr[j]) {"],
  ["takel", "                tmp[k++] = arr[i++];"],
  ["melse", "            } else {"],
  ["taker", "                tmp[k++] = arr[j++];"],
  ["mendif", "            }"],
  ["mendw", "        }"],
  ["rest1", "        while (i <= mid) tmp[k++] = arr[i++];"],
  ["rest2", "        while (j <= hi) tmp[k++] = arr[j++];"],
  ["copy", "        for (k = 0; k < tmp.length; k++) arr[lo + k] = tmp[k];"],
  ["gend", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {38, 27, 43, 3, 9, 82}; // the input box replaces these values"],
  ["call", "        mergeSort(arr, 0, arr.length - 1);"],
  ["print", "        System.out.println(Arrays.toString(arr));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["msig", "FUNCTION mergeSort(arr, lo, hi)"],
  ["base", "  IF the range has 0 or 1 values THEN"],
  ["baseret", "    RETURN   (already sorted)"],
  ["mid", "  SET mid TO the middle index of the range"],
  ["mleft", "  CALL mergeSort on the left half (lo .. mid)"],
  ["mright", "  CALL mergeSort on the right half (mid + 1 .. hi)"],
  ["mcall", "  CALL merge to combine the two sorted halves"],
  ["gsig", "FUNCTION merge(arr, lo, mid, hi)"],
  ["tmp", "  CREATE tmp, big enough for the whole range"],
  ["ijk", "  SET i TO start of left half, j TO start of right half, k TO 0"],
  ["mwhile", "  WHILE both halves still have values"],
  ["mif", "    IF the left value <= the right value THEN"],
  ["takel", "      COPY the left value into tmp"],
  ["melse", "    ELSE"],
  ["taker", "      COPY the right value into tmp"],
  ["mendw", "  END WHILE"],
  ["rest1", "  COPY what is left of the left half into tmp"],
  ["rest2", "  COPY what is left of the right half into tmp"],
  ["copy", "  COPY tmp back into arr[lo .. hi]"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["call", "  CALL mergeSort(arr, 0, length - 1)"],
  ["print", "  PRINT arr"],
];

const fmt = (a: readonly (number | string | null)[]) => `[${a.join(", ")}]`;

export function trace(input: number[]): Step[] {
  const t = new RowsTracer();
  const n = input.length;
  t.addRow("arr", input);

  type Frame = { lo: number; hi: number; mid?: number };
  const stack: Frame[] = [];
  const callText = () => {
    const names = stack.map((f) => `mergeSort(${f.lo}, ${f.hi})`);
    return (names.length > 3 ? ["…", ...names.slice(-3)] : names).join(" › ");
  };
  const callRow = (): LoopCtx[] => [{ id: "calls", label: "call stack", iteration: stack.length, vars: {}, text: callText() }];
  const braces = (): RangeMark[] =>
    stack.map((f, d) => ({ id: `call${d}`, from: f.lo, to: f.hi, label: `${f.lo}..${f.hi}`, style: "brace", level: d, tone: d === stack.length - 1 ? "active" : "moved" }));
  const frame = () => {
    const f = stack[stack.length - 1];
    t.vars.lo = f.lo;
    t.vars.hi = f.hi;
    if (f.mid === undefined) delete t.vars.mid;
    else t.vars.mid = f.mid;
    t.loops = callRow();
    t.setRanges("arr", braces());
  };

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array ${fmt(input)}.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls mergeSort for the whole array. Merge Sort splits the range in half again and again until single values remain, then merges the sorted halves back together." });

  const merge = (lo: number, mid: number, hi: number) => {
    const len = hi - lo + 1;
    t.emit({ line: "mcall", tag: "CONCEPT", say: `Both halves (${lo}..${mid} and ${mid + 1}..${hi}) are sorted now. merge(arr, ${lo}, ${mid}, ${hi}) combines them into one sorted range.` });
    t.addRow("tmp", Array(len).fill(null), { label: "tmp", offset: lo, index: false });
    t.emit({ line: "tmp", tag: "UPDATE", say: `tmp = new int[${len}]: scratch space for the merged result (drawn empty; Java fills it with zeros).` });
    let i = lo;
    let j = mid + 1;
    let k = 0;
    t.vars.i = i;
    t.vars.j = j;
    t.vars.k = k;
    const setPtrs = () => {
      t.ptr("arr", "i", i <= mid ? i : undefined);
      t.ptr("arr", "j", j <= hi ? j : undefined);
      t.ptr("tmp", "k", k < len ? k : undefined);
    };
    setPtrs();
    t.emit({ line: "ijk", tag: "UPDATE", say: `i = ${lo} points into the left half, j = ${mid + 1} into the right half, k = 0 is the next free slot in tmp.` });

    const loopCtx = (id: string, label: string, round: number, fin: boolean): LoopCtx => ({ id, label, iteration: round, vars: { i, j }, finished: fin });
    let round = 0;
    for (;;) {
      const go = i <= mid && j <= hi;
      if (go) round++;
      t.loops = [loopCtx("while-m", "while i <= mid && j <= hi", go ? round : round, !go), ...callRow()];
      t.emit({ line: "mwhile", tag: go ? "LOOP" : "NOTICE", say: go ? `Check i <= mid && j <= hi: ${i <= mid} && ${j <= hi} → true. Both halves still have values: compare their front values.` : `Check i <= mid && j <= hi: ${i <= mid} && ${j <= hi} → false. One half is used up; the rest of the other half can be copied as it is.` });
      if (!go) break;
      const a = t.val("arr", i) as number;
      const b = t.val("arr", j) as number;
      const left = a <= b;
      t.emit({ line: "mif", tag: "COMPARE", say: left ? `Compare the front values: arr[${i}] = ${a} <= arr[${j}] = ${b} → true. The left one is smaller (or equal), so it goes first.` : `Compare the front values: arr[${i}] = ${a} <= arr[${j}] = ${b} → false. The right one is smaller, so it goes first.`, ops: [{ t: "compare", a: t.ref("arr", i), b: t.ref("arr", j), result: left, text: `${a} <= ${b} → ${left}` }] });
      if (left) {
        const ops = t.move("arr", i, "tmp", k);
        i++;
        k++;
        t.vars.i = i;
        t.vars.k = k;
        setPtrs();
        t.emit({ line: "takel", tag: "UPDATE", say: `tmp[${k - 1}] = arr[${i - 1}] = ${a}; then i and k both advance.`, ops });
      } else {
        t.emit({ line: "melse", tag: "NOTICE", say: "The if-condition was false, so the else branch runs." });
        const ops = t.move("arr", j, "tmp", k);
        j++;
        k++;
        t.vars.j = j;
        t.vars.k = k;
        setPtrs();
        t.emit({ line: "taker", tag: "UPDATE", say: `tmp[${k - 1}] = arr[${j - 1}] = ${b}; then j and k both advance.`, ops });
      }
    }

    for (const side of ["rest1", "rest2"] as const) {
      const isLeft = side === "rest1";
      let r = 0;
      for (;;) {
        const go = isLeft ? i <= mid : j <= hi;
        if (go) r++;
        t.loops = [loopCtx(isLeft ? "while-r1" : "while-r2", isLeft ? "while i <= mid" : "while j <= hi", r, !go), ...callRow()];
        if (!go) {
          t.emit({ line: side, tag: "NOTICE", say: isLeft ? `Check i <= mid: ${i} <= ${mid} → false. No values are left in the left half.` : `Check j <= hi: ${j} <= ${hi} → false. No values are left in the right half.` });
          break;
        }
        const from = isLeft ? i : j;
        const v = t.val("arr", from) as number;
        const ops = t.move("arr", from, "tmp", k);
        if (isLeft) i++;
        else j++;
        k++;
        t.vars.i = i;
        t.vars.j = j;
        t.vars.k = k;
        setPtrs();
        t.emit({ line: side, tag: "UPDATE", say: `${isLeft ? "i <= mid" : "j <= hi"} is true: copy the leftover ${v} (arr[${from}]) into tmp[${k - 1}]. It is already bigger than everything in tmp, so no comparison is needed.`, ops });
      }
    }

    t.ptr("arr", "i", undefined);
    t.ptr("arr", "j", undefined);
    t.ptr("tmp", "k", undefined);
    let c = 0;
    for (;;) {
      const go = c < len;
      t.vars.k = c;
      t.loops = [{ id: "for-k", label: "for k", iteration: go ? c + 1 : len, total: len, vars: { k: c }, finished: !go }, ...callRow()];
      t.ptr("tmp", "k", go ? c : undefined);
      if (!go) {
        t.emit({ line: "copy", tag: "NOTICE", say: `k++ makes k = ${c}. Check ${c} < tmp.length (${c} < ${len}) → false. Everything is copied back: arr[${lo}..${hi}] is sorted.` });
        break;
      }
      const ops = t.move("tmp", c, "arr", lo + c);
      t.state("arr", lo + c, "done");
      t.emit({ line: "copy", tag: "UPDATE", say: `arr[lo + k] = tmp[k] → arr[${lo + c}] = ${t.val("arr", lo + c)}. The merged value travels from tmp back into the array.`, ops });
      c++;
    }
    t.ptr("tmp", "k", undefined);
    t.removeRow("tmp");
    for (const key of ["i", "j", "k"]) delete t.vars[key];
  };

  const sort = (lo: number, hi: number): void => {
    stack.push({ lo, hi });
    frame();
    const base = lo >= hi;
    t.emit({ line: "base", tag: base ? "NOTICE" : "LOOP", say: base ? `mergeSort(${lo}, ${hi}): lo >= hi is ${lo} >= ${hi} → true. ${lo === hi ? "One value is sorted by definition." : "An empty range has nothing to sort."}` : `mergeSort(${lo}, ${hi}): lo >= hi is ${lo} >= ${hi} → false. ${hi - lo + 1} values: split the range in half.` });
    if (base) {
      if (lo === hi) t.state("arr", lo, "done");
      t.emit({ line: "baseret", tag: "RESULT", say: "return: this call is finished and its parent continues." });
      stack.pop();
      return;
    }
    const mid = lo + Math.floor((hi - lo) / 2);
    stack[stack.length - 1].mid = mid;
    frame();
    t.emit({ line: "mid", tag: "UPDATE", say: `mid = lo + (hi - lo) / 2 = ${lo} + (${hi} - ${lo}) / 2 = ${mid}. The left half is ${lo}..${mid}, the right half ${mid + 1}..${hi}.` });
    t.emit({ line: "mleft", tag: "CONCEPT", say: `Sort the left half first: mergeSort(arr, ${lo}, ${mid}).` });
    sort(lo, mid);
    frame();
    t.emit({ line: "mright", tag: "CONCEPT", say: `The left half ${lo}..${mid} is sorted. Now the right half: mergeSort(arr, ${mid + 1}, ${hi}).` });
    sort(mid + 1, hi);
    frame();
    merge(lo, mid, hi);
    stack.pop();
  };
  sort(0, n - 1);

  t.loops = [];
  t.vars = {};
  t.setRanges("arr", []);
  t.emit({ line: "print", tag: "RESULT", say: `All calls have returned. The array is sorted: ${fmt(t.row("arr").cells.map((c) => c.value))}.`, output: [fmt(t.row("arr").cells.map((c) => c.value))] });
  return t.steps;
}

export const mergeSort: Lesson<number[]> = {
  slug: "merge-sort",
  title: "Merge Sort",
  category: "Sorting",
  difficulty: "Medium",
  intro:
    "Merge Sort is divide and conquer. It splits the array in half, sorts each half by the same method, and then merges the two sorted halves: repeatedly take the smaller of the two front values. A single value is already sorted, which stops the splitting.",
  notice:
    "The brackets under the array are the active calls, one level per call, so you can see the array being split level by level. The merge then runs back up: each merge copies into a scratch row (tmp) and back, and the merged range turns green.",
  complexity: {
    time: "O(n log n)",
    space: "O(n)",
    why: "Halving gives about log₂ n levels, and the merges on each level touch every value once (n steps). The tmp array needs up to n extra slots.",
  },
  java,
  pseudocode,
  defaultInput: "38, 27, 43, 3, 9, 82",
  inputHint: "e.g. 38, 27, 43, 3, 9, 82",
  presets: [
    { label: "Mixed", input: "38, 27, 43, 3, 9, 82" },
    { label: "Reversed", input: "8, 7, 6, 5, 4, 3, 2, 1" },
    { label: "Already sorted", input: "1, 2, 3, 4, 5" },
    { label: "Single element", input: "5" },
  ],
  parseInput: (raw) => parseIntList(raw, 10),
  trace,
};

export default mergeSort;
