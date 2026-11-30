import { VisualTracer } from "../engine/baseTracer";
import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, QueueVisual, Step } from "../engine/types";

const CAP = 5;

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class CircularQueue {"],
  ["main", "    public static void main(String[] args) {"],
  ["data", "        int[] data = new int[5];"],
  ["front0", "        int front = 0;"],
  ["size0", "        int size = 0;"],
  ["cmds", "        String[] cmds = {\"enqueue 10\", \"enqueue 20\", \"enqueue 30\", \"dequeue\", \"dequeue\", \"enqueue 40\", \"enqueue 50\", \"enqueue 60\", \"enqueue 70\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_enqueue", "            if (p[0].equals(\"enqueue\")) {"],
  ["en_if", "                if (size == data.length) {"],
  ["en_full", "                    System.out.println(\"enqueue \" + p[1] + \" -> full\");"],
  ["en_else", "                } else {"],
  ["en_rear", "                    int rear = (front + size) % data.length;"],
  ["en_set", "                    data[rear] = Integer.parseInt(p[1]);"],
  ["en_inc", "                    size++;"],
  ["en_end", "                }"],
  ["if_dequeue", "            } else if (p[0].equals(\"dequeue\")) {"],
  ["dq_if", "                if (size == 0) {"],
  ["dq_empty", "                    System.out.println(\"dequeue -> empty\");"],
  ["dq_else", "                } else {"],
  ["dq_print", "                    System.out.println(\"dequeue -> \" + data[front]);"],
  ["dq_front", "                    front = (front + 1) % data.length;"],
  ["dq_dec", "                    size--;"],
  ["dq_end", "                }"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(Arrays.toString(data) + \" front=\" + front + \" size=\" + size);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["data", "  CREATE an array data with 5 slots   (arranged in a ring)"],
  ["front0", "  SET front TO 0   (the slot to dequeue from)"],
  ["size0", "  SET size TO 0   (how many slots are in use)"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_enqueue", "    IF p[0] is enqueue THEN"],
  ["en_if", "      IF the ring is full THEN"],
  ["en_full", "        PRINT that it is full"],
  ["en_else", "      ELSE"],
  ["en_rear", "        SET rear TO (front + size) wrapped around the ring   (the first free slot)"],
  ["en_set", "        STORE the number in data[rear]"],
  ["en_inc", "        ADD 1 TO size"],
  ["if_dequeue", "    ELSE IF p[0] is dequeue THEN"],
  ["dq_if", "      IF the ring is empty THEN"],
  ["dq_empty", "        PRINT that it is empty"],
  ["dq_else", "      ELSE"],
  ["dq_print", "        PRINT data[front]   (the oldest element)"],
  ["dq_front", "        MOVE front ONE slot forward, wrapping around the ring"],
  ["dq_dec", "        SUBTRACT 1 FROM size"],
  ["print", "  PRINT the raw array, front and size"],
];

/** Plain model of the same program. */
export function reference(cmds: Cmd[]): { out: string[]; data: number[]; front: number; size: number } {
  const data = new Array<number>(CAP).fill(0);
  let front = 0;
  let size = 0;
  const out: string[] = [];
  for (const c of cmds) {
    if (c.name === "enqueue") {
      if (size === CAP) out.push(`enqueue ${c.args[0]} -> full`);
      else {
        data[(front + size) % CAP] = c.args[0];
        size++;
      }
    } else if (size === 0) out.push("dequeue -> empty");
    else {
      out.push(`dequeue -> ${data[front]}`);
      front = (front + 1) % CAP;
      size--;
    }
  }
  out.push(`[${data.join(", ")}] front=${front} size=${size}`);
  return { out, data, front, size };
}

export function trace(cmds: Cmd[]): Step[] {
  const t = new VisualTracer<QueueVisual>({
    kind: "queue",
    mode: "ring",
    items: [],
    capacity: CAP,
    ring: { slots: Array.from({ length: CAP }, () => null), front: 0, rear: null, size: 0 },
    strips: [],
    label: "Circular queue",
  });
  const ring = t.visual.ring!;
  const data = new Array<number>(CAP).fill(0);
  let front = 0;
  let size = 0;
  let rearAt: number | null = null;
  let seq = 0;
  const arr = () => `[${data.join(", ")}]`;
  const sync = () => {
    ring.front = front;
    ring.size = size;
    ring.rear = size === 0 ? null : rearAt;
  };
  const clear = () => {
    ring.note = undefined;
    for (const s of ring.slots) if (s && s.state === "active") delete s.state;
  };

  t.vars.data = arr();
  t.emit({ line: "data", tag: "CONCEPT", say: `data = new int[${CAP}]: five slots, all 0. We draw the array as a ring because the queue will wrap around: after slot ${CAP - 1} comes slot 0 again.` });
  t.vars.front = 0;
  sync();
  t.emit({ line: "front0", tag: "UPDATE", say: "front = 0: the slot of the oldest element (the next to dequeue). The front tag sits on slot 0." });
  t.vars.size = 0;
  t.emit({ line: "size0", tag: "UPDATE", say: "size = 0: no slots are in use yet. Empty slots are dashed." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}. The queue lives in slots front, front+1, … size slots in a row, wrapping past the end of the array.` });

  drive(t, cmds, ["enqueue", "dequeue"], { for: "for", split: "split", test: (n) => `if_${n}` }, (c) => {
    clear();
    if (c.name === "enqueue") {
      const v = c.args[0];
      const full = size === CAP;
      t.emit({ line: "en_if", tag: "COMPARE", say: `size == data.length → ${size} == ${CAP} → ${full}. ${full ? "Every slot is in use: the queue is full." : "There is at least one free slot."}` });
      if (full) {
        t.emit({ line: "en_full", tag: "RESULT", say: `Prints “enqueue ${v} -> full”: there is no room, so ${v} is not stored.`, output: [`enqueue ${v} -> full`] });
        return;
      }
      t.emit({ line: "en_else", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      const rear = (front + size) % CAP;
      t.vars.rear = rear;
      rearAt = rear;
      ring.rear = rear;
      ring.note = front + size >= CAP ? `(${front} + ${size}) % ${CAP} = ${rear}: past the end, so it WRAPS to slot ${rear}` : `(${front} + ${size}) % ${CAP} = ${rear}`;
      t.emit({ line: "en_rear", tag: "UPDATE", say: front + size >= CAP ? `rear = (front + size) % data.length = (${front} + ${size}) % ${CAP} = ${rear}. front + size = ${front + size} is past the last slot, so % wraps it around to slot ${rear}.` : `rear = (front + size) % data.length = (${front} + ${size}) % ${CAP} = ${rear}: the first free slot behind the queue.` });
      data[rear] = v;
      ring.slots[rear] = { id: `r${seq++}`, value: v, state: "active" };
      t.vars.data = arr();
      t.emit({ line: "en_set", tag: "UPDATE", say: `data[${rear}] = ${v}: the number is stored in slot ${rear}.`, ops: [{ t: "enqueue", value: v }] });
      size++;
      t.vars.size = size;
      sync();
      t.emit({ line: "en_inc", tag: "UPDATE", say: `size++ → ${size}. The rear tag marks the newest element.` });
      delete t.vars.rear;
    } else {
      const empty = size === 0;
      t.emit({ line: "dq_if", tag: "COMPARE", say: `size == 0 → ${size} == 0 → ${empty}. ${empty ? "The queue is empty." : "The queue has elements."}` });
      if (empty) {
        t.emit({ line: "dq_empty", tag: "RESULT", say: "Prints “dequeue -> empty”: nothing to remove.", output: ["dequeue -> empty"] });
        return;
      }
      t.emit({ line: "dq_else", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      ring.slots[front]!.state = "active";
      t.emit({ line: "dq_print", tag: "RESULT", say: `data[front] = data[${front}] = ${data[front]} is the oldest element; println prints “dequeue -> ${data[front]}”.`, output: [`dequeue -> ${data[front]}`], ops: [{ t: "dequeue", value: data[front] }] });
      const old = front;
      front = (front + 1) % CAP;
      t.vars.front = front;
      sync();
      ring.slots[old]!.state = "ruled";
      ring.note = old + 1 >= CAP ? `(${old} + 1) % ${CAP} = ${front}: WRAPS back to slot 0` : `(${old} + 1) % ${CAP} = ${front}`;
      t.emit({ line: "dq_front", tag: "UPDATE", say: old + 1 >= CAP ? `front = (front + 1) % data.length = (${old} + 1) % ${CAP} = ${front}: it wraps around to slot ${front}. The old value stays in slot ${old} (dashed): it is simply ignored until overwritten.` : `front = (front + 1) % data.length = ${front}. The old value stays in slot ${old} (dashed) but is no longer part of the queue; it is overwritten later.` });
      size--;
      t.vars.size = size;
      sync();
      t.emit({ line: "dq_dec", tag: "UPDATE", say: `size-- → ${size}.` });
    }
  });
  clear();
  t.loops = [];
  const text = `${arr()} front=${front} size=${size}`;
  t.emit({ line: "print", tag: "RESULT", say: `Arrays.toString(data) shows the raw array, including old values in slots that are no longer part of the queue. println prints “${text}”.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<Cmd[]> {
  return parseCommands(raw, { enqueue: 1, dequeue: 0 }, { maxLen: 12, example: "enqueue 10, enqueue 20, dequeue", lo: 0, hi: 99 });
}

export const circularQueue: Lesson<Cmd[]> = {
  slug: "circular-queue",
  title: "Circular Queue",
  category: "Stacks & Queues",
  difficulty: "Medium",
  intro:
    "An array-based queue that always shifts elements left after a dequeue wastes time; one that never shifts runs out of room at the end of the array even when the front is empty. A circular queue fixes both: the array is treated as a ring, so after the last slot comes slot 0 again. Two numbers, front and size, say where the queue starts and how long it is; the % operator does the wrapping.",
  notice:
    "Nothing is ever moved: dequeue just advances front and enqueue writes into the first free slot, (front + size) % capacity. Dashed boxes are old values left behind by dequeue; they are ignored and later overwritten. Watch the front and rear tags wrap from slot 4 to slot 0.",
  complexity: {
    time: "O(1) enqueue and dequeue",
    space: "O(capacity)",
    why: "Each operation computes one index with % and changes one or two numbers; no element is ever shifted. The array has a fixed capacity, so enqueue on a full queue must be rejected (or the array resized).",
  },
  java,
  pseudocode,
  defaultInput: "enqueue 10, enqueue 20, enqueue 30, dequeue, dequeue, enqueue 40, enqueue 50, enqueue 60, enqueue 70",
  inputHint: "commands: enqueue 10, dequeue  (capacity is 5)",
  presets: [
    { label: "Wrap around", input: "enqueue 10, enqueue 20, enqueue 30, dequeue, dequeue, enqueue 40, enqueue 50, enqueue 60, enqueue 70" },
    { label: "Fill it up", input: "enqueue 1, enqueue 2, enqueue 3, enqueue 4, enqueue 5, enqueue 6, dequeue" },
    { label: "Empty queue", input: "dequeue, enqueue 8, dequeue, dequeue" },
    { label: "Steady stream", input: "enqueue 1, enqueue 2, dequeue, enqueue 3, dequeue, enqueue 4, dequeue, enqueue 5, dequeue, enqueue 6" },
  ],
  parseInput: parse,
  trace,
};

export default circularQueue;
