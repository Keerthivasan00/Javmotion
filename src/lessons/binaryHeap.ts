import { HeapTracer } from "../engine/heapTracer";
import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { refSiftDown, refSiftUp, siftDownJava, siftPseudo, siftUpJava, traceSiftDown, traceSiftUp } from "./heapKit";

const MAX_SIZE = 10;

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class MinHeap {"],
  ["a", "    static int[] a = new int[16];"],
  ["size", "    static int size = 0;"],
  ["blank1", ""],
  ...siftUpJava(false),
  ["blank2", ""],
  ...siftDownJava(false),
  ["blank3", ""],
  ["isig", "    static void insert(int v) {"],
  ["ins_a", "        a[size] = v;"],
  ["ins_size", "        size++;"],
  ["ins_call", "        siftUp(size - 1);"],
  ["iend", "    }"],
  ["blank4", ""],
  ["esig", "    static int extractMin() {"],
  ["em_top", "        int top = a[0];"],
  ["em_size", "        size--;"],
  ["em_move", "        a[0] = a[size];"],
  ["em_call", "        siftDown(size, 0);"],
  ["em_ret", "        return top;"],
  ["eend", "    }"],
  ["blank5", ""],
  ["main", "    public static void main(String[] args) {"],
  ["cmds", "        String[] cmds = {\"insert 5\", \"insert 3\", \"insert 8\", \"insert 1\", \"extractMin\", \"insert 2\", \"peek\", \"extractMin\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_insert", "            if (p[0].equals(\"insert\")) {"],
  ["do_insert", "                insert(Integer.parseInt(p[1]));"],
  ["if_extractMin", "            } else if (p[0].equals(\"extractMin\")) {"],
  ["em_if", "                if (size == 0) {"],
  ["em_empty", "                    System.out.println(\"extractMin -> empty\");"],
  ["em_else", "                } else {"],
  ["em_do", "                    System.out.println(\"extractMin -> \" + extractMin());"],
  ["em_end", "                }"],
  ["if_peek", "            } else if (p[0].equals(\"peek\")) {"],
  ["pk_do", "                System.out.println(\"peek -> \" + (size == 0 ? \"empty\" : String.valueOf(a[0])));"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"heap array: \" + Arrays.toString(Arrays.copyOf(a, size)));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["a", "CREATE the array a (the heap lives in its first `size` slots)"],
  ["size", "SET size TO 0"],
  ...siftPseudo("up"),
  ...siftPseudo("down"),
  ["isig", "FUNCTION insert(v)"],
  ["ins_a", "  PUT v in the first free slot"],
  ["ins_size", "  ADD 1 to size"],
  ["ins_call", "  SIFT the new value up"],
  ["esig", "FUNCTION extractMin()"],
  ["em_top", "  REMEMBER the root value as top"],
  ["em_size", "  SUBTRACT 1 from size"],
  ["em_move", "  MOVE the last value into the root slot"],
  ["em_call", "  SIFT the new root down"],
  ["em_ret", "  RETURN top"],
  ["main", "MAIN"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_insert", "    IF p[0] is insert THEN"],
  ["do_insert", "      CALL insert with the number"],
  ["if_extractMin", "    ELSE IF p[0] is extractMin THEN"],
  ["em_if", "      IF the heap is empty THEN"],
  ["em_empty", "        PRINT that it is empty"],
  ["em_else", "      ELSE"],
  ["em_do", "        PRINT the value extractMin returns"],
  ["if_peek", "    ELSE IF p[0] is peek THEN"],
  ["pk_do", "      PRINT the root (or empty)"],
  ["print", "  PRINT the heap array"],
];

export function reference(cmds: Cmd[]): { out: string[]; heap: number[]; error?: string } {
  const a: number[] = [];
  const out: string[] = [];
  for (const c of cmds) {
    if (c.name === "insert") {
      a.push(c.args[0]);
      refSiftUp(a, a.length - 1);
      if (a.length > MAX_SIZE) return { out, heap: a, error: `The heap would hold more than ${MAX_SIZE} numbers (“${c.text}”). Use extractMin to make room.` };
    } else if (c.name === "extractMin") {
      if (!a.length) out.push("extractMin -> empty");
      else {
        const top = a[0];
        const last = a.pop()!;
        if (a.length) {
          a[0] = last;
          refSiftDown(a, a.length, 0);
        }
        out.push(`extractMin -> ${top}`);
      }
    } else out.push(`peek -> ${a.length ? a[0] : "empty"}`);
  }
  out.push(`heap array: [${a.join(", ")}]`);
  return { out, heap: a };
}

export function trace(cmds: Cmd[]): Step[] {
  const t = new HeapTracer();
  t.addPart("h", "min-heap", []);
  const p = t.part("h");
  const show = () => `[${t.values("h").join(", ")}]`;
  t.vars.size = 0;
  t.emit({ line: "a", tag: "CONCEPT", say: "A binary heap is a complete binary tree stored in an array: the node at index i has its children at 2i+1 and 2i+2 and its parent at (i-1)/2. In a MIN-heap every parent is smaller than (or equal to) its children, so the smallest value is always at the root, index 0." });
  t.emit({ line: "size", tag: "CONCEPT", say: "size says how many slots of the array belong to the heap. It is 0 for now." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}: insert adds a number, extractMin removes the smallest, peek only looks at it.` });

  drive(t, cmds, ["insert", "extractMin", "peek"], { for: "for", split: "split", test: (n) => (n === "extractMin" ? "if_extractMin" : `if_${n}`), reset: () => (t.clearStates("h"), delete t.vars.v, delete t.vars.top) }, (c) => {
    const base = t.loops.slice();
    t.clearStates("h");
    if (c.name === "insert") {
      const v = c.args[0];
      t.vars.v = v;
      t.emit({ line: "do_insert", tag: "CONCEPT", say: `insert(${v}) adds ${v} at the first free slot, then lets it climb to where it belongs.` });
      const slot = p.size;
      const it = t.place("h", v);
      t.state("h", slot, "active");
      t.ptr("h", "i", slot);
      t.emit({ line: "ins_a", tag: "UPDATE", say: `a[size] = ${v}: the value is written into slot ${slot}, the first free slot. It is in the array but not part of the heap yet.`, ops: [{ t: "highlight", target: { id: it.id } }] });
      p.size++;
      t.vars.size = p.size;
      t.emit({ line: "ins_size", tag: "UPDATE", say: `size++ → ${p.size}: slot ${slot} now belongs to the heap, so ${v} appears in the tree as the next free leaf (left to right, level by level).` });
      t.emit({ line: "ins_call", tag: "CONCEPT", say: `siftUp(${slot}): the new value may be smaller than its parent. If so they swap, and the value climbs until its parent is not larger.` });
      traceSiftUp(t, slot, { max: false, base });
      t.clearStates("h");
      t.loops = base;
    } else if (c.name === "extractMin") {
      t.emit({ line: "em_if", tag: "COMPARE", say: p.size === 0 ? "size == 0 → true: the heap is empty." : `size == 0 → false: the heap holds ${p.size} number${p.size === 1 ? "" : "s"}.` });
      if (p.size === 0) {
        t.emit({ line: "em_empty", tag: "RESULT", say: "There is nothing to remove, so println prints “extractMin -> empty”.", output: ["extractMin -> empty"] });
        return;
      }
      t.emit({ line: "em_else", tag: "NOTICE", say: "The condition was false, so the else branch runs and calls extractMin()." });
      const top = p.items[0];
      t.vars.top = top.value;
      t.state("h", 0, "error");
      t.emit({ line: "em_top", tag: "UPDATE", say: `top = a[0] = ${top.value}: the smallest value is remembered; it is the one that will leave.` });
      p.size--;
      t.vars.size = p.size;
      t.emit({ line: "em_size", tag: "UPDATE", say: `size-- → ${p.size}: the LAST slot (${p.size}) leaves the heap. Its value is about to fill the hole at the root.` });
      if (p.size === 0) {
        t.emit({ line: "em_move", tag: "UPDATE", say: "a[0] = a[size] copies the slot onto itself: the heap had only one number." });
        p.items[0].state = "ruled";
      } else {
        const last = p.items.splice(p.size, 1)[0];
        p.items.splice(0, 1, last);
        t.state("h", 0, "active");
        t.emit({ line: "em_move", tag: "UPDATE", say: `a[0] = a[size]: the old last value ${last.value} jumps to the root; ${top.value} is gone. The shape is complete again but the root is probably too large.`, ops: [{ t: "highlight", target: { id: last.id } }] });
      }
      t.emit({ line: "em_call", tag: "CONCEPT", say: `siftDown(size, 0): the new root swaps with its smaller child until neither child is smaller.` });
      traceSiftDown(t, p.size, 0, { max: false, base });
      t.clearStates("h");
      t.loops = base;
      t.emit({ line: "em_ret", tag: "RESULT", say: `return top: extractMin hands back ${top.value}.` });
      t.emit({ line: "em_do", tag: "RESULT", say: `println prints “extractMin -> ${top.value}”.`, output: [`extractMin -> ${top.value}`] });
    } else {
      const v = p.size ? p.items[0].value : "empty";
      if (p.size) t.state("h", 0, "done");
      t.emit({ line: "pk_do", tag: "RESULT", say: `peek reads a[0] without removing it: ${v}. The minimum is always at the root, so this is O(1). println prints “peek -> ${v}”.`, output: [`peek -> ${v}`] });
    }
  });
  t.clearStates("h");
  t.loops = [];
  const text = `heap array: ${show()}`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints the first size slots of the array: “${text}”. Notice it is NOT sorted; a heap only guarantees that every parent is smaller than its children.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<Cmd[]> {
  const r = parseCommands(raw, { insert: 1, extractMin: 0, peek: 0 }, { maxLen: 12, example: "insert 5, insert 3, extractMin", lo: 0, hi: 99 });
  if (!r.ok) return r;
  const ref = reference(r.value);
  return ref.error ? { ok: false, error: ref.error } : r;
}

export const binaryHeap: Lesson<Cmd[]> = {
  slug: "binary-heap",
  title: "Binary Heap",
  category: "Heaps",
  difficulty: "Medium",
  intro:
    "A binary heap keeps the smallest (min-heap) or largest (max-heap) value at the top, ready to be taken in O(1), while inserts and removals cost only O(log n). It is a complete binary tree stored in a plain array: index 0 is the root, the children of index i are 2i+1 and 2i+2. Two repair moves keep the order: siftUp after an insert and siftDown after a removal.",
  notice:
    "The tree and the array on the right are the SAME data; every highlight and every swap happens in both. Insert goes to the end and climbs while it is smaller than its parent. Extract takes the root, moves the last value to the top and lets it sink, swapping with the SMALLER child each time. Only one path from root to leaf is ever touched.",
  complexity: {
    time: "insert O(log n), extractMin O(log n), peek O(1)",
    space: "O(n)",
    why: "A complete tree with n nodes has height about log₂ n. siftUp and siftDown each move along one root-to-leaf path and do constant work per level, so they take at most log₂ n steps. Reading the root is a single array access.",
  },
  java,
  pseudocode,
  defaultInput: "insert 5, insert 3, insert 8, insert 1, extractMin, insert 2, peek, extractMin",
  inputHint: "commands: insert 5, extractMin, peek",
  presets: [
    { label: "Insert and extract", input: "insert 5, insert 3, insert 8, insert 1, extractMin, insert 2, peek, extractMin" },
    { label: "Climb to the root", input: "insert 9, insert 7, insert 5, insert 3, insert 1" },
    { label: "Sink down", input: "insert 1, insert 2, insert 3, insert 4, insert 5, insert 6, extractMin, extractMin" },
    { label: "Empty heap", input: "extractMin, peek, insert 4, extractMin, extractMin" },
  ],
  parseInput: parse,
  trace,
};

export default binaryHeap;
