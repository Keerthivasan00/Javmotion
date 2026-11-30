import { TreeTracer } from "../engine/treeTracer";
import { drive, parseCommands, type Cmd } from "../engine/cmdKit";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { numberInorder, refContains, refInsert, refSorted, type RNode } from "./bstKit";

const MAX_NODES = 9;

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.List;"],
  ["blank0", ""],
  ["class", "public class BstDemo {"],
  ["node", "    static class Node {"],
  ["node1", "        int val;"],
  ["node2", "        Node left, right;"],
  ["node3", "        Node(int val) { this.val = val; }"],
  ["node4", "    }"],
  ["blank1", ""],
  ["root", "    static Node root;"],
  ["blank2", ""],
  ["isig", "    static boolean insert(int v) {"],
  ["i_ifroot", "        if (root == null) {"],
  ["i_root", "            root = new Node(v);"],
  ["i_retroot", "            return true;"],
  ["i_endroot", "        }"],
  ["i_cur", "        Node cur = root;"],
  ["i_while", "        while (true) {"],
  ["i_lt", "            if (v < cur.val) {"],
  ["i_lnull", "                if (cur.left == null) {"],
  ["i_setl", "                    cur.left = new Node(v);"],
  ["i_retl", "                    return true;"],
  ["i_endl", "                }"],
  ["i_goleft", "                cur = cur.left;"],
  ["i_gt", "            } else if (v > cur.val) {"],
  ["i_rnull", "                if (cur.right == null) {"],
  ["i_setr", "                    cur.right = new Node(v);"],
  ["i_retr", "                    return true;"],
  ["i_endr", "                }"],
  ["i_goright", "                cur = cur.right;"],
  ["i_else", "            } else {"],
  ["i_dup", "                return false;"],
  ["i_endelse", "            }"],
  ["i_endwhile", "        }"],
  ["iend", "    }"],
  ["blank3", ""],
  ["ssig", "    static boolean search(int v) {"],
  ["s_cur", "        Node cur = root;"],
  ["s_while", "        while (cur != null) {"],
  ["s_if", "            if (v == cur.val) {"],
  ["s_true", "                return true;"],
  ["s_endif", "            }"],
  ["s_go", "            cur = v < cur.val ? cur.left : cur.right;"],
  ["s_endw", "        }"],
  ["s_false", "        return false;"],
  ["send", "    }"],
  ["blank4", ""],
  ["insig", "    static void inorder(Node n, List<Integer> out) {"],
  ["in1", "        if (n == null) return;"],
  ["in2", "        inorder(n.left, out);"],
  ["in3", "        out.add(n.val);"],
  ["in4", "        inorder(n.right, out);"],
  ["inend", "    }"],
  ["blank5", ""],
  ["main", "    public static void main(String[] args) {"],
  ["cmds", "        String[] cmds = {\"insert 50\", \"insert 30\", \"insert 70\", \"insert 20\", \"insert 40\", \"insert 60\", \"search 40\", \"search 65\", \"insert 30\"}; // the input box replaces these"],
  ["for", "        for (String cmd : cmds) {"],
  ["split", "            String[] p = cmd.split(\" \");"],
  ["if_insert", "            if (p[0].equals(\"insert\")) {"],
  ["do_insert", "                System.out.println(\"insert \" + p[1] + \" -> \" + (insert(Integer.parseInt(p[1])) ? \"added\" : \"duplicate\"));"],
  ["if_search", "            } else if (p[0].equals(\"search\")) {"],
  ["do_search", "                System.out.println(\"search \" + p[1] + \" -> \" + search(Integer.parseInt(p[1])));"],
  ["endchain", "            }"],
  ["endfor", "        }"],
  ["sorted", "        List<Integer> sorted = new ArrayList<>();"],
  ["sortcall", "        inorder(root, sorted);"],
  ["print", "        System.out.println(\"sorted: \" + sorted);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["root", "SET root TO nothing (empty tree)"],
  ["isig", "FUNCTION insert(v)"],
  ["i_ifroot", "  IF the tree is empty THEN"],
  ["i_root", "    MAKE v the root"],
  ["i_retroot", "    RETURN true"],
  ["i_cur", "  START cur at the root"],
  ["i_while", "  REPEAT forever"],
  ["i_lt", "    IF v is smaller than cur THEN"],
  ["i_lnull", "      IF cur has no left child THEN"],
  ["i_setl", "        ATTACH v as the left child"],
  ["i_retl", "        RETURN true"],
  ["i_goleft", "      MOVE cur to its left child"],
  ["i_gt", "    ELSE IF v is larger than cur THEN"],
  ["i_rnull", "      IF cur has no right child THEN"],
  ["i_setr", "        ATTACH v as the right child"],
  ["i_retr", "        RETURN true"],
  ["i_goright", "      MOVE cur to its right child"],
  ["i_else", "    ELSE"],
  ["i_dup", "      RETURN false (v is already there)"],
  ["ssig", "FUNCTION search(v)"],
  ["s_cur", "  START cur at the root"],
  ["s_while", "  REPEAT WHILE cur exists"],
  ["s_if", "    IF v equals cur THEN"],
  ["s_true", "      RETURN true"],
  ["s_go", "    MOVE cur left if v is smaller, else right"],
  ["s_false", "  RETURN false"],
  ["main", "MAIN"],
  ["cmds", "  SET cmds TO the input commands"],
  ["for", "  REPEAT for each command cmd"],
  ["split", "    SPLIT cmd into words p"],
  ["if_insert", "    IF p[0] is insert THEN"],
  ["do_insert", "      PRINT whether insert added the number"],
  ["if_search", "    ELSE IF p[0] is search THEN"],
  ["do_search", "      PRINT whether the number was found"],
  ["sorted", "  CREATE an empty list sorted"],
  ["sortcall", "  FILL it by walking the tree inorder"],
  ["print", "  PRINT sorted"],
];

