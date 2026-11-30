import { HashTracer, statsText } from "../engine/hashTracer";
import { parseSearchInput, type SearchInput } from "../engine/parse";
import type { CodeLines, Lesson, Step, Strip } from "../engine/types";
import { calcSpread, spreadIndex, walkChain } from "./hashKit";

const CAP = 8;

const java: CodeLines = [
  ["import", "import java.util.HashMap;"],
  ["import2", "import java.util.Map;"],
  ["blank0", ""],
  ["class", "public class TwoSum {"],
  ["main", "    public static void main(String[] args) {"],
  ["nums", "        int[] nums = {2, 7, 11, 15}; // the input box replaces these values"],
  ["target", "        int target = 9;"],
  ["decl", "        Map<Integer, Integer> seen = new HashMap<>(8); // value -> index"],
  ["for", "        for (int i = 0; i < nums.length; i++) {"],
  ["need", "            int need = target - nums[i];"],
  ["if", "            if (seen.containsKey(need)) {"],
  ["found", "                System.out.println(\"pair found: indices \" + seen.get(need) + \" and \" + i);"],
  ["ret", "                return;"],
  ["endif", "            }"],
  ["put", "            seen.put(nums[i], i);"],
  ["endfor", "        }"],
  ["none", "        System.out.println(\"no pair found\");"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["nums", "  SET nums TO the input numbers"],
  ["target", "  SET target TO the wanted sum"],
  ["decl", "  CREATE an empty map seen (value → index)"],
  ["for", "  REPEAT for each index i of nums"],
  ["need", "    SET need TO target − nums[i]"],
  ["if", "    IF seen contains need THEN"],
  ["found", "      PRINT the stored index of need and i"],
  ["ret", "      STOP"],
  ["put", "    STORE nums[i] → i in seen"],
  ["none", "  PRINT that no pair exists"],
];

export function reference(input: SearchInput): { out: string[]; pair?: [number, number] } {
  const seen = new Map<number, number>();
  for (let i = 0; i < input.arr.length; i++) {
    const need = input.target - input.arr[i];
    if (seen.has(need)) return { out: [`pair found: indices ${seen.get(need)} and ${i}`], pair: [seen.get(need)!, i] };
    seen.set(input.arr[i], i);
  }
  return { out: ["no pair found"] };
}

export function trace({ arr, target }: SearchInput): Step[] {
  const t = new HashTracer();
  t.addTable("t", "seen (8 buckets): value → index", CAP);
  const tb = t.table("t");
  const n = arr.length;
  const strip: Strip = { label: "nums", cells: arr.map((value) => ({ value })), pointers: {} };
  t.strips = [strip];
  let size = 0;
  const stats = () => (t.stats = statsText(size, CAP));
  stats();
  t.emit({ line: "nums", tag: "CONCEPT", say: `main creates the array nums = [${arr.join(", ")}].` });
  t.vars.target = target;
  t.emit({ line: "target", tag: "CONCEPT", say: `We look for two different positions whose numbers add up to ${target}.` });
  t.emit({ line: "decl", tag: "CONCEPT", say: "seen is a HashMap: it remembers every number we have passed, with its index. Asking “have I seen this number?” takes O(1), so we never need a second loop." });

  for (let i = 0; i <= n; i++) {
    const go = i < n;
    t.loops = [{ id: "for-i", label: "for i", iteration: go ? i + 1 : n, total: n, vars: { i: go ? i : "–" }, finished: !go }];
    strip.cells.forEach((c) => delete c.state);
    delete strip.pointers.i;
    if (go) {
      t.vars.i = i;
      strip.pointers.i = i;
      strip.cells[i].state = "active";
    } else delete t.vars.i;
    t.clearMarks();
    t.calc = undefined;
    delete t.vars.need;
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? (i === 0 ? `i = 0: look at nums[0] = ${arr[0]}.` : `i = ${i}: look at nums[${i}] = ${arr[i]}.`) : "i < nums.length is false: every number has been checked." });
    if (!go) break;
    const need = target - arr[i];
    t.vars.need = need;
    t.emit({ line: "need", tag: "UPDATE", say: `need = ${target} - ${arr[i]} = ${need}. If ${need} appeared earlier, then ${need} + ${arr[i]} = ${target}.` });
    const bi = spreadIndex(need, CAP);
    t.calc = calcSpread(String(need), need, CAP);
    tb.marks[bi] = "active";
    t.emit({ line: "if", tag: "CONCEPT", say: `containsKey(${need}) hashes ${need}: bucket ${bi}. Only that bucket is searched.` });
    const hit = walkChain(t, "t", bi, "if", String(need), (e) => e.key === String(need));
    for (const e of tb.buckets[bi]) delete e.state;
    if (hit) {
      hit.state = "done";
      tb.marks[bi] = "done";
      const j = Number(hit.value);
      strip.cells[j].state = "done";
      t.emit({ line: "if", tag: "RESULT", say: `containsKey(${need}) → true: ${need} was seen at index ${j}.` });
      const text = `pair found: indices ${j} and ${i}`;
      t.emit({ line: "found", tag: "RESULT", say: `seen.get(${need}) returns ${j}. So nums[${j}] + nums[${i}] = ${arr[j]} + ${arr[i]} = ${target}. println prints “${text}”.`, output: [text] });
      t.loops = t.loops.map((l) => ({ ...l, finished: true }));
      t.emit({ line: "ret", tag: "RESULT", say: "return ends main: the answer was found after looking at each number only once." });
      return t.steps;
    }
    t.emit({ line: "if", tag: "COMPARE", say: `containsKey(${need}) → false: ${need} has not been seen, so nums[${i}] has no partner yet.` });
    // seen.put(nums[i], i)
    t.clearMarks();
    const key = String(arr[i]);
    const pi = spreadIndex(arr[i], CAP);
    t.calc = calcSpread(key, arr[i], CAP);
    tb.marks[pi] = "active";
    const old = tb.buckets[pi].find((e) => e.key === key);
    if (old) {
      old.value = i;
      old.state = "done";
      t.emit({ line: "put", tag: "UPDATE", say: `put(${key}, ${i}): bucket ${pi} already holds the key ${key}, so its index is replaced by ${i}.`, ops: [{ t: "set", target: { id: old.id }, old: undefined, value: i }] });
    } else {
      const e = t.add("t", pi, key, i);
      e.state = "done";
      size++;
      stats();
      t.emit({ line: "put", tag: "UPDATE", say: `put(${key}, ${i}): bucket ${pi} gets a new entry ${key} → ${i}, so ${key} can be found later.`, ops: [{ t: "highlight", target: { id: e.id } }] });
    }
    t.clearMarks();
  }
  t.loops = t.loops.map((l) => ({ ...l, finished: true }));
  strip.cells.forEach((c) => delete c.state);
  t.emit({ line: "none", tag: "RESULT", say: "The loop ended without a match, so no two numbers add up to the target. println prints “no pair found”.", output: ["no pair found"] });
  return t.steps;
}

