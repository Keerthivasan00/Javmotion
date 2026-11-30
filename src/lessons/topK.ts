import { HeapTracer, PQSim } from "../engine/heapTracer";
import { parseSearchInput, type SearchInput } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step, Strip } from "../engine/types";
import { pqOffer, pqPoll } from "./heapKit";

const java: CodeLines = [
  ["import", "import java.util.PriorityQueue;"],
  ["blank0", ""],
  ["class", "public class TopK {"],
  ["main", "    public static void main(String[] args) {"],
  ["nums", "        int[] nums = {4, 9, 2, 7, 5, 8, 1}; // the input box replaces these values"],
  ["kk", "        int k = 3; // ...and this"],
  ["decl", "        PriorityQueue<Integer> pq = new PriorityQueue<>(); // min-heap holding the k largest so far"],
  ["for", "        for (int x : nums) {"],
  ["offer", "            pq.offer(x);"],
  ["if", "            if (pq.size() > k) {"],
  ["poll", "                pq.poll();"],
  ["endif", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"top \" + k + \": \" + pq);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["nums", "  SET nums TO the input numbers"],
  ["kk", "  SET k TO how many large numbers we want"],
  ["decl", "  CREATE an empty min-heap pq"],
  ["for", "  REPEAT for each number x in nums"],
  ["offer", "    ADD x to pq"],
  ["if", "    IF pq holds more than k numbers THEN"],
  ["poll", "      REMOVE the smallest number from pq"],
  ["print", "  PRINT pq (the k largest numbers)"],
];

export function reference({ arr, target: k }: SearchInput): { out: string[]; heap: number[]; top: number[] } {
  const pq = new PQSim();
  for (const x of arr) {
    pq.offer(x);
    if (pq.size > k) pq.poll();
  }
  return { out: [`top ${k}: ${pq}`], heap: pq.a, top: [...pq.a].sort((a, b) => b - a) };
}

export function trace({ arr, target: k }: SearchInput): Step[] {
  const t = new HeapTracer();
  t.addPart("h", `min-heap (holds at most k = ${k})`, []);
  const p = t.part("h");
  const strip: Strip = { label: "nums", cells: arr.map((value) => ({ value })), pointers: {} };
  t.strips = [strip];
  t.emit({ line: "nums", tag: "CONCEPT", say: `nums = [${arr.join(", ")}]. We want the ${k} largest numbers without sorting everything.` });
  t.vars.k = k;
  t.emit({ line: "kk", tag: "CONCEPT", say: `k = ${k}. Idea: keep a MIN-heap that never holds more than ${k} numbers. Its root is the smallest of the ${k} best so far, so it is the first one to throw away when a better number arrives.` });
  t.emit({ line: "decl", tag: "CONCEPT", say: "pq is an empty min-heap." });
  const n = arr.length;
  for (let i = 0; i <= n; i++) {
    const go = i < n;
    t.loops = [{ id: "for-x", label: "for x in nums", iteration: go ? i + 1 : n, total: n, vars: { x: go ? arr[i] : "–" }, finished: !go }];
    strip.cells.forEach((c) => delete c.state);
    delete strip.pointers.i;
    t.clearStates("h");
    if (go) {
      t.vars.x = arr[i];
      strip.pointers.i = i;
      strip.cells[i].state = "active";
    } else delete t.vars.x;
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `x = ${arr[i]}: the next number.` : "No numbers are left, so the loop ends." });
    if (!go) break;
    const x = arr[i];
    pqOffer(t, "h", x, "offer", { name: "pq" });
    t.vars.size = p.size;
    const over = p.size > k;
    t.emit({ line: "if", tag: "COMPARE", say: `pq.size() > k → ${p.size} > ${k} is ${over}. ${over ? `The heap holds one number too many: the smallest must go.` : "There is still room, so nothing is thrown away."}` });
    if (over) {
      pqPoll(t, "h", "poll", { name: "pq" });
      t.vars.size = p.size;
    }
    t.clearStates("h");
  }
  delete t.vars.size;
  t.loops = [];
  strip.cells.forEach((c) => delete c.state);
  delete strip.pointers.i;
  const text = `top ${k}: [${t.values("h").join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${text}”: the ${k} largest numbers (in heap order, not sorted). The smallest of them is the root.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<SearchInput> {
  const r = parseSearchInput(raw, { maxLen: 9 });
  if (!r.ok) return { ok: false, error: r.error.replace("the target", "k").replace("array, then “|”, then the target", "numbers, then “|”, then k") };
  if (r.value.target < 1 || r.value.target > r.value.arr.length) return { ok: false, error: `k must be between 1 and the number of values (${r.value.arr.length}).` };
  if (r.value.target > 5) return { ok: false, error: "Use k up to 5 to keep the picture readable." };
  return r;
}

export const topK: Lesson<SearchInput> = {
  slug: "top-k",
  title: "Top-K",
  category: "Heaps",
  difficulty: "Medium",
  intro:
    "How do you find the k largest numbers of a long list without sorting all of it? Keep a min-heap of size k. Every new number is offered to the heap; if the heap then holds more than k numbers, the smallest (the root) is removed. After the last number, the heap contains exactly the k largest values. The same trick finds the k most frequent words, the k closest points, and so on.",
  notice:
    "The root of the min-heap is the “weakest” of the k winners: any number smaller than it can never make it. Look at what poll throws away each time: always the smallest of the k+1 numbers in the heap. The heap never grows beyond k+1, so memory stays tiny however long the input is.",
  complexity: {
    time: "O(n log k)",
    space: "O(k)",
    why: "Every one of the n numbers costs one offer and at most one poll on a heap of at most k + 1 elements, each O(log k). Sorting everything would cost O(n log n) time and O(n) memory; here the heap only ever stores k numbers.",
  },
  java,
  pseudocode,
  defaultInput: "4, 9, 2, 7, 5, 8, 1 | 3",
  inputHint: "numbers | k, e.g. 4, 9, 2, 7, 5, 8, 1 | 3",
  presets: [
    { label: "Top 3", input: "4, 9, 2, 7, 5, 8, 1 | 3" },
    { label: "Top 1 (the maximum)", input: "3, 8, 1, 9, 4 | 1" },
    { label: "k equals n", input: "6, 2, 9 | 3" },
    { label: "Ascending input", input: "1, 2, 3, 4, 5, 6, 7 | 2" },
  ],
  parseInput: parse,
  trace,
};

export default topK;
