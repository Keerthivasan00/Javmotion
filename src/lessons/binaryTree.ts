import { TreeTracer } from "../engine/treeTracer";
import type { CodeLines, Lesson, Step } from "../engine/types";
import { Frames, buildAll, levelText, parseLevel, refHeight, type Level } from "./treeKit";

const java: CodeLines = [
  ["class", "public class BinaryTreeDemo {"],
  ["node", "    static class Node {"],
  ["node1", "        int val;"],
  ["node2", "        Node left, right;"],
  ["node3", "        Node(int val) { this.val = val; }"],
  ["node4", "    }"],
  ["blank0", ""],
  ["bsig", "    static Node build(Integer[] a, int i) {"],
  ["b_if", "        if (i >= a.length || a[i] == null) {"],
  ["b_null", "            return null;"],
  ["b_endif", "        }"],
  ["b_new", "        Node node = new Node(a[i]);"],
  ["b_left", "        node.left = build(a, 2 * i + 1);"],
  ["b_right", "        node.right = build(a, 2 * i + 2);"],
  ["b_ret", "        return node;"],
  ["bend", "    }"],
  ["blank1", ""],
  ["hsig", "    static int height(Node node) {"],
  ["h_if", "        if (node == null) {"],
  ["h_zero", "            return 0;"],
  ["h_endif", "        }"],
  ["h_l", "        int l = height(node.left);"],
  ["h_r", "        int r = height(node.right);"],
  ["h_ret", "        return 1 + Math.max(l, r);"],
  ["hend", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        Integer[] a = {1, 2, 3, 4, 5, null, 6}; // the input box replaces these values"],
  ["m_build", "        Node root = build(a, 0);"],
  ["m_height", "        System.out.println(\"height = \" + height(root));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["bsig", "FUNCTION build(a, i)"],
  ["b_if", "  IF position i is outside the array or empty THEN"],
  ["b_null", "    RETURN null (no node here)"],
  ["b_new", "  CREATE a node holding a[i]"],
  ["b_left", "  BUILD its left child from position 2i + 1"],
  ["b_right", "  BUILD its right child from position 2i + 2"],
  ["b_ret", "  RETURN the node"],
  ["hsig", "FUNCTION height(node)"],
  ["h_if", "  IF node is null THEN"],
  ["h_zero", "    RETURN 0"],
  ["h_l", "  SET l TO the height of the left subtree"],
  ["h_r", "  SET r TO the height of the right subtree"],
  ["h_ret", "  RETURN 1 + the larger of l and r"],
  ["main", "MAIN"],
  ["arr", "  SET a TO the input (level order, null = no node)"],
  ["m_build", "  SET root TO build(a, 0)"],
  ["m_height", "  PRINT the height of the tree"],
];

export function reference(a: Level): { out: string[] } {
  return { out: [`height = ${refHeight(a)}`] };
}

export function trace(a: Level): Step[] {
  const t = new TreeTracer("inorder");
  const F = new Frames();
  const count = a.filter((v) => v !== null).length;
  t.emit({ line: "arr", tag: "CONCEPT", say: `main creates the array [${levelText(a)}]. Position k holds a node whose children sit at positions 2k+1 (left) and 2k+2 (right); null means “no node here”.` });
  t.emit({ line: "m_build", tag: "CONCEPT", say: `build(a, 0) turns the array into ${count} linked Node objects. The recursion creates the root first, then its whole left subtree, then its right subtree.` });

  const focus = (id: string | null) => {
    for (const n of t.nodes) if (n.state === "active") delete n.state;
    t.tag("node", id);
    if (id) t.state(id, "active");
  };

  const build = (i: number, parent: string | null, side: 0 | 1): void => {
    F.push(`build(${i})`, { i });
    F.apply(t);
    const empty = i >= a.length || a[i] === null;
    const why = i >= a.length ? `position ${i} is past the end of the array (a.length = ${a.length})` : a[i] === null ? `a[${i}] is null` : `a[${i}] = ${a[i]} is a real value`;
    t.emit({ line: "b_if", tag: "COMPARE", say: `i >= a.length || a[i] == null → ${empty}: ${why}.${empty ? "" : " Go on and create a node."}` });
    if (empty) {
      t.emit({ line: "b_null", tag: "RESULT", say: `Nothing to build here, so build returns null: the parent will have no ${side === 0 ? "left" : "right"} child.` });
      F.pop();
      return;
    }
    const id = `n${i}`;
    t.add(id, a[i]!);
    if (parent) t.kid(parent, side, id);
    else t.root = id;
    F.set("node", a[i]!);
    F.apply(t);
    focus(id);
    t.emit({ line: "b_new", tag: "UPDATE", say: `new Node(${a[i]}) creates a node with value ${a[i]}. ${parent ? `It is drawn as the ${side === 0 ? "left" : "right"} child of ${t.node(parent).value}; the parent links it for real when this call returns.` : "It will be the root of the tree."}` });
    t.emit({ line: "b_left", tag: "CONCEPT", say: `node.left = build(a, ${2 * i + 1}): the left subtree is built first, starting at position ${2 * i + 1}.` });
    build(2 * i + 1, id, 0);
    F.apply(t);
    focus(id);
    t.emit({ line: "b_right", tag: "CONCEPT", say: `The left subtree is done. node.right = build(a, ${2 * i + 2}): now the right subtree, starting at position ${2 * i + 2}.` });
    build(2 * i + 2, id, 1);
    F.apply(t);
    focus(id);
    t.emit({ line: "b_ret", tag: "RESULT", say: `Both children are linked, so build returns node ${a[i]} to its caller.` });
    F.pop();
  };
  build(0, null, 0);
  F.apply(t);
  focus(null);
  t.clearStates();
  t.vars.root = a[0]!;
  t.emit({ line: "m_build", tag: "RESULT", say: `build is finished: root points at node ${a[0]}, and every node can be reached from it. A node with no children is a leaf; the root has no parent.` });

  const height = (id: string | null): number => {
    F.push(`height(${id ? t.node(id).value : "null"})`, { node: id ? t.node(id).value : "null" });
    F.apply(t);
    focus(id);
    t.emit({ line: "h_if", tag: "COMPARE", say: id === null ? "node == null → true: an empty subtree." : `node == null → false: node ${t.node(id).value} exists.` });
    if (id === null) {
      t.emit({ line: "h_zero", tag: "RESULT", say: "An empty subtree has height 0, so return 0." });
      F.pop();
      return 0;
    }
    const n = t.node(id);
    t.emit({ line: "h_l", tag: "CONCEPT", say: `l = height(node.left): ask the left subtree of ${n.value} how tall it is.` });
    const l = height(n.kids[0] ?? null);
    F.set("l", l);
    F.apply(t);
    focus(id);
    t.emit({ line: "h_r", tag: "CONCEPT", say: `l = ${l}. Now r = height(node.right): the right subtree of ${n.value}.` });
    const r = height(n.kids[1] ?? null);
    F.set("r", r);
    F.apply(t);
    focus(id);
    const h = 1 + Math.max(l, r);
    n.sub = `h=${h}`;
    n.state = "done";
    t.emit({ line: "h_ret", tag: "RESULT", say: `r = ${r}. Height of node ${n.value} = 1 + max(${l}, ${r}) = ${h}: the tallest side plus this node itself.` });
    F.pop();
    return h;
  };
  t.emit({ line: "m_height", tag: "CONCEPT", say: "height(root) counts the levels of the tree. Each node asks its two children, takes the larger answer and adds 1." });
  const h = height(t.root);
  F.apply(t);
  t.loops = [];
  delete t.vars.node;
  t.tag("node", null);
  t.emit({ line: "m_height", tag: "RESULT", say: `The root's height is ${h}: the longest path from the root down to a leaf has ${h} node${h === 1 ? "" : "s"}. println prints “height = ${h}”.`, output: [`height = ${h}`] });
  return t.steps;
}

export const binaryTree: Lesson<Level> = {
  slug: "binary-tree",
  title: "Binary Tree",
  category: "Trees",
  difficulty: "Easy",
  intro:
    "A binary tree is a set of nodes where each node has at most two children, called left and right. The top node is the root; a node without children is a leaf. Here the tree is written as an array (level by level, null = missing node), built with recursion, and then measured: its height is the number of nodes on the longest path from the root down to a leaf.",
  notice:
    "Almost everything about trees is recursive: a tree is a root plus a left tree plus a right tree. Both build and height ask ONE question of each child and combine the answers. Watch the call stack above the tree and the h= labels that appear from the leaves upwards.",
  complexity: {
    time: "O(n)",
    space: "O(h)",
    why: "build and height each visit every node exactly once, so they take O(n) time. The recursion goes as deep as the tree is tall, so the call stack uses O(h) space (h = n for a tree shaped like a list, about log n for a balanced one).",
  },
  java,
  pseudocode,
  defaultInput: "1, 2, 3, 4, 5, null, 6",
  inputHint: "level order, null for a gap: 1, 2, 3, 4, 5, null, 6",
  presets: [
    { label: "Small tree", input: "1, 2, 3, 4, 5, null, 6" },
    { label: "Perfect tree", input: "8, 4, 12, 2, 6, 10, 14" },
    { label: "Lopsided", input: "1, 2, null, 3, null, null, null, 4" },
    { label: "Single node", input: "7" },
  ],
  parseInput: (raw) => parseLevel(raw, { maxNodes: 9 }),
  trace,
};

void buildAll;
export default binaryTree;
