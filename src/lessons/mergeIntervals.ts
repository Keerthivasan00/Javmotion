import { VisualTracer } from "../engine/baseTracer";
import type { CodeLines, IntervalsVisual, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

export type Interval = [number, number];

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.Arrays;"],
  ["import3", "import java.util.List;"],
  ["blank0", ""],
  ["class", "public class MergeIntervals {"],
  ["sig", "    static List<int[]> merge(int[][] intervals) {"],
  ["sort", "        Arrays.sort(intervals, (p, q) -> p[0] - q[0]);"],
  ["mlist", "        List<int[]> merged = new ArrayList<>();"],
  ["for", "        for (int[] cur : intervals) {"],
  ["last", "            int[] last = merged.isEmpty() ? null : merged.get(merged.size() - 1);"],
  ["if", "            if (last == null || last[1] < cur[0]) {"],
  ["add", "                merged.add(new int[]{cur[0], cur[1]});"],
  ["else", "            } else {"],
  ["extend", "                last[1] = Math.max(last[1], cur[1]);"],
  ["endif", "            }"],
  ["endfor", "        }"],
  ["ret", "        return merged;"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[][] intervals = {{1, 3}, {8, 10}, {2, 6}, {15, 18}}; // the input box replaces these values"],
  ["call", "        List<int[]> result = merge(intervals);"],
  ["print", "        System.out.println(Arrays.deepToString(result.toArray()));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION merge(intervals)"],
  ["sort", "  SORT the intervals by their start"],
  ["mlist", "  CREATE an empty list merged"],
  ["for", "  REPEAT for each interval cur IN the sorted intervals"],
  ["last", "    SET last TO the final interval of merged (or nothing if merged is empty)"],
  ["if", "    IF merged is empty OR last ends BEFORE cur starts THEN"],
  ["add", "      ADD a copy of cur to merged   (a gap: start a new interval)"],
  ["else", "    ELSE"],
  ["extend", "      STRETCH last to end at the later of the two ends   (they overlap)"],
  ["endif", "    END IF"],
  ["endfor", "  END REPEAT"],
  ["ret", "  RETURN merged"],
  ["main", "MAIN"],
  ["arrdecl", "  SET intervals TO the input intervals"],
  ["call", "  SET result TO merge(intervals)"],
  ["print", "  PRINT result"],
];

const f = (i: Interval | undefined) => (i ? `[${i[0]}, ${i[1]}]` : "null");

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

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `main creates ${n} interval${n > 1 ? "s" : ""}: ${input.map(f).join(", ")}. Each is a bar on the number line from its start to its end. Overlapping intervals should be combined.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls merge(intervals)." });

  // stable sort by start, like Java's Arrays.sort on objects
  const order = input.map((iv, k) => ({ k, iv })).sort((p, q) => p.iv[0] - q.iv[0] || p.k - q.k);
  t.visual.items = order.map(({ k }) => item(`i${k}`));
  t.emit({ line: "sort", tag: "UPDATE", say: `Sort by start: ${order.map((o) => f(o.iv)).join(", ")}. After sorting, two intervals can only overlap if they are neighbours, so one left-to-right pass is enough.` });
  t.emit({ line: "mlist", tag: "UPDATE", say: "merged = empty list: the result will be built here." });

  const merged: { id: string; iv: Interval }[] = [];
  const sync = () => (t.visual.merged = merged.map((m) => ({ id: m.id, start: m.iv[0], end: m.iv[1], state: "done" as const })));
  const ctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-cur", label: "for cur in intervals", iteration: fin ? n : i + 1, total: n, vars: { cur: fin ? "–" : f(order[i].iv) }, finished: fin });
  let seq = 0;
  for (let i = 0; ; i++) {
    const go = i < n;
    t.loops = [ctx(i, !go)];
    if (go) {
      t.vars.cur = f(order[i].iv);
      t.visual.current = `i${order[i].k}`;
      item(`i${order[i].k}`).state = "active";
    } else {
      delete t.vars.cur;
      t.visual.current = undefined;
    }
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `cur = ${f(order[i].iv)}: the next interval, in order of start.` : "Every interval has been handled." });
    if (!go) break;

    const cur = order[i].iv;
    const last = merged[merged.length - 1];
    t.vars.last = f(last?.iv);
    t.emit({ line: "last", tag: "UPDATE", say: last ? `last = ${f(last.iv)}, the most recent interval in merged.` : "last = null: merged is still empty." });
    const gap = !last || last.iv[1] < cur[0];
    t.emit({ line: "if", tag: "COMPARE", say: !last ? "last == null → true: nothing to merge with, so cur starts the first merged interval." : gap ? `last[1] < cur[0]: ${last.iv[1]} < ${cur[0]} → true. last ends before cur starts: there is a gap, so they are separate.` : `last[1] < cur[0]: ${last.iv[1]} < ${cur[0]} → false. cur starts at ${cur[0]}, before (or exactly when) last ends at ${last.iv[1]}: they overlap, so they merge.` });
    if (gap) {
      merged.push({ id: `m${seq++}`, iv: [cur[0], cur[1]] });
      sync();
      item(`i${order[i].k}`).state = "done";
      t.vars.last = f(cur);
      t.emit({ line: "add", tag: "UPDATE", say: `merged.add(${f(cur)}): a new interval appears in the result row.` });
    } else {
      t.emit({ line: "else", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      const old = last!.iv[1];
      last!.iv[1] = Math.max(old, cur[1]);
      sync();
      item(`i${order[i].k}`).state = "done";
      t.vars.last = f(last!.iv);
      t.emit({ line: "extend", tag: "UPDATE", say: old >= cur[1] ? `last[1] = max(${old}, ${cur[1]}) = ${old}: cur lies completely inside last, so the end does not change.` : `last[1] = max(${old}, ${cur[1]}) = ${last!.iv[1]}: the merged interval stretches to ${last!.iv[1]}. It is now ${f(last!.iv)}.` });
    }
  }
  t.loops = [];
  delete t.vars.last;
  t.emit({ line: "ret", tag: "RESULT", say: `return merged: ${merged.length} interval${merged.length > 1 ? "s" : ""} remain${merged.length > 1 ? "" : "s"}: ${merged.map((m) => f(m.iv)).join(", ")}.` });
  const text = `[${merged.map((m) => f(m.iv)).join(", ")}]`;
  t.vars = { result: text };
  t.emit({ line: "print", tag: "RESULT", say: `println prints ${text}.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<Interval[]> {
  const text = raw.trim();
  const re = text.includes("[") ? /\[\s*(\d+)\s*,\s*(\d+)\s*\]/g : /(\d+)\s*-\s*(\d+)/g;
  const found = [...text.matchAll(re)];
  const rest = text.replace(re, "").replace(/[\s,;]/g, "");
  if (found.length === 0 || rest !== "") return { ok: false, error: "Write intervals as start-end separated by commas, e.g. 1-3, 2-6, 8-10 (or [1,3] [2,6])." };
  if (found.length > 6) return { ok: false, error: `Too many intervals (${found.length}). Use at most 6.` };
  const out: Interval[] = [];
  for (const m of found) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a > b) return { ok: false, error: `Interval ${a}-${b} ends before it starts.` };
    if (b > 40) return { ok: false, error: "Keep every number at 40 or below so the bars fit." };
    out.push([a, b]);
  }
  return { ok: true, value: out };
}

