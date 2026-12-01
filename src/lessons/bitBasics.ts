import { BitsTracer, bitsRow, bitsText } from "../engine/bitsKit";
import { parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";

type Input = { n: number; i: number };

const java: CodeLines = [
  ["class", "public class BitBasics {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 13; // the input box replaces these values"],
  ["i", "        int i = 2;"],
  ["mask", "        int mask = 1 << i;"],
  ["get", "        int bit = (n >> i) & 1;"],
  ["set", "        int withSet = n | mask;"],
  ["clr", "        int withClear = n & ~mask;"],
  ["tog", "        int withToggle = n ^ mask;"],
  ["print", "        System.out.println(\"bit=\" + bit + \" set=\" + withSet + \" clear=\" + withClear + \" toggle=\" + withToggle);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the input byte (0..255)"],
  ["i", "  SET i TO the target bit index (0 = rightmost)"],
  ["mask", "  SET mask TO 1 shifted left by i   (only bit i is 1)"],
  ["get", "  GET bit i: shift n right by i, then AND with 1"],
  ["set", "  SET bit i: n OR mask   (forces bit i to 1)"],
  ["clr", "  CLEAR bit i: n AND (NOT mask)   (forces bit i to 0)"],
  ["tog", "  TOGGLE bit i: n XOR mask   (flips bit i)"],
  ["print", "  PRINT all four results"],
];

export function reference({ n, i }: Input): { bit: number; set: number; clear: number; toggle: number } {
  const mask = 1 << i;
  return {
    bit: (n >> i) & 1,
    set: n | mask,
    clear: n & ~mask,
    toggle: n ^ mask,
  };
}

export function trace({ n, i }: Input): Step[] {
  const t = new BitsTracer(8);
  const mask = 1 << i;
  const bit = (n >> i) & 1;
  const withSet = n | mask;
  const withClear = n & ~mask;
  const withToggle = n ^ mask;

  t.vars.n = n;
  t.visual.rows = [bitsRow("n", "n", n, { oneState: "active" })];
  t.visual.caption = `n = ${n} in binary: ${bitsText(n)}`;
  t.emit({ line: "n", tag: "CONCEPT", say: `Every bit k represents 2^k (rightmost bit is index 0). Here n = ${n} (${bitsText(n)}).` });

  t.vars.i = i;
  t.visual.focusBits = [i];
  t.visual.pointers = { i };
  t.visual.caption = `Target bit index i = ${i} (weight 2^${i} = ${1 << i})`;
  t.emit({ line: "i", tag: "UPDATE", say: `i = ${i}: focus on bit column ${i} (worth ${1 << i}).` });

  t.vars.mask = mask;
  t.visual.rows = [
    bitsRow("n", "n", n, { oneState: "default", states: { [i]: "active" } }),
    bitsRow("mask", `1 << ${i}`, mask, { oneState: "active", op: "<<", shift: { dir: "left", amount: i } }),
  ];
  t.visual.caption = `mask = 1 << ${i} = ${mask} (${bitsText(mask)})`;
  t.emit({ line: "mask", tag: "UPDATE", say: `1 << ${i} shifts 1 left by ${i} positions, building a mask with only bit ${i} turned on.` });

  t.vars.bit = bit;
  const shifted = n >> i;
  t.visual.rows = [
    bitsRow("n", "n", n, { states: { [i]: "active" } }),
    bitsRow("sh", `n >> ${i}`, shifted, { oneState: "moved", op: `>> ${i}`, shift: { dir: "right", amount: i } }),
    bitsRow("one", "1", 1, { states: { 0: "comparing" } }),
    bitsRow("bit", `(n >> ${i}) & 1`, bit, { op: "&", states: { 0: bit ? "done" : "error" } }),
  ];
  t.visual.focusBits = [0, i];
  t.visual.caption = `get bit ${i}: (${n} >> ${i}) & 1 = ${bit}`;
  t.emit({ line: "get", tag: "COMPARE", say: `Shift n right by ${i} so bit ${i} lands at bit 0, then & 1 extracts it: bit = ${bit}.` });

  t.vars.withSet = withSet;
  t.visual.focusBits = [i];
  t.visual.rows = [
    bitsRow("n", "n", n, { states: { [i]: "comparing" } }),
    bitsRow("mask", "mask", mask, { oneState: "active" }),
    bitsRow("set", "n | mask", withSet, { op: "|", oneState: "done", states: { [i]: "done" } }),
  ];
  t.visual.caption = `set bit ${i}: ${n} | ${mask} = ${withSet}`;
  t.emit({ line: "set", tag: "UPDATE", say: `OR with mask turns bit ${i} ON (1 | anything = 1) without changing any other bit: ${withSet}.` });

  t.vars.withClear = withClear;
  const invMask = (~mask) & 0xff;
  t.visual.rows = [
    bitsRow("n", "n", n, { states: { [i]: "comparing" } }),
    bitsRow("nmask", "~mask", invMask, { oneState: "default", states: { [i]: "error" } }),
    bitsRow("clr", "n & ~mask", withClear, { op: "&", oneState: "done", states: { [i]: "error" } }),
  ];
  t.visual.caption = `clear bit ${i}: ${n} & ~${mask} = ${withClear}`;
  t.emit({ line: "clr", tag: "UPDATE", say: `~mask flips every bit so only bit ${i} is 0; AND forces bit ${i} to 0 while keeping the rest: ${withClear}.` });

  t.vars.withToggle = withToggle;
  t.visual.rows = [
    bitsRow("n", "n", n, { states: { [i]: "comparing" } }),
    bitsRow("mask", "mask", mask, { oneState: "active" }),
    bitsRow("tog", "n ^ mask", withToggle, { op: "^", oneState: "done", states: { [i]: "active" } }),
  ];
  t.visual.caption = `toggle bit ${i}: ${n} ^ ${mask} = ${withToggle}`;
  t.emit({ line: "tog", tag: "UPDATE", say: `XOR with 1 flips bit ${i} (0→1 or 1→0) and leaves bits XORed with 0 unchanged: ${withToggle}.` });

  const out = `bit=${bit} set=${withSet} clear=${withClear} toggle=${withToggle}`;
  t.visual.caption = out;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${out}.`, output: [out] });
  return t.steps;
}

function parse(raw: string): ParseResult<Input> {
  const p = splitParts(raw, 2, "13 | 2");
  if (!p.ok) return p;
  const n = parseOneInt(p.value[0], "n", 0, 255);
  if (!n.ok) return n;
  const i = parseOneInt(p.value[1], "Bit index i", 0, 7);
  if (!i.ok) return i;
  return { ok: true, value: { n: n.value, i: i.value } };
}

export const bitBasics: Lesson<Input> = {
  slug: "bit-basics-and-masks",
  title: "Bit Basics & Masks",
  category: "Bits",
  difficulty: "Easy",
  intro:
    "Every integer is stored in binary. By shifting 1 left by i positions (1 << i) you build a bit mask that targets just bit i — letting you read, set, clear, or toggle that bit in a single CPU instruction.",
  notice:
    "Bit 0 is the rightmost column (2^0 = 1). Watch the highlighted bit column across &, |, ^, ~, and shift rows as the mask isolates bit i.",
  complexity: {
    time: "O(1)",
    space: "O(1)",
    why: "Each shift and bitwise AND/OR/XOR/NOT operates on all bits of an int in parallel in constant time.",
  },
  java,
  pseudocode,
  defaultInput: "13 | 2",
  inputHint: "n (0–255) | bit index i (0–7), e.g. 13 | 2",
  presets: [
    { label: "n=13, bit 2 (on)", input: "13 | 2" },
    { label: "n=13, bit 1 (off)", input: "13 | 1" },
    { label: "n=42, bit 5", input: "42 | 5" },
    { label: "n=255, bit 7", input: "255 | 7" },
  ],
  parseInput: parse,
  trace,
};

export default bitBasics;
