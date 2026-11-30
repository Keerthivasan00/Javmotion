import { HashTracer, javaStringHash, statsText } from "../engine/hashTracer";
import { drive, parseWordCommands, type WCmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { calcSpread, spreadIndex, walkChain } from "./hashKit";

const CAP = 8;
const MAX_SIZE = 6;

const java: CodeLines = [
  ["import", "import java.util.HashSet;"],
  ["import2", "import java.util.Set;"],
  ["blank0", ""],
  ["class", "public class HashSetDemo {"],
  ["main", "    public static void main(String[] args) {"],
  ["decl", "        Set<String> set = new HashSet<>(8);"],
  ["cmds", "        String[] cmds = {\"add cat\", \"add dog\", \"add tac\", \"add cat\", \"contains tac\", \"remove cat\", \"contains cat\", \"add owl\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_add", "            if (p[0].equals(\"add\")) {"],
  ["do_add", "                System.out.println(\"add \" + p[1] + \" -> \" + set.add(p[1]));"],
  ["if_contains", "            } else if (p[0].equals(\"contains\")) {"],
  ["do_contains", "                System.out.println(\"contains \" + p[1] + \" -> \" + set.contains(p[1]));"],
  ["if_remove", "            } else if (p[0].equals(\"remove\")) {"],
  ["do_remove", "                System.out.println(\"remove \" + p[1] + \" -> \" + set.remove(p[1]));"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(set);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["decl", "  CREATE an empty set (a hash table with 8 buckets inside)"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_add", "    IF p[0] is add THEN"],
  ["do_add", "      ADD the word; PRINT whether it was new"],
  ["if_contains", "    ELSE IF p[0] is contains THEN"],
  ["do_contains", "      PRINT whether the word is in the set"],
  ["if_remove", "    ELSE IF p[0] is remove THEN"],
  ["do_remove", "      REMOVE the word; PRINT whether it was there"],
  ["print", "  PRINT the whole set"],
];

/** Plain reference model of java.util.HashSet(8): chains with new entries at the end, printed bucket by bucket. */
export function reference(cmds: WCmd[]): { out: string[]; chains: string[][]; error?: string } {
  const table: string[][] = Array.from({ length: CAP }, () => []);
  const out: string[] = [];
  let size = 0;
  for (const c of cmds) {
    const key = c.args[0] as string;
    const ch = table[spreadIndex(javaStringHash(key), CAP)];
    const at = ch.indexOf(key);
    if (c.name === "add") {
      if (at < 0) {
        ch.push(key);
        size++;
        if (size > MAX_SIZE) return { out, chains: table, error: `The set may hold at most ${MAX_SIZE} words here (a 7th would make Java grow the table). Remove one first.` };
      }
      out.push(`add ${key} -> ${at < 0}`);
    } else if (c.name === "contains") out.push(`contains ${key} -> ${at >= 0}`);
    else {
      if (at >= 0) (ch.splice(at, 1), size--);
      out.push(`remove ${key} -> ${at >= 0}`);
    }
  }
  out.push(`[${table.flat().join(", ")}]`);
  return { out, chains: table };
}

export function trace(cmds: WCmd[]): Step[] {
  const t = new HashTracer();
  t.addTable("t", "HashSet's table (8 buckets)", CAP);
  let size = 0;
  const stats = () => (t.stats = statsText(size, CAP));
  t.vars.size = 0;
  stats();
  t.emit({ line: "decl", tag: "CONCEPT", say: "A HashSet is a HashMap in disguise: each element is a key (the value is a dummy). Inside is a table of buckets; this one starts with 8 buckets, all empty." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}: add, contains and remove. A set never stores the same element twice.` });

  drive(t, cmds, ["add", "contains", "remove"], { for: "for", split: "split", test: (n) => `if_${n}`, reset: () => { t.calc = undefined; t.clearMarks(); } }, (c) => {
    t.clearMarks();
    t.calc = undefined;
    for (const n of ["key", "bucket"]) delete t.vars[n];
    const key = c.args[0] as string;
    const line = `do_${c.name}`;
    t.vars.key = key;
    const h = javaStringHash(key);
    const i = spreadIndex(h, CAP);
    t.calc = calcSpread(`"${key}"`, h, CAP);
    t.vars.bucket = i;
    t.mark("t", i, "active");
    t.emit({ line, tag: "CONCEPT", say: `set.${c.name}("${key}") starts by hashing the key. Java mixes the high bits of hashCode into the low bits first, then keeps the low 3 bits: bucket ${i}.` });
    const found = walkChain(t, "t", i, line, `"${key}"`, (e) => e.key === key);
    for (const e of t.table("t").buckets[i]) delete e.state;
    if (c.name === "add") {
      if (found) {
        found.state = "done";
        t.emit({ line, tag: "RESULT", say: `“${key}” is already in the set, so add changes nothing and returns false. println prints “add ${key} -> false”.`, output: [`add ${key} -> false`] });
      } else {
        const e = t.add("t", i, key);
        e.state = "done";
        size++;
        t.vars.size = size;
        stats();
        t.emit({ line, tag: "RESULT", say: `Not found, so a new entry is added at the END of bucket ${i}'s chain and add returns true. println prints “add ${key} -> true”.`, ops: [{ t: "highlight", target: { id: e.id } }], output: [`add ${key} -> true`] });
      }
    } else if (c.name === "contains") {
      if (found) found.state = "done";
      t.emit({ line, tag: "RESULT", say: `contains returns ${!!found}. println prints “contains ${key} -> ${!!found}”.`, output: [`contains ${key} -> ${!!found}`] });
    } else if (found) {
      found.state = "error";
      t.emit({ line, tag: "UPDATE", say: `“${key}” is in the set: its entry is unlinked from the chain.` });
      t.take(found.id);
      size--;
      t.vars.size = size;
      stats();
      t.emit({ line, tag: "RESULT", say: `remove returns true. println prints “remove ${key} -> true”.`, output: [`remove ${key} -> true`] });
    } else {
      t.emit({ line, tag: "RESULT", say: `“${key}” was never in the set, so remove returns false. println prints “remove ${key} -> false”.`, output: [`remove ${key} -> false`] });
    }
  });
  t.calc = undefined;
  t.clearMarks();
  const text = `[${t.tables[0].buckets.flat().map((e) => e.key).join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println(set) lists the elements bucket by bucket (0 → 7), and within a bucket from the front of the chain: ${text}. A HashSet has no insertion order.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<WCmd[]> {
  const r = parseWordCommands(raw, { add: "w", contains: "w", remove: "w" }, { maxLen: 12, example: "add cat, contains cat, remove cat", maxWord: 5 });
  if (!r.ok) return r;
  const ref = reference(r.value);
  return ref.error ? { ok: false, error: ref.error } : r;
}

export const hashSet: Lesson<WCmd[]> = {
  slug: "hashset",
  title: "HashSet",
  category: "Hashing",
  difficulty: "Easy",
  intro:
    "A HashSet answers one question very fast: “is this element in the collection?”. It stores each element once, using the same hash table as a HashMap (the elements are the keys). add, contains and remove all hash the element, jump to one bucket and look only there.",
  notice:
    "The same element always lands in the same bucket, which is why a duplicate is found immediately and add returns false. Printing the set walks the buckets in order, so the printout is by bucket, not by insertion order. Words that collide (cat, tac) share a bucket and sit one after the other in its chain.",
  complexity: {
    time: "O(1) average per operation",
    space: "O(n)",
    why: "Each operation hashes the element and searches one short chain. The chain length stays small because the table grows when it gets crowded (see Rehashing), so the cost does not depend on how many elements the set holds.",
  },
  java,
  pseudocode,
  defaultInput: "add cat, add dog, add tac, add cat, contains tac, remove cat, contains cat, add owl",
  inputHint: "commands: add cat, contains cat, remove cat",
  presets: [
    { label: "Add, contains, remove", input: "add cat, add dog, add tac, add cat, contains tac, remove cat, contains cat, add owl" },
    { label: "Duplicates ignored", input: "add bee, add bee, add bee, contains bee" },
    { label: "Same bucket", input: "add dog, add owl, add god, remove owl, contains god" },
    { label: "Missing element", input: "add ant, contains fox, remove fox, contains ant" },
  ],
  parseInput: parse,
  trace,
};

export default hashSet;
