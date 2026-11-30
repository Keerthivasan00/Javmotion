import { RowsTracer } from "../engine/rowsTracer";
import { parseIntList, parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

export type AnswerInput = { piles: number[]; h: number };

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class SearchOnAnswer {"],
  ["sig", "    static int minSpeed(int[] piles, int h) {"],
  ["lo", "        int lo = 1;"],
  ["hi", "        int hi = Arrays.stream(piles).max().getAsInt();"],
  ["while", "        while (lo < hi) {"],
  ["mid", "            int mid = lo + (hi - lo) / 2;"],
  ["ifcan", "            if (canFinish(piles, mid, h)) {"],
  ["sethi", "                hi = mid;"],
  ["else", "            } else {"],
  ["setlo", "                lo = mid + 1;"],
  ["endif", "            }"],
  ["endwhile", "        }"],
  ["ret", "        return lo;"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["csig", "    static boolean canFinish(int[] piles, int speed, int h) {"],
  ["hours0", "        int hours = 0;"],
  ["cfor", "        for (int p : piles) {"],
  ["hadd", "            hours += (p + speed - 1) / speed;"],
  ["cend", "        }"],
  ["cret", "        return hours <= h;"],
  ["csend", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrdecl", "        int[] piles = {3, 6, 7, 11}; // the input box replaces these values"],
  ["hdecl", "        int h = 8;"],
  ["call", "        int speed = minSpeed(piles, h);"],
  ["print", "        System.out.println(\"Minimum speed = \" + speed);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION minSpeed(piles, h)   (smallest speed that finishes in h hours)"],
  ["lo", "  SET lo TO 1   (the slowest possible speed)"],
  ["hi", "  SET hi TO the biggest pile   (always fast enough)"],
  ["while", "  WHILE lo < hi"],
  ["mid", "    SET mid TO the middle speed between lo and hi"],
  ["ifcan", "    IF canFinish(piles, mid, h) THEN"],
  ["sethi", "      mid works: the answer is mid or slower, so hi = mid"],
  ["else", "    ELSE"],
  ["setlo", "      mid is too slow: the answer is faster, so lo = mid + 1"],
  ["endif", "    END IF"],
  ["endwhile", "  END WHILE"],
  ["ret", "  RETURN lo"],
  ["csig", "FUNCTION canFinish(piles, speed, h)"],
  ["hours0", "  SET hours TO 0"],
  ["cfor", "  REPEAT for each pile p IN piles"],
  ["hadd", "    ADD ceil(p / speed) TO hours   (whole hours per pile)"],
  ["cend", "  END REPEAT"],
  ["cret", "  RETURN whether hours <= h"],
  ["main", "MAIN"],
  ["arrdecl", "  SET piles TO the input piles"],
  ["hdecl", "  SET h TO the hours available"],
  ["call", "  SET speed TO minSpeed(piles, h)"],
  ["print", "  PRINT speed"],
];

export function trace({ piles, h }: AnswerInput): Step[] {
  const t = new RowsTracer();
  const n = piles.length;
  const max = Math.max(...piles);
  t.addRow("piles", piles, { label: "piles" });

  t.emit({ line: "arrdecl", tag: "CONCEPT", say: `Imagine ${n} pile${n > 1 ? "s" : ""} of bananas: [${piles.join(", ")}]. Each hour you pick ONE pile and eat up to “speed” bananas from it; leftovers of a pile are not carried to the next hour.` });
  t.vars.h = h;
  t.emit({ line: "hdecl", tag: "CONCEPT", say: `h = ${h}: you have ${h} hours. What is the slowest eating speed that still finishes in time?` });
  t.emit({ line: "call", tag: "CONCEPT", say: "Instead of searching the array, binary search the ANSWER: the speed itself. If speed s is fast enough, any faster speed is too; so “fast enough” flips from false to true exactly once." });

  let lo = 1;
  t.vars.lo = lo;
  t.addRow("speed", Array.from({ length: max }, (_, k) => k + 1), { label: "speeds", indexBase: 1, index: false });
  t.ptr("speed", "lo", lo - 1);
  t.emit({ line: "lo", tag: "UPDATE", say: "lo = 1: eating 1 banana per hour is the slowest sensible speed. The row of candidate speeds is the search space." });
  let hi = max;
  t.vars.hi = hi;
  t.ptr("speed", "hi", hi - 1);
  t.emit({ line: "hi", tag: "UPDATE", say: `hi = ${max}, the biggest pile: at that speed every pile takes exactly one hour, so it works whenever h >= ${n}.` });

  const refresh = () => {
    t.row("speed").cells.forEach((c, k) => {
      const s = k + 1;
      c.state = s < lo || s > hi ? "ruled" : undefined;
    });
    t.ptr("speed", "lo", lo - 1);
    t.ptr("speed", "hi", hi - 1);
  };
  const wCtx = (round: number, fin: boolean): LoopCtx => ({ id: "while-s", label: "while lo < hi", iteration: fin ? round : round + 1, total: Math.ceil(Math.log2(max)) + 1, totalIsMax: true, vars: { lo, hi }, finished: fin });

  for (let round = 0; ; round++) {
    const go = lo < hi;
    t.loops = [wCtx(round, !go)];
    refresh();
    t.emit({ line: "while", tag: go ? "LOOP" : "RESULT", say: go ? `Check lo < hi: ${lo} < ${hi} → true. Speeds ${lo} to ${hi} are still candidates.` : `Check lo < hi: ${lo} < ${hi} → false. Only one candidate is left: speed ${lo}.` });
    if (!go) break;
    const mid = lo + Math.floor((hi - lo) / 2);
    t.vars.mid = mid;
    t.state("speed", mid - 1, "active");
    t.ptr("speed", "mid", mid - 1);
    t.emit({ line: "mid", tag: "UPDATE", say: `mid = lo + (hi - lo) / 2 = ${lo} + (${hi} - ${lo}) / 2 = ${mid}. Try the speed ${mid}: can we finish in ${h} hours?` });
    t.emit({ line: "ifcan", tag: "CONCEPT", say: `Call canFinish(piles, ${mid}, ${h}): add up the hours each pile needs at speed ${mid}.` });

    // ---- canFinish ----
    t.addRow("hours", Array(n).fill(null), { label: "hours", index: false });
    let hours = 0;
    t.vars.speed = mid;
    t.vars.hours = hours;
    t.emit({ line: "hours0", tag: "UPDATE", say: "hours = 0: no time spent yet. The hours row will show how long each pile takes." });
    for (let i = 0; ; i++) {
      const g = i < n;
      t.loops = [wCtx(round, false), { id: "for-p", label: "for p in piles", iteration: g ? i + 1 : n, total: n, vars: { p: g ? piles[i] : "–" }, finished: !g }];
      if (g) t.vars.p = piles[i];
      else delete t.vars.p;
      t.ptr("piles", "p", g ? i : undefined);
      t.emit({ line: "cfor", tag: g ? "LOOP" : "NOTICE", say: g ? `p = piles[${i}] = ${piles[i]}.` : "Every pile has been counted." });
      if (!g) break;
      const need = Math.ceil(piles[i] / mid);
      const put = t.put("hours", i, need);
      hours += need;
      t.vars.hours = hours;
      t.emit({ line: "hadd", tag: "UPDATE", say: `(p + speed - 1) / speed = (${piles[i]} + ${mid} - 1) / ${mid} = ${need} (rounded up): pile ${piles[i]} takes ${need} hour${need > 1 ? "s" : ""}. hours = ${hours}.`, ops: [{ t: "highlight", target: t.ref("piles", i) }, put] });
    }
    delete t.vars.p;
    t.ptr("piles", "p", undefined);
    t.loops = [wCtx(round, false)];
    const ok = hours <= h;
    t.emit({ line: "cret", tag: "COMPARE", say: ok ? `return hours <= h: ${hours} <= ${h} → true. Speed ${mid} is fast enough.` : `return hours <= h: ${hours} <= ${h} → false. Speed ${mid} is too slow.`, ops: [{ t: "return", value: ok }] });
    t.removeRow("hours");
    delete t.vars.hours;
    delete t.vars.speed;
    t.state("speed", mid - 1, undefined);
    t.ptr("speed", "mid", undefined);

    if (ok) {
      hi = mid;
      t.vars.hi = hi;
      refresh();
      t.emit({ line: "sethi", tag: "UPDATE", say: `It works, so the answer is ${mid} or something slower: hi = mid = ${hi}. Speeds above ${hi} are ruled out.` });
    } else {
      t.emit({ line: "else", tag: "NOTICE", say: "canFinish returned false, so the else branch runs." });
      lo = mid + 1;
      t.vars.lo = lo;
      refresh();
      t.emit({ line: "setlo", tag: "UPDATE", say: `Too slow, so the answer must be faster: lo = mid + 1 = ${lo}. Speeds up to ${mid} are ruled out.` });
    }
    delete t.vars.mid;
  }
  t.loops = [];
  t.state("speed", lo - 1, "done");
  t.emit({ line: "ret", tag: "RESULT", say: `return lo = ${lo}: the minimum speed that finishes ${n} pile${n > 1 ? "s" : ""} within ${h} hours.`, ops: [{ t: "return", value: lo }] });
  t.vars = { speed: lo };
  t.emit({ line: "print", tag: "RESULT", say: `println prints “Minimum speed = ${lo}”.`, output: [`Minimum speed = ${lo}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<AnswerInput> {
  const p = splitParts(raw, 2, "3, 6, 7, 11 | 8");
  if (!p.ok) return p;
  const piles = parseIntList(p.value[0], 7, { min: 1, max: 12 });
  if (!piles.ok) return piles;
  const h = parseOneInt(p.value[1], "Hours h", piles.value.length, 99);
  if (!h.ok) return { ok: false, error: `${h.error} (you need at least one hour per pile)` };
  return { ok: true, value: { piles: piles.value, h: h.value } };
}

export const searchOnAnswer: Lesson<AnswerInput> = {
  slug: "binary-search-on-answer",
  title: "Binary Search on Answer",
  category: "Searching",
  difficulty: "Medium",
  intro:
    "Sometimes there is no sorted array to search, but the answer itself lies in a range and a yes/no test is monotonic: if a value works, every bigger value works too. Then binary search the range of possible answers, using the test to decide which half to throw away.",
  notice:
    "The row of speeds is the search space, not the input. Each round tests the middle speed with canFinish (the hours row shows the work), then discards half of the speeds. The test must flip from false to true exactly once for this to be correct.",
  complexity: {
    time: "O(n log M)",
    space: "O(1)",
    why: "The speed range 1..M (M = biggest pile) is halved each round, so about log₂ M rounds run, and each round calls canFinish, which looks at all n piles once.",
  },
  java,
  pseudocode,
  defaultInput: "3, 6, 7, 11 | 8",
  inputHint: "piles | hours, e.g. 3, 6, 7, 11 | 8",
  presets: [
    { label: "Classic", input: "3, 6, 7, 11 | 8" },
    { label: "Tight (h = piles)", input: "4, 9, 6 | 3" },
    { label: "Lots of time", input: "5, 8, 2 | 20" },
    { label: "Single pile", input: "10 | 4" },
  ],
  parseInput: parse,
  trace,
};

export default searchOnAnswer;
