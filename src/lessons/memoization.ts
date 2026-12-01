import { CallTracer } from "../engine/callTracer";
import { parseOneInt } from "../engine/parse";
import type { CellState, CodeLines, Lesson, Step } from "../engine/types";
import { strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class Memoization {"],
  ["memo", "    static int[] memo;"],
  ["calls", "    static int calls = 0;"],
  ["blank1", ""],
  ["decl", "    static int fib(int n) {"],
  ["count", "        calls++;"],
  ["base", "        if (n <= 1) {"],
  ["rbase", "            return n;"],
  ["endbase", "        }"],
  ["hitq", "        if (memo[n] != -1) {"],
  ["hit", "            return memo[n];"],
  ["endhit", "        }"],
  ["c1", "        int a = fib(n - 1);"],
  ["c2", "        int b = fib(n - 2);"],
  ["store", "        memo[n] = a + b;"],
  ["ret", "        return memo[n];"],
  ["end", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["ndecl", "        int n = 6; // the input box replaces this value"],
  ["alloc", "        memo = new int[n + 1];"],
  ["fill", "        Arrays.fill(memo, -1);"],
  ["run", "        int r = fib(n);"],
  ["p1", "        System.out.println(\"fib(\" + n + \") = \" + r);"],
  ["p2", "        System.out.println(\"calls = \" + calls);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["memo", "DECLARE memo: the cache of answers already computed"],
  ["calls", "SET calls TO 0"],
  ["decl", "FUNCTION fib(n)"],
  ["count", "  ADD 1 TO calls"],
  ["base", "  IF n is 1 or less THEN"],
  ["rbase", "    RETURN n"],
  ["hitq", "  IF memo already has an answer for n THEN"],
  ["hit", "    RETURN the cached answer   (cache hit: no recursion)"],
  ["c1", "  SET a TO fib(n − 1)"],
  ["c2", "  SET b TO fib(n − 2)"],
  ["store", "  SAVE a + b in memo[n]"],
  ["ret", "  RETURN memo[n]"],
  ["main", "MAIN"],
  ["ndecl", "  SET n TO the input"],
  ["alloc", "  CREATE memo with n + 1 slots"],
  ["fill", "  FILL memo with −1 (meaning: not computed yet)"],
  ["run", "  SET r TO fib(n)"],
  ["p1", "  PRINT r"],
  ["p2", "  PRINT calls"],
];

export function reference(n: number): { value: number; calls: number } {
  const memo: number[] = Array(n + 1).fill(-1);
  let calls = 0;
  const fib = (k: number): number => {
    calls++;
    if (k <= 1) return k;
    if (memo[k] !== -1) return memo[k];
    const a = fib(k - 1);
    const b = fib(k - 2);
    memo[k] = a + b;
    return memo[k];
  };
  return { value: fib(n), calls };
}

export function trace(n: number): Step[] {
  const t = new CallTracer();
  const memo: number[] = Array(n + 1).fill(-1);
  let calls = 0;
  let hitSlot: number | undefined;
  let stored: number | undefined;
  const show = () => {
    const f = t.frames.length ? t.top.vars.find(([k]) => k === "n")?.[1] : undefined;
    const states: Record<number, CellState> = {};
    memo.forEach((v, k) => (states[k] = v === -1 ? "ruled" : "done"));
    if (hitSlot !== undefined) states[hitSlot] = "active";
    if (stored !== undefined) states[stored] = "active";
    t.strips = [strip("memo", memo, states, typeof f === "number" && f <= n ? { n: f } : {})];
    t.statics.calls = calls;
  };
  const emit: CallTracer["emit"] = (s) => (show(), t.emit(s));

  function fib(k: number): number {
    calls++;
    emit({ line: "count", tag: "UPDATE", say: `calls++ → ${calls}. Every call is counted, including the ones answered from the cache.` });
    const base = k <= 1;
    emit({ line: "base", tag: "COMPARE", say: base ? `n <= 1? ${k} <= 1 → true: base case.` : `n <= 1? ${k} <= 1 → false.` });
    if (base) {
      t.ret(k);
      emit({ line: "rbase", tag: "RESULT", say: `return ${k}. Base cases never touch the cache.` });
      return k;
    }
    const cached = memo[k] !== -1;
    if (cached) hitSlot = k;
    emit({ line: "hitq", tag: "COMPARE", say: cached ? `memo[${k}] != -1? memo[${k}] = ${memo[k]} → true: this question was answered before. CACHE HIT.` : `memo[${k}] != -1? memo[${k}] = -1 → false: not computed yet, so compute it the slow way (once).` });
    if (cached) {
      t.ret(memo[k], true);
      emit({ line: "hit", tag: "RESULT", say: `return memo[${k}] → ${memo[k]} immediately. The whole subtree below fib(${k}) is skipped: no recursion at all.` });
      hitSlot = undefined;
      return memo[k];
    }
    t.call("fib", [["n", k - 1]]);
    emit({ line: "c1", tag: "LOOP", say: `Compute fib(${k - 1}) first.` });
    const a = fib(k - 1);
    t.pop();
    t.set("a", a);
    emit({ line: "c1", tag: "UPDATE", say: `fib(${k - 1}) returned ${a}: a = ${a}.` });
    t.call("fib", [["n", k - 2]]);
    emit({ line: "c2", tag: "LOOP", say: `Now fib(${k - 2}). It was usually computed already while solving fib(${k - 1}), so this call is often a cache hit.` });
    const b = fib(k - 2);
    t.pop();
    t.set("b", b);
    emit({ line: "c2", tag: "UPDATE", say: `fib(${k - 2}) returned ${b}: b = ${b}.` });
    memo[k] = a + b;
    stored = k;
    emit({ line: "store", tag: "UPDATE", say: `memo[${k}] = ${a} + ${b} = ${a + b}. Saved: the next time fib(${k}) is asked, the answer is ready.` });
    stored = undefined;
    t.ret(memo[k]);
    emit({ line: "ret", tag: "RESULT", say: `return memo[${k}] → ${memo[k]}.` });
    return memo[k];
  }

  t.call("main", [], { noTree: true });
  t.set("n", n);
  emit({ line: "ndecl", tag: "CONCEPT", say: `Memoization = recursion + a cache. Plain fib(${n}) recomputes the same small values over and over; here every answer is stored the first time it is computed and reused afterwards.` });
  emit({ line: "alloc", tag: "UPDATE", say: `memo = new int[${n + 1}]: one slot per possible argument n = 0..${n}.` });
  emit({ line: "fill", tag: "UPDATE", say: "Arrays.fill(memo, -1): −1 means “no answer stored yet” (faint cells)." });
  t.call("fib", [["n", n]]);
  emit({ line: "run", tag: "LOOP", say: `main calls fib(${n}).` });
  const r = fib(n);
  t.pop();
  t.set("r", r);
  emit({ line: "run", tag: "UPDATE", say: `fib(${n}) returned ${r}: r = ${r}.` });
  emit({ line: "p1", tag: "RESULT", say: `Prints fib(${n}) = ${r}.`, output: [`fib(${n}) = ${r}`] });
  emit({ line: "p2", tag: "RESULT", say: `Prints calls = ${calls}. Without the cache fib(${n}) would need ${noMemoCalls(n)} calls; with it only ${calls}: about 2n.`, output: [`calls = ${calls}`] });
  return t.steps;
}

const noMemoCalls = (n: number): number => (n <= 1 ? 1 : 1 + noMemoCalls(n - 1) + noMemoCalls(n - 2));

export const memoization: Lesson<number> = {
  slug: "memoization",
  title: "Memoization",
  category: "Dynamic Programming",
  difficulty: "Medium",
  intro:
    "Memoization is recursion with a notebook. The first time a subproblem is solved its answer is written in a cache; every later request for the same subproblem is answered straight from the cache. That turns the exponential Fibonacci recursion into a linear number of calls.",
  notice:
    "In the recursion tree, dashed blue nodes are cache hits: they return at once and have no children, which is why the tree stays thin. In the memo row faint cells are −1 (not computed) and green cells hold saved answers; a blue cell is the one being read or written right now.",
  complexity: {
    time: "O(n)",
    space: "O(n)",
    why: "Each fib(k) is computed (the slow way) only once and then stored, so there are about 2n calls instead of about 2ⁿ. The memo array and the recursion stack both take O(n) space.",
  },
  java,
  pseudocode,
  defaultInput: "6",
  inputHint: "n (0–8), e.g. 6",
  presets: [
    { label: "fib(6)", input: "6" },
    { label: "fib(8) (bigger tree)", input: "8" },
    { label: "fib(3)", input: "3" },
    { label: "fib(1) (base case)", input: "1" },
  ],
  parseInput: (raw) => parseOneInt(raw, "n", 0, 8),
  trace,
};

export default memoization;
