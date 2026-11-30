import { HeapTracer } from "../engine/heapTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";
import { refSiftDown, siftDownJava, siftPseudo, traceSiftDown } from "./heapKit";

const MAX_LEN = 10;

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class HeapifyDemo {"],
  ["a", "    static int[] a = {9, 4, 7, 1, 6, 2, 8}; // the input box replaces these values"],
  ["blank1", ""],
  ...siftDownJava(false),
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["m_n", "        int n = a.length;"],
  ["m_for", "        for (int k = n / 2 - 1; k >= 0; k--) {"],
  ["m_call", "            siftDown(n, k);"],
  ["m_endfor", "        }"],
  ["print", "        System.out.println(Arrays.toString(a));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["a", "SET a TO the input array"],
  ...siftPseudo("down"),
  ["main", "MAIN"],
  ["m_n", "  SET n TO the length of a"],
  ["m_for", "  REPEAT for k FROM the last parent DOWN TO 0"],
  ["m_call", "    SIFT a[k] down"],
  ["print", "  PRINT the array"],
];

export function reference(arr: number[]): { out: string[]; heap: number[] } {
  const a = [...arr];
  for (let k = (a.length >> 1) - 1; k >= 0; k--) refSiftDown(a, a.length, k);
  return { out: [`[${a.join(", ")}]`], heap: a };
}

export function trace(arr: number[]): Step[] {
  const t = new HeapTracer();
  t.addPart("h", "min-heap being built", arr);
  const p = t.part("h");
  const n = arr.length;
  t.emit({ line: "a", tag: "CONCEPT", say: `a = [${arr.join(", ")}]. Any array can be read as a complete binary tree (index i has children 2i+1 and 2i+2), but this one is not yet a min-heap: parents can be larger than their children.` });
  t.vars.n = n;
  t.emit({ line: "m_n", tag: "UPDATE", say: `n = ${n}, the number of elements.` });
  const first = (n >> 1) - 1;
  for (let i = first + 1; i < n; i++) p.items[i].state = "done";
  const total = first + 1;
  for (let k = first; k >= -1; k--) {
    const go = k >= 0;
    t.loops = [{ id: "for-k", label: "for k (last parent → 0)", iteration: go ? first - k + 1 : total, total, vars: { k: go ? k : "–" }, finished: !go }];
    if (go) {
      t.vars.k = k;
      t.ptr("h", "k", k);
    } else {
      delete t.vars.k;
      t.ptr("h", "k", undefined);
    }
    t.emit({
      line: "m_for",
      tag: go ? "LOOP" : "RESULT",
      say: go
        ? k === first
          ? `k starts at n / 2 - 1 = ${k}, the LAST node that has a child. The nodes after it (green) are leaves: a single node is already a valid heap, so they need no work.`
          : `k = ${k}: the next node to the left. Everything to its right (green) is already a valid heap, so this node only has to sink into one.`
        : "k >= 0 is false: node 0 is done, so every parent has been fixed and the whole array is a min-heap.",
    });
    if (!go) break;
    const base = t.loops.slice();
    t.state("h", k, "active");
    t.emit({ line: "m_call", tag: "CONCEPT", say: `siftDown(${n}, ${k}): let the value ${p.items[k].value} sink until both children are larger.` });
    traceSiftDown(t, n, k, { max: false, base });
    for (let i = k; i < n; i++) p.items[i].state = "done";
    t.loops = base;
  }
  t.loops = [];
  t.clearStates("h");
  const text = `[${t.values("h").join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints the heap array ${text}. The smallest value is at index 0, and every parent is ≤ its children.`, output: [text] });
  return t.steps;
}

export const heapify: Lesson<number[]> = {
  slug: "heapify",
  title: "Heapify",
  category: "Heaps",
  difficulty: "Medium",
  intro:
    "Heapify turns an arbitrary array into a heap in place. Instead of inserting the numbers one by one (O(n log n)), it works bottom-up: the leaves are already tiny valid heaps, so start at the last node that has children and sift each node down, moving left until the root is fixed. The whole build costs only O(n).",
  notice:
    "The green region is the part that already satisfies the heap rule; it grows from the right end towards the root. A node low in the tree can only sink a short way, and there are many such nodes; only the few nodes near the root can sink far. That is why the total work adds up to O(n), not O(n log n).",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    why: "About half of the nodes are leaves (no work), a quarter can sink at most 1 level, an eighth at most 2 levels, and so on. The sum n/4·1 + n/8·2 + n/16·3 + … is less than n, so building the heap is linear. It works in place on the array.",
  },
  java,
  pseudocode,
  defaultInput: "9, 4, 7, 1, 6, 2, 8",
  inputHint: "numbers to turn into a heap: 9, 4, 7, 1, 6, 2, 8",
  presets: [
    { label: "Mixed", input: "9, 4, 7, 1, 6, 2, 8" },
    { label: "Reversed (needs work)", input: "9, 8, 7, 6, 5, 4, 3, 2, 1" },
    { label: "Already a heap", input: "1, 3, 2, 5, 4, 7, 6" },
    { label: "Duplicates", input: "5, 5, 3, 3, 1, 1" },
  ],
  parseInput: (raw) => parseIntList(raw, MAX_LEN),
  trace,
};

export default heapify;
