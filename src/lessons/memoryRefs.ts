import { VisualTracer } from "../engine/baseTracer";
import { parseIntList, parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, MemoryVisual, ParseResult, Step } from "../engine/types";

export type MemoryInput = { a: number; arr: number[]; value: number };

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class MemoryDemo {"],
  ["main", "    public static void main(String[] args) {"],
  ["adecl", "        int a = 10;                              // the input box replaces these values"],
  ["bcopy", "        int b = a;"],
  ["bset", "        b = 20;"],
  ["pr1", "        System.out.println(\"a = \" + a + \", b = \" + b);"],
  ["xdecl", "        int[] x = {1, 2, 3};"],
  ["ycopy", "        int[] y = x;"],
  ["yset", "        y[0] = 99;"],
  ["pr2", "        System.out.println(\"x = \" + Arrays.toString(x) + \", y = \" + Arrays.toString(y));"],
  ["ynew", "        y = new int[]{7, 8};"],
  ["pr3", "        System.out.println(\"x = \" + Arrays.toString(x) + \", y = \" + Arrays.toString(y));"],
  ["xnull", "        x = null;"],
  ["print", "        System.out.println(\"x = \" + x);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["adecl", "  SET a TO a whole number"],
  ["bcopy", "  SET b TO a   (the VALUE is copied)"],
  ["bset", "  SET b TO 20"],
  ["pr1", "  PRINT a and b"],
  ["xdecl", "  CREATE an array and let x REFER to it"],
  ["ycopy", "  SET y TO x   (the REFERENCE is copied, not the array)"],
  ["yset", "  SET the first slot of y TO a new value"],
  ["pr2", "  PRINT x and y"],
  ["ynew", "  CREATE a second array and let y REFER to it"],
  ["pr3", "  PRINT x and y"],
  ["xnull", "  SET x TO null   (refers to nothing)"],
  ["print", "  PRINT x"],
];

const fmt = (a: readonly number[]) => `[${a.join(", ")}]`;

export function trace({ a, arr, value }: MemoryInput): Step[] {
  const t = new VisualTracer<MemoryVisual>({ kind: "memory", vars: [], objects: [] });
  const vars = t.visual.vars;
  const v = (name: string) => vars.find((x) => x.name === name)!;
  const second = [7, 8];
  let x: number[] | null = [...arr];
  let y: number[] | null = x;
  const out: string[] = [];

  vars.push({ name: "a", type: "int", value: a });
  t.vars.a = a;
  t.emit({ line: "adecl", tag: "CONCEPT", say: `int a = ${a}: a primitive variable lives on the stack and holds its value directly, here ${a}.` });
  vars.push({ name: "b", type: "int", value: a });
  t.vars.b = a;
  t.emit({ line: "bcopy", tag: "CONCEPT", say: `int b = a: the VALUE ${a} is copied into a brand new variable. b and a are independent boxes.` });
  v("b").value = 20;
  t.vars.b = 20;
  t.emit({ line: "bset", tag: "UPDATE", say: `b = 20 changes only b. a is still ${a}: changing a copy never changes the original.` });
  out.push(`a = ${a}, b = 20`);
  t.emit({ line: "pr1", tag: "RESULT", say: `a = ${a}, b = 20: the two variables really are separate.`, output: [out[out.length - 1]] });

  t.visual.objects.push({ id: "o1", type: "int[]", addr: "@A1", cells: [...arr] });
  vars.push({ name: "x", type: "int[]", ref: "o1" });
  t.vars.x = "→ @A1";
  t.emit({ line: "xdecl", tag: "CONCEPT", say: `An array is an object: it lives on the heap. The variable x on the stack holds only a reference (the arrow) to it, not the ${arr.length} value${arr.length > 1 ? "s" : ""}.` });
  vars.push({ name: "y", type: "int[]", ref: "o1" });
  t.vars.y = "→ @A1";
  t.emit({ line: "ycopy", tag: "CONCEPT", say: "int[] y = x copies the REFERENCE, not the array. There is still only ONE array on the heap, now with two variables pointing at it." });
  x[0] = value;
  t.visual.objects[0].cells[0] = value;
  t.emit({ line: "yset", tag: "SWAP", say: `y[0] = ${value}: follow y's arrow and change the first slot of the array. Because x points to the same array, x sees the change too.` });
  out.push(`x = ${fmt(x)}, y = ${fmt(y)}`);
  t.emit({ line: "pr2", tag: "NOTICE", say: `Both print ${fmt(x)}: a change made through one reference is visible through the other. This is called aliasing.`, output: [out[out.length - 1]] });

  t.visual.objects.push({ id: "o2", type: "int[]", addr: "@A2", cells: [...second] });
  v("y").ref = "o2";
  t.vars.y = "→ @A2";
  y = second;
  t.emit({ line: "ynew", tag: "UPDATE", say: "new int[]{7, 8} creates a second array, and y is re-pointed to it (watch the arrow move). x still points to the first array, which is unchanged." });
  out.push(`x = ${fmt(x)}, y = ${fmt(y)}`);
  t.emit({ line: "pr3", tag: "RESULT", say: `Now x and y refer to different arrays: x = ${fmt(x)}, y = ${fmt(y)}.`, output: [out[out.length - 1]] });

  v("x").ref = null;
  t.visual.objects[0].unreachable = true;
  t.vars.x = "null";
  x = null;
  t.emit({ line: "xnull", tag: "NOTICE", say: "x = null: x refers to nothing. No variable points to the first array anymore, so it is unreachable and Java's garbage collector may free its memory." });
  t.emit({ line: "print", tag: "RESULT", say: "Printing a null reference gives “null”. (Using x[0] now would throw a NullPointerException.)", output: ["x = null"] });
  return t.steps;
}

function parse(raw: string): ParseResult<MemoryInput> {
  const p = splitParts(raw, 3, "10 | 1, 2, 3 | 99");
  if (!p.ok) return p;
  const a = parseOneInt(p.value[0], "The int a", -99, 999);
  if (!a.ok) return a;
  const arr = parseIntList(p.value[1], 4);
  if (!arr.ok) return arr;
  const val = parseOneInt(p.value[2], "The new value", -99, 999);
  if (!val.ok) return val;
  return { ok: true, value: { a: a.value, arr: arr.value, value: val.value } };
}

export const memoryRefs: Lesson<MemoryInput> = {
  slug: "memory-and-references",
  title: "Memory & References",
  category: "Foundations",
  difficulty: "Easy",
  intro:
    "Java keeps two kinds of things in memory. Primitive variables (int, double, boolean …) hold their value directly on the stack. Arrays and objects live on the heap, and a variable holding one only stores a reference, an arrow, to it. Copying a reference does not copy the object.",
  notice:
    "int b = a gives you a second, independent value. int[] y = x gives you a second arrow to the SAME array, so changes through y show up through x. Reassigning y with new, or setting x to null, only moves an arrow; it never changes the array it used to point to.",
  complexity: {
    time: "O(1) per assignment",
    space: "O(n) per array",
    why: "Copying a primitive or a reference takes one step, however big the array it points to is. Only creating the array (new int[n]) costs space proportional to its length.",
  },
  java,
  pseudocode,
  defaultInput: "10 | 1, 2, 3 | 99",
  inputHint: "int a | array | new value, e.g. 10 | 1, 2, 3 | 99",
  presets: [
    { label: "Classic", input: "10 | 1, 2, 3 | 99" },
    { label: "Negatives", input: "-5 | 4, 8 | -1" },
    { label: "Single-slot array", input: "0 | 8 | 8" },
    { label: "Four slots", input: "7 | 1, 2, 3, 4 | 0" },
  ],
  parseInput: parse,
  trace,
};

export default memoryRefs;
