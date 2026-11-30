import { RowsTracer } from "../engine/rowsTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class ArrayListDemo {"],
  ["cls", "    static class MyArrayList {"],
  ["fdata", "        int[] data = new int[2];"],
  ["fsize", "        int size = 0;"],
  ["blank0", ""],
  ["add", "        void add(int value) {"],
  ["chk", "            if (size == data.length) {"],
  ["growcall", "                grow();"],
  ["endchk", "            }"],
  ["write", "            data[size] = value;"],
  ["inc", "            size++;"],
  ["endadd", "        }"],
  ["blank1", ""],
  ["grow", "        void grow() {"],
  ["alloc", "            int[] bigger = new int[data.length * 2];"],
  ["cfor", "            for (int i = 0; i < size; i++) {"],
  ["copy", "                bigger[i] = data[i];"],
  ["endcfor", "            }"],
  ["assign", "            data = bigger;"],
  ["endgrow", "        }"],
  ["endcls", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["newlist", "        MyArrayList list = new MyArrayList();"],
  ["valdecl", "        int[] values = {4, 8, 15, 16, 23}; // the input box replaces these values"],
  ["mfor", "        for (int v : values) {"],
  ["calladd", "            list.add(v);"],
  ["endmfor", "        }"],
  ["print", "        System.out.println(\"size = \" + list.size + \", capacity = \" + list.data.length);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["cls", "CLASS MyArrayList"],
  ["fdata", "  data: an array with room for 2 values"],
  ["fsize", "  size: how many slots are used, starts at 0"],
  ["add", "  METHOD add(value)"],
  ["chk", "    IF the array is full (size equals capacity) THEN"],
  ["growcall", "      CALL grow()"],
  ["endchk", "    END IF"],
  ["write", "    SET data[size] TO value"],
  ["inc", "    ADD 1 TO size"],
  ["grow", "  METHOD grow()"],
  ["alloc", "    CREATE bigger: a new array with DOUBLE the capacity"],
  ["cfor", "    REPEAT for i FROM 0 WHILE i < size"],
  ["copy", "      COPY data[i] INTO bigger[i]"],
  ["endcfor", "    END REPEAT"],
  ["assign", "    SET data TO bigger   (the old array is thrown away)"],
  ["main", "MAIN"],
  ["newlist", "  CREATE an empty list"],
  ["valdecl", "  SET values TO the input numbers"],
  ["mfor", "  REPEAT for each v IN values"],
  ["calladd", "    CALL list.add(v)"],
  ["endmfor", "  END REPEAT"],
  ["print", "  PRINT size and capacity"],
];

export function trace(values: number[]): Step[] {
  const t = new RowsTracer();
  const n = values.length;
  let size = 0;
  let cap = 2;
  let seq = 1;
  let dataId = `d${seq}`;
  const base = () => (t.vars.size = size);
  void base;

  t.emit({ line: "newlist", tag: "CONCEPT", say: "new MyArrayList() creates our own tiny ArrayList. Inside it is a plain array (fixed size!) plus a counter size." });
  t.addRow("input", values, { label: "values" });
  t.addRow(dataId, [null, null], { label: "data" });
  t.vars.size = size;
  t.vars.capacity = cap;
  t.emit({ line: "valdecl", tag: "CONCEPT", say: `The backing array data starts with capacity ${cap}: room for ${cap} values, all empty. size = 0 counts the used slots. We will add ${n} number${n > 1 ? "s" : ""}.` });

  const mctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-v", label: "for v", iteration: fin ? n : i + 1, total: n, vars: { v: fin ? "–" : values[i] }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i < n;
    t.loops = [mctx(i, !go)];
    t.ptr("input", "v", go ? i : undefined);
    if (go) t.vars.v = values[i];
    else delete t.vars.v;
    t.emit({ line: "mfor", tag: go ? "LOOP" : "NOTICE", say: go ? `v = values[${i}] = ${values[i]}. There are still numbers to add.` : "No numbers are left to add." });
    if (!go) break;
    const v = values[i];
    t.emit({ line: "calladd", tag: "CONCEPT", say: `list.add(${v}): add ${v} at the end of the list.` });

    const full = size === cap;
    t.ptr(dataId, "size", size);
    t.emit({
      line: "chk",
      tag: "COMPARE",
      say: full ? `Is the array full? size == data.length: ${size} == ${cap} → true. There is no free slot, so the array must grow first.` : `Is the array full? size == data.length: ${size} == ${cap} → false. Slot ${size} is free.`,
    });
    if (full) {
      t.emit({ line: "growcall", tag: "CONCEPT", say: "Call grow(): Java arrays cannot change size, so the list builds a bigger one and copies everything over." });
      const newId = `d${++seq}`;
      t.addRow(newId, Array(cap * 2).fill(null), { label: "bigger" });
      t.vars.bigger = `new int[${cap * 2}]`;
      t.emit({ line: "alloc", tag: "UPDATE", say: `bigger = new int[data.length * 2]: a new array with double the capacity (${cap * 2}). It starts empty.` });
      const cctx = (k: number, fin: boolean): LoopCtx => ({ id: "for-c", label: "for i", iteration: fin ? size : k + 1, total: size, vars: { i: k }, finished: fin });
      for (let k = 0; ; k++) {
        const goc = k < size;
        t.vars.i = k;
        t.loops = [mctx(i, false), cctx(k, !goc)];
        t.ptr(dataId, "i", goc ? k : undefined);
        t.ptr(newId, "i", goc ? k : undefined);
        t.emit({ line: "cfor", tag: goc ? "LOOP" : "NOTICE", say: goc ? `i = ${k}. Check ${k} < size (${k} < ${size}) → true: copy one more value.` : `i = ${k}. Check ${k} < size (${k} < ${size}) → false. All ${size} values were copied.` });
        if (!goc) break;
        const ops = t.move(dataId, k, newId, k);
        t.emit({ line: "copy", tag: "UPDATE", say: `bigger[${k}] = data[${k}] = ${t.val(newId, k)}: the value travels into the new array.`, ops });
      }
      delete t.vars.i;
      t.ptr(dataId, "i", undefined);
      t.ptr(newId, "i", undefined);
      t.loops = [mctx(i, false)];
      t.removeRow(dataId);
      t.row(newId).label = "data";
      t.ptr(newId, "size", size);
      dataId = newId;
      cap *= 2;
      t.vars.capacity = cap;
      delete t.vars.bigger;
      t.emit({ line: "assign", tag: "UPDATE", say: `data = bigger: data now refers to the new array. The old one is unreachable and disappears. Capacity is ${cap}.` });
    }

    const ops = t.move("input", i, dataId, size);
    t.ptr(dataId, "size", size);
    t.emit({ line: "write", tag: "UPDATE", say: `data[size] = value → data[${size}] = ${v}. The new value lands in the first free slot.`, ops });
    size++;
    t.vars.size = size;
    t.ptr(dataId, "size", size);
    t.emit({ line: "inc", tag: "UPDATE", say: `size++ makes size = ${size}. ${size === cap ? "The array is full now: the next add will have to grow it." : `${cap - size} free slot${cap - size > 1 ? "s" : ""} left.`}` });
  }

  t.loops = [];
  t.ptr("input", "v", undefined);
  t.vars = { size, capacity: cap };
  t.emit({ line: "print", tag: "RESULT", say: `println prints “size = ${size}, capacity = ${cap}”. Size counts values; capacity is how many fit before the next grow.`, output: [`size = ${size}, capacity = ${cap}`] });
  return t.steps;
}

