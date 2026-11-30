import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import { ListTracer } from "../engine/listTracer";
import type { CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";

const java: CodeLines = [
  ["class", "public class SinglyLinkedList {"],
  ["node", "    static class Node {"],
  ["nval", "        int val;"],
  ["nnext", "        Node next;"],
  ["nctor", "        Node(int val) { this.val = val; }"],
  ["nend", "    }"],
  ["blank0", ""],
  ["head0", "    static Node head = null;"],
  ["blank1", ""],
  ["afsig", "    static void addFirst(int v) {"],
  ["af_new", "        Node n = new Node(v);"],
  ["af_link", "        n.next = head;"],
  ["af_head", "        head = n;"],
  ["afend", "    }"],
  ["blank2", ""],
  ["alsig", "    static void addLast(int v) {"],
  ["al_new", "        Node n = new Node(v);"],
  ["al_if", "        if (head == null) {"],
  ["al_sethead", "            head = n;"],
  ["al_ret", "            return;"],
  ["al_endif", "        }"],
  ["al_curr", "        Node curr = head;"],
  ["al_while", "        while (curr.next != null) {"],
  ["al_adv", "            curr = curr.next;"],
  ["al_endw", "        }"],
  ["al_link", "        curr.next = n;"],
  ["alend", "    }"],
  ["blank3", ""],
  ["insig", "    static void insert(int index, int v) {"],
  ["in_if0", "        if (index == 0) {"],
  ["in_call0", "            addFirst(v);"],
  ["in_ret0", "            return;"],
  ["in_endif", "        }"],
  ["in_new", "        Node n = new Node(v);"],
  ["in_curr", "        Node curr = head;"],
  ["in_for", "        for (int i = 0; i < index - 1; i++) {"],
  ["in_adv", "            curr = curr.next;"],
  ["in_endfor", "        }"],
  ["in_link1", "        n.next = curr.next;"],
  ["in_link2", "        curr.next = n;"],
  ["inend", "    }"],
  ["blank4", ""],
  ["dsig", "    static boolean delete(int v) {"],
  ["d_if_empty", "        if (head == null) {"],
  ["d_ret_empty", "            return false;"],
  ["d_endif1", "        }"],
  ["d_if_head", "        if (head.val == v) {"],
  ["d_head", "            head = head.next;"],
  ["d_ret_head", "            return true;"],
  ["d_endif2", "        }"],
  ["d_curr", "        Node curr = head;"],
  ["d_while", "        while (curr.next != null && curr.next.val != v) {"],
  ["d_adv", "            curr = curr.next;"],
  ["d_endw", "        }"],
  ["d_if_none", "        if (curr.next == null) {"],
  ["d_ret_none", "            return false;"],
  ["d_endif3", "        }"],
  ["d_unlink", "        curr.next = curr.next.next;"],
  ["d_ret_true", "        return true;"],
  ["dend", "    }"],
  ["blank5", ""],
  ["ssig", "    static boolean search(int v) {"],
  ["s_curr", "        Node curr = head;"],
  ["s_while", "        while (curr != null) {"],
  ["s_if", "            if (curr.val == v) {"],
  ["s_ret_true", "                return true;"],
  ["s_endif", "            }"],
  ["s_adv", "            curr = curr.next;"],
  ["s_endw", "        }"],
  ["s_ret_false", "        return false;"],
  ["send", "    }"],
  ["blank6", ""],
  ["tsig", "    static String toText() {"],
  ["t_sb", "        StringBuilder sb = new StringBuilder();"],
  ["t_curr", "        Node curr = head;"],
  ["t_while", "        while (curr != null) {"],
  ["t_app", "            sb.append(curr.val).append(\" -> \");"],
  ["t_adv", "            curr = curr.next;"],
  ["t_endw", "        }"],
  ["t_null", "        sb.append(\"null\");"],
  ["t_ret", "        return sb.toString();"],
  ["tend", "    }"],
  ["blank7", ""],
  ["main", "    public static void main(String[] args) {"],
  ["cmds", "        String[] cmds = {\"addLast 4\", \"addLast 8\", \"addLast 15\", \"addFirst 2\", \"insert 2 9\", \"delete 8\", \"search 15\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_addFirst", "            if (p[0].equals(\"addFirst\")) {"],
  ["do_addFirst", "                addFirst(Integer.parseInt(p[1]));"],
  ["if_addLast", "            } else if (p[0].equals(\"addLast\")) {"],
  ["do_addLast", "                addLast(Integer.parseInt(p[1]));"],
  ["if_insert", "            } else if (p[0].equals(\"insert\")) {"],
  ["do_insert", "                insert(Integer.parseInt(p[1]), Integer.parseInt(p[2]));"],
  ["if_delete", "            } else if (p[0].equals(\"delete\")) {"],
  ["do_delete", "                System.out.println(\"delete \" + p[1] + \" -> \" + delete(Integer.parseInt(p[1])));"],
  ["if_search", "            } else if (p[0].equals(\"search\")) {"],
  ["do_search", "                System.out.println(\"search \" + p[1] + \" -> \" + search(Integer.parseInt(p[1])));"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(toText());"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["head0", "SET head TO null   (the list is empty)"],
  ["afsig", "FUNCTION addFirst(v)"],
  ["af_new", "  CREATE a new node n holding v"],
  ["af_link", "  POINT n.next AT head   (n now leads into the old list)"],
  ["af_head", "  MOVE head TO n"],
  ["alsig", "FUNCTION addLast(v)"],
  ["al_new", "  CREATE a new node n holding v"],
  ["al_if", "  IF the list is empty THEN"],
  ["al_sethead", "    SET head TO n"],
  ["al_ret", "    STOP"],
  ["al_curr", "  SET curr TO head"],
  ["al_while", "  WHILE curr has a next node"],
  ["al_adv", "    MOVE curr TO its next node"],
  ["al_link", "  POINT curr.next AT n   (hang n on the end)"],
  ["insig", "FUNCTION insert(index, v)"],
  ["in_if0", "  IF index is 0 THEN"],
  ["in_call0", "    CALL addFirst(v)"],
  ["in_ret0", "    STOP"],
  ["in_new", "  CREATE a new node n holding v"],
  ["in_curr", "  SET curr TO head"],
  ["in_for", "  REPEAT index - 1 times"],
  ["in_adv", "    MOVE curr TO its next node"],
  ["in_link1", "  POINT n.next AT curr.next   (n leads into the rest)"],
  ["in_link2", "  POINT curr.next AT n   (the front part leads into n)"],
  ["dsig", "FUNCTION delete(v)"],
  ["d_if_empty", "  IF the list is empty THEN"],
  ["d_ret_empty", "    RETURN false"],
  ["d_if_head", "  IF the first node holds v THEN"],
  ["d_head", "    MOVE head TO the second node"],
  ["d_ret_head", "    RETURN true"],
  ["d_curr", "  SET curr TO head"],
  ["d_while", "  WHILE curr has a next node AND that node does not hold v"],
  ["d_adv", "    MOVE curr TO its next node"],
  ["d_if_none", "  IF curr has no next node THEN"],
  ["d_ret_none", "    RETURN false   (v is not in the list)"],
  ["d_unlink", "  POINT curr.next AT the node after the one holding v   (skip it)"],
  ["d_ret_true", "  RETURN true"],
  ["ssig", "FUNCTION search(v)"],
  ["s_curr", "  SET curr TO head"],
  ["s_while", "  WHILE curr is not null"],
  ["s_if", "    IF curr holds v THEN"],
  ["s_ret_true", "      RETURN true"],
  ["s_adv", "    MOVE curr TO its next node"],
  ["s_ret_false", "  RETURN false"],
  ["tsig", "FUNCTION toText()"],
  ["t_sb", "  CREATE an empty text sb"],
  ["t_curr", "  SET curr TO head"],
  ["t_while", "  WHILE curr is not null"],
  ["t_app", "    APPEND curr's value and an arrow to sb"],
  ["t_adv", "    MOVE curr TO its next node"],
  ["t_null", "  APPEND the word null"],
  ["t_ret", "  RETURN sb as text"],
  ["main", "MAIN"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_addFirst", "    IF p[0] is addFirst THEN"],
  ["do_addFirst", "      CALL addFirst with the number"],
  ["if_addLast", "    ELSE IF p[0] is addLast THEN"],
  ["do_addLast", "      CALL addLast with the number"],
  ["if_insert", "    ELSE IF p[0] is insert THEN"],
  ["do_insert", "      CALL insert with the index and the number"],
  ["if_delete", "    ELSE IF p[0] is delete THEN"],
  ["do_delete", "      PRINT the result of delete"],
  ["if_search", "    ELSE IF p[0] is search THEN"],
  ["do_search", "      PRINT the result of search"],
  ["print", "  PRINT the whole list as text"],
];

const CHAIN = ["addFirst", "addLast", "insert", "delete", "search"];
const MAX_NODES = 7;

export function trace(cmds: Cmd[]): Step[] {
  const t = new ListTracer(false, [{ id: "L" }]);
  let seq = 0;
  let head: string | null = null;
  const nm = (id: string | null) => (id === null ? "null" : `[${t.node(id).value}]`);
  const items = () => t.walk(head);
  const setHead = (id: string | null) => {
    head = id;
    t.tag("head", id);
    t.vars.head = nm(id);
  };
  const setLocal = (name: string, id: string | null) => {
    t.tag(name, id);
    t.vars[name] = nm(id);
    if (name === "curr") {
      for (const n of t.nodes) if (n.state === "active") t.state(n.id, undefined);
      if (id !== null) t.state(id, "active");
    }
  };
  const cleanup = () => {
    for (const k of ["n", "curr"]) {
      t.tag(k, undefined);
      delete t.vars[k];
    }
    for (const k of ["v", "index", "i"]) delete t.vars[k];
    t.clearStates();
    t.loops = t.loops.slice(0, 1);
  };
  const whileCtx = (label: string, k: number, go: boolean, max: number): LoopCtx => ({ id: "while", label, iteration: go ? k : k - 1, total: max, totalIsMax: true, vars: {}, finished: !go });

  const newNode = (v: number, place: { first?: boolean; after?: string }) => {
    const id = `n${seq++}`;
    t.add(id, v, "L", { raised: true, ...place });
    t.vars.v = v;
    setLocal("n", id);
    return id;
  };

  // ── addFirst ───────────────────────────────────────────────────────────────
  const addFirst = (v: number) => {
    t.vars.v = v;
    const n = newNode(v, { first: true });
    t.emit({ line: "af_new", tag: "UPDATE", say: `new Node(${v}) creates a node. It is not part of the list yet, so it hovers above the line.`, ops: [{ t: "highlight", target: { id: n } }] });
    t.next(n, head);
    t.emit({ line: "af_link", tag: "UPDATE", say: head === null ? "n.next = head: head is null, so n.next is null too." : `n.next = head: the new node now points at the old first node (${nm(head)}).` });
    t.raise(n, false);
    setHead(n);
    t.emit({ line: "af_head", tag: "UPDATE", say: `head = n: head now names the new node, so it becomes the first node. ${items().length} node${items().length === 1 ? "" : "s"} in the list.` });
  };

  // ── addLast ────────────────────────────────────────────────────────────────
  const addLast = (v: number) => {
    t.vars.v = v;
    const n = newNode(v, {});
    t.emit({ line: "al_new", tag: "UPDATE", say: `new Node(${v}) creates a node, floating above the end of the line: not linked yet.`, ops: [{ t: "highlight", target: { id: n } }] });
    const empty = head === null;
    t.emit({ line: "al_if", tag: "COMPARE", say: empty ? "head == null → true. The list is empty, so n simply becomes the head." : "head == null → false. The list has nodes, so we must find the last one." });
    if (empty) {
      t.raise(n, false);
      setHead(n);
      t.emit({ line: "al_sethead", tag: "UPDATE", say: "head = n: the new node is now the whole list." });
      t.emit({ line: "al_ret", tag: "NOTICE", say: "return: addLast is finished." });
      return;
    }
    setLocal("curr", head);
    t.emit({ line: "al_curr", tag: "UPDATE", say: "curr starts at head. We walk right until curr is the last node (its next is null)." });
    const L = items().filter((id) => id !== n).length;
    let curr = head!;
    for (let k = 1; ; k++) {
      const go = t.node(curr).next !== null;
      t.loops = [t.loops[0], whileCtx("while curr.next != null", k, go, L - 1)];
      t.emit({ line: "al_while", tag: go ? "LOOP" : "RESULT", say: go ? `curr.next is ${nm(t.node(curr).next)}, not null → true. curr is not the last node yet.` : `curr.next is null → false. curr (${nm(curr)}) is the last node.` });
      if (!go) break;
      curr = t.node(curr).next!;
      setLocal("curr", curr);
      t.emit({ line: "al_adv", tag: "UPDATE", say: `curr = curr.next: curr moves one node to the right, to ${nm(curr)}.` });
    }
    t.next(curr, n);
    t.raise(n, false);
    t.emit({ line: "al_link", tag: "UPDATE", say: `curr.next = n: the last node now points at the new node, which drops into place at the end.` });
  };

  // ── insert ─────────────────────────────────────────────────────────────────
  const insert = (index: number, v: number) => {
    t.vars.index = index;
    t.vars.v = v;
    t.emit({ line: "in_if0", tag: "COMPARE", say: index === 0 ? "index == 0 → true. Inserting at the front is exactly addFirst." : `index == 0 → false (index is ${index}). We must find the node just before the new spot.` });
    if (index === 0) {
      t.emit({ line: "in_call0", tag: "UPDATE", say: "Call addFirst(v) and let it do the work." });
      addFirst(v);
      t.emit({ line: "in_ret0", tag: "NOTICE", say: "return: insert is finished." });
      return;
    }
    const ids = items();
    const n = newNode(v, { after: ids[index - 1] });
    t.emit({ line: "in_new", tag: "UPDATE", say: `new Node(${v}) creates a node and parks it above position ${index}, where it will go.`, ops: [{ t: "highlight", target: { id: n } }] });
    let curr = head!;
    setLocal("curr", curr);
    t.emit({ line: "in_curr", tag: "UPDATE", say: "curr starts at head." });
    const total = index - 1;
    for (let i = 0; ; i++) {
      const go = i < total;
      t.vars.i = i;
      t.loops = [t.loops[0], { id: "for-i", label: "for i", iteration: go ? i + 1 : total, total, vars: { i }, finished: !go }];
      t.emit({ line: "in_for", tag: go ? "LOOP" : "RESULT", say: go ? `i = ${i}: ${i} < ${total} → true. Move curr one node right.` : `i = ${i}: ${i} < ${total} → false. curr is the node at index ${index - 1}, just before the spot.` });
      if (!go) break;
      curr = t.node(curr).next!;
      setLocal("curr", curr);
      t.emit({ line: "in_adv", tag: "UPDATE", say: `curr = curr.next: curr is now ${nm(curr)}.` });
    }
    t.next(n, t.node(curr).next);
    t.emit({ line: "in_link1", tag: "UPDATE", say: `n.next = curr.next: the new node first points at the rest of the list (${nm(t.node(curr).next)}). Nothing is lost yet: curr still points there too.` });
    t.next(curr, n);
    t.raise(n, false);
    t.emit({ line: "in_link2", tag: "UPDATE", say: "curr.next = n: now the front part leads into n. The new node drops into the line." });
  };

  // ── delete ─────────────────────────────────────────────────────────────────
  const remove = (v: number): boolean => {
    t.vars.v = v;
    t.emit({ line: "d_if_empty", tag: "COMPARE", say: head === null ? "head == null → true: nothing to delete." : "head == null → false: the list has nodes." });
    if (head === null) {
      t.emit({ line: "d_ret_empty", tag: "RESULT", say: "return false: there was nothing to delete.", ops: [{ t: "return", value: false }] });
      return false;
    }
    const hv = t.node(head).value;
    t.emit({ line: "d_if_head", tag: "COMPARE", say: `head.val == v → ${hv} == ${v} → ${hv === v}. ${hv === v ? "The first node is the one to delete." : "The first node is not it."}` });
    if (hv === v) {
      const old = head;
      const nxt = t.node(old).next;
      setHead(nxt);
      t.state(old, "error");
      t.raise(old, true);
      t.emit({ line: "d_head", tag: "UPDATE", say: `head = head.next: head moves to the second node. The old first node (${nm(old)}) is cut off: nothing points at it any more.` });
      t.remove(old);
      t.emit({ line: "d_ret_head", tag: "RESULT", say: "return true. The cut-off node has no references left, so Java's garbage collector will free it.", ops: [{ t: "return", value: true }] });
      return true;
    }
    let curr = head;
    setLocal("curr", curr);
    t.emit({ line: "d_curr", tag: "UPDATE", say: "curr starts at head. We look one node ahead (curr.next) for v, because to unlink a node we need the node before it." });
    const L = items().length;
    for (let k = 1; ; k++) {
      const nx = t.node(curr).next;
      const has = nx !== null;
      const differs = has && t.node(nx).value !== v;
      const go = has && differs;
      t.loops = [t.loops[0], whileCtx("while curr.next != null && curr.next.val != v", k, go, L - 1)];
      t.emit({ line: "d_while", tag: go ? "LOOP" : "RESULT", say: !has ? "curr.next != null → false. We reached the end without finding v." : go ? `curr.next.val != v → ${t.node(nx).value} != ${v} → true. The next node is not it: keep walking.` : `curr.next.val != v → ${t.node(nx).value} != ${v} → false. The node after curr holds v: stop.` });
      if (!go) break;
      curr = nx!;
      setLocal("curr", curr);
      t.emit({ line: "d_adv", tag: "UPDATE", say: `curr = curr.next: curr is now ${nm(curr)}.` });
    }
    const none = t.node(curr).next === null;
    t.emit({ line: "d_if_none", tag: "COMPARE", say: none ? "curr.next == null → true: v was not found." : "curr.next == null → false: curr.next is the node holding v." });
    if (none) {
      t.emit({ line: "d_ret_none", tag: "RESULT", say: "return false: v is not in the list.", ops: [{ t: "return", value: false }] });
      return false;
    }
    const doomed = t.node(curr).next!;
    t.next(curr, t.node(doomed).next);
    t.state(doomed, "error");
    t.raise(doomed, true);
    t.emit({ line: "d_unlink", tag: "UPDATE", say: `curr.next = curr.next.next: curr now points straight past ${nm(doomed)} to the node after it. The doomed node is skipped: no arrow leads into it.` });
    t.remove(doomed);
    t.emit({ line: "d_ret_true", tag: "RESULT", say: "return true. The skipped node has no references left, so it is garbage collected.", ops: [{ t: "return", value: true }] });
    return true;
  };

  // ── search ─────────────────────────────────────────────────────────────────
  const search = (v: number): boolean => {
    t.vars.v = v;
    let curr: string | null = head;
    setLocal("curr", curr);
    t.emit({ line: "s_curr", tag: "UPDATE", say: "curr starts at head and will visit the nodes one by one." });
    const L = items().length;
    for (let k = 1; ; k++) {
      const go = curr !== null;
      t.loops = [t.loops[0], whileCtx("while curr != null", k, go, L)];
      t.emit({ line: "s_while", tag: go ? "LOOP" : "RESULT", say: go ? `curr != null → true. curr is ${nm(curr)}.` : "curr != null → false. curr fell off the end of the list." });
      if (!go) break;
      const hit = t.node(curr!).value === v;
      t.emit({ line: "s_if", tag: "COMPARE", say: `curr.val == v → ${t.node(curr!).value} == ${v} → ${hit}. ${hit ? "Found it!" : "Not this one."}` });
      if (hit) {
        t.state(curr!, "done");
        t.emit({ line: "s_ret_true", tag: "RESULT", say: `return true: ${v} is in the list.`, ops: [{ t: "return", value: true }] });
        return true;
      }
      curr = t.node(curr!).next;
      setLocal("curr", curr);
      t.emit({ line: "s_adv", tag: "UPDATE", say: `curr = curr.next: curr moves on to ${nm(curr)}.` });
    }
    t.emit({ line: "s_ret_false", tag: "RESULT", say: `return false: ${v} is not in the list.`, ops: [{ t: "return", value: false }] });
    return false;
  };

  // ── toText ─────────────────────────────────────────────────────────────────
  const toText = (): string => {
    let text = "";
    t.emit({ line: "t_sb", tag: "UPDATE", say: "A StringBuilder collects the text." });
    let curr: string | null = head;
    setLocal("curr", curr);
    t.emit({ line: "t_curr", tag: "UPDATE", say: "curr starts at head." });
    const L = items().length;
    for (let k = 1; ; k++) {
      const go = curr !== null;
      t.loops = [whileCtx("while curr != null", k, go, L)];
      t.emit({ line: "t_while", tag: go ? "LOOP" : "RESULT", say: go ? `curr != null → true.` : "curr != null → false: every node has been printed." });
      if (!go) break;
      text += `${t.node(curr!).value} -> `;
      t.emit({ line: "t_app", tag: "UPDATE", say: `Append ${t.node(curr!).value} and an arrow. Text so far: “${text}”.` });
      curr = t.node(curr!).next;
      setLocal("curr", curr);
      t.emit({ line: "t_adv", tag: "UPDATE", say: `curr = curr.next: ${nm(curr)}.` });
    }
    text += "null";
    t.emit({ line: "t_null", tag: "UPDATE", say: "Append the word null: the end of the list." });
    t.emit({ line: "t_ret", tag: "RESULT", say: `return “${text}”.`, ops: [{ t: "return", value: text }] });
    return text;
  };

  t.vars.head = "null";
  t.tag("head", null);
  t.emit({ line: "head0", tag: "CONCEPT", say: "The list starts empty: head is null, so there are no nodes yet. A linked list is just nodes that point at each other, plus head to say where it starts." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}. We run them one after another on the same list.` });

  drive(t, cmds, CHAIN, { for: "for", split: "split", test: (n) => `if_${n}` }, (c) => {
    const [a, b] = c.args;
    switch (c.name) {
      case "addFirst":
        t.emit({ line: "do_addFirst", tag: "UPDATE", say: `Parse the number and call addFirst(${a}).` });
        addFirst(a);
        break;
      case "addLast":
        t.emit({ line: "do_addLast", tag: "UPDATE", say: `Parse the number and call addLast(${a}).` });
        addLast(a);
        break;
      case "insert":
        t.emit({ line: "do_insert", tag: "UPDATE", say: `Parse both numbers and call insert(${a}, ${b}).` });
        insert(a, b);
        break;
      case "delete": {
        t.emit({ line: "do_delete", tag: "UPDATE", say: `Call delete(${a}); println will print its result.` });
        const r = remove(a);
        cleanup();
        t.emit({ line: "do_delete", tag: "RESULT", say: `delete returned ${r}, so println prints “delete ${a} -> ${r}”.`, output: [`delete ${a} -> ${r}`] });
        break;
      }
      default: {
        t.emit({ line: "do_search", tag: "UPDATE", say: `Call search(${a}); println will print its result.` });
        const r = search(a);
        cleanup();
        t.emit({ line: "do_search", tag: "RESULT", say: `search returned ${r}, so println prints “search ${a} -> ${r}”.`, output: [`search ${a} -> ${r}`] });
      }
    }
    cleanup();
  });

  t.emit({ line: "print", tag: "UPDATE", say: "Finally print the whole list: toText() walks it from head to null." });
  const text = toText();
  cleanup();
  t.loops = [];
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${text}”.`, output: [text] });
  return t.steps;
}

/** Plain-array model of the same program: the expected output, or an error when the list would get too long / an index is invalid. */
export function reference(cmds: Cmd[]): { out: string[]; error?: string } {
  const list: number[] = [];
  const out: string[] = [];
  for (const c of cmds) {
    const [a, b] = c.args;
    if (c.name === "addFirst") list.unshift(a);
    else if (c.name === "addLast") list.push(a);
    else if (c.name === "insert") {
      if (a < 0 || a > list.length) return { out, error: `insert ${a} ${b}: the index must be between 0 and the current length (${list.length}).` };
      list.splice(a, 0, b);
    } else if (c.name === "delete") {
      const k = list.indexOf(a);
      if (k >= 0) list.splice(k, 1);
      out.push(`delete ${a} -> ${k >= 0}`);
    } else out.push(`search ${a} -> ${list.includes(a)}`);
    if (list.length > MAX_NODES) return { out, error: `The list would grow past ${MAX_NODES} nodes (“${c.text}”). Delete something first or use fewer adds.` };
  }
  out.push([...list, "null"].join(" -> "));
  return { out };
}

function parse(raw: string): ParseResult<Cmd[]> {
  const r = parseCommands(raw, { addFirst: 1, addLast: 1, insert: 2, delete: 1, search: 1 }, { maxLen: 9, example: "addLast 4, addFirst 2, insert 1 9, delete 4, search 9" });
  if (!r.ok) return r;
  const ref = reference(r.value);
  return ref.error ? { ok: false, error: ref.error } : r;
}

export const singlyLinkedList: Lesson<Cmd[]> = {
  slug: "singly-linked-list",
  title: "Singly Linked List",
  category: "Linked Lists",
  difficulty: "Easy",
  intro:
    "A singly linked list stores values in separate nodes. Each node holds a value and one pointer, next, to the following node; the variable head points at the first node and the last node's next is null. Because nodes are linked by pointers, inserting or deleting only means re-pointing a few arrows: nothing has to shift.",
  notice:
    "Watch the arrows, not just the boxes. A new node floats above the line until it is linked in; a deleted node is cut off when the arrow before it skips past it. The tags (head, curr, n) are Java variables that point at nodes.",
  complexity: {
    time: "O(1) head · O(n) the rest",
    space: "O(1) extra",
    why: "Changing head is instant, but every other operation has to walk the list from head until it reaches the right spot, one node at a time. Once there, re-pointing the arrows costs O(1).",
  },
  java,
  pseudocode,
  defaultInput: "addLast 4, addLast 8, addLast 15, addFirst 2, insert 2 9, delete 8, search 15",
  inputHint: "commands: addFirst 5, addLast 7, insert 1 9, delete 7, search 9",
  presets: [
    { label: "Build & edit", input: "addLast 4, addLast 8, addLast 15, addFirst 2, insert 2 9, delete 8, search 15" },
    { label: "Delete the head", input: "addLast 3, addLast 5, addLast 7, delete 3, search 3" },
    { label: "Insert in the middle", input: "addLast 1, addLast 2, addLast 4, insert 2 3, insert 4 5" },
    { label: "Missing value", input: "addFirst 6, addFirst 5, delete 9, search 9" },
  ],
  parseInput: parse,
  trace,
};

export default singlyLinkedList;
