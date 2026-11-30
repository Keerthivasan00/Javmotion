import { HashTracer, statsText } from "../engine/hashTracer";
import { drive, parseWordCommands, type WCmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { calcText, chainLoop, indexOfKey } from "./hashKit";

const CAP = 8;
const MAX_ENTRIES = 7;

const java: CodeLines = [
  ["class", "public class HashMapDemo {"],
  ["ent", "    static class Entry {"],
  ["ent1", "        String key;"],
  ["ent2", "        int value;"],
  ["ent3", "        Entry next;"],
  ["ent4", "        Entry(String key, int value, Entry next) { this.key = key; this.value = value; this.next = next; }"],
  ["ent5", "    }"],
  ["blank0", ""],
  ["table", "    static Entry[] table = new Entry[8];"],
  ["size", "    static int size = 0;"],
  ["blank1", ""],
  ["idxsig", "    static int indexOf(String key) {"],
  ["idx", "        return Math.floorMod(key.hashCode(), table.length);"],
  ["idxend", "    }"],
  ["blank2", ""],
  ["putsig", "    static void put(String key, int value) {"],
  ["put_i", "        int i = indexOf(key);"],
  ["put_for", "        for (Entry e = table[i]; e != null; e = e.next) {"],
  ["put_if", "            if (e.key.equals(key)) {"],
  ["put_set", "                e.value = value;"],
  ["put_ret", "                return;"],
  ["put_endif", "            }"],
  ["put_endfor", "        }"],
  ["put_new", "        table[i] = new Entry(key, value, table[i]);"],
  ["put_size", "        size++;"],
  ["putend", "    }"],
  ["blank3", ""],
  ["getsig", "    static Integer get(String key) {"],
  ["get_i", "        int i = indexOf(key);"],
  ["get_for", "        for (Entry e = table[i]; e != null; e = e.next) {"],
  ["get_if", "            if (e.key.equals(key)) {"],
  ["get_ret", "                return e.value;"],
  ["get_endif", "            }"],
  ["get_endfor", "        }"],
  ["get_null", "        return null;"],
  ["getend", "    }"],
  ["blank4", ""],
  ["rmsig", "    static void remove(String key) {"],
  ["rm_i", "        int i = indexOf(key);"],
  ["rm_prev", "        Entry prev = null;"],
  ["rm_for", "        for (Entry e = table[i]; e != null; e = e.next) {"],
  ["rm_if", "            if (e.key.equals(key)) {"],
  ["rm_chk", "                if (prev == null) {"],
  ["rm_head", "                    table[i] = e.next;"],
  ["rm_else", "                } else {"],
  ["rm_mid", "                    prev.next = e.next;"],
  ["rm_endchk", "                }"],
  ["rm_size", "                size--;"],
  ["rm_ret", "                return;"],
  ["rm_endif", "            }"],
  ["rm_setprev", "            prev = e;"],
  ["rm_endfor", "        }"],
  ["rmend", "    }"],
  ["blank5", ""],
  ["main", "    public static void main(String[] args) {"],
  ["cmds", "        String[] cmds = {\"put cat 5\", \"put dog 7\", \"put tac 9\", \"get tac\", \"put cat 6\", \"remove dog\", \"get dog\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_put", "            if (p[0].equals(\"put\")) {"],
  ["do_put", "                put(p[1], Integer.parseInt(p[2]));"],
  ["if_get", "            } else if (p[0].equals(\"get\")) {"],
  ["do_get", "                System.out.println(\"get \" + p[1] + \" -> \" + get(p[1]));"],
  ["if_remove", "            } else if (p[0].equals(\"remove\")) {"],
  ["do_remove", "                remove(p[1]);"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"size = \" + size);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["table", "CREATE a table of 8 empty buckets"],
  ["size", "SET size TO 0"],
  ["idxsig", "FUNCTION indexOf(key)"],
  ["idx", "  RETURN hash code of key, wrapped into 0..7"],
  ["putsig", "FUNCTION put(key, value)"],
  ["put_i", "  FIND the bucket index i of key"],
  ["put_for", "  REPEAT for each entry e in bucket i"],
  ["put_if", "    IF e has this key THEN"],
  ["put_set", "      REPLACE its value"],
  ["put_ret", "      STOP"],
  ["put_new", "  ADD a new entry at the front of bucket i"],
  ["put_size", "  ADD 1 to size"],
  ["getsig", "FUNCTION get(key)"],
  ["get_i", "  FIND the bucket index i of key"],
  ["get_for", "  REPEAT for each entry e in bucket i"],
  ["get_if", "    IF e has this key THEN"],
  ["get_ret", "      RETURN its value"],
  ["get_null", "  RETURN null (key not found)"],
  ["rmsig", "FUNCTION remove(key)"],
  ["rm_i", "  FIND the bucket index i of key"],
  ["rm_prev", "  SET prev TO nothing"],
  ["rm_for", "  REPEAT for each entry e in bucket i"],
  ["rm_if", "    IF e has this key THEN"],
  ["rm_chk", "      IF e is the first entry THEN"],
  ["rm_head", "        MAKE the bucket start at e.next"],
  ["rm_else", "      ELSE"],
  ["rm_mid", "        MAKE prev skip over e"],
  ["rm_size", "      SUBTRACT 1 from size"],
  ["rm_ret", "      STOP"],
  ["rm_setprev", "    REMEMBER e as prev"],
  ["main", "MAIN"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_put", "    IF p[0] is put THEN"],
  ["do_put", "      CALL put with the key and number"],
  ["if_get", "    ELSE IF p[0] is get THEN"],
  ["do_get", "      PRINT the value get returns"],
  ["if_remove", "    ELSE IF p[0] is remove THEN"],
  ["do_remove", "      CALL remove with the key"],
  ["print", "  PRINT size"],
];

/** Plain reference model: chains as arrays, new entries at the front. */
export function reference(cmds: WCmd[]): { out: string[]; chains: string[][]; size: number; error?: string } {
  const chains: { k: string; v: number }[][] = Array.from({ length: CAP }, () => []);
  const out: string[] = [];
  let size = 0;
  for (const c of cmds) {
    const key = c.args[0] as string;
    const ch = chains[indexOfKey(key, CAP)];
    const at = ch.findIndex((e) => e.k === key);
    if (c.name === "put") {
      if (at >= 0) ch[at].v = c.args[1] as number;
      else (ch.unshift({ k: key, v: c.args[1] as number }), size++);
      if (size > MAX_ENTRIES) return { out, chains: [], size, error: `The table would hold more than ${MAX_ENTRIES} entries. Remove one first.` };
    } else if (c.name === "get") out.push(`get ${key} -> ${at >= 0 ? ch[at].v : "null"}`);
    else if (at >= 0) (ch.splice(at, 1), size--);
  }
  out.push(`size = ${size}`);
  return { out, chains: chains.map((ch) => ch.map((e) => `${e.k}:${e.v}`)), size };
}

export function trace(cmds: WCmd[]): Step[] {
  const t = new HashTracer();
  t.addTable("t", "table (8 buckets)", CAP);
  const tb = t.table("t");
  let size = 0;
  const stats = () => (t.stats = statsText(size, CAP));
  t.vars.size = 0;
  stats();
  t.emit({ line: "table", tag: "CONCEPT", say: "table is an array of 8 buckets, all empty (null). Each bucket will hold a chain of entries whose keys hash to that index." });
  t.emit({ line: "size", tag: "CONCEPT", say: "size counts the entries stored in the whole map. It is 0 for now." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}: put stores a value, get looks one up, remove deletes a key.` });

  /** `int i = indexOf(key);` → the hash calculation. */
  const locate = (callLine: string, key: string): number => {
    t.emit({ line: callLine, tag: "CONCEPT", say: `indexOf("${key}") turns the key into a bucket number.` });
    const i = indexOfKey(key, CAP);
    t.calc = calcText(key, CAP);
    t.vars.i = i;
    t.mark("t", i, "active");
    t.emit({ line: "idx", tag: "UPDATE", say: `key.hashCode() is a number computed from the letters; floorMod wraps it into 0..${CAP - 1}. “${key}” belongs in bucket ${i}, so i = ${i}.` });
    return i;
  };

  drive(t, cmds, ["put", "get", "remove"], { for: "for", split: "split", test: (n) => `if_${n}`, reset: () => { t.calc = undefined; t.clearMarks(); } }, (c) => {
    t.clearMarks();
    t.calc = undefined;
    for (const k of ["key", "value", "i", "e", "prev"]) delete t.vars[k];
    const key = c.args[0] as string;
    const base = t.loops.slice();
    t.vars.key = key;
    if (c.name === "put") t.vars.value = c.args[1];
    const inner = (line: string, i: number, onHit: (pos: number) => void, onMiss?: (pos: number) => void): number => {
      // walks the chain of bucket i; returns the position of the matching entry or -1
      const chain = tb.buckets[i];
      for (let k = 0; k <= chain.length; k++) {
        const go = k < chain.length;
        t.loops = [...base, chainLoop(k, chain.length, go ? chain[k].key : undefined, !go)];
        if (go) t.vars.e = chain[k].key;
        else delete t.vars.e;
        for (const e of chain) delete e.state;
        if (go) chain[k].state = "active";
        t.emit({
          line: `${line}_for`,
          tag: "LOOP",
          say: go ? (k === 0 ? `e starts at the first entry of bucket ${i}: “${chain[k].key}”.` : `e = e.next moves on to “${chain[k].key}”.`) : chain.length === 0 ? `Bucket ${i} is empty (null), so e != null is false and the loop ends at once.` : "e is null: the end of the chain was reached without finding the key.",
        });
        if (!go) break;
        const hit = chain[k].key === key;
        t.emit({ line: `${line}_if`, tag: "COMPARE", say: `e.key.equals(key) → "${chain[k].key}".equals("${key}") is ${hit}.${hit ? " Found it." : ""}`, ops: [{ t: "compare", a: { id: chain[k].id }, b: { id: chain[k].id }, result: hit, text: `“${chain[k].key}” = “${key}” → ${hit}` }] });
        if (hit) {
          onHit(k);
          return k;
        }
        onMiss?.(k);
      }
      t.loops = base;
      return -1;
    };

    if (c.name === "put") {
      const value = c.args[1] as number;
      t.emit({ line: "do_put", tag: "CONCEPT", say: `put("${key}", ${value}) stores the pair: first find the bucket.` });
      const i = locate("put_i", key);
      const at = inner("put", i, (k) => {
        const e = tb.buckets[i][k];
        e.value = value;
        e.state = "done";
        t.emit({ line: "put_set", tag: "UPDATE", say: `The key already exists, so its value is replaced: “${key}” now maps to ${value}. A map never stores one key twice.`, ops: [{ t: "set", target: { id: e.id }, old: undefined, value }] });
        t.loops = base;
        t.emit({ line: "put_ret", tag: "RESULT", say: "return ends put(): no new entry is needed." });
      });
      if (at < 0) {
        const e = t.add("t", i, key, value, 0);
        e.state = "done";
        t.emit({ line: "put_new", tag: "UPDATE", say: `The key is new: a new Entry is created and placed at the FRONT of bucket ${i}'s chain; table[${i}] now points at it.`, ops: [{ t: "highlight", target: { id: e.id } }] });
        size++;
        t.vars.size = size;
        stats();
        t.emit({ line: "put_size", tag: "UPDATE", say: `size++ → the map now holds ${size} entr${size === 1 ? "y" : "ies"}.` });
      }
    } else if (c.name === "get") {
      t.emit({ line: "do_get", tag: "CONCEPT", say: `get("${key}") looks the key up.` });
      const i = locate("get_i", key);
      let result: string | number = "null";
      const at = inner("get", i, (k) => {
        const e = tb.buckets[i][k];
        e.state = "done";
        result = e.value as number;
        t.loops = base;
        t.emit({ line: "get_ret", tag: "RESULT", say: `The key matches, so get returns its value ${result}.`, ops: [{ t: "return", value: result }] });
      });
      if (at < 0) t.emit({ line: "get_null", tag: "RESULT", say: "The whole chain was checked and no key matched, so get returns null.", ops: [{ t: "return", value: null }] });
      t.emit({ line: "do_get", tag: "RESULT", say: `println prints “get ${key} -> ${result}”.`, output: [`get ${key} -> ${result}`] });
    } else {
      t.emit({ line: "do_remove", tag: "CONCEPT", say: `remove("${key}") deletes the key if it is there.` });
      const i = locate("rm_i", key);
      t.vars.prev = "null";
      t.emit({ line: "rm_prev", tag: "UPDATE", say: "prev follows one step behind e, so we can re-link the chain around the removed entry. At first there is nothing before e." });
      let prevKey: string | null = null;
      const chain = tb.buckets[i];
      const at = inner("rm", i, (k) => {
        const e = chain[k];
        e.state = "error";
        const first = k === 0;
        t.emit({ line: "rm_chk", tag: "COMPARE", say: `prev == null → ${first}. ${first ? "e is the first entry of the chain." : `e has an entry in front of it (“${prevKey}”).`}` });
        if (first) {
          t.emit({ line: "rm_head", tag: "UPDATE", say: `table[${i}] = e.next: the bucket now starts at ${chain[1] ? `“${chain[1].key}”` : "null"}, so “${key}” is cut out.` });
        } else {
          t.emit({ line: "rm_else", tag: "NOTICE", say: "prev is not null, so the else branch runs." });
          t.emit({ line: "rm_mid", tag: "UPDATE", say: `prev.next = e.next: “${prevKey}” now points past “${key}”.` });
        }
        t.take(e.id);
        size--;
        t.vars.size = size;
        stats();
        t.emit({ line: "rm_size", tag: "UPDATE", say: `size-- → ${size}. The removed entry has no more references and will be garbage collected.` });
        t.loops = base;
        t.emit({ line: "rm_ret", tag: "RESULT", say: "return ends remove()." });
      }, (k) => {
        prevKey = chain[k].key;
        t.vars.prev = prevKey;
        t.emit({ line: "rm_setprev", tag: "UPDATE", say: `Not this one. prev = e: prev now remembers “${prevKey}” before e moves on.` });
      });
      void at;
    }
  });
  t.calc = undefined;
  t.clearMarks();
  t.vars.size = size;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “size = ${size}”.`, output: [`size = ${size}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<WCmd[]> {
  const r = parseWordCommands(raw, { put: "wn", get: "w", remove: "w" }, { maxLen: 12, example: "put cat 5, get cat, remove cat", maxWord: 5 });
  if (!r.ok) return r;
  const ref = reference(r.value);
  return ref.error ? { ok: false, error: ref.error } : r;
}

export const hashMap: Lesson<WCmd[]> = {
  slug: "hashmap",
  title: "HashMap",
  category: "Hashing",
  difficulty: "Medium",
  intro:
    "A HashMap stores key → value pairs and finds a key almost instantly. It keeps an array of buckets. To store or find a key, it computes hash(key) % number-of-buckets: that number is the bucket where the key must live. Keys that land in the same bucket are kept in a short chain.",
  notice:
    "Watch the banner above the table: hash(\"cat\") % 8 = … gives the bucket. Only that one chain is searched, never the whole map. This is why get and put are O(1) on average: the work depends on the chain length, not on how many entries the map holds.",
  complexity: {
    time: "O(1) average, O(n) worst case",
    space: "O(n)",
    why: "A good hash spreads keys evenly, so every chain is short and a lookup touches a bucket plus a few entries. If every key landed in the same bucket the chain would hold all n entries and a lookup would walk them all.",
  },
  java,
  pseudocode,
  defaultInput: "put cat 5, put dog 7, put tac 9, get tac, put cat 6, remove dog, get dog",
  inputHint: "commands: put cat 5, get cat, remove cat",
  presets: [
    { label: "Put, get, remove", input: "put cat 5, put dog 7, put tac 9, get tac, put cat 6, remove dog, get dog" },
    { label: "Update a key", input: "put ant 1, put ant 2, put ant 3, get ant" },
    { label: "Missing key", input: "put bee 4, get cow, remove cow, get bee" },
    { label: "Full of keys", input: "put cat 1, put dog 2, put bird 3, put fish 4, put ant 5, put bee 6, get bird" },
  ],
  parseInput: parse,
  trace,
};

export default hashMap;
