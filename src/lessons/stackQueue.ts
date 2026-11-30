import { VisualTracer } from "../engine/baseTracer";
import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, QueueVisual, SeqItem, StackVisual, Step, VisualState } from "../engine/types";

type Kind = "stack" | "queue";
const MAX_ITEMS = 6;

const NAMES = {
  stack: { add: "push", remove: "pop", peek: "peek", cls: "StackDemo", type: "Deque<Integer> stack = new ArrayDeque<>();", v: "stack", addCall: "stack.push", removeCall: "stack.pop()", peekCall: "stack.peek()" },
  queue: { add: "enqueue", remove: "dequeue", peek: "peek", cls: "QueueDemo", type: "Queue<Integer> queue = new LinkedList<>();", v: "queue", addCall: "queue.offer", removeCall: "queue.poll()", peekCall: "queue.peek()" },
} as const;

function javaFor(kind: Kind): CodeLines {
  const n = NAMES[kind];
  const imports: CodeLines =
    kind === "stack"
      ? [
          ["import", "import java.util.ArrayDeque;"],
          ["import2", "import java.util.Deque;"],
        ]
      : [
          ["import", "import java.util.LinkedList;"],
          ["import2", "import java.util.Queue;"],
        ];
  const sample = kind === "stack" ? `{"push 5", "push 3", "peek", "pop", "push 8", "pop", "pop", "pop"}` : `{"enqueue 5", "enqueue 3", "peek", "dequeue", "enqueue 8", "dequeue", "dequeue", "dequeue"}`;
  return [
    ...imports,
    ["blank0", ""],
    ["class", `public class ${n.cls} {`],
    ["main", "    public static void main(String[] args) {"],
    ["decl", `        ${n.type}`],
    ["cmds", `        String[] cmds = ${sample}; // the input box replaces these`],
    ["for", "        for (String cmd : cmds) {"],
    ["split", '            String[] p = cmd.split(" ");'],
    ["if_add", `            if (p[0].equals("${n.add}")) {`],
    ["do_add", `                ${n.addCall}(Integer.parseInt(p[1]));`],
    ["if_remove", `            } else if (p[0].equals("${n.remove}")) {`],
    ["rm_if", `                if (${n.v}.isEmpty()) {`],
    ["rm_empty", `                    System.out.println("${n.remove} -> empty");`],
    ["rm_else", "                } else {"],
    ["rm_do", `                    System.out.println("${n.remove} -> " + ${n.removeCall});`],
    ["rm_end", "                }"],
    ["if_peek", '            } else if (p[0].equals("peek")) {'],
    ["pk_if", `                if (${n.v}.isEmpty()) {`],
    ["pk_empty", '                    System.out.println("peek -> empty");'],
    ["pk_else", "                } else {"],
    ["pk_do", `                    System.out.println("peek -> " + ${n.peekCall});`],
    ["pk_end", "                }"],
    ["endchain", "            }"],
    ["endfor", "        }"],
    ["print", `        System.out.println("${n.v} (${kind === "stack" ? "top" : "front"} first): " + ${n.v});`],
    ["endmain", "    }"],
    ["endclass", "}"],
  ];
}

function pseudoFor(kind: Kind): CodeLines {
  const n = NAMES[kind];
  const where = kind === "stack" ? "on top" : "at the rear";
  const from = kind === "stack" ? "the top" : "the front";
  return [
    ["main", "MAIN"],
    ["decl", `  CREATE an empty ${kind}`],
    ["cmds", "  SET cmds TO the input commands"],
    ["for", "  REPEAT for each command cmd"],
    ["split", "    SPLIT cmd into words p"],
    ["if_add", `    IF p[0] is ${n.add} THEN`],
    ["do_add", `      ADD the number ${where}`],
    ["if_remove", `    ELSE IF p[0] is ${n.remove} THEN`],
    ["rm_if", `      IF the ${kind} is empty THEN`],
    ["rm_empty", `        PRINT that it is empty`],
    ["rm_else", "      ELSE"],
    ["rm_do", `        REMOVE and PRINT the element at ${from}`],
    ["if_peek", "    ELSE IF p[0] is peek THEN"],
    ["pk_if", `      IF the ${kind} is empty THEN`],
    ["pk_empty", "        PRINT that it is empty"],
    ["pk_else", "      ELSE"],
    ["pk_do", `        PRINT the element at ${from} WITHOUT removing it`],
    ["print", `  PRINT the whole ${kind}`],
  ];
}

