import { ArrayTracer } from "../engine/arrayTracer";
import { parseIntList, parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";

export type ArraysInput = { arr: number[]; index: number; value: number };

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class ArrayBasics {"],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] arr = {10, 20, 30, 40}; // the input box replaces these values"],
  ["idxdecl", "        int index = 2;"],
  ["valdecl", "        int newValue = 99;"],
  ["len", "        System.out.println(\"length = \" + arr.length);"],
  ["first", "        int first = arr[0];"],
  ["last", "        int last = arr[arr.length - 1];"],
  ["flprint", "        System.out.println(\"first = \" + first + \", last = \" + last);"],
  ["try", "        try {"],
  ["read", "            int old = arr[index];"],
  ["write", "            arr[index] = newValue;"],
  ["wprint", "            System.out.println(\"arr[\" + index + \"]: \" + old + \" -> \" + newValue);"],
  ["catch", "        } catch (ArrayIndexOutOfBoundsException e) {"],
  ["cprint", "            System.out.println(\"Error: \" + e.getMessage());"],
  ["endtry", "        }"],
  ["sum0", "        int sum = 0;"],
  ["for", "        for (int i = 0; i < arr.length; i++) {"],
  ["add", "            sum += arr[i];"],
  ["endfor", "        }"],
  ["print", "        System.out.println(Arrays.toString(arr) + \" sum = \" + sum);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["arrdecl", "  SET arr TO the input array"],
  ["idxdecl", "  SET index TO the position to change"],
  ["valdecl", "  SET newValue TO the value to store"],
  ["len", "  PRINT length(arr)"],
  ["first", "  SET first TO arr[0]"],
  ["last", "  SET last TO arr[length - 1]"],
  ["flprint", "  PRINT first and last"],
  ["try", "  TRY"],
  ["read", "    SET old TO arr[index]   (error if index is outside the array)"],
  ["write", "    SET arr[index] TO newValue"],
  ["wprint", "    PRINT old and newValue"],
  ["catch", "  ON index error"],
  ["cprint", "    PRINT the error message"],
  ["endtry", "  END TRY"],
  ["sum0", "  SET sum TO 0"],
  ["for", "  REPEAT for i FROM 0 WHILE i < length(arr)"],
  ["add", "    ADD arr[i] TO sum"],
  ["endfor", "  END REPEAT"],
  ["print", "  PRINT arr and sum"],
];

const fmt = (a: readonly number[]) => `[${a.join(", ")}]`;

export function trace({ arr, index, value }: ArraysInput): Step[] {
  const t = new ArrayTracer(arr);
  const n = arr.length;
  const out = (s: string) => [s];

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `An array is a row of slots of the same type, stored side by side. arr = ${fmt(arr)} has ${n} slot${n > 1 ? "s" : ""}, numbered from 0.` });
  t.vars.index = index;
  t.emit({ line: "idxdecl", tag: "CONCEPT", say: `index = ${index}: the slot number we will read and change later.` });
  t.vars.newValue = value;
  t.emit({ line: "valdecl", tag: "CONCEPT", say: `newValue = ${value}: the value we will store.` });
  t.emit({ line: "len", tag: "NOTICE", say: `arr.length is ${n}. The last valid index is always length - 1 = ${n - 1}.`, output: out(`length = ${n}`) });

  t.vars.first = arr[0];
  t.setPointer("index", 0);
  t.emit({ line: "first", tag: "UPDATE", say: `arr[0] is the first element: ${arr[0]}. Reading by index is instant, Java jumps straight to the slot.`, ops: [{ t: "highlight", target: t.ref(0) }] });
  t.vars.last = arr[n - 1];
  t.setPointer("index", n - 1);
  t.emit({ line: "last", tag: "UPDATE", say: `arr[arr.length - 1] is the last element: ${arr[n - 1]}.`, ops: [{ t: "highlight", target: t.ref(n - 1) }] });
  t.setPointer("index", undefined);
  t.emit({ line: "flprint", tag: "RESULT", say: "Print both values.", output: out(`first = ${arr[0]}, last = ${arr[n - 1]}`) });

  t.emit({ line: "try", tag: "CONCEPT", say: "try: if the next lines use a bad index, Java throws an exception and jumps to the catch block instead of crashing." });
  const ok = index >= 0 && index < n;
  if (ok) {
    const old = arr[index];
    t.vars.old = old;
    t.setPointer("index", index);
    t.setState(index, "active");
    t.emit({ line: "read", tag: "UPDATE", say: `old = arr[${index}] = ${old}. Index ${index} is inside 0..${n - 1}, so the read works.`, ops: [{ t: "highlight", target: t.ref(index) }] });
    const set = t.setValue(index, value);
    t.emit({ line: "write", tag: "UPDATE", say: `arr[${index}] = ${value}: the old ${old} is overwritten (watch the slot change). The array is now ${fmt(t.values())}.`, ops: [set] });
    t.setState(index, "default");
    t.setPointer("index", undefined);
    t.emit({ line: "wprint", tag: "RESULT", say: "Print what changed.", output: out(`arr[${index}]: ${old} -> ${value}`) });
  } else {
    t.emit({
      line: "read",
      tag: "NOTICE",
      say: `arr[${index}]: there is no slot ${index}, valid indexes are 0..${n - 1}. Java throws ArrayIndexOutOfBoundsException and stops running the try block.`,
    });
    t.emit({ line: "catch", tag: "NOTICE", say: "The catch block handles the exception, so the program keeps going. Note that the write line never ran: the array is unchanged." });
    t.emit({ line: "cprint", tag: "RESULT", say: "Print the exception's message.", output: out(`Error: Index ${index} out of bounds for length ${n}`) });
  }

  let sum = 0;
  t.vars.sum = sum;
  t.emit({ line: "sum0", tag: "UPDATE", say: "sum = 0: now visit every slot with a loop and add them up." });
  const ctx = (i: number, fin: boolean) => ({ id: "for-i", label: "for i", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [ctx(i, !go)];
    t.setPointer("i", go ? i : undefined);
    t.emit({
      line: "for",
      tag: go ? "LOOP" : "NOTICE",
      say: go ? (i === 0 ? `i = 0. Check 0 < arr.length (0 < ${n}) → true.` : `i++ makes i = ${i}. Check ${i} < ${n} → true.`) : `i++ makes i = ${i}. Check ${i} < ${n} → false: every slot was visited, and i never reaches ${n} (an index that does not exist).`,
    });
    if (!go) break;
    const before = sum;
    sum += t.cells[i].value;
    t.vars.sum = sum;
    t.setState(i, "done");
    t.emit({ line: "add", tag: "UPDATE", say: `sum += arr[${i}] → ${before} + ${t.cells[i].value} = ${sum}.` });
  }
  t.loops = [];
  delete t.vars.i;
  t.emit({ line: "print", tag: "RESULT", say: `The loop is over. The array is ${fmt(t.values())} and the sum of its elements is ${sum}.`, output: out(`${fmt(t.values())} sum = ${sum}`) });
  return t.steps;
}

