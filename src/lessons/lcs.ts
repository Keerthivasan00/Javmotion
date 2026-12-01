import { DpTracer, hl } from "../engine/dpKit";
import { parseWord, splitParts } from "../engine/parse";
import type { CodeLines, GridCell, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class LCS {"],
  ["main", "    public static void main(String[] args) {"],
  ["a", "        String a = \"ABCBD\"; // the input box replaces these strings"],
  ["b", "        String b = \"BDCAB\";"],
  ["n", "        int n = a.length();"],
  ["m", "        int m = b.length();"],
  ["alloc", "        int[][] dp = new int[n + 1][m + 1];"],
  ["ifor", "        for (int i = 1; i <= n; i++) {"],
  ["jfor", "            for (int j = 1; j <= m; j++) {"],
  ["eq", "                if (a.charAt(i - 1) == b.charAt(j - 1)) {"],
  ["match", "                    dp[i][j] = dp[i - 1][j - 1] + 1;"],
  ["else", "                } else {"],
  ["nomatch", "                    dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);"],
  ["endeq", "                }"],
  ["endj", "            }"],
  ["endi", "        }"],
  ["sb", "        StringBuilder sb = new StringBuilder();"],
  ["i0", "        int i = n;"],
  ["j0", "        int j = m;"],
  ["while", "        while (i > 0 && j > 0) {"],
  ["weq", "            if (a.charAt(i - 1) == b.charAt(j - 1)) {"],
  ["wapp", "                sb.append(a.charAt(i - 1));"],
  ["wi", "                i--;"],
  ["wj", "                j--;"],
  ["wup", "            } else if (dp[i - 1][j] >= dp[i][j - 1]) {"],
  ["wiup", "                i--;"],
  ["wleft", "            } else {"],
  ["wjl", "                j--;"],
  ["endw", "            }"],
  ["endwhile", "        }"],
  ["p1", "        System.out.println(\"length = \" + dp[n][m]);"],
  ["p2", "        System.out.println(\"LCS = \" + sb.reverse());"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["a", "  SET a TO the first string"],
  ["b", "  SET b TO the second string"],
  ["n", "  SET n TO the length of a"],
  ["m", "  SET m TO the length of b"],
  ["alloc", "  CREATE a table dp: (n + 1) × (m + 1), all 0"],
  ["ifor", "  REPEAT for each prefix length i of a FROM 1 TO n"],
  ["jfor", "    REPEAT for each prefix length j of b FROM 1 TO m"],
  ["eq", "      IF the last characters a[i − 1] and b[j − 1] are equal THEN"],
  ["match", "        SET dp[i][j] TO dp[i − 1][j − 1] + 1   (extend)"],
  ["nomatch", "        SET dp[i][j] TO the larger of dp[i − 1][j] and dp[i][j − 1]"],
  ["sb", "  CREATE an empty result string"],
  ["i0", "  SET i TO n"],
  ["j0", "  SET j TO m"],
  ["while", "  REPEAT while i > 0 and j > 0   (walk back from the corner)"],
  ["weq", "    IF a[i − 1] equals b[j − 1] THEN"],
  ["wapp", "      APPEND the character to the result"],
  ["wi", "      MOVE i up one"],
  ["wj", "      MOVE j left one"],
  ["wup", "    ELSE IF the cell above is at least the cell on the left THEN"],
  ["wiup", "      MOVE i up one"],
  ["wjl", "    OTHERWISE MOVE j left one"],
  ["p1", "  PRINT the length dp[n][m]"],
  ["p2", "  PRINT the reversed result string"],
];

type Input = { a: string; b: string };

export function reference({ a, b }: Input): { length: number; lcs: string } {
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  let i = n;
  let j = m;
  let s = "";
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) (s += a[i - 1], i--, j--);
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  return { length: dp[n][m], lcs: [...s].reverse().join("") };
}

export function trace({ a, b }: Input): Step[] {
  const n = a.length;
  const m = b.length;
  const cells: GridCell[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => ({ value: 0 as number | string | null, state: i === 0 || j === 0 ? ("done" as const) : ("ruled" as const) })));
  const t = new DpTracer(cells, { rowLabels: ["∅", ...[...a]], colLabels: ["∅", ...[...b]] });
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  t.emit({ line: "a", tag: "CONCEPT", say: `Longest common subsequence of "${a}" and "${b}": the longest sequence of letters that appears in both, in order, but not necessarily next to each other. dp[i][j] = LCS length of the first i letters of a and the first j letters of b.` });
  t.emit({ line: "b", tag: "UPDATE", say: `b = "${b}". Rows of the table are the letters of a, columns the letters of b.` });
  t.vars.n = n;
  t.emit({ line: "n", tag: "UPDATE", say: `n = ${n}: the length of a, so the table has ${n + 1} rows.` });
  t.vars.m = m;
  t.emit({ line: "m", tag: "UPDATE", say: `m = ${m}: the length of b, so the table has ${m + 1} columns.` });
  t.emit({ line: "alloc", tag: "UPDATE", say: `dp is ${n + 1} × ${m + 1}. Row 0 and column 0 mean “one string is empty”: the LCS has length 0 (green). The rest starts at 0 (faint).` });
  const ictx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i (letters of a)", iteration: fin ? n : i, total: n, vars: { i }, finished: fin });
  for (let i = 1; ; i++) {
    const go = i <= n;
    t.vars.i = i;
    t.loops = [ictx(i, !go)];
    t.step("ifor", go ? "LOOP" : "NOTICE", go ? `i = ${i}: use the first ${i} letter${i > 1 ? "s" : ""} of a, ending with '${a[i - 1]}'. Check ${i} <= ${n} → true.` : `i = ${i}: ${i} <= ${n} → false. The table is complete: dp[${n}][${m}] = ${dp[n][m]}.`, { markRow: go ? i : undefined });
    if (!go) break;
    const jctx = (j: number, fin: boolean): LoopCtx => ({ id: "for-j", label: "for j (letters of b)", iteration: fin ? m : j, total: m, vars: { j }, finished: fin });
    for (let j = 1; ; j++) {
      const gj = j <= m;
      t.vars.j = j;
      t.loops = [ictx(i, false), jctx(j, !gj)];
      t.step("jfor", gj ? "LOOP" : "NOTICE", gj ? `j = ${j}: use the first ${j} letter${j > 1 ? "s" : ""} of b, ending with '${b[j - 1]}'. Check ${j} <= ${m} → true.` : `j = ${j}: ${j} <= ${m} → false. Row ${i} is complete.`, { markRow: i, markCol: gj ? j : undefined, row: gj ? i : undefined, col: gj ? j : undefined });
      if (!gj) break;
      const view = { row: i, col: j, markRow: i, markCol: j };
      const eq = a[i - 1] === b[j - 1];
      t.step("eq", "COMPARE", eq ? `a.charAt(${i - 1}) == b.charAt(${j - 1})? '${a[i - 1]}' == '${b[j - 1]}' → true: a common letter.` : `a.charAt(${i - 1}) == b.charAt(${j - 1})? '${a[i - 1]}' == '${b[j - 1]}' → false: different letters.`, { ...view, caption: `'${a[i - 1]}' ${eq ? "=" : "≠"} '${b[j - 1]}'` });
      if (eq) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        t.put(i, j, dp[i][j], "done");
        t.step("match", "UPDATE", `dp[${i}][${j}] = dp[${i - 1}][${j - 1}] + 1 = ${dp[i - 1][j - 1]} + 1 = ${dp[i][j]}. The shared letter '${a[i - 1]}' extends the best common subsequence of the two shorter prefixes (diagonal arrow).`, { ...view, deps: [{ row: i - 1, col: j - 1 }], caption: `dp[${i}][${j}] = dp[${i - 1}][${j - 1}] + 1 = ${dp[i][j]}`, ops: [hl(i, j)] });
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        t.put(i, j, dp[i][j], "done");
        t.step("nomatch", "UPDATE", `dp[${i}][${j}] = max(dp[${i - 1}][${j}], dp[${i}][${j - 1}]) = max(${dp[i - 1][j]}, ${dp[i][j - 1]}) = ${dp[i][j]}. Drop the last letter of a or of b, whichever leaves the longer answer.`, { ...view, deps: [{ row: i - 1, col: j }, { row: i, col: j - 1 }], caption: `dp[${i}][${j}] = max(${dp[i - 1][j]} above, ${dp[i][j - 1]} left) = ${dp[i][j]}`, ops: [hl(i, j)] });
      }
    }
    delete t.vars.j;
    t.loops = [ictx(i, false)];
  }
  delete t.vars.i;
  t.loops = [];
  t.emit({ line: "sb", tag: "CONCEPT", say: "The table gives the length. To recover the letters, walk back from the bottom-right corner: a diagonal move is a letter of the LCS." });
  let i = n;
  let j = m;
  t.vars.i = i;
  t.step("i0", "UPDATE", `i = n = ${n}: start the walk at the last row.`, { row: i, col: j });
  t.vars.j = j;
  t.step("j0", "UPDATE", `j = m = ${m}: and at the last column.`, { row: i, col: j });
  let s = "";
  let order = 0;
  let walked = 0;
  const walkCtx = (fin: boolean): LoopCtx => ({ id: "while", label: "while i > 0 && j > 0", iteration: walked, vars: { i, j }, finished: fin });
  for (;;) {
    const go = i > 0 && j > 0;
    if (go) walked++;
    t.vars.i = i;
    t.vars.j = j;
    t.loops = [walkCtx(!go)];
    t.step("while", go ? "LOOP" : "NOTICE", go ? `i = ${i}, j = ${j}: i > 0 && j > 0 → true, keep walking back.` : `i = ${i}, j = ${j}: i > 0 && j > 0 → false. The walk is finished.`, { row: go ? i : undefined, col: go ? j : undefined });
    if (!go) break;
    const eq = a[i - 1] === b[j - 1];
    t.step("weq", "COMPARE", eq ? `'${a[i - 1]}' == '${b[j - 1]}' → true: this letter is part of the LCS.` : `'${a[i - 1]}' == '${b[j - 1]}' → false: not a common letter here, so move toward the larger neighbour.`, { row: i, col: j, caption: `'${a[i - 1]}' ${eq ? "=" : "≠"} '${b[j - 1]}'` });
    if (eq) {
      s += a[i - 1];
      order++;
      t.put(i, j, dp[i][j], "active");
      t.visual.cells[i][j].order = order;
      t.step("wapp", "UPDATE", `sb.append('${a[i - 1]}'): the letter is added (the string is built backwards, so it is reversed at the end). sb = "${s}".`, { row: i, col: j, caption: `sb = "${s}"` });
      i--;
      t.vars.i = i;
      t.step("wi", "UPDATE", `i-- → ${i}: one letter of a is used up.`, { row: i + 1, col: j, caption: `sb = "${s}"` });
      j--;
      t.vars.j = j;
      t.step("wj", "UPDATE", `j-- → ${j}: a diagonal step.`, { row: i, col: j, caption: `sb = "${s}"` });
    } else {
      const up = dp[i - 1][j] >= dp[i][j - 1];
      t.step("wup", "COMPARE", up ? `dp[${i - 1}][${j}] >= dp[${i}][${j - 1}]? ${dp[i - 1][j]} >= ${dp[i][j - 1]} → true: the answer came from above.` : `dp[${i - 1}][${j}] >= dp[${i}][${j - 1}]? ${dp[i - 1][j]} >= ${dp[i][j - 1]} → false: the answer came from the left.`, { row: i, col: j, deps: [{ row: i - 1, col: j }, { row: i, col: j - 1 }], caption: `above ${dp[i - 1][j]} ${up ? "≥" : "<"} left ${dp[i][j - 1]}` });
      if (up) {
        i--;
        t.vars.i = i;
        t.step("wiup", "UPDATE", `i-- → ${i}: move up (drop the last letter of a).`, { row: i, col: j });
      } else {
        j--;
        t.vars.j = j;
        t.step("wjl", "UPDATE", `j-- → ${j}: move left (drop the last letter of b).`, { row: i, col: j });
      }
    }
  }
  const lcs = [...s].reverse().join("");
  t.loops = [walkCtx(true)];
  delete t.vars.i;
  delete t.vars.j;
  t.step("p1", "RESULT", `Prints length = ${dp[n][m]}.`, { row: n, col: m, caption: `length = dp[${n}][${m}] = ${dp[n][m]}`, output: [`length = ${dp[n][m]}`] });
  t.step("p2", "RESULT", `Prints LCS = ${lcs}: the letters collected on the walk, reversed.`, { caption: `LCS = "${lcs}"`, output: [`LCS = ${lcs}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<Input> {
  const p = splitParts(raw, 2, "ABCBD | BDCAB");
  if (!p.ok) return p;
  const a = parseWord(p.value[0], "First string", 1, 6);
  if (!a.ok) return a;
  const b = parseWord(p.value[1], "Second string", 1, 6);
  if (!b.ok) return b;
  return { ok: true, value: { a: a.value, b: b.value } };
}

export const lcs: Lesson<Input> = {
  slug: "lcs",
  title: "LCS",
  category: "Dynamic Programming",
  difficulty: "Hard",
  intro:
    "The longest common subsequence of two strings is the longest sequence of letters that appears in both in the same order, not necessarily contiguously. dp[i][j] is the LCS length of the first i letters of one string and the first j letters of the other: equal last letters extend the diagonal, otherwise the better of dropping one letter.",
  notice:
    "Row and column headers are the letters. A matching pair draws one diagonal arrow (+1); a mismatch draws two arrows (above and left) and keeps the larger. In the second phase the walk back from the corner collects the letters: numbered blue cells are the LCS letters, last one first.",
  complexity: {
    time: "O(n · m)",
    space: "O(n · m)",
    why: "Each of the (n + 1)(m + 1) cells is filled once from at most three neighbours; the walk back takes at most n + m steps.",
  },
  java,
  pseudocode,
  defaultInput: "ABCBD | BDCAB",
  inputHint: "two words (up to 6 letters each), e.g. ABCBD | BDCAB",
  presets: [
    { label: "ABCBD · BDCAB", input: "ABCBD | BDCAB" },
    { label: "AGGTA · GXTXA", input: "AGGTA | GXTXA" },
    { label: "Same strings", input: "CODE | CODE" },
    { label: "Nothing in common", input: "ABC | XYZ" },
  ],
  parseInput: parse,
  trace,
};

export default lcs;
