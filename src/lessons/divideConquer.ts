import { CallTracer } from "../engine/callTracer";
import { parseIntList } from "../engine/parse";
import type { CellState, CodeLines, Lesson, Step } from "../engine/types";
import { strip } from "./recKit";

const java: CodeLines = [
  ["class", "public class DivideAndConquer {"],
  ["decl", "    static int max(int[] a, int lo, int hi) {"],
  ["base", "        if (lo == hi) {"],
  ["rbase", "            return a[lo];"],
  ["endif", "        }"],
  ["mid", "        int mid = (lo + hi) / 2;"],
  ["lcall", "        int left = max(a, lo, mid);"],
  ["rcall", "        int right = max(a, mid + 1, hi);"],
  ["comb", "        return Math.max(left, right);"],
  ["end", "    }"],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        int[] a = {7, 2, 9, 4, 6, 1, 8, 3}; // the input box replaces these values"],
  ["best", "        int best = max(a, 0, a.length - 1);"],
  ["print", "        System.out.println(\"max = \" + best);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["decl", "FUNCTION max(a, lo, hi)"],
  ["base", "  IF the range has one element THEN"],
  ["rbase", "    RETURN that element   (conquer: trivial)"],
  ["mid", "  SET mid TO the middle of the range   (divide)"],
  ["lcall", "  SET left TO max of the left half"],
  ["rcall", "  SET right TO max of the right half"],
  ["comb", "  RETURN the larger of left and right   (combine)"],
  ["main", "MAIN"],
  ["arr", "  SET a TO the input array"],
  ["best", "  SET best TO max(a, 0, last index)"],
  ["print", "  PRINT best"],
];

export function trace(a: number[]): Step[] {
  const t = new CallTracer();
  const n = a.length;
  const show = () => {
    const f = t.top;
    const get = (k: string) => f.vars.find(([x]) => x === k)?.[1] as number | undefined;
    const lo = get("lo");
    const hi = get("hi");
    const mid = get("mid");
    const states: Record<number, CellState> = {};
    const ptr: Record<string, number> = {};
    if (lo !== undefined && hi !== undefined) {
      for (let k = 0; k < n; k++) states[k] = k >= lo && k <= hi ? "active" : "ruled";
      ptr.lo = lo;
      ptr.hi = hi;
      if (mid !== undefined) ptr.mid = mid;
    }
    t.strips = [strip("a", a, states, ptr)];
  };
  const emit: CallTracer["emit"] = (s) => (show(), t.emit(s));
  const range = (lo: number, hi: number) => (lo === hi ? `[${lo}]` : `[${lo}..${hi}]`);

  function max(lo: number, hi: number): number {
    const single = lo === hi;
    emit({ line: "base", tag: "COMPARE", say: single ? `lo == hi? ${lo} == ${hi} → true: the range holds a single element, nothing left to divide.` : `lo == hi? ${lo} == ${hi} → false: ${hi - lo + 1} elements, so divide the range.` });
    if (single) {
      t.ret(a[lo]);
      emit({ line: "rbase", tag: "RESULT", say: `return a[${lo}] → ${a[lo]}. The max of one element is itself.` });
      return a[lo];
    }
    const mid = Math.floor((lo + hi) / 2);
    t.set("mid", mid);
    emit({ line: "mid", tag: "UPDATE", say: `mid = (${lo} + ${hi}) / 2 = ${mid}. DIVIDE: left half is [${lo}..${mid}], right half is [${mid + 1}..${hi}].` });
    t.call("max", [["lo", lo], ["hi", mid]], { label: range(lo, mid) });
    emit({ line: "lcall", tag: "LOOP", say: `CONQUER the left half: max(a, ${lo}, ${mid}). This frame waits.` });
    const left = max(lo, mid);
    t.pop();
    t.set("left", left);
    emit({ line: "lcall", tag: "UPDATE", say: `The left half returned ${left}: left = ${left}.` });
    t.call("max", [["lo", mid + 1], ["hi", hi]], { label: range(mid + 1, hi) });
    emit({ line: "rcall", tag: "LOOP", say: `Now the right half: max(a, ${mid + 1}, ${hi}). left = ${left} stays in this frame.` });
    const right = max(mid + 1, hi);
    t.pop();
    t.set("right", right);
    emit({ line: "rcall", tag: "UPDATE", say: `The right half returned ${right}: right = ${right}.` });
    const best = Math.max(left, right);
    t.ret(best);
    emit({ line: "comb", tag: "RESULT", say: `COMBINE: Math.max(${left}, ${right}) = ${best}. The max of [${lo}..${hi}] is ${best}.` });
    return best;
  }

  t.call("main", [], { noTree: true });
  emit({ line: "arr", tag: "CONCEPT", say: `Divide and conquer: split the problem into smaller independent parts, solve each part (recursively), then combine the answers. Here: the maximum of ${n} numbers, found by finding the max of each half.` });
  t.call("max", [["lo", 0], ["hi", n - 1]], { label: range(0, n - 1) });
  emit({ line: "best", tag: "LOOP", say: `main calls max(a, 0, ${n - 1}) on the whole array.` });
  const best = max(0, n - 1);
  t.pop();
  t.set("best", best);
  emit({ line: "best", tag: "UPDATE", say: `max returned ${best}: best = ${best}.` });
  emit({ line: "print", tag: "RESULT", say: `Prints max = ${best}. The array was halved ${Math.ceil(Math.log2(n))} time${n > 2 ? "s" : ""} deep, and every element was looked at once.`, output: [`max = ${best}`] });
  return t.steps;
}

export const reference = (a: number[]): number => Math.max(...a);

export const divideConquer: Lesson<number[]> = {
  slug: "divide-and-conquer",
  title: "Divide & Conquer",
  category: "Foundations",
  difficulty: "Medium",
  intro:
    "Divide and conquer solves a big problem in three moves: divide it into smaller independent pieces, conquer each piece (usually by recursing), and combine the pieces' answers. Merge sort, quick sort and binary search all work this way. Here the problem is the maximum of an array.",
  notice:
    "The highlighted part of the array is the range the running call is responsible for; lo, hi and mid mark its ends and middle. Each call splits its range in two, so the recursion tree is a balanced tree: its height is only about log₂ n.",
  complexity: {
    time: "O(n)",
    space: "O(log n)",
    why: "Every element is returned from exactly one single-element call, and there are n − 1 combine steps, so the total work is O(n). The recursion only goes about log₂ n frames deep because each call halves its range.",
  },
  java,
  pseudocode,
  defaultInput: "7, 2, 9, 4, 6, 1, 8, 3",
  inputHint: "1–8 numbers, e.g. 7, 2, 9, 4, 6, 1, 8, 3",
  presets: [
    { label: "8 numbers", input: "7, 2, 9, 4, 6, 1, 8, 3" },
    { label: "Odd length (5)", input: "4, 8, 1, 9, 5" },
    { label: "Max at the end", input: "1, 2, 3, 4, 5, 6" },
    { label: "Single element", input: "5" },
  ],
  parseInput: (raw) => parseIntList(raw, 8),
  trace,
};

export default divideConquer;
