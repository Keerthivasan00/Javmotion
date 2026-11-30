import { VisualTracer } from "../engine/baseTracer";
import { parseIntList } from "../engine/parse";
import type { BarsVisual, CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class BigO {"],
  ["main", "    public static void main(String[] args) {"],
  ["sizes", "        int[] sizes = {1, 2, 4, 8, 16, 32}; // the input box replaces these values"],
  ["for", "        for (int n : sizes) {"],
  ["c1", "            long constant = 1;                                   // O(1)"],
  ["clog", "            long logarithmic = 32 - Integer.numberOfLeadingZeros(n); // O(log n)"],
  ["cn", "            long linear = n;                                     // O(n)"],
  ["cn2", "            long quadratic = (long) n * n;                       // O(n^2)"],
  ["print", "            System.out.println(\"n=\" + n + \"  O(1)=\" + constant + \"  O(log n)=\" + logarithmic + \"  O(n)=\" + linear + \"  O(n^2)=\" + quadratic);"],
  ["endfor", "        }"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["sizes", "  SET sizes TO the input sizes n"],
  ["for", "  REPEAT for each size n IN sizes"],
  ["c1", "    steps for O(1): always 1"],
  ["clog", "    steps for O(log n): how many times n can be halved, plus 1"],
  ["cn", "    steps for O(n): n"],
  ["cn2", "    steps for O(n²): n times n"],
  ["print", "    PRINT n and the four step counts"],
  ["endfor", "  END REPEAT"],
];

const log2steps = (n: number) => 32 - Math.clz32(n);

export function trace(sizes: number[]): Step[] {
  const t = new VisualTracer<BarsVisual>({
    kind: "bars",
    n: null,
    bars: [
      { id: "o1", label: "O(1)", formula: "1", value: null },
      { id: "olog", label: "O(log n)", formula: "log₂ n + 1", value: null },
      { id: "on", label: "O(n)", formula: "n", value: null },
      { id: "on2", label: "O(n²)", formula: "n × n", value: null },
    ],
  });
  const bar = (id: string) => t.visual.bars.find((b) => b.id === id)!;
  const n = sizes.length;

  t.emit({ line: "sizes", tag: "CONCEPT", say: `We will grow the input size n through ${sizes.join(", ")} and count how many steps each growth rate needs. Big-O describes how that number grows, not how long one step takes.` });
  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-n", label: "for n in sizes", iteration: fin ? n : i + 1, total: n, vars: { n: fin ? "–" : sizes[i] }, finished: fin });

  for (let i = 0; ; i++) {
    const go = i < n;
    t.loops = [ctx(i, !go)];
    if (go) {
      t.vars.n = sizes[i];
      t.visual.n = sizes[i];
    } else delete t.vars.n;
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? (i === 0 ? `n = ${sizes[i]}: the first input size.` : `n grows to ${sizes[i]}. Watch which bars stretch.`) : "Every size has been measured. Look at how differently the four bars grew. (Big-O ignores constant factors: 5n and n + 100 are both just O(n), because for big n only the growth rate matters.)" });
    if (!go) break;
    const v = sizes[i];

    bar("o1").value = 1;
    t.vars.constant = 1;
    t.emit({ line: "c1", tag: "UPDATE", say: `O(1), constant: 1 step, whatever n is. Looking up arr[i] or reading the first element is like this.` });
    const lg = log2steps(v);
    bar("olog").value = lg;
    t.vars.logarithmic = lg;
    t.emit({ line: "clog", tag: "UPDATE", say: `O(log n), logarithmic: n = ${v} can be halved ${lg - 1} time${lg - 1 === 1 ? "" : "s"} before reaching 1, so about ${lg} steps. Binary search is like this: doubling n adds just one step.` });
    bar("on").value = v;
    t.vars.linear = v;
    t.emit({ line: "cn", tag: "UPDATE", say: `O(n), linear: ${v} step${v > 1 ? "s" : ""}. Looping once over n values (linear search, a sum) is like this: doubling n doubles the work.` });
    bar("on2").value = v * v;
    t.vars.quadratic = v * v;
    t.emit({ line: "cn2", tag: "UPDATE", say: `O(n²), quadratic: ${v} × ${v} = ${v * v} steps. Two nested loops over n values (Bubble Sort) are like this: doubling n quadruples the work.${v >= 8 ? ` That is already ${Math.round((v * v) / v)} times more than O(n).` : ""}` });
    t.emit({ line: "print", tag: "RESULT", say: `For n = ${v}: ${1}, ${lg}, ${v} and ${v * v} steps.${i > 0 ? ` Compared with n = ${sizes[i - 1]}, O(n²) grew ${Math.round((v * v) / (sizes[i - 1] * sizes[i - 1]) * 10) / 10}× while O(log n) grew only ${Math.round((lg / log2steps(sizes[i - 1])) * 10) / 10}×.` : ""}`, output: [`n=${v}  O(1)=1  O(log n)=${lg}  O(n)=${v}  O(n^2)=${v * v}`] });
    for (const k of ["constant", "logarithmic", "linear", "quadratic"]) delete t.vars[k];
  }
  return t.steps;
}

function parse(raw: string): ParseResult<number[]> {
  const list = parseIntList(raw, 8, { min: 1, max: 100 });
  if (!list.ok) return list;
  for (let k = 1; k < list.value.length; k++) if (list.value[k] <= list.value[k - 1]) return { ok: false, error: "List the sizes in growing order (each bigger than the one before), so you can watch n grow." };
  return list;
}

export const bigO: Lesson<number[]> = {
  slug: "big-o",
  title: "Big-O",
  category: "Foundations",
  difficulty: "Easy",
  intro:
    "Big-O describes how the number of steps an algorithm needs grows as the input size n grows. This lesson counts the steps for the four most common growth rates, O(1), O(log n), O(n) and O(n²), and lets you watch their bars pull apart as n gets bigger.",
  notice:
    "Compare the bars, not the numbers: at n = 1 all four are the same size, but as n grows the O(n²) bar leaves the others far behind while O(1) and O(log n) barely move. That gap is why the choice of algorithm matters more than a faster computer.",
  complexity: {
    time: "O(1) < O(log n) < O(n) < O(n²)",
    space: "O(1)",
    why: "These are the step counts of the four growth rates as functions of n: 1, log₂ n + 1, n and n × n. Big-O keeps only the fastest-growing part and ignores constant factors.",
  },
  java,
  pseudocode,
  defaultInput: "1, 2, 4, 8, 16, 32",
  inputHint: "growing sizes, e.g. 1, 2, 4, 8, 16, 32",
  presets: [
    { label: "Doubling", input: "1, 2, 4, 8, 16, 32" },
    { label: "Powers of ten", input: "1, 10, 100" },
    { label: "Small steps", input: "1, 2, 3, 4, 5, 6" },
    { label: "Single size", input: "50" },
  ],
  parseInput: parse,
  trace,
};

export default bigO;
