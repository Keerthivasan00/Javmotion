import { TreeTracer } from "../engine/treeTracer";
import { drive, parseWordCommands, type WCmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";

const MAX_NODES = 24;

const java: CodeLines = [
  ["class", "public class TrieDemo {"],
  ["node", "    static class Node {"],
  ["node1", "        Node[] next = new Node[26]; // one slot per letter a-z"],
  ["node2", "        boolean end;                // does a stored word end here?"],
  ["node3", "    }"],
  ["blank0", ""],
  ["root", "    static Node root = new Node();"],
  ["words", "    static int words = 0;"],
  ["blank1", ""],
  ["isig", "    static void insert(String word) {"],
  ["i_cur", "        Node cur = root;"],
  ["i_for", "        for (char c : word.toCharArray()) {"],
  ["i_k", "            int k = c - 'a';"],
  ["i_if", "            if (cur.next[k] == null) {"],
  ["i_new", "                cur.next[k] = new Node();"],
  ["i_endif", "            }"],
  ["i_go", "            cur = cur.next[k];"],
  ["i_endfor", "        }"],
  ["i_chk", "        if (!cur.end) {"],
  ["i_inc", "            words++;"],
  ["i_endchk", "        }"],
  ["i_end", "        cur.end = true;"],
  ["iend", "    }"],
  ["blank2", ""],
  ["wsig", "    static Node walk(String s) {"],
  ["w_cur", "        Node cur = root;"],
  ["w_for", "        for (char c : s.toCharArray()) {"],
  ["w_go", "            cur = cur.next[c - 'a'];"],
  ["w_if", "            if (cur == null) {"],
  ["w_null", "                return null;"],
  ["w_endif", "            }"],
  ["w_endfor", "        }"],
  ["w_ret", "        return cur;"],
  ["wend", "    }"],
  ["blank3", ""],
  ["main", "    public static void main(String[] args) {"],
  ["cmds", "        String[] cmds = {\"insert car\", \"insert cart\", \"insert cat\", \"search car\", \"search ca\", \"startsWith ca\", \"startsWith cow\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_insert", "            if (p[0].equals(\"insert\")) {"],
  ["do_insert", "                insert(p[1]);"],
  ["if_search", "            } else if (p[0].equals(\"search\")) {"],
  ["do_search1", "                Node n = walk(p[1]);"],
  ["do_search2", "                System.out.println(\"search \" + p[1] + \" -> \" + (n != null && n.end));"],
  ["if_startsWith", "            } else if (p[0].equals(\"startsWith\")) {"],
  ["do_startsWith", "                System.out.println(\"startsWith \" + p[1] + \" -> \" + (walk(p[1]) != null));"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"words stored: \" + words);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["root", "CREATE an empty root node (no letters yet)"],
  ["words", "SET words TO 0"],
  ["isig", "FUNCTION insert(word)"],
  ["i_cur", "  START cur at the root"],
  ["i_for", "  REPEAT for each letter c of word"],
  ["i_k", "    COMPUTE k, the alphabet position of c"],
  ["i_if", "    IF cur has no child for c THEN"],
  ["i_new", "      CREATE that child"],
  ["i_go", "    MOVE cur down to the child for c"],
  ["i_chk", "  IF cur is not yet a word end THEN"],
  ["i_inc", "    ADD 1 to words"],
  ["i_end", "  MARK cur as the end of a word"],
  ["wsig", "FUNCTION walk(s)"],
  ["w_cur", "  START cur at the root"],
  ["w_for", "  REPEAT for each letter c of s"],
  ["w_go", "    MOVE cur down to the child for c"],
  ["w_if", "    IF there is no such child THEN"],
  ["w_null", "      RETURN null (the path breaks)"],
  ["w_ret", "  RETURN the node reached"],
  ["main", "MAIN"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_insert", "    IF p[0] is insert THEN"],
  ["do_insert", "      CALL insert(word)"],
  ["if_search", "    ELSE IF p[0] is search THEN"],
  ["do_search1", "      WALK down the word"],
  ["do_search2", "      PRINT whether the walk ended at a word end"],
  ["if_startsWith", "    ELSE IF p[0] is startsWith THEN"],
  ["do_startsWith", "      PRINT whether the walk for the prefix succeeded"],
  ["print", "  PRINT how many words are stored"],
];

function nodeCount(cmds: WCmd[]): number {
  const prefixes = new Set<string>();
  for (const c of cmds) if (c.name === "insert") for (let k = 1; k <= (c.args[0] as string).length; k++) prefixes.add((c.args[0] as string).slice(0, k));
  return prefixes.size + 1;
}

export function reference(cmds: WCmd[]): { out: string[]; words: string[]; prefixes: number } {
  const words = new Set<string>();
  const out: string[] = [];
  for (const c of cmds) {
    const w = c.args[0] as string;
    if (c.name === "insert") words.add(w);
    else if (c.name === "search") out.push(`search ${w} -> ${words.has(w)}`);
    else out.push(`startsWith ${w} -> ${[...words].some((x) => x.startsWith(w))}`);
  }
  out.push(`words stored: ${words.size}`);
  return { out, words: [...words].sort(), prefixes: nodeCount(cmds.filter((c) => c.name === "insert")) };
}

export function trace(cmds: WCmd[]): Step[] {
  const t = new TreeTracer("leaves");
  let seq = 0;
  t.add("t0", "root");
  t.root = "t0";
  const letterOf = (id: string) => t.node(id).value as string;
  const child = (id: string, ch: string): string | null => t.node(id).kids.find((k): k is string => k !== null && letterOf(k) === ch) ?? null;
  const addChild = (id: string, ch: string): string => {
    const nid = `t${++seq}`;
    t.add(nid, ch);
    const p = t.node(id);
    p.kids = [...(p.kids.filter((k): k is string => k !== null)), nid].sort((a, b) => letterOf(a).localeCompare(letterOf(b)));
    return nid;
  };
  let words = 0;
  t.vars.words = 0;
  t.emit({ line: "root", tag: "CONCEPT", say: "A trie stores words letter by letter. The root holds no letter; each edge down means “the next letter is …”. Words that share a beginning share the same path." });
  t.emit({ line: "words", tag: "CONCEPT", say: "words counts how many different words are stored. It is 0 for now." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}: insert stores a word, search asks “is this exact word stored?”, startsWith asks “does any stored word begin with this?”.` });

  /** Path highlighting helper: nodes on the walk so far. */
  const mark = (id: string) => {
    for (const n of t.nodes) if (n.state === "active") delete n.state;
    t.state(id, "active");
    t.tag("cur", id);
  };

  drive(t, cmds, ["insert", "search", "startsWith"], { for: "for", split: "split", test: (n) => `if_${n}`, reset: () => (t.clearStates(), t.tag("cur", null), delete t.vars.cur, delete t.vars.c, delete t.vars.k) }, (c) => {
    const word = c.args[0] as string;
    const base = t.loops.slice();
    const forLoop = (k: number, go: boolean) => [...base, { id: "for-c", label: `for c in "${word}"`, iteration: go ? k + 1 : word.length, total: word.length, vars: { c: go ? word[k] : "–" }, finished: !go }];

    if (c.name === "insert") {
      t.emit({ line: "do_insert", tag: "CONCEPT", say: `insert("${word}") walks down from the root, creating a node for every letter that is missing.` });
      let cur = "t0";
      mark(cur);
      t.vars.cur = "root";
      t.emit({ line: "i_cur", tag: "UPDATE", say: "cur = root: start at the top." });
      for (let k = 0; k <= word.length; k++) {
        const go = k < word.length;
        t.loops = forLoop(k, go);
        if (go) t.vars.c = word[k];
        else delete t.vars.c;
        t.emit({ line: "i_for", tag: go ? "LOOP" : "RESULT", say: go ? `c = '${word[k]}': the ${k === 0 ? "first" : "next"} letter of the word.` : "All letters are placed: the loop ends." });
        if (!go) break;
        const ch = word[k];
        t.vars.k = ch.charCodeAt(0) - 97;
        t.emit({ line: "i_k", tag: "UPDATE", say: `k = '${ch}' - 'a' = ${ch.charCodeAt(0) - 97}: the letter's place in the alphabet, used as the index into cur.next.` });
        const have = child(cur, ch);
        t.emit({ line: "i_if", tag: "COMPARE", say: have ? `cur.next[${ch.charCodeAt(0) - 97}] == null → false: the path for '${ch}' already exists (an earlier word shares this beginning).` : `cur.next[${ch.charCodeAt(0) - 97}] == null → true: no child for '${ch}' yet.` });
        let nxt = have;
        if (!nxt) {
          nxt = addChild(cur, ch);
          t.state(nxt, "done");
          t.edge(nxt, "done");
          t.emit({ line: "i_new", tag: "UPDATE", say: `new Node() creates the child for '${ch}' under ${cur === "t0" ? "the root" : `'${letterOf(cur)}'`}.`, ops: [{ t: "highlight", target: { id: nxt } }] });
        }
        cur = nxt;
        t.edge(cur, "active");
        mark(cur);
        t.vars.cur = `'${ch}'`;
        t.emit({ line: "i_go", tag: "UPDATE", say: `cur = cur.next[k]: step down to the node for '${ch}'.` });
      }
      t.loops = base;
      const already = !!t.node(cur).end;
      t.emit({ line: "i_chk", tag: "COMPARE", say: already ? "!cur.end → false: this node already ends a word, so “" + word + "” was stored before." : `!cur.end → true: no word ended here yet, so “${word}” is a new word.` });
      if (!already) {
        words++;
        t.vars.words = words;
        t.emit({ line: "i_inc", tag: "UPDATE", say: `words++ → ${words}.` });
      }
      t.node(cur).end = true;
      t.node(cur).state = "done";
      t.emit({ line: "i_end", tag: "RESULT", say: already ? "cur.end = true: it stays true, nothing changes." : `cur.end = true: the double ring marks the end of the word “${word}”. Without it, “${word}” would only be a prefix of something longer.`, ops: [{ t: "highlight", target: { id: cur } }] });
      return;
    }

    // search / startsWith: walk(word)
    const search = c.name === "search";
    t.emit({ line: search ? "do_search1" : "do_startsWith", tag: "CONCEPT", say: search ? `walk("${word}") follows the letters down from the root; then we check whether a word ends there.` : `walk("${word}") follows the letters of the prefix down from the root.` });
    let cur: string | null = "t0";
    mark("t0");
    t.vars.cur = "root";
    t.emit({ line: "w_cur", tag: "UPDATE", say: "cur = root: start at the top." });
    let broke = -1;
    for (let k = 0; k <= word.length; k++) {
      const go = k < word.length;
      t.loops = forLoop(k, go);
      if (go) t.vars.c = word[k];
      else delete t.vars.c;
      t.emit({ line: "w_for", tag: go ? "LOOP" : "RESULT", say: go ? `c = '${word[k]}': the next letter to follow.` : "All letters were followed: the loop ends." });
      if (!go) break;
      const ch = word[k];
      const prev: string = cur!;
      cur = child(prev, ch);
      if (cur) {
        t.edge(cur, "active");
        mark(cur);
        t.vars.cur = `'${ch}'`;
      } else {
        t.state(prev, "error");
        t.tag("cur", null);
        t.vars.cur = "null";
      }
      t.emit({ line: "w_go", tag: "UPDATE", say: cur ? `cur = cur.next['${ch}' - 'a']: the node for '${ch}' exists, step down.` : `cur = cur.next['${ch}' - 'a']: there is no child for '${ch}' here, so cur becomes null.` });
      t.emit({ line: "w_if", tag: "COMPARE", say: cur ? "cur == null → false: keep following the word." : "cur == null → true: the path breaks here." });
      if (!cur) {
        broke = k;
        t.loops = base;
        t.emit({ line: "w_null", tag: "RESULT", say: `walk returns null: no stored word starts with “${word.slice(0, k + 1)}”.` });
        break;
      }
    }
    t.loops = base;
    if (broke < 0) {
      t.state(cur!, "done");
      t.emit({ line: "w_ret", tag: "RESULT", say: `walk returns the node where “${word}” ends.` });
    }
    const ok = broke < 0 && (search ? !!t.node(cur!).end : true);
    const text = `${c.name} ${word} -> ${ok}`;
    const why = broke >= 0 ? "the walk broke off" : search ? (t.node(cur!).end ? "the node is marked as a word end" : `the path exists but no word ends here: “${word}” is only a prefix of other words`) : "the whole prefix was found";
    t.emit({ line: search ? "do_search2" : "do_startsWith", tag: "RESULT", say: `${why}, so the answer is ${ok}. println prints “${text}”.`, output: [text] });
  });
  t.loops = [];
  t.clearStates();
  t.tag("cur", null);
  delete t.vars.cur;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “words stored: ${words}”.`, output: [`words stored: ${words}`] });
  return t.steps;
}

function parse(raw: string): ParseResult<WCmd[]> {
  const r = parseWordCommands(raw, { insert: "w", search: "w", startsWith: "w" }, { maxLen: 10, example: "insert car, insert cat, search car, startsWith ca", maxWord: 5 });
  if (!r.ok) return r;
  if (nodeCount(r.value) > MAX_NODES) return { ok: false, error: `The trie would need more than ${MAX_NODES} nodes. Use fewer or shorter words.` };
  return r;
}

export const trie: Lesson<WCmd[]> = {
  slug: "trie",
  title: "Trie",
  category: "Trees",
  difficulty: "Medium",
  intro:
    "A trie (prefix tree) stores words one letter per node. All words that start the same way share the same path from the root, and a mark on a node says “a word ends here”. That makes prefix questions, like autocomplete, very fast: you only follow as many nodes as the word has letters, however many words are stored.",
  notice:
    "In a trie, the cost depends on the LENGTH of the word, not on how many words are stored. Notice that “car”, “cart” and “cat” share the nodes c → a. search needs the end mark (double ring), startsWith does not: “ca” is a prefix but not a stored word. A failed walk turns the last node red.",
  complexity: {
    time: "O(L) per operation",
    space: "O(total letters)",
    why: "insert, search and startsWith each take one step per letter of the word (L), independent of the number of stored words. Memory grows with the total number of distinct nodes, at most the total number of letters stored (here with a 26-slot array per node).",
  },
  java,
  pseudocode,
  defaultInput: "insert car, insert cart, insert cat, search car, search ca, startsWith ca, startsWith cow",
  inputHint: "commands: insert car, search car, startsWith ca",
  presets: [
    { label: "Shared prefixes", input: "insert car, insert cart, insert cat, search car, search ca, startsWith ca, startsWith cow" },
    { label: "Autocomplete idea", input: "insert tea, insert ten, insert to, startsWith te, startsWith t, startsWith x" },
    { label: "Prefix vs word", input: "insert apple, search app, insert app, search app" },
    { label: "Missing word", input: "insert dog, insert dot, search do, search dots, search dot" },
  ],
  parseInput: parse,
  trace,
};

export default trie;
