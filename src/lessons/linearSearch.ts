import { ArrayTracer } from "../engine/arrayTracer";
import { parseSearchInput, type SearchInput } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class LinearSearch {"],
  ["sig", "    static int linearSearch(int[] arr, int target) {"],
  ["for", "        for (int i = 0; i < arr.length; i++) {"],
  ["if", "            if (arr[i] == target) {"],
  ["ret", "                return i;"],
  ["endif", "            }"],
  ["endfor", "        }"],
  ["retnf", "        return -1;"],
  ["endsig", "    }"],
  ["blank", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {7, 3, 9, 4, 1}; // the input box replaces these values"],
  ["tgtdecl", "        int target = 4;"],
  ["call", "        int index = linearSearch(arr, target);"],
  ["print", "        System.out.println(\"Index: \" + index);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION linearSearch(arr, target)"],
  ["for", "  REPEAT for i FROM 0 WHILE i < length(arr)"],
  ["if", "    IF arr[i] equals target THEN"],
  ["ret", "      RETURN i"],
  ["endif", "    END IF"],
  ["endfor", "  END REPEAT"],
  ["retnf", "  RETURN -1 (not found)"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["tgtdecl", "  SET target TO the value to find"],
  ["call", "  SET index TO linearSearch(arr, target)"],
  ["print", "  PRINT index"],
];

const fmt = (a: readonly number[]) => `[${a.join(", ")}]`;

export function trace({ arr, target }: SearchInput): Step[] {
  const t = new ArrayTracer(arr);
  const n = arr.length;

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array ${fmt(arr)}.` });
  t.vars.target = target;
  t.emit({ line: "tgtdecl", tag: "CONCEPT", say: `The value we are looking for is target = ${target}.` });
  t.emit({
    line: "call",
    tag: "CONCEPT",
    say: `main calls linearSearch(arr, ${target}). The method checks the elements one by one, from left to right.`,
  });

  const ctx = (i: number, finished: boolean) => ({
    id: "for-i",
    label: "for i",
    iteration: finished ? n : i + 1,
    total: n,
    vars: { i },
    finished,
  });

  let result = -1;
  for (let i = 0; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    for (let k = 0; k < i && k < n; k++) t.setState(k, "ruled");
    if (go) t.setState(i, "active");
    t.setPointer("i", go ? i : undefined);
    t.emit({
      line: "for",
      tag: go ? "LOOP" : "RESULT",
      say: go
        ? i === 0
          ? `The loop starts: i = 0. Check 0 < arr.length (0 < ${n}) → true.`
          : `i++ makes i = ${i}. Check ${i} < ${n} → true, so look at the next element.${i === 1 ? " The first element is ruled out (faded)." : ""}`
        : `i++ makes i = ${i}. Check ${i} < ${n} → false. Every element was checked and none matched.`,
    });
    if (!go) break;

    const v = arr[i];
    const hit = v === target;
    t.emit({
      line: "if",
      tag: "COMPARE",
      say: hit
        ? `Compare arr[${i}] = ${v} with target ${target}: ${v} == ${target} is true. Found it!`
        : `Compare arr[${i}] = ${v} with target ${target}: ${v} == ${target} is false. Not this one, keep going.`,
      ops: [{ t: "compare", a: t.ref(i), b: { id: "target" }, result: hit, text: `${v} == ${target} → ${hit}` }],
    });
    if (hit) {
      result = i;
      t.setState(i, "done");
      t.emit({
        line: "ret",
        tag: "RESULT",
        say: `return i: the method ends immediately and gives back index ${i}. The loop never reaches the remaining elements.`,
        ops: [{ t: "return", value: i }],
      });
      break;
    }
  }

  if (result === -1) {
    t.loops = [];
    t.setPointer("i", undefined);
    delete t.vars.i;
    t.emit({
      line: "retnf",
      tag: "RESULT",
      say: "The loop finished without a match, so the method returns -1: the convention for “not found”.",
      ops: [{ t: "return", value: -1 }],
    });
  }

  t.loops = [];
  delete t.vars.i;
  t.setPointer("i", undefined);
  t.vars.index = result;
  t.emit({
    line: "print",
    tag: "RESULT",
    say: result === -1 ? "index = -1, so println prints “Index: -1”: the target is not in the array." : `index = ${result}, so println prints “Index: ${result}”.`,
    output: [`Index: ${result}`],
  });
  return t.steps;
}

export const linearSearch: Lesson<SearchInput> = {
  slug: "linear-search",
  title: "Linear Search",
  category: "Arrays",
  difficulty: "Easy",
  intro:
    "Linear Search looks at the elements one at a time, in order, until it finds the target or runs out of elements. It works on any array, sorted or not.",
  notice:
    "If the target is in the array the loop stops early with return i; otherwise the for-line runs one extra time (the false check) before return -1. If the target appears twice, only the first match is found.",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    why: "In the worst case (target last or missing) all n elements are compared once. Only the variable i is stored.",
  },
  java,
  pseudocode,
  defaultInput: "7, 3, 9, 4, 1 | 4",
  inputHint: "array | target, e.g. 7, 3, 9, 4, 1 | 4",
  presets: [
    { label: "Found in the middle", input: "7, 3, 9, 4, 1 | 4" },
    { label: "First element", input: "6, 2, 8 | 6" },
    { label: "Not found", input: "5, 8, 1, 9 | 7" },
    { label: "Duplicates", input: "3, 5, 3, 8 | 3" },
  ],
  parseInput: (raw) => parseSearchInput(raw, { maxLen: 12 }),
  trace,
};

export default linearSearch;
