import { ArrayTracer } from "../engine/arrayTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class BubbleSort {"],
  ["sig", "    static void bubbleSort(int[] arr) {"],
  ["n", "        int n = arr.length;"],
  ["outer", "        for (int i = 0; i < n - 1; i++) {"],
  ["inner", "            for (int j = 0; j < n - 1 - i; j++) {"],
  ["if", "                if (arr[j] > arr[j + 1]) {"],
  ["temp", "                    int temp = arr[j];"],
  ["a1", "                    arr[j] = arr[j + 1];"],
  ["a2", "                    arr[j + 1] = temp;"],
  ["endif", "                }"],
  ["endinner", "            }"],
  ["endouter", "        }"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {5, 1, 4, 2, 8}; // the input box replaces these values"],
  ["call", "        bubbleSort(arr);"],
  ["print", "        System.out.println(Arrays.toString(arr));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION bubbleSort(arr)"],
  ["n", "  SET n TO length(arr)"],
  ["outer", "  REPEAT for i FROM 0 WHILE i < n - 1"],
  ["inner", "    REPEAT for j FROM 0 WHILE j < n - 1 - i"],
  ["if", "      IF arr[j] > arr[j + 1] THEN"],
  ["temp", "        SAVE arr[j] IN temp"],
  ["a1", "        COPY arr[j + 1] INTO arr[j]"],
  ["a2", "        PUT temp INTO arr[j + 1]"],
  ["endif", "      END IF"],
  ["endinner", "    END REPEAT"],
  ["endouter", "  END REPEAT"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["call", "  CALL bubbleSort(arr)"],
  ["print", "  PRINT arr"],
];

const fmt = (a: readonly number[]) => `[${a.join(", ")}]`;

export function trace(input: number[]): Step[] {
  const t = new ArrayTracer(input);
  const n = input.length;

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array ${fmt(input)}. We want it in ascending order.` });
  t.emit({
    line: "call",
    tag: "CONCEPT",
    say: "main calls bubbleSort(arr). Java passes the array by reference, so the method rearranges this very array.",
  });
  t.vars.n = n;
  t.emit({
    line: "n",
    tag: "UPDATE",
    say: `n = arr.length = ${n}. Each pass fixes one value at the end, so at most n - 1 = ${n - 1} passes are needed.`,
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
    iteration: finished ? j : j + 1,
    total: n - 1 - i,
    vars: { j },
    finished,
  });

  for (let i = 0; ; i++) {
    const go = i < n - 1;
    t.vars.i = i;
    t.loops = [outerCtx(i, !go)];
    if (!go) {
      for (let k = 0; k < n; k++) t.setState(k, "done");
      t.emit({
        line: "outer",
        tag: "RESULT",
        say: `${i === 0 ? "The loop starts" : `i++ makes i = ${i}`}. Check ${i} < n - 1 (${i} < ${n - 1}) → false. No passes are left, so the whole array is sorted.`,
      });
      break;
    }
    t.emit({
      line: "outer",
      tag: "LOOP",
      say:
        i === 0
          ? `Pass 1 of ${n - 1} starts: i = 0. Check 0 < n - 1 (0 < ${n - 1}) → true.`
          : `i++ makes i = ${i}. Check ${i} < ${n - 1} → true, so pass ${i + 1} of ${n - 1} starts. The last ${i} value${i > 1 ? "s are" : " is"} already in place (green).`,
    });

    const lim = n - 1 - i;
    for (let j = 0; ; j++) {
      delete t.vars.temp;
      const goj = j < lim;
      t.vars.j = j;
      t.loops = [outerCtx(i, false), innerCtx(i, j, !goj)];
      t.setPointer("j", j);
      if (!goj) {
        t.setState(lim, "done");
        t.emit({
          line: "inner",
          tag: "NOTICE",
          say: `j++ makes j = ${j}. Check ${j} < n - 1 - i (${j} < ${lim}) → false. The pass is over: the biggest unsorted value has bubbled to index ${lim} and is now in its final place.`,
        });
        break;
      }
      t.emit({
        line: "inner",
        tag: "LOOP",
        say:
          j === 0
            ? `The inner loop starts: j = 0. Check 0 < n - 1 - i (0 < ${lim}) → true.`
            : `j++ makes j = ${j}. Check ${j} < ${lim} → true, so compare the next neighbours.`,
      });

      const a = t.cells[j].value;
      const b = t.cells[j + 1].value;
      const swap = a > b;
      t.emit({
        line: "if",
        tag: "COMPARE",
        say: swap
          ? `Compare arr[${j}] = ${a} with arr[${j + 1}] = ${b}: ${a} > ${b} is true. They are in the wrong order, so swap them.`
          : `Compare arr[${j}] = ${a} with arr[${j + 1}] = ${b}: ${a} > ${b} is false. This pair is already in order, so nothing moves.`,
        ops: [{ t: "compare", a: t.ref(j), b: t.ref(j + 1), result: swap, text: `${a} > ${b} → ${swap}` }],
      });
      if (!swap) continue;

      t.vars.temp = a;
      const lift = t.lift(j, "temp");
      t.emit({
        line: "temp",
        tag: "SWAP",
        say: `Swap, step 1: save arr[${j}] = ${a} in temp, so it is not lost when we overwrite that slot.`,
        ops: [lift],
      });
      const mv = t.shiftIntoHole(j + 1);
      t.emit({
        line: "a1",
        tag: "SWAP",
        say: `Swap, step 2: copy arr[${j + 1}] = ${b} into arr[${j}]. The ${b} slides left; the dashed slot still holds a stale copy until it is overwritten.`,
        ops: [mv],
      });
      const put = t.drop();
      t.emit({
        line: "a2",
        tag: "SWAP",
        say: `Swap, step 3: arr[${j + 1}] = temp = ${a}. The saved ${a} drops in. The array is now ${fmt(t.values())}.`,
        ops: [put],
      });
    }
    delete t.vars.j;
    delete t.vars.temp;
    t.setPointer("j", undefined);
  }

  delete t.vars.i;
  t.loops = [];
  t.setPointer("j", undefined);
  t.emit({
    line: "print",
    tag: "RESULT",
    say: `Back in main, the array is sorted: ${fmt(t.values())}. println prints it.`,
    output: [fmt(t.values())],
  });
  return t.steps;
}

export const bubbleSort: Lesson<number[]> = {
  slug: "bubble-sort",
  title: "Bubble Sort",
  category: "Sorting",
  difficulty: "Easy",
  intro:
    "Bubble Sort walks along the array comparing neighbours and swapping any pair that is out of order. After each full pass the largest remaining value has “bubbled” to the end, so every pass can stop one slot earlier.",
  notice:
    "Watch the inner loop row restart for every pass of the outer loop, and the green tail grow by one each time. A swap needs three Java lines because the temp variable keeps one value safe while the other is copied over it.",
  complexity: {
    time: "O(n²)",
    space: "O(1)",
    why: "The two nested loops compare about n × (n − 1) / 2 pairs. The sort happens in place, with only i, j and temp as extra variables.",
  },
  java,
  pseudocode,
  defaultInput: "5, 1, 4, 2, 8",
  inputHint: "e.g. 5, 1, 4, 2, 8",
  presets: [
    { label: "Classic", input: "5, 1, 4, 2, 8" },
    { label: "Reversed", input: "9, 7, 5, 3, 1" },
    { label: "Already sorted", input: "1, 2, 3, 4, 5" },
    { label: "Duplicates", input: "4, 2, 4, 1, 2" },
  ],
  parseInput: (raw) => parseIntList(raw, 12),
  trace,
};

export default bubbleSort;
