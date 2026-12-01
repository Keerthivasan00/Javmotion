import { CallTracer } from "../engine/callTracer";
import { parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class Recursion {"],
  ["fdecl", "    static int fact(int n) {"],
  ["fif", "        if (n <= 1) {"],
  ["fbase", "            return 1;"],
  ["fendif", "        }"],
  ["fcall", "        int sub = fact(n - 1);"],
  ["fret", "        return n * sub;"],
  ["fend", "    }"],
  ["gdecl", "    static int fib(int n) {"],
  ["gif", "        if (n <= 1) {"],
  ["gbase", "            return n;"],
  ["gendif", "        }"],
  ["gcall1", "        int a = fib(n - 1);"],
  ["gcall2", "        int b = fib(n - 2);"],
  ["gret", "        return a + b;"],
  ["gend", "    }"],
  ["main", "    public static void main(String[] args) {"],
  ["ndecl", "        int n = 4; // the input box replaces these values"],
  ["mdecl", "        int m = 5;"],
  ["mfact", "        int f = fact(n);"],
  ["pfact", "        System.out.println(\"fact(\" + n + \") = \" + f);"],
  ["mfib", "        int g = fib(m);"],
  ["pfib", "        System.out.println(\"fib(\" + m + \") = \" + g);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["fdecl", "FUNCTION fact(n)"],
  ["fif", "  IF n is 1 or less THEN"],
  ["fbase", "    RETURN 1   (base case: stop recursing)"],
  ["fcall", "  SET sub TO fact(n − 1)   (smaller problem)"],
  ["fret", "  RETURN n × sub"],
  ["gdecl", "FUNCTION fib(n)"],
  ["gif", "  IF n is 1 or less THEN"],
  ["gbase", "    RETURN n   (base cases: fib(0) = 0, fib(1) = 1)"],
  ["gcall1", "  SET a TO fib(n − 1)"],
  ["gcall2", "  SET b TO fib(n − 2)"],
  ["gret", "  RETURN a + b"],
  ["main", "MAIN"],
  ["ndecl", "  SET n TO the first input"],
  ["mdecl", "  SET m TO the second input"],
  ["mfact", "  SET f TO fact(n)"],
  ["pfact", "  PRINT f"],
  ["mfib", "  SET g TO fib(m)"],
  ["pfib", "  PRINT g"],
];

export const refFact = (n: number): number => (n <= 1 ? 1 : n * refFact(n - 1));
export const refFib = (n: number): number => (n <= 1 ? n : refFib(n - 1) + refFib(n - 2));

type Input = { n: number; m: number };

export function trace({ n, m }: Input): Step[] {
  const t = new CallTracer();

  /** Runs the frame that is already on top of the stack (the caller pushed it and showed the call step). */
  function fact(k: number): number {
    const base = k <= 1;
    t.emit({ line: "fif", tag: "COMPARE", say: base ? `Is n <= 1? ${k} <= 1 → true. This is the base case: the answer is known without recursing.` : `Is n <= 1? ${k} <= 1 → false. Not the base case, so the problem must be made smaller.` });
    if (base) {
      t.ret(1);
      t.emit({ line: "fbase", tag: "RESULT", say: "return 1: the base case ends the chain. This frame is done and will hand 1 back to its caller." });
      return 1;
    }
    t.call("fact", [["n", k - 1]]);
    t.emit({ line: "fcall", tag: "LOOP", say: `fact(${k}) calls fact(${k - 1}) and waits. A new frame is pushed; the current one stays on the stack with n = ${k} remembered.` });
    const sub = fact(k - 1);
    t.pop();
    t.set("sub", sub);
    t.emit({ line: "fcall", tag: "UPDATE", say: `fact(${k - 1}) returned ${sub}. Its frame is popped and the value travels back: sub = ${sub}. We are back in fact(${k}) with n = ${k}.` });
    const res = k * sub;
    t.ret(res);
    t.emit({ line: "fret", tag: "RESULT", say: `return n * sub → ${k} * ${sub} = ${res}. This frame is done and hands ${res} to its caller.` });
    return res;
  }

  function fib(k: number): number {
    const base = k <= 1;
    t.emit({ line: "gif", tag: "COMPARE", say: base ? `Is n <= 1? ${k} <= 1 → true: base case.` : `Is n <= 1? ${k} <= 1 → false: split into two smaller problems.` });
    if (base) {
      t.ret(k);
      t.emit({ line: "gbase", tag: "RESULT", say: `return n → ${k}. fib(0) = 0 and fib(1) = 1 are the base cases.` });
      return k;
    }
    t.call("fib", [["n", k - 1]]);
    t.emit({ line: "gcall1", tag: "LOOP", say: `First recursive call: fib(${k - 1}). The frame for fib(${k}) waits.` });
    const a = fib(k - 1);
    t.pop();
    t.set("a", a);
    t.emit({ line: "gcall1", tag: "UPDATE", say: `fib(${k - 1}) returned ${a}: a = ${a}.` });
    t.call("fib", [["n", k - 2]]);
    t.emit({ line: "gcall2", tag: "LOOP", say: `Second recursive call: fib(${k - 2}). Note a = ${a} is kept safely in this frame.` });
    const b = fib(k - 2);
    t.pop();
    t.set("b", b);
    t.emit({ line: "gcall2", tag: "UPDATE", say: `fib(${k - 2}) returned ${b}: b = ${b}.` });
    t.ret(a + b);
    t.emit({ line: "gret", tag: "RESULT", say: `return a + b → ${a} + ${b} = ${a + b}.` });
    return a + b;
  }

  t.call("main", [], { noTree: true });
  t.set("n", n);
  t.emit({ line: "ndecl", tag: "CONCEPT", say: `Recursion = a function that calls itself on a smaller problem. Every call gets its own frame on the call stack (left) holding its own variables. main starts with n = ${n}.` });
  t.set("m", m);
  t.emit({ line: "mdecl", tag: "UPDATE", say: `m = ${m}: we will also compute fib(${m}), which calls itself twice.` });

  t.call("fact", [["n", n]]);
  t.emit({ line: "mfact", tag: "LOOP", say: `main calls fact(${n}): Java pushes a frame for it on top of main's. Only the top frame runs.` });
  const f = fact(n);
  t.pop();
  t.set("f", f);
  t.emit({ line: "mfact", tag: "UPDATE", say: `fact(${n}) returned ${f}. The stack is back to just main, f = ${f}.` });
  t.emit({ line: "pfact", tag: "RESULT", say: `Prints fact(${n}) = ${f}.`, output: [`fact(${n}) = ${f}`] });
  t.call("fib", [["n", m]]);
  t.emit({ line: "mfib", tag: "LOOP", say: `main calls fib(${m}). Fibonacci calls itself twice per frame, so the calls form a tree (right).` });
  const g = fib(m);
  t.pop();
  t.set("g", g);
  t.emit({ line: "mfib", tag: "UPDATE", say: `fib(${m}) returned ${g}: g = ${g}. Many small fib values were recomputed again and again; memoization (a later lesson) removes that waste.` });
  t.emit({ line: "pfib", tag: "RESULT", say: `Prints fib(${m}) = ${g}.`, output: [`fib(${m}) = ${g}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<Input> {
  const p = splitParts(raw, 2, "4 | 5");
  if (!p.ok) return p;
  const n = parseOneInt(p.value[0], "n for fact", 1, 6);
  if (!n.ok) return n;
  const m = parseOneInt(p.value[1], "m for fib", 0, 6);
  if (!m.ok) return m;
  return { ok: true, value: { n: n.value, m: m.value } };
}

export const recursion: Lesson<Input> = {
  slug: "recursion",
  title: "Recursion",
  category: "Foundations",
  difficulty: "Medium",
  intro:
    "Recursion means a method calls itself to solve a smaller version of the same problem. Every call gets its own frame on the call stack with its own variables; a base case stops the chain, and then the answers travel back down the stack, each frame finishing its own work.",
  notice:
    "Watch the stack on the left: a call drops a new frame on top, and a return makes that frame sink into its caller, carrying its value (blue chip). For fact the calls form a single chain; for fib each call makes two calls, so the recursion tree on the right branches.",
  complexity: {
    time: "fact: O(n) · fib: O(2ⁿ)",
    space: "O(n) stack frames",
    why: "fact makes n calls in a chain. fib makes two calls per frame, so the number of calls roughly doubles with every level. Both keep at most n frames on the stack at once.",
  },
  java,
  pseudocode,
  defaultInput: "4 | 5",
  inputHint: "n for fact (1–6) | m for fib (0–6), e.g. 4 | 5",
  presets: [
    { label: "fact 4 · fib 5", input: "4 | 5" },
    { label: "fact 1 · fib 1 (base cases)", input: "1 | 1" },
    { label: "fact 6 · fib 3", input: "6 | 3" },
    { label: "fact 3 · fib 6 (big tree)", input: "3 | 6" },
  ],
  parseInput: parse,
  trace,
};

export default recursion;
