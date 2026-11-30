import { TreeTracer } from "../engine/treeTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { Frames, buildAll, levelText, parseLevel, type Level } from "./treeKit";

export type LcaInput = { a: Level; p: number; q: number };

const java: CodeLines = [
  ["class", "public class LcaDemo {"],
  ["node", "    static class Node {"],
  ["node1", "        int val;"],
  ["node2", "        Node left, right;"],
  ["node3", "        Node(int val) { this.val = val; }"],
  ["node4", "    }"],
  ["blank0", ""],
  ["bsig", "    static Node build(Integer[] a, int i) {"],
  ["b1", "        if (i >= a.length || a[i] == null) return null;"],
  ["b2", "        Node node = new Node(a[i]);"],
  ["b3", "        node.left = build(a, 2 * i + 1);"],
  ["b4", "        node.right = build(a, 2 * i + 2);"],
  ["b5", "        return node;"],
  ["bend", "    }"],
  ["blank1", ""],
  ["lsig", "    static Node lca(Node n, int p, int q) {"],
  ["l_if", "        if (n == null || n.val == p || n.val == q) {"],
  ["l_ret", "            return n;"],
  ["l_endif", "        }"],
  ["l_l", "        Node l = lca(n.left, p, q);"],
  ["l_r", "        Node r = lca(n.right, p, q);"],
  ["l_chk", "        if (l != null && r != null) {"],
  ["l_retn", "            return n;"],
  ["l_endchk", "        }"],
  ["l_last", "        return l != null ? l : r;"],
  ["lend", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        Integer[] a = {3, 5, 1, 6, 2, 0, 8}; // the input box replaces these values"],
  ["pq", "        int p = 6, q = 2; // ...and these"],
  ["m_build", "        Node root = build(a, 0);"],
  ["m_lca", "        Node ans = lca(root, p, q);"],
  ["print", "        System.out.println(\"LCA of \" + p + \" and \" + q + \" = \" + ans.val);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["lsig", "FUNCTION lca(n, p, q)"],
  ["l_if", "  IF n is empty, or n is p, or n is q THEN"],
  ["l_ret", "    RETURN n"],
  ["l_l", "  SET l TO the answer found in the left subtree"],
  ["l_r", "  SET r TO the answer found in the right subtree"],
  ["l_chk", "  IF both sides found something THEN"],
  ["l_retn", "    RETURN n (p and q are on different sides)"],
  ["l_last", "  RETURN whichever side found something (or null)"],
  ["main", "MAIN"],
  ["arr", "  SET a TO the input (level order, null = no node)"],
  ["pq", "  SET p and q TO the two wanted values"],
  ["m_build", "  SET root TO the tree built from a"],
  ["m_lca", "  SET ans TO lca(root, p, q)"],
  ["print", "  PRINT the value of ans"],
];

export function reference({ a, p, q }: LcaInput): { out: string[]; ans: number } {
  const go = (i: number): number | null => {
    if (i >= a.length || a[i] === null) return null;
    if (a[i] === p || a[i] === q) return a[i];
    const l = go(2 * i + 1);
    const r = go(2 * i + 2);
    if (l !== null && r !== null) return a[i];
    return l !== null ? l : r;
  };
  const ans = go(0)!;
  return { out: [`LCA of ${p} and ${q} = ${ans}`], ans };
}

export function trace({ a, p, q }: LcaInput): Step[] {
  const t = new TreeTracer("inorder");
  const F = new Frames();
  t.vars.p = p;
  t.vars.q = q;
  t.emit({ line: "arr", tag: "CONCEPT", say: `main creates the array [${levelText(a)}] that describes the tree.` });
  t.emit({ line: "pq", tag: "CONCEPT", say: `We want the lowest common ancestor of ${p} and ${q}: the deepest node that has BOTH of them somewhere below it (a node counts as below itself).` });
  buildAll(t, a);
  for (const n of t.nodes) if (n.value === p || n.value === q) (n.end = true, (n.sub = n.value === p ? "p" : "q"));
  t.emit({ line: "m_build", tag: "CONCEPT", say: "build(a, 0) links the nodes into a tree. The ringed nodes are p and q." });

  const focus = (id: string | null) => {
    for (const n of t.nodes) if (n.state === "active") delete n.state;
    t.tag("n", id);
    if (id) t.state(id, "active");
  };
  const val = (id: string | null) => (id === null ? "null" : t.node(id).value);

  const lca = (id: string | null): string | null => {
    F.push(`lca(${val(id)})`, { n: val(id) });
    F.apply(t);
    focus(id);
    if (id) t.edge(id, "active");
    const nv = id ? t.node(id).value : null;
    const isP = nv === p;
    const isQ = nv === q;
    t.emit({
      line: "l_if",
      tag: "COMPARE",
      say: id === null ? "n == null → true: an empty subtree contains neither p nor q." : isP || isQ ? `n.val == ${isP ? "p" : "q"} → true: this node IS ${isP ? "p" : "q"} (${nv}).` : `n == null → false, n.val == p → false, n.val == q → false: ${nv} is neither, so ask both subtrees.`,
    });
    if (id === null || isP || isQ) {
      if (id) {
        t.state(id, "done");
        t.node(id).sub = `↑${nv}`;
      }
      t.emit({ line: "l_ret", tag: "RESULT", say: id === null ? "Return null: nothing found here." : `Return ${nv} upwards: “I found one of the two nodes”. There is no need to look below it: if the other one is below, this node is the answer anyway.` });
      F.pop();
      return id;
    }
    const n = t.node(id);
    t.emit({ line: "l_l", tag: "CONCEPT", say: `l = lca(n.left, p, q): search the left subtree of ${nv}.` });
    const l = lca(n.kids[0] ?? null);
    F.set("l", val(l));
    F.apply(t);
    focus(id);
    t.emit({ line: "l_r", tag: "CONCEPT", say: `The left side returned ${val(l)}. Now r = lca(n.right, p, q): search the right subtree of ${nv}.` });
    const r = lca(n.kids[1] ?? null);
    F.set("r", val(r));
    F.apply(t);
    focus(id);
    const both = l !== null && r !== null;
    t.emit({ line: "l_chk", tag: "COMPARE", say: `l != null && r != null → ${val(l)} and ${val(r)} → ${both}. ${both ? `p and q were found on DIFFERENT sides of ${nv}.` : "At most one side found something."}` });
    if (both) {
      t.state(id, "done");
      n.sub = `↑${nv}`;
      t.emit({ line: "l_retn", tag: "RESULT", say: `Return n = ${nv}: this is the lowest node that has p on one side and q on the other, the lowest common ancestor.`, ops: [{ t: "highlight", target: { id } }] });
      F.pop();
      return id;
    }
    const ret = l !== null ? l : r;
    n.sub = ret ? `↑${val(ret)}` : "↑null";
    t.emit({ line: "l_last", tag: "RESULT", say: ret ? `Only one side found something, so pass that answer (${val(ret)}) upwards unchanged.` : `Neither side found p or q, so return null.` });
    F.pop();
    return ret;
  };
  t.emit({ line: "m_lca", tag: "CONCEPT", say: "lca(root, p, q) searches the whole tree. Every call reports upwards what it found in its subtree." });
  const ans = lca(t.root);
  F.apply(t);
  t.loops = [];
  t.tag("n", null);
  for (const n of t.nodes) delete n.state;
  if (ans) t.state(ans, "active");
  delete t.vars.n;
  t.vars.ans = val(ans);
  const text = `LCA of ${p} and ${q} = ${val(ans)}`;
  t.emit({ line: "m_lca", tag: "RESULT", say: `The call on the root returned ${val(ans)}: ans points at it.` });
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${text}”.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<LcaInput> {
  const parts = raw.split("|");
  if (parts.length !== 2 || parts[1].trim() === "") return { ok: false, error: "Type the tree, then “|”, then the two values p, q. Example: 3, 5, 1, 6, 2, 0, 8 | 6, 2" };
  const tree = parseLevel(parts[0], { maxNodes: 9, unique: true });
  if (!tree.ok) return tree;
  const pq = parseIntList(parts[1], 2);
  if (!pq.ok) return { ok: false, error: `p and q: ${pq.error}` };
  if (pq.value.length !== 2) return { ok: false, error: "Give exactly two values after “|”: p and q." };
  const [p, q] = pq.value;
  if (p === q) return { ok: false, error: "p and q must be two different values." };
  for (const v of [p, q]) if (!tree.value.includes(v)) return { ok: false, error: `${v} is not in the tree. Choose p and q from the tree's values.` };
  return { ok: true, value: { a: tree.value, p, q } };
}

export const lca: Lesson<LcaInput> = {
  slug: "lowest-common-ancestor",
  title: "Lowest Common Ancestor",
  category: "Trees",
  difficulty: "Medium",
  intro:
    "The lowest common ancestor (LCA) of two nodes p and q is the deepest node that has both of them in its subtree (a node counts as its own descendant). It is where the paths from the root to p and to q split apart. A short recursion finds it: each call reports upwards whether it found p or q below, and the first node that hears “found one” from BOTH sides is the answer.",
  notice:
    "Follow the ↑ labels: a call that reaches p or q returns that node at once; a node whose two subtrees both return something is the split point. If p is an ancestor of q, the search stops at p and returns it. Only the answer path matters, but the recursion explores everything it needs.",
  complexity: {
    time: "O(n)",
    space: "O(h)",
    why: "In the worst case every node is visited once, giving O(n) time, and the recursion is as deep as the tree is tall, so the call stack takes O(h) space.",
  },
  java,
  pseudocode,
  defaultInput: "3, 5, 1, 6, 2, 0, 8 | 6, 2",
  inputHint: "tree | p, q, e.g. 3, 5, 1, 6, 2, 0, 8 | 6, 2",
  presets: [
    { label: "Same subtree", input: "3, 5, 1, 6, 2, 0, 8 | 6, 2" },
    { label: "Split at the root", input: "3, 5, 1, 6, 2, 0, 8 | 6, 8" },
    { label: "p above q", input: "3, 5, 1, 6, 2, 0, 8 | 5, 2" },
    { label: "Deep tree", input: "1, 2, 3, 4, 5, null, null, 8, 9 | 8, 5" },
  ],
  parseInput: parse,
  trace,
};

export default lca;
