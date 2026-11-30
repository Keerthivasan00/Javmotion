import { ArrayTracer } from "../engine/arrayTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class InsertionSort {"],
  ["sig", "    static void insertionSort(int[] arr) {"],
  ["n", "        int n = arr.length;"],
  ["outer", "        for (int i = 1; i < n; i++) {"],
  ["key", "            int key = arr[i];"],
  ["jinit", "            int j = i - 1;"],
  ["while", "            while (j >= 0 && arr[j] > key) {"],
  ["shift", "                arr[j + 1] = arr[j];"],
  ["jdec", "                j--;"],
  ["endwhile", "            }"],
  ["place", "            arr[j + 1] = key;"],
  ["endouter", "        }"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {7, 3, 5, 1, 4}; // the input box replaces these values"],
  ["call", "        insertionSort(arr);"],
  ["print", "        System.out.println(Arrays.toString(arr));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION insertionSort(arr)"],
  ["n", "  SET n TO length(arr)"],
  ["outer", "  REPEAT for i FROM 1 WHILE i < n"],
  ["key", "    TAKE arr[i] OUT as key"],
  ["jinit", "    SET j TO i - 1"],
  ["while", "    WHILE j >= 0 AND arr[j] > key"],
  ["shift", "      SLIDE arr[j] one slot right"],
  ["jdec", "      MOVE j one slot left"],
  ["endwhile", "    END WHILE"],
  ["place", "    PUT key into the open slot j + 1"],
  ["endouter", "  END REPEAT"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["call", "  CALL insertionSort(arr)"],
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
    say: "main calls insertionSort(arr). The array is passed by reference, so it is sorted in place.",
  });
  t.vars.n = n;
  t.emit({
    line: "n",
    tag: "UPDATE",
    say: `n = arr.length = ${n}. The part to the left of i is always sorted; each pass inserts one more value into it.`,
  });

  const outerCtx = (i: number, finished: boolean) => ({
    id: "for-i",
    label: "for i",
    iteration: finished ? i - 1 : i,
    total: n - 1,
    vars: { i },
    finished,
  });

  for (let i = 1; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [outerCtx(i, !go)];
    t.setPointer("i", go ? i : undefined);
    if (!go) {
      t.emit({
        line: "outer",
        tag: "RESULT",
        say: `${i === 1 ? "The loop starts" : `i++ makes i = ${i}`}. Check ${i} < n (${i} < ${n}) → false. Every value has been inserted, so the array is sorted.`,
      });
      break;
    }
    t.setState(0, "done");
    for (let k = 0; k < i; k++) t.setState(k, "done");
    t.emit({
      line: "outer",
      tag: "LOOP",
      say:
        i === 1
          ? `The loop starts at i = 1: index 0 alone is already a sorted group (green). Check 1 < ${n} → true.`
          : `i++ makes i = ${i}. Check ${i} < ${n} → true. Indexes 0 to ${i - 1} are sorted (green); now insert arr[${i}].`,
    });

    const key = t.cells[i].value;
    t.vars.key = key;
    const lift = t.lift(i, "key");
    t.emit({
      line: "key",
      tag: "UPDATE",
      say: `key = arr[${i}] = ${key}. Lift it out of the array; its slot is now an open gap and the key will be inserted into the sorted group on the left.`,
      ops: [lift],
    });

    let j = i - 1;
    t.vars.j = j;
    t.setPointer("j", j);
    t.emit({
      line: "jinit",
      tag: "UPDATE",
      say: `j = i - 1 = ${j}. Start comparing with the value just left of the gap.`,
    });

    const whileCtx = (shifts: number, finished: boolean) => ({
      id: "while-j",
      label: "while j ≥ 0 && arr[j] > key",
      iteration: finished ? shifts : shifts + 1,
      total: i,
      totalIsMax: true,
      vars: { j },
      finished,
    });

    let shifts = 0;
    for (;;) {
      const inRange = j >= 0;
      const cur = inRange ? t.cells[j].value : undefined;
      const goWhile = inRange && (cur as number) > key;
      t.vars.j = j;
      t.setPointer("j", j);
      t.loops = [outerCtx(i, false), whileCtx(shifts, !goWhile)];
      if (!inRange) {
        t.emit({
          line: "while",
          tag: "NOTICE",
          say: `Check j >= 0: ${j} >= 0 is false, so Java stops here (short-circuit) and never reads arr[${j}]. The gap is at the far left.`,
        });
      } else {
        t.emit({
          line: "while",
          tag: "COMPARE",
          say: goWhile
            ? `Check j >= 0 (true) and arr[${j}] > key: ${cur} > ${key} is true. That value is bigger than the key, so it must move right.`
            : `Check j >= 0 (true) and arr[${j}] > key: ${cur} > ${key} is false. The value is not bigger than the key, so the gap is in the right place.`,
          ops: [{ t: "compare", a: t.ref(j), b: { id: t.held!.id }, result: goWhile, text: `${cur} > ${key} → ${goWhile}` }],
        });
      }
      if (!goWhile) break;

      const mv = t.shiftIntoHole(j);
      t.emit({
        line: "shift",
        tag: "SWAP",
        say: `arr[j + 1] = arr[j]: the ${cur} slides one slot right into the gap. The gap (and the key hovering over it) moves left to index ${j}.`,
        ops: [mv],
      });
      j--;
      shifts++;
      t.vars.j = j;
      t.setPointer("j", j);
      t.loops = [outerCtx(i, false), { ...whileCtx(shifts - 1, false), vars: { j } }];
      t.emit({ line: "jdec", tag: "UPDATE", say: `j-- makes j = ${j}. Next, look at the value to the left of the gap.` });
    }

    const slot = t.slotOf(t.held!.id);
    const put = t.drop();
    t.setState(slot, "done");
    t.loops = [outerCtx(i, false)];
    delete t.vars.j;
    t.setPointer("j", undefined);
    t.emit({
      line: "place",
      tag: "SWAP",
      say:
        shifts === 0
          ? `arr[j + 1] = key: ${key} is not smaller than its left neighbour, so it goes straight back to index ${slot}.`
          : `arr[j + 1] = key: the key ${key} drops into the gap at index ${slot}. Indexes 0 to ${i} are now sorted: ${fmt(t.values().slice(0, i + 1))}.`,
      ops: [put],
    });
    delete t.vars.key;
    for (let k = 0; k <= i; k++) t.setState(k, "done");
  }

  delete t.vars.i;
  t.loops = [];
  t.setPointer("i", undefined);
  t.emit({
    line: "print",
    tag: "RESULT",
    say: `Back in main, the array is sorted: ${fmt(t.values())}. println prints it.`,
    output: [fmt(t.values())],
  });
  return t.steps;
}

