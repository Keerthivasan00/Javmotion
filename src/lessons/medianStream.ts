import { HeapTracer, PQSim } from "../engine/heapTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step, Strip } from "../engine/types";
import { pqOffer, pqPoll } from "./heapKit";

const MAX_LEN = 8;

const java: CodeLines = [
  ["import", "import java.util.Collections;"],
  ["import2", "import java.util.PriorityQueue;"],
  ["blank0", ""],
  ["class", "public class MedianStream {"],
  ["main", "    public static void main(String[] args) {"],
  ["stream", "        int[] stream = {5, 15, 1, 3, 8, 7}; // the input box replaces these values"],
  ["lo", "        PriorityQueue<Integer> lo = new PriorityQueue<>(Collections.reverseOrder()); // max-heap: the smaller half"],
  ["hi", "        PriorityQueue<Integer> hi = new PriorityQueue<>();                           // min-heap: the larger half"],
  ["for", "        for (int x : stream) {"],
  ["if_lo", "            if (lo.isEmpty() || x <= lo.peek()) {"],
  ["add_lo", "                lo.offer(x);"],
  ["else_hi", "            } else {"],
  ["add_hi", "                hi.offer(x);"],
  ["endif", "            }"],
  ["if_big", "            if (lo.size() > hi.size() + 1) {"],
  ["mv_hi", "                hi.offer(lo.poll());"],
  ["if_small", "            } else if (hi.size() > lo.size()) {"],
  ["mv_lo", "                lo.offer(hi.poll());"],
  ["endbal", "            }"],
  ["median", "            double median = lo.size() > hi.size() ? lo.peek() : (lo.peek() + hi.peek()) / 2.0;"],
  ["print", "            System.out.println(\"after \" + x + \": median = \" + median);"],
  ["endfor", "        }"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["stream", "  SET stream TO the input numbers"],
  ["lo", "  CREATE lo, a max-heap for the smaller half"],
  ["hi", "  CREATE hi, a min-heap for the larger half"],
  ["for", "  REPEAT for each number x of the stream"],
  ["if_lo", "    IF lo is empty or x is not above lo's top THEN"],
  ["add_lo", "      ADD x to lo"],
  ["else_hi", "    ELSE"],
  ["add_hi", "      ADD x to hi"],
  ["if_big", "    IF lo has 2 or more numbers than hi THEN"],
  ["mv_hi", "      MOVE lo's top over to hi"],
  ["if_small", "    ELSE IF hi has more numbers than lo THEN"],
  ["mv_lo", "      MOVE hi's top over to lo"],
  ["median", "    SET median TO lo's top, or the average of both tops"],
  ["print", "    PRINT the median"],
];

/** Java's Double.toString for the whole / half numbers that occur here. */
export const javaDouble = (x: number): string => (Number.isInteger(x) ? `${x}.0` : String(x));

export function reference(stream: number[]): { out: string[] } {
  const lo = new PQSim((a, b) => b - a);
  const hi = new PQSim();
  const out: string[] = [];
  for (const x of stream) {
    if (lo.size === 0 || x <= lo.peek()!) lo.offer(x);
    else hi.offer(x);
    if (lo.size > hi.size + 1) hi.offer(lo.poll()!);
    else if (hi.size > lo.size) lo.offer(hi.poll()!);
    const m = lo.size > hi.size ? lo.peek()! : (lo.peek()! + hi.peek()!) / 2;
    out.push(`after ${x}: median = ${javaDouble(m)}`);
  }
  return { out };
}

export function trace(stream: number[]): Step[] {
  const t = new HeapTracer();
  t.addPart("lo", "lo: max-heap (smaller half)", []);
  t.addPart("hi", "hi: min-heap (larger half)", []);
  const lo = t.part("lo");
  const hi = t.part("hi");
  const strip: Strip = { label: "stream", cells: stream.map((value) => ({ value })), pointers: {} };
  t.strips = [strip];
  t.emit({ line: "stream", tag: "CONCEPT", say: `Numbers arrive one at a time: [${stream.join(", ")}]. After each one we must report the median (the middle value) quickly, without re-sorting everything.` });
  t.emit({ line: "lo", tag: "CONCEPT", say: "lo is a MAX-heap that holds the smaller half of the numbers seen so far. Its root is the largest of the small ones." });
  t.emit({ line: "hi", tag: "CONCEPT", say: "hi is a MIN-heap that holds the larger half. Its root is the smallest of the big ones. The two roots sit right next to the middle, so the median is always at one or both of them." });
  const n = stream.length;
  const sizes = () => {
    t.vars.lo = lo.size;
    t.vars.hi = hi.size;
  };
  sizes();
  for (let i = 0; i <= n; i++) {
    const go = i < n;
    t.loops = [{ id: "for-x", label: "for x in stream", iteration: go ? i + 1 : n, total: n, vars: { x: go ? stream[i] : "–" }, finished: !go }];
    strip.cells.forEach((c) => delete c.state);
    delete strip.pointers.i;
    t.clearStates();
    if (go) {
      t.vars.x = stream[i];
      strip.pointers.i = i;
      strip.cells[i].state = "active";
    } else delete t.vars.x;
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `x = ${stream[i]}: a new number arrives.` : "The stream has ended, so the loop ends." });
    if (!go) break;
    const x = stream[i];
    const base = t.loops.slice();
    const goLo = lo.size === 0 || x <= lo.items[0].value;
    t.emit({ line: "if_lo", tag: "COMPARE", say: lo.size === 0 ? `lo.isEmpty() → true: nothing is in lo yet, so ${x} starts the lower half.` : `lo.isEmpty() is false; x <= lo.peek() → ${x} <= ${lo.items[0].value} is ${goLo}. ${goLo ? "x is not above the top of the lower half, so it belongs to the lower half." : "x is above the lower half, so it belongs to the upper half."}` });
    if (goLo) {
      pqOffer(t, "lo", x, "add_lo", { max: true, name: "lo" });
    } else {
      t.emit({ line: "else_hi", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      pqOffer(t, "hi", x, "add_hi", { name: "hi" });
    }
    sizes();
    const tooBig = lo.size > hi.size + 1;
    t.emit({ line: "if_big", tag: "COMPARE", say: `lo.size() > hi.size() + 1 → ${lo.size} > ${hi.size} + 1 is ${tooBig}. ${tooBig ? "The lower half has two more numbers than the upper half: rebalance by moving its largest across." : "The halves are balanced so far."}` });
    if (tooBig) {
      const v = pqPoll(t, "lo", "mv_hi", { max: true, name: "lo" });
      pqOffer(t, "hi", v, "mv_hi", { name: "hi" });
      sizes();
    } else {
      const tooSmall = hi.size > lo.size;
      t.emit({ line: "if_small", tag: "COMPARE", say: `hi.size() > lo.size() → ${hi.size} > ${lo.size} is ${tooSmall}. ${tooSmall ? "The upper half is bigger than the lower half: move its smallest across." : "Both halves have the right sizes (lo has the same count or one more)."}` });
      if (tooSmall) {
        const v = pqPoll(t, "hi", "mv_lo", { name: "hi" });
        pqOffer(t, "lo", v, "mv_lo", { max: true, name: "lo" });
        sizes();
      }
    }
    t.loops = base;
    t.clearStates();
    const odd = lo.size > hi.size;
    const m = odd ? lo.items[0].value : (lo.items[0].value + hi.items[0].value) / 2;
    t.vars.median = javaDouble(m);
    t.state("lo", 0, "done");
    if (!odd) t.state("hi", 0, "done");
    t.emit({
      line: "median",
      tag: "RESULT",
      say: odd ? `lo has more numbers than hi, so the middle number is the top of lo: median = ${lo.items[0].value}.` : `Both halves are equally big, so the median is the average of the two tops: (${lo.items[0].value} + ${hi.items[0].value}) / 2.0 = ${javaDouble(m)}.`,
    });
    const text = `after ${x}: median = ${javaDouble(m)}`;
    t.emit({ line: "print", tag: "RESULT", say: `println prints “${text}”.`, output: [text] });
    delete t.vars.median;
  }
  t.loops = [];
  strip.cells.forEach((c) => delete c.state);
  return t.steps;
}

export const medianStream: Lesson<number[]> = {
  slug: "median-of-stream",
  title: "Median of Stream",
  category: "Heaps",
  difficulty: "Hard",
  intro:
    "The median of a growing list is its middle value. Re-sorting after every new number is too slow. The trick: split the numbers into a smaller half and a larger half, and keep each half in a heap, the lower half in a MAX-heap (lo) and the upper half in a MIN-heap (hi). The two roots are the numbers next to the middle, so the median is read in O(1), and each new number costs only O(log n).",
  notice:
    "Two rules keep it correct: every number in lo is ≤ every number in hi (so a new x goes left or right by comparing with lo's top), and lo has the same number of elements as hi, or one more. After each insert, at most one number is moved across to restore the sizes. With an odd count the median is the top of lo; with an even count it is the average of both tops.",
  complexity: {
    time: "O(log n) per number, O(1) for the median",
    space: "O(n)",
    why: "Each new number does one offer (O(log n)) and at most one poll plus one offer to rebalance (O(log n) each). Reading the median only looks at the two roots. All numbers must be stored, so memory is O(n).",
  },
  java,
  pseudocode,
  defaultInput: "5, 15, 1, 3, 8, 7",
  inputHint: "numbers arriving one by one: 5, 15, 1, 3, 8, 7",
  presets: [
    { label: "Mixed stream", input: "5, 15, 1, 3, 8, 7" },
    { label: "Ascending", input: "1, 2, 3, 4, 5, 6" },
    { label: "Descending", input: "9, 8, 7, 6, 5, 4" },
    { label: "Duplicates", input: "4, 4, 4, 2, 2" },
  ],
  parseInput: (raw) => parseIntList(raw, MAX_LEN),
  trace,
};

export default medianStream;
