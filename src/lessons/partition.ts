import type { ArrayTracer } from "../engine/arrayTracer";
import type { CodeLines, LoopCtx } from "../engine/types";

/** Lomuto partition + swap helper: the Java shared by Quick Sort and Quickselect (same line keys). */
export const PARTITION_JAVA: CodeLines = [
  ["psig", "    static int partition(int[] arr, int lo, int hi) {"],
  ["pivot", "        int pivot = arr[hi];"],
  ["iinit", "        int i = lo;"],
  ["pfor", "        for (int j = lo; j < hi; j++) {"],
  ["pif", "            if (arr[j] < pivot) {"],
  ["pswap", "                swap(arr, i, j);"],
  ["iinc", "                i++;"],
  ["pendif", "            }"],
  ["pendfor", "        }"],
  ["fswap", "        swap(arr, i, hi);"],
  ["pret", "        return i;"],
  ["pendsig", "    }"],
  ["pblank", ""],
  ["swapsig", "    static void swap(int[] arr, int a, int b) {"],
  ["st1", "        int temp = arr[a];"],
  ["st2", "        arr[a] = arr[b];"],
  ["st3", "        arr[b] = temp;"],
  ["endswap", "    }"],
];

export const PARTITION_PSEUDO: CodeLines = [
  ["psig", "FUNCTION partition(arr, lo, hi)"],
  ["pivot", "  SET pivot TO the last value of the range"],
  ["iinit", "  SET i TO lo   (the next slot for a small value)"],
  ["pfor", "  REPEAT for j FROM lo WHILE j < hi"],
  ["pif", "    IF arr[j] < pivot THEN"],
  ["pswap", "      SWAP arr[i] AND arr[j]"],
  ["iinc", "      MOVE i one slot right"],
  ["pendif", "    END IF"],
  ["pendfor", "  END REPEAT"],
  ["fswap", "  SWAP arr[i] AND the pivot (pivot lands in its final slot)"],
  ["pret", "  RETURN i"],
  ["swapsig", "FUNCTION swap(arr, a, b)   (exchanges two values)"],
  ["st1", "  SAVE arr[a] IN temp"],
  ["st2", "  COPY arr[b] INTO arr[a]"],
  ["st3", "  PUT temp INTO arr[b]"],
];

export const fmtArr = (a: readonly number[]) => `[${a.join(", ")}]`;

/** Cells outside [lo, hi] are ruled out (unless already final); inside they are plain. */
export function refreshRange(t: ArrayTracer, lo: number, hi: number): void {
  for (let k = 0; k < t.n; k++) {
    if (t.states[t.cells[k].id] === "done") continue;
    t.setState(k, k < lo || k > hi ? "ruled" : "default");
  }
}

/**
 * Runs `partition(arr, lo, hi)` line by line. `baseLoops` is whatever loop / call rows are
 * already on screen; the `for j` row is added on top. Returns the pivot's final index.
 * A call to `swap(...)` is one step: its three lines are the temp swap from Bubble Sort.
 */
export function tracePartition(t: ArrayTracer, lo: number, hi: number, baseLoops: LoopCtx[]): number {
  const swapStep = (line: "pswap" | "fswap", a: number, b: number, why: string) => {
    if (a === b) {
      t.emit({ line, tag: "SWAP", say: `swap(arr, ${a}, ${b}): both indexes are the same slot, so nothing moves. ${why}`, ops: [{ t: "highlight", target: t.ref(a) }] });
      return;
    }
    const x = t.cells[a].value;
    const y = t.cells[b].value;
    const op = t.swapSlots(a, b);
    t.emit({ line, tag: "SWAP", say: `swap(arr, ${a}, ${b}): exchange ${x} and ${y} (three lines inside swap: temp = arr[a]; arr[a] = arr[b]; arr[b] = temp). ${why}`, ops: [op] });
  };

  const pivot = t.cells[hi].value;
  t.vars.pivot = pivot;
  t.setState(hi, "active");
  t.setPointer("pivot", hi);
  t.loops = baseLoops;
  t.emit({ line: "pivot", tag: "UPDATE", say: `pivot = arr[${hi}] = ${pivot}: the last value of the range is the pivot. Everything smaller will be moved to its left.`, ops: [{ t: "highlight", target: t.ref(hi) }] });

  let i = lo;
  t.vars.i = i;
  t.setPointer("i", i);
  t.emit({ line: "iinit", tag: "UPDATE", say: `i = lo = ${lo}: i marks the next slot for a value smaller than the pivot. Slots left of i already hold small values.` });

  const ctx = (j: number, fin: boolean): LoopCtx => ({ id: "for-j", label: "for j", iteration: fin ? hi - lo : j - lo + 1, total: hi - lo, vars: { j }, finished: fin });
  for (let j = lo; ; j++) {
    const go = j < hi;
    t.vars.j = j;
    t.loops = [...baseLoops, ctx(j, !go)];
    t.setPointer("j", j);
    if (!go) {
      t.emit({ line: "pfor", tag: "NOTICE", say: `j++ makes j = ${j}. Check ${j} < hi (${j} < ${hi}) → false. Every value was compared with the pivot. Now put the pivot between the small and the big values.` });
      break;
    }
    t.emit({ line: "pfor", tag: "LOOP", say: j === lo ? `The loop starts: j = lo = ${j}. Check ${j} < ${hi} → true.` : `j++ makes j = ${j}. Check ${j} < ${hi} → true.` });
    const v = t.cells[j].value;
    const small = v < pivot;
    t.emit({
      line: "pif",
      tag: "COMPARE",
      say: small ? `Compare arr[${j}] = ${v} with the pivot ${pivot}: ${v} < ${pivot} is true. It belongs on the small side.` : `Compare arr[${j}] = ${v} with the pivot ${pivot}: ${v} < ${pivot} is false. It stays on the big side.`,
      ops: [{ t: "compare", a: t.ref(j), b: t.ref(hi), result: small, text: `${v} < ${pivot} → ${small}` }],
    });
    if (small) {
      swapStep("pswap", i, j, `The small value ${v} joins the small side.`);
      i++;
      t.vars.i = i;
      t.setPointer("i", i);
      t.emit({ line: "iinc", tag: "UPDATE", say: `i++ makes i = ${i}: the small side grew by one.` });
    }
  }
  t.loops = baseLoops;
  swapStep("fswap", i, hi, `The pivot ${pivot} is now in its final sorted position (green).`);
  t.setState(i, "done");
  t.setPointer("pivot", i);
  t.emit({ line: "pret", tag: "RESULT", say: `return i: the pivot ended at index ${i}. Everything left of it is smaller, everything right of it is bigger or equal.`, ops: [{ t: "return", value: i }] });
  for (const k of ["pivot", "i", "j"]) delete t.vars[k];
  for (const k of ["pivot", "i", "j"]) t.setPointer(k, undefined);
  return i;
}