/** Plain model: expected output and the final contents (front/bottom first). */
export function reference(kind: Kind, cmds: Cmd[]): { out: string[]; items: number[]; error?: string } {
  const n = NAMES[kind];
  const items: number[] = [];
  const out: string[] = [];
  for (const c of cmds) {
    if (c.name === n.add) {
      items.push(c.args[0]);
      if (items.length > MAX_ITEMS) return { out, items, error: `The ${kind} would hold more than ${MAX_ITEMS} items (“${c.text}”). Remove something first.` };
    } else if (c.name === n.remove) out.push(items.length ? `${n.remove} -> ${kind === "stack" ? items.pop() : items.shift()}` : `${n.remove} -> empty`);
    else out.push(items.length ? `peek -> ${kind === "stack" ? items[items.length - 1] : items[0]}` : "peek -> empty");
  }
  const shown = kind === "stack" ? [...items].reverse() : items;
  out.push(`${n.v} (${kind === "stack" ? "top" : "front"} first): [${shown.join(", ")}]`);
  return { out, items };
}

export function trace(kind: Kind, cmds: Cmd[]): Step[] {
  const n = NAMES[kind];
  const t = (
    kind === "stack"
      ? new VisualTracer<StackVisual>({ kind: "stack", items: [], strips: [], label: "Stack (LIFO)" })
      : new VisualTracer<QueueVisual>({ kind: "queue", mode: "queue", items: [], strips: [], label: "Queue (FIFO)" })
  ) as unknown as VisualTracer<VisualState>;
  const vis = t.visual as unknown as { items: SeqItem[]; note?: string };
  let seq = 0;
  const list = () => (kind === "stack" ? [...vis.items].reverse() : vis.items).map((i) => i.value);
  const sync = () => (t.vars[n.v] = `[${list().join(", ")}]`);
  const clear = () => {
    for (const i of vis.items) delete i.state;
    vis.note = undefined;
  };
  const end = kind === "stack" ? "top" : "front";

  t.vars[n.v] = "[]";
  t.emit({ line: "decl", tag: "CONCEPT", say: kind === "stack" ? "A stack is empty to begin with. It is a pile where only the top can be touched: last in, first out (LIFO)." : "A queue is empty to begin with. It is a line where people join at the rear and leave from the front: first in, first out (FIFO)." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"} to run on the ${kind}.` });

  drive(t, cmds, [n.add, n.remove, "peek"], { for: "for", split: "split", test: (name) => (name === n.add ? "if_add" : name === n.remove ? "if_remove" : "if_peek") }, (c) => {
    clear();
    if (c.name === n.add) {
      const v = c.args[0];
      vis.items.push({ id: `i${seq++}`, value: v });
      sync();
      t.emit({ line: "do_add", tag: "UPDATE", say: kind === "stack" ? `push(${v}): the number drops onto the top of the stack, above everything else.` : `offer(${v}): the number joins the line at the rear, behind everyone already waiting.`, ops: [{ t: kind === "stack" ? "push" : "enqueue", value: v }] });
    } else if (c.name === n.remove) {
      const empty = vis.items.length === 0;
      t.emit({ line: "rm_if", tag: "COMPARE", say: empty ? `${n.v}.isEmpty() → true: there is nothing to remove.` : `${n.v}.isEmpty() → false: there is something to remove.` });
      if (empty) {
        t.emit({ line: "rm_empty", tag: "RESULT", say: `Prints “${n.remove} -> empty”. Removing from an empty ${kind} would be an error, so the code checks first.`, output: [`${n.remove} -> empty`] });
      } else {
        t.emit({ line: "rm_else", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
        const gone = kind === "stack" ? vis.items.pop()! : vis.items.shift()!;
        sync();
        t.emit({ line: "rm_do", tag: "RESULT", say: kind === "stack" ? `pop() takes the top element, ${gone.value}, off the stack and returns it; println prints “pop -> ${gone.value}”. The element that went in last came out first.` : `poll() takes the front element, ${gone.value}, out of the queue and returns it; println prints “dequeue -> ${gone.value}”. The element that waited longest leaves first.`, ops: [{ t: kind === "stack" ? "pop" : "dequeue", value: gone.value }], output: [`${n.remove} -> ${gone.value}`] });
      }
    } else {
      const empty = vis.items.length === 0;
      t.emit({ line: "pk_if", tag: "COMPARE", say: empty ? `${n.v}.isEmpty() → true: nothing to look at.` : `${n.v}.isEmpty() → false: there is an element at the ${end}.` });
      if (empty) {
        t.emit({ line: "pk_empty", tag: "RESULT", say: "Prints “peek -> empty”.", output: ["peek -> empty"] });
      } else {
        t.emit({ line: "pk_else", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
        const at = kind === "stack" ? vis.items[vis.items.length - 1] : vis.items[0];
        at.state = "active";
        t.emit({ line: "pk_do", tag: "RESULT", say: `peek() reads the element at the ${end}, ${at.value}, but leaves it in place. println prints “peek -> ${at.value}”.`, output: [`peek -> ${at.value}`] });
      }
    }
  });
  clear();
  t.loops = [];
  const text = `${n.v} (${end} first): [${list().join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints the whole ${kind}, ${end} first: “${text}”.`, output: [text] });
  return t.steps;
}

function parse(kind: Kind) {
  return (raw: string): ParseResult<Cmd[]> => {
    const n = NAMES[kind];
    const r = parseCommands(raw, { [n.add]: 1, [n.remove]: 0, peek: 0 }, { maxLen: 12, example: `${n.add} 5, ${n.add} 3, peek, ${n.remove}` });
    if (!r.ok) return r;
    const ref = reference(kind, r.value);
    return ref.error ? { ok: false, error: ref.error } : r;
  };
}

export const stack: Lesson<Cmd[]> = {
  slug: "stack",
  title: "Stack",
  category: "Stacks & Queues",
  difficulty: "Easy",
  intro:
    "A stack is a pile you can only touch from the top: push puts a new element on top, pop removes the top element, and peek looks at it without removing it. The last element in is the first one out (LIFO). Undo buttons, the browser's back button and the call stack of your program all work like this.",
  notice:
    "Everything happens at the top of the pile: pushing, popping and peeking never touch the elements underneath. Popping or peeking an empty stack is a mistake, so the code checks isEmpty() first.",
  complexity: {
    time: "O(1) push, pop and peek",
    space: "O(n)",
    why: "Each operation only touches the top element, so it takes the same time however tall the stack is. The stack itself stores every element that has been pushed and not yet popped.",
  },
  java: javaFor("stack"),
  pseudocode: pseudoFor("stack"),
  defaultInput: "push 5, push 3, peek, pop, push 8, pop, pop, pop",
  inputHint: "commands: push 5, pop, peek",
  presets: [
    { label: "Push, peek, pop", input: "push 5, push 3, peek, pop, push 8, pop, pop, pop" },
    { label: "Reverse order", input: "push 1, push 2, push 3, pop, pop, pop" },
    { label: "Pop when empty", input: "pop, push 4, peek, pop, pop" },
    { label: "Fill it up", input: "push 7, push 7, push 2, push 9, push 1, peek" },
  ],
  parseInput: parse("stack"),
  trace: (cmds) => trace("stack", cmds),
};

export const queue: Lesson<Cmd[]> = {
  slug: "queue",
  title: "Queue",
  category: "Stacks & Queues",
  difficulty: "Easy",
  intro:
    "A queue is a line: new elements join at the rear (enqueue / offer) and leave from the front (dequeue / poll). The element that has waited longest is served first, so the order is first in, first out (FIFO). Print queues, call-centre lines and breadth-first search all use queues.",
  notice:
    "Two ends are in play: the front tag marks who leaves next, the rear tag marks where the next element will join. Everyone behind the front slides forward when the front leaves. peek looks at the front without removing it.",
  complexity: {
    time: "O(1) enqueue, dequeue and peek",
    space: "O(n)",
    why: "A linked-list queue keeps pointers to both ends, so joining at the rear and leaving from the front each take a fixed number of steps, however long the line is.",
  },
  java: javaFor("queue"),
  pseudocode: pseudoFor("queue"),
  defaultInput: "enqueue 5, enqueue 3, peek, dequeue, enqueue 8, dequeue, dequeue, dequeue",
  inputHint: "commands: enqueue 5, dequeue, peek",
  presets: [
    { label: "Join and leave", input: "enqueue 5, enqueue 3, peek, dequeue, enqueue 8, dequeue, dequeue, dequeue" },
    { label: "First in, first out", input: "enqueue 1, enqueue 2, enqueue 3, dequeue, dequeue, dequeue" },
    { label: "Dequeue when empty", input: "dequeue, enqueue 4, peek, dequeue, dequeue" },
    { label: "A busy line", input: "enqueue 7, enqueue 7, enqueue 2, enqueue 9, enqueue 1, dequeue, enqueue 6" },
  ],
  parseInput: parse("queue"),
  trace: (cmds) => trace("queue", cmds),
};
