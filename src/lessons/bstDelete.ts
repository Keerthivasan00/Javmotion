import { TreeTracer } from "../engine/treeTracer";
import { parseCommands } from "../engine/cmdKit";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { quietInsert, refDelete, refInsert, refSorted, type RNode } from "./bstKit";
import { Frames } from "./treeKit";

export type DelInput = { vals: number[]; dels: number[] };

const java: CodeLines = [
  ["class", "public class BstDelete {"],
  ["node", "    static class Node {"],
  ["node1", "        int val;"],
  ["node2", "        Node left, right;"],
  ["node3", "        Node(int val) { this.val = val; }"],
  ["node4", "    }"],
  ["blank0", ""],
  ["insig", "    static Node insert(Node n, int v) {"],
  ["in1", "        if (n == null) return new Node(v);"],
  ["in2", "        if (v < n.val) n.left = insert(n.left, v);"],
  ["in3", "        else if (v > n.val) n.right = insert(n.right, v);"],
  ["in4", "        return n;"],
  ["inend", "    }"],
  ["blank1", ""],
  ["dsig", "    static Node delete(Node n, int v) {"],
  ["d_null", "        if (n == null) {"],
  ["d_retnull", "            return null;"],
  ["d_endnull", "        }"],
  ["d_lt", "        if (v < n.val) {"],
  ["d_left", "            n.left = delete(n.left, v);"],
  ["d_gt", "        } else if (v > n.val) {"],
  ["d_right", "            n.right = delete(n.right, v);"],
  ["d_else", "        } else {"],
  ["d_noleft", "            if (n.left == null) {"],
  ["d_ret1", "                return n.right;"],
  ["d_endnl", "            }"],
  ["d_noright", "            if (n.right == null) {"],
  ["d_ret2", "                return n.left;"],
  ["d_endnr", "            }"],
  ["d_s", "            Node s = n.right;"],
  ["d_swhile", "            while (s.left != null) {"],
  ["d_sgo", "                s = s.left;"],
  ["d_endsw", "            }"],
  ["d_copy", "            n.val = s.val;"],
  ["d_rdel", "            n.right = delete(n.right, s.val);"],
  ["d_endelse", "        }"],
  ["d_ret", "        return n;"],
  ["dend", "    }"],
  ["blank2", ""],
  ["ssig", "    static String show(Node n) {"],
  ["s1", "        return n == null ? \"\" : show(n.left) + n.val + \" \" + show(n.right);"],
  ["send", "    }"],
  ["blank3", ""],
  ["main", "    public static void main(String[] args) {"],
  ["vals", "        int[] vals = {50, 30, 70, 20, 40, 60, 80}; // the input box replaces these values"],
  ["m_root", "        Node root = null;"],
  ["m_build", "        for (int v : vals) root = insert(root, v);"],
  ["dels", "        int[] dels = {20, 70, 50}; // ...and these"],
  ["for", "        for (int d : dels) {"],
  ["m_del", "            root = delete(root, d);"],
  ["m_print", "            System.out.println(\"after delete \" + d + \": [\" + show(root).trim() + \"]\");"],
  ["endfor", "        }"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["dsig", "FUNCTION delete(n, v)"],
  ["d_null", "  IF n is null THEN"],
  ["d_retnull", "    RETURN null (v is not in the tree)"],
  ["d_lt", "  IF v is smaller than n THEN"],
  ["d_left", "    SET n's left child TO delete(left child, v)"],
  ["d_gt", "  ELSE IF v is larger than n THEN"],
  ["d_right", "    SET n's right child TO delete(right child, v)"],
  ["d_else", "  ELSE (n holds v: remove it)"],
  ["d_noleft", "    IF n has no left child THEN"],
  ["d_ret1", "      RETURN the right child (leaf: null)"],
  ["d_noright", "    IF n has no right child THEN"],
  ["d_ret2", "      RETURN the left child"],
  ["d_s", "    START s at the right child"],
  ["d_swhile", "    REPEAT WHILE s has a left child"],
  ["d_sgo", "      MOVE s to its left child"],
  ["d_copy", "    COPY s's value into n"],
  ["d_rdel", "    DELETE that value from the right subtree"],
  ["d_ret", "  RETURN n"],
  ["main", "MAIN"],
  ["vals", "  SET vals TO the input values"],
  ["m_root", "  START with an empty tree"],
  ["m_build", "  INSERT every value of vals"],
  ["dels", "  SET dels TO the values to delete"],
  ["for", "  REPEAT for each d in dels"],
  ["m_del", "    SET root TO delete(root, d)"],
  ["m_print", "    PRINT the tree inorder"],
];

export function reference({ vals, dels }: DelInput): { out: string[]; root: RNode | null } {
  let root: RNode | null = null;
  for (const v of vals) root = refInsert(root, v);
  const out: string[] = [];
  for (const d of dels) {
    root = refDelete(root, d);
    out.push(`after delete ${d}: [${refSorted(root).join(" ")}]`);
  }
  return { out, root };
}

export function trace({ vals, dels }: DelInput): Step[] {
  const t = new TreeTracer("inorder");
  const F = new Frames();
  let seq = 0;
  t.emit({ line: "vals", tag: "CONCEPT", say: `main creates the values [${vals.join(", ")}] to build a binary search tree from.` });
  t.emit({ line: "m_root", tag: "CONCEPT", say: "root starts as null: an empty tree." });
  for (const v of vals) quietInsert(t, v, () => `b${seq++}`);
  t.emit({ line: "m_build", tag: "CONCEPT", say: `Each value is inserted with insert() (see the Binary Search Tree lesson). The tree now holds ${vals.length} nodes. Deleting from it has three cases: a leaf, a node with one child, a node with two children.` });
  t.emit({ line: "dels", tag: "CONCEPT", say: `dels lists the ${dels.length} value${dels.length === 1 ? "" : "s"} we will delete, one after another: [${dels.join(", ")}].` });

  const focus = (id: string | null) => {
    for (const n of t.nodes) if (n.state === "active") delete n.state;
    t.tag("n", id);
    if (id) t.state(id, "active");
  };

  /** Recursive delete; returns the id of the (new) root of this subtree. */
  const del = (id: string | null, v: number): string | null => {
    F.push(`delete(${id ? t.node(id).value : "null"}, ${v})`, { n: id ? t.node(id).value : "null", v });
    F.apply(t);
    focus(id);
    if (id) t.edge(id, "active");
    t.emit({ line: "d_null", tag: "COMPARE", say: id === null ? `n == null → true: we walked off the tree, so ${v} is not here.` : `n == null → false: n is ${t.node(id).value}.` });
    if (id === null) {
      t.emit({ line: "d_retnull", tag: "RESULT", say: "Return null: nothing is deleted, and the caller gets an empty child back (what it had already)." });
      F.pop();
      return null;
    }
    const n = t.node(id);
    const nv = n.value as number;
    const descend = (side: 0 | 1) => {
      const word = side === 0 ? "left" : "right";
      const line = side === 0 ? "d_left" : "d_right";
      const kid = n.kids[side] ?? null;
      t.emit({ line, tag: "CONCEPT", say: `${word === "left" ? "Smaller" : "Larger"} than ${nv}, so the value can only be in the ${word} subtree. n.${word} = delete(n.${word}, v) recurses into ${kid ? t.node(kid).value : "null"}.` });
      const res = del(kid, v);
      F.apply(t);
      focus(id);
      const changed = res !== kid;
      t.kid(id, side, res);
      if (res) t.edge(res, "active");
      t.sweep();
      t.emit({ line, tag: "UPDATE", say: changed ? `Back in node ${nv}: n.${word} is assigned what the call returned, ${res ? `node ${t.node(res).value}` : "null"}. The old child is cut out of the tree.` : `Back in node ${nv}: n.${word} = the same child as before. Nothing in this subtree changed shape.`, ops: res ? [{ t: "highlight", target: { id: res } }] : [] });
    };
    const less = v < nv;
    t.emit({ line: "d_lt", tag: "COMPARE", say: `v < n.val → ${v} < ${nv} is ${less}.`, ops: [{ t: "compare", a: { id }, b: { id }, result: less, text: `${v} < ${nv} → ${less}` }] });
    if (less) descend(0);
    else {
      const more = v > nv;
      t.emit({ line: "d_gt", tag: "COMPARE", say: `v > n.val → ${v} > ${nv} is ${more}.`, ops: [{ t: "compare", a: { id }, b: { id }, result: more, text: `${v} > ${nv} → ${more}` }] });
      if (more) descend(1);
      else {
        t.emit({ line: "d_else", tag: "NOTICE", say: `${v} equals ${nv}: this is the node to delete.` });
        n.state = "error";
        const l = n.kids[0] ?? null;
        const r = n.kids[1] ?? null;
        t.emit({ line: "d_noleft", tag: "COMPARE", say: l === null ? `n.left == null → true. ${r === null ? "Node " + nv + " has no children at all: case 1, a LEAF." : "Node " + nv + " has only a right child: case 2, ONE CHILD."}` : "n.left == null → false: there is a left child." });
        if (l === null) {
          t.emit({ line: "d_ret1", tag: "RESULT", say: r === null ? `A leaf can simply disappear: return n.right, which is null. The parent will point at null.` : `Return n.right (${t.node(r).value}). The parent will point straight at it, so node ${nv} is skipped.`, ops: r ? [{ t: "highlight", target: { id: r } }] : [] });
          F.pop();
          return r;
        }
        t.emit({ line: "d_noright", tag: "COMPARE", say: r === null ? `n.right == null → true: only a left child exists, case 2 (ONE CHILD).` : "n.right == null → false: both children exist, case 3 (TWO CHILDREN)." });
        if (r === null) {
          t.emit({ line: "d_ret2", tag: "RESULT", say: `Return n.left (${t.node(l).value}). The parent will point straight at it, so node ${nv} is skipped.`, ops: [{ t: "highlight", target: { id: l } }] });
          F.pop();
          return l;
        }
        // case 3: replace by the in-order successor (smallest value in the right subtree)
        n.state = "active";
        let s = r;
        t.tag("s", s);
        F.set("s", t.node(s).value);
        F.apply(t);
        t.emit({ line: "d_s", tag: "UPDATE", say: `Two children: we cannot just remove ${nv}. Instead we replace its value with the next larger value, the in-order successor: the smallest value in the right subtree. s starts at the right child, ${t.node(s).value}.` });
        let round = 0;
        for (;;) {
          const sl = t.left(s);
          t.loops = [...F.ctx(), { id: "while-s", label: "while s.left != null", iteration: sl ? round + 1 : round, total: 8, totalIsMax: true, vars: { s: t.node(s).value }, finished: !sl }];
          t.emit({ line: "d_swhile", tag: "COMPARE", say: sl ? `s.left != null → true: ${t.node(sl).value} is smaller than ${t.node(s).value}, so keep going left.` : `s.left != null → false: ${t.node(s).value} has nothing smaller below it. It is the smallest value of the right subtree.` });
          if (!sl) break;
          s = sl;
          t.tag("s", s);
          F.set("s", t.node(s).value);
          F.apply(t);
          t.loops = [...F.ctx(), { id: "while-s", label: "while s.left != null", iteration: round + 1, total: 8, totalIsMax: true, vars: { s: t.node(s).value }, finished: false }];
          t.emit({ line: "d_sgo", tag: "UPDATE", say: `s = s.left → s is ${t.node(s).value}.` });
          round++;
        }
        F.apply(t);
        const sv = t.node(s).value as number;
        t.state(s, "done");
        n.value = sv;
        n.state = "active";
        t.emit({ line: "d_copy", tag: "UPDATE", say: `n.val = s.val: the node keeps its place but now holds ${sv} instead of ${v}. ${v} is gone from the tree; the value ${sv} now exists twice, and the lower copy must be deleted.`, ops: [{ t: "set", target: { id }, old: v, value: sv }] });
        t.emit({ line: "d_rdel", tag: "CONCEPT", say: `n.right = delete(n.right, ${sv}) removes the lower copy from the right subtree. That node has no left child, so it is case 1 or case 2.` });
        t.state(s, undefined);
        t.tag("s", null);
        const res = del(r, sv);
        F.apply(t);
        focus(id);
        t.kid(id, 1, res);
        if (res) t.edge(res, "active");
        t.sweep();
        t.emit({ line: "d_rdel", tag: "UPDATE", say: `Back in the node (now ${sv}): n.right is assigned what the call returned. The duplicate is gone.`, ops: res ? [{ t: "highlight", target: { id: res } }] : [] });
      }
    }
    t.emit({ line: "d_ret", tag: "RESULT", say: `return n: node ${t.node(id).value} stays in the tree and goes back to its caller.` });
    t.edge(id, "done");
    F.pop();
    return id;
  };

  const show = () => `[${t.inorder().join(" ")}]`;
  for (let k = 0; k <= dels.length; k++) {
    const go = k < dels.length;
    t.loops = [{ id: "for-d", label: "for d in dels", iteration: go ? k + 1 : dels.length, total: dels.length, vars: { d: go ? dels[k] : "–" }, finished: !go }];
    t.clearStates();
    t.tag("n", null);
    for (const x of ["n", "v", "s"]) delete t.vars[x];
    if (go) t.vars.d = dels[k];
    else delete t.vars.d;
    t.emit({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `d = ${dels[k]}: the next value to delete.` : "No values are left to delete, so the loop ends." });
    if (!go) break;
    const base = t.loops.slice();
    const d = dels[k];
    const rootBefore = t.root;
    t.emit({ line: "m_del", tag: "CONCEPT", say: `delete(root, ${d}) removes ${d} and returns the root of what is left. Follow the path down from the root.` });
    const res = del(rootBefore, d);
    F.apply(t);
    t.loops = base;
    t.root = res;
    t.sweep();
    t.clearStates();
    t.tag("n", null);
    for (const x of ["n", "v", "s"]) delete t.vars[x];
    t.emit({ line: "m_del", tag: "UPDATE", say: res === rootBefore ? "root = the same root as before." : `root = ${res ? "node " + t.node(res).value : "null"}: the root itself changed.` });
    const text = `after delete ${d}: ${show()}`;
    t.emit({ line: "m_print", tag: "RESULT", say: `show(root) lists the values inorder (sorted): println prints “${text}”. The tree is still a valid search tree.`, output: [text] });
  }
  t.loops = [];
  return t.steps;
}

function parse(raw: string): ParseResult<DelInput> {
  const parts = raw.split("|");
  if (parts.length !== 2 || parts[1].trim() === "") return { ok: false, error: "Type the values, then “|”, then delete commands. Example: 50, 30, 70, 20, 40 | delete 20, delete 50" };
  const vals = parseIntList(parts[0], 9, { min: 1, max: 99 });
  if (!vals.ok) return vals;
  if (new Set(vals.value).size !== vals.value.length) return { ok: false, error: "The values must all be different (a BST stores each value once)." };
  const cmds = parseCommands(parts[1], { delete: 1 }, { maxLen: 6, example: "delete 20, delete 50", lo: 1, hi: 99 });
  if (!cmds.ok) return cmds;
  return { ok: true, value: { vals: vals.value, dels: cmds.value.map((c) => c.args[0]) } };
}

export const bstDelete: Lesson<DelInput> = {
  slug: "bst-deletion",
  title: "BST Deletion",
  category: "Trees",
  difficulty: "Hard",
  intro:
    "Deleting from a binary search tree must keep the left-smaller / right-larger rule intact. There are three cases. A leaf is simply removed. A node with one child is replaced by that child. A node with two children cannot be removed directly: it takes over the value of its in-order successor (the smallest value of its right subtree), and that successor node, which has no left child, is deleted instead.",
  notice:
    "The recursion returns the new root of each subtree, and the caller stores it in n.left or n.right: that assignment is what cuts a node out. In the two-children case the node does not move at all; only its value changes. Try the presets to see each case, and delete a value that is not in the tree.",
  complexity: {
    time: "O(h)",
    space: "O(h)",
    why: "Finding the node costs one step per level. In the two-children case the successor search goes down at most once more, and the second delete walks the same path again, so the total is still proportional to the height h (the recursion also uses h stack frames).",
  },
  java,
  pseudocode,
  defaultInput: "50, 30, 70, 20, 40, 60, 80 | delete 20, delete 70, delete 50",
  inputHint: "values | commands, e.g. 50, 30, 70, 20, 40 | delete 20, delete 50",
  presets: [
    { label: "All three cases", input: "50, 30, 70, 20, 40, 60, 80 | delete 20, delete 70, delete 50" },
    { label: "Leaf", input: "50, 30, 70, 20, 40, 60, 80 | delete 40, delete 60" },
    { label: "One child", input: "50, 30, 70, 20, 25, 60 | delete 20, delete 30" },
    { label: "Two children (root)", input: "50, 30, 70, 20, 40, 60, 80 | delete 50, delete 60, delete 99" },
  ],
  parseInput: parse,
  trace,
};

export default bstDelete;
