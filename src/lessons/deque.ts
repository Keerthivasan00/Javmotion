import { VisualTracer } from "../engine/baseTracer";
import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, QueueVisual, Step } from "../engine/types";

const MAX_ITEMS = 7;

const java: CodeLines = [
  ["import", "import java.util.ArrayDeque;"],
  ["import2", "import java.util.Deque;"],
  ["blank0", ""],
  ["class", "public class DequeDemo {"],
  ["main", "    public static void main(String[] args) {"],
  ["decl", "        Deque<Integer> dq = new ArrayDeque<>();"],
  ["cmds", "        String[] cmds = {\"addLast 5\", \"addLast 7\", \"addFirst 3\", \"removeLast\", \"addFirst 9\", \"removeFirst\", \"removeFirst\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_addFirst", "            if (p[0].equals(\"addFirst\")) {"],
  ["do_addFirst", "                dq.addFirst(Integer.parseInt(p[1]));"],
  ["if_addLast", "            } else if (p[0].equals(\"addLast\")) {"],
  ["do_addLast", "                dq.addLast(Integer.parseInt(p[1]));"],
  ["if_removeFirst", "            } else if (p[0].equals(\"removeFirst\")) {"],
  ["rf_if", "                if (dq.isEmpty()) {"],
  ["rf_empty", "                    System.out.println(\"removeFirst -> empty\");"],
  ["rf_else", "                } else {"],
  ["rf_do", "                    System.out.println(\"removeFirst -> \" + dq.pollFirst());"],
  ["rf_end", "                }"],
  ["if_removeLast", "            } else if (p[0].equals(\"removeLast\")) {"],
  ["rl_if", "                if (dq.isEmpty()) {"],
  ["rl_empty", "                    System.out.println(\"removeLast -> empty\");"],
  ["rl_else", "                } else {"],
  ["rl_do", "                    System.out.println(\"removeLast -> \" + dq.pollLast());"],
  ["rl_end", "                }"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"deque (front to rear): \" + dq);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["decl", "  CREATE an empty deque   (open at both ends)"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_addFirst", "    IF p[0] is addFirst THEN"],
  ["do_addFirst", "      ADD the number at the front"],
  ["if_addLast", "    ELSE IF p[0] is addLast THEN"],
  ["do_addLast", "      ADD the number at the rear"],
  ["if_removeFirst", "    ELSE IF p[0] is removeFirst THEN"],
  ["rf_if", "      IF the deque is empty THEN"],
  ["rf_empty", "        PRINT that it is empty"],
  ["rf_else", "      ELSE"],
  ["rf_do", "        REMOVE and PRINT the front element"],
  ["if_removeLast", "    ELSE IF p[0] is removeLast THEN"],
  ["rl_if", "      IF the deque is empty THEN"],
  ["rl_empty", "        PRINT that it is empty"],
  ["rl_else", "      ELSE"],
  ["rl_do", "        REMOVE and PRINT the rear element"],
  ["print", "  PRINT the whole deque, front to rear"],
];

export function reference(cmds: Cmd[]): { out: string[]; items: number[]; error?: string } {
  const items: number[] = [];
  const out: string[] = [];
  for (const c of cmds) {
    if (c.name === "addFirst") items.unshift(c.args[0]);
    else if (c.name === "addLast") items.push(c.args[0]);
    else if (c.name === "removeFirst") out.push(items.length ? `removeFirst -> ${items.shift()}` : "removeFirst -> empty");
    else out.push(items.length ? `removeLast -> ${items.pop()}` : "removeLast -> empty");
    if (items.length > MAX_ITEMS) return { out, items, error: `The deque would hold more than ${MAX_ITEMS} items (“${c.text}”). Remove something first.` };
  }
  out.push(`deque (front to rear): [${items.join(", ")}]`);
  return { out, items };
}