export const mergeIntervals: Lesson<Interval[]> = {
  slug: "merge-intervals",
  title: "Merge Intervals",
  category: "Arrays",
  difficulty: "Medium",
  intro:
    "Given a list of intervals, merge all that overlap. Sort them by start, then sweep left to right keeping the last merged interval: if the next one starts before (or when) it ends, stretch the end; otherwise there is a gap and a new merged interval begins.",
  notice:
    "Sorting is what makes one pass enough: after sorting by start, an interval can only overlap the last merged interval, never an older one. Touching intervals (one ends exactly where the next starts) are merged too, because last[1] < cur[0] is false.",
  complexity: {
    time: "O(n log n)",
    space: "O(n)",
    why: "Sorting n intervals costs O(n log n); the sweep afterwards looks at each interval once (O(n)). The merged list can hold up to n intervals.",
  },
  java,
  pseudocode,
  defaultInput: "1-3, 8-10, 2-6, 15-18",
  inputHint: "start-end pairs, e.g. 1-3, 8-10, 2-6, 15-18",
  presets: [
    { label: "Classic", input: "1-3, 8-10, 2-6, 15-18" },
    { label: "All overlap", input: "1-10, 2-3, 4-8" },
    { label: "Touching", input: "1-4, 4-5" },
    { label: "Single interval", input: "5-7" },
  ],
  parseInput: parse,
  trace,
};

export default mergeIntervals;
