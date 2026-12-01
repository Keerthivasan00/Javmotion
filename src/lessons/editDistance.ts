import { DpTracer, hl } from "../engine/dpKit";
import { parseWord, splitParts } from "../engine/parse";
import type { CodeLines, GridCell, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class EditDistance {"],
  ["main", "    public static void main(String[] args) {"],
  ["a", "        String a = \"horse\"; // the input box replaces these strings"],
  ["b", "        String b = \"ros\";"],
  ["n", "        int n = a.length();"],
  ["m", "        int m = b.length();"],
  ["alloc", "        int[][] dp = new int[n + 1][m + 1];"],
  ["rfor", "        for (int i = 0; i <= n; i++) {"],
  ["rset", "            dp[i][0] = i;"],
  ["endr", "        }"],
  ["cfor", "        for (int j = 0; j <= m; j++) {"],
  ["cset", "            dp[0][j] = j;"],
  ["endc", "        }"],
  ["ifor", "        for (int i = 1; i <= n; i++) {"],
  ["jfor", "            for (int j = 1; j <= m; j++) {"],
  ["eq", "                if (a.charAt(i - 1) == b.charAt(j - 1)) {"],
  ["same", "                    dp[i][j] = dp[i - 1][j - 1];"],
  ["else", "                } else {"],
  ["edit", "                    dp[i][j] = 1 + Math.min(dp[i - 1][j - 1], Math.min(dp[i - 1][j], dp[i][j - 1]));"],
  ["endeq", "                }"],
  ["endj", "            }"],
  ["endi", "        }"],
  ["print", "        System.out.println(dp[n][m]);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["a", "  SET a TO the first word"],
  ["b", "  SET b TO the second word"],
  ["n", "  SET n TO the length of a"],
  ["m", "  SET m TO the length of b"],
  ["alloc", "  CREATE a table dp: (n + 1) × (m + 1)"],
  ["rfor", "  REPEAT for i FROM 0 TO n"],
  ["rset", "    SET dp[i][0] TO i   (delete all i letters)"],
  ["cfor", "  REPEAT for j FROM 0 TO m"],
  ["cset", "    SET dp[0][j] TO j   (insert all j letters)"],
  ["ifor", "  REPEAT for each prefix length i of a FROM 1 TO n"],
  ["jfor", "    REPEAT for each prefix length j of b FROM 1 TO m"],
  ["eq", "      IF the last letters are equal THEN"],
  ["same", "        SET dp[i][j] TO dp[i − 1][j − 1]   (no edit needed)"],
  ["edit", "        SET dp[i][j] TO 1 + the smallest of replace, delete, insert"],
  ["print", "  PRINT dp[n][m]"],
];

type Input = { a: string; b: string };

export function reference({ a, b }: Input): number {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
  return dp[n][m];
}

export function trace({ a, b }: Input): Step[] {
  const n = a.length;
  const m = b.length;
  const cells: GridCell[][] = Array.from({ length: n + 1 }, () => Array.from({ length: m + 1 }, () => ({ value: 0 as number | string | null, state: "ruled" as const })));
  const t = new DpTracer(cells, { rowLabels: ["∅", ...[...a]], colLabels: ["∅", ...[...b]] });
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  t.emit({ line: "a", tag: "CONCEPT", say: `Edit distance turns "${a}" into a target word using the fewest single-letter edits: insert, delete or replace. dp[i][j] = the fewest edits to turn the first i letters of a into the first j letters of b.` });
  t.emit({ line: "b", tag: "UPDATE", say: `Target b = "${b}". Rows are the letters of a, columns the letters of b.` });
  t.vars.n = n;
  t.emit({ line: "n", tag: "UPDATE", say: `n = ${n}: the length of a, so the table has ${n + 1} rows.` });
  t.vars.m = m;
  t.emit({ line: "m", tag: "UPDATE", say: `m = ${m}: the length of b, so the table has ${m + 1} columns.` });
  t.emit({ line: "alloc", tag: "UPDATE", say: `dp is ${n + 1} × ${m + 1}, all 0 for now (faint).` });
  const rctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-r", label: "for i (first column)", iteration: fin ? n + 1 : i + 1, total: n + 1, vars: { i }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i <= n;
    t.vars.i = i;
    t.loops = [rctx(i, !go)];
    t.step("rfor", go ? "LOOP" : "NOTICE", go ? `i = ${i}: check ${i} <= ${n} → true.` : `i = ${i}: ${i} <= ${n} → false. The first column is ready.`, { row: go ? i : undefined, col: go ? 0 : undefined });
    if (!go) break;
    dp[i][0] = i;
    t.put(i, 0, i, "done");
    t.step("rset", "UPDATE", `dp[${i}][0] = ${i}: turning the first ${i} letter${i === 1 ? "" : "s"} of a into nothing takes ${i} deletion${i === 1 ? "" : "s"}.`, { row: i, col: 0, caption: `dp[${i}][0] = ${i} (delete ${i})`, ops: [hl(i, 0)] });
  }
  delete t.vars.i;
  const cctx = (j: number, fin: boolean): LoopCtx => ({ id: "for-c", label: "for j (first row)", iteration: fin ? m + 1 : j + 1, total: m + 1, vars: { j }, finished: fin });
  for (let j = 0; ; j++) {
    const go = j <= m;
    t.vars.j = j;
    t.loops = [cctx(j, !go)];
    t.step("cfor", go ? "LOOP" : "NOTICE", go ? `j = ${j}: check ${j} <= ${m} → true.` : `j = ${j}: ${j} <= ${m} → false. The first row is ready.`, { row: go ? 0 : undefined, col: go ? j : undefined });
    if (!go) break;
    dp[0][j] = j;
    t.put(0, j, j, "done");
    t.step("cset", "UPDATE", `dp[0][${j}] = ${j}: building the first ${j} letter${j === 1 ? "" : "s"} of b from nothing takes ${j} insertion${j === 1 ? "" : "s"}.`, { row: 0, col: j, caption: `dp[0][${j}] = ${j} (insert ${j})`, ops: [hl(0, j)] });
  }
  delete t.vars.j;
  const ictx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i (letters of a)", iteration: fin ? n : i, total: n, vars: { i }, finished: fin });
  for (let i = 1; ; i++) {
    const go = i <= n;
    t.vars.i = i;
    t.loops = [ictx(i, !go)];
    t.step("ifor", go ? "LOOP" : "NOTICE", go ? `i = ${i}: use the first ${i} letter${i > 1 ? "s" : ""} of a, ending with '${a[i - 1]}'. Check ${i} <= ${n} → true.` : `i = ${i}: ${i} <= ${n} → false. The table is complete.`, { markRow: go ? i : undefined });
    if (!go) break;
    const jctx = (j: number, fin: boolean): LoopCtx => ({ id: "for-j", label: "for j (letters of b)", iteration: fin ? m : j, total: m, vars: { j }, finished: fin });
    for (let j = 1; ; j++) {
      const gj = j <= m;
      t.vars.j = j;
      t.loops = [ictx(i, false), jctx(j, !gj)];
      t.step("jfor", gj ? "LOOP" : "NOTICE", gj ? `j = ${j}: use the first ${j} letter${j > 1 ? "s" : ""} of b, ending with '${b[j - 1]}'. Check ${j} <= ${m} → true.` : `j = ${j}: ${j} <= ${m} → false. Row ${i} is complete.`, { markRow: i, row: gj ? i : undefined, col: gj ? j : undefined, markCol: gj ? j : undefined });
      if (!gj) break;
      const view = { row: i, col: j, markRow: i, markCol: j };
      const eq = a[i - 1] === b[j - 1];
      t.step("eq", "COMPARE", eq ? `a.charAt(${i - 1}) == b.charAt(${j - 1})? '${a[i - 1]}' == '${b[j - 1]}' → true: the last letters already match.` : `a.charAt(${i - 1}) == b.charAt(${j - 1})? '${a[i - 1]}' == '${b[j - 1]}' → false: one edit is needed.`, { ...view, caption: `'${a[i - 1]}' ${eq ? "=" : "≠"} '${b[j - 1]}'` });
      if (eq) {
        dp[i][j] = dp[i - 1][j - 1];
        t.put(i, j, dp[i][j], "done");
        t.step("same", "UPDATE", `dp[${i}][${j}] = dp[${i - 1}][${j - 1}] = ${dp[i][j]}: matching letters cost nothing; the answer is the same as for the shorter prefixes (diagonal arrow).`, { ...view, deps: [{ row: i - 1, col: j - 1 }], caption: `dp[${i}][${j}] = dp[${i - 1}][${j - 1}] = ${dp[i][j]} (no edit)`, ops: [hl(i, j)] });
      } else {
        const rep = dp[i - 1][j - 1];
        const del = dp[i - 1][j];
        const ins = dp[i][j - 1];
        dp[i][j] = 1 + Math.min(rep, del, ins);
        t.put(i, j, dp[i][j], "done");
        const kind = rep <= del && rep <= ins ? `replace '${a[i - 1]}' by '${b[j - 1]}'` : del <= ins ? `delete '${a[i - 1]}'` : `insert '${b[j - 1]}'`;
        t.step("edit", "UPDATE", `dp[${i}][${j}] = 1 + min(replace ${rep}, delete ${del}, insert ${ins}) = 1 + ${Math.min(rep, del, ins)} = ${dp[i][j]}. The cheapest last edit is to ${kind}.`, {
          ...view,
          deps: [{ row: i - 1, col: j - 1 }, { row: i - 1, col: j }, { row: i, col: j - 1 }],
          caption: `dp[${i}][${j}] = 1 + min(↖ ${rep} replace, ↑ ${del} delete, ← ${ins} insert) = ${dp[i][j]}`,
          ops: [hl(i, j)],
        });
      }
    }
    delete t.vars.j;
    t.loops = [ictx(i, false)];
  }
  delete t.vars.i;
  t.loops = [];
  t.step("print", "RESULT", `Prints ${dp[n][m]}: the fewest edits to turn "${a}" into "${b}".`, { row: n, col: m, caption: `edit distance = dp[${n}][${m}] = ${dp[n][m]}`, output: [`${dp[n][m]}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<Input> {
  const p = splitParts(raw, 2, "horse | ros");
  if (!p.ok) return p;
  const a = parseWord(p.value[0], "First word", 1, 5);
  if (!a.ok) return a;
  const b = parseWord(p.value[1], "Second word", 1, 5);
  if (!b.ok) return b;
  return { ok: true, value: { a: a.value, b: b.value } };
}

export const editDistance: Lesson<Input> = {
  slug: "edit-distance",
  title: "Edit Distance",
  category: "Dynamic Programming",
  difficulty: "Hard",
  intro:
    "The edit distance (Levenshtein distance) between two words is the fewest single-letter insertions, deletions and replacements that turn one into the other. dp[i][j] is that distance for the first i letters of a and the first j letters of b. If the last letters match nothing is needed; otherwise take the cheapest of replace, delete or insert, plus one.",
  notice:
    "Three arrows point into a mismatching cell: ↖ replace (diagonal), ↑ delete (from above) and ← insert (from the left). The caption lists all three values and the cell takes the smallest plus one. A match has just the diagonal arrow and costs nothing extra. The first row and column are the cost of building or erasing a whole prefix.",
  complexity: {
    time: "O(n · m)",
    space: "O(n · m)",
    why: "Each of the (n + 1)(m + 1) cells is computed once from three neighbours in constant time.",
  },
  java,
  pseudocode,
  defaultInput: "horse | ros",
  inputHint: "two words (up to 5 letters each), e.g. horse | ros",
  presets: [
    { label: "horse → ros", input: "horse | ros" },
    { label: "kitte → sit", input: "kitte | sit" },
    { label: "Same word (0)", input: "code | code" },
    { label: "Completely different", input: "abc | xyz" },
  ],
  parseInput: parse,
  trace,
};

export default editDistance;
