import { parseOneInt, splitParts } from "../engine/parse";
import { TreeTracer } from "../engine/treeTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";
import { strip } from "./recKit";

type CharFreq = { ch: string; freq: number };

const java: CodeLines = [
  ["import", "import java.util.PriorityQueue;"],
  ["blank0", ""],
  ["class", "public class HuffmanCoding {"],
  ["node", "    static class Node {"],
  ["nf", "        char ch; int freq; Node left, right;"],
  ["nc", "        Node(char ch, int freq, Node l, Node r) { this.ch = ch; this.freq = freq; left = l; right = r; }"],
  ["nend", "    }"],
  ["blank1", ""],
  ["codes", "    static void printCodes(Node root, String code) {"],
  ["leaf", "        if (root.left == null && root.right == null) {"],
  ["pleaf", "            System.out.println(root.ch + \": \" + code);"],
  ["ret", "            return;"],
  ["endleaf", "        }"],
  ["goL", "        printCodes(root.left, code + \"0\");"],
  ["goR", "        printCodes(root.right, code + \"1\");"],
  ["cend", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["chars", "        char[] ch = {'A', 'B', 'C', 'D', 'E'}; // the input box replaces these"],
  ["freqs", "        int[] freq = {5, 9, 12, 13, 16};"],
  ["pq", "        PriorityQueue<Node> pq = new PriorityQueue<>((a, b) -> a.freq != b.freq ? Integer.compare(a.freq, b.freq) : Character.compare(a.ch, b.ch));"],
  ["add", "        for (int i = 0; i < ch.length; i++) pq.offer(new Node(ch[i], freq[i], null, null));"],
  ["while", "        while (pq.size() > 1) {"],
  ["poll1", "            Node a = pq.poll();"],
  ["poll2", "            Node b = pq.poll();"],
  ["merge", "            Node parent = new Node((char) Math.min(a.ch, b.ch), a.freq + b.freq, a, b);"],
  ["offer", "            pq.offer(parent);"],
  ["endw", "        }"],
  ["root", "        Node root = pq.poll();"],
  ["call", "        printCodes(root, \"\");"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["codes", "FUNCTION printCodes(node, code)"],
  ["leaf", "  IF node is a leaf THEN"],
  ["pleaf", "    PRINT node.ch and its binary code"],
  ["goL", "  RECURSE left adding '0'"],
  ["goR", "  RECURSE right adding '1'"],
  ["main", "MAIN"],
  ["chars", "  SET characters and their frequencies"],
  ["pq", "  CREATE min-priority queue pq ordered by frequency"],
  ["add", "  PUSH each (char, freq) leaf node into pq"],
  ["while", "  REPEAT while more than 1 tree remains in pq"],
  ["poll1", "    POP smallest tree a"],
  ["poll2", "    POP second smallest tree b"],
  ["merge", "    MERGE a and b under a new parent with freq = a.freq + b.freq"],
  ["offer", "    PUSH the merged tree back into pq"],
  ["root", "  SET root TO the final tree in pq"],
  ["call", "  PRINT all Huffman prefix codes"],
];

type SimNode = { id: string; ch: string; minCh: string; freq: number; left: SimNode | null; right: SimNode | null };

export function reference(items: CharFreq[]): string[] {
  const pq: SimNode[] = items.map((x, k) => ({ id: `n${k}`, ch: x.ch, minCh: x.ch, freq: x.freq, left: null, right: null }));
  let seq = items.length;
  while (pq.length > 1) {
    pq.sort((a, b) => a.freq - b.freq || a.minCh.localeCompare(b.minCh));
    const a = pq.shift()!;
    const b = pq.shift()!;
    pq.push({ id: `m${++seq}`, ch: "\0", minCh: a.minCh < b.minCh ? a.minCh : b.minCh, freq: a.freq + b.freq, left: a, right: b });
  }
  const out: string[] = [];
  const walk = (n: SimNode, code: string) => {
    if (!n.left && !n.right) return void out.push(`${n.ch}: ${code}`);
    if (n.left) walk(n.left, `${code}0`);
    if (n.right) walk(n.right, `${code}1`);
  };
  walk(pq[0], "");
  return out;
}

export function trace(items: CharFreq[]): Step[] {
  const t = new TreeTracer("leaves");
  const pq: SimNode[] = [];
  let seq = 0;

  const syncPq = () => {
    const sorted = [...pq].sort((a, b) => a.freq - b.freq || a.minCh.localeCompare(b.minCh));
    t.strips = [
      strip(
        "pq",
        sorted.map((x) => (x.ch === "\0" ? `(${x.freq})` : `${x.ch}:${x.freq}`)),
        Object.fromEntries(sorted.map((_, k) => [k, k < 2 && sorted.length > 1 ? ("active" as CellState) : ("default" as CellState)])),
      ),
    ];
  };

  t.emit({ line: "chars", tag: "CONCEPT", say: `Huffman Coding assigns shorter binary codes to frequent characters and longer codes to rare ones, with no code being a prefix of another.` });
  t.emit({ line: "pq", tag: "UPDATE", say: "Create min-PriorityQueue ordered by frequency." });

  for (const it of items) {
    const id = `h${++seq}`;
    t.add(id, it.ch, { state: "default" });
    t.node(id).sub = `${it.freq}`;
    pq.push({ id, ch: it.ch, minCh: it.ch, freq: it.freq, left: null, right: null });
  }
  syncPq();
  t.emit({ line: "add", tag: "UPDATE", say: `Push ${items.length} leaf nodes into pq: ${items.map((x) => `${x.ch}(${x.freq})`).join(", ")}.` });

  let iter = 0;
  const wctx = (fin: boolean): LoopCtx => ({ id: "while", label: "while pq.size() > 1", iteration: iter, vars: { size: pq.length }, finished: fin });

  for (;;) {
    const go = pq.length > 1;
    if (go) iter++;
    t.loops = [wctx(!go)];
    t.emit({ line: "while", tag: go ? "LOOP" : "NOTICE", say: go ? `pq has ${pq.length} trees (> 1): merge the two smallest.` : "Only 1 tree remains in pq: the Huffman tree is complete!" });
    if (!go) break;

    pq.sort((a, b) => a.freq - b.freq || a.minCh.localeCompare(b.minCh));
    const a = pq.shift()!;
    t.state(a.id, "active");
    syncPq();
    t.emit({ line: "poll1", tag: "UPDATE", say: `Pop smallest tree a: ${a.ch === "\0" ? `internal(${a.freq})` : `${a.ch}(${a.freq})`}.` });

    const b = pq.shift()!;
    t.state(b.id, "active");
    syncPq();
    t.emit({ line: "poll2", tag: "UPDATE", say: `Pop second smallest tree b: ${b.ch === "\0" ? `internal(${b.freq})` : `${b.ch}(${b.freq})`}.` });

    const pid = `h${++seq}`;
    const pfreq = a.freq + b.freq;
    const pNode = t.add(pid, pfreq, { state: "done" });
    pNode.kids = [a.id, b.id];
    t.node(a.id).elabel = "0";
    t.node(b.id).elabel = "1";
    t.state(a.id, "done");
    t.state(b.id, "done");
    const simP: SimNode = { id: pid, ch: "\0", minCh: a.minCh < b.minCh ? a.minCh : b.minCh, freq: pfreq, left: a, right: b };
    if (pq.length === 0) t.root = pid;
    syncPq();
    t.emit({ line: "merge", tag: "UPDATE", say: `Create parent node (${pfreq}) with left edge '0' and right edge '1'.` });

    pq.push(simP);
    t.state(pid, undefined);
    syncPq();
    t.emit({ line: "offer", tag: "UPDATE", say: `Push merged tree (${pfreq}) back into pq.` });
  }

  t.loops = [];
  const root = pq[0];
  t.root = root.id;
  t.clearStates();
  t.tag("root", root.id);
  t.strips = [];
  t.emit({ line: "root", tag: "UPDATE", say: `root = pq.poll(): final Huffman tree with total frequency ${root.freq}.` });

  const walk = (n: SimNode, code: string) => {
    t.tag("node", n.id);
    t.state(n.id, "active");
    t.vars.code = code || '""';
    const isLeaf = !n.left && !n.right;
    t.emit({ line: "leaf", tag: "COMPARE", say: isLeaf ? `Reached leaf '${n.ch}' with code "${code}".` : `Internal node (${n.freq}): continue down.` });
    if (isLeaf) {
      t.node(n.id).sub = `${n.freq} · ${code}`;
      t.state(n.id, "done");
      t.emit({ line: "pleaf", tag: "RESULT", say: `Prints ${n.ch}: ${code}.`, output: [`${n.ch}: ${code}`] });
      return;
    }
    if (n.left) {
      t.edge(n.left.id, "active");
      t.emit({ line: "goL", tag: "LOOP", say: `Go left ('0'): code becomes "${code}0".` });
      walk(n.left, `${code}0`);
      t.edge(n.left.id, "done");
    }
    if (n.right) {
      t.edge(n.right.id, "active");
      t.emit({ line: "goR", tag: "LOOP", say: `Go right ('1'): code becomes "${code}1".` });
      walk(n.right, `${code}1`);
      t.edge(n.right.id, "done");
    }
    t.state(n.id, "done");
  };

  t.emit({ line: "call", tag: "LOOP", say: "Walk the tree to read off every character's prefix-free binary code." });
  walk(root, "");
  t.tag("node", null);
  delete t.vars.code;
  return t.steps;
}

function parse(raw: string): ParseResult<CharFreq[]> {
  const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2 || parts.length > 6) {
    return { ok: false, error: "Give 2 to 6 pairs like “A:5, B:9, C:12, D:13, E:16”." };
  }
  const items: CharFreq[] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    const sp = splitParts(p.replace(":", "|"), 2, "A:5");
    if (!sp.ok) return { ok: false, error: `Entry “${p}” must look like A:5.` };
    const ch = sp.value[0].toUpperCase();
    if (!/^[A-Z]$/.test(ch)) return { ok: false, error: `Character “${sp.value[0]}” must be a single letter A–Z.` };
    if (seen.has(ch)) return { ok: false, error: `Duplicate letter “${ch}”.` };
    seen.add(ch);
    const freq = parseOneInt(sp.value[1], `Frequency of ${ch}`, 1, 99);
    if (!freq.ok) return freq;
    items.push({ ch, freq: freq.value });
  }
  return { ok: true, value: items };
}

