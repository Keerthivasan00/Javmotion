import { RowsTracer } from "../engine/rowsTracer";
import { parseIntList, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

export type PrefixInput = { arr: number[]; l: number; r: number };

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class PrefixSums {"],
  ["bsig", "    static int[] buildPrefix(int[] arr) {"],
  ["alloc", "        int[] prefix = new int[arr.length + 1];"],
  ["for", "        for (int i = 0; i < arr.length; i++) {"],
  ["fill", "            prefix[i + 1] = prefix[i] + arr[i];"],
  ["endfor", "        }"],
  ["bret", "        return prefix;"],
  ["bend", "    }"],
  ["blank1", ""],
  ["rsig", "    static int rangeSum(int[] prefix, int l, int r) {"],
  ["rret", "        return prefix[r + 1] - prefix[l];"],
  ["rend", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {3, 1, 4, 1, 5, 9}; // the input box replaces these values"],
  ["lrdecl", "        int l = 1, r = 4;"],
  ["bcall", "        int[] prefix = buildPrefix(arr);"],
  ["rcall", "        int sum = rangeSum(prefix, l, r);"],
  ["print", "        System.out.println(\"Sum of arr[\" + l + \"..\" + r + \"] = \" + sum);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["bsig", "FUNCTION buildPrefix(arr)"],
  ["alloc", "  CREATE prefix with length(arr) + 1 slots, all 0"],
  ["for", "  REPEAT for i FROM 0 WHILE i < length(arr)"],
  ["fill", "    SET prefix[i + 1] TO prefix[i] + arr[i]"],
  ["endfor", "  END REPEAT"],
  ["bret", "  RETURN prefix"],
  ["rsig", "FUNCTION rangeSum(prefix, l, r)"],
  ["rret", "  RETURN prefix[r + 1] - prefix[l]"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["lrdecl", "  SET l AND r TO the ends of the range"],
  ["bcall", "  SET prefix TO buildPrefix(arr)"],
  ["rcall", "  SET sum TO rangeSum(prefix, l, r)"],
  ["print", "  PRINT sum"],
];

export function trace({ arr, l, r }: PrefixInput): Step[] {
  const t = new RowsTracer();
  const n = arr.length;
  t.addRow("arr", arr);

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array [${arr.join(", ")}].` });
  t.vars.l = l;
  t.vars.r = r;
  t.emit({ line: "lrdecl", tag: "CONCEPT", say: `We will ask for the sum of arr[${l}] to arr[${r}] (both included). A prefix array answers any such question with one subtraction.` });
  t.emit({ line: "bcall", tag: "CONCEPT", say: "main calls buildPrefix(arr): it prepares the prefix array once, up front." });

  t.addRow("prefix", Array(n + 1).fill(0));
  t.emit({ line: "alloc", tag: "CONCEPT", say: `prefix has ${n + 1} slots (one more than arr). prefix[k] will hold the sum of the first k values of arr, so prefix[0] = 0 (the sum of nothing). Java starts every slot at 0.` });

  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    t.ptr("arr", "i", go ? i : undefined);
    t.ptr("prefix", "i", go ? i : undefined);
    t.emit({ line: "for", tag: go ? "LOOP" : "NOTICE", say: go ? `i = ${i}. Check ${i} < arr.length (${i} < ${n}) → true.` : `i = ${i}. Check ${i} < ${n} → false: prefix is complete.` });
    if (!go) break;
    const prev = t.val("prefix", i) as number;
    const sum = prev + arr[i];
    const op = t.put("prefix", i + 1, sum);
    t.state("prefix", i + 1, "done");
    t.emit({
      line: "fill",
      tag: "UPDATE",
      say: `prefix[${i + 1}] = prefix[${i}] + arr[${i}] = ${prev} + ${arr[i]} = ${sum}. Each new entry reuses the previous one, so it is one addition.`,
      ops: [{ t: "highlight", target: t.ref("arr", i) }, { t: "highlight", target: t.ref("prefix", i) }, op],
    });
  }
  t.loops = [];
  delete t.vars.i;
  t.ptr("arr", "i", undefined);
  t.ptr("prefix", "i", undefined);
  t.emit({ line: "bret", tag: "RESULT", say: `buildPrefix returns [${(t.row("prefix").cells.map((c) => c.value) as number[]).join(", ")}].` });

  t.emit({ line: "rcall", tag: "CONCEPT", say: `main calls rangeSum(prefix, ${l}, ${r}). From now on every range question costs O(1).` });
  const hi = t.val("prefix", r + 1) as number;
  const lo = t.val("prefix", l) as number;
  const sum = hi - lo;
  t.stateAll("prefix", undefined);
  t.state("prefix", r + 1, "active");
  t.state("prefix", l, "ruled");
  t.setRanges("arr", [{ id: "range", from: l, to: r, label: `sum = ${sum}`, style: "box", tone: "done" }]);
  t.stateAll("arr", "done", l, r);
  t.vars.sum = sum;
  t.emit({
    line: "rret",
    tag: "RESULT",
    say: `prefix[${r + 1}] - prefix[${l}] = ${hi} - ${lo} = ${sum}. prefix[${r + 1}] is the sum of everything up to index ${r}; subtracting prefix[${l}] removes everything before index ${l}, leaving exactly arr[${l}..${r}].`,
    ops: [{ t: "highlight", target: t.ref("prefix", r + 1) }, { t: "highlight", target: t.ref("prefix", l) }, { t: "return", value: sum }],
  });
  t.emit({ line: "print", tag: "RESULT", say: `println prints “Sum of arr[${l}..${r}] = ${sum}”.`, output: [`Sum of arr[${l}..${r}] = ${sum}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<PrefixInput> {
  const p = splitParts(raw, 2, "3, 1, 4, 1, 5, 9 | 1, 4");
  if (!p.ok) return p;
  const list = parseIntList(p.value[0], 12);
  if (!list.ok) return list;
  const lr = parseIntList(p.value[1], 2, { min: 0, max: list.value.length - 1 });
  if (!lr.ok || lr.value.length !== 2) {
    return { ok: false, error: `After “|” give the range l, r as two indexes between 0 and ${list.value.length - 1}, e.g. 1, 4.` };
  }
  if (lr.value[0] > lr.value[1]) return { ok: false, error: "l must not be bigger than r." };
  return { ok: true, value: { arr: list.value, l: lr.value[0], r: lr.value[1] } };
}

export const prefixSums: Lesson<PrefixInput> = {
  slug: "prefix-sums",
  title: "Prefix Sums",
  category: "Arrays",
  difficulty: "Easy",
  intro:
    "A prefix-sum array stores, at position k, the sum of the first k values. Build it once with one pass; afterwards the sum of any range arr[l..r] is just prefix[r + 1] - prefix[l]: one subtraction, however long the range is.",
  notice:
    "prefix has one extra slot at the front (prefix[0] = 0), so that a range starting at index 0 needs no special case. Each filled slot is green; the two slots used by the final subtraction are highlighted.",
  complexity: {
    time: "O(n) to build, O(1) per query",
    space: "O(n)",
    why: "Building visits each element once. After that, every range sum is two array reads and one subtraction, instead of looping over the range each time (O(n) per query).",
  },
  java,
  pseudocode,
  defaultInput: "3, 1, 4, 1, 5, 9 | 1, 4",
  inputHint: "array | l, r, e.g. 3, 1, 4, 1, 5, 9 | 1, 4",
  presets: [
    { label: "Middle range", input: "3, 1, 4, 1, 5, 9 | 1, 4" },
    { label: "From the start", input: "2, 7, 1, 8 | 0, 2" },
    { label: "Whole array", input: "5, -2, 6 | 0, 2" },
    { label: "Single element", input: "4, 4, 4 | 1, 1" },
  ],
  parseInput: parse,
  trace,
};

export default prefixSums;
