import { VisualTracer } from "../engine/baseTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, StackVisual, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.ArrayDeque;"],
  ["import2", "import java.util.Arrays;"],
  ["import3", "import java.util.Deque;"],
  ["blank0", ""],
  ["class", "public class MonotonicStack {"],
  ["sig", "    static int[] nextGreater(int[] arr) {"],
  ["n", "        int n = arr.length;"],
  ["res", "        int[] result = new int[n];"],
  ["fill", "        Arrays.fill(result, -1);"],
  ["stack0", "        Deque<Integer> stack = new ArrayDeque<>(); // indexes, values decreasing"],
  ["for", "        for (int i = 0; i < n; i++) {"],
  ["while", "            while (!stack.isEmpty() && arr[stack.peek()] < arr[i]) {"],
  ["setres", "                result[stack.pop()] = arr[i];"],
  ["endw", "            }"],
  ["push", "            stack.push(i);"],
  ["endfor", "        }"],
  ["ret", "        return result;"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        int[] arr = {4, 5, 2, 10, 8}; // the input box replaces these values"],
  ["call", "        int[] result = nextGreater(arr);"],
  ["print", "        System.out.println(Arrays.toString(result));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION nextGreater(arr)"],
  ["n", "  SET n TO the length of arr"],
  ["res", "  CREATE result with n slots"],
  ["fill", "  SET every slot of result TO -1   (no greater element found yet)"],
  ["stack0", "  CREATE an empty stack of indexes   (their values will stay decreasing)"],
  ["for", "  REPEAT for each index i from 0 to n - 1"],
  ["while", "    WHILE the stack is not empty AND the value at its top index is smaller than arr[i]"],
  ["setres", "      POP the top index and SET its result TO arr[i]   (arr[i] is its next greater)"],
  ["push", "    PUSH i onto the stack"],
  ["ret", "  RETURN result"],
  ["main", "MAIN"],
  ["arr", "  SET arr TO the input values"],
  ["call", "  SET result TO nextGreater(arr)"],
  ["print", "  PRINT result"],
];

