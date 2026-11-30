import { HeapTracer } from "../engine/heapTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";
import { refSiftDown, siftDownJava, siftPseudo, traceSiftDown } from "./heapKit";

const MAX_LEN = 9;

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class HeapSortDemo {"],
  ["a", "    static int[] a = {5, 9, 1, 7, 3, 8, 2}; // the input box replaces these values"],
  ["blank1", ""],
  ...siftDownJava(true),
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["m_n", "        int n = a.length;"],
  ["m_for", "        for (int k = n / 2 - 1; k >= 0; k--) {"],
  ["m_call", "            siftDown(n, k);"],
  ["m_endfor", "        }"],
  ["e_for", "        for (int end = n - 1; end > 0; end--) {"],
  ["e_t1", "            int t = a[0];"],
  ["e_t2", "            a[0] = a[end];"],
  ["e_t3", "            a[end] = t;"],
  ["e_call", "            siftDown(end, 0);"],
  ["e_endfor", "        }"],
  ["print", "        System.out.println(Arrays.toString(a));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["a", "SET a TO the input array"],
  ...siftPseudo("down", true),
  ["main", "MAIN"],
  ["m_n", "  SET n TO the length of a"],
  ["m_for", "  REPEAT for k FROM the last parent DOWN TO 0"],
  ["m_call", "    SIFT a[k] down  (this builds a max-heap)"],
  ["e_for", "  REPEAT for end FROM the last index DOWN TO 1"],
  ["e_t1", "    SAVE the root (the maximum) in t"],
  ["e_t2", "    COPY a[end] into the root slot"],
  ["e_t3", "    PUT t into slot end: it is final"],
  ["e_call", "    SIFT the new root down within the shorter heap"],
  ["print", "  PRINT the array"],
];

export function reference(arr: number[]): { out: string[]; sorted: number[] } {
  const a = [...arr];
  for (let k = (a.length >> 1) - 1; k >= 0; k--) refSiftDown(a, a.length, k, true);
  for (let end = a.length - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    refSiftDown(a, end, 0, true);
  }
  return { out: [`[${a.join(", ")}]`], sorted: a };
}

export function trace(arr: number[]): Step[] {
  const t = new HeapTracer();
  t.addPart("h", "max-heap", arr);
  const p = t.part("h");
  const n = arr.length;
  t.emit({ line: "a", tag: "CONCEPT", say: `a = [${arr.join(", ")}]. Heap sort sorts in place in two phases: (1) turn the array into a MAX-heap, whose largest value is at the root; (2) repeatedly move that largest value to the end and repair the heap.` });
  t.vars.n = n;
  t.emit({ line: "m_n", tag: "UPDATE", say: `n = ${n}, the number of elements to sort.` });
  const first = (n >> 1) - 1;
  const total = first + 1;
  for (let k = first; k >= -1; k--) {
    const go = k >= 0;
    t.loops = [{ id: "for-k", label: "for k (phase 1: build)", iteration: go ? first - k + 1 : total, total, vars: { k: go ? k : "–" }, finished: !go }];
    if (go) {
      t.vars.k = k;
      t.ptr("h", "k", k);
    } else {
      delete t.vars.k;
      t.ptr("h", "k", undefined);
    }
    t.emit({ line: "m_for", tag: go ? "LOOP" : "RESULT", say: go ? (k === first ? `Phase 1, build a max-heap: k starts at the last parent, index ${k}.` : `k = ${k}: sift this node down.`) : "Phase 1 is finished: the array is a max-heap, the largest value is at index 0." });
    if (!go) break;
    const base = t.loops.slice();
    t.state("h", k, "active");
    t.emit({ line: "m_call", tag: "CONCEPT", say: `siftDown(${n}, ${k}): let ${p.items[k].value} sink while a child is larger.` });
    traceSiftDown(t, n, k, { max: true, base });
    t.clearStates("h");
    t.loops = base;
  }
  const ends = n - 1;
  for (let end = n - 1; end >= 0; end--) {
    const go = end > 0;
    t.loops = [{ id: "for-end", label: "for end (phase 2: sort)", iteration: go ? n - end : ends, total: ends, vars: { end: go ? end : "–" }, finished: !go }];
    if (go) t.vars.end = end;
    else delete t.vars.end;
    if (go) {
      t.ptr("h", "end", end);
      for (let i = 0; i < n; i++) if (i > end) p.items[i].state = "done";
    } else t.ptr("h", "end", undefined);
    t.emit({ line: "e_for", tag: go ? "LOOP" : "RESULT", say: go ? (end === n - 1 ? `Phase 2: end = ${end}, the last slot. The maximum goes there.` : `end = ${end}: the next slot from the right. Green slots hold the sorted tail.`) : "end > 0 is false: the heap has one value left, and it is the smallest, so the array is sorted." });
    if (!go) break;
    const base = t.loops.slice();
    const mx = p.items[0].value;
    t.vars.t = mx;
    t.state("h", 0, "active");
    t.emit({ line: "e_t1", tag: "UPDATE", say: `t = a[0] = ${mx}: the root is the largest value of the heap; it is saved in t.` });
    t.state("h", end, "active");
    t.emit({ line: "e_t2", tag: "UPDATE", say: `a[0] = a[${end}]: the last value of the heap, ${p.items[end].value}, is copied to the root.`, ops: [{ t: "highlight", target: { id: p.items[end].id } }] });
    t.swap("h", 0, end);
    p.size = end;
    p.items[end].state = "done";
    t.emit({ line: "e_t3", tag: "SWAP", say: `a[${end}] = t: ${mx} is written into slot ${end}. It is in its FINAL place, so the heap shrinks by one: the node leaves the tree and the array slot turns green.`, ops: [t.swapOp("h", 0, end)] });
    delete t.vars.t;
    if (end >= 1) {
      p.items[0].state = "active";
      t.emit({ line: "e_call", tag: "CONCEPT", say: `siftDown(${end}, 0): the new root ${p.items[0].value} may be too small for the top of a max-heap, so it sinks within the first ${end} slots.` });
      traceSiftDown(t, end, 0, { max: true, base });
    }
    t.clearStates("h");
    for (let i = end; i < n; i++) p.items[i].state = "done";
    t.loops = base;
  }
  t.loops = [];
  p.size = 0;
  for (const it of p.items) it.state = "done";
  const text = `[${p.items.map((i) => i.value).join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints the sorted array ${text}. The heap shrank to nothing while the sorted tail grew to cover the whole array.`, output: [text] });
  return t.steps;
}

