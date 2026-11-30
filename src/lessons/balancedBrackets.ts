import { VisualTracer } from "../engine/baseTracer";
import type { CodeLines, Lesson, LoopCtx, ParseResult, StackVisual, Step } from "../engine/types";

const java: CodeLines = [
  ["import", "import java.util.ArrayDeque;"],
  ["import2", "import java.util.Deque;"],
  ["blank0", ""],
  ["class", "public class BalancedBrackets {"],
  ["sig", "    static boolean isBalanced(String s) {"],
  ["stack0", "        Deque<Character> stack = new ArrayDeque<>();"],
  ["for", "        for (int i = 0; i < s.length(); i++) {"],
  ["ch", "            char c = s.charAt(i);"],
  ["ifopen", "            if (c == '(' || c == '[' || c == '{') {"],
  ["push", "                stack.push(c);"],
  ["else", "            } else {"],
  ["ifempty", "                if (stack.isEmpty()) {"],
  ["ret_empty", "                    return false;"],
  ["endif1", "                }"],
  ["pop", "                char open = stack.pop();"],
  ["ok", "                boolean ok = (open == '(' && c == ')') || (open == '[' && c == ']') || (open == '{' && c == '}');"],
  ["ifok", "                if (!ok) {"],
  ["ret_bad", "                    return false;"],
  ["endif2", "                }"],
  ["endif0", "            }"],
  ["endfor", "        }"],
  ["ret_end", "        return stack.isEmpty();"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["str", "        String s = \"{[()]}\"; // the input box replaces this text"],
  ["call", "        boolean balanced = isBalanced(s);"],
  ["print", "        System.out.println(s + (balanced ? \" is balanced\" : \" is NOT balanced\"));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION isBalanced(s)"],
  ["stack0", "  CREATE an empty stack for opening brackets"],
  ["for", "  REPEAT for each position i in s"],
  ["ch", "    SET c TO the character at i"],
  ["ifopen", "    IF c is an opening bracket ( [ { THEN"],
  ["push", "      PUSH c onto the stack   (remember it until its partner shows up)"],
  ["else", "    ELSE   (c is a closing bracket)"],
  ["ifempty", "      IF the stack is empty THEN"],
  ["ret_empty", "        RETURN false   (a closer with nothing to close)"],
  ["pop", "      POP the top of the stack into open   (the most recent unclosed opener)"],
  ["ok", "      SET ok TO whether open and c are a matching pair"],
  ["ifok", "      IF they do not match THEN"],
  ["ret_bad", "        RETURN false"],
  ["ret_end", "  RETURN true only if the stack is empty   (every opener was closed)"],
  ["main", "MAIN"],
  ["str", "  SET s TO the input text"],
  ["call", "  SET balanced TO isBalanced(s)"],
  ["print", "  PRINT whether s is balanced"],
];

const PAIR: Record<string, string> = { "(": ")", "[": "]", "{": "}" };

export function trace(s: string): Step[] {
  const n = s.length;
  const t = new VisualTracer<StackVisual>({
    kind: "stack",
    items: [],
    strips: [{ label: "s", cells: [...s].map((value) => ({ value })), pointers: {} }],
    label: "Stack of open brackets",
  });
  const strip = t.visual.strips[0];
  let seq = 0;
  const st = () => `[${[...t.visual.items].reverse().map((i) => i.value).join(", ")}]`;

  t.emit({ line: "str", tag: "CONCEPT", say: `main creates the text “${s}”. Is every opening bracket closed by the right kind of bracket, in the right order?` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls isBalanced(s). Idea: an opening bracket must be closed by the MOST RECENT unclosed opener, which is exactly what the top of a stack is." });
  t.vars.stack = "[]";
  t.emit({ line: "stack0", tag: "UPDATE", say: "An empty stack will hold the opening brackets we have seen but not yet closed." });

  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
  let verdict: boolean | null = null;
  for (let i = 0; i <= n && verdict === null; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    strip.pointers = go ? { i } : {};
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? (i === 0 ? "The loop starts at i = 0: the first character." : `i = ${i}: the next character.`) : `i = ${i} = s.length(): every character has been read.` });
    if (!go) break;
    const c = s[i];
    t.vars.c = `'${c}'`;
    t.emit({ line: "ch", tag: "UPDATE", say: `c = s.charAt(${i}) = '${c}'.` });
    const opener = c in PAIR;
    t.emit({ line: "ifopen", tag: "COMPARE", say: opener ? `'${c}' is an opening bracket → true. It must wait for its partner.` : `'${c}' is not an opening bracket → false, so it is a closing bracket.` });
    if (opener) {
      t.visual.items.push({ id: `b${seq++}`, value: c, sub: `i=${i}` });
      strip.cells[i].state = "active";
      t.vars.stack = st();
      t.emit({ line: "push", tag: "UPDATE", say: `push('${c}'): it goes on top of the stack and waits for '${PAIR[c]}'.`, ops: [{ t: "push", value: c }] });
      continue;
    }
    t.emit({ line: "else", tag: "NOTICE", say: "The condition was false, so the else branch runs: a closing bracket must find its opener." });
    const empty = t.visual.items.length === 0;
    t.emit({ line: "ifempty", tag: "COMPARE", say: empty ? "stack.isEmpty() → true: there is no opening bracket for this closer to match." : "stack.isEmpty() → false: there is an opener waiting." });
    if (empty) {
      strip.cells[i].state = "error";
      t.visual.note = "closer with no opener";
      verdict = false;
      t.emit({ line: "ret_empty", tag: "RESULT", say: `return false: '${c}' closes something that was never opened.`, ops: [{ t: "return", value: false }] });
      break;
    }
    const top = t.visual.items.pop()!;
    const openIdx = Number(top.sub!.slice(2));
    const open = String(top.value);
    t.vars.stack = st();
    t.vars.open = `'${open}'`;
    t.emit({ line: "pop", tag: "UPDATE", say: `open = stack.pop() = '${open}': the most recent unclosed opener comes off the top.`, ops: [{ t: "pop", value: open }] });
    const ok = PAIR[open] === c;
    t.vars.ok = ok ? "true" : "false";
    t.emit({ line: "ok", tag: "COMPARE", say: ok ? `'${open}' and '${c}' are a matching pair → ok = true.` : `'${open}' and '${c}' are NOT a pair ('${open}' needs '${PAIR[open]}') → ok = false.` });
    t.emit({ line: "ifok", tag: "COMPARE", say: ok ? "!ok → false: the pair matches, carry on." : "!ok → true: the brackets do not match." });
    if (!ok) {
      strip.cells[i].state = "error";
      strip.cells[openIdx].state = "error";
      t.visual.note = "wrong kind of closer";
      verdict = false;
      t.emit({ line: "ret_bad", tag: "RESULT", say: "return false: the closer does not match the most recent opener.", ops: [{ t: "return", value: false }] });
      break;
    }
    strip.cells[i].state = "done";
    strip.cells[openIdx].state = "done";
    delete t.vars.open;
    delete t.vars.ok;
  }
  t.loops = [];
  if (verdict === null) {
    verdict = t.visual.items.length === 0;
    if (!verdict) t.visual.note = "unclosed openers left";
    t.emit({ line: "ret_end", tag: "RESULT", say: verdict ? "stack.isEmpty() → true: every opening bracket was closed. return true." : `stack.isEmpty() → false: ${t.visual.items.length} opening bracket${t.visual.items.length === 1 ? " is" : "s are"} never closed. return false.`, ops: [{ t: "return", value: verdict }] });
  }
  for (const k of ["i", "c", "open", "ok", "stack"]) delete t.vars[k];
  t.vars.balanced = verdict ? "true" : "false";
  t.emit({ line: "call", tag: "UPDATE", say: `balanced = ${verdict}.` });
  const out = `${s}${verdict ? " is balanced" : " is NOT balanced"}`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${out}”.`, output: [out] });
  return t.steps;
}

export function reference(s: string): boolean {
  const st: string[] = [];
  for (const c of s) {
    if (c in PAIR) st.push(c);
    else {
      const o = st.pop();
      if (o === undefined || PAIR[o] !== c) return false;
    }
  }
  return st.length === 0;
}

function parse(raw: string): ParseResult<string> {
  const text = raw.replace(/[\s,"]/g, "");
  if (text === "") return { ok: false, error: "Type some brackets, e.g. {[()]} (use ( ) [ ] { })." };
  if (!/^[()[\]{}]+$/.test(text)) return { ok: false, error: "Only the brackets ( ) [ ] { } are allowed." };
  if (text.length > 12) return { ok: false, error: `Too many brackets (${text.length}). Use at most 12.` };
  return { ok: true, value: text };
}

export const balancedBrackets: Lesson<string> = {
  slug: "balanced-brackets",
  title: "Balanced Brackets",
  category: "Stacks & Queues",
  difficulty: "Easy",
  intro:
    "A text of brackets is balanced when every opening bracket is closed by the same kind of bracket and the pairs nest properly: ([]) is fine, ([)] is not. The most recently opened bracket must be the first to close, which is exactly last-in, first-out, so a stack is the perfect tool.",
  notice:
    "Opening brackets are pushed and wait on the stack. A closing bracket pops the top and must be its partner. Green pairs are matched; a red pair is the mismatch. Even if nothing mismatches, the text is only balanced if the stack ends up empty.",
  complexity: {
    time: "O(n)",
    space: "O(n)",
    why: "Each character is looked at once, and push / pop are O(1). In the worst case (all openers, such as “((((”) the stack holds every character.",
  },
  java,
  pseudocode,
  defaultInput: "{[()]}",
  inputHint: "brackets only, e.g. {[()]}",
  presets: [
    { label: "Balanced", input: "{[()]}" },
    { label: "Wrong closer", input: "([)]" },
    { label: "Unclosed opener", input: "((()" },
    { label: "Closer first", input: "())(" },
  ],
  parseInput: parse,
  trace,
};

export default balancedBrackets;
