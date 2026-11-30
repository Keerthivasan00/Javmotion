import { TreeTracer } from "../engine/treeTracer";
import { parseCommands, type Cmd } from "../engine/cmdKit";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step, Strip } from "../engine/types";
import { Frames } from "./treeKit";

export type SegInput = { arr: number[]; cmds: Cmd[] };

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank9", ""],
  ["class", "public class SegmentTreeDemo {"],
  ["arr", "    static int[] arr = {2, 5, 1, 4, 9, 3}; // the input box replaces these values"],
  ["tree", "    static int[] tree = new int[4 * arr.length]; // node 1 is the root, node k has children 2k and 2k+1"],
  ["blank0", ""],
  ["bsig", "    static void build(int node, int lo, int hi) {"],
  ["b_if", "        if (lo == hi) {"],
  ["b_leaf", "            tree[node] = arr[lo];"],
  ["b_ret", "            return;"],
  ["b_endif", "        }"],
  ["b_mid", "        int mid = (lo + hi) / 2;"],
  ["b_l", "        build(2 * node, lo, mid);"],
  ["b_r", "        build(2 * node + 1, mid + 1, hi);"],
  ["b_sum", "        tree[node] = tree[2 * node] + tree[2 * node + 1];"],
  ["bend", "    }"],
  ["blank1", ""],
  ["qsig", "    static int query(int node, int lo, int hi, int l, int r) {"],
  ["q_out", "        if (r < lo || hi < l) {"],
  ["q_ret0", "            return 0;"],
  ["q_endout", "        }"],
  ["q_in", "        if (l <= lo && hi <= r) {"],
  ["q_ret1", "            return tree[node];"],
  ["q_endin", "        }"],
  ["q_mid", "        int mid = (lo + hi) / 2;"],
  ["q_ret", "        return query(2 * node, lo, mid, l, r) + query(2 * node + 1, mid + 1, hi, l, r);"],
  ["qend", "    }"],
  ["blank2", ""],
  ["usig", "    static void update(int node, int lo, int hi, int i, int v) {"],
  ["u_if", "        if (lo == hi) {"],
  ["u_leaf", "            tree[node] = v;"],
  ["u_ret", "            return;"],
  ["u_endif", "        }"],
  ["u_mid", "        int mid = (lo + hi) / 2;"],
  ["u_cmp", "        if (i <= mid) {"],
  ["u_left", "            update(2 * node, lo, mid, i, v);"],
  ["u_else", "        } else {"],
  ["u_right", "            update(2 * node + 1, mid + 1, hi, i, v);"],
  ["u_endelse", "        }"],
  ["u_sum", "        tree[node] = tree[2 * node] + tree[2 * node + 1];"],
  ["uend", "    }"],
  ["blank3", ""],
  ["main", "    public static void main(String[] args) {"],
  ["m_n", "        int n = arr.length;"],
  ["m_build", "        build(1, 0, n - 1);"],
  ["cmds", "        String[] cmds = {\"query 1 4\", \"update 2 7\", \"query 1 4\", \"query 0 5\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_query", "            if (p[0].equals(\"query\")) {"],
  ["do_query", "                System.out.println(\"sum(\" + p[1] + \"..\" + p[2] + \") = \" + query(1, 0, n - 1, Integer.parseInt(p[1]), Integer.parseInt(p[2])));"],
  ["if_update", "            } else if (p[0].equals(\"update\")) {"],
  ["do_update1", "                arr[Integer.parseInt(p[1])] = Integer.parseInt(p[2]);"],
  ["do_update2", "                update(1, 0, n - 1, Integer.parseInt(p[1]), Integer.parseInt(p[2]));"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["print", "        System.out.println(\"arr = \" + Arrays.toString(arr));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["arr", "SET arr TO the input numbers"],
  ["tree", "CREATE the tree array (4 × n slots)"],
  ["bsig", "FUNCTION build(node, lo, hi)"],
  ["b_if", "  IF the range holds a single element THEN"],
  ["b_leaf", "    STORE that element in this node"],
  ["b_ret", "    STOP"],
  ["b_mid", "  FIND the middle of the range"],
  ["b_l", "  BUILD the left half"],
  ["b_r", "  BUILD the right half"],
  ["b_sum", "  STORE left sum + right sum in this node"],
  ["qsig", "FUNCTION query(node, lo, hi, l, r)"],
  ["q_out", "  IF this range is completely outside l..r THEN"],
  ["q_ret0", "    RETURN 0"],
  ["q_in", "  IF this range is completely inside l..r THEN"],
  ["q_ret1", "    RETURN the stored sum"],
  ["q_mid", "  FIND the middle of the range"],
  ["q_ret", "  RETURN the answer of the left half + the answer of the right half"],
  ["usig", "FUNCTION update(node, lo, hi, i, v)"],
  ["u_if", "  IF the range is the single element i THEN"],
  ["u_leaf", "    STORE v in this node"],
  ["u_ret", "    STOP"],
  ["u_mid", "  FIND the middle of the range"],
  ["u_cmp", "  IF i is in the left half THEN"],
  ["u_left", "    UPDATE the left half"],
  ["u_else", "  ELSE"],
  ["u_right", "    UPDATE the right half"],
  ["u_sum", "  STORE left sum + right sum in this node"],
  ["main", "MAIN"],
  ["m_n", "  SET n TO the number of elements"],
  ["m_build", "  BUILD the tree over 0..n-1"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_query", "    IF p[0] is query THEN"],
  ["do_query", "      PRINT the sum of the range"],
  ["if_update", "    ELSE IF p[0] is update THEN"],
  ["do_update1", "      CHANGE the array element"],
  ["do_update2", "      UPDATE the tree"],
  ["print", "  PRINT the array"],
];

export function reference({ arr, cmds }: SegInput): { out: string[]; arr: number[] } {
  const a = [...arr];
  const out: string[] = [];
  for (const c of cmds) {
    if (c.name === "query") out.push(`sum(${c.args[0]}..${c.args[1]}) = ${a.slice(c.args[0], c.args[1] + 1).reduce((x, y) => x + y, 0)}`);
    else a[c.args[0]] = c.args[1];
  }
  out.push(`arr = [${a.join(", ")}]`);
  return { out, arr: a };
}

export function trace({ arr, cmds }: SegInput): Step[] {
  const t = new TreeTracer("leaves");
  const F = new Frames();
  const n = arr.length;
  const sum = new Map<number, number>();
  const range = new Map<number, [number, number]>();
  const strip: Strip = { label: "arr", cells: arr.map((value) => ({ value })), pointers: {} };
  t.strips = [strip];
  const idOf = (node: number) => `s${node}`;
  const lab = (lo: number, hi: number) => (lo === hi ? `${lo}` : `${lo}-${hi}`);
  const setSub = (node: number, ret?: number) => {
    const [lo, hi] = range.get(node)!;
    t.node(idOf(node)).sub = ret === undefined ? lab(lo, hi) : `${lab(lo, hi)} ↑${ret}`;
  };
  const stripReset = () => strip.cells.forEach((c) => delete c.state);
  const stripRange = (lo: number, hi: number, st: "active" | "done" | "ruled") => {
    for (let k = lo; k <= hi; k++) strip.cells[k].state = st;
  };

  t.emit({ line: "arr", tag: "CONCEPT", say: `arr = [${arr.join(", ")}]. A segment tree answers “what is the sum of arr[l..r]?” in O(log n), and still allows changing one element quickly.` });
  t.emit({ line: "tree", tag: "CONCEPT", say: "tree holds the sums. Node 1 is the root and covers the whole array; node k has the left half as child 2k and the right half as child 2k+1. The leaves are the single elements." });
  t.vars.n = n;
  t.emit({ line: "m_n", tag: "UPDATE", say: `n = ${n}, the number of elements.` });
  t.emit({ line: "m_build", tag: "CONCEPT", say: "build(1, 0, n - 1) fills the tree bottom-up: split the range in two, build both halves, then add their sums. The nodes appear as the recursion reaches them." });

  const focus = (node: number | null) => {
    for (const x of t.nodes) if (x.state === "active") delete x.state;
    t.tag("node", node === null ? null : idOf(node));
    if (node !== null) t.state(idOf(node), "active");
  };

  const build = (node: number, lo: number, hi: number, parent: number | null): void => {
    F.push(`build(${node}: ${lab(lo, hi)})`, { node, lo, hi });
    range.set(node, [lo, hi]);
    t.add(idOf(node), "?", parent === null ? {} : { parent: idOf(parent), side: node % 2 === 0 ? 0 : 1 });
    if (parent === null) t.root = idOf(node);
    setSub(node);
    F.apply(t);
    focus(node);
    stripReset();
    stripRange(lo, hi, "active");
    const leaf = lo === hi;
    t.emit({ line: "b_if", tag: "COMPARE", say: `lo == hi → ${lo} == ${hi} is ${leaf}. ${leaf ? "The range holds a single element: this node will be a leaf." : `The range ${lo}..${hi} holds ${hi - lo + 1} elements: split it.`}` });
    if (leaf) {
      sum.set(node, arr[lo]);
      t.node(idOf(node)).value = arr[lo];
      t.state(idOf(node), "done");
      t.emit({ line: "b_leaf", tag: "UPDATE", say: `tree[${node}] = arr[${lo}] = ${arr[lo]}: a leaf stores its element.`, ops: [{ t: "highlight", target: { id: idOf(node) } }] });
      t.emit({ line: "b_ret", tag: "RESULT", say: "return: back to the caller." });
      F.pop();
      return;
    }
    const mid = (lo + hi) >> 1;
    F.set("mid", mid);
    F.apply(t);
    t.emit({ line: "b_mid", tag: "UPDATE", say: `mid = (${lo} + ${hi}) / 2 = ${mid}: the left half is ${lo}..${mid}, the right half ${mid + 1}..${hi}.` });
    t.emit({ line: "b_l", tag: "CONCEPT", say: `build(2 * ${node}, ${lo}, ${mid}): build node ${2 * node} for the left half.` });
    build(2 * node, lo, mid, node);
    F.apply(t);
    focus(node);
    stripReset();
    stripRange(lo, hi, "active");
    t.emit({ line: "b_r", tag: "CONCEPT", say: `Left half done. build(2 * ${node} + 1, ${mid + 1}, ${hi}): build node ${2 * node + 1} for the right half.` });
    build(2 * node + 1, mid + 1, hi, node);
    F.apply(t);
    focus(node);
    const s = sum.get(2 * node)! + sum.get(2 * node + 1)!;
    sum.set(node, s);
    t.node(idOf(node)).value = s;
    t.state(idOf(node), "done");
    stripReset();
    stripRange(lo, hi, "done");
    t.emit({ line: "b_sum", tag: "UPDATE", say: `tree[${node}] = tree[${2 * node}] + tree[${2 * node + 1}] = ${sum.get(2 * node)} + ${sum.get(2 * node + 1)} = ${s}: this node stores the sum of arr[${lo}..${hi}].`, ops: [{ t: "highlight", target: { id: idOf(node) } }] });
    F.pop();
  };
  build(1, 0, n - 1, null);
  F.apply(t);
  t.loops = [];
  t.clearStates();
  stripReset();
  t.tag("node", null);
  for (const k of ["node", "lo", "hi", "mid"]) delete t.vars[k];
  t.emit({ line: "m_build", tag: "RESULT", say: `The tree is built: the root stores ${sum.get(1)}, the sum of the whole array. It took one visit per node (${t.nodes.length} nodes for ${n} elements).` });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}: query l r asks for a range sum, update i v changes one element.` });

  const query = (node: number, lo: number, hi: number, l: number, r: number): number => {
    F.push(`query(${node}: ${lab(lo, hi)})`, { node, lo, hi, l, r });
    F.apply(t);
    focus(node);
    const out = r < lo || hi < l;
    t.emit({ line: "q_out", tag: "COMPARE", say: `r < lo || hi < l → ${r} < ${lo} || ${hi} < ${l} is ${out}. ${out ? `The range ${lo}..${hi} does not overlap ${l}..${r} at all.` : "The ranges overlap."}` });
    if (out) {
      t.state(idOf(node), "ruled");
      setSub(node, 0);
      t.emit({ line: "q_ret0", tag: "RESULT", say: "Nothing here is wanted, so this node contributes 0 and its subtree is skipped." });
      F.pop();
      return 0;
    }
    const inside = l <= lo && hi <= r;
    t.emit({ line: "q_in", tag: "COMPARE", say: `l <= lo && hi <= r → ${l} <= ${lo} && ${hi} <= ${r} is ${inside}. ${inside ? `The range ${lo}..${hi} lies completely inside ${l}..${r}.` : "The range sticks out of l..r: only part of it is wanted."}` });
    if (inside) {
      t.state(idOf(node), "done");
      stripRange(lo, hi, "done");
      const v = sum.get(node)!;
      setSub(node, v);
      t.emit({ line: "q_ret1", tag: "RESULT", say: `The stored sum tree[${node}] = ${v} is exactly what is needed, so return it without looking at the children.` });
      F.pop();
      return v;
    }
    const mid = (lo + hi) >> 1;
    F.set("mid", mid);
    F.apply(t);
    t.emit({ line: "q_mid", tag: "UPDATE", say: `mid = ${mid}: ask the left half ${lo}..${mid} and the right half ${mid + 1}..${hi}.` });
    t.emit({ line: "q_ret", tag: "CONCEPT", say: `First the left half: query(${2 * node}, ${lo}, ${mid}, ${l}, ${r}).` });
    const a = query(2 * node, lo, mid, l, r);
    F.apply(t);
    focus(node);
    t.emit({ line: "q_ret", tag: "CONCEPT", say: `The left half returned ${a}. Now the right half: query(${2 * node + 1}, ${mid + 1}, ${hi}, ${l}, ${r}).` });
    const b = query(2 * node + 1, mid + 1, hi, l, r);
    F.apply(t);
    focus(node);
    setSub(node, a + b);
    t.emit({ line: "q_ret", tag: "RESULT", say: `The right half returned ${b}. This node returns ${a} + ${b} = ${a + b}.` });
    F.pop();
    return a + b;
  };

  const update = (node: number, lo: number, hi: number, i: number, v: number): void => {
    F.push(`update(${node}: ${lab(lo, hi)})`, { node, lo, hi, i, v });
    F.apply(t);
    focus(node);
    const leaf = lo === hi;
    t.emit({ line: "u_if", tag: "COMPARE", say: `lo == hi → ${lo} == ${hi} is ${leaf}. ${leaf ? `This leaf is element ${i}.` : `Element ${i} is somewhere inside ${lo}..${hi}.`}` });
    if (leaf) {
      const old = sum.get(node)!;
      sum.set(node, v);
      t.node(idOf(node)).value = v;
      t.state(idOf(node), "done");
      t.emit({ line: "u_leaf", tag: "UPDATE", say: `tree[${node}] = ${v}: the leaf changes from ${old} to ${v}.`, ops: [{ t: "set", target: { id: idOf(node) }, old, value: v }] });
      t.emit({ line: "u_ret", tag: "RESULT", say: "return: now every ancestor must refresh its sum." });
      F.pop();
      return;
    }
    const mid = (lo + hi) >> 1;
    F.set("mid", mid);
    F.apply(t);
    t.emit({ line: "u_mid", tag: "UPDATE", say: `mid = (${lo} + ${hi}) / 2 = ${mid}: split the range here.` });
    const left = i <= mid;
    t.emit({ line: "u_cmp", tag: "COMPARE", say: `i <= mid → ${i} <= ${mid} is ${left}: element ${i} is in the ${left ? "left" : "right"} half.` });
    if (left) {
      t.emit({ line: "u_left", tag: "CONCEPT", say: `update(2 * ${node}, ${lo}, ${mid}, ${i}, ${v}): go down into the left half.` });
      update(2 * node, lo, mid, i, v);
    } else {
      t.emit({ line: "u_else", tag: "NOTICE", say: "The condition was false, so the else branch runs." });
      t.emit({ line: "u_right", tag: "CONCEPT", say: `update(2 * ${node} + 1, ${mid + 1}, ${hi}, ${i}, ${v}): go down into the right half.` });
      update(2 * node + 1, mid + 1, hi, i, v);
    }
    F.apply(t);
    focus(node);
    const s = sum.get(2 * node)! + sum.get(2 * node + 1)!;
    const old = sum.get(node)!;
    sum.set(node, s);
    t.node(idOf(node)).value = s;
    t.emit({ line: "u_sum", tag: "UPDATE", say: `tree[${node}] = tree[${2 * node}] + tree[${2 * node + 1}] = ${sum.get(2 * node)} + ${sum.get(2 * node + 1)} = ${s} (was ${old}). Only the nodes on the path from the leaf to the root change.`, ops: [{ t: "set", target: { id: idOf(node) }, old, value: s }] });
    F.pop();
  };

  const loop = (k: number, go: boolean) => [{ id: "for-cmd", label: "for cmd in cmds", iteration: go ? k + 1 : cmds.length, total: cmds.length, vars: { cmd: go ? cmds[k].text : "–" }, finished: !go }];
  for (let k = 0; k <= cmds.length; k++) {
    const go = k < cmds.length;
    t.loops = loop(k, go);
    t.clearStates();
    stripReset();
    for (const node of range.keys()) setSub(node);
    t.tag("node", null);
    for (const x of ["node", "lo", "hi", "mid", "l", "r", "i", "v"]) delete t.vars[x];
    if (go) t.vars.cmd = cmds[k].text;
    else delete t.vars.cmd;
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `Next command: cmd = “${cmds[k].text}”.` : "There are no commands left, so the loop ends." });
    if (!go) break;
    const c = cmds[k];
    const base = t.loops.slice();
    t.emit({ line: "split", tag: "UPDATE", say: `cmd.split(" ") cuts the text into words: ${c.text.split(" ").map((w, j) => `p[${j}] = “${w}”`).join(", ")}.` });
    if (c.name === "query") {
      t.emit({ line: "if_query", tag: "COMPARE", say: 'p[0].equals("query") → true.' });
      const [l, r] = c.args;
      t.emit({ line: "do_query", tag: "CONCEPT", say: `query(1, 0, ${n - 1}, ${l}, ${r}) asks the root for the sum of arr[${l}..${r}]. Nodes completely inside the range answer at once; nodes outside answer 0; only the nodes that overlap the border are split further.` });
      const res = query(1, 0, n - 1, l, r);
      F.apply(t);
      t.loops = base;
      t.clearStates();
      stripReset();
      stripRange(l, r, "done");
      const text = `sum(${l}..${r}) = ${res}`;
      t.emit({ line: "do_query", tag: "RESULT", say: `The root returned ${res}. println prints “${text}”.`, output: [text] });
    } else {
      t.emit({ line: "if_query", tag: "COMPARE", say: 'p[0].equals("query") → false.' });
      t.emit({ line: "if_update", tag: "COMPARE", say: 'p[0].equals("update") → true.' });
      const [i, v] = c.args;
      strip.cells[i].value = v;
      strip.cells[i].state = "done";
      t.emit({ line: "do_update1", tag: "UPDATE", say: `arr[${i}] = ${v}: the plain array is changed first.` });
      t.emit({ line: "do_update2", tag: "CONCEPT", say: `update(1, 0, ${n - 1}, ${i}, ${v}) refreshes the tree: go down to the leaf of element ${i}, change it, and fix the sums on the way back up.` });
      update(1, 0, n - 1, i, v);
      F.apply(t);
      t.loops = base;
    }
  }
  t.loops = [];
  const text = `arr = [${strip.cells.map((c) => c.value).join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints the array as it is now: “${text}”.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<SegInput> {
  const parts = raw.split("|");
  if (parts.length !== 2 || parts[1].trim() === "") return { ok: false, error: "Type the array, then “|”, then commands. Example: 2, 5, 1, 4, 9, 3 | query 1 4, update 2 7, query 0 5" };
  const arr = parseIntList(parts[0], 8, { min: 0, max: 99 });
  if (!arr.ok) return arr;
  if (arr.value.length < 2) return { ok: false, error: "Use at least 2 numbers." };
  const cmds = parseCommands(parts[1], { query: 2, update: 2 }, { maxLen: 5, example: "query 1 4, update 2 7", lo: 0, hi: 99 });
  if (!cmds.ok) return cmds;
  const n = arr.value.length;
  for (const c of cmds.value) {
    if (c.name === "query") {
      const [l, r] = c.args;
      if (l > r || r >= n) return { ok: false, error: `“${c.text}”: need 0 ≤ l ≤ r ≤ ${n - 1} (the array has indexes 0..${n - 1}).` };
    } else if (c.args[0] >= n) return { ok: false, error: `“${c.text}”: index ${c.args[0]} is outside the array (0..${n - 1}).` };
  }
  return { ok: true, value: { arr: arr.value, cmds: cmds.value } };
}

export const segmentTree: Lesson<SegInput> = {
  slug: "segment-tree",
  title: "Segment Tree",
  category: "Trees",
  difficulty: "Hard",
  intro:
    "A segment tree answers range questions, here “what is the sum of arr[l..r]?”, in O(log n), and also supports changing a single element in O(log n). Every node stores the sum of a segment of the array: the root covers everything, each node splits its segment into two halves for its children, and the leaves are single elements.",
  notice:
    "In a query, most nodes answer immediately: a node completely inside the range returns its stored sum (green), a node completely outside returns 0 (grey), and only the few nodes that straddle the border recurse. That is why only about 2·log n nodes are touched. An update changes one leaf and refreshes the sums on the single path to the root.",
  complexity: {
    time: "build O(n), query and update O(log n)",
    space: "O(n)",
    why: "The tree has about 2n nodes, so building it visits each once. A query splits at most two nodes per level (the ones at the two borders of the range) and an update follows one root-to-leaf path, so both cost O(log n), the height of the tree.",
  },
  java,
  pseudocode,
  defaultInput: "2, 5, 1, 4, 9, 3 | query 1 4, update 2 7, query 1 4, query 0 5",
  inputHint: "array | commands, e.g. 2, 5, 1, 4, 9, 3 | query 1 4, update 2 7",
  presets: [
    { label: "Query and update", input: "2, 5, 1, 4, 9, 3 | query 1 4, update 2 7, query 1 4, query 0 5" },
    { label: "Whole array", input: "3, 1, 4, 1, 5, 9, 2, 6 | query 0 7, query 2 5" },
    { label: "Single element", input: "5, 8, 6, 3 | query 2 2, update 2 1, query 0 3" },
    { label: "Small array", input: "4, 7, 2 | query 0 1, update 0 10, query 0 2" },
  ],
  parseInput: parse,
  trace,
};

export default segmentTree;
