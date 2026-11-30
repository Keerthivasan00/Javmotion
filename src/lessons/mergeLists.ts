import { ListTracer } from "../engine/listTracer";
import { parseIntList, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { listHelpers } from "./listKit";

export type MergeInput = { a: number[]; b: number[] };

const java: CodeLines = [
  ["class", "public class MergeSortedLists {"],
  ["node", "    static class Node {"],
  ["nval", "        int val;"],
  ["nnext", "        Node next;"],
  ["nctor", "        Node(int val) { this.val = val; }"],
  ["nend", "    }"],
  ["blank0", ""],
  ["sig", "    static Node merge(Node l1, Node l2) {"],
  ["dummy", "        Node dummy = new Node(0);"],
  ["tail", "        Node tail = dummy;"],
  ["while", "        while (l1 != null && l2 != null) {"],
  ["if", "            if (l1.val <= l2.val) {"],
  ["link1", "                tail.next = l1;"],
  ["adv1", "                l1 = l1.next;"],
  ["else", "            } else {"],
  ["link2", "                tail.next = l2;"],
  ["adv2", "                l2 = l2.next;"],
  ["endif", "            }"],
  ["tailadv", "            tail = tail.next;"],
  ["endw", "        }"],
  ["rest", "        tail.next = (l1 != null) ? l1 : l2;"],
  ["ret", "        return dummy.next;"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arrA", "        int[] a = {1, 3, 5};"],
  ["arrB", "        int[] b = {2, 4, 6}; // the input box replaces both (each must be sorted)"],
  ["build1", "        Node l1 = build(a);"],
  ["build2", "        Node l2 = build(b);"],
  ["call", "        Node merged = merge(l1, l2);"],
  ["print", "        System.out.println(text(merged));"],
  ["endmain", "    }"],
  ["blank2", ""],
  ["hsig", "    // Setup helpers (not animated): build a list from an array, and print a list."],
  ["bhead", "    static Node build(int[] vals) {"],
  ["bdummy", "        Node dummy = new Node(0);"],
  ["btail", "        Node tail = dummy;"],
  ["bfor", "        for (int v : vals) {"],
  ["bnew", "            tail.next = new Node(v);"],
  ["badv", "            tail = tail.next;"],
  ["bend", "        }"],
  ["bret", "        return dummy.next;"],
  ["bendsig", "    }"],
  ["thead", "    static String text(Node head) {"],
  ["tsb", "        StringBuilder sb = new StringBuilder();"],
  ["tfor", "        for (Node n = head; n != null; n = n.next) {"],
  ["tapp", "            sb.append(n.val).append(\" -> \");"],
  ["tend", "        }"],
  ["tret", "        return sb.append(\"null\").toString();"],
  ["tendsig", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION merge(l1, l2)"],
  ["dummy", "  CREATE a placeholder node dummy   (so the result never starts empty)"],
  ["tail", "  SET tail TO dummy   (the end of the merged list so far)"],
  ["while", "  WHILE both l1 and l2 still have nodes"],
  ["if", "    IF the front of l1 is smaller than or equal to the front of l2 THEN"],
  ["link1", "      POINT tail.next AT l1   (take l1's front node)"],
  ["adv1", "      MOVE l1 TO its next node"],
  ["else", "    ELSE"],
  ["link2", "      POINT tail.next AT l2   (take l2's front node)"],
  ["adv2", "      MOVE l2 TO its next node"],
  ["tailadv", "    MOVE tail TO tail.next   (the merged list grew by one)"],
  ["rest", "  POINT tail.next AT whichever list still has nodes   (hang the leftovers on)"],
  ["ret", "  RETURN dummy.next   (everything after the placeholder)"],
  ["main", "MAIN"],
  ["arrA", "  SET a TO the first sorted list of values"],
  ["arrB", "  SET b TO the second sorted list of values"],
  ["build1", "  BUILD list l1 from a"],
  ["build2", "  BUILD list l2 from b"],
  ["call", "  SET merged TO merge(l1, l2)"],
  ["print", "  PRINT the merged list"],
];

const text = (vals: number[]) => [...vals, "null"].join(" -> ");

export function trace({ a, b }: MergeInput): Step[] {
  const t = new ListTracer(false, [
    { id: "a", label: "list1" },
    { id: "m", label: "merged" },
    { id: "b", label: "list2" },
  ]);
  const { nm, point, drop, whileCtx } = listHelpers(t);
  const idA = (k: number) => `a${k}`;
  const idB = (k: number) => `b${k}`;

  t.emit({ line: "arrA", tag: "CONCEPT", say: `Two sorted lists of values. a = [${a.join(", ")}].` });
  t.emit({ line: "arrB", tag: "CONCEPT", say: `b = [${b.join(", ")}]. We will merge them into one sorted list by relinking the existing nodes: no values are copied.` });
  a.forEach((v, k) => t.add(idA(k), v, "a", { next: k + 1 < a.length ? idA(k + 1) : null }));
  point("l1", idA(0), { lane: "a" });
  t.emit({ line: "build1", tag: "UPDATE", say: `build creates list1 from a: ${text(a)}. l1 points at its first node.` });
  b.forEach((v, k) => t.add(idB(k), v, "b", { next: k + 1 < b.length ? idB(k + 1) : null }));
  point("l2", idB(0), { lane: "b" });
  t.emit({ line: "build2", tag: "UPDATE", say: `build creates list2 from b: ${text(b)}. l2 points at its first node.` });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls merge(l1, l2). The result is built in the bottom row, one node at a time, always taking the smaller front node." });

  let l1: string | null = idA(0);
  let l2: string | null = idB(0);
  t.add("d", "dummy", "m", { dummy: true });
  t.emit({ line: "dummy", tag: "UPDATE", say: "dummy is a placeholder node (dashed). It means the merged list always has a first node to attach to, so we never need a special case for the first pick." });
  let tail = "d";
  point("tail", tail);
  t.emit({ line: "tail", tag: "UPDATE", say: "tail points at the end of the merged list so far: just the dummy." });

  const total = a.length + b.length;
  for (let k = 1; ; k++) {
    const go = l1 !== null && l2 !== null;
    t.loops = [whileCtx("while l1 != null && l2 != null", k, go, total)];
    t.emit({ line: "while", tag: go ? "LOOP" : "RESULT", say: go ? "Both lists still have a front node → true. Compare the two fronts." : l1 === null ? "l1 is null → false. list1 is used up." : "l2 is null → false. list2 is used up." });
    if (!go) break;
    const v1 = t.node(l1!).value as number;
    const v2 = t.node(l2!).value as number;
    const takeFirst = v1 <= v2;
    t.clearStates();
    t.state(l1!, "active");
    t.state(l2!, "active");
    t.emit({ line: "if", tag: "COMPARE", say: `l1.val <= l2.val → ${v1} <= ${v2} → ${takeFirst}. ${takeFirst ? `The smaller front is ${v1}, from list1.` : `The smaller front is ${v2}, from list2.`}` });
    const pick: string = takeFirst ? l1! : l2!;
    if (takeFirst) {
      t.next(tail, pick);
      t.emit({ line: "link1", tag: "UPDATE", say: `tail.next = l1: the end of the merged list now points at the ${v1} node of list1.` });
      l1 = t.node(pick).next;
      point("l1", l1, { lane: "a" });
      t.emit({ line: "adv1", tag: "UPDATE", say: `l1 = l1.next: l1 moves on, so the ${v1} node is no longer part of the remaining list1.` });
    } else {
      t.emit({ line: "else", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      t.next(tail, pick);
      t.emit({ line: "link2", tag: "UPDATE", say: `tail.next = l2: the end of the merged list now points at the ${v2} node of list2.` });
      l2 = t.node(pick).next;
      point("l2", l2, { lane: "b" });
      t.emit({ line: "adv2", tag: "UPDATE", say: `l2 = l2.next: l2 moves on to the next node of list2.` });
    }
    t.clearStates();
    t.place(pick, { lane: "m", after: tail });
    t.state(pick, "done");
    tail = pick;
    point("tail", tail);
    t.emit({ line: "tailadv", tag: "UPDATE", say: `tail = tail.next: tail steps onto the node we just took; it slides into the merged row. Notice its own arrow still points back at its old neighbour: that arrow is overwritten by the next tail.next assignment.` });
  }

  const rest: string | null = l1 !== null ? l1 : l2;
  t.clearStates();
  t.loops = [];
  t.next(tail, rest);
  t.emit({ line: "rest", tag: "UPDATE", say: rest === null ? "Both lists are empty, so tail.next = null: nothing left to attach." : `tail.next = ${l1 !== null ? "l1" : "l2"}: one list is used up, so the whole rest of the other list (already sorted) is hung on the end in one move.` });
  // the leftovers (and everything already linked) are now one list: draw it in the merged row
  const chain = t.walk("d");
  chain.forEach((nodeId, k) => {
    if (k > 0 && t.node(nodeId).lane !== "m") t.place(nodeId, { lane: "m", after: chain[k - 1] });
  });
  drop("l1", "l2", "tail");
  const first = t.node("d").next;
  t.emit({ line: "ret", tag: "RESULT", say: `return dummy.next: everything after the placeholder is the merged list: ${text(chain.slice(1).map((nodeId) => t.node(nodeId).value as number))}.`, ops: [{ t: "return", value: first === null ? null : t.node(first).value }] });
  point("merged", first, { lane: "m" });
  t.remove("d");
  const out = text([...a, ...b].sort((x, y) => x - y));
  t.emit({ line: "call", tag: "UPDATE", say: "merged = dummy.next: the placeholder is dropped and merged names the first real node." });
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${out}”.`, output: [out] });
  void nm;
  return t.steps;
}

function parseSorted(text: string, name: string): ParseResult<number[]> {
  const l = parseIntList(text, 4, { min: 0, max: 99 });
  if (!l.ok) return { ok: false, error: `${name}: ${l.error}` };
  for (let k = 1; k < l.value.length; k++) if (l.value[k] < l.value[k - 1]) return { ok: false, error: `${name} must be sorted (smallest first), e.g. 1, 3, 5.` };
  return l;
}

function parse(raw: string): ParseResult<MergeInput> {
  const parts = splitParts(raw, 2, "1, 3, 5 | 2, 4, 6");
  if (!parts.ok) return parts;
  const a = parseSorted(parts.value[0], "List 1");
  if (!a.ok) return a;
  const b = parseSorted(parts.value[1], "List 2");
  if (!b.ok) return b;
  return { ok: true, value: { a: a.value, b: b.value } };
}

export const mergeLists: Lesson<MergeInput> = {
  slug: "merge-sorted-lists",
  title: "Merge Sorted Lists",
  category: "Linked Lists",
  difficulty: "Medium",
  intro:
    "Given two sorted linked lists, build one sorted list out of all their nodes. Keep a tail pointer at the end of the result; at each step compare the front nodes of the two lists, hang the smaller one on the tail, and advance. When one list runs out, attach the rest of the other. A dummy node at the start removes the special case for the first node.",
  notice:
    "Nodes are never copied: each one moves from its list into the merged row simply because an arrow was re-pointed. Ties take the node from list1 first, which keeps the merge stable. The dashed dummy node is only a handle and is dropped at the end.",
  complexity: {
    time: "O(n + m)",
    space: "O(1)",
    why: "Each loop round moves exactly one node into the result, so there are at most n + m rounds, and attaching the leftover list is one assignment. No new nodes are created except the single dummy.",
  },
  java,
  pseudocode,
  defaultInput: "1, 3, 5 | 2, 4, 6",
  inputHint: "two sorted lists: 1, 3, 5 | 2, 4, 6",
  presets: [
    { label: "Interleaved", input: "1, 3, 5 | 2, 4, 6" },
    { label: "One list is smaller", input: "1, 2, 3, 4 | 9" },
    { label: "Ties", input: "2, 4, 4 | 4, 5" },
    { label: "Single nodes", input: "7 | 3" },
  ],
  parseInput: parse,
  trace,
};

export default mergeLists;