export function reference(cmds: Cmd[]): { out: string[]; root: RNode | null; count: number } {
  let root: RNode | null = null;
  const out: string[] = [];
  for (const c of cmds) {
    const v = c.args[0];
    if (c.name === "insert") {
      const dup = refContains(root, v);
      root = refInsert(root, v);
      out.push(`insert ${v} -> ${dup ? "duplicate" : "added"}`);
    } else out.push(`search ${v} -> ${refContains(root, v)}`);
  }
  out.push(`sorted: [${refSorted(root).join(", ")}]`);
  return { out, root, count: refSorted(root).length };
}

export function trace(cmds: Cmd[]): Step[] {
  const t = new TreeTracer("inorder");
  let seq = 0;
  t.emit({ line: "root", tag: "CONCEPT", say: "root is null: the tree is empty. A binary SEARCH tree keeps every smaller value in a node's left subtree and every larger value in its right subtree." });
  t.emit({ line: "cmds", tag: "CONCEPT", say: `main creates ${cmds.length} command${cmds.length === 1 ? "" : "s"}: insert adds a number, search looks for one.` });

  const path = (cur: string) => {
    t.clearStates();
    let id: string | null = t.root;
    while (id !== null) {
      t.edge(id, "active");
      if (id === cur) break;
      id = (t.node(id).value as number) > (t.node(cur).value as number) ? t.left(id) : t.right(id);
    }
    t.state(cur, "active");
    t.tag("cur", cur);
    t.vars.cur = t.node(cur).value;
  };

  drive(t, cmds, ["insert", "search"], { for: "for", split: "split", test: (n) => `if_${n}`, reset: () => (t.clearStates(), t.tag("cur", null), delete t.vars.cur, delete t.vars.v) }, (c) => {
    const v = c.args[0];
    const base = t.loops.slice();
    t.vars.v = v;
    if (c.name === "insert") {
      t.emit({ line: "do_insert", tag: "CONCEPT", say: `insert(${v}) puts ${v} where a search for ${v} would look for it.` });
      let added = false;
      const finish = (newId: string, parent: string | null, side: 0 | 1, setLine: string, retLine: string) => {
        t.add(newId, v, parent ? { parent, side, state: "done" } : { state: "done" });
        if (!parent) t.root = newId;
        t.edge(newId, "done");
        t.emit({ line: setLine, tag: "UPDATE", say: parent ? `A new Node(${v}) becomes the ${side === 0 ? "left" : "right"} child of ${t.node(parent).value}: the empty place where a search for ${v} ends.` : `The tree was empty, so the new node ${v} becomes the root.`, ops: [{ t: "highlight", target: { id: newId } }] });
        t.loops = base;
        t.emit({ line: retLine, tag: "RESULT", say: "return true: the number was added." });
        added = true;
      };
      t.emit({ line: "i_ifroot", tag: "COMPARE", say: t.root === null ? "root == null → true: the tree is empty." : "root == null → false: there is already a root, so walk down from it." });
      if (t.root === null) {
        finish(`b${seq++}`, null, 0, "i_root", "i_retroot");
      } else {
        t.emit({ line: "i_cur", tag: "UPDATE", say: `cur = root: start the walk at the top (${t.node(t.root).value}).` });
        let cur = t.root;
        let depth = 0;
        while (!added) {
          depth++;
          path(cur);
          t.loops = [...base, { id: "while-true", label: "while (true)", iteration: depth, vars: { cur: t.node(cur).value }, finished: false }];
          t.emit({ line: "i_while", tag: "LOOP", say: `Level ${depth} of the walk: cur is ${t.node(cur).value}.` });
          const cv = t.node(cur).value as number;
          const less = v < cv;
          t.emit({ line: "i_lt", tag: "COMPARE", say: `v < cur.val → ${v} < ${cv} is ${less}.${less ? " Smaller values belong in the left subtree." : ""}`, ops: [{ t: "compare", a: { id: cur }, b: { id: cur }, result: less, text: `${v} < ${cv} → ${less}` }] });
          if (less || v > cv) {
            const side = less ? 0 : 1;
            const word = less ? "left" : "right";
            if (!less) t.emit({ line: "i_gt", tag: "COMPARE", say: `v > cur.val → ${v} > ${cv} is true. Larger values belong in the right subtree.`, ops: [{ t: "compare", a: { id: cur }, b: { id: cur }, result: true, text: `${v} > ${cv} → true` }] });
            const kid = t.node(cur).kids[side] ?? null;
            t.emit({ line: less ? "i_lnull" : "i_rnull", tag: "COMPARE", say: kid === null ? `cur.${word} == null → true: there is no ${word} child, so this is the free spot.` : `cur.${word} == null → false: ${t.node(kid).value} is already there, so keep going down.` });
            if (kid === null) {
              finish(`b${seq++}`, cur, side, less ? "i_setl" : "i_setr", less ? "i_retl" : "i_retr");
            } else {
              cur = kid;
              t.emit({ line: less ? "i_goleft" : "i_goright", tag: "UPDATE", say: `cur = cur.${word}: move down to ${t.node(cur).value}.` });
            }
          } else {
            t.emit({ line: "i_gt", tag: "COMPARE", say: `v > cur.val → ${v} > ${cv} is false.`, ops: [{ t: "compare", a: { id: cur }, b: { id: cur }, result: false, text: `${v} > ${cv} → false` }] });
            t.emit({ line: "i_else", tag: "NOTICE", say: `Neither smaller nor larger, so ${v} equals ${cv}: it is already in the tree.` });
            t.loops = base;
            t.emit({ line: "i_dup", tag: "RESULT", say: "return false: a BST stores each value once, so nothing changes." });
            break;
          }
        }
      }
      t.emit({ line: "do_insert", tag: "RESULT", say: `println prints “insert ${v} -> ${added ? "added" : "duplicate"}”.`, output: [`insert ${v} -> ${added ? "added" : "duplicate"}`] });
    } else {
      t.emit({ line: "do_search", tag: "CONCEPT", say: `search(${v}) follows the same walk an insert would, but only looks.` });
      let found = false;
      let cur: string | null = t.root;
      t.emit({ line: "s_cur", tag: "UPDATE", say: cur ? `cur = root (${t.node(cur).value}).` : "cur = root, which is null: the tree is empty." });
      let round = 0;
      for (;;) {
        const go = cur !== null;
        t.loops = [...base, { id: "while-cur", label: "while cur != null", iteration: go ? round + 1 : round, total: MAX_NODES, totalIsMax: true, vars: { cur: cur ? t.node(cur).value : "null" }, finished: !go }];
        if (cur) path(cur);
        t.emit({ line: "s_while", tag: "COMPARE", say: go ? `cur != null → true: cur is ${t.node(cur!).value}.` : "cur is null: we fell off the tree without finding the number." });
        if (!cur) break;
        const cv = t.node(cur).value as number;
        const hit = v === cv;
        t.emit({ line: "s_if", tag: "COMPARE", say: `v == cur.val → ${v} == ${cv} is ${hit}.`, ops: [{ t: "compare", a: { id: cur }, b: { id: cur }, result: hit, text: `${v} = ${cv} → ${hit}` }] });
        if (hit) {
          t.state(cur, "done");
          found = true;
          t.loops = base;
          t.emit({ line: "s_true", tag: "RESULT", say: `Found ${v}! search returns true.` });
          break;
        }
        const next: string | null = v < cv ? t.left(cur) : t.right(cur);
        t.edge(cur, "active");
        cur = next;
        t.emit({ line: "s_go", tag: "UPDATE", say: `${v} is ${v < cv ? "smaller" : "larger"} than ${cv}, so go ${v < cv ? "left" : "right"}: cur = ${cur ? t.node(cur).value : "null"}. One comparison halves the search (in a balanced tree).` });
        round++;
      }
      t.loops = base;
      if (!found) t.emit({ line: "s_false", tag: "RESULT", say: `${v} is not in the tree, so search returns false.` });
      t.emit({ line: "do_search", tag: "RESULT", say: `println prints “search ${v} -> ${found}”.`, output: [`search ${v} -> ${found}`] });
    }
  });
  t.clearStates();
  t.tag("cur", null);
  delete t.vars.cur;
  delete t.vars.v;
  t.emit({ line: "sorted", tag: "CONCEPT", say: "sorted is an empty list. We will fill it by walking the tree inorder." });
  numberInorder(t);
  const sorted = t.inorder();
  t.emit({ line: "sortcall", tag: "NOTICE", say: "inorder(root, sorted) visits left, node, right. The numbers on the nodes show the visit order: it runs through the values from smallest to largest. (The walk itself is the one from the Tree Traversals lesson.)" });
  const text = `sorted: [${sorted.join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${text}”. A BST read inorder is always sorted.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<Cmd[]> {
  const r = parseCommands(raw, { insert: 1, search: 1 }, { maxLen: 10, example: "insert 50, insert 30, search 30", lo: 0, hi: 99 });
  if (!r.ok) return r;
  if (reference(r.value).count > MAX_NODES) return { ok: false, error: `The tree would hold more than ${MAX_NODES} nodes. Use fewer different inserts.` };
  return r;
}

export const bst: Lesson<Cmd[]> = {
  slug: "binary-search-tree",
  title: "Binary Search Tree",
  category: "Trees",
  difficulty: "Medium",
  intro:
    "A binary search tree (BST) keeps its values ordered: everything in a node's left subtree is smaller, everything in its right subtree is larger. Searching and inserting both start at the root and go left or right at every node, discarding half of the remaining tree each time (when the tree is balanced).",
  notice:
    "Insert and search follow the same path; insert just attaches a new leaf where the search would have ended. The highlighted edges show the path taken. The shape of the tree depends on the ORDER of the inserts: try inserting 10, 20, 30, 40 in order and see the tree degenerate into a list.",
  complexity: {
    time: "O(h) per operation",
    space: "O(n)",
    why: "Each step goes one level down, so an operation costs the height h of the tree. A balanced tree has h ≈ log₂ n, but inserting sorted data makes h = n and every operation O(n); AVL trees (a later lesson) prevent that.",
  },
  java,
  pseudocode,
  defaultInput: "insert 50, insert 30, insert 70, insert 20, insert 40, insert 60, search 40, search 65, insert 30",
  inputHint: "commands: insert 50, search 30",
  presets: [
    { label: "Build and search", input: "insert 50, insert 30, insert 70, insert 20, insert 40, insert 60, search 40, search 65, insert 30" },
    { label: "Sorted inserts (a list!)", input: "insert 10, insert 20, insert 30, insert 40, insert 50, search 50" },
    { label: "Zig-zag", input: "insert 50, insert 20, insert 40, insert 30, search 30, search 35" },
    { label: "Search empty tree", input: "search 5, insert 5, search 5" },
  ],
  parseInput: parse,
  trace,
};

export default bst;
