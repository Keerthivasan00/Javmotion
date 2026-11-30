import { HashTracer, statsText } from "../engine/hashTracer";
import { drive, parseWordCommands, type WCmd } from "../engine/cmdKit";
import type { CodeLines, LoopCtx, Lesson, ParseResult, Step } from "../engine/types";
import { calcText, indexOfKey } from "./hashKit";

const CAP = 8;
const MAX_KEYS = 6;

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class LinearProbing {"],
  ["keys", "    static String[] keys = new String[8];"],
  ["vals", "    static int[] vals = new int[8];"],
  ["size", "    static int size = 0;"],
  ["blank1", ""],
  ["idxsig", "    static int indexOf(String key) {"],
  ["idx", "        return Math.floorMod(key.hashCode(), keys.length);"],
  ["idxend", "    }"],
  ["blank2", ""],
  ["putsig", "    static void put(String key, int value) {"],
  ["put_i", "        int i = indexOf(key);"],
  ["put_while", "        while (keys[i] != null && !keys[i].equals(key)) {"],
  ["put_next", "            i = (i + 1) % keys.length;"],
  ["put_endw", "        }"],
  ["put_if", "        if (keys[i] == null) {"],
  ["put_size", "            size++;"],
  ["put_endif", "        }"],
  ["put_key", "        keys[i] = key;"],
  ["put_val", "        vals[i] = value;"],
  ["putend", "    }"],
  ["blank3", ""],
  ["getsig", "    static Integer get(String key) {"],
  ["get_i", "        int i = indexOf(key);"],
  ["get_while", "        while (keys[i] != null) {"],
  ["get_if", "            if (keys[i].equals(key)) {"],
  ["get_ret", "                return vals[i];"],
  ["get_endif", "            }"],
  ["get_next", "            i = (i + 1) % keys.length;"],
  ["get_endw", "        }"],
  ["get_null", "        return null;"],
  ["getend", "    }"],
  ["blank4", ""],
  ["main", "    public static void main(String[] args) {"],
  ["cmds", "        String[] cmds = {\"put cat 1\", \"put tac 2\", \"put pig 3\", \"put dog 4\", \"get pig\", \"get ape\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_put", "            if (p[0].equals(\"put\")) {"],
  ["do_put", "                put(p[1], Integer.parseInt(p[2]));"],
  ["if_get", "            } else if (p[0].equals(\"get\")) {"],
  ["do_get", "                System.out.println(\"get \" + p[1] + \" -> \" + get(p[1]));"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(Arrays.toString(keys));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["keys", "CREATE 8 empty slots for keys"],
  ["vals", "CREATE 8 slots for values"],
  ["size", "SET size TO 0"],
  ["idxsig", "FUNCTION indexOf(key)"],
  ["idx", "  RETURN hash code of key, wrapped into 0..7"],
  ["putsig", "FUNCTION put(key, value)"],
  ["put_i", "  START at the home slot i of key"],
  ["put_while", "  REPEAT WHILE slot i holds a different key"],
  ["put_next", "    MOVE to the next slot (wrap around at the end)"],
  ["put_if", "  IF slot i is empty THEN"],
  ["put_size", "    ADD 1 to size"],
  ["put_key", "  STORE the key in slot i"],
  ["put_val", "  STORE the value in slot i"],
  ["getsig", "FUNCTION get(key)"],
  ["get_i", "  START at the home slot i of key"],
  ["get_while", "  REPEAT WHILE slot i is not empty"],
  ["get_if", "    IF slot i holds this key THEN"],
  ["get_ret", "      RETURN its value"],
  ["get_next", "    MOVE to the next slot"],
  ["get_null", "  RETURN null (an empty slot ends the search)"],
  ["main", "MAIN"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_put", "    IF p[0] is put THEN"],
  ["do_put", "      CALL put with the key and number"],
  ["if_get", "    ELSE IF p[0] is get THEN"],
  ["do_get", "      PRINT the value get returns"],
  ["print", "  PRINT the key slots"],
];

export function reference(cmds: WCmd[]): { out: string[]; keys: (string | null)[]; vals: number[]; error?: string } {
  const keys: (string | null)[] = Array(CAP).fill(null);
  const vals: number[] = Array(CAP).fill(0);
  const out: string[] = [];
  let size = 0;
  for (const c of cmds) {
    const key = c.args[0] as string;
    let i = indexOfKey(key, CAP);
    if (c.name === "put") {
      while (keys[i] !== null && keys[i] !== key) i = (i + 1) % CAP;
      if (keys[i] === null) {
        if (size >= MAX_KEYS) return { out, keys, vals, error: `The table holds at most ${MAX_KEYS} keys here (open addressing needs free slots). “${c.text}” would be number ${size + 1}.` };
        size++;
      }
      keys[i] = key;
      vals[i] = c.args[1] as number;
    } else {
      let r = "null";
      while (keys[i] !== null) {
        if (keys[i] === key) {
          r = String(vals[i]);
          break;
        }
        i = (i + 1) % CAP;
      }
      out.push(`get ${key} -> ${r}`);
    }
  }
  out.push(`[${keys.map((k) => k ?? "null").join(", ")}]`);
  return { out, keys, vals };
}

const probeLoop = (label: string, probes: number, vars: Record<string, number | string>, finished: boolean): LoopCtx => ({ id: "while-probe", label, iteration: probes, total: CAP, totalIsMax: true, vars, finished });

export function trace(cmds: WCmd[]): Step[] {
  const t = new HashTracer();
  t.addTable("t", "slots (one key per slot)", CAP);
  const tb = t.table("t");
  let size = 0;
  const stats = () => (t.stats = statsText(size, CAP));
  const entryAt = (i: number) => tb.buckets[i][0];
  t.vars.size = 0;
  stats();
  t.emit({ line: "keys", tag: "CONCEPT", say: "keys is an array of 8 slots, all null. In open addressing there are no chains: every slot holds at most ONE key." });
  t.emit({ line: "vals", tag: "CONCEPT", say: "vals[i] holds the value that belongs to keys[i]. (The picture shows key:value together.)" });
  t.emit({ line: "size", tag: "CONCEPT", say: "size counts the stored keys." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}. When two keys want the same slot (a collision), the second one walks to the next free slot: linear probing.` });

  const home = (callLine: string, key: string): number => {
    t.emit({ line: callLine, tag: "CONCEPT", say: `indexOf("${key}") gives the home slot of the key.` });
    const i = indexOfKey(key, CAP);
    t.calc = calcText(key, CAP);
    t.vars.i = i;
    tb.pointers.i = i;
    t.emit({ line: "idx", tag: "UPDATE", say: `“${key}” hashes to slot ${i}, so i = ${i}. This is where the key would like to live (its home slot).` });
    return i;
  };

  drive(t, cmds, ["put", "get"], { for: "for", split: "split", test: (n) => `if_${n}`, reset: () => { t.calc = undefined; t.clearMarks(); tb.pointers = {}; } }, (c) => {
    t.clearMarks();
    t.calc = undefined;
    tb.pointers = {};
    for (const k of ["key", "value", "i"]) delete t.vars[k];
    const key = c.args[0] as string;
    const base = t.loops.slice();
    t.vars.key = key;
    if (c.name === "put") {
      const value = c.args[1] as number;
      t.vars.value = value;
      t.emit({ line: "do_put", tag: "CONCEPT", say: `put("${key}", ${value}) stores the pair.` });
      let i = home("put_i", key);
      let probes = 0;
      for (;;) {
        const occupant = entryAt(i);
        const go = !!occupant && occupant.key !== key;
        t.loops = [...base, probeLoop("while slot taken by another key", probes, { i }, !go)];
        if (go) tb.marks[i] = "error";
        t.emit({
          line: "put_while",
          tag: "COMPARE",
          say: !occupant
            ? `keys[${i}] != null is false: slot ${i} is empty, so the loop stops. This is where the key goes.`
            : go
              ? `keys[${i}] is “${occupant.key}”, not null and not “${key}” → true. Collision! Slot ${i} is taken by another key.`
              : `keys[${i}] is “${occupant.key}”: the same key, so !equals is false and the loop stops. The key is already stored here.`,
          ops: occupant ? [{ t: "compare", a: { id: occupant.id }, b: { id: occupant.id }, result: go, text: `“${occupant.key}” ≠ “${key}” → ${go}` }] : [],
        });
        if (!go) break;
        probes++;
        const next = (i + 1) % CAP;
        i = next;
        t.vars.i = i;
        tb.pointers.i = i;
        t.emit({ line: "put_next", tag: "UPDATE", say: `Try the next slot: i = (i + 1) % 8 = ${i}${i === 0 ? " (we wrapped around to the start)" : ""}.` });
      }
      t.loops = base;
      tb.marks[i] = "active";
      const fresh = !entryAt(i);
      t.emit({ line: "put_if", tag: "COMPARE", say: `keys[${i}] == null → ${fresh}. ${fresh ? "A free slot: this is a new key." : "The slot already holds this key, so only its value will change."}` });
      if (fresh) {
        size++;
        t.vars.size = size;
        stats();
        t.emit({ line: "put_size", tag: "UPDATE", say: `size++ → ${size}.` });
      }
      let e = entryAt(i);
      if (!e) {
        e = t.add("t", i, key);
        e.state = "done";
      }
      tb.marks[i] = "done";
      t.emit({ line: "put_key", tag: "UPDATE", say: `keys[${i}] = "${key}": the key is stored in slot ${i}${i === indexOfKey(key, CAP) ? ", its home slot" : ` — ${probes} slot${probes === 1 ? "" : "s"} away from home`}.`, ops: [{ t: "highlight", target: { id: e.id } }] });
      const old = e.value;
      e.value = value;
      t.emit({ line: "put_val", tag: "UPDATE", say: old === undefined ? `vals[${i}] = ${value}: the value is stored next to its key.` : `vals[${i}] = ${value}: the old value ${old} is replaced.`, ops: [{ t: "set", target: { id: e.id }, old, value }] });
    } else {
      t.emit({ line: "do_get", tag: "CONCEPT", say: `get("${key}") searches for the key, starting at its home slot.` });
      let i = home("get_i", key);
      let probes = 0;
      let result: string | number = "null";
      for (;;) {
        const occupant = entryAt(i);
        t.loops = [...base, probeLoop("while slot is not empty", probes, { i }, !occupant)];
        tb.marks[i] = occupant ? "active" : "error";
        t.emit({
          line: "get_while",
          tag: "COMPARE",
          say: occupant ? `keys[${i}] != null → true: slot ${i} holds “${occupant.key}”, so the search continues.` : `keys[${i}] is null → the loop stops. An empty slot means the key would have been placed here or earlier, so it is not in the table.`,
        });
        if (!occupant) break;
        const hit = occupant.key === key;
        t.emit({ line: "get_if", tag: "COMPARE", say: `keys[${i}].equals(key) → "${occupant.key}".equals("${key}") is ${hit}.`, ops: [{ t: "compare", a: { id: occupant.id }, b: { id: occupant.id }, result: hit, text: `“${occupant.key}” = “${key}” → ${hit}` }] });
        if (hit) {
          occupant.state = "done";
          tb.marks[i] = "done";
          result = occupant.value as number;
          t.loops = base;
          t.emit({ line: "get_ret", tag: "RESULT", say: `Found! get returns vals[${i}] = ${result}.`, ops: [{ t: "return", value: result }] });
          break;
        }
        tb.marks[i] = "error";
        probes++;
        i = (i + 1) % CAP;
        t.vars.i = i;
        tb.pointers.i = i;
        t.emit({ line: "get_next", tag: "UPDATE", say: `Not this one. Probe the next slot: i = (i + 1) % 8 = ${i}.` });
      }
      t.loops = base;
      if (result === "null") t.emit({ line: "get_null", tag: "RESULT", say: "get returns null: the key is not stored.", ops: [{ t: "return", value: null }] });
      t.emit({ line: "do_get", tag: "RESULT", say: `println prints “get ${key} -> ${result}”.`, output: [`get ${key} -> ${result}`] });
    }
  });
  t.calc = undefined;
  tb.pointers = {};
  t.clearMarks();
  const text = `[${tb.buckets.map((b) => b[0]?.key ?? "null").join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints the key slots: ${text}.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<WCmd[]> {
  const r = parseWordCommands(raw, { put: "wn", get: "w" }, { maxLen: 12, example: "put cat 1, put tac 2, get tac", maxWord: 5 });
  if (!r.ok) return r;
  const ref = reference(r.value);
  return ref.error ? { ok: false, error: ref.error } : r;
}

export const collisions: Lesson<WCmd[]> = {
  slug: "collision-handling",
  title: "Collision Handling",
  category: "Hashing",
  difficulty: "Medium",
  intro:
    "Two different keys can hash to the same bucket: a collision. HashMap chains such entries in one bucket. Here is the other classic answer, open addressing with linear probing: every slot holds at most one key, and a key that finds its home slot taken simply walks right until it finds a free slot. A lookup follows the very same walk.",
  notice:
    "In this lesson cat, pig, tac, ape and gnu all hash to slot 6 (try them!). The first one gets it; the others pile up in the slots after it. get must repeat the same walk, and an empty slot is the signal that the key is not stored. Note too that keys cluster, which is why open addressing needs a table that is never nearly full.",
  complexity: {
    time: "O(1) average, O(n) worst case",
    space: "O(n)",
    why: "With a mostly empty table a probe sequence is short, so put and get take a few steps. When the table is nearly full or many keys share a home slot, probe runs get long and a lookup may scan most of the array.",
  },
  java,
  pseudocode,
  defaultInput: "put cat 1, put tac 2, put pig 3, put dog 4, get pig, get ape",
  inputHint: "commands: put cat 1, get cat",
  presets: [
    { label: "Slot 6 pile-up", input: "put cat 1, put tac 2, put pig 3, put dog 4, get pig, get ape" },
    { label: "No collisions", input: "put fish 1, put bird 2, put cow 3, get bird, get cow" },
    { label: "Wrap around", input: "put ant 1, put fox 2, put bat 3, get fox" },
    { label: "Update a key", input: "put cat 1, put cat 2, put tac 3, get cat" },
  ],
  parseInput: parse,
  trace,
};

export default collisions;
