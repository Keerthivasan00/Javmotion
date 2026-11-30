import { RowsTracer } from "../engine/rowsTracer";
import { parseWord, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

export type StringInput = { text: string; pattern: string };

const java: CodeLines = [
  ["class", "public class PatternMatch {"],
  ["sig", "    static int indexOf(String text, String pattern) {"],
  ["nm", "        int n = text.length(), m = pattern.length();"],
  ["for", "        for (int i = 0; i <= n - m; i++) {"],
  ["jinit", "            int j = 0;"],
  ["while", "            while (j < m && text.charAt(i + j) == pattern.charAt(j)) {"],
  ["jinc", "                j++;"],
  ["endwhile", "            }"],
  ["ifm", "            if (j == m) {"],
  ["ret", "                return i;"],
  ["endif", "            }"],
  ["endfor", "        }"],
  ["retnf", "        return -1;"],
  ["endsig", "    }"],
  ["blank", ""],
  ["main", "    public static void main(String[] args) {"],
  ["textdecl", "        String text = \"abcabcd\"; // the input box replaces this"],
  ["patdecl", "        String pattern = \"abcd\";"],
  ["call", "        int index = indexOf(text, pattern);"],
  ["print", "        System.out.println(\"Found at index \" + index);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION indexOf(text, pattern)"],
  ["nm", "  SET n TO length(text) AND m TO length(pattern)"],
  ["for", "  REPEAT for i FROM 0 WHILE i <= n - m   (every possible alignment)"],
  ["jinit", "    SET j TO 0   (characters matched so far)"],
  ["while", "    WHILE j < m AND text[i + j] equals pattern[j]"],
  ["jinc", "      ADD 1 TO j"],
  ["endwhile", "    END WHILE"],
  ["ifm", "    IF j equals m THEN"],
  ["ret", "      RETURN i   (all m characters matched)"],
  ["endif", "    END IF"],
  ["endfor", "  END REPEAT"],
  ["retnf", "  RETURN -1"],
  ["main", "MAIN"],
  ["textdecl", "  SET text TO the input text"],
  ["patdecl", "  SET pattern TO the word to find"],
  ["call", "  SET index TO indexOf(text, pattern)"],
  ["print", "  PRINT index"],
];

export const chars = (s: string) => s.split("");

export function trace({ text, pattern }: StringInput): Step[] {
  const t = new RowsTracer();
  const n = text.length;
  const m = pattern.length;
  t.addRow("text", chars(text));
  t.emit({ line: "textdecl", tag: "CONCEPT", say: `text = "${text}" (${n} characters). Indexes start at 0.` });
  t.addRow("pat", chars(pattern), { label: "pattern", index: true });
  t.emit({ line: "patdecl", tag: "CONCEPT", say: `pattern = "${pattern}" (${m} characters). We look for the first place in text where it appears.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls indexOf(text, pattern). The naive method slides the pattern along the text one position at a time and checks all of its characters." });
  t.vars.n = n;
  t.vars.m = m;
  t.emit({ line: "nm", tag: "UPDATE", say: `n = ${n}, m = ${m}. The pattern can start at index 0 up to n - m = ${n - m}; later starts would run off the end of the text.` });

  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? n - m + 1 : i + 1, total: n - m + 1, vars: { i }, finished: fin });
  let result = -1;
  for (let i = 0; ; i++) {
    const go = i <= n - m;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    t.row("pat").offset = go ? i : t.row("pat").offset;
    t.stateAll("pat", undefined);
    t.stateAll("text", undefined);
    t.ptr("text", "i", go ? i : undefined);
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? (i === 0 ? `i = 0: place the pattern at the start of the text. Check 0 <= ${n - m} → true.` : `i++ makes i = ${i}: slide the pattern one position to the right. Check ${i} <= ${n - m} → true.`) : `i++ makes i = ${i}. Check ${i} <= ${n - m} → false: no alignments are left, so the pattern does not occur in the text.` });
    if (!go) break;
    let j = 0;
    t.vars.j = j;
    t.emit({ line: "jinit", tag: "UPDATE", say: "j = 0: no characters have matched yet at this alignment." });

    for (;;) {
      const inside = j < m;
      const a = inside ? text[i + j] : undefined;
      const b = inside ? pattern[j] : undefined;
      const eq = inside && a === b;
      if (inside) {
        t.ptr("pat", "j", j);
        t.ptr("text", "i+j", i + j);
      }
      t.emit({
        line: "while",
        tag: "COMPARE",
        say: !inside ? `j < m: ${j} < ${m} is false, so the loop stops (all ${m} characters matched).` : eq ? `j < m is true and text[${i + j}] == pattern[${j}]: '${a}' == '${b}' → true. These two characters match.` : `j < m is true, but text[${i + j}] == pattern[${j}]: '${a}' == '${b}' → false. Mismatch: this alignment fails.`,
        ops: inside ? [{ t: "compare", a: t.ref("text", i + j), b: t.ref("pat", j), result: eq, text: `'${a}' == '${b}' → ${eq}` }] : [],
      });
      if (!eq) {
        if (inside) {
          t.state("pat", j, "error");
          t.state("text", i + j, "error");
        }
        break;
      }
      t.state("pat", j, "done");
      t.state("text", i + j, "done");
      j++;
      t.vars.j = j;
      t.ptr("pat", "j", j);
      t.emit({ line: "jinc", tag: "UPDATE", say: `j++ makes j = ${j}: ${j} character${j > 1 ? "s" : ""} matched so far.` });
    }
    t.ptr("pat", "j", undefined);
    t.ptr("text", "i+j", undefined);
    const full = j === m;
    t.emit({ line: "ifm", tag: "COMPARE", say: full ? `j == m: ${j} == ${m} → true. The whole pattern matched at index ${i}.` : `j == m: ${j} == ${m} → false. Only ${j} of ${m} characters matched, so try the next alignment.` });
    if (full) {
      result = i;
      t.setRanges("text", [{ id: "found", from: i, to: i + m - 1, style: "box", tone: "done", label: "match" }]);
      t.emit({ line: "ret", tag: "RESULT", say: `return i: the pattern starts at index ${i}.`, ops: [{ t: "return", value: i }] });
      break;
    }
  }
  if (result === -1) {
    t.loops = [];
    t.emit({ line: "retnf", tag: "RESULT", say: "return -1: not found.", ops: [{ t: "return", value: -1 }] });
  }
  t.loops = [];
  t.vars = { index: result };
  t.ptr("text", "i", undefined);
  t.emit({ line: "print", tag: "RESULT", say: result === -1 ? "println prints “Found at index -1”: -1 means the pattern is not in the text." : `println prints “Found at index ${result}”.`, output: [`Found at index ${result}`] });
  return t.steps;
}

export function parseStrings(raw: string, maxText: number, maxPat: number): ParseResult<StringInput> {
  const p = splitParts(raw, 2, "abcabcd | abcd");
  if (!p.ok) return p;
  const text = parseWord(p.value[0], "Text", 1, maxText);
  if (!text.ok) return text;
  const pat = parseWord(p.value[1], "Pattern", 1, maxPat);
  if (!pat.ok) return pat;
  if (pat.value.length > text.value.length) return { ok: false, error: "The pattern cannot be longer than the text." };
  return { ok: true, value: { text: text.value, pattern: pat.value } };
}

export const stringMatch: Lesson<StringInput> = {
  slug: "string-pattern-matching",
  title: "String Pattern Matching",
  category: "Arrays",
  difficulty: "Medium",
  intro:
    "Naive pattern matching slides the pattern along the text one position at a time. At each position it compares characters left to right; one mismatch ends that attempt and the pattern moves on by one.",
  notice:
    "Green characters matched, the red one is the mismatch that ends the attempt. Notice how much is thrown away: after a mismatch at j = 3 the next attempt starts over at j = 0, re-reading characters it has already seen. KMP fixes exactly that.",
  complexity: {
    time: "O(n × m) worst case",
    space: "O(1)",
    why: "There are n - m + 1 alignments and each can compare up to m characters, for example text “aaaaaab” with pattern “aaab”. Only a few integers are stored.",
  },
  java,
  pseudocode,
  defaultInput: "abcabcd | abcd",
  inputHint: "text | pattern, e.g. abcabcd | abcd",
  presets: [
    { label: "Found late", input: "abcabcd | abcd" },
    { label: "Found at start", input: "helloworld | hello" },
    { label: "Not found", input: "aaaaab | aab" },
    { label: "Pattern = text", input: "cat | cat" },
  ],
  parseInput: (raw) => parseStrings(raw, 12, 5),
  trace,
};

export default stringMatch;