export const heapSort: Lesson<number[]> = {
  slug: "heap-sort",
  title: "Heap Sort",
  category: "Heaps",
  difficulty: "Medium",
  intro:
    "Heap sort uses a max-heap to sort in place. First the array is rearranged into a max-heap (the largest value at index 0). Then, repeatedly, the root (the current maximum) is swapped with the last slot of the heap, and the heap shrinks by one: that slot is final. The new root is sifted down to repair the heap, and the next maximum is ready.",
  notice:
    "The sorted part grows from the right (green array slots) while the tree shrinks: each round removes the largest remaining value from the tree. Unlike merge sort it needs no extra array, and unlike quick sort its running time is always O(n log n), though it moves data around a lot.",
  complexity: {
    time: "O(n log n)",
    space: "O(1)",
    why: "Building the heap costs O(n). Then n - 1 rounds each swap once and sift down along one path of at most log₂ n levels, so the sorting phase costs O(n log n). Everything happens inside the array, so the extra space is constant.",
  },
  java,
  pseudocode,
  defaultInput: "5, 9, 1, 7, 3, 8, 2",
  inputHint: "numbers to sort: 5, 9, 1, 7, 3, 8, 2",
  presets: [
    { label: "Mixed", input: "5, 9, 1, 7, 3, 8, 2" },
    { label: "Already sorted", input: "1, 2, 3, 4, 5, 6, 7" },
    { label: "Reversed", input: "8, 7, 6, 5, 4, 3, 2, 1" },
    { label: "Duplicates", input: "4, 2, 4, 2, 4" },
  ],
  parseInput: (raw) => parseIntList(raw, MAX_LEN),
  trace,
};

export default heapSort;
