import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import { ListTracer } from "../engine/listTracer";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { listHelpers } from "./listKit";

const java: CodeLines = [
  ["class", "public class DoublyLinkedList {"],
  ["node", "    static class Node {"],
  ["nval", "        int val;"],
  ["nlinks", "        Node prev, next;"],
  ["nctor", "        Node(int val) { this.val = val; }"],
  ["nend", "    }"],
  ["blank0", ""],
  ["head0", "    static Node head = null, tail = null;"],
  ["blank1", ""],
  ["afsig", "    static void addFirst(int v) {"],
  ["af_new", "        Node n = new Node(v);"],
  ["af_if", "        if (head == null) {"],
  ["af_h1", "            head = n;"],
  ["af_t1", "            tail = n;"],
  ["af_ret", "            return;"],
  ["af_endif", "        }"],
  ["af_nn", "        n.next = head;"],
  ["af_hp", "        head.prev = n;"],
  ["af_head", "        head = n;"],
  ["afend", "    }"],
  ["blank2", ""],
  ["alsig", "    static void addLast(int v) {"],
  ["al_new", "        Node n = new Node(v);"],
  ["al_if", "        if (tail == null) {"],
  ["al_h1", "            head = n;"],
  ["al_t1", "            tail = n;"],
  ["al_ret", "            return;"],
  ["al_endif", "        }"],
  ["al_np", "        n.prev = tail;"],
  ["al_tn", "        tail.next = n;"],
  ["al_tail", "        tail = n;"],
  ["alend", "    }"],
  ["blank3", ""],
  ["dsig", "    static boolean delete(int v) {"],
  ["d_curr", "        Node curr = head;"],
  ["d_while", "        while (curr != null && curr.val != v) {"],
  ["d_adv", "            curr = curr.next;"],
  ["d_endw", "        }"],
  ["d_if_none", "        if (curr == null) {"],
  ["d_ret_none", "            return false;"],
  ["d_endif0", "        }"],
  ["d_if_prev", "        if (curr.prev != null) {"],
  ["d_pn", "            curr.prev.next = curr.next;"],
  ["d_else_prev", "        } else {"],
  ["d_head", "            head = curr.next;"],
  ["d_endif1", "        }"],
  ["d_if_next", "        if (curr.next != null) {"],
  ["d_np", "            curr.next.prev = curr.prev;"],
  ["d_else_next", "        } else {"],
  ["d_tail", "            tail = curr.prev;"],
  ["d_endif2", "        }"],
  ["d_ret", "        return true;"],
  ["dend", "    }"],
  ["blank4", ""],
  ["rsig", "    static boolean removeLast() {"],
  ["r_if", "        if (tail == null) {"],
  ["r_ret_empty", "            return false;"],
  ["r_endif0", "        }"],
  ["r_if1", "        if (tail.prev == null) {"],
  ["r_h", "            head = null;"],
  ["r_t", "            tail = null;"],
  ["r_else", "        } else {"],
  ["r_tail", "            tail = tail.prev;"],
  ["r_cut", "            tail.next = null;"],
  ["r_endif1", "        }"],
  ["r_ret", "        return true;"],
  ["rend", "    }"],
  ["blank5", ""],
  ["xsig", "    static String text(boolean forward) {"],
  ["x_sb", "        StringBuilder sb = new StringBuilder();"],
  ["x_curr", "        Node curr = forward ? head : tail;"],
  ["x_while", "        while (curr != null) {"],
  ["x_app", "            sb.append(curr.val);"],
  ["x_adv", "            curr = forward ? curr.next : curr.prev;"],
  ["x_if", "            if (curr != null) {"],
  ["x_sep", "                sb.append(\" <-> \");"],
  ["x_endif", "            }"],
  ["x_endw", "        }"],
  ["x_ret", "        return sb.toString();"],
  ["xend", "    }"],
  ["blank6", ""],
  ["main", "    public static void main(String[] args) {"],
  ["cmds", "        String[] cmds = {\"addLast 3\", \"addLast 5\", \"addFirst 1\", \"addLast 8\", \"delete 5\", \"removeLast\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_addFirst", "            if (p[0].equals(\"addFirst\")) {"],
  ["do_addFirst", "                addFirst(Integer.parseInt(p[1]));"],
  ["if_addLast", "            } else if (p[0].equals(\"addLast\")) {"],
  ["do_addLast", "                addLast(Integer.parseInt(p[1]));"],
  ["if_delete", "            } else if (p[0].equals(\"delete\")) {"],
  ["do_delete", "                System.out.println(\"delete \" + p[1] + \" -> \" + delete(Integer.parseInt(p[1])));"],
  ["if_removeLast", "            } else if (p[0].equals(\"removeLast\")) {"],
  ["do_removeLast", "                System.out.println(\"removeLast -> \" + removeLast());"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print1", "        System.out.println(\"forward:  [\" + text(true) + \"]\");"],
  ["print2", "        System.out.println(\"backward: [\" + text(false) + \"]\");"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["head0", "SET head AND tail TO null   (empty list)"],
  ["afsig", "FUNCTION addFirst(v)"],
  ["af_new", "  CREATE a new node n holding v"],
  ["af_if", "  IF the list is empty THEN"],
  ["af_h1", "    SET head TO n"],
  ["af_t1", "    SET tail TO n"],
  ["af_ret", "    STOP"],
  ["af_nn", "  POINT n.next AT head   (forward link)"],
  ["af_hp", "  POINT head.prev AT n   (backward link)"],
  ["af_head", "  MOVE head TO n"],
  ["alsig", "FUNCTION addLast(v)"],
  ["al_new", "  CREATE a new node n holding v"],
  ["al_if", "  IF the list is empty THEN"],
  ["al_h1", "    SET head TO n"],
  ["al_t1", "    SET tail TO n"],
  ["al_ret", "    STOP"],
  ["al_np", "  POINT n.prev AT tail   (backward link)"],
  ["al_tn", "  POINT tail.next AT n   (forward link)"],
  ["al_tail", "  MOVE tail TO n"],
  ["dsig", "FUNCTION delete(v)"],
  ["d_curr", "  SET curr TO head"],
  ["d_while", "  WHILE curr is not null AND curr does not hold v"],
  ["d_adv", "    MOVE curr TO its next node"],
  ["d_if_none", "  IF curr is null THEN"],
  ["d_ret_none", "    RETURN false   (v is not in the list)"],
  ["d_if_prev", "  IF curr has a previous node THEN"],
  ["d_pn", "    POINT that previous node's next AT curr.next   (skip curr going forward)"],
  ["d_else_prev", "  ELSE"],
  ["d_head", "    MOVE head TO curr.next   (curr was the first node)"],
  ["d_if_next", "  IF curr has a next node THEN"],
  ["d_np", "    POINT that next node's prev AT curr.prev   (skip curr going backward)"],
  ["d_else_next", "  ELSE"],
  ["d_tail", "    MOVE tail TO curr.prev   (curr was the last node)"],
  ["d_ret", "  RETURN true"],
  ["rsig", "FUNCTION removeLast()"],
  ["r_if", "  IF the list is empty THEN"],
  ["r_ret_empty", "    RETURN false"],
  ["r_if1", "  IF tail has no previous node THEN"],
  ["r_h", "    SET head TO null   (it was the only node)"],
  ["r_t", "    SET tail TO null"],
  ["r_else", "  ELSE"],
  ["r_tail", "    MOVE tail TO tail.prev"],
  ["r_cut", "    POINT tail.next AT null   (cut off the old last node)"],
  ["r_ret", "  RETURN true"],
  ["xsig", "FUNCTION text(forward)"],
  ["x_sb", "  CREATE an empty text sb"],
  ["x_curr", "  SET curr TO head (forward) or tail (backward)"],
  ["x_while", "  WHILE curr is not null"],
  ["x_app", "    APPEND curr's value"],
  ["x_adv", "    MOVE curr to next (forward) or prev (backward)"],
  ["x_if", "    IF curr is not null THEN"],
  ["x_sep", "      APPEND an arrow"],
  ["x_ret", "  RETURN sb as text"],
  ["main", "MAIN"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_addFirst", "    IF p[0] is addFirst THEN"],
  ["do_addFirst", "      CALL addFirst with the number"],
  ["if_addLast", "    ELSE IF p[0] is addLast THEN"],
  ["do_addLast", "      CALL addLast with the number"],
  ["if_delete", "    ELSE IF p[0] is delete THEN"],
  ["do_delete", "      PRINT the result of delete"],
  ["if_removeLast", "    ELSE IF p[0] is removeLast THEN"],
  ["do_removeLast", "      PRINT the result of removeLast"],
  ["print1", "  PRINT the list read forward from head"],
  ["print2", "  PRINT the list read backward from tail"],
];

const CHAIN = ["addFirst", "addLast", "delete", "removeLast"];
const MAX_NODES = 6;

export function trace(cmds: Cmd[]): Step[] {
  const t = new ListTracer(true, [{ id: "L" }]);
  const { nm, point, drop, whileCtx } = listHelpers(t);
  let seq = 0;
  let head: string | null = null;
  let tail: string | null = null;
  const setHead = (id: string | null) => ((head = id), point("head", id, { lane: "L" }));
  const setTail = (id: string | null) => ((tail = id), point("tail", id, { lane: "L" }));
  const cleanup = () => {
    drop("n", "curr", "v");
    t.clearStates();
    t.loops = t.loops.slice(0, 1);
  };
  const count = () => t.walk(head).length;

  const addFirst = (v: number) => {
    t.vars.v = v;
    const n = `n${seq++}`;
    t.add(n, v, "L", { first: true, raised: true });
    point("n", n);
    t.emit({ line: "af_new", tag: "UPDATE", say: `new Node(${v}) creates a node with prev = null and next = null. It hovers above the line: not linked yet.` });
    const empty = head === null;
    t.emit({ line: "af_if", tag: "COMPARE", say: empty ? "head == null → true. The list is empty." : "head == null → false. The list already has nodes." });
    if (empty) {
      t.raise(n, false);
      setHead(n);
      t.emit({ line: "af_h1", tag: "UPDATE", say: "head = n: the new node is the first node." });
      setTail(n);
      t.emit({ line: "af_t1", tag: "UPDATE", say: "tail = n: it is also the last node, since it is the only one." });
      t.emit({ line: "af_ret", tag: "NOTICE", say: "return: addFirst is finished." });
      return;
    }
    t.next(n, head);
    t.emit({ line: "af_nn", tag: "UPDATE", say: `n.next = head: the forward arrow from the new node reaches the old first node (${nm(head)}).` });
    t.prev(head!, n);
    t.emit({ line: "af_hp", tag: "UPDATE", say: "head.prev = n: and the old first node gets a backward arrow to the new node. Now every link goes both ways." });
    t.raise(n, false);
    setHead(n);
    t.emit({ line: "af_head", tag: "UPDATE", say: "head = n: the new node becomes the first node and drops into the line." });
  };

  const addLast = (v: number) => {
    t.vars.v = v;
    const n = `n${seq++}`;
    t.add(n, v, "L", { raised: true });
    point("n", n);
    t.emit({ line: "al_new", tag: "UPDATE", say: `new Node(${v}) creates a node, floating above the end of the line: not linked yet.` });
    const empty = tail === null;
    t.emit({ line: "al_if", tag: "COMPARE", say: empty ? "tail == null → true. The list is empty." : "tail == null → false. The list has a last node: tail." });
    if (empty) {
      t.raise(n, false);
      setHead(n);
      t.emit({ line: "al_h1", tag: "UPDATE", say: "head = n: the new node is the first node." });
      setTail(n);
      t.emit({ line: "al_t1", tag: "UPDATE", say: "tail = n: and the last node." });
      t.emit({ line: "al_ret", tag: "NOTICE", say: "return: addLast is finished." });
      return;
    }
    t.prev(n, tail);
    t.emit({ line: "al_np", tag: "UPDATE", say: `n.prev = tail: the new node's backward arrow reaches the old last node (${nm(tail)}). No walking was needed: tail already knows where the end is.` });
    t.next(tail!, n);
    t.raise(n, false);
    t.emit({ line: "al_tn", tag: "UPDATE", say: "tail.next = n: the old last node gets a forward arrow to the new node, which drops into place." });
    setTail(n);
    t.emit({ line: "al_tail", tag: "UPDATE", say: "tail = n: tail now names the new last node." });
  };

  const remove = (v: number): boolean => {
    t.vars.v = v;
    let curr: string | null = head;
    point("curr", curr, { active: true, lane: "L" });
    t.emit({ line: "d_curr", tag: "UPDATE", say: "curr starts at head and walks forward looking for v." });
    const L = count();
    for (let k = 1; ; k++) {
      const go = curr !== null && t.node(curr).value !== v;
      t.loops = [t.loops[0], whileCtx("while curr != null && curr.val != v", k, go, L)];
      t.emit({ line: "d_while", tag: go ? "LOOP" : "RESULT", say: curr === null ? "curr != null → false. We walked off the end: v is not here." : go ? `curr.val != v → ${t.node(curr).value} != ${v} → true. Not this node: keep walking.` : `curr.val != v → ${t.node(curr).value} != ${v} → false. curr holds v.` });
      if (!go) break;
      curr = t.node(curr!).next;
      point("curr", curr, { active: true, lane: "L" });
      t.emit({ line: "d_adv", tag: "UPDATE", say: `curr = curr.next: curr is now ${nm(curr)}.` });
    }
    t.emit({ line: "d_if_none", tag: "COMPARE", say: curr === null ? "curr == null → true: v was not found." : "curr == null → false: curr is the node to delete." });
    if (curr === null) {
      t.emit({ line: "d_ret_none", tag: "RESULT", say: "return false: v is not in the list.", ops: [{ t: "return", value: false }] });
      return false;
    }
    const node = t.node(curr);
    const hasPrev = node.prev !== null && node.prev !== undefined;
    const hasNext = node.next !== null;
    let firstDone = false;
    const detach = () => {
      if (firstDone) {
        t.state(curr!, "error");
        t.raise(curr!, true);
      }
      firstDone = true;
    };
    t.emit({ line: "d_if_prev", tag: "COMPARE", say: hasPrev ? "curr.prev != null → true. There is a node before curr." : "curr.prev != null → false. curr is the first node." });
    if (hasPrev) {
      t.next(node.prev!, node.next);
      detach();
      t.emit({ line: "d_pn", tag: "UPDATE", say: `curr.prev.next = curr.next: the node before curr now points forward past curr, to ${nm(node.next)}.` });
    } else {
      t.emit({ line: "d_else_prev", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      setHead(node.next);
      detach();
      t.emit({ line: "d_head", tag: "UPDATE", say: `head = curr.next: head moves to ${nm(node.next)}.` });
    }
    t.emit({ line: "d_if_next", tag: "COMPARE", say: hasNext ? "curr.next != null → true. There is a node after curr." : "curr.next != null → false. curr is the last node." });
    if (hasNext) {
      t.prev(node.next!, node.prev ?? null);
      detach();
      t.emit({ line: "d_np", tag: "UPDATE", say: `curr.next.prev = curr.prev: the node after curr now points backward past curr, to ${nm(node.prev ?? null)}. Nothing points at curr any more.` });
    } else {
      t.emit({ line: "d_else_next", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      setTail(node.prev ?? null);
      detach();
      t.emit({ line: "d_tail", tag: "UPDATE", say: `tail = curr.prev: tail moves back to ${nm(node.prev ?? null)}.` });
    }
    drop("curr");
    t.remove(curr);
    t.emit({ line: "d_ret", tag: "RESULT", say: "return true. The cut-off node has no references left, so the garbage collector frees it.", ops: [{ t: "return", value: true }] });
    return true;
  };

  const removeLast = (): boolean => {
    t.emit({ line: "r_if", tag: "COMPARE", say: tail === null ? "tail == null → true: the list is empty." : "tail == null → false: there is a last node." });
    if (tail === null) {
      t.emit({ line: "r_ret_empty", tag: "RESULT", say: "return false: nothing to remove.", ops: [{ t: "return", value: false }] });
      return false;
    }
    const old = tail;
    const prev = t.node(old).prev ?? null;
    t.emit({ line: "r_if1", tag: "COMPARE", say: prev === null ? "tail.prev == null → true: the tail is the only node." : "tail.prev == null → false: there is a node before the tail." });
    if (prev === null) {
      setHead(null);
      t.emit({ line: "r_h", tag: "UPDATE", say: "head = null: the list becomes empty." });
      t.state(old, "error");
      t.raise(old, true);
      setTail(null);
      t.emit({ line: "r_t", tag: "UPDATE", say: "tail = null. The only node is cut off." });
    } else {
      t.emit({ line: "r_else", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      setTail(prev);
      t.emit({ line: "r_tail", tag: "UPDATE", say: `tail = tail.prev: tail steps back to ${nm(prev)}. This is the big win of a doubly linked list: no walking from head.` });
      t.next(prev, null);
      t.state(old, "error");
      t.raise(old, true);
      t.emit({ line: "r_cut", tag: "UPDATE", say: "tail.next = null: the new last node no longer points forward. The old last node is cut off." });
    }
    t.remove(old);
    t.emit({ line: "r_ret", tag: "RESULT", say: "return true. The cut-off node is garbage collected.", ops: [{ t: "return", value: true }] });
    return true;
  };

  const text = (forward: boolean): string => {
    let out = "";
    t.emit({ line: "x_sb", tag: "UPDATE", say: "A StringBuilder collects the text." });
    let curr: string | null = forward ? head : tail;
    point("curr", curr, { active: true, lane: "L" });
    t.emit({ line: "x_curr", tag: "UPDATE", say: forward ? "Reading forward: curr starts at head." : "Reading backward: curr starts at tail and will follow the prev arrows." });
    const L = count();
    for (let k = 1; ; k++) {
      const go = curr !== null;
      t.loops = [whileCtx("while curr != null", k, go, L)];
      t.emit({ line: "x_while", tag: go ? "LOOP" : "RESULT", say: go ? "curr != null → true." : "curr != null → false: every node has been read." });
      if (!go) break;
      out += t.node(curr!).value;
      t.emit({ line: "x_app", tag: "UPDATE", say: `Append ${t.node(curr!).value}. Text so far: “${out}”.` });
      curr = forward ? t.node(curr!).next : (t.node(curr!).prev ?? null);
      point("curr", curr, { active: true, lane: "L" });
      t.emit({ line: "x_adv", tag: "UPDATE", say: `curr = ${forward ? "curr.next" : "curr.prev"}: ${nm(curr)}.` });
      t.emit({ line: "x_if", tag: "COMPARE", say: curr !== null ? "curr != null → true: more to come, so add a separator." : "curr != null → false: that was the last one." });
      if (curr !== null) {
        out += " <-> ";
        t.emit({ line: "x_sep", tag: "UPDATE", say: "Append “ <-> ”." });
      }
    }
    t.emit({ line: "x_ret", tag: "RESULT", say: out === "" ? "return an empty text: there were no nodes." : `return “${out}”.`, ops: [{ t: "return", value: out }] });
    return out;
  };

  t.tag("head", null);
  t.tag("tail", null);
  t.vars.head = "null";
  t.vars.tail = "null";
  t.emit({ line: "head0", tag: "CONCEPT", say: "The list starts empty. A doubly linked list keeps two entry points, head and tail, and every node has two arrows: next (forward) and prev (backward)." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}; we run them one after another on the same list.` });

  drive(t, cmds, CHAIN, { for: "for", split: "split", test: (n) => `if_${n}` }, (c) => {
    const [a] = c.args;
    if (c.name === "addFirst") {
      t.emit({ line: "do_addFirst", tag: "UPDATE", say: `Parse the number and call addFirst(${a}).` });
      addFirst(a);
    } else if (c.name === "addLast") {
      t.emit({ line: "do_addLast", tag: "UPDATE", say: `Parse the number and call addLast(${a}).` });
      addLast(a);
    } else if (c.name === "delete") {
      t.emit({ line: "do_delete", tag: "UPDATE", say: `Call delete(${a}); println will print its result.` });
      const r = remove(a);
      cleanup();
      t.emit({ line: "do_delete", tag: "RESULT", say: `delete returned ${r}, so println prints “delete ${a} -> ${r}”.`, output: [`delete ${a} -> ${r}`] });
    } else {
      t.emit({ line: "do_removeLast", tag: "UPDATE", say: "Call removeLast(); println will print its result." });
      const r = removeLast();
      cleanup();
      t.emit({ line: "do_removeLast", tag: "RESULT", say: `removeLast returned ${r}, so println prints “removeLast -> ${r}”.`, output: [`removeLast -> ${r}`] });
    }
    cleanup();
  });

  t.emit({ line: "print1", tag: "UPDATE", say: "Print the list read forward: text(true) follows the next arrows from head." });
  const fwd = text(true);
  cleanup();
  t.loops = [];
  t.emit({ line: "print1", tag: "RESULT", say: `println prints “forward:  [${fwd}]”.`, output: [`forward:  [${fwd}]`] });
  t.emit({ line: "print2", tag: "UPDATE", say: "Now read it backward: text(false) starts at tail and follows the prev arrows." });
  const bwd = text(false);
  cleanup();
  t.loops = [];
  t.emit({ line: "print2", tag: "RESULT", say: `println prints “backward: [${bwd}]”. It is the same list, read the other way round.`, output: [`backward: [${bwd}]`] });
  return t.steps;
}

/** Plain-array model: expected output (or an error when the list would be too long). */
export function reference(cmds: Cmd[]): { out: string[]; list: number[]; error?: string } {
  const list: number[] = [];
  const out: string[] = [];
  for (const c of cmds) {
    const [a] = c.args;
    if (c.name === "addFirst") list.unshift(a);
    else if (c.name === "addLast") list.push(a);
    else if (c.name === "delete") {
      const k = list.indexOf(a);
      if (k >= 0) list.splice(k, 1);
      out.push(`delete ${a} -> ${k >= 0}`);
    } else {
      out.push(`removeLast -> ${list.length > 0}`);
      list.pop();
    }
    if (list.length > MAX_NODES) return { out, list, error: `The list would grow past ${MAX_NODES} nodes (“${c.text}”). Delete something first or use fewer adds.` };
  }
  out.push(`forward:  [${list.join(" <-> ")}]`);
  out.push(`backward: [${[...list].reverse().join(" <-> ")}]`);
  return { out, list };
}

function parse(raw: string): ParseResult<Cmd[]> {
  const r = parseCommands(raw, { addFirst: 1, addLast: 1, delete: 1, removeLast: 0 }, { maxLen: 9, example: "addLast 3, addFirst 1, delete 3, removeLast" });
  if (!r.ok) return r;
  const ref = reference(r.value);
  return ref.error ? { ok: false, error: ref.error } : r;
}

export const doublyLinkedList: Lesson<Cmd[]> = {
  slug: "doubly-linked-list",
  title: "Doubly Linked List",
  category: "Linked Lists",
  difficulty: "Medium",
  intro:
    "In a doubly linked list every node has two pointers: next to the node after it and prev to the node before it. The list also remembers its tail. That makes it cheap to work at both ends and lets you walk backward, at the price of one extra pointer per node and twice as many arrows to keep consistent.",
  notice:
    "Blue arrows are next, purple arrows are prev. Whenever you add or remove a node, two arrows on each side must change, and the order of those assignments matters: change them in the wrong order and part of the list becomes unreachable.",
  complexity: {
    time: "O(1) ends · O(n) delete",
    space: "O(1) extra",
    why: "With both head and tail, the ends can be reached instantly and unlinking a known node only touches its two neighbours. Finding a value still needs a walk from head, which is O(n).",
  },
  java,
  pseudocode,
  defaultInput: "addLast 3, addLast 5, addFirst 1, addLast 8, delete 5, removeLast",
  inputHint: "commands: addFirst 5, addLast 7, delete 7, removeLast",
  presets: [
    { label: "Build & trim", input: "addLast 3, addLast 5, addFirst 1, addLast 8, delete 5, removeLast" },
    { label: "Delete the head", input: "addLast 2, addLast 4, addLast 6, delete 2" },
    { label: "Delete the tail", input: "addLast 2, addLast 4, addLast 6, delete 6" },
    { label: "Single node", input: "addFirst 7, removeLast, addLast 9" },
  ],
  parseInput: parse,
  trace,
};

export default doublyLinkedList;
