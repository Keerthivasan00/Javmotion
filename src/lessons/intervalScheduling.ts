import { VisualTracer } from "../engine/baseTracer";
import type { CodeLines, IntervalsVisual, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";
import type { Interval } from "./mergeIntervals";

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.Arrays;"],
  ["import3", "import java.util.List;"],
  ["blank0", ""],
  ["class", "public class IntervalScheduling {"],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        int[][] iv = {{1, 4}, {3, 5}, {0, 6}, {5, 7}, {3, 9}, {5, 9}, {6, 10}, {8, 11}}; // the input box replaces these"],
  ["sort", "        Arrays.sort(iv, (a, b) -> a[1] != b[1] ? Integer.compare(a[1], b[1]) : Integer.compare(a[0], b[0]));"],
  ["res", "        List<int[]> picked = new ArrayList<>();"],
  ["end", "        int lastEnd = Integer.MIN_VALUE;"],
  ["for", "        for (int[] cur : iv) {"],
  ["if", "            if (cur[0] >= lastEnd) {"],
  ["add", "                picked.add(cur);"],
  ["upd", "                lastEnd = cur[1];"],
  ["endif", "            }"],
  ["endf", "        }"],
  ["print", "        System.out.println(\"count = \" + picked.size() + \" picked = \" + Arrays.deepToString(picked.toArray()));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["arr", "  SET iv TO the candidate intervals"],
  ["sort", "  SORT iv by earliest finish time (smallest end first)"],
  ["res", "  CREATE empty list picked"],
  ["end", "  SET lastEnd TO −∞"],
  ["for", "  REPEAT for each interval cur IN sorted iv"],
  ["if", "    IF cur starts at or after lastEnd THEN   (no overlap)"],
  ["add", "      ADD cur to picked"],
  ["upd", "      SET lastEnd TO cur's finish time"],
  ["print", "  PRINT how many intervals were picked and the list"],
];

const fmt = (i: Interval) => `[${i[0]}, ${i[1]}]`;

export function reference(input: Interval[]): Interval[] {
  const sorted = [...input].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const picked: Interval[] = [];
  let lastEnd = -Infinity;
  for (const cur of sorted) {
    if (cur[0] >= lastEnd) {
      picked.push(cur);
      lastEnd = cur[1];
    }
  }
  return picked;
}

export function trace(input: Interval[]): Step[] {
  const n = input.length;
  const min = Math.min(...input.map((i) => i[0]));
  const max = Math.max(...input.map((i) => i[1]));
  const t = new VisualTracer<IntervalsVisual>({
    kind: "intervals",
    min,
    max: Math.max(max, min + 1),
    items: input.map(([start, end], k) => ({ id: `i${k}`, start, end })),
    merged: [],
  });
  const item = (id: string) => t.visual.items.find((x) => x.id === id)!;

  t.emit({ line: "arr", tag: "CONCEPT", say: `Interval Scheduling: pick the maximum number of non-overlapping intervals. Greedy rule: always take the compatible interval that finishes earliest.` });

  const order = input.map((iv, k) => ({ k, iv })).sort((a, b) => a.iv[1] - b.iv[1] || a.iv[0] - b.iv[0] || a.k - b.k);
  t.visual.items = order.map(({ k }) => item(`i${k}`));
  t.emit({ line: "sort", tag: "UPDATE", say: `Sort by end time: ${order.map((o) => fmt(o.iv)).join(", ")}. Finishing earliest leaves maximum room for later intervals.` });
  t.emit({ line: "res", tag: "UPDATE", say: "Create empty list picked." });

  let lastEnd = -Infinity;
  t.vars.lastEnd = "−∞";
  t.emit({ line: "end", tag: "UPDATE", say: "lastEnd = −∞: nothing scheduled yet." });

  const picked: { id: string; iv: Interval }[] = [];
  const syncPicked = () => (t.visual.merged = picked.map((p) => ({ id: p.id, start: p.iv[0], end: p.iv[1], state: "done" as const })));
  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-cur", label: "for cur", iteration: fin ? n : i + 1, total: n, vars: { cur: fin ? "–" : fmt(order[i].iv) }, finished: fin });

  for (let i = 0; ; i++) {
    const go = i < n;
    t.loops = [ctx(i, !go)];
    if (!go) {
      t.visual.current = undefined;
      delete t.vars.cur;
      t.emit({ line: "for", tag: "NOTICE", say: "All candidate intervals checked." });
      break;
    }
    const { k, iv } = order[i];
    const id = `i${k}`;
    t.vars.cur = fmt(iv);
    t.visual.current = id;
    item(id).state = "active";
    t.emit({ line: "for", tag: "LOOP", say: `Next candidate: ${fmt(iv)}.` });

    const fits = iv[0] >= lastEnd;
    t.emit({
      line: "if",
      tag: "COMPARE",
      say: fits
        ? `${iv[0]} >= ${lastEnd === -Infinity ? "−∞" : lastEnd} → true! ${fmt(iv)} does not overlap with what we already picked.`
        : `${iv[0]} >= ${lastEnd} → false! Starts before ${lastEnd}, so it overlaps — rule it out.`,
    });
    if (fits) {
      picked.push({ id: `p-${picked.length}`, iv });
      item(id).state = "done";
      syncPicked();
      t.emit({ line: "add", tag: "UPDATE", say: `Pick ${fmt(iv)} (total picked: ${picked.length}).` });
      lastEnd = iv[1];
      t.vars.lastEnd = lastEnd;
      t.emit({ line: "upd", tag: "UPDATE", say: `lastEnd = ${lastEnd}: future intervals must start at or after ${lastEnd}.` });
    } else {
      item(id).state = "ruled";
    }
  }

  t.loops = [];
  const listText = `[${picked.map((p) => fmt(p.iv)).join(", ")}]`;
  const out = `count = ${picked.length} picked = ${listText}`;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${out}.`, output: [out] });
  return t.steps;
}

function parse(raw: string): ParseResult<Interval[]> {
  const matches = [...raw.trim().matchAll(/(-?\d+)\s*[-,:]\s*(-?\d+)/g)];
  const cleaned = raw.trim().replace(/[[\](),\s;-]/g, "");
  if (!matches.length || !/^\d+$/.test(cleaned.replace(/-/g, ""))) {
    return { ok: false, error: "Write intervals like “1-4, 3-5, 5-7, 6-10” (or “[1,4] [3,5]”)." };
  }
  if (matches.length > 8) return { ok: false, error: `Too many intervals (${matches.length}). Use at most 8.` };
  const ivs: Interval[] = [];
  for (const m of matches) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a < 0 || b > 30) return { ok: false, error: "Keep interval endpoints between 0 and 30." };
    if (a >= b) return { ok: false, error: `Interval [${a}, ${b}] needs start < end.` };
    ivs.push([a, b]);
  }
  return { ok: true, value: ivs };
}

export const intervalScheduling: Lesson<Interval[]> = {
  slug: "interval-scheduling",
  title: "Interval Scheduling",
  category: "Greedy",
  difficulty: "Medium",
  intro:
    "Given tasks with start and finish times, how many non-overlapping tasks can one person finish? The greedy choice is to sort by finish time and always pick the next task that starts at or after the previous task finishes.",
  notice:
    "After sorting by right endpoint, each bar is checked in order: accepted tasks turn green and appear on the timeline below, while overlapping bars are ruled out.",
  complexity: {
    time: "O(n log n)",
    space: "O(n)",
    why: "Sorting the n intervals by finish time takes O(n log n); the greedy scan takes O(n).",
  },
  java,
  pseudocode,
  defaultInput: "1-4, 3-5, 0-6, 5-7, 3-9, 5-9, 6-10, 8-11",
  inputHint: "1–8 intervals start-end (0..30), e.g. 1-4, 3-5, 0-6, 5-7, 3-9, 5-9, 6-10, 8-11",
  presets: [
    { label: "8 classic activities", input: "1-4, 3-5, 0-6, 5-7, 3-9, 5-9, 6-10, 8-11" },
    { label: "Short beats long", input: "0-10, 1-3, 4-6, 7-9" },
    { label: "All overlapping", input: "1-5, 2-6, 3-7, 4-8" },
    { label: "Touching ends", input: "1-3, 3-5, 5-8, 2-6" },
  ],
  parseInput: parse,
  trace,
};

export default intervalScheduling;
