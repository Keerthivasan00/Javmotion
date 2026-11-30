import { ArrayTracer } from "../engine/arrayTracer";
import { parseSearchInput, type SearchInput } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class TwoPointers {"],
  ["sig", "    static int[] pairWithSum(int[] arr, int target) {"],
  ["left", "        int left = 0;"],
  ["right", "        int right = arr.length - 1;"],
  ["while", "        while (left < right) {"],
  ["sum", "            int sum = arr[left] + arr[right];"],
  ["ifeq", "            if (sum == target) {"],
  ["ret", "                return new int[]{left, right};"],
  ["iflt", "            } else if (sum < target) {"],
  ["linc", "                left++;"],
  ["else", "            } else {"],
  ["rdec", "                right--;"],
  ["endif", "            }"],
  ["endwhile", "        }"],
  ["retnf", "        return new int[]{-1, -1};"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {1, 3, 4, 6, 8, 11}; // sorted! the input box replaces these values"],
  ["tgtdecl", "        int target = 10;"],
  ["call", "        int[] pair = pairWithSum(arr, target);"],
  ["print", "        System.out.println(Arrays.toString(pair));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION pairWithSum(arr, target)   (arr is sorted)"],
  ["left", "  SET left TO the first index"],
  ["right", "  SET right TO the last index"],
  ["while", "  WHILE left < right"],
  ["sum", "    SET sum TO arr[left] + arr[right]"],
  ["ifeq", "    IF sum equals target THEN"],
  ["ret", "      RETURN the pair (left, right)"],
  ["iflt", "    ELSE IF sum < target THEN"],
  ["linc", "      MOVE left one step right (we need a bigger sum)"],
  ["else", "    ELSE"],
  ["rdec", "      MOVE right one step left (we need a smaller sum)"],
  ["endif", "    END IF"],
  ["endwhile", "  END WHILE"],
  ["retnf", "  RETURN (-1, -1): no pair exists"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the sorted input array"],
  ["tgtdecl", "  SET target TO the sum we want"],
  ["call", "  SET pair TO pairWithSum(arr, target)"],
  ["print", "  PRINT pair"],
];

const fmt = (a: readonly number[]) => `[${a.join(", ")}]`;

export function trace({ arr, target }: SearchInput): Step[] {
  const t = new ArrayTracer(arr);
  const n = arr.length;
  const rule = (l: number, r: number) => {
    for (let k = 0; k < n; k++) if (t.states[t.cells[k].id] !== "done") t.setState(k, k < l || k > r ? "ruled" : "default");
  };

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the sorted array ${fmt(arr)}. Two Pointers needs it sorted so that moving a pointer changes the sum in a known direction.` });
  t.vars.target = target;
  t.emit({ line: "tgtdecl", tag: "CONCEPT", say: `We want two different elements that add up to target = ${target}.` });
  t.emit({ line: "call", tag: "CONCEPT", say: `main calls pairWithSum(arr, ${target}). A slow way would test every pair (n² pairs); two pointers needs at most n steps.` });

  let left = 0;
  t.vars.left = left;
  t.setPointer("left", left);
  t.emit({ line: "left", tag: "UPDATE", say: "left = 0: one pointer at the smallest element." });
  let right = n - 1;
  t.vars.right = right;
  t.setPointer("right", right);
  t.emit({ line: "right", tag: "UPDATE", say: `right = arr.length - 1 = ${right}: the other pointer at the largest element.` });

  const ctx = (round: number, fin: boolean) => ({
    id: "while-lr",
    label: "while left < right",
    iteration: fin ? round : round + 1,
    total: Math.max(0, n - 1),
    totalIsMax: true,
    vars: { left, right },
    finished: fin,
  });

  let result: [number, number] = [-1, -1];
  for (let round = 0; ; round++) {
    const go = left < right;
    t.loops = [ctx(round, !go)];
    if (!go) {
      rule(0, -1);
      t.emit({ line: "while", tag: "RESULT", say: `Check left < right: ${left} < ${right} is false. The pointers met, so every pair has been ruled out: no two elements add up to ${target}.` });
      break;
    }
    t.emit({ line: "while", tag: "LOOP", say: `Check left < right: ${left} < ${right} → true. Indexes ${left} to ${right} are still candidates.` });

    const a = t.cells[left].value;
    const b = t.cells[right].value;
    const sum = a + b;
    t.vars.sum = sum;
    t.emit({ line: "sum", tag: "UPDATE", say: `sum = arr[${left}] + arr[${right}] = ${a} + ${b} = ${sum}.` });

    const eq = sum === target;
    t.emit({
      line: "ifeq",
      tag: "COMPARE",
      say: eq ? `${sum} == ${target} is true: found the pair!` : `${sum} == ${target} is false.`,
      ops: [{ t: "compare", a: t.ref(left), b: t.ref(right), result: eq, text: `${sum} == ${target} → ${eq}` }],
    });
    if (eq) {
      result = [left, right];
      t.setState(left, "done");
      t.setState(right, "done");
      t.emit({ line: "ret", tag: "RESULT", say: `return {${left}, ${right}}: ${a} + ${b} = ${target}.`, ops: [{ t: "return", value: [left, right] }] });
      break;
    }
    const lt = sum < target;
    t.emit({
      line: "iflt",
      tag: "COMPARE",
      say: lt ? `${sum} < ${target} is true: the sum is too small. Only a bigger left value can help, so left moves right.` : `${sum} < ${target} is false: the sum is too big. Only a smaller right value can help, so right moves left.`,
      ops: [{ t: "compare", a: t.ref(left), b: t.ref(right), result: lt, text: `${sum} < ${target} → ${lt}` }],
    });
    if (lt) {
      left++;
      t.vars.left = left;
      t.setPointer("left", left);
      rule(left, right);
      t.loops = [ctx(round, false)];
      t.emit({ line: "linc", tag: "UPDATE", say: `left++ makes left = ${left}. The element at index ${left - 1} can never be part of a pair now: it is ruled out (faded).` });
    } else {
      right--;
      t.vars.right = right;
      t.setPointer("right", right);
      rule(left, right);
      t.loops = [ctx(round, false)];
      t.emit({ line: "rdec", tag: "UPDATE", say: `right-- makes right = ${right}. The element at index ${right + 1} can never be part of a pair now: it is ruled out (faded).` });
    }
  }

  if (result[0] === -1) {
    t.loops = [];
    t.emit({ line: "retnf", tag: "RESULT", say: "The loop ended without a match, so the method returns {-1, -1}.", ops: [{ t: "return", value: [-1, -1] }] });
  }
  t.loops = [];
  for (const k of ["left", "right", "sum"]) delete t.vars[k];
  t.setPointer("left", undefined);
  t.setPointer("right", undefined);
  t.vars.pair = fmt(result);
  t.emit({ line: "print", tag: "RESULT", say: result[0] === -1 ? "println prints [-1, -1]: no pair found." : `println prints ${fmt(result)}: the indexes of the two elements.`, output: [fmt(result)] });
  return t.steps;
}

export const twoPointers: Lesson<SearchInput> = {
  slug: "two-pointers",
  title: "Two Pointers",
  category: "Arrays",
  difficulty: "Easy",
  intro:
    "Two Pointers walks a sorted array from both ends at once. If the two values add up to too little, the left pointer moves right to get a bigger value; if too much, the right pointer moves left. Each step rules out one element for good.",
  notice:
    "The array must be sorted, that is what makes each decision safe. Faded elements are impossible partners, so the pointers never need to go back, and the loop runs at most n - 1 times.",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    why: "Every round moves one pointer one step closer to the other, so there are at most n - 1 rounds. Only left, right and sum are stored.",
  },
  java,
  pseudocode,
  defaultInput: "1, 3, 4, 6, 8, 11 | 10",
  inputHint: "sorted array | target sum, e.g. 1, 3, 4, 6, 8, 11 | 10",
  presets: [
    { label: "Pair found", input: "1, 3, 4, 6, 8, 11 | 10" },
    { label: "Outer pair", input: "2, 5, 9, 14 | 16" },
    { label: "No pair", input: "1, 2, 4, 9 | 8" },
    { label: "Single element", input: "5 | 5" },
  ],
  parseInput: (raw) => parseSearchInput(raw, { maxLen: 12, sorted: true }),
  trace,
};

export default twoPointers;
