import { RowsTracer } from "../engine/rowsTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";

const java: CodeLines = [
  ["imports", "import java.util.ArrayList;"],
  ["imports2", "import java.util.Arrays;"],
  ["imports3", "import java.util.List;"],
  ["imports4", "import java.util.stream.Collectors;"],
  ["imports5", "import java.util.stream.IntStream;"],
  ["blank0", ""],
  ["class", "public class RadixSort {"],
  ["sig", "    static void radixSort(int[] arr) {"],
  ["max", "        int max = Arrays.stream(arr).max().getAsInt();"],
  ["fexp", "        for (int exp = 1; max / exp > 0; exp *= 10) {"],
  ["alloc", "            List<List<Integer>> buckets = IntStream.range(0, 10).<List<Integer>>mapToObj(d -> new ArrayList<>()).collect(Collectors.toList());"],
  ["dfor", "            for (int x : arr) {"],
  ["dist", "                buckets.get((x / exp) % 10).add(x);"],
  ["dend", "            }"],
  ["idx", "            int idx = 0;"],
  ["bfor", "            for (List<Integer> bucket : buckets) {"],
  ["xfor", "                for (int x : bucket) {"],
  ["collect", "                    arr[idx++] = x;"],
  ["xend", "                }"],
  ["bend", "            }"],
  ["expend", "        }"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {170, 45, 75, 90, 802, 24, 2, 66}; // the input box replaces these values"],
  ["call", "        radixSort(arr);"],
  ["print", "        System.out.println(Arrays.toString(arr));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION radixSort(arr)   (non-negative whole numbers)"],
  ["max", "  SET max TO the biggest value"],
  ["fexp", "  REPEAT for exp = 1, 10, 100 … WHILE max / exp > 0   (one pass per digit)"],
  ["alloc", "    CREATE 10 empty buckets, one for each digit 0 to 9"],
  ["dfor", "    REPEAT for each value x IN arr"],
  ["dist", "      PUT x into the bucket of its current digit (x / exp) mod 10"],
  ["dend", "    END REPEAT"],
  ["idx", "    SET idx TO 0   (next slot of arr)"],
  ["bfor", "    REPEAT for each bucket, from digit 0 to digit 9"],
  ["xfor", "      REPEAT for each value x IN the bucket, in order"],
  ["collect", "        COPY x into arr[idx], then ADD 1 TO idx"],
  ["xend", "      END REPEAT"],
  ["bend", "    END REPEAT"],
  ["expend", "  END REPEAT"],
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["call", "  CALL radixSort(arr)"],
  ["print", "  PRINT arr"],
];

const fmt = (a: readonly (number | string | null)[]) => `[${a.join(", ")}]`;
const place = (exp: number) => (exp === 1 ? "ones" : exp === 10 ? "tens" : "hundreds");

export function trace(input: number[]): Step[] {
  const t = new RowsTracer();
  const n = input.length;
  const max = Math.max(...input);
  const passes = String(max).length;
  t.addRow("arr", input);

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates the array ${fmt(input)}.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls radixSort(arr). Radix Sort sorts by one digit at a time, starting with the ones digit, using ten buckets (one per digit). Each pass keeps the order of the previous one for equal digits." });
  t.vars.max = max;
  t.emit({ line: "max", tag: "UPDATE", say: `max = ${max}. It has ${passes} digit${passes > 1 ? "s" : ""}, so ${passes} pass${passes > 1 ? "es" : ""} are needed.` });

  const expCtx = (exp: number, pass: number, fin: boolean): LoopCtx => ({ id: "for-exp", label: "for exp (digit pass)", iteration: fin ? passes : pass, total: passes, vars: { exp }, finished: fin });
  let pass = 0;
  for (let exp = 1; ; exp *= 10) {
    const go = Math.floor(max / exp) > 0;
    if (go) pass++;
    t.vars.exp = exp;
    t.loops = [expCtx(exp, pass, !go)];
    t.stateAll("arr", undefined);
    t.emit({ line: "fexp", tag: go ? "LOOP" : "RESULT", say: go ? `exp = ${exp}: pass ${pass} of ${passes} sorts by the ${place(exp)} digit. Check max / exp > 0: ${max} / ${exp} = ${Math.floor(max / exp)} > 0 → true.` : `exp = ${exp}. Check max / exp > 0: ${max} / ${exp} = 0 > 0 → false. All ${passes} digit passes are done.` });
    if (!go) break;

    t.addRow("digit", Array(n).fill(null), { label: "digit", index: false });
    t.buckets = Array.from({ length: 10 }, (_, d) => ({ label: String(d), items: [] }));
    t.emit({ line: "alloc", tag: "CONCEPT", say: "Create 10 empty buckets, one for each digit 0 to 9. A bucket is a list: values keep the order in which they arrive." });

    const snapshot = t.row("arr").cells.map((c) => c.value as number);
    const dCtx = (i: number, fin: boolean): LoopCtx => ({ id: "for-d", label: "for x in arr", iteration: fin ? n : i + 1, total: n, vars: { x: fin ? "–" : snapshot[i] }, finished: fin });
    for (let i = 0; ; i++) {
      const g = i < n;
      t.loops = [expCtx(exp, pass, false), dCtx(i, !g)];
      if (g) t.vars.x = snapshot[i];
      else delete t.vars.x;
      t.ptr("arr", "x", g ? i : undefined);
      t.emit({ line: "dfor", tag: g ? "LOOP" : "NOTICE", say: g ? `x = arr[${i}] = ${snapshot[i]}: the next value to put in a bucket.` : `All values are in buckets. Look at the buckets: they are ordered by the ${place(exp)} digit.` });
      if (!g) break;
      const x = snapshot[i];
      const digit = Math.floor(x / exp) % 10;
      t.buckets[digit].items.push({ value: x });
      const put = t.put("digit", i, digit);
      t.emit({ line: "dist", tag: "UPDATE", say: `(x / exp) % 10 = (${x} / ${exp}) % 10 = ${digit}: the ${place(exp)} digit of ${x} is ${digit}, so ${x} goes into bucket ${digit}${t.buckets[digit].items.length > 1 ? `, behind ${t.buckets[digit].items.length - 1} earlier value${t.buckets[digit].items.length > 2 ? "s" : ""}` : ""}.`, ops: [{ t: "highlight", target: t.ref("arr", i) }, put] });
    }
    delete t.vars.x;
    t.ptr("arr", "x", undefined);

    let idx = 0;
    t.vars.idx = idx;
    t.loops = [expCtx(exp, pass, false)];
    t.emit({ line: "idx", tag: "UPDATE", say: "idx = 0: now read the buckets in order 0, 1, 2 … 9 and write the values back into arr from the left." });

    const bCtx = (b: number, fin: boolean): LoopCtx => ({ id: "for-b", label: "for bucket", iteration: fin ? 10 : b + 1, total: 10, vars: { bucket: fin ? "–" : b }, finished: fin });
    for (let b = 0; ; b++) {
      const gb = b < 10;
      t.loops = [expCtx(exp, pass, false), bCtx(b, !gb)];
      if (gb) t.vars.bucket = b;
      else delete t.vars.bucket;
      t.emit({ line: "bfor", tag: gb ? "LOOP" : "NOTICE", say: gb ? `Visit bucket ${b}${t.buckets[b].items.length === 0 ? ": it is empty." : `: it holds ${t.buckets[b].items.map((it) => it.value).join(", ")}.`}` : "All ten buckets were visited." });
      if (!gb) break;
      const items = t.buckets[b].items;
      for (let q = 0; ; q++) {
        const gx = q < items.length;
        t.loops = [expCtx(exp, pass, false), bCtx(b, false), { id: "for-xb", label: "for x in bucket", iteration: gx ? q + 1 : items.length, total: items.length, vars: { x: gx ? items[q].value : "–" }, finished: !gx }];
        if (gx) t.vars.x = items[q].value;
        else delete t.vars.x;
        t.emit({ line: "xfor", tag: gx ? "LOOP" : "NOTICE", say: gx ? `x = ${items[q].value}, the next value in bucket ${b}.` : items.length === 0 ? "The bucket has no values, so the inner loop ends at once." : `The inner loop ends: bucket ${b} is empty again.` });
        if (!gx) break;
        const put = t.put("arr", idx, items[q].value);
        items[q].taken = true;
        t.vars.idx = idx + 1;
        t.ptr("arr", "idx", idx);
        t.emit({ line: "collect", tag: "UPDATE", say: `arr[idx++] = x → arr[${idx}] = ${items[q].value}. The value moves from bucket ${b} back into the array.`, ops: [put] });
        idx++;
      }
      delete t.vars.x;
    }
    delete t.vars.bucket;
    t.ptr("arr", "idx", undefined);
    delete t.vars.idx;
    t.removeRow("digit");
    t.buckets = undefined;
    t.loops = [expCtx(exp, pass, false)];
  }

  t.loops = [];
  t.vars = {};
  for (let k = 0; k < n; k++) t.state("arr", k, "done");
  const out = fmt(t.row("arr").cells.map((c) => c.value));
  t.emit({ line: "print", tag: "RESULT", say: `The array is sorted: ${out}. Each pass was stable, so ordering by the ones digit survived the tens pass for equal tens digits, and so on.`, output: [out] });
  return t.steps;
}

export const radixSort: Lesson<number[]> = {
  slug: "radix-sort",
  title: "Radix Sort",
  category: "Sorting",
  difficulty: "Medium",
  intro:
    "Radix Sort never compares two numbers. It sorts by the last digit, then by the next digit, and so on, each time dropping the values into ten buckets (digits 0 to 9) and reading the buckets back in order. Because every pass keeps equal digits in their previous order, the array is fully sorted after the last digit.",
  notice:
    "Bucket order is arrival order: a value that arrived first is read back first. That stability is why sorting the ones digit first and the tens digit second works. The digit row shows the digit used in the current pass.",
  complexity: {
    time: "O(d × (n + 10))",
    space: "O(n + 10)",
    why: "There is one pass per digit (d digits in the biggest number). Each pass puts every value into a bucket and reads it back out, n steps each, plus visiting the 10 buckets. The buckets hold all n values at once.",
  },
  java,
  pseudocode,
  defaultInput: "170, 45, 75, 90, 802, 24, 2, 66",
  inputHint: "whole numbers 0 to 999, up to 8 of them",
  presets: [
    { label: "Classic", input: "170, 45, 75, 90, 802, 24, 2, 66" },
    { label: "Single digits (1 pass)", input: "5, 3, 8, 1, 9" },
    { label: "Same digits", input: "21, 12, 22, 11" },
    { label: "Single element", input: "0" },
  ],
  parseInput: (raw) => parseIntList(raw, 8, { min: 0, max: 999 }),
  trace,
};

export default radixSort;
