import { BitsTracer, bitsRow } from "../engine/bitsKit";
import { parseOneInt } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class BitTricks {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 44; // the input box replaces this value"],
  ["even", "        boolean isOdd = (n & 1) == 1;"],
  ["pow2", "        boolean isPow2 = n > 0 && (n & (n - 1)) == 0;"],
  ["low", "        int lowBit = n & -n;"],
  ["x", "        int x = n, ones = 0;"],
  ["while", "        while (x != 0) {"],
  ["kern", "            x = x & (x - 1); // clears lowest set bit"],
  ["inc", "            ones++;"],
  ["endw", "        }"],
  ["print", "        System.out.println(\"odd=\" + isOdd + \" pow2=\" + isPow2 + \" lowBit=\" + lowBit + \" ones=\" + ones);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the input number (1..255)"],
  ["even", "  CHECK odd/even via (n & 1) == 1"],
  ["pow2", "  CHECK power of 2 via n > 0 AND (n & (n − 1)) == 0"],
  ["low", "  ISOLATE lowest 1-bit via n & (−n)"],
  ["x", "  SET x TO n, ones TO 0"],
  ["while", "  REPEAT while x ≠ 0   (Brian Kernighan's bit count)"],
  ["kern", "    CLEAR the lowest 1-bit: x = x & (x − 1)"],
  ["inc", "    INCREMENT ones"],
  ["print", "  PRINT odd, pow2, lowBit, and ones"],
];

export function reference(n: number): { isOdd: boolean; isPow2: boolean; lowBit: number; ones: number } {
  const isOdd = (n & 1) === 1;
  const isPow2 = n > 0 && (n & (n - 1)) === 0;
  const lowBit = n & -n;
  let x = n;
  let ones = 0;
  while (x !== 0) {
    x = x & (x - 1);
    ones++;
  }
  return { isOdd, isPow2, lowBit, ones };
}

