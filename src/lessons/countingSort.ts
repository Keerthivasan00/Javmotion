import { RowsTracer } from "../engine/rowsTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, Op, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class CountingSort {"],
  ["sig", "    static void countingSort(int[] arr) {"],
  ["max", "        int max = Arrays.stream(arr).max().getAsInt();"],
  ["calloc", "        int[] count = new int[max + 1];"],
  ["f1", "        for (int x : arr) {"],
  ["c1", "            count[x]++;"],
  ["e1", "        }"],
  ["f2", "        for (int i = 1; i < count.length; i++) {"],
  ["c2", "            count[i] += count[i - 1];"],
  ["e2", "        }"],
  ["oalloc", "        int[] out = new int[arr.length];"],
  ["f3", "        for (int i = arr.length - 1; i >= 0; i--) {"],
  ["c3", "            out[--count[arr[i]]] = arr[i];"],
  ["e3", "        }"],
  ["f4", "        for (int i = 0; i < arr.length; i++) {"],
  ["c4", "            arr[i] = out[i];"],
  ["e4", "        }"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {4, 2, 2, 8, 3, 3, 1}; // the input box replaces these values"],
  ["call", "        countingSort(arr);"],
  ["print", "        System.out.println(Arrays.toString(arr));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION countingSort(arr)   (values are small whole numbers)"],
  ["max", "  SET max TO the biggest value"],
  ["calloc", "  CREATE count with max + 1 slots, all 0"],
  ["f1", "  REPEAT for each value x IN arr"],
  ["c1", "    ADD 1 TO count[x]   (count how often x occurs)"],
  ["e1", "  END REPEAT"],
  ["f2", "  REPEAT for i FROM 1 WHILE i < length(count)"],
  ["c2", "    ADD count[i - 1] TO count[i]   (running total)"],
  ["e2", "  END REPEAT"],
  ["oalloc", "  CREATE out with length(arr) slots"],
  ["f3", "  REPEAT for i FROM the last index DOWN TO 0"],
  ["c3", "    SUBTRACT 1 FROM count[arr[i]], PUT arr[i] INTO out at that position"],
  ["e3", "  END REPEAT"],
  ["f4", "  REPEAT for i FROM 0 WHILE i < length(arr)"],
  ["c4", "    COPY out[i] INTO arr[i]"],
  ["e4", "  END REPEAT"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["call", "  CALL countingSort(arr)"],
  ["print", "  PRINT arr"],
];

const fmt = (a: readonly (number | string | null)[]) => `[${a.join(", ")}]`;

export function trace(input: number[]): Step[] {
  const t = new RowsTracer();
  const n = input.length;
  const max = Math.max(...input);
  t.addRow("arr", input);

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array ${fmt(input)}. Every value is a small whole number between 0 and 9.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls countingSort(arr). It never compares two values with each other: it counts how many times each value occurs." });
  t.vars.max = max;
  t.emit({ line: "max", tag: "UPDATE", say: `max = ${max}: the biggest value decides how many counters we need.` });
  t.addRow("count", Array(max + 1).fill(0), { label: "count" });
  t.emit({ line: "calloc", tag: "CONCEPT", say: `count = new int[${max + 1}]: one counter for each possible value 0..${max}. The number under a counter is the value it counts. All start at 0.` });

  // pass 1: count occurrences
  const xCtx = (i: number, fin: boolean): LoopCtx => ({ id: "for-x", label: "for x", iteration: fin ? n : i + 1, total: n, vars: { x: fin ? "–" : input[i] }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i < n;
    t.loops = [xCtx(i, !go)];
    if (go) t.vars.x = input[i];
    else delete t.vars.x;
    t.ptr("arr", "x", go ? i : undefined);
    t.emit({ line: "f1", tag: go ? "LOOP" : "NOTICE", say: go ? `x = arr[${i}] = ${input[i]}: the next value to count.` : "Every value was counted. count[v] now says how many times v occurs." });
    if (!go) break;
    const x = input[i];
    const old = t.val("count", x) as number;
    const put = t.put("count", x, old + 1);
    t.state("count", x, "active");
    t.emit({ line: "c1", tag: "UPDATE", say: `count[${x}]++ → count[${x}] goes from ${old} to ${old + 1}: one more ${x} seen.`, ops: [{ t: "move", from: t.ref("arr", i), to: t.ref("count", x), value: x }, put] });
    t.state("count", x, undefined);
  }
  delete t.vars.x;
  t.ptr("arr", "x", undefined);

  // pass 2: running totals
  const pCtx = (i: number, fin: boolean): LoopCtx => ({ id: "for-p", label: "for i", iteration: fin ? max : i, total: max, vars: { i }, finished: fin });
  for (let i = 1; ; i++) {
    const go = i <= max;
    t.vars.i = i;
    t.loops = [pCtx(i, !go)];
    t.ptr("count", "i", go ? i : undefined);
    t.emit({ line: "f2", tag: go ? "LOOP" : "NOTICE", say: go ? (i === 1 ? `The loop starts at i = 1. Check 1 < count.length (1 < ${max + 1}) → true.` : `i++ makes i = ${i}. Check ${i} < ${max + 1} → true.`) : `i++ makes i = ${i}. Check ${i} < ${max + 1} → false. count[v] is now the number of values that are <= v, which is where the LAST v belongs in the sorted output (plus one).` });
    if (!go) break;
    const a = t.val("count", i) as number;
    const b = t.val("count", i - 1) as number;
    const put = t.put("count", i, a + b);
    t.emit({ line: "c2", tag: "UPDATE", say: `count[${i}] += count[${i - 1}] → ${a} + ${b} = ${a + b}: ${a + b} values are <= ${i}.`, ops: [{ t: "highlight", target: t.ref("count", i - 1) }, put] });
  }
  delete t.vars.i;
  t.ptr("count", "i", undefined);
  t.loops = [];

  t.addRow("out", Array(n).fill(null), { label: "out" });
  t.emit({ line: "oalloc", tag: "CONCEPT", say: `out = new int[${n}]: the sorted result will be built here.` });

  // pass 3: place values, from the right (keeps equal values in their original order)
  const qCtx = (i: number, fin: boolean): LoopCtx => ({ id: "for-q", label: "for i (downward)", iteration: fin ? n : n - i, total: n, vars: { i }, finished: fin });
  for (let i = n - 1; ; i--) {
    const go = i >= 0;
    t.vars.i = i;
    t.loops = [qCtx(i, !go)];
    t.ptr("arr", "i", go ? i : undefined);
    t.emit({ line: "f3", tag: go ? "LOOP" : "NOTICE", say: go ? (i === n - 1 ? `The loop starts at the last index, i = ${i}. Walking right to left keeps equal values in their original order (a stable sort). Check ${i} >= 0 → true.` : `i-- makes i = ${i}. Check ${i} >= 0 → true.`) : `i-- makes i = ${i}. Check ${i} >= 0 → false. Every value has been placed in out.` });
    if (!go) break;
    const v = input[i];
    const left = t.val("count", v) as number;
    const pos = left - 1;
    const ops: Op[] = [t.put("count", v, pos), ...t.move("arr", i, "out", pos)];
    t.state("out", pos, "done");
    t.emit({ line: "c3", tag: "UPDATE", say: `--count[${v}] makes count[${v}] = ${pos}, so ${v} goes to out[${pos}]. (The ${left} values <= ${v} fill out[0..${pos}] from the right.)`, ops });
  }
  delete t.vars.i;
  t.ptr("arr", "i", undefined);

  // pass 4: copy back
  const cCtx = (i: number, fin: boolean): LoopCtx => ({ id: "for-c", label: "for i", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [cCtx(i, !go)];
    t.ptr("out", "i", go ? i : undefined);
    t.emit({ line: "f4", tag: go ? "LOOP" : "NOTICE", say: go ? `i = ${i}: copy out[${i}] back into arr.` : `i++ makes i = ${i}. Check ${i} < ${n} → false. The array is sorted.` });
    if (!go) break;
    const ops = t.move("out", i, "arr", i);
    t.state("arr", i, "done");
    t.emit({ line: "c4", tag: "UPDATE", say: `arr[${i}] = out[${i}] = ${t.val("arr", i)}.`, ops });
  }
  t.loops = [];
  t.vars = {};
  t.ptr("out", "i", undefined);
  const sorted = t.row("arr").cells.map((c) => c.value);
  t.emit({ line: "print", tag: "RESULT", say: `The array is sorted: ${fmt(sorted)}. No two values were ever compared with each other.`, output: [fmt(sorted)] });
  return t.steps;
}

export const countingSort: Lesson<number[]> = {
  slug: "counting-sort",
  title: "Counting Sort",
  category: "Sorting",
  difficulty: "Medium",
  intro:
    "Counting Sort works when the values are small whole numbers. It counts how often each value occurs, turns the counts into running totals (which tell where each value belongs), and then places every value straight into its final slot. No comparisons between values are needed.",
  notice:
    "The count row is indexed by value, not by position. After the running totals, count[v] says how many values are <= v. Filling out from the right while decrementing count[v] puts equal values in their original order.",
  complexity: {
    time: "O(n + k)",
    space: "O(n + k)",
    why: "n values are counted and placed once each, and the k + 1 counters are passed over once, where k is the biggest value. The count and out arrays need k + 1 and n extra slots.",
  },
  java,
  pseudocode,
  defaultInput: "4, 2, 2, 8, 3, 3, 1",
  inputHint: "whole numbers 0 to 9, e.g. 4, 2, 2, 8, 3, 3, 1",
  presets: [
    { label: "With duplicates", input: "4, 2, 2, 8, 3, 3, 1" },
    { label: "Reversed", input: "9, 7, 5, 3, 1" },
    { label: "All equal", input: "5, 5, 5, 5" },
    { label: "Single element", input: "0" },
  ],
  parseInput: (raw) => parseIntList(raw, 10, { min: 0, max: 9 }),
  trace,
};

export default countingSort;
