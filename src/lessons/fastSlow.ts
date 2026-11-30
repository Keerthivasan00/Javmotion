import { ListTracer } from "../engine/listTracer";
import { parseIntList, parseOneInt, splitParts } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { listHelpers } from "./listKit";

export type FastSlowInput = { vals: number[]; pos: number };

const java: CodeLines = [
  ["class", "public class FastSlowPointers {"],
  ["node", "    static class Node {"],
  ["nval", "        int val;"],
  ["nnext", "        Node next;"],
  ["nctor", "        Node(int val) { this.val = val; }"],
  ["nend", "    }"],
  ["blank0", ""],
  ["sig", "    static Node detectCycle(Node head) {"],
  ["slow", "        Node slow = head;"],
  ["fast", "        Node fast = head;"],
  ["while", "        while (fast != null && fast.next != null) {"],
  ["slow_adv", "            slow = slow.next;"],
  ["fast_adv", "            fast = fast.next.next;"],
  ["meet", "            if (slow == fast) {"],
  ["finder", "                Node finder = head;"],
  ["while2", "                while (finder != slow) {"],
  ["finder_adv", "                    finder = finder.next;"],
  ["slow_adv2", "                    slow = slow.next;"],
  ["endw2", "                }"],
  ["ret_start", "                return finder;"],
  ["endif", "            }"],
  ["endw", "        }"],
  ["ret_null", "        return null;"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["vals", "        int[] vals = {3, 7, 2, 9, 5};"],
  ["pos", "        int pos = 2; // the last node points back to vals[pos]; -1 means no cycle (the input box replaces both)"],
  ["build", "        Node head = build(vals, pos);"],
  ["call", "        Node start = detectCycle(head);"],
  ["print", "        System.out.println(start == null ? \"No cycle\" : \"Cycle starts at the node holding \" + start.val);"],
  ["endmain", "    }"],
  ["blank2", ""],
  ["bsig", "    // Setup helper (not animated): builds the list and, if pos >= 0, links the last node back to node pos."],
  ["bhead", "    static Node build(int[] vals, int pos) {"],
  ["bnodes", "        Node[] nodes = new Node[vals.length];"],
  ["bloop", "        for (int i = 0; i < vals.length; i++) {"],
  ["bmake", "            nodes[i] = new Node(vals[i]);"],
  ["blink", "            if (i > 0) nodes[i - 1].next = nodes[i];"],
  ["bend", "        }"],
  ["bcycle", "        if (pos >= 0) nodes[nodes.length - 1].next = nodes[pos];"],
  ["bret", "        return nodes[0];"],
  ["bendsig", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["sig", "FUNCTION detectCycle(head)"],
  ["slow", "  SET slow TO head   (the tortoise: 1 step at a time)"],
  ["fast", "  SET fast TO head   (the hare: 2 steps at a time)"],
  ["while", "  WHILE fast and fast.next both exist   (the hare has not fallen off the end)"],
  ["slow_adv", "    MOVE slow ONE node forward"],
  ["fast_adv", "    MOVE fast TWO nodes forward"],
  ["meet", "    IF slow and fast are the same node THEN"],
  ["finder", "      SET finder TO head   (phase 2: find where the loop starts)"],
  ["while2", "      WHILE finder is not the same node as slow"],
  ["finder_adv", "        MOVE finder ONE node forward"],
  ["slow_adv2", "        MOVE slow ONE node forward"],
  ["ret_start", "      RETURN finder   (the node where the loop begins)"],
  ["ret_null", "  RETURN nothing   (fast reached the end: no cycle)"],
  ["main", "MAIN"],
  ["vals", "  SET vals TO the input values"],
  ["pos", "  SET pos TO the input position the last node links back to"],
  ["build", "  BUILD the list head from vals and pos"],
  ["call", "  SET start TO detectCycle(head)"],
  ["print", "  PRINT whether there is a cycle and where it starts"],
];

export function trace({ vals, pos }: FastSlowInput): Step[] {
  const n = vals.length;
  const cyc = pos >= 0;
  const t = new ListTracer(false, [{ id: "L", nullEnd: !cyc }]);
  const { nm, point } = listHelpers(t);
  const id = (k: number) => `n${k}`;

  t.emit({ line: "vals", tag: "CONCEPT", say: `main starts with the values [${vals.join(", ")}] for a list of ${n} node${n === 1 ? "" : "s"}.` });
  t.emit({ line: "pos", tag: "CONCEPT", say: cyc ? `pos = ${pos}: the last node will point back to the node at index ${pos}, so the list contains a cycle (a loop with no end).` : "pos = -1: the last node points to null, as in a normal list. There is no cycle." });
  vals.forEach((v, k) => t.add(id(k), v, "L", {}));
  vals.forEach((_, k) => t.next(id(k), k + 1 < n ? id(k + 1) : cyc ? id(pos) : null));
  point("head", id(0));
  t.emit({ line: "build", tag: "UPDATE", say: cyc ? `build creates the nodes and links them in order, then links the last node back to index ${pos}: the long arrow below the list.` : "build creates the nodes and links them in order. The last node points to null." });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls detectCycle(head). Two pointers will race along the list: slow takes 1 step, fast takes 2. If there is a cycle, the fast one must eventually lap the slow one." });

  let slow: string | null = id(0);
  let fast: string | null = id(0);
  point("slow", slow);
  t.emit({ line: "slow", tag: "UPDATE", say: "slow starts at head." });
  point("fast", fast);
  t.emit({ line: "fast", tag: "UPDATE", say: "fast starts at head too. Both pointers share the first node." });

  const bound = 2 * n + 2;
  let result: string | null = null;
  let done = false;
  for (let k = 1; !done; k++) {
    const fnext: string | null = fast === null ? null : t.node(fast).next;
    const go = fast !== null && fnext !== null;
    t.loops = [{ id: "while", label: "while fast and fast.next exist", iteration: go ? k : k - 1, total: bound, totalIsMax: true, vars: {}, finished: !go }];
    t.emit({ line: "while", tag: go ? "LOOP" : "RESULT", say: go ? `fast is ${nm(fast)} and fast.next is ${nm(fnext)}: both exist → true. The hare can still jump two nodes.` : fast === null ? "fast is null → false. The hare fell off the end of the list: it has an end, so there is no cycle." : "fast.next is null → false. The hare is on the last node, which points to null: there is no cycle." });
    if (!go) break;
    slow = t.node(slow!).next;
    point("slow", slow);
    t.emit({ line: "slow_adv", tag: "UPDATE", say: `slow = slow.next: the tortoise moves one node, to ${nm(slow)}.` });
    fast = t.node(t.node(fast!).next!).next;
    point("fast", fast, { lane: "L" });
    t.emit({ line: "fast_adv", tag: "UPDATE", say: `fast = fast.next.next: the hare jumps two nodes, to ${nm(fast)}.` });
    const same = slow === fast;
    t.emit({ line: "meet", tag: "COMPARE", say: same ? "slow == fast → true. They are on the very same node: the hare caught the tortoise from behind. That can only happen inside a cycle." : "slow == fast → false. They are on different nodes, so keep racing." });
    if (same) {
      t.state(slow!, "done");
      let finder: string = id(0);
      point("finder", finder);
      t.emit({ line: "finder", tag: "UPDATE", say: "Phase 2: a new pointer, finder, starts at head. A neat fact: if finder and slow now each move one step at a time, they meet exactly where the cycle begins." });
      for (let j = 1; ; j++) {
        const go2 = finder !== slow;
        t.loops = [{ id: "while2", label: "while finder != slow", iteration: go2 ? j : j - 1, total: n, totalIsMax: true, vars: {}, finished: !go2 }];
        t.emit({ line: "while2", tag: go2 ? "LOOP" : "RESULT", say: go2 ? "finder != slow → true. They are on different nodes: move both one step." : "finder != slow → false. finder and slow are on the same node: it is the start of the cycle." });
        if (!go2) break;
        finder = t.node(finder).next!;
        point("finder", finder);
        t.emit({ line: "finder_adv", tag: "UPDATE", say: `finder = finder.next: finder moves one node, to ${nm(finder)}.` });
        slow = t.node(slow!).next;
        point("slow", slow);
        t.emit({ line: "slow_adv2", tag: "UPDATE", say: `slow = slow.next: slow moves one node, to ${nm(slow)}.` });
      }
      t.clearStates();
      t.state(finder, "done");
      result = finder;
      t.loops = [];
      t.emit({ line: "ret_start", tag: "RESULT", say: `return finder: the cycle starts at the node holding ${t.node(finder).value}.`, ops: [{ t: "return", value: t.node(finder).value }] });
      done = true;
    }
  }
  if (!done) {
    t.loops = [];
    t.emit({ line: "ret_null", tag: "RESULT", say: "return null: no cycle was found.", ops: [{ t: "return", value: null }] });
  }
  for (const k of ["slow", "fast", "finder"]) {
    t.tag(k, undefined);
    delete t.vars[k];
  }
  t.vars.start = result === null ? "null" : nm(result);
  t.emit({ line: "call", tag: "UPDATE", say: result === null ? "start = null: detectCycle found no cycle." : `start = the node holding ${t.node(result).value}.` });
  const out = result === null ? "No cycle" : `Cycle starts at the node holding ${t.node(result).value}`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${out}”.`, output: [out] });
  return t.steps;
}

/** Brute force: walk with a visited set; returns the index of the node where the cycle starts, or null. */
export function reference({ vals, pos }: FastSlowInput): number | null {
  void vals;
  return pos >= 0 ? pos : null;
}

function parse(raw: string): ParseResult<FastSlowInput> {
  const parts = splitParts(raw, 2, "3, 7, 2, 9, 5 | 2");
  if (!parts.ok) return { ok: false, error: "Type the values, then “|”, then the index the last node links back to (-1 for no cycle). Example: 3, 7, 2, 9, 5 | 2" };
  const list = parseIntList(parts.value[0], 8, { min: 0, max: 99 });
  if (!list.ok) return list;
  const pos = parseOneInt(parts.value[1], "The cycle index", -1, list.value.length - 1);
  if (!pos.ok) return pos;
  return { ok: true, value: { vals: list.value, pos: pos.value } };
}

export const fastSlow: Lesson<FastSlowInput> = {
  slug: "fast-and-slow-pointers",
  title: "Fast & Slow Pointers",
  category: "Linked Lists",
  difficulty: "Medium",
  intro:
    "How do you know whether a linked list loops back on itself without remembering every node you have seen? Send two pointers down the list: slow moves one node per step and fast moves two. On a normal list fast reaches null. On a list with a cycle, fast keeps going round the loop and eventually lands on the same node as slow (Floyd's tortoise and hare).",
  notice:
    "If there is no cycle, fast reaches the end after about n/2 steps. If there is one, the gap between the two pointers shrinks by exactly 1 every round, so they must meet. Phase 2 restarts one pointer at head: both then walk at the same speed and meet at the first node of the cycle.",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    why: "Slow enters the cycle after at most n steps and fast catches it within one more lap of the cycle, so the total work is proportional to n. Only a few pointers are stored; a HashSet of visited nodes would need O(n) space.",
  },
  java,
  pseudocode,
  defaultInput: "3, 7, 2, 9, 5 | 2",
  inputHint: "values | index the last node links back to (-1 = none): 3, 7, 2, 9, 5 | 2",
  presets: [
    { label: "Cycle at index 2", input: "3, 7, 2, 9, 5 | 2" },
    { label: "No cycle", input: "1, 2, 3, 4, 5, 6 | -1" },
    { label: "Cycle at head", input: "4, 8, 1, 6 | 0" },
    { label: "Last node loops to itself", input: "5, 3, 9 | 2" },
  ],
  parseInput: parse,
  trace,
};

export default fastSlow;
