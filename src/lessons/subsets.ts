import { CallTracer } from "../engine/callTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";
import { listStrip, listText, pathLabel, strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.List;"],
  ["blank0", ""],
  ["class", "public class Subsets {"],
  ["decl", "    static void subsets(int[] a, int idx, List<Integer> cur) {"],
  ["base", "        if (idx == a.length) {"],
  ["print", "            System.out.println(cur);"],
  ["rbase", "            return;"],
  ["endif", "        }"],
  ["add", "        cur.add(a[idx]);"],
  ["inc", "        subsets(a, idx + 1, cur);"],
  ["rem", "        cur.remove(cur.size() - 1);"],
  ["exc", "        subsets(a, idx + 1, cur);"],
  ["end", "    }"],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        int[] a = {1, 2, 3}; // the input box replaces these values"],
  ["go", "        subsets(a, 0, new ArrayList<>());"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["decl", "FUNCTION subsets(a, idx, cur)"],
  ["base", "  IF every element has been decided THEN"],
  ["print", "    PRINT the current subset"],
  ["rbase", "    RETURN"],
  ["add", "  CHOOSE a[idx]: add it to cur"],
  ["inc", "  RECURSE on the next element (with it)"],
  ["rem", "  UNDO the choice: remove a[idx] from cur   (backtrack)"],
  ["exc", "  RECURSE on the next element (without it)"],
  ["end", "  END FUNCTION (return to the caller)"],
  ["main", "MAIN"],
  ["arr", "  SET a TO the input array"],
  ["go", "  CALL subsets(a, 0, empty list)"],
];

export function reference(a: number[]): string[] {
  const out: string[] = [];
  const cur: number[] = [];
  const go = (i: number) => {
    if (i === a.length) return void out.push(listText(cur));
    cur.push(a[i]);
    go(i + 1);
    cur.pop();
    go(i + 1);
  };
  go(0);
  return out;
}

export function trace(a: number[]): Step[] {
  const t = new CallTracer();
  const n = a.length;
  const cur: number[] = [];
  const emit: CallTracer["emit"] = (s) => {
    const idx = t.top.vars.find(([k]) => k === "idx")?.[1] as number | undefined;
    t.strips = [strip("a", a, idx === undefined ? {} : Object.fromEntries(a.map((_, k) => [k, k < idx ? "done" : k === idx ? "active" : "default"])), idx !== undefined && idx < n ? { idx } : {}), listStrip("cur", cur)];
    t.statics.cur = listText(cur);
    t.emit(s);
  };

  function subsets(idx: number): void {
    const done = idx === n;
    emit({ line: "base", tag: "COMPARE", say: done ? `idx == a.length? ${idx} == ${n} → true: every element has been decided; cur is one complete subset.` : `idx == a.length? ${idx} == ${n} → false: a[${idx}] = ${a[idx]} still has to be decided.` });
    if (done) {
      emit({ line: "print", tag: "RESULT", say: `Prints ${listText(cur)}: one subset. Each path from the root of the tree to a leaf is one include / exclude decision per element.`, output: [listText(cur)] });
      t.ret();
      emit({ line: "rbase", tag: "RESULT", say: "return: this branch is finished, go back to the caller (backtrack)." });
      return;
    }
    cur.push(a[idx]);
    emit({ line: "add", tag: "UPDATE", say: `CHOOSE: add a[${idx}] = ${a[idx]} to cur → ${listText(cur)}.` });
    t.call("subsets", [["idx", idx + 1]], { label: pathLabel(cur) });
    emit({ line: "inc", tag: "LOOP", say: `Recurse with ${a[idx]} included: subsets(a, ${idx + 1}, cur).` });
    subsets(idx + 1);
    t.pop();
    emit({ line: "inc", tag: "NOTICE", say: `The call with ${a[idx]} included is finished; back in subsets(idx = ${idx}).` });
    cur.pop();
    emit({ line: "rem", tag: "UPDATE", say: `BACKTRACK: remove ${a[idx]} from cur → ${listText(cur)}. The list is shared, so every choice must be undone before trying the other branch.` });
    t.call("subsets", [["idx", idx + 1]], { label: pathLabel(cur) });
    emit({ line: "exc", tag: "LOOP", say: `Recurse with ${a[idx]} excluded: subsets(a, ${idx + 1}, cur).` });
    subsets(idx + 1);
    t.pop();
    emit({ line: "exc", tag: "NOTICE", say: `Both branches for a[${idx}] = ${a[idx]} are done.` });
    t.ret();
    emit({ line: "end", tag: "RESULT", say: `The method ends: all subsets that agree with the choices above idx = ${idx} were printed. Return to the caller.` });
  }

  t.call("main", [], { noTree: true });
  t.set("a", listText(a));
  emit({ line: "arr", tag: "CONCEPT", say: `Subsets by backtracking: for every element make a choice, include it or exclude it, recurse for the rest, then undo the choice. ${n} elements give 2^${n} = ${2 ** n} subsets.` });
  t.call("subsets", [["idx", 0]], { label: pathLabel([]) });
  emit({ line: "go", tag: "LOOP", say: "Start the search: subsets(a, 0, empty list)." });
  subsets(0);
  t.pop();
  emit({ line: "go", tag: "RESULT", say: `All ${2 ** n} subsets were printed. The tree has ${2 ** (n + 1) - 1} calls: one per partial choice.` });
  return t.steps;
}

export const subsets: Lesson<number[]> = {
  slug: "subsets",
  title: "Subsets",
  category: "Backtracking",
  difficulty: "Medium",
  intro:
    "Backtracking builds an answer one decision at a time and undoes each decision to try the alternative. For subsets, every element is either in or out: include it and recurse, then remove it again and recurse without it. Every leaf of the recursion tree is one subset.",
  notice:
    "The green cells in the cur row are the elements chosen so far on the path from the root; the tree label of a call is that path (∅ = nothing chosen). After the first recursive call returns, the choice is removed (backtracked) before the second call. Leaves print the subsets in the order shown in the console.",
  complexity: {
    time: "O(n · 2ⁿ)",
    space: "O(n)",
    why: "There are 2ⁿ subsets, and printing each one costs up to n. The recursion is only n + 1 frames deep, and cur holds at most n elements.",
  },
  java,
  pseudocode,
  defaultInput: "1, 2, 3",
  inputHint: "1–4 digits (0–9), e.g. 1, 2, 3",
  presets: [
    { label: "[1, 2, 3]", input: "1, 2, 3" },
    { label: "Two elements", input: "4, 7" },
    { label: "Four elements", input: "1, 2, 3, 4" },
    { label: "Single element", input: "5" },
  ],
  parseInput: (raw) => parseIntList(raw, 4, { min: 0, max: 9 }),
  trace,
};

export default subsets;
