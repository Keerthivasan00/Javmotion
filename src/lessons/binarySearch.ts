import { ArrayTracer } from "../engine/arrayTracer";
import { parseSearchInput, type SearchInput } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class BinarySearch {"],
  ["sig", "    static int binarySearch(int[] arr, int target) {"],
  ["low", "        int low = 0;"],
  ["high", "        int high = arr.length - 1;"],
  ["while", "        while (low <= high) {"],
  ["mid", "            int mid = low + (high - low) / 2;"],
  ["ifeq", "            if (arr[mid] == target) {"],
  ["ret", "                return mid;"],
  ["iflt", "            } else if (arr[mid] < target) {"],
  ["setlow", "                low = mid + 1;"],
  ["else", "            } else {"],
  ["sethigh", "                high = mid - 1;"],
  ["endif", "            }"],
  ["endwhile", "        }"],
  ["retnf", "        return -1;"],
  ["endsig", "    }"],
  ["blank", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {2, 5, 8, 12, 16, 23, 38}; // the input box replaces these values"],
  ["tgtdecl", "        int target = 23;"],
  ["call", "        int index = binarySearch(arr, target);"],
  ["print", "        System.out.println(\"Index: \" + index);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION binarySearch(arr, target)"],
  ["low", "  SET low TO 0"],
  ["high", "  SET high TO last index"],
  ["while", "  WHILE low <= high"],
  ["mid", "    SET mid TO the middle of low..high"],
  ["ifeq", "    IF arr[mid] equals target THEN"],
  ["ret", "      RETURN mid"],
  ["iflt", "    ELSE IF arr[mid] < target THEN"],
  ["setlow", "      DISCARD the left half: low = mid + 1"],
  ["else", "    ELSE"],
  ["sethigh", "      DISCARD the right half: high = mid - 1"],
  ["endif", "    END IF"],
  ["endwhile", "  END WHILE"],
  ["retnf", "  RETURN -1 (not found)"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the sorted input array"],
  ["tgtdecl", "  SET target TO the value to find"],
  ["call", "  SET index TO binarySearch(arr, target)"],
  ["print", "  PRINT index"],
];

const fmt = (a: readonly number[]) => `[${a.join(", ")}]`;

export function trace({ arr, target }: SearchInput): Step[] {
  const t = new ArrayTracer(arr);
  const n = arr.length;
  const maxRounds = Math.floor(Math.log2(n)) + 1;

  /** Everything outside low..high is ruled out. */
  const rule = (low: number, high: number) => {
    for (let k = 0; k < n; k++) {
      if (t.states[t.cells[k].id] === "done") continue;
      t.setState(k, k < low || k > high ? "ruled" : "default");
    }
  };

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the sorted array ${fmt(arr)}. Binary search only works because it is sorted.` });
  t.vars.target = target;
  t.emit({ line: "tgtdecl", tag: "CONCEPT", say: `The value we are looking for is target = ${target}.` });
  t.emit({
    line: "call",
    tag: "CONCEPT",
    say: `main calls binarySearch(arr, ${target}). Each round looks at the middle element and throws away half of the remaining range.`,
  });

  let low = 0;
  t.vars.low = low;
  t.setPointer("low", low);
  t.emit({ line: "low", tag: "UPDATE", say: "low = 0: the search range starts at the first index." });
  let high = n - 1;
  t.vars.high = high;
  t.setPointer("high", high);
  t.emit({ line: "high", tag: "UPDATE", say: `high = arr.length - 1 = ${high}: the range ends at the last index. The whole array is still a candidate.` });

  const ctx = (round: number, finished: boolean) => ({
    id: "while-range",
    label: "while low <= high",
    iteration: finished ? round : round + 1,
    total: maxRounds,
    totalIsMax: true,
    vars: { low, high },
    finished,
  });

  let result = -1;
  for (let round = 0; ; round++) {
    const go = low <= high;
    t.loops = [ctx(round, !go)];
    if (!go) {
      rule(0, -1);
      t.emit({
        line: "while",
        tag: "RESULT",
        say: `Check low <= high: ${low} <= ${high} is false. The range is empty, so every index has been ruled out and the target is not in the array.`,
      });
      break;
    }
    t.emit({
      line: "while",
      tag: "LOOP",
      say: `Check low <= high: ${low} <= ${high} → true. Indexes ${low} to ${high} are still candidates.`,
    });

    const mid = low + Math.floor((high - low) / 2);
    t.vars.mid = mid;
    t.setPointer("mid", mid);
    t.setState(mid, "active");
    t.emit({
      line: "mid",
      tag: "UPDATE",
      say: `mid = low + (high - low) / 2 = ${low} + (${high} - ${low}) / 2 = ${mid}. Look at the middle element arr[${mid}] = ${arr[mid]}.`,
    });

    const v = arr[mid];
    const eq = v === target;
    t.emit({
      line: "ifeq",
      tag: "COMPARE",
      say: eq ? `Compare arr[${mid}] = ${v} with target ${target}: ${v} == ${target} is true. Found it!` : `Compare arr[${mid}] = ${v} with target ${target}: ${v} == ${target} is false. Not the middle, so decide which half to keep.`,
      ops: [{ t: "compare", a: t.ref(mid), b: { id: "target" }, result: eq, text: `${v} == ${target} → ${eq}` }],
    });
    if (eq) {
      result = mid;
      t.setState(mid, "done");
      t.emit({
        line: "ret",
        tag: "RESULT",
        say: `return mid: the method ends and gives back index ${mid}.`,
        ops: [{ t: "return", value: mid }],
      });
      break;
    }

    const lt = v < target;
    t.emit({
      line: "iflt",
      tag: "COMPARE",
      say: lt
        ? `Compare arr[${mid}] < target: ${v} < ${target} is true. The array is sorted, so the target can only be to the right of mid.`
        : `Compare arr[${mid}] < target: ${v} < ${target} is false. So ${v} > ${target}, and the target can only be to the left of mid.`,
      ops: [{ t: "compare", a: t.ref(mid), b: { id: "target" }, result: lt, text: `${v} < ${target} → ${lt}` }],
    });
    if (lt) {
      low = mid + 1;
      t.vars.low = low;
      t.setPointer("low", low);
      t.setState(mid, "default");
      rule(low, high);
      t.loops = [ctx(round, false)];
      t.emit({
        line: "setlow",
        tag: "UPDATE",
        say: `low = mid + 1 = ${low}. Indexes 0 to ${mid} are ruled out (faded): half of the candidates are gone in one step.`,
      });
    } else {
      high = mid - 1;
      t.vars.high = high;
      t.setPointer("high", high);
      t.setState(mid, "default");
      rule(low, high);
      t.loops = [ctx(round, false)];
      t.emit({
        line: "sethigh",
        tag: "UPDATE",
        say: `high = mid - 1 = ${high}. Indexes ${mid} to ${n - 1} are ruled out (faded): half of the candidates are gone in one step.`,
      });
    }
    delete t.vars.mid;
    t.setPointer("mid", undefined);
  }

  if (result === -1) {
    t.loops = [];
    delete t.vars.mid;
    t.setPointer("mid", undefined);
    t.emit({
      line: "retnf",
      tag: "RESULT",
      say: "The loop ended with an empty range, so the method returns -1: “not found”.",
      ops: [{ t: "return", value: -1 }],
    });
  }

  t.loops = [];
  for (const k of ["low", "high", "mid"]) {
    delete t.vars[k];
    t.setPointer(k, undefined);
  }
  t.vars.index = result;
  t.emit({
    line: "print",
    tag: "RESULT",
    say: result === -1 ? "index = -1, so println prints “Index: -1”: the target is not in the array." : `index = ${result}, so println prints “Index: ${result}”.`,
    output: [`Index: ${result}`],
  });
  return t.steps;
}

export const binarySearch: Lesson<SearchInput> = {
  slug: "binary-search",
  title: "Binary Search",
  category: "Searching",
  difficulty: "Easy",
  intro:
    "Binary Search finds a value in a sorted array by checking the middle element and discarding the half that cannot contain the target. The search range halves every round.",
  notice:
    "Faded cells are ruled out and never looked at again. mid is computed as low + (high - low) / 2 rather than (low + high) / 2, which avoids integer overflow on huge arrays.",
  complexity: {
    time: "O(log n)",
    space: "O(1)",
    why: "Every round halves the range, so at most about log₂(n) + 1 rounds are needed. Only low, high and mid are stored.",
  },
  java,
  pseudocode,
  defaultInput: "2, 5, 8, 12, 16, 23, 38 | 23",
  inputHint: "sorted array | target, e.g. 2, 5, 8, 12, 16 | 12",
  presets: [
    { label: "Found on the right", input: "2, 5, 8, 12, 16, 23, 38 | 23" },
    { label: "Found on the left", input: "2, 5, 8, 12, 16, 23, 38 | 5" },
    { label: "Found at once", input: "1, 3, 5, 7, 9 | 5" },
    { label: "Not found", input: "2, 5, 8, 12, 16, 23, 38 | 9" },
  ],
  parseInput: (raw) => parseSearchInput(raw, { maxLen: 12, sorted: true }),
  trace,
};

export default binarySearch;