export const twoSum: Lesson<SearchInput> = {
  slug: "two-sum",
  title: "Two Sum",
  category: "Hashing",
  difficulty: "Easy",
  intro:
    "Given numbers and a target, find two different positions whose numbers add up to the target. Checking every pair takes O(n²). With a HashMap we walk the array once: for each number we ask “has the number I need (target − current) appeared before?”. If yes we are done; if not, we remember this number and its index.",
  notice:
    "For every index the question is a single hash lookup: the banner shows which bucket is searched, and only that bucket is looked at. The map is filled AFTER the check, so a number can never pair with itself. The answer appears the moment the second number of the pair is reached.",
  complexity: {
    time: "O(n)",
    space: "O(n)",
    why: "The loop runs at most n times and each containsKey / put is O(1) on average. We pay for the speed with memory: the map may end up holding all n numbers.",
  },
  java,
  pseudocode,
  defaultInput: "2, 7, 11, 15 | 9",
  inputHint: "numbers | target, e.g. 2, 7, 11, 15 | 9",
  presets: [
    { label: "Classic", input: "2, 7, 11, 15 | 9" },
    { label: "Pair in the middle", input: "3, 2, 4, 8 | 6" },
    { label: "Negative numbers", input: "-3, 4, 3, 90 | 0" },
    { label: "No pair", input: "1, 2, 3, 5 | 20" },
  ],
  parseInput: (raw) => parseSearchInput(raw, { maxLen: 6 }),
  trace,
};

export default twoSum;