export function trace(cmds: Cmd[]): Step[] {
  const t = new VisualTracer<QueueVisual>({ kind: "queue", mode: "deque", items: [], strips: [], label: "Deque" });
  const items = t.visual.items;
  let seq = 0;
  const sync = () => (t.vars.dq = `[${items.map((i) => i.value).join(", ")}]`);
  t.vars.dq = "[]";
  t.emit({ line: "decl", tag: "CONCEPT", say: "A deque (“deck”, double-ended queue) is empty to begin with. Unlike a queue, it lets you add and remove at BOTH ends." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}. addFirst / removeFirst work at the front (left), addLast / removeLast at the rear (right).` });

  drive(t, cmds, ["addFirst", "addLast", "removeFirst", "removeLast"], { for: "for", split: "split", test: (n) => `if_${n}` }, (c) => {
    for (const i of items) delete i.state;
    const v = c.args[0];
    if (c.name === "addFirst") {
      items.unshift({ id: `d${seq++}`, value: v });
      sync();
      t.emit({ line: "do_addFirst", tag: "UPDATE", say: `addFirst(${v}): the number joins at the FRONT. Everyone else shifts one place right.`, ops: [{ t: "push", value: v, end: "front" }] });
    } else if (c.name === "addLast") {
      items.push({ id: `d${seq++}`, value: v });
      sync();
      t.emit({ line: "do_addLast", tag: "UPDATE", say: `addLast(${v}): the number joins at the REAR, like an ordinary queue.`, ops: [{ t: "enqueue", value: v, end: "back" }] });
    } else {
      const first = c.name === "removeFirst";
      const p = first ? "rf" : "rl";
      const empty = items.length === 0;
      t.emit({ line: `${p}_if`, tag: "COMPARE", say: empty ? "dq.isEmpty() → true: there is nothing to remove." : "dq.isEmpty() → false: there is an element to remove." });
      if (empty) {
        t.emit({ line: `${p}_empty`, tag: "RESULT", say: `Prints “${c.name} -> empty”.`, output: [`${c.name} -> empty`] });
        return;
      }
      t.emit({ line: `${p}_else`, tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      const gone = first ? items.shift()! : items.pop()!;
      sync();
      t.emit({ line: `${p}_do`, tag: "RESULT", say: first ? `pollFirst() takes the FRONT element, ${gone.value}, out of the deque; println prints “removeFirst -> ${gone.value}”.` : `pollLast() takes the REAR element, ${gone.value}, out of the deque; println prints “removeLast -> ${gone.value}”.`, ops: [first ? { t: "dequeue", value: gone.value, end: "front" } : { t: "pop", value: gone.value, end: "back" }], output: [`${c.name} -> ${gone.value}`] });
    }
  });
  t.loops = [];
  const text = `deque (front to rear): [${items.map((i) => i.value).join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints the whole deque from front to rear: “${text}”.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<Cmd[]> {
  const r = parseCommands(raw, { addFirst: 1, addLast: 1, removeFirst: 0, removeLast: 0 }, { maxLen: 12, example: "addLast 5, addFirst 3, removeLast" });
  if (!r.ok) return r;
  const ref = reference(r.value);
  return ref.error ? { ok: false, error: ref.error } : r;
}

export const deque: Lesson<Cmd[]> = {
  slug: "deque",
  title: "Deque",
  category: "Stacks & Queues",
  difficulty: "Medium",
  intro:
    "A deque (double-ended queue) allows adding and removing at both ends. It can act as a stack (use one end only), as a queue (add at the rear, remove at the front), or as something in between, such as a sliding window or a palindrome checker. Java's ArrayDeque does all four end operations in O(1).",
  notice:
    "Watch which side things move: addFirst pushes in from the left and removeFirst leaves to the left; addLast and removeLast work on the right. The front and rear tags always mark the two ends, and they are the same box when only one element is left.",
  complexity: {
    time: "O(1) at either end",
    space: "O(n)",
    why: "ArrayDeque stores its elements in a growable circular array, so the first and the last element can both be reached directly and adding or removing there never shifts the others (apart from an occasional resize, which averages out to O(1)).",
  },
  java,
  pseudocode,
  defaultInput: "addLast 5, addLast 7, addFirst 3, removeLast, addFirst 9, removeFirst, removeFirst",
  inputHint: "commands: addFirst 3, addLast 5, removeFirst, removeLast",
  presets: [
    { label: "Both ends", input: "addLast 5, addLast 7, addFirst 3, removeLast, addFirst 9, removeFirst, removeFirst" },
    { label: "Used as a stack", input: "addFirst 1, addFirst 2, addFirst 3, removeFirst, removeFirst, removeFirst" },
    { label: "Used as a queue", input: "addLast 1, addLast 2, addLast 3, removeFirst, removeFirst, removeFirst" },
    { label: "Remove when empty", input: "removeFirst, addFirst 4, removeLast, removeLast" },
  ],
  parseInput: parse,
  trace,
};

export default deque;