export const huffmanCoding: Lesson<CharFreq[]> = {
  slug: "huffman-coding",
  title: "Huffman Coding",
  category: "Greedy",
  difficulty: "Hard",
  intro:
    "Huffman Coding builds an optimal prefix-free binary code for a set of character frequencies. Greedily merging the two lowest-frequency trees puts frequent characters near the root (short codes) and rare ones deep (longer codes).",
  notice:
    "The pq strip below shows the trees waiting to be merged (smallest two highlighted). Left branches get '0' and right branches get '1'; at the end every leaf shows its final binary code.",
  complexity: {
    time: "O(k log k)",
    space: "O(k)",
    why: "With k distinct characters, we perform k − 1 merges in a min-heap of size at most k.",
  },
  java,
  pseudocode,
  defaultInput: "A:5, B:9, C:12, D:13, E:16",
  inputHint: "2–6 pairs Char:freq, e.g. A:5, B:9, C:12, D:13, E:16",
  presets: [
    { label: "5 chars (A:5..E:16)", input: "A:5, B:9, C:12, D:13, E:16" },
    { label: "Skewed frequencies", input: "A:1, B:2, C:4, D:8, E:30" },
    { label: "Equal weights", input: "A:5, B:5, C:5, D:5" },
    { label: "6 characters", input: "A:4, B:7, C:10, D:12, E:15, F:20" },
  ],
  parseInput: parse,
  trace,
};

export default huffmanCoding;
