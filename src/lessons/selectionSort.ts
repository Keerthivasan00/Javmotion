import { ArrayTracer } from "../engine/arrayTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class SelectionSort {"],
  ["sig", "    static void selectionSort(int[] arr) {"],
  ["n", "        int n = arr.length;"],
  ["outer", "        for (int i = 0; i < n - 1; i++) {"],
  ["mininit", "            int minIdx = i;"],
  ["inner", "            for (int j = i + 1; j < n; j++) {"],
  ["if", "                if (arr[j] < arr[minIdx]) {"],
  ["setmin", "                    minIdx = j;"],
  ["endif", "                }"],
  ["endinner", "            }"],
  ["swapif", "            if (minIdx != i) {"],
  ["temp", "                int temp = arr[i];"],
  ["a1", "                arr[i] = arr[minIdx];"],
  ["a2", "                arr[minIdx] = temp;"],
  ["endswap", "            }"],
  ["endouter", "        }"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {64, 25, 12, 22, 11}; // the input box replaces these values"],
  ["call", "        selectionSort(arr);"],
  ["print", "        System.out.println(Arrays.toString(arr));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION selectionSort(arr)"],
  ["n", "  SET n TO length(arr)"],
  ["outer", "  REPEAT for i FROM 0 WHILE i < n - 1"],
  ["mininit", "    ASSUME the smallest is at index i"],
  ["inner", "    REPEAT for j FROM i + 1 WHILE j < n"],
  ["if", "      IF arr[j] < arr[smallest] THEN"],
  ["setmin", "        REMEMBER j as the new smallest"],
  ["endif", "      END IF"],
  ["endinner", "    END REPEAT"],
  ["swapif", "    IF smallest is not already at i THEN"],
  ["temp", "      SAVE arr[i] IN temp"],
  ["a1", "      COPY arr[smallest] INTO arr[i]"],
  ["a2", "      PUT temp INTO arr[smallest]"],
  ["endswap", "    END IF"],
  ["endouter", "  END REPEAT"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["call", "  CALL selectionSort(arr)"],
  ["print", "  PRINT arr"],
];

const fmt = (a: readonly number[]) => `[${a.join(", ")}]`;

export function trace(input: number[]): Step[] {
  const t = new ArrayTracer(input);
  const n = input.length;

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array ${fmt(input)}.` });
  t.emit({
    line: "call",
    tag: "CONCEPT",
    say: "main calls selectionSort(arr). The array is passed by reference, so it is sorted in place.",
  });
  t.vars.n = n;
  t.emit({
    line: "n",
    tag: "UPDATE",
    say: `n = arr.length = ${n}. Each pass picks the smallest remaining value and puts it at the front, so n - 1 = ${n - 1} passes are enough.`,
  });

  const outerCtx = (i: number, finished: boolean) => ({
    id: "for-i",
    label: "for i",
    iteration: finished ? i : i + 1,
    total: n - 1,
    vars: { i },
    finished,
  });
  const innerCtx = (i: number, j: number, finished: boolean) => ({
    id: "for-j",
    label: "for j",
    iteration: finished ? j - i - 1 : j - i,
    total: n - 1 - i,
    vars: { j },
    finished,
  });

  let minIdx = 0;
  for (let i = 0; ; i++) {
    const go = i < n - 1;
    t.vars.i = i;
    t.loops = [outerCtx(i, !go)];
    t.setPointer("i", i);
    if (!go) {
      for (let k = 0; k < n; k++) t.setState(k, "done");
      t.setPointer("i", undefined);
      t.emit({
        line: "outer",
        tag: "RESULT",
        say: `${i === 0 ? "The loop starts" : `i++ makes i = ${i}`}. Check ${i} < n - 1 (${i} < ${n - 1}) → false. Every value is in place, so the array is sorted.`,
      });
      break;
    }
    t.emit({
      line: "outer",
      tag: "LOOP",
      say:
        i === 0
          ? `Pass 1 of ${n - 1} starts: i = 0. We will find the smallest value in the whole array. Check 0 < ${n - 1} → true.`
          : `i++ makes i = ${i}. Check ${i} < ${n - 1} → true. Pass ${i + 1} looks for the smallest value from index ${i} onward.`,
    });

    minIdx = i;
    t.vars.minIdx = minIdx;
    t.setPointer("min", minIdx);
    t.setState(minIdx, "active");
    t.emit({
      line: "mininit",
      tag: "UPDATE",
      say: `Assume the smallest value is the first one we look at: minIdx = i = ${i} (value ${t.cells[i].value}).`,
    });

    const lim = n;
    for (let j = i + 1; ; j++) {
      const goj = j < lim;
      t.vars.j = j;
      t.loops = [outerCtx(i, false), innerCtx(i, j, !goj)];
      t.setPointer("j", j);
      if (!goj) {
        t.emit({
          line: "inner",
          tag: "NOTICE",
          say: `j++ makes j = ${j}. Check ${j} < n (${j} < ${n}) → false. The scan is over: the smallest value is at index ${minIdx} (value ${t.cells[minIdx].value}).`,
        });
        break;
      }
      t.emit({
        line: "inner",
        tag: "LOOP",
        say:
          j === i + 1
            ? `The inner loop starts at j = i + 1 = ${j}. Check ${j} < ${n} → true.`
            : `j++ makes j = ${j}. Check ${j} < ${n} → true, so look at the next value.`,
      });

      const a = t.cells[j].value;
      const b = t.cells[minIdx].value;
      const smaller = a < b;
      t.emit({
        line: "if",
        tag: "COMPARE",
        say: smaller
          ? `Compare arr[${j}] = ${a} with the smallest so far, arr[${minIdx}] = ${b}: ${a} < ${b} is true. We found a new smallest value.`
          : `Compare arr[${j}] = ${a} with the smallest so far, arr[${minIdx}] = ${b}: ${a} < ${b} is false. Keep the current smallest.`,
        ops: [{ t: "compare", a: t.ref(j), b: t.ref(minIdx), result: smaller, text: `${a} < ${b} → ${smaller}` }],
      });
      if (smaller) {
        t.setState(minIdx, "default");
        minIdx = j;
        t.vars.minIdx = minIdx;
        t.setPointer("min", minIdx);
        t.setState(minIdx, "active");
        t.emit({
          line: "setmin",
          tag: "UPDATE",
          say: `minIdx = j = ${j}. The smallest value so far is now ${a}.`,
          ops: [{ t: "highlight", target: t.ref(minIdx) }],
        });
      }
    }
    delete t.vars.j;
    t.setPointer("j", undefined);

    const differs = minIdx !== i;
    t.emit({
      line: "swapif",
      tag: "COMPARE",
      say: differs
        ? `minIdx != i is ${minIdx} != ${i} → true. The smallest value ${t.cells[minIdx].value} is not at the front yet, so swap it into index ${i}.`
        : `minIdx != i is ${minIdx} != ${i} → false. The value ${t.cells[i].value} is already the smallest, so no swap is needed.`,
      ops: [{ t: "compare", a: t.ref(i), b: t.ref(minIdx), result: differs, text: `${minIdx} != ${i} → ${differs}` }],
    });

    if (differs) {
      const a = t.cells[i].value;
      const b = t.cells[minIdx].value;
      t.vars.temp = a;
      const lift = t.lift(i, "temp");
      t.emit({
        line: "temp",
        tag: "SWAP",
        say: `Swap, step 1: save arr[${i}] = ${a} in temp.`,
        ops: [lift],
      });
      const mv = t.shiftIntoHole(minIdx);
      t.emit({
        line: "a1",
        tag: "SWAP",
        say: `Swap, step 2: copy the smallest value arr[${minIdx}] = ${b} into arr[${i}]. The dashed slot keeps a stale copy until it is overwritten.`,
        ops: [mv],
      });
      const put = t.drop();
      t.setState(i, "done");
      t.emit({
        line: "a2",
        tag: "SWAP",
        say: `Swap, step 3: arr[${minIdx}] = temp = ${a}. Index ${i} now holds its final value ${b} (green). The array is ${fmt(t.values())}.`,
        ops: [put],
      });
      delete t.vars.temp;
    } else {
      t.setState(i, "done");
    }
    t.setState(i, "done");
    delete t.vars.minIdx;
    t.setPointer("min", undefined);
  }

  delete t.vars.i;
  t.loops = [];
  t.emit({
    line: "print",
    tag: "RESULT",
    say: `Back in main, the array is sorted: ${fmt(t.values())}. println prints it.`,
    output: [fmt(t.values())],
  });
  return t.steps;
}

export const selectionSort: Lesson<number[]> = {
  slug: "selection-sort",
  title: "Selection Sort",
  category: "Sorting",
  difficulty: "Easy",
  intro:
    "Selection Sort repeatedly scans the unsorted part of the array for its smallest value, then swaps that value to the front of the unsorted part. The sorted part grows from the left, one value per pass.",
  notice:
    "The inner loop only reads: it compares and remembers an index (minIdx). Only after the scan ends does a single swap move anything, so Selection Sort never makes more than n - 1 swaps.",
  complexity: {
    time: "O(n²)",
    space: "O(1)",
    why: "Finding the smallest value always scans the rest of the array, about n × (n − 1) / 2 comparisons in total, even if the array is already sorted. Only O(1) extra variables are used.",
  },
  java,
  pseudocode,
  defaultInput: "64, 25, 12, 22, 11",
  inputHint: "e.g. 64, 25, 12, 22, 11",
  presets: [
    { label: "Classic", input: "64, 25, 12, 22, 11" },
    { label: "Reversed", input: "9, 7, 5, 3, 1" },
    { label: "Already sorted", input: "1, 2, 3, 4, 5" },
    { label: "Duplicates", input: "4, 2, 4, 1, 2" },
  ],
  parseInput: (raw) => parseIntList(raw, 12),
  trace,
};

export default selectionSort;
