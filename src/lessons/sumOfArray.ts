import type { CodeLines, Lesson, Op, ParseResult, Step } from "../engine/types";

/**
 * Demo lesson used to prove the Phase 2 layout + player end to end.
 * Java being simulated (every line key below is one line of it):
 */
const java: CodeLines = [
  ["class", "public class SumOfArray {"],
  ["sig", "    static int sum(int[] arr) {"],
  ["init", "        int total = 0;"],
  ["for", "        for (int i = 0; i < arr.length; i++) {"],
  ["add", "            total += arr[i];"],
  ["endfor", "        }"],
  ["ret", "        return total;"],
  ["endm", "    }"],
  ["endc", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION sum(arr)"],
  ["init", "  SET total TO 0"],
  ["for", "  FOR EACH index i FROM 0 TO length(arr) - 1"],
  ["add", "    ADD arr[i] TO total"],
  ["endfor", "  END FOR"],
  ["ret", "  RETURN total"],
];

const MAX_LEN = 12;

export function parseArray(raw: string): ParseResult<number[]> {
  const text = raw.trim().replace(/^\[|\]$/g, "");
  if (text.trim() === "") return { ok: false, error: "Enter at least one number, e.g. 4, 7, 1, 9." };
  const parts = text.split(/[\s,]+/).filter(Boolean);
  const nums: number[] = [];
  for (const p of parts) {
    if (!/^-?\d+$/.test(p)) return { ok: false, error: `“${p}” is not a whole number. Use integers separated by commas.` };
    const n = Number(p);
    if (Math.abs(n) > 999) return { ok: false, error: `${n} is too large — keep every value between -999 and 999.` };
    nums.push(n);
  }
  if (nums.length > MAX_LEN) return { ok: false, error: `Too many values (${nums.length}). Use at most ${MAX_LEN}.` };
  return { ok: true, value: nums };
}

const cellId = (k: number) => `c${k}`;

export function trace(arr: number[]): Step[] {
  const steps: Step[] = [];
  const n = arr.length;
  const cells = arr.map((value, k) => ({ id: cellId(k), value }));
  const fmt = `[${arr.join(", ")}]`;

  const push = (s: Omit<Step, "visual" | "ops"> & { ops?: Op[]; pointers?: Record<string, number>; done?: number[] }) => {
    const { ops, pointers, done, ...rest } = s;
    steps.push({
      ...rest,
      ops: ops ?? [],
      visual: { kind: "array", cells, pointers: pointers ?? {}, done: done ?? [] },
    });
  };

  let total = 0;
  push({
    line: "sig",
    tag: "CONCEPT",
    say: `sum(arr) is called with arr = ${fmt}. The method will add up every element and give back one number.`,
    vars: { arr: fmt },
    changed: [],
    loops: [],
  });

  push({
    line: "init",
    tag: "CONCEPT",
    say: "total is the running sum. It starts at 0, because nothing has been added yet.",
    vars: { arr: fmt, total },
    changed: ["total"],
    loops: [],
  });

  const loopCtx = (i: number) => [
    { id: "for-i", label: "for i", iteration: i + 1, total: n, vars: { i } },
  ];

  const added: number[] = [];
  for (let i = 0; i <= n; i++) {
    const check = i < n;
    push({
      line: "for",
      tag: "LOOP",
      say:
        i === 0
          ? `The loop starts: i = 0. Check the condition 0 < ${n} → ${check}.`
          : `i++ makes i = ${i}. Check the condition ${i} < ${n} → ${check}.` +
            (check ? " It is true, so the body runs again." : " It is false, so the loop ends."),
      vars: { arr: fmt, total, i },
      changed: ["i"],
      loops: check ? loopCtx(i) : [],
      pointers: check ? { i } : {},
      done: [...added],
      ops: [
        { t: "pointer", name: "i", from: i === 0 ? undefined : i - 1, to: i },
        {
          t: "compare",
          a: { id: "i" },
          b: { id: "n" },
          result: check,
          text: `${i} < ${n} → ${check}`,
        },
      ],
    });
    if (!check) break;

    const before = total;
    total += arr[i];
    added.push(i);
    push({
      line: "add",
      tag: "UPDATE",
      say: `total += arr[${i}] → ${before} + ${arr[i]} = ${total}.`,
      vars: { arr: fmt, total, i },
      changed: ["total"],
      loops: loopCtx(i),
      pointers: { i },
      done: [...added],
      ops: [{ t: "set", target: { id: "total" }, old: before, value: total }],
    });
  }

  push({
    line: "ret",
    tag: "RESULT",
    say: `The loop is over, so every element has been added. return ${total}.`,
    vars: { arr: fmt, total },
    changed: [],
    loops: [],
    done: arr.map((_, k) => k),
    ops: [{ t: "return", value: total }],
  });

  return steps;
}

export const sumOfArray: Lesson<number[]> = {
  slug: "sum-of-array",
  title: "Sum of Array",
  category: "Arrays",
  difficulty: "Easy",
  intro:
    "Adding up every element of an array is the smallest useful loop in DSA. Keep one running variable, visit each index once, and update the variable as you go.",
  notice:
    "Notice that the for-line runs one more time than the body: the last check (i < arr.length is false) is what ends the loop.",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    why: "We touch each of the n elements exactly once and only keep a single extra variable (total).",
  },
  java,
  pseudocode,
  defaultInput: "4, 7, 1, 9, 3",
  presets: [
    { label: "Small", input: "4, 7, 1, 9, 3" },
    { label: "Negatives", input: "5, -2, 8, -6, 3, 1" },
    { label: "Single", input: "42" },
  ],
  parseInput: parseArray,
  trace,
};