function parse(raw: string) {
  const p = splitParts(raw, 3, "10, 20, 30, 40 | 2 | 99");
  if (!p.ok) return p;
  const list = parseIntList(p.value[0], 10);
  if (!list.ok) return list;
  const idx = parseOneInt(p.value[1], "Index", -99, 99);
  if (!idx.ok) return idx;
  const val = parseOneInt(p.value[2], "New value", -99, 99);
  if (!val.ok) return val;
  return { ok: true as const, value: { arr: list.value, index: idx.value, value: val.value } };
}

export const arraysLesson: Lesson<ArraysInput> = {
  slug: "arrays",
  title: "Arrays",
  category: "Arrays",
  difficulty: "Easy",
  intro:
    "An array stores a fixed number of values of one type in consecutive slots. Every slot has a number (its index) starting at 0, so Java can jump straight to any slot. You can read it, overwrite it, and loop over all of them.",
  notice:
    "Indexes run from 0 to length - 1. Using any other index (try index 7 on a 4-slot array) makes Java throw ArrayIndexOutOfBoundsException. The array's size can never change after it is created.",
  complexity: {
    time: "O(1) per access, O(n) to visit all",
    space: "O(n)",
    why: "Reading or writing arr[i] takes the same time however big the array is, because the position is calculated from i. Visiting every element needs one step per element.",
  },
  java,
  pseudocode,
  defaultInput: "10, 20, 30, 40 | 2 | 99",
  inputHint: "array | index | new value, e.g. 10, 20, 30, 40 | 2 | 99",
  presets: [
    { label: "Change a slot", input: "10, 20, 30, 40 | 2 | 99" },
    { label: "First slot", input: "5, 8, 13 | 0 | -1" },
    { label: "One element", input: "7 | 0 | 70" },
    { label: "Index out of bounds", input: "10, 20, 30, 40 | 7 | 99" },
  ],
  parseInput: parse,
  trace,
};

export default arraysLesson;