export function trace(n: number): Step[] {
  const t = new BitsTracer(8);
  const isOdd = (n & 1) === 1;
  const isPow2 = n > 0 && (n & (n - 1)) === 0;
  const lowBit = n & -n;
  const lowPos = Math.round(Math.log2(lowBit));

  t.vars.n = n;
  t.visual.rows = [bitsRow("n", "n", n, { oneState: "active" })];
  t.visual.caption = `n = ${n}`;
  t.emit({ line: "n", tag: "CONCEPT", say: `Classic bit tricks exploit how binary arithmetic carries and borrows: n − 1 flips the lowest 1-bit and all 0-bits to its right.` });

  t.vars.isOdd = isOdd;
  t.visual.focusBits = [0];
  t.visual.rows = [
    bitsRow("n", "n", n, { states: { 0: isOdd ? "active" : "default" } }),
    bitsRow("one", "1", 1, { states: { 0: "comparing" } }),
    bitsRow("odd", "n & 1", n & 1, { op: "&", states: { 0: isOdd ? "done" : "ruled" } }),
  ];
  t.visual.caption = `(n & 1) == 1 → ${isOdd} (bit 0 decides parity)`;
  t.emit({ line: "even", tag: "COMPARE", say: `Every bit above bit 0 is even (multiple of 2), so n & 1 checks parity: isOdd = ${isOdd}.` });

  t.vars.isPow2 = isPow2;
  t.visual.focusBits = [lowPos];
  t.visual.rows = [
    bitsRow("n", "n", n, { oneState: "active" }),
    bitsRow("nm1", "n - 1", n - 1, { oneState: "comparing" }),
    bitsRow("p2", "n & (n - 1)", n & (n - 1), { op: "&", oneState: isPow2 ? "done" : "moved", states: { [lowPos]: "error" } }),
  ];
  t.visual.caption = `n & (n - 1) = ${n & (n - 1)} → isPow2 = ${isPow2}`;
  t.emit({ line: "pow2", tag: "COMPARE", say: isPow2 ? `n = ${n} has only a single 1-bit, so n & (n - 1) == 0 → power of 2!` : `n & (n - 1) cleared only the lowest 1-bit and left ${n & (n - 1)} ≠ 0 → not a power of 2.` });

  t.vars.lowBit = lowBit;
  const negN = (-n) & 0xff;
  t.visual.focusBits = [lowPos];
  t.visual.rows = [
    bitsRow("n", "n", n, { oneState: "default", states: { [lowPos]: "active" } }),
    bitsRow("neg", "-n (~n + 1)", negN, { oneState: "default", states: { [lowPos]: "comparing" }, decimal: -n }),
    bitsRow("lb", "n & -n", lowBit, { op: "&", oneState: "done" }),
  ];
  t.visual.caption = `lowBit = n & -n = ${lowBit} (2^${lowPos})`;
  t.emit({ line: "low", tag: "UPDATE", say: `Two's complement -n = ~n + 1 matches n ONLY at the lowest set bit (bit ${lowPos}), isolating ${lowBit}.` });

  let x = n;
  let ones = 0;
  t.vars.x = x;
  t.vars.ones = ones;
  t.visual.focusBits = [];
  t.visual.rows = [bitsRow("x", "x", x, { oneState: "active" })];
  t.visual.caption = `Kernighan's popcount: x = ${x}, ones = 0`;
  t.emit({ line: "x", tag: "UPDATE", say: `Start Brian Kernighan's loop: each iteration clears the lowest 1-bit of x, so it runs only as many times as there are 1-bits.` });

  let iter = 0;
  const wctx = (fin: boolean): LoopCtx => ({ id: "while", label: "while x != 0", iteration: iter, vars: { x, ones }, finished: fin });
  for (;;) {
    const go = x !== 0;
    if (go) iter++;
    t.loops = [wctx(!go)];
    t.emit({ line: "while", tag: go ? "LOOP" : "NOTICE", say: go ? `x = ${x} ≠ 0: clear its lowest set bit.` : `x = 0: loop ends! Counted ${ones} set bit${ones === 1 ? "" : "s"}.` });
    if (!go) break;

    const lb = x & -x;
    const pos = Math.round(Math.log2(lb));
    const nextX = x & (x - 1);
    t.visual.focusBits = [pos];
    t.visual.rows = [
      bitsRow("x", "x", x, { oneState: "active", states: { [pos]: "error" } }),
      bitsRow("xm1", "x - 1", x - 1, { oneState: "comparing" }),
      bitsRow("nx", "x & (x - 1)", nextX, { op: "&", oneState: "done", states: { [pos]: "error" } }),
    ];
    x = nextX;
    t.vars.x = x;
    t.visual.caption = `cleared bit ${pos}: x becomes ${x}`;
    t.emit({ line: "kern", tag: "UPDATE", say: `x = x & (x - 1) clears bit ${pos}, leaving x = ${x}.` });

    ones++;
    t.vars.ones = ones;
    t.visual.rows = [bitsRow("x", "x", x, { oneState: "done" })];
    t.visual.focusBits = [];
    t.visual.caption = `ones = ${ones}`;
    t.emit({ line: "inc", tag: "UPDATE", say: `ones++ → ${ones}.` });
  }

  t.loops = [];
  const out = `odd=${isOdd} pow2=${isPow2} lowBit=${lowBit} ones=${ones}`;
  t.visual.rows = [bitsRow("n", "n", n, { oneState: "done" })];
  t.visual.caption = out;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${out}.`, output: [out] });
  return t.steps;
}

export const bitTricks: Lesson<number> = {
  slug: "bit-tricks",
  title: "Bit Tricks",
  category: "Bits",
  difficulty: "Medium",
  intro:
    "Subtracting 1 flips the rightmost 1-bit to 0 and all trailing 0s to 1s. That single property powers parity checks (n & 1), power-of-two tests ((n & (n − 1)) == 0), isolating the lowest set bit (n & -n), and Brian Kernighan's bit counter.",
  notice:
    "During Kernighan's loop, watch the rightmost red bit disappear on every x & (x - 1) step — the loop executes only once per 1-bit instead of 8 or 32 times.",
  complexity: {
    time: "O(set bits)",
    space: "O(1)",
    why: "Parity, power-of-2, and lowest-bit isolation are O(1); Kernighan's loop iterates once per 1-bit in n.",
  },
  java,
  pseudocode,
  defaultInput: "44",
  inputHint: "n (1–255), e.g. 44",
  presets: [
    { label: "44 (00101100)", input: "44" },
    { label: "32 (power of 2)", input: "32" },
    { label: "255 (all ones)", input: "255" },
    { label: "19 (odd)", input: "19" },
  ],
  parseInput: (raw) => parseOneInt(raw, "n", 1, 255),
  trace,
};

export default bitTricks;
