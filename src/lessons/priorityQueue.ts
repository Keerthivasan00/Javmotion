import { HeapTracer, PQSim } from "../engine/heapTracer";
import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { pqOffer, pqPoll } from "./heapKit";

const MAX_SIZE = 10;

const java: CodeLines = [
  ["import", "import java.util.PriorityQueue;"],
  ["blank0", ""],
  ["class", "public class PriorityQueueDemo {"],
  ["main", "    public static void main(String[] args) {"],
  ["decl", "        PriorityQueue<Integer> pq = new PriorityQueue<>(); // min-heap: smallest first"],
  ["cmds", "        String[] cmds = {\"offer 5\", \"offer 3\", \"offer 8\", \"offer 1\", \"poll\", \"peek\", \"offer 2\", \"poll\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_offer", "            if (p[0].equals(\"offer\")) {"],
  ["do_offer", "                pq.offer(Integer.parseInt(p[1]));"],
  ["if_poll", "            } else if (p[0].equals(\"poll\")) {"],
  ["do_poll", "                System.out.println(\"poll -> \" + pq.poll());"],
  ["if_peek", "            } else if (p[0].equals(\"peek\")) {"],
  ["do_peek", "                System.out.println(\"peek -> \" + pq.peek());"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"queue: \" + pq);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["decl", "  CREATE an empty priority queue (smallest value first)"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_offer", "    IF p[0] is offer THEN"],
  ["do_offer", "      ADD the number to the queue"],
  ["if_poll", "    ELSE IF p[0] is poll THEN"],
  ["do_poll", "      REMOVE and PRINT the smallest (null if empty)"],
  ["if_peek", "    ELSE IF p[0] is peek THEN"],
  ["do_peek", "      PRINT the smallest without removing it"],
  ["print", "  PRINT the queue"],
];

export function reference(cmds: Cmd[]): { out: string[]; heap: number[]; error?: string } {
  const pq = new PQSim();
  const out: string[] = [];
  for (const c of cmds) {
    if (c.name === "offer") {
      pq.offer(c.args[0]);
      if (pq.size > MAX_SIZE) return { out, heap: pq.a, error: `The queue would hold more than ${MAX_SIZE} numbers (“${c.text}”). Use poll to make room.` };
    } else if (c.name === "poll") out.push(`poll -> ${pq.size ? pq.poll() : "null"}`);
    else out.push(`peek -> ${pq.size ? pq.peek() : "null"}`);
  }
  out.push(`queue: ${pq}`);
  return { out, heap: pq.a };
}

export function trace(cmds: Cmd[]): Step[] {
  const t = new HeapTracer();
  t.addPart("h", "PriorityQueue: a min-heap in an array", []);
  const p = t.part("h");
  t.emit({ line: "decl", tag: "CONCEPT", say: "A PriorityQueue always hands out the SMALLEST element first, no matter in which order the elements went in. Inside it is exactly the binary heap from the previous lessons: an array viewed as a tree. It starts empty." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}: offer adds a number, poll removes the smallest, peek looks at it.` });

  drive(t, cmds, ["offer", "poll", "peek"], { for: "for", split: "split", test: (n) => `if_${n}`, reset: () => t.clearStates("h") }, (c) => {
    t.clearStates("h");
    if (c.name === "offer") {
      const v = c.args[0];
      pqOffer(t, "h", v, "do_offer", { name: "the queue" });
    } else if (c.name === "poll") {
      if (p.size === 0) {
        t.emit({ line: "do_poll", tag: "RESULT", say: "The queue is empty, so poll() returns null. println prints “poll -> null”.", output: ["poll -> null"] });
        return;
      }
      const top = p.items[0].value;
      pqPoll(t, "h", "do_poll", { output: [`poll -> ${top}`] });
    } else {
      const v = p.size ? String(p.items[0].value) : "null";
      if (p.size) t.state("h", 0, "done");
      t.emit({ line: "do_peek", tag: "RESULT", say: p.size ? `peek() reads the root without removing it: ${v}. println prints “peek -> ${v}”.` : "The queue is empty, so peek() returns null. println prints “peek -> null”.", output: [`peek -> ${v}`] });
    }
  });
  t.clearStates("h");
  t.loops = [];
  const text = `queue: [${t.values("h").join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println(pq) prints the internal array in heap order: “${text}”. Only the first value (the smallest) is guaranteed to be in place; the rest is NOT sorted.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<Cmd[]> {
  const r = parseCommands(raw, { offer: 1, poll: 0, peek: 0 }, { maxLen: 12, example: "offer 5, offer 3, poll", lo: -99, hi: 99 });
  if (!r.ok) return r;
  const ref = reference(r.value);
  return ref.error ? { ok: false, error: ref.error } : r;
}

export const priorityQueue: Lesson<Cmd[]> = {
  slug: "priorityqueue",
  title: "PriorityQueue",
  category: "Heaps",
  difficulty: "Medium",
  intro:
    "java.util.PriorityQueue is Java's ready-made heap. offer adds an element, poll removes and returns the smallest, peek returns it without removing. You never see the array, but inside, every offer is a sift-up and every poll is a sift-down: O(log n) each. Use it whenever you repeatedly need “the smallest (or most urgent) item next”.",
  notice:
    "All the moves of one call happen on a single Java line, so follow the explanation and the swaps in the tree and the array: offer climbs from the new leaf, poll takes the root and lets the last value sink. Printing the queue shows the internal array, which is NOT sorted; to get sorted output you must keep polling.",
  complexity: {
    time: "offer, poll O(log n); peek O(1)",
    space: "O(n)",
    why: "The heap is a complete binary tree, so its height is about log₂ n. offer and poll move one value along a single root-to-leaf path with constant work per level. peek just reads index 0. For a max-first queue, pass Collections.reverseOrder() to the constructor.",
  },
  java,
  pseudocode,
  defaultInput: "offer 5, offer 3, offer 8, offer 1, poll, peek, offer 2, poll",
  inputHint: "commands: offer 5, poll, peek",
  presets: [
    { label: "Offer and poll", input: "offer 5, offer 3, offer 8, offer 1, poll, peek, offer 2, poll" },
    { label: "Heap sort by polling", input: "offer 7, offer 2, offer 9, offer 4, poll, poll, poll, poll" },
    { label: "Duplicates", input: "offer 4, offer 4, offer 2, offer 2, poll, poll, peek" },
    { label: "Empty queue", input: "poll, peek, offer 6, poll, poll" },
  ],
  parseInput: parse,
  trace,
};

export default priorityQueue;
