import { ListTracer } from "../engine/listTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, Step } from "../engine/types";
import { listHelpers } from "./listKit";

const java: CodeLines = [
  ["class", "public class ReverseList {"],
  ["node", "    static class Node {"],
  ["nval", "        int val;"],
  ["nnext", "        Node next;"],
  ["nctor", "        Node(int val) { this.val = val; }"],
  ["nend", "    }"],
  ["blank0", ""],
  ["sig", "    static Node reverse(Node head) {"],
  ["prev0", "        Node prev = null;"],
  ["curr0", "        Node curr = head;"],
  ["while", "        while (curr != null) {"],
  ["next", "            Node next = curr.next;"],
  ["flip", "            curr.next = prev;"],
  ["prev1", "            prev = curr;"],
  ["curr1", "            curr = next;"],
  ["endw", "        }"],
  ["ret", "        return prev;"],
  ["endsig", "    }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["vals", "        int[] vals = {1, 2, 3, 4, 5}; // the input box replaces these values"],
  ["build", "        Node head = build(vals);"],
  ["print0", "        System.out.println(\"before: \" + text(head));"],
  ["call", "        Node reversed = reverse(head);"],
  ["print1", "        System.out.println(\"after:  \" + text(reversed));"],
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
  ["sig", "FUNCTION reverse(head)"],
  ["prev0", "  SET prev TO null   (the part already reversed is empty)"],
  ["curr0", "  SET curr TO head   (the node we are about to flip)"],
  ["while", "  WHILE curr is not null"],
  ["next", "    SET next TO curr.next   (remember the rest of the list)"],
  ["flip", "    POINT curr.next AT prev   (flip the arrow backward)"],
  ["prev1", "    MOVE prev TO curr   (curr joins the reversed part)"],
  ["curr1", "    MOVE curr TO next   (continue with the rest)"],
  ["ret", "  RETURN prev   (the new head)"],
  ["main", "MAIN"],
  ["vals", "  SET vals TO the input values"],
  ["build", "  BUILD the list head from vals"],
  ["print0", "  PRINT the list before reversing"],
  ["call", "  SET reversed TO reverse(head)"],
  ["print1", "  PRINT the list after reversing"],
];

const text = (vals: number[]) => [...vals, "null"].join(" -> ");

export function trace(vals: number[]): Step[] {
  const n = vals.length;
  const t = new ListTracer(false, [{ id: "L" }]);
  const { nm, point, drop } = listHelpers(t);
  const id = (k: number) => `n${k}`;

  t.emit({ line: "vals", tag: "CONCEPT", say: `main starts with the values [${vals.join(", ")}].` });
  vals.forEach((v, k) => t.add(id(k), v, "L", {}));
  vals.forEach((_, k) => t.next(id(k), k + 1 < n ? id(k + 1) : null));
  point("head", id(0));
  t.emit({ line: "build", tag: "UPDATE", say: `build creates ${n} node${n === 1 ? "" : "s"} linked left to right, and head points at the first.` });
  t.emit({ line: "print0", tag: "RESULT", say: `println prints “before: ${text(vals)}”.`, output: [`before: ${text(vals)}`] });
  t.emit({ line: "call", tag: "CONCEPT", say: "main calls reverse(head). The plan: walk down the list once and flip every arrow so it points backward, instead of moving any values." });

  let prev: string | null = null;
  let curr: string | null = id(0);
  point("prev", null);
  t.emit({ line: "prev0", tag: "UPDATE", say: "prev = null: nothing has been reversed yet. After the walk, prev will be the new head." });
  point("curr", curr, { active: true });
  t.emit({ line: "curr0", tag: "UPDATE", say: "curr = head: curr is the node whose arrow we flip next." });

  const flipped = new Set<string>();
  for (let k = 1; ; k++) {
    const go = curr !== null;
    t.loops = [{ id: "while", label: "while curr != null", iteration: go ? k : n, total: n, vars: {}, finished: !go }];
    t.emit({ line: "while", tag: go ? "LOOP" : "RESULT", say: go ? `curr != null → true. curr is ${nm(curr)}: its arrow is still pointing forward.` : "curr != null → false. curr fell off the end: every arrow has been flipped." });
    if (!go) break;
    const c: string = curr!;
    const nx: string | null = t.node(c).next;
    point("next", nx);
    t.emit({ line: "next", tag: "UPDATE", say: `next = curr.next: save ${nm(nx)} before touching the arrow. If we flipped first, nothing would point at the rest of the list and we would lose it.` });
    t.next(c, prev);
    t.emit({ line: "flip", tag: "SWAP", say: `curr.next = prev: the arrow of ${nm(c)} (amber) flips: it used to point forward to ${nm(nx)}, now it points back to ${nm(prev)}.` });
    prev = c;
    flipped.add(c);
    t.state(c, "done");
    point("prev", prev);
    t.emit({ line: "prev1", tag: "UPDATE", say: `prev = curr: ${nm(c)} joins the reversed part (green) and prev now marks its front.` });
    curr = nx;
    point("curr", curr, { active: true });
    t.emit({ line: "curr1", tag: "UPDATE", say: `curr = next: move on to ${nm(curr)}, the first node that is not reversed yet.` });
  }

  // the list as it is now: follow next from prev
  drop("curr", "next");
  t.loops = [];
  const order = t.walk(prev);
  order.forEach((nodeId, k) => t.place(nodeId, k === 0 ? { first: true } : { after: order[k - 1] }));
  t.emit({ line: "ret", tag: "RESULT", say: `return prev: the old last node is the new head. The nodes are redrawn in their new order: following the arrows from the new head now reads ${text([...vals].reverse())}.`, ops: [{ t: "return", value: prev === null ? null : t.node(prev).value }] });
  const newHead = prev;
  drop("prev");
  t.clearStates();
  point("reversed", newHead, { lane: "L" });
  t.emit({ line: "call", tag: "UPDATE", say: `reversed = ${nm(newHead)}: the variable reversed now names the new head. (The variable head still names the old first node, which is now the last.)` });
  const after = text([...vals].reverse());
  t.emit({ line: "print1", tag: "RESULT", say: `println prints “after:  ${after}”.`, output: [`after:  ${after}`] });
  return t.steps;
}

export const reverseList: Lesson<number[]> = {
  slug: "reverse-a-list",
  title: "Reverse a List",
  category: "Linked Lists",
  difficulty: "Medium",
  intro:
    "To reverse a singly linked list you do not move any values: you flip every arrow so it points to the previous node instead of the next one. Three pointers do the job in a single pass: prev (the reversed part so far), curr (the node being flipped) and next (the rest of the list, saved so it is not lost).",
  notice:
    "Each loop round has four moves: save next, flip the arrow (amber, with a dashed red ghost of the old arrow), advance prev, advance curr. Green nodes are already reversed. The order matters: flip before saving next and the rest of the list is lost forever.",
  complexity: {
    time: "O(n)",
    space: "O(1)",
    why: "Every node is visited once and each visit does a fixed number of pointer assignments. Only three extra pointers are needed: no new nodes and no copy of the list.",
  },
  java,
  pseudocode,
  defaultInput: "1, 2, 3, 4, 5",
  inputHint: "list values, e.g. 1, 2, 3, 4, 5",
  presets: [
    { label: "Five nodes", input: "1, 2, 3, 4, 5" },
    { label: "Two nodes", input: "7, 9" },
    { label: "Single node", input: "4" },
    { label: "Duplicates", input: "3, 3, 8, 3" },
  ],
  parseInput: (raw) => parseIntList(raw, 7, { min: 0, max: 99 }),
  trace,
};

export default reverseList;
