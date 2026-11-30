import { RowsTracer } from "../engine/rowsTracer";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { chars, parseStrings, type StringInput } from "./stringMatch";

const java: CodeLines = [
  ["class", "public class KMP {"],
  ["bsig", "    static int[] buildLps(String p) {"],
  ["lpsalloc", "        int[] lps = new int[p.length()];"],
  ["lenint", "        int len = 0;"],
  ["iinit", "        int i = 1;"],
  ["bwhile", "        while (i < p.length()) {"],
  ["beq", "            if (p.charAt(i) == p.charAt(len)) {"],
  ["lenp", "                len++;"],
  ["setlps", "                lps[i] = len;"],
  ["binc", "                i++;"],
  ["belse", "            } else if (len > 0) {"],
  ["fallback", "                len = lps[len - 1];"],
  ["else", "            } else {"],
  ["zero", "                lps[i] = 0;"],
  ["zinc", "                i++;"],
  ["bendif", "            }"],
  ["bendw", "        }"],
  ["bret", "        return lps;"],
  ["bend", "    }"],
  ["blank0", ""],
  ["ssig", "    static int kmp(String text, String p) {"],
  ["scall", "        int[] lps = buildLps(p);"],
  ["ij", "        int i = 0, j = 0;"],
  ["swhile", "        while (i < text.length()) {"],
  ["seq", "            if (text.charAt(i) == p.charAt(j)) {"],
  ["si", "                i++;"],
  ["sj", "                j++;"],
  ["sfull", "                if (j == p.length()) {"],
  ["sret", "                    return i - j;"],
  ["sfullend", "                }"],
  ["sbelse", "            } else if (j > 0) {"],
  ["sfall", "                j = lps[j - 1];"],
  ["selse", "            } else {"],
  ["sinc", "                i++;"],
  ["sendif", "            }"],
  ["sendw", "        }"],
  ["sretnf", "        return -1;"],
  ["send", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["textdecl", "        String text = \"abxabcabcaby\"; // the input box replaces these"],
  ["patdecl", "        String p = \"abcaby\";"],
  ["call", "        int index = kmp(text, p);"],
  ["print", "        System.out.println(\"Found at index \" + index);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["bsig", "FUNCTION buildLps(p)   (lps[i] = longest proper prefix of p[0..i] that is also its suffix)"],
  ["lpsalloc", "  CREATE lps with one slot per character, all 0"],
  ["lenint", "  SET len TO 0   (length of the current matching prefix)"],
  ["iinit", "  SET i TO 1"],
  ["bwhile", "  WHILE i < length(p)"],
  ["beq", "    IF p[i] equals p[len] THEN"],
  ["lenp", "      ADD 1 TO len"],
  ["setlps", "      SET lps[i] TO len"],
  ["binc", "      MOVE i one slot right"],
  ["belse", "    ELSE IF len > 0 THEN"],
  ["fallback", "      FALL BACK: SET len TO lps[len - 1]   (try a shorter prefix)"],
  ["else", "    ELSE"],
  ["zero", "      SET lps[i] TO 0"],
  ["zinc", "      MOVE i one slot right"],
  ["bendif", "    END IF"],
  ["bendw", "  END WHILE"],
  ["bret", "  RETURN lps"],
  ["ssig", "FUNCTION kmp(text, p)"],
  ["scall", "  SET lps TO buildLps(p)"],
  ["ij", "  SET i TO 0 (text position) AND j TO 0 (pattern position)"],
  ["swhile", "  WHILE i < length(text)"],
  ["seq", "    IF text[i] equals p[j] THEN"],
  ["si", "      MOVE i one slot right"],
  ["sj", "      MOVE j one slot right"],
  ["sfull", "      IF j equals length(p) THEN"],
  ["sret", "        RETURN i - j   (where the match started)"],
  ["sfullend", "      END IF"],
  ["sbelse", "    ELSE IF j > 0 THEN"],
  ["sfall", "      SLIDE the pattern: SET j TO lps[j - 1]   (i stays!)"],
  ["selse", "    ELSE"],
  ["sinc", "      MOVE i one slot right"],
  ["sendif", "    END IF"],
  ["sendw", "  END WHILE"],
  ["sretnf", "  RETURN -1"],
  ["main", "MAIN"],
  ["textdecl", "  SET text TO the input text"],
  ["patdecl", "  SET p TO the pattern"],
  ["call", "  SET index TO kmp(text, p)"],
  ["print", "  PRINT index"],
];

export function trace({ text, pattern }: StringInput): Step[] {
  const t = new RowsTracer();
  const n = text.length;
  const m = pattern.length;
  const lps: number[] = Array(m).fill(0);

  t.addRow("text", chars(text), { label: "text" });
  t.emit({ line: "textdecl", tag: "CONCEPT", say: `text = "${text}" (${n} characters). KMP will find the pattern in it without ever moving backwards in the text.` });
  t.addRow("pat", chars(pattern), { label: "pattern" });
  t.emit({ line: "patdecl", tag: "CONCEPT", say: `The pattern p = "${pattern}" has ${m} characters. First KMP studies the pattern itself and builds a helper table, lps.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls kmp(text, p), which starts by calling buildLps(p)." });
  t.emit({ line: "scall", tag: "CONCEPT", say: "kmp first needs the lps table: buildLps(p) runs now." });

  // ---- phase 1: the lps table ----
  t.removeRow("text");
  t.addRow("lps", lps, { label: "lps" });
  t.emit({ line: "lpsalloc", tag: "CONCEPT", say: "lps[i] will hold the length of the longest proper prefix of p[0..i] that is also a suffix of it. In plain words: how many characters of the pattern's beginning we have already matched if a mismatch happens right after position i. Java starts it at all 0." });
  let len = 0;
  t.vars.len = len;
  t.emit({ line: "lenint", tag: "UPDATE", say: "len = 0: the length of the prefix we are currently matching against." });
  let i = 1;
  t.vars.i = i;
  t.emit({ line: "iinit", tag: "UPDATE", say: "i = 1: lps[0] is always 0 (a single character has no proper prefix), so start at index 1." });

  const prefixRow = (): void => {
    if (!t.rows.some((r) => r.id === "pre")) t.addRow("pre", chars(pattern), { label: "prefix", before: "lps" });
    t.row("pre").offset = i - len;
  };
  const bctx = (fin: boolean, steps: number): LoopCtx => ({ id: "while-b", label: "while i < p.length()", iteration: steps, total: undefined, vars: { i }, finished: fin });
  let iter = 0;
  for (;;) {
    const go = i < m;
    t.vars.i = i;
    t.vars.len = len;
    if (go) {
      iter++;
      prefixRow();
    }
    t.loops = [bctx(!go, iter)];
    t.ptr("pat", "i", go ? i : undefined);
    t.stateAll("pat", undefined);
    if (t.has("pre")) t.stateAll("pre", undefined);
    if (go) {
      t.stateAll("pat", "done", i - len, i - 1);
      t.stateAll("pre", "done", 0, len - 1);
    }
    t.emit({ line: "bwhile", tag: go ? "LOOP" : "NOTICE", say: go ? `Check i < p.length(): ${i} < ${m} → true. Compare p[${i}] with the prefix character p[len] = p[${len}]. (The “prefix” row is the pattern shifted so that its first characters line up under the suffix ending at i - 1.)` : `Check i < p.length(): ${i} < ${m} → false. The lps table is complete: [${lps.join(", ")}].` });
    if (!go) break;
    const a = pattern[i];
    const b = pattern[len];
    const eq = a === b;
    t.ptr("pre", "len", len);
    t.emit({ line: "beq", tag: "COMPARE", say: eq ? `p[${i}] == p[${len}]: '${a}' == '${b}' → true. The matching prefix grows by one.` : `p[${i}] == p[${len}]: '${a}' == '${b}' → false.`, ops: [{ t: "compare", a: t.ref("pat", i), b: t.ref("pre", len), result: eq, text: `'${a}' == '${b}' → ${eq}` }] });
    if (eq) {
      len++;
      t.vars.len = len;
      t.state("pat", i, "done");
      t.ptr("pre", "len", len);
      t.emit({ line: "lenp", tag: "UPDATE", say: `len++ makes len = ${len}.` });
      lps[i] = len;
      const op = t.put("lps", i, len);
      t.state("lps", i, "done");
      t.emit({ line: "setlps", tag: "UPDATE", say: `lps[${i}] = ${len}: the first ${len} character${len > 1 ? "s" : ""} of the pattern also end at index ${i}.`, ops: [op] });
      i++;
      t.vars.i = i;
      t.emit({ line: "binc", tag: "UPDATE", say: `i++ makes i = ${i}.` });
    } else if (len > 0) {
      t.state("pat", i, "error");
      t.state("pre", len, "error");
      t.emit({ line: "belse", tag: "COMPARE", say: `Mismatch, but len > 0 (${len} > 0) → true. Don't start over: a shorter prefix may still match.` });
      const old = len;
      len = lps[len - 1];
      t.vars.len = len;
      t.emit({ line: "fallback", tag: "UPDATE", say: `len = lps[${old - 1}] = ${len}: fall back to the next shorter prefix that is also a suffix. i does not move; the prefix row slides.` });
    } else {
      t.state("pat", i, "error");
      t.emit({ line: "belse", tag: "COMPARE", say: "Mismatch and len > 0 is false (len = 0): no prefix matches here." });
      t.emit({ line: "else", tag: "NOTICE", say: "So the longest prefix that is also a suffix ending at i has length 0." });
      const op = t.put("lps", i, 0);
      t.state("lps", i, "done");
      t.emit({ line: "zero", tag: "UPDATE", say: `lps[${i}] = 0.`, ops: [op] });
      i++;
      t.vars.i = i;
      t.emit({ line: "zinc", tag: "UPDATE", say: `i++ makes i = ${i}.` });
    }
  }
  t.ptr("pat", "i", undefined);
  if (t.has("pre")) t.ptr("pre", "len", undefined);
  t.loops = [];
  t.emit({ line: "bret", tag: "RESULT", say: `buildLps returns [${lps.join(", ")}]. Remember it: after a mismatch at pattern position j, lps[j - 1] tells how far the pattern can slide.`, ops: [{ t: "return", value: lps.join(",") }] });
  t.stateAll("pat", undefined);
  t.stateAll("lps", undefined);
  t.removeRow("pre"); // (no-op when the pattern has a single character)
  t.vars = {};

  // ---- phase 2: the search ----
  t.addRow("text", chars(text), { label: "text", before: "pat" });
  let ti = 0;
  let j = 0;
  t.row("pat").offset = 0;
  t.row("lps").offset = 0;
  t.vars.i = ti;
  t.vars.j = j;
  t.emit({ line: "ij", tag: "UPDATE", say: "i walks along the text, j says how many pattern characters have matched. i only ever moves forward." });

  const sctx = (fin: boolean, k: number): LoopCtx => ({ id: "while-s", label: "while i < text.length()", iteration: k, vars: { i: ti }, finished: fin });
  let k = 0;
  let result = -1;
  const sync = () => {
    t.vars.i = ti;
    t.vars.j = j;
    t.row("pat").offset = ti - j;
    t.row("lps").offset = ti - j;
    t.stateAll("text", undefined);
    t.stateAll("pat", undefined);
    if (j > 0) {
      t.stateAll("text", "done", ti - j, ti - 1);
      t.stateAll("pat", "done", 0, j - 1);
    }
  };
  for (;;) {
    const go = ti < n;
    if (go) k++;
    sync();
    t.loops = [sctx(!go, k)];
    t.ptr("text", "i", go ? ti : undefined);
    t.ptr("pat", "j", go && j < m ? j : undefined);
    t.emit({ line: "swhile", tag: go ? "LOOP" : "RESULT", say: go ? `Check i < text.length(): ${ti} < ${n} → true. Compare text[${ti}] with p[${j}].` : `Check i < text.length(): ${ti} < ${n} → false. The text is used up without a full match.` });
    if (!go) break;
    const a = text[ti];
    const b = pattern[j];
    const eq = a === b;
    t.emit({ line: "seq", tag: "COMPARE", say: eq ? `text[${ti}] == p[${j}]: '${a}' == '${b}' → true.` : `text[${ti}] == p[${j}]: '${a}' == '${b}' → false.`, ops: [{ t: "compare", a: t.ref("text", ti), b: t.ref("pat", j), result: eq, text: `'${a}' == '${b}' → ${eq}` }] });
    if (eq) {
      ti++;
      t.vars.i = ti;
      t.ptr("text", "i", ti < n ? ti : undefined);
      t.emit({ line: "si", tag: "UPDATE", say: `i++ makes i = ${ti}.` });
      j++;
      sync();
      t.ptr("pat", "j", j < m ? j : undefined);
      t.emit({ line: "sj", tag: "UPDATE", say: `j++ makes j = ${j}: ${j} pattern character${j > 1 ? "s" : ""} matched.` });
      const full = j === m;
      t.emit({ line: "sfull", tag: "COMPARE", say: full ? `j == p.length(): ${j} == ${m} → true. The whole pattern matched!` : `j == p.length(): ${j} == ${m} → false. Keep matching.` });
      if (full) {
        result = ti - j;
        t.setRanges("text", [{ id: "found", from: result, to: ti - 1, label: "match", style: "box", tone: "done" }]);
        t.emit({ line: "sret", tag: "RESULT", say: `return i - j = ${ti} - ${j} = ${result}: the match started at index ${result}.`, ops: [{ t: "return", value: result }] });
        break;
      }
    } else if (j > 0) {
      t.state("text", ti, "error");
      t.state("pat", j, "error");
      t.emit({ line: "sbelse", tag: "COMPARE", say: `Mismatch, and j > 0 (${j} > 0) → true. ${j} characters already matched, so we can reuse them instead of re-reading the text.` });
      const old = j;
      j = lps[j - 1];
      sync();
      t.ptr("pat", "j", j);
      t.emit({ line: "sfall", tag: "UPDATE", say: `j = lps[${old - 1}] = ${j}. The pattern slides right by ${old - j} position${old - j > 1 ? "s" : ""}, so that its first ${j} character${j === 1 ? "" : "s"} line up with the ${j} text character${j === 1 ? "" : "s"} we already know match. i stays at ${ti}: the text is never re-read.` });
    } else {
      t.state("text", ti, "error");
      t.state("pat", j, "error");
      t.emit({ line: "sbelse", tag: "COMPARE", say: "Mismatch and j > 0 is false (j = 0): nothing matched yet, so there is nothing to reuse." });
      t.emit({ line: "selse", tag: "NOTICE", say: "Just move on to the next text character." });
      ti++;
      sync();
      t.ptr("text", "i", ti < n ? ti : undefined);
      t.emit({ line: "sinc", tag: "UPDATE", say: `i++ makes i = ${ti}.` });
    }
  }
  if (result === -1) {
    t.loops = [];
    t.emit({ line: "sretnf", tag: "RESULT", say: "return -1: not found.", ops: [{ t: "return", value: -1 }] });
  }
  t.loops = [];
  t.vars = { index: result };
  t.emit({ line: "print", tag: "RESULT", say: result === -1 ? "println prints “Found at index -1”: the pattern is not in the text." : `println prints “Found at index ${result}”.`, output: [`Found at index ${result}`] });
  return t.steps;
}

export const kmp: Lesson<StringInput> = {
  slug: "kmp",
  title: "KMP",
  category: "Arrays",
  difficulty: "Hard",
  intro:
    "Knuth-Morris-Pratt avoids the waste of naive matching. It first studies the pattern to build the lps table, which says how much of the pattern's beginning is repeated inside what it has just matched. After a mismatch the pattern slides forward by that knowledge, and the text pointer never goes back.",
  notice:
    "Part 1 builds lps with the pattern compared against a shifted copy of itself (the “prefix” row). Part 2 uses lps: on a mismatch the pattern row slides right while i stays put. Green characters are matches that KMP refuses to re-read.",
  complexity: {
    time: "O(n + m)",
    space: "O(m)",
    why: "Both loops move i forward on every pass, and the fall-back steps can never remove more progress than was earned, so each loop does at most 2 × its length iterations: m for the table, n for the search. The lps table stores one number per pattern character.",
  },
  java,
  pseudocode,
  defaultInput: "abxabcabcaby | abcaby",
  inputHint: "text | pattern, e.g. abxabcabcaby | abcaby",
  presets: [
    { label: "Classic", input: "abxabcabcaby | abcaby" },
    { label: "Repeats", input: "aabaabaaf | aabaaf" },
    { label: "Not found", input: "abababab | ababc" },
    { label: "Single character", input: "xyz | z" },
  ],
  parseInput: (raw) => parseStrings(raw, 14, 6),
  trace,
};

export default kmp;
