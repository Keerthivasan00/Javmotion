import { HashTracer, statsText } from "../engine/hashTracer";
import type { CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";
import { calcText, indexOfKey, WORDS } from "./hashKit";

const MAX_KEYS = 8;

const java: CodeLines = [
  ["class", "public class RehashDemo {"],
  ["ent", "    static class Entry {"],
  ["ent1", "        String key;"],
  ["ent2", "        Entry next;"],
  ["ent3", "        Entry(String key, Entry next) { this.key = key; this.next = next; }"],
  ["ent4", "    }"],
  ["blank0", ""],
  ["table", "    static Entry[] table = new Entry[4];"],
  ["size", "    static int size = 0;"],
  ["blank1", ""],
  ["idxsig", "    static int indexOf(String key, int cap) {"],
  ["idx", "        return Math.floorMod(key.hashCode(), cap);"],
  ["idxend", "    }"],
  ["blank2", ""],
  ["addsig", "    static void add(String key) {"],
  ["add_i", "        int i = indexOf(key, table.length);"],
  ["add_new", "        table[i] = new Entry(key, table[i]);"],
  ["add_size", "        size++;"],
  ["add_if", "        if (size > table.length * 3 / 4) {"],
  ["add_resize", "            resize();"],
  ["add_endif", "        }"],
  ["addend", "    }"],
  ["blank3", ""],
  ["ressig", "    static void resize() {"],
  ["res_old", "        Entry[] old = table;"],
  ["res_new", "        table = new Entry[old.length * 2];"],
  ["res_for", "        for (int b = 0; b < old.length; b++) {"],
  ["res_e", "            Entry e = old[b];"],
  ["res_while", "            while (e != null) {"],
  ["res_next", "                Entry next = e.next;"],
  ["res_i", "                int i = indexOf(e.key, table.length);"],
  ["res_link", "                e.next = table[i];"],
  ["res_head", "                table[i] = e;"],
  ["res_adv", "                e = next;"],
  ["res_endw", "            }"],
  ["res_endfor", "        }"],
  ["resend", "    }"],
  ["blank4", ""],
  ["main", "    public static void main(String[] args) {"],
  ["keys", "        String[] keys = {\"cat\", \"dog\", \"tac\", \"pig\", \"bee\", \"owl\", \"hen\"}; // the input box replaces these"],
  ["for", "        for (String k : keys) {"],
  ["do_add", "            add(k);"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"capacity \" + table.length + \", size \" + size);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["table", "CREATE a table of 4 empty buckets"],
  ["size", "SET size TO 0"],
  ["idxsig", "FUNCTION indexOf(key, cap)"],
  ["idx", "  RETURN hash code of key, wrapped into 0..cap-1"],
  ["addsig", "FUNCTION add(key)"],
  ["add_i", "  FIND the bucket index i of key"],
  ["add_new", "  ADD a new entry at the front of bucket i"],
  ["add_size", "  ADD 1 to size"],
  ["add_if", "  IF size is more than 3/4 of the buckets THEN"],
  ["add_resize", "    CALL resize"],
  ["ressig", "FUNCTION resize()"],
  ["res_old", "  KEEP the current table as old"],
  ["res_new", "  CREATE a new table with twice as many buckets"],
  ["res_for", "  REPEAT for each bucket b of old"],
  ["res_e", "    SET e TO the first entry of that bucket"],
  ["res_while", "    REPEAT WHILE e is not null"],
  ["res_next", "      REMEMBER the entry after e"],
  ["res_i", "      FIND the NEW bucket index i of e's key"],
  ["res_link", "      POINT e at the current first entry of new bucket i"],
  ["res_head", "      MAKE e the first entry of new bucket i"],
  ["res_adv", "      MOVE on to the remembered entry"],
  ["main", "MAIN"],
  ["keys", "  SET keys TO the input words"],
  ["for", "  REPEAT for each word k"],
  ["do_add", "    CALL add(k)"],
  ["print", "  PRINT capacity and size"],
];

/** Plain reference model. */
export function reference(keys: string[]): { out: string[]; cap: number; chains: string[][] } {
  let cap = 4;
  let table: string[][] = Array.from({ length: cap }, () => []);
  let size = 0;
  for (const k of keys) {
    table[indexOfKey(k, cap)].unshift(k);
    size++;
    if (size > (cap * 3) / 4 && size * 4 > cap * 3) {
      const next: string[][] = Array.from({ length: cap * 2 }, () => []);
      for (const chain of table) for (const e of chain) next[indexOfKey(e, cap * 2)].unshift(e);
      table = next;
      cap *= 2;
    }
  }
  return { out: [`capacity ${cap}, size ${size}`], cap, chains: table };
}

export function trace(keys: string[]): Step[] {
  const t = new HashTracer();
  let cur = "t0";
  let gen = 0;
  t.addTable(cur, "table (4 buckets)", 4);
  let size = 0;
  const cap = () => t.table(cur).buckets.length;
  const stats = () => (t.stats = statsText(size, cap()));
  const mainLoop = (k: number, go: boolean): LoopCtx[] => [{ id: "for-key", label: "for k in keys", iteration: go ? k + 1 : keys.length, total: keys.length, vars: { k: go ? keys[k] : "–" }, finished: !go }];
  t.vars.size = 0;
  t.vars.capacity = 4;
  stats();
  t.emit({ line: "table", tag: "CONCEPT", say: "The table starts small: only 4 buckets. A small table wastes little memory, but it fills up quickly." });
  t.emit({ line: "size", tag: "CONCEPT", say: "size counts the entries. The ratio size / buckets is the load factor; when it passes 0.75 the chains are getting long and the table must grow." });
  t.emit({ line: "keys", tag: "CONCEPT", say: `main creates ${keys.length} word${keys.length === 1 ? "" : "s"} to add, one after another.` });

  const idxStep = (callLine: string, key: string, c: number, who: string): number => {
    t.emit({ line: callLine, tag: "CONCEPT", say: `${who} asks indexOf for the bucket of “${key}” in a table with ${c} buckets.` });
    const i = indexOfKey(key, c);
    t.calc = calcText(key, c);
    t.vars.i = i;
    t.emit({ line: "idx", tag: "UPDATE", say: `hash("${key}") wrapped into 0..${c - 1} gives bucket ${i}.` });
    return i;
  };

  for (let k = 0; k <= keys.length; k++) {
    const go = k < keys.length;
    t.loops = mainLoop(k, go);
    if (go) t.vars.k = keys[k];
    else delete t.vars.k;
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `k = “${keys[k]}”: the next word to add.` : "No words are left, so the loop ends." });
    if (!go) break;
    const key = keys[k];
    const base = t.loops.slice();
    t.clearMarks();
    t.calc = undefined;
    for (const n of ["key", "i"]) delete t.vars[n];
    t.vars.key = key;
    t.emit({ line: "do_add", tag: "CONCEPT", say: `add("${key}") puts the word into the table.` });
    const i = idxStep("add_i", key, cap(), "add");
    t.mark(cur, i, "active");
    const e = t.add(cur, i, key, undefined, 0);
    e.state = "done";
    t.emit({ line: "add_new", tag: "UPDATE", say: `A new Entry for “${key}” becomes the FIRST entry of bucket ${i}; it points at whatever was there before.`, ops: [{ t: "highlight", target: { id: e.id } }] });
    size++;
    t.vars.size = size;
    stats();
    t.emit({ line: "add_size", tag: "UPDATE", say: `size++ → ${size}.` });
    const c = cap();
    const over = size > (c * 3) / 4;
    t.emit({ line: "add_if", tag: "COMPARE", say: `size > table.length * 3 / 4 → ${size} > ${c} * 3 / 4 = ${Math.floor((c * 3) / 4)} → ${over}. ${over ? "Too crowded: the table must grow." : "There is still room, nothing to do."}` });
    if (!over) continue;
    t.emit({ line: "add_resize", tag: "CONCEPT", say: `resize() builds a table with ${c * 2} buckets and re-inserts every entry.` });

    // ---- resize ----
    const resBase = base;
    t.clearMarks();
    t.calc = undefined;
    const oldId = cur;
    t.table(oldId).label = `old (${c} buckets)`;
    t.table(oldId).dim = true;
    t.vars.old = `table[${c}]`;
    t.emit({ line: "res_old", tag: "UPDATE", say: `old keeps a reference to the current table (${c} buckets) while table gets replaced.` });
    cur = `t${++gen}`;
    t.addTable(cur, `table (${c * 2} buckets)`, c * 2);
    t.vars.capacity = c * 2;
    stats();
    t.emit({ line: "res_new", tag: "UPDATE", say: `table = new Entry[${c} * 2]: a new, empty table with ${c * 2} buckets appears next to the old one.` });
    const old = t.table(oldId);
    for (let b = 0; b <= c; b++) {
      const goB = b < c;
      t.loops = [...resBase, { id: "for-b", label: "for b in old buckets", iteration: goB ? b + 1 : c, total: c, vars: { b: goB ? b : "–" }, finished: !goB }];
      if (goB) t.vars.b = b;
      else delete t.vars.b;
      t.mark(oldId, b - 1, undefined);
      if (goB) t.mark(oldId, b, "active");
      if (!goB) {
        t.removeTable(oldId);
        delete t.vars.old;
        delete t.vars.e;
        delete t.vars.next;
        t.calc = undefined;
      }
      t.emit({ line: "res_for", tag: goB ? "LOOP" : "RESULT", say: goB ? `b = ${b}: handle old bucket ${b} (${old.buckets[b].length} entr${old.buckets[b].length === 1 ? "y" : "ies"}).` : `b < old.length is false: every old bucket is done. The old table is garbage now and disappears; the new table is the table.` });
      if (!goB) break;
      let ent: string | undefined = old.buckets[b][0]?.id;
      t.vars.e = ent ? old.buckets[b][0].key : "null";
      t.emit({ line: "res_e", tag: "UPDATE", say: ent ? `e is the first entry of old bucket ${b}: “${old.buckets[b][0].key}”.` : `old bucket ${b} is empty, so e is null.` });
      let round = 0;
      for (;;) {
        const chainLen = old.buckets[b].length;
        const goE = ent !== undefined;
        t.loops = [...resBase, { id: "for-b", label: "for b in old buckets", iteration: b + 1, total: c, vars: { b }, finished: false }, { id: "while-e", label: "while e != null", iteration: goE ? round + 1 : round, total: round + chainLen, totalIsMax: true, vars: { e: goE ? old.buckets[b][0].key : "null" }, finished: !goE }];
        t.emit({ line: "res_while", tag: "COMPARE", say: goE ? `e != null → true: “${old.buckets[b][0].key}” still has to move.` : "e != null → false: this old bucket is empty, on to the next one." });
        if (!goE) break;
        const ee = old.buckets[b][0];
        const nxt = old.buckets[b][1];
        t.vars.next = nxt ? nxt.key : "null";
        t.emit({ line: "res_next", tag: "UPDATE", say: `next remembers the entry after e (${nxt ? `“${nxt.key}”` : "null"}), because e.next is about to be overwritten.` });
        const ni = idxStep("res_i", ee.key, c * 2, "resize");
        t.mark(cur, ni, "active");
        const dest = t.table(cur).buckets[ni];
        t.emit({ line: "res_link", tag: "UPDATE", say: `e.next = table[${ni}]: e now points at ${dest[0] ? `“${dest[0].key}”, the current first entry of new bucket ${ni}` : `null, because new bucket ${ni} is empty`}.` });
        t.move(ee.id, cur, ni, 0);
        ee.state = "done";
        t.emit({ line: "res_head", tag: "UPDATE", say: `table[${ni}] = e: “${ee.key}” becomes the first entry of new bucket ${ni}. It glides over to the new table.`, ops: [{ t: "move", from: { id: ee.id }, to: { id: ee.id }, value: ee.key }] });
        ent = nxt?.id;
        t.vars.e = nxt ? nxt.key : "null";
        delete ee.state;
        t.mark(cur, ni, undefined);
        t.emit({ line: "res_adv", tag: "UPDATE", say: `e = next → e is ${nxt ? `“${nxt.key}”` : "null"}.` });
        round++;
      }
    }
    for (const n of ["b", "e", "next", "i"]) delete t.vars[n];
    t.loops = base;
    t.calc = undefined;
    t.clearMarks();
  }
  t.loops = [];
  t.clearMarks();
  t.calc = undefined;
  t.vars.capacity = cap();
  const out = `capacity ${cap()}, size ${size}`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${out}”. The table doubled each time it got more than 3/4 full, so chains stayed short.`, output: [out] });
  return t.steps;
}

function parse(raw: string): ParseResult<string[]> {
  const parts = raw.split(/[\s,;]+/).filter(Boolean);
  if (parts.length === 0) return { ok: false, error: "Type at least one word, e.g. cat, dog, tac, pig" };
  if (parts.length > MAX_KEYS) return { ok: false, error: `Too many words (${parts.length}). Use at most ${MAX_KEYS}.` };
  for (const p of parts) {
    if (!/^[a-z]+$/.test(p)) return { ok: false, error: `“${p}” must be a word made of lowercase letters a-z only.` };
    if (p.length > 5) return { ok: false, error: `“${p}” is too long. Keep words to 5 letters.` };
  }
  if (new Set(parts).size !== parts.length) return { ok: false, error: "Every word must be different (a table keeps each key once)." };
  return { ok: true, value: parts };
}

export const rehashing: Lesson<string[]> = {
  slug: "rehashing",
  title: "Rehashing",
  category: "Hashing",
  difficulty: "Medium",
  intro:
    "A hash table with too few buckets gets long chains and slows down. So when the load factor (entries ÷ buckets) passes 0.75, the table doubles in size. But a key's bucket is hash % number-of-buckets, so with a new size EVERY key may belong in a different bucket. Rehashing means re-inserting all entries into the bigger table.",
  notice:
    "Watch the entries glide from the old table to the new one, and read the banner: the same word now gives a different remainder (for example % 4 vs % 8). Entries are inserted at the front of their new chain, so the order inside a chain can flip. The cost of one resize is O(n), but it happens so rarely that adding is still O(1) on average.",
  complexity: {
    time: "O(n) per resize, O(1) amortized per add",
    space: "O(n)",
    why: "A resize touches every entry once, so one resize is O(n). Because the table doubles each time, resizes happen at sizes 3, 6, 12, 24 … so the total re-insertion work over n adds is about 2n: constant extra work per add on average.",
  },
  java,
  pseudocode,
  defaultInput: "cat, dog, tac, pig, bee, owl, hen",
  inputHint: "words to add: cat, dog, tac, pig",
  presets: [
    { label: "Two resizes", input: "cat, dog, tac, pig, bee, owl, hen" },
    { label: "One resize", input: "cat, dog, fish, bird" },
    { label: "No resize", input: "ant, bee, cow" },
    { label: "All collide", input: "cat, tac, pig, ape, gnu" },
  ],
  parseInput: parse,
  trace,
};

void WORDS;
export default rehashing;
