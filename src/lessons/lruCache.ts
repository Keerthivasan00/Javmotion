import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import { ListTracer } from "../engine/listTracer";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { listHelpers } from "./listKit";

const CAPACITY = 3;

const java: CodeLines = [
  ["import", "import java.util.HashMap;"],
  ["import2", "import java.util.Map;"],
  ["blank0", ""],
  ["class", "public class LRUCache {"],
  ["node", "    static class Node {"],
  ["nkey", "        int key, val;"],
  ["nlinks", "        Node prev, next;"],
  ["nctor", "        Node(int key, int val) { this.key = key; this.val = val; }"],
  ["nend", "    }"],
  ["blank1", ""],
  ["cap0", "    static int capacity = 3;"],
  ["map0", "    static Map<Integer, Node> map = new HashMap<>();"],
  ["sent0", "    static Node head = new Node(0, 0), tail = new Node(0, 0); // sentinels"],
  ["blank2", ""],
  ["usig", "    static void unlink(Node n) {"],
  ["u_pn", "        n.prev.next = n.next;"],
  ["u_np", "        n.next.prev = n.prev;"],
  ["uend", "    }"],
  ["blank3", ""],
  ["asig", "    static void addFront(Node n) {"],
  ["a_nn", "        n.next = head.next;"],
  ["a_np", "        n.prev = head;"],
  ["a_hp", "        head.next.prev = n;"],
  ["a_hn", "        head.next = n;"],
  ["aend", "    }"],
  ["blank4", ""],
  ["gsig", "    static int get(int key) {"],
  ["g_node", "        Node n = map.get(key);"],
  ["g_if", "        if (n == null) {"],
  ["g_miss", "            return -1;"],
  ["g_endif", "        }"],
  ["g_unlink", "        unlink(n);"],
  ["g_add", "        addFront(n);"],
  ["g_ret", "        return n.val;"],
  ["gend", "    }"],
  ["blank5", ""],
  ["psig", "    static void put(int key, int val) {"],
  ["p_node", "        Node n = map.get(key);"],
  ["p_if", "        if (n != null) {"],
  ["p_set", "            n.val = val;"],
  ["p_unlink", "            unlink(n);"],
  ["p_add", "            addFront(n);"],
  ["p_ret", "            return;"],
  ["p_endif", "        }"],
  ["p_full", "        if (map.size() == capacity) {"],
  ["p_lru", "            Node lru = tail.prev;"],
  ["p_ulru", "            unlink(lru);"],
  ["p_rm", "            map.remove(lru.key);"],
  ["p_endfull", "        }"],
  ["p_new", "        n = new Node(key, val);"],
  ["p_put", "        map.put(key, n);"],
  ["p_addn", "        addFront(n);"],
  ["pend", "    }"],
  ["blank6", ""],
  ["main", "    public static void main(String[] args) {"],
  ["init1", "        head.next = tail;"],
  ["init2", "        tail.prev = head;"],
  ["cmds", "        String[] cmds = {\"put 1 10\", \"put 2 20\", \"get 1\", \"put 3 30\", \"put 4 40\", \"get 2\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_put", "            if (p[0].equals(\"put\")) {"],
  ["do_put", "                put(Integer.parseInt(p[1]), Integer.parseInt(p[2]));"],
  ["if_get", "            } else if (p[0].equals(\"get\")) {"],
  ["do_get", "                System.out.println(\"get \" + p[1] + \" -> \" + get(Integer.parseInt(p[1])));"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"cache (most recent first): \" + order());"],
  ["endmain", "    }"],
  ["blank7", ""],
  ["hsig", "    // Setup helper (not animated): lists the cache from most to least recently used."],
  ["ohead", "    static String order() {"],
  ["osb", "        StringBuilder sb = new StringBuilder();"],
  ["ofor", "        for (Node n = head.next; n != tail; n = n.next) {"],
  ["oapp", "            sb.append(n.key).append('=').append(n.val).append(n.next == tail ? \"\" : \", \");"],
  ["oend", "        }"],
  ["oret", "        return \"[\" + sb + \"]\";"],
  ["oendsig", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["cap0", "SET capacity TO 3   (the cache holds at most 3 entries)"],
  ["map0", "CREATE an empty HashMap: key → node   (finds a node in O(1))"],
  ["sent0", "CREATE two sentinel nodes head and tail   (fixed ends of the list)"],
  ["usig", "FUNCTION unlink(n)"],
  ["u_pn", "  POINT the previous node's next AT n.next"],
  ["u_np", "  POINT the next node's prev AT n.prev   (n is now cut out)"],
  ["asig", "FUNCTION addFront(n)"],
  ["a_nn", "  POINT n.next AT the node after head"],
  ["a_np", "  POINT n.prev AT head"],
  ["a_hp", "  POINT that old first node's prev AT n"],
  ["a_hn", "  POINT head.next AT n   (n is now the most recent)"],
  ["gsig", "FUNCTION get(key)"],
  ["g_node", "  LOOK UP key in the HashMap, giving n"],
  ["g_if", "  IF n is missing THEN"],
  ["g_miss", "    RETURN -1"],
  ["g_unlink", "  UNLINK n from its place"],
  ["g_add", "  ADD n at the front   (it was just used)"],
  ["g_ret", "  RETURN n's value"],
  ["psig", "FUNCTION put(key, val)"],
  ["p_node", "  LOOK UP key in the HashMap, giving n"],
  ["p_if", "  IF n exists THEN"],
  ["p_set", "    SET n's value TO val"],
  ["p_unlink", "    UNLINK n"],
  ["p_add", "    ADD n at the front"],
  ["p_ret", "    STOP"],
  ["p_full", "  IF the HashMap is full THEN"],
  ["p_lru", "    SET lru TO the node just before tail   (least recently used)"],
  ["p_ulru", "    UNLINK lru"],
  ["p_rm", "    REMOVE lru's key FROM the HashMap   (evicted)"],
  ["p_new", "  CREATE a new node n for key and val"],
  ["p_put", "  STORE key → n IN the HashMap"],
  ["p_addn", "  ADD n at the front"],
  ["main", "MAIN"],
  ["init1", "  POINT head.next AT tail"],
  ["init2", "  POINT tail.prev AT head   (an empty list is head ⇄ tail)"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_put", "    IF p[0] is put THEN"],
  ["do_put", "      CALL put with key and value"],
  ["if_get", "    ELSE IF p[0] is get THEN"],
  ["do_get", "      PRINT the result of get"],
  ["print", "  PRINT the cache from most to least recently used"],
];

export function trace(cmds: Cmd[]): Step[] {
  const t = new ListTracer(true, [{ id: "L" }]);
  const { nm, point, drop } = listHelpers(t);
  const entries: { key: string; node: string }[] = [];
  const val = new Map<string, number>();
  let seq = 0;
  const sync = () => (t.map = { title: "HashMap (key → node)", entries: entries.map((e) => ({ key: e.key, node: e.node })) });
  const label = (k: number, v: number) => `${k}:${v}`;
  const keyOf = (id: string) => String(t.node(id).value).split(":")[0];
  const first = () => t.node("H").next!;
  const cleanup = () => {
    drop("n", "lru", "key", "val");
    t.clearStates();
    sync();
    t.loops = t.loops.slice(0, 1);
  };
  const entry = (k: number) => entries.find((e) => e.key === String(k));
  const flag = (k: number | null) => {
    sync();
    if (k !== null) {
      const e = t.map!.entries.find((x) => x.key === String(k));
      if (e) e.state = "active";
    }
  };

  const unlink = (n: string, doomed: boolean) => {
    const node = t.node(n);
    t.next(node.prev!, node.next);
    t.emit({ line: "u_pn", tag: "UPDATE", say: `n.prev.next = n.next: the node before ${nm(n)} now points forward past it, to ${nm(node.next)}.` });
    t.prev(node.next!, node.prev!);
    t.raise(n, true);
    t.state(n, doomed ? "error" : "active");
    t.emit({ line: "u_np", tag: "UPDATE", say: `n.next.prev = n.prev: the node after ${nm(n)} now points backward past it. Nothing in the list points at ${nm(n)} any more: it is cut out (lifted).` });
  };
  const addFront = (n: string, fresh: boolean) => {
    const f = first();
    if (!fresh) t.place(n, { after: "H" });
    t.next(n, f);
    t.emit({ line: "a_nn", tag: "UPDATE", say: `n.next = head.next: ${nm(n)} will go right after head, so it points at the current first node (${nm(f)}).` });
    t.prev(n, "H");
    t.emit({ line: "a_np", tag: "UPDATE", say: "n.prev = head: and its backward arrow points at the head sentinel." });
    t.prev(f, n);
    t.emit({ line: "a_hp", tag: "UPDATE", say: `head.next.prev = n: the old first node's backward arrow now points at ${nm(n)}.` });
    t.next("H", n);
    t.raise(n, false);
    t.emit({ line: "a_hn", tag: "UPDATE", say: `head.next = n: head points at ${nm(n)}: it is now the most recently used node, right next to head.` });
  };

  const get = (key: number): number => {
    t.vars.key = key;
    const e = entry(key);
    const n = e ? e.node : null;
    point("n", n, { lane: "L" });
    flag(e ? key : null);
    t.emit({ line: "g_node", tag: "UPDATE", say: e ? `map.get(${key}) jumps straight to the node ${nm(n)} through the HashMap: no walking along the list.` : `map.get(${key}) finds nothing: n = null.` });
    t.emit({ line: "g_if", tag: "COMPARE", say: n === null ? "n == null → true: the key is not cached (a cache miss)." : "n == null → false: a cache hit." });
    if (n === null) {
      t.emit({ line: "g_miss", tag: "RESULT", say: "return -1: not in the cache.", ops: [{ t: "return", value: -1 }] });
      return -1;
    }
    t.emit({ line: "g_unlink", tag: "UPDATE", say: "This key was just used, so it must move to the front. First cut it out of its current place with unlink(n)." });
    unlink(n, false);
    t.emit({ line: "g_add", tag: "UPDATE", say: "Now put it back at the front with addFront(n)." });
    addFront(n, false);
    const v = val.get(String(key))!;
    t.emit({ line: "g_ret", tag: "RESULT", say: `return n.val: ${v}.`, ops: [{ t: "return", value: v }] });
    return v;
  };

  const put = (key: number, v: number) => {
    t.vars.key = key;
    t.vars.val = v;
    const e = entry(key);
    point("n", e ? e.node : null, { lane: "L" });
    flag(e ? key : null);
    t.emit({ line: "p_node", tag: "UPDATE", say: e ? `map.get(${key}) finds the existing node ${nm(e.node)}.` : `map.get(${key}) finds nothing: n = null. This is a new key.` });
    t.emit({ line: "p_if", tag: "COMPARE", say: e ? "n != null → true: the key is already cached, so only update it and mark it recently used." : "n != null → false: a new key." });
    if (e) {
      const n = e.node;
      val.set(String(key), v);
      t.setValue(n, label(key, v));
      t.emit({ line: "p_set", tag: "UPDATE", say: `n.val = ${v}: the stored value changes to ${v}.` });
      t.emit({ line: "p_unlink", tag: "UPDATE", say: "It was just used, so move it to the front: unlink(n) first." });
      unlink(n, false);
      t.emit({ line: "p_add", tag: "UPDATE", say: "Then addFront(n)." });
      addFront(n, false);
      t.emit({ line: "p_ret", tag: "NOTICE", say: "return: put is finished." });
      return;
    }
    const full = entries.length === CAPACITY;
    sync();
    t.emit({ line: "p_full", tag: "COMPARE", say: `map.size() == capacity → ${entries.length} == ${CAPACITY} → ${full}. ${full ? "The cache is full: something must be evicted to make room." : "There is still room."}` });
    if (full) {
      const lru = t.node("T").prev!;
      point("lru", lru);
      t.emit({ line: "p_lru", tag: "UPDATE", say: `lru = tail.prev: the node next to the tail sentinel is the least recently used: ${nm(lru)}.` });
      t.emit({ line: "p_ulru", tag: "UPDATE", say: "Cut the least recently used node out of the list with unlink(lru)." });
      unlink(lru, true);
      const k = keyOf(lru);
      entries.splice(
        entries.findIndex((x) => x.key === k),
        1,
      );
      val.delete(k);
      sync();
      drop("lru");
      t.remove(lru);
      t.emit({ line: "p_rm", tag: "UPDATE", say: `map.remove(lru.key): key ${k} is deleted from the HashMap too. The node has no references left, so it is garbage collected: evicted.` });
    }
    const id = `c${seq++}`;
    t.add(id, label(key, v), "L", { after: "H", raised: true });
    point("n", id);
    t.emit({ line: "p_new", tag: "UPDATE", say: `n = new Node(${key}, ${v}): a new node, floating above the list (not linked yet).` });
    entries.push({ key: String(key), node: id });
    val.set(String(key), v);
    sync();
    t.emit({ line: "p_put", tag: "UPDATE", say: `map.put(${key}, n): the HashMap remembers where the node for key ${key} is (dotted arrow).` });
    t.emit({ line: "p_addn", tag: "UPDATE", say: "addFront(n) links the new node in as the most recently used." });
    addFront(id, true);
  };

  t.add("H", "HEAD", "L", { dummy: true });
  t.add("T", "TAIL", "L", { dummy: true });
  sync();
  t.emit({ line: "cap0", tag: "CONCEPT", say: `The cache holds at most ${CAPACITY} entries. When it is full, the least recently used entry is thrown out.` });
  t.emit({ line: "map0", tag: "CONCEPT", say: "A HashMap finds the node for a key instantly. The doubly linked list keeps the nodes in order of use: most recent at the front, least recent at the back." });
  t.emit({ line: "sent0", tag: "CONCEPT", say: "Two sentinel nodes, head and tail (dashed), sit at the ends. They hold no data but mean we never have to special-case an empty or one-element list." });
  t.next("H", "T");
  t.emit({ line: "init1", tag: "UPDATE", say: "head.next = tail: forward arrow from head to tail." });
  t.prev("T", "H");
  t.emit({ line: "init2", tag: "UPDATE", say: "tail.prev = head: and back again. The empty cache is just head ⇄ tail." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}: put stores a value, get reads one.` });

  drive(t, cmds, ["put", "get"], { for: "for", split: "split", test: (n) => `if_${n}` }, (c) => {
    if (c.name === "put") {
      t.emit({ line: "do_put", tag: "UPDATE", say: `Parse the numbers and call put(${c.args[0]}, ${c.args[1]}).` });
      put(c.args[0], c.args[1]);
    } else {
      t.emit({ line: "do_get", tag: "UPDATE", say: `Call get(${c.args[0]}); println will print its result.` });
      const r = get(c.args[0]);
      cleanup();
      t.emit({ line: "do_get", tag: "RESULT", say: `get returned ${r}, so println prints “get ${c.args[0]} -> ${r}”.`, output: [`get ${c.args[0]} -> ${r}`] });
    }
    cleanup();
  });
  t.loops = [];
  const order = t.walk(first()).filter((id) => id !== "T");
  const text = `[${order.map((id) => `${keyOf(id)}=${val.get(keyOf(id))}`).join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `order() lists the nodes from head to tail: ${text}. println prints it.`, output: [`cache (most recent first): ${text}`] });
  return t.steps;
}

/** Plain model with a LinkedHashMap-like order list. */
export function reference(cmds: Cmd[]): { out: string[]; order: [number, number][] } {
  const order: [number, number][] = []; // most recent first
  const out: string[] = [];
  for (const c of cmds) {
    const [k, v] = c.args;
    const at = order.findIndex((e) => e[0] === k);
    if (c.name === "get") {
      if (at < 0) out.push(`get ${k} -> -1`);
      else {
        const e = order.splice(at, 1)[0];
        order.unshift(e);
        out.push(`get ${k} -> ${e[1]}`);
      }
    } else {
      if (at >= 0) order.splice(at, 1);
      else if (order.length === CAPACITY) order.pop();
      order.unshift([k, v]);
    }
  }
  out.push(`cache (most recent first): [${order.map(([k, v]) => `${k}=${v}`).join(", ")}]`);
  return { out, order };
}

function parse(raw: string): ParseResult<Cmd[]> {
  return parseCommands(raw, { put: 2, get: 1 }, { maxLen: 9, example: "put 1 10, put 2 20, get 1, put 3 30", lo: 0, hi: 99 });
}

export const lruCache: Lesson<Cmd[]> = {
  slug: "lru-cache",
  title: "LRU Cache",
  category: "Linked Lists",
  difficulty: "Hard",
  intro:
    "A Least Recently Used cache keeps the most useful entries and throws out the one that has gone unused the longest. Both get and put must be O(1). The trick is to combine two structures: a HashMap to find any entry instantly, and a doubly linked list that keeps the entries in order of use so that moving an entry to the front, or dropping the last one, takes just a few pointer changes.",
  notice:
    "Read the picture as two views of the same nodes. The HashMap (bottom, dotted arrows) answers “where is key k?”. The list (top) answers “which one is the oldest?”: it is always the node next to TAIL. Every get or put of an existing key unlinks the node and re-links it right after HEAD.",
  complexity: {
    time: "O(1) per get and put",
    space: "O(capacity)",
    why: "The HashMap finds the node in O(1) and, because the list is doubly linked, unlinking a known node and re-linking it at the front are each a fixed number of pointer assignments. Evicting the oldest node is O(1) too, since TAIL.prev is the oldest. A singly linked list would need an O(n) walk to find the previous node.",
  },
  java,
  pseudocode,
  defaultInput: "put 1 10, put 2 20, get 1, put 3 30, put 4 40, get 2",
  inputHint: "commands: put 1 10, get 1  (capacity is 3)",
  presets: [
    { label: "Evict the oldest", input: "put 1 10, put 2 20, get 1, put 3 30, put 4 40, get 2" },
    { label: "Update a key", input: "put 1 10, put 2 20, put 1 99, get 1, get 2" },
    { label: "Reads refresh", input: "put 1 1, put 2 2, put 3 3, get 1, put 4 4, get 2, get 3" },
    { label: "Misses", input: "get 5, put 5 50, get 6" },
  ],
  parseInput: parse,
  trace,
};

export default lruCache;