export function trace(arr: number[]): Step[] {
  const n = arr.length;
  const t = new VisualTracer<StackVisual>({
    kind: "stack",
    items: [],
    strips: [
      { label: "arr", cells: arr.map((value) => ({ value })), pointers: {} },
      { label: "result", cells: arr.map(() => ({ value: "?" })), pointers: {} },
    ],
    label: "Stack of indexes",
  });
  const [a, r] = t.visual.strips;
  const res: number[] = [];
  let seq = 0;
  const idx: number[] = [];
  const show = () => `[${[...idx].reverse().join(", ")}]`;

  t.emit({ line: "arr", tag: "CONCEPT", say: `main creates the array [${arr.join(", ")}]. For every element we want the next greater element: the first bigger value somewhere to its right.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls nextGreater(arr). A stack keeps the indexes still waiting for their answer; their values always decrease from bottom to top (a monotonic stack)." });
  t.vars.n = n;
  t.emit({ line: "n", tag: "UPDATE", say: `n = arr.length = ${n}.` });
  t.emit({ line: "res", tag: "UPDATE", say: `result = new int[${n}]: one answer slot per element. Java starts them all at 0.` });
  for (let k = 0; k < n; k++) {
    res.push(-1);
    r.cells[k] = { value: -1, state: "ruled" };
  }
  t.emit({ line: "fill", tag: "UPDATE", say: "Arrays.fill(result, -1): -1 means “no greater element”. Elements that never find one keep it." });
  t.vars.stack = "[]";
  t.emit({ line: "stack0", tag: "UPDATE", say: "The stack starts empty. It will hold indexes of elements that have not found a greater element yet." });

  const push = (k: number) => t.visual.items.push({ id: `s${seq++}`, value: arr[k], sub: `i=${k}` });
  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
  for (let i = 0; i <= n; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    a.pointers = go ? { i } : {};
    a.cells.forEach((c) => c.state === "active" && delete c.state);
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `i = ${i}: the next element is arr[${i}] = ${arr[i]}. Anyone on the stack smaller than it has just found their answer.` : `i = ${i} = n: all elements have been read.` });
    if (!go) break;
    a.cells[i].state = "active";
    for (let w = 1; ; w++) {
      const top = idx[idx.length - 1];
      const go2 = idx.length > 0 && arr[top] < arr[i];
      t.loops = [ctx(i, false), { id: "while", label: "while top < arr[i]", iteration: go2 ? w : w - 1, total: n, totalIsMax: true, vars: {}, finished: !go2 }];
      if (idx.length > 0) t.visual.items[t.visual.items.length - 1].state = "active";
      t.emit({ line: "while", tag: go2 ? "COMPARE" : "RESULT", say: idx.length === 0 ? "stack.isEmpty() → the stack is empty, so the while condition is false." : go2 ? `arr[stack.peek()] < arr[i] → ${arr[top]} < ${arr[i]} → true. The top element (index ${top}) is smaller: arr[i] is its next greater element.` : `arr[stack.peek()] < arr[i] → ${arr[top]} < ${arr[i]} → false. The top is not smaller, so nothing more can be resolved.` });
      if (!go2) break;
      idx.pop();
      const gone = t.visual.items.pop()!;
      res[top] = arr[i];
      r.cells[top] = { value: arr[i], state: "done" };
      a.cells[top].state = "done";
      t.vars.stack = show();
      t.emit({ line: "setres", tag: "UPDATE", say: `stack.pop() removes index ${top} (value ${gone.value}) and result[${top}] = arr[${i}] = ${arr[i]}: the next greater element of ${gone.value} is ${arr[i]}.`, ops: [{ t: "pop", value: top }] });
    }
    t.loops = [ctx(i, false)];
    for (const it of t.visual.items) delete it.state;
    idx.push(i);
    push(i);
    t.vars.stack = show();
    t.emit({ line: "push", tag: "UPDATE", say: `stack.push(${i}): index ${i} (value ${arr[i]}) waits on the stack for something bigger. The stack still decreases from bottom to top.`, ops: [{ t: "push", value: i }] });
  }
  t.loops = [];
  delete t.vars.i;
  a.cells.forEach((c) => delete c.state);
  t.visual.note = idx.length ? `${idx.length} left: no greater element (stay -1)` : undefined;
  t.emit({ line: "ret", tag: "RESULT", say: idx.length ? `return result. The ${idx.length} element${idx.length === 1 ? "" : "s"} still on the stack never met a bigger value to their right, so they keep -1.` : "return result: every element found a greater one.", ops: [{ t: "return", value: [...res] }] });
  delete t.vars.stack;
  t.vars.result = `[${res.join(", ")}]`;
  t.emit({ line: "call", tag: "UPDATE", say: "result now holds the answers." });
  const out = `[${res.join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `Arrays.toString(result) gives “${out}”; println prints it.`, output: [out] });
  return t.steps;
}

export const reference = (arr: number[]): number[] => arr.map((v, i) => arr.slice(i + 1).find((x) => x > v) ?? -1);

export const monotonicStack: Lesson<number[]> = {
  slug: "monotonic-stack",
  title: "Monotonic Stack",
  category: "Stacks & Queues",
  difficulty: "Medium",
  intro:
    "A monotonic stack keeps its elements in sorted order (here: values decreasing from bottom to top). It solves “next greater element” in one pass: before pushing the new element, pop every smaller element off the top, because the new element is the first bigger value they will ever see.",
  notice:
    "The stack stores indexes (the little i=… captions), but the boxes show their values. Each element is pushed once and popped at most once, so the nested-looking while loop is not quadratic. Elements still on the stack at the end have no greater element to their right.",
  complexity: {
    time: "O(n)",
    space: "O(n)",
    why: "Every index is pushed exactly once and popped at most once, so the while loop does at most n pops in total across the whole run. The stack and the result array each hold up to n entries.",
  },
  java,
  pseudocode,
  defaultInput: "4, 5, 2, 10, 8",
  inputHint: "array, e.g. 4, 5, 2, 10, 8",
  presets: [
    { label: "Mixed", input: "4, 5, 2, 10, 8" },
    { label: "Decreasing (all wait)", input: "9, 7, 5, 3" },
    { label: "Increasing", input: "1, 2, 3, 4, 5" },
    { label: "Duplicates", input: "3, 3, 1, 3, 5" },
  ],
  parseInput: (raw) => parseIntList(raw, 8),
  trace,
};

export default monotonicStack;