export const arrayList: Lesson<number[]> = {
  slug: "arraylist",
  title: "ArrayList",
  category: "Arrays",
  difficulty: "Easy",
  intro:
    "An ArrayList looks like an array that can grow, but inside it is a normal fixed-size array. When it is full, add() creates a new array of double the capacity, copies every value over, and switches to it. This lesson uses a tiny version of that idea.",
  notice:
    "Doubling is the trick: grows get rarer as the list gets bigger (after 2, 4, 8 values …), so adding is O(1) on average even though a single grow copies everything. Empty slots are dashed.",
  complexity: {
    time: "O(1) amortised per add",
    space: "O(n)",
    why: "A grow copies n values, but it only happens after n/2 cheap adds, so the cost per add averages out to a constant. The spare capacity costs at most as much space as the values themselves.",
  },
  java,
  pseudocode,
  defaultInput: "4, 8, 15, 16, 23",
  inputHint: "up to 8 numbers, e.g. 4, 8, 15, 16, 23",
  presets: [
    { label: "Five numbers", input: "4, 8, 15, 16, 23" },
    { label: "Exactly full (2)", input: "6, 1" },
    { label: "Single value", input: "9" },
    { label: "Grows three times", input: "1, 2, 3, 4, 5, 6, 7, 8" },
  ],
  parseInput: (raw) => parseIntList(raw, 8),
  trace,
};

export default arrayList;
