import { CallTracer } from "../engine/callTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";
import { forLoop, listStrip, listText, pathLabel, strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.List;"],
  ["blank0", ""],
  ["class", "public class Permutations {"],
  ["decl", "    static void permute(int[] a, boolean[] used, List<Integer> cur) {"],
  ["base", "        if (cur.size() == a.length) {"],
  ["print", "            System.out.println(cur);"],
  ["rbase", "            return;"],
  ["endif", "        }"],
  ["for", "        for (int i = 0; i < a.length; i++) {"],
  ["skip", "            if (used[i]) {"],
  ["cont", "                continue;"],
  ["endskip", "            }"],
  ["mark", "            used[i] = true;"],
  ["add", "            cur.add(a[i]);"],
  ["rec", "            permute(a, used, cur);"],
  ["rem", "            cur.remove(cur.size() - 1);"],
  ["unmark", "            used[i] = false;"],
  ["endfor", "        }"],
  ["end", "    }"],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        int[] a = {1, 2, 3}; // the input box replaces these values"],
  ["go", "        permute(a, new boolean[a.length], new ArrayList<>());"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["decl", "FUNCTION permute(a, used, cur)"],
  ["base", "  IF cur holds every element THEN"],
  ["print", "    PRINT cur"],
  ["rbase", "    RETURN"],
  ["for", "  REPEAT for each index i of a"],
  ["skip", "    IF a[i] is already in cur THEN"],
  ["cont", "      SKIP to the next i"],
  ["mark", "    MARK a[i] as used"],
  ["add", "    CHOOSE a[i]: append it to cur"],
  ["rec", "    RECURSE to fill the next position"],
  ["rem", "    UNDO: remove the last element of cur   (backtrack)"],
  ["unmark", "    MARK a[i] as unused again"],
  ["end", "  END FUNCTION (return to the caller)"],
  ["main", "MAIN"],
  ["arr", "  SET a TO the input array"],
  ["go", "  CALL permute(a, nothing used, empty list)"],
];

export function reference(a: number[]): string[] {
  const out: string[] = [];
  const used = a.map(() => false);
  const cur: number[] = [];
  const go = () => {
    if (cur.length === a.length) return void out.push(listText(cur));
    for (let i = 0; i < a.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(a[i]);
      go();
      cur.pop();
      used[i] = false;
    }
  };
  go();
  return out;
}

export function trace(a: number[]): Step[] {
  const t = new CallTracer();
  const n = a.length;
  const cur: number[] = [];
  const used = a.map(() => false);
  const emit: CallTracer["emit"] = (s) => {
    const i = t.top.vars.find(([k]) => k === "i")?.[1] as number | undefined;
    const activeI = i !== undefined && i < n ? i : undefined;
    t.strips = [
      strip("a", a, activeI === undefined ? {} : { [activeI]: "active" }, activeI === undefined ? {} : { i: activeI }),
      strip("used", used.map((u) => (u ? "T" : "F")), Object.fromEntries(used.map((u, k) => [k, u ? "done" : "default"]))),
      listStrip("cur", cur),
    ];
    t.statics.cur = listText(cur);
    t.emit(s);
  };

  function permute(depth: number): void {
    const full = cur.length === n;
    emit({ line: "base", tag: "COMPARE", say: full ? `cur.size() == a.length? ${cur.length} == ${n} → true: every position is filled, cur is a complete permutation.` : `cur.size() == a.length? ${cur.length} == ${n} → false: position ${cur.length} still needs an element.` });
    if (full) {
      emit({ line: "print", tag: "RESULT", say: `Prints ${listText(cur)}: one permutation.`, output: [listText(cur)] });
      t.ret();
      emit({ line: "rbase", tag: "RESULT", say: "return: go back to the caller and try the next element there (backtrack)." });
      return;
    }
    for (let i = 0; ; i++) {
      const go = i < n;
      t.set("i", i);
      t.loop(forLoop("for i", "i", i, n, !go));
      emit({ line: "for", tag: go ? "LOOP" : "NOTICE", say: go ? `i = ${i}: consider a[${i}] = ${a[i]} for position ${depth}. Check ${i} < ${n} → true.` : `i = ${i}: ${i} < ${n} → false. Every element was tried for position ${depth}; this call is finished.` });
      if (!go) break;
      const taken = used[i];
      emit({ line: "skip", tag: "COMPARE", say: taken ? `used[${i}] is true → ${a[i]} is already in cur, so it cannot be used again.` : `used[${i}] is false → ${a[i]} is still available.` });
      if (taken) {
        emit({ line: "cont", tag: "NOTICE", say: `continue: skip ${a[i]} and move to the next i.` });
        continue;
      }
      used[i] = true;
      emit({ line: "mark", tag: "UPDATE", say: `used[${i}] = true: ${a[i]} is now taken.` });
      cur.push(a[i]);
      emit({ line: "add", tag: "UPDATE", say: `CHOOSE: add ${a[i]} → cur = ${listText(cur)}.` });
      t.call("permute", [["size", cur.length]], { label: pathLabel(cur) });
      emit({ line: "rec", tag: "LOOP", say: `Recurse to fill position ${cur.length}: permute(a, used, cur).` });
      permute(depth + 1);
      t.pop();
      emit({ line: "rec", tag: "NOTICE", say: `That call is finished; back in the loop with i = ${i}.` });
      cur.pop();
      emit({ line: "rem", tag: "UPDATE", say: `BACKTRACK: remove ${a[i]} from cur → ${listText(cur)}.` });
      used[i] = false;
      emit({ line: "unmark", tag: "UPDATE", say: `used[${i}] = false: ${a[i]} is available again for the next try.` });
    }
    t.loop(undefined);
    t.ret();
    emit({ line: "end", tag: "RESULT", say: "The method ends; return to the caller." });
  }

  t.call("main", [], { noTree: true });
  t.set("a", listText(a));
  emit({ line: "arr", tag: "CONCEPT", say: `Permutations by backtracking: fill the positions one by one; each position tries every element that is not used yet, recurses, then un-chooses it. ${n} distinct elements give ${n}! orderings.` });
  t.call("permute", [["size", 0]], { label: pathLabel([]) });
  emit({ line: "go", tag: "LOOP", say: "Start the search: permute(a, nothing used, empty list)." });
  permute(0);
  t.pop();
  emit({ line: "go", tag: "RESULT", say: "All permutations were printed." });
  return t.steps;
}

export const permutations: Lesson<number[]> = {
  slug: "permutations",
  title: "Permutations",
  category: "Backtracking",
  difficulty: "Medium",
  intro:
    "A permutation is one ordering of all the elements. Backtracking builds it position by position: a loop tries every element that is not used yet, recurses to fill the next position, and then removes the element again so the next candidate can take its place.",
  notice:
    "The used row shows which elements are already in cur (T). Each call has its own for-loop (one loop row per call on the stack) and its own i. Elements marked T are skipped. After a recursive call returns, the last element is removed and unmarked: that is the backtrack.",
  complexity: {
    time: "O(n · n!)",
    space: "O(n)",
    why: "There are n! permutations, and each takes O(n) to print. Every internal call loops over n elements, but only n + 1 frames are ever active, and used / cur take O(n).",
  },
  java,
  pseudocode,
  defaultInput: "1, 2, 3",
  inputHint: "1–3 different numbers, e.g. 1, 2, 3",
  presets: [
    { label: "[1, 2, 3]", input: "1, 2, 3" },
    { label: "Two elements", input: "5, 8" },
    { label: "Single element", input: "4" },
    { label: "Other digits", input: "7, 3, 9" },
  ],
  parseInput: (raw) => {
    const r = parseIntList(raw, 3, { min: 0, max: 99 });
    if (r.ok && new Set(r.value).size !== r.value.length) return { ok: false, error: "Every number must be different in this lesson (otherwise some permutations repeat)." };
    return r;
  },
  trace,
};

export default permutations;