export const insertionSort: Lesson<number[]> = {
  slug: "insertion-sort",
  title: "Insertion Sort",
  category: "Sorting",
  difficulty: "Easy",
  intro:
    "Insertion Sort keeps the left part of the array sorted. For each new value (the key) it lifts the key out, slides every bigger value one slot to the right, and drops the key into the gap, like sorting playing cards in your hand.",
  notice:
    "The values are shifted, not swapped: each shift is one copy into the gap. The dashed outline marks the gap, and the key hovers above it until the while loop finds its place. Green means sorted so far, not final.",
  complexity: {
    time: "O(n²)",
    space: "O(1)",
    why: "In the worst case (reversed input) each key slides past every value on its left: about n × (n − 1) / 2 shifts. On an already sorted array the while loop never runs, so it takes only O(n).",
  },
  java,
  pseudocode,
  defaultInput: "7, 3, 5, 1, 4",
  inputHint: "e.g. 7, 3, 5, 1, 4",
  presets: [
    { label: "Classic", input: "7, 3, 5, 1, 4" },
    { label: "Reversed", input: "9, 7, 5, 3, 1" },
    { label: "Already sorted", input: "1, 2, 3, 4, 5" },
    { label: "Duplicates", input: "4, 2, 4, 1, 2" },
  ],
  parseInput: (raw) => parseIntList(raw, 12),
  trace,
};

export default insertionSort;
