import { TreeTracer } from "../engine/treeTracer";
import type { CodeLines, Lesson, ParseResult, Step, Strip } from "../engine/types";
import { Frames, buildAll, levelText, parseLevel, refInorder, refLevelOrder, refPostorder, refPreorder, type Level } from "./treeKit";

export type Mode = "inorder" | "preorder" | "postorder" | "levelorder";
export type TravInput = { a: Level; mode: Mode };
const MODES: Mode[] = ["inorder", "preorder", "postorder", "levelorder"];

const java: CodeLines = [
  ["import", "import java.util.ArrayDeque;"],
  ["import2", "import java.util.ArrayList;"],
  ["import3", "import java.util.List;"],
  ["import4", "import java.util.Queue;"],
  ["blank0", ""],
  ["class", "public class Traversals {"],
  ["node", "    static class Node {"],
  ["node1", "        int val;"],
  ["node2", "        Node left, right;"],
  ["node3", "        Node(int val) { this.val = val; }"],
  ["node4", "    }"],
  ["blank1", ""],
  ["bsig", "    static Node build(Integer[] a, int i) {"],
  ["b1", "        if (i >= a.length || a[i] == null) return null;"],
  ["b2", "        Node node = new Node(a[i]);"],
  ["b3", "        node.left = build(a, 2 * i + 1);"],
  ["b4", "        node.right = build(a, 2 * i + 2);"],
  ["b5", "        return node;"],
  ["bend", "    }"],
  ["blank2", ""],
  ["out", "    static List<Integer> out = new ArrayList<>();"],
  ["blank3", ""],
  ["in_sig", "    static void inorder(Node n) {"],
  ["in_if", "        if (n == null) return;"],
  ["in_left", "        inorder(n.left);"],
  ["in_add", "        out.add(n.val);"],
  ["in_right", "        inorder(n.right);"],
  ["in_end", "    }"],
  ["blank4", ""],
  ["pre_sig", "    static void preorder(Node n) {"],
  ["pre_if", "        if (n == null) return;"],
  ["pre_add", "        out.add(n.val);"],
  ["pre_left", "        preorder(n.left);"],
  ["pre_right", "        preorder(n.right);"],
  ["pre_end", "    }"],
  ["blank5", ""],
  ["post_sig", "    static void postorder(Node n) {"],
  ["post_if", "        if (n == null) return;"],
  ["post_left", "        postorder(n.left);"],
  ["post_right", "        postorder(n.right);"],
  ["post_add", "        out.add(n.val);"],
  ["post_end", "    }"],
  ["blank6", ""],
  ["lv_sig", "    static void levelOrder(Node root) {"],
  ["lv_q", "        Queue<Node> q = new ArrayDeque<>();"],
  ["lv_add0", "        q.add(root);"],
  ["lv_while", "        while (!q.isEmpty()) {"],
  ["lv_poll", "            Node n = q.poll();"],
  ["lv_out", "            out.add(n.val);"],
  ["lv_ifl", "            if (n.left != null) q.add(n.left);"],
  ["lv_ifr", "            if (n.right != null) q.add(n.right);"],
  ["lv_endw", "        }"],
  ["lv_end", "    }"],
  ["blank7", ""],
  ["main", "    public static void main(String[] args) {"],
  ["arr", "        Integer[] a = {1, 2, 3, 4, 5, null, 6}; // the input box replaces these values"],
  ["m_build", "        Node root = build(a, 0);"],
  ["mode", "        String mode = \"inorder\"; // the input box replaces this"],
  ["m_if_in", "        if (mode.equals(\"inorder\")) {"],
  ["m_call_in", "            inorder(root);"],
  ["m_if_pre", "        } else if (mode.equals(\"preorder\")) {"],
  ["m_call_pre", "            preorder(root);"],
  ["m_if_post", "        } else if (mode.equals(\"postorder\")) {"],
  ["m_call_post", "            postorder(root);"],
  ["m_else", "        } else {"],
  ["m_call_lv", "            levelOrder(root);"],
  ["m_endif", "        }"],
  ["print", "        System.out.println(mode + \": \" + out);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["out", "CREATE an empty list out"],
  ["in_sig", "FUNCTION inorder(n)"],
  ["in_if", "  IF n is null THEN STOP"],
  ["in_left", "  VISIT the left subtree"],
  ["in_add", "  ADD n's value to out"],
  ["in_right", "  VISIT the right subtree"],
  ["pre_sig", "FUNCTION preorder(n)"],
  ["pre_if", "  IF n is null THEN STOP"],
  ["pre_add", "  ADD n's value to out"],
  ["pre_left", "  VISIT the left subtree"],
  ["pre_right", "  VISIT the right subtree"],
  ["post_sig", "FUNCTION postorder(n)"],
  ["post_if", "  IF n is null THEN STOP"],
  ["post_left", "  VISIT the left subtree"],
  ["post_right", "  VISIT the right subtree"],
  ["post_add", "  ADD n's value to out"],
  ["lv_sig", "FUNCTION levelOrder(root)"],
  ["lv_q", "  CREATE an empty queue q"],
  ["lv_add0", "  ADD root to q"],
  ["lv_while", "  REPEAT WHILE q is not empty"],
  ["lv_poll", "    TAKE the front node n out of q"],
  ["lv_out", "    ADD n's value to out"],
  ["lv_ifl", "    IF n has a left child THEN ADD it to q"],
  ["lv_ifr", "    IF n has a right child THEN ADD it to q"],
  ["main", "MAIN"],
  ["arr", "  SET a TO the input (level order, null = no node)"],
  ["m_build", "  SET root TO the tree built from a"],
  ["mode", "  SET mode TO the chosen traversal"],
  ["m_if_in", "  IF mode is inorder THEN"],
  ["m_call_in", "    CALL inorder(root)"],
  ["m_if_pre", "  ELSE IF mode is preorder THEN"],
  ["m_call_pre", "    CALL preorder(root)"],
  ["m_if_post", "  ELSE IF mode is postorder THEN"],
  ["m_call_post", "    CALL postorder(root)"],
  ["m_else", "  ELSE"],
  ["m_call_lv", "    CALL levelOrder(root)"],
  ["print", "  PRINT the mode and out"],
];

export function reference({ a, mode }: TravInput): { out: string[]; order: number[] } {
  const order = mode === "inorder" ? refInorder(a) : mode === "preorder" ? refPreorder(a) : mode === "postorder" ? refPostorder(a) : refLevelOrder(a);
  return { out: [`${mode}: [${order.join(", ")}]`], order };
}

const WHEN: Record<Exclude<Mode, "levelorder">, string> = {
  inorder: "LEFT subtree, then the node itself, then the RIGHT subtree",
  preorder: "the node itself FIRST, then the left subtree, then the right subtree",
  postorder: "LEFT subtree, then RIGHT subtree, and the node itself LAST",
};

export function trace({ a, mode }: TravInput): Step[] {
  const t = new TreeTracer("inorder");
  const F = new Frames();
  const outList: number[] = [];
  const outStrip: Strip = { label: "out", cells: [], pointers: {} };
  const qStrip: Strip = { label: "queue", cells: [], pointers: {} };
  t.strips = mode === "levelorder" ? [qStrip, outStrip] : [outStrip];
  t.emit({ line: "arr", tag: "CONCEPT", say: `main creates the array [${levelText(a)}] that describes the tree (null = no node).` });
  buildAll(t, a);
  t.emit({ line: "m_build", tag: "CONCEPT", say: "build(a, 0) links the nodes into a tree (see the Binary Tree lesson for how). The root is at the top; every node has a left and a right side." });
  t.emit({ line: "mode", tag: "CONCEPT", say: `We will walk the tree in ${mode} order. A traversal is a rule for visiting every node exactly once; the visit order is shown as numbers on the nodes and as the list out below.` });
  const chain: [Mode, string][] = [["inorder", "in"], ["preorder", "pre"], ["postorder", "post"]];
  for (const [m, key] of chain) {
    const hit = m === mode;
    t.emit({ line: `m_if_${key}`, tag: "COMPARE", say: `mode.equals("${m}") → ${hit}.${hit ? "" : ` The mode is “${mode}”, so try the next test.`}` });
    if (hit) break;
  }
  if (mode === "levelorder") t.emit({ line: "m_else", tag: "NOTICE", say: "No other test matched, so the else branch runs: level-order uses a queue instead of recursion." });

  const focus = (id: string | null) => {
    for (const n of t.nodes) if (n.state === "active") delete n.state;
    t.tag("n", id);
    if (id && !t.node(id).order) t.state(id, "active");
  };
  const visit = (id: string, line: string, say: string) => {
    const n = t.node(id);
    outList.push(n.value as number);
    n.order = outList.length;
    n.state = "done";
    outStrip.cells.push({ value: n.value, state: "done" });
    t.emit({ line, tag: "UPDATE", say, ops: [{ t: "visit", target: { id } }] });
  };

  if (mode !== "levelorder") {
    const p = mode === "inorder" ? "in" : mode === "preorder" ? "pre" : "post";
    t.emit({ line: `m_call_${p}`, tag: "CONCEPT", say: `${mode}(root) starts at the root. Rule: ${WHEN[mode]}.` });
    const walk = (id: string | null): void => {
      F.push(`${mode}(${id ? t.node(id).value : "null"})`, { n: id ? t.node(id).value : "null" });
      F.apply(t);
      focus(id);
      if (id) t.edge(id, "active");
      t.emit({ line: `${p}_if`, tag: "COMPARE", say: id === null ? "n == null → true: there is no node here, so return at once." : `n == null → false: node ${t.node(id).value} exists, carry on.` });
      if (id === null) {
        F.pop();
        return;
      }
      const n = t.node(id);
      const sub = (side: 0 | 1) => {
        const kid = n.kids[side] ?? null;
        const word = side === 0 ? "left" : "right";
        t.emit({ line: `${p}_${word}`, tag: "CONCEPT", say: kid === null ? `${mode}(n.${word}): node ${n.value} has no ${word} child, so this call will return immediately.` : `${mode}(n.${word}): go down into the ${word} subtree of ${n.value}, whose root is ${t.node(kid).value}.` });
        walk(kid);
        F.apply(t);
        focus(id);
      };
      const here = () => visit(id, `${p}_add`, `out.add(${n.value}): node ${n.value} is visited now (visit number ${outList.length + 1}). The list out grows to [${[...outList, n.value].join(", ")}].`);
      if (mode === "inorder") (sub(0), here(), sub(1));
      else if (mode === "preorder") (here(), sub(0), sub(1));
      else (sub(0), sub(1), here());
      t.edge(id, "done");
      F.pop();
    };
    walk(t.root);
    F.apply(t);
    t.loops = [];
  } else {
    t.emit({ line: "m_call_lv", tag: "CONCEPT", say: "levelOrder(root) visits the tree level by level, top to bottom and left to right, using a queue." });
    const q: string[] = [];
    const syncQ = () => {
      qStrip.cells = q.map((id) => ({ value: t.node(id).value }));
      t.vars.q = `[${q.map((id) => t.node(id).value).join(", ")}]`;
    };
    syncQ();
    t.emit({ line: "lv_q", tag: "CONCEPT", say: "q is an empty queue: nodes wait here in the order they were discovered (first in, first out)." });
    q.push(t.root!);
    syncQ();
    t.state(t.root!, "ruled");
    t.emit({ line: "lv_add0", tag: "UPDATE", say: `q.add(root): the root ${t.node(t.root!).value} waits in the queue.` });
    const total = t.nodes.length;
    let round = 0;
    for (;;) {
      const go = q.length > 0;
      t.loops = [{ id: "while-q", label: "while !q.isEmpty()", iteration: go ? round + 1 : round, total, vars: { size: q.length }, finished: !go }];
      t.emit({ line: "lv_while", tag: "COMPARE", say: go ? `q.isEmpty() is false: ${q.length} node${q.length === 1 ? " is" : "s are"} waiting.` : "q.isEmpty() is true: nothing is left to visit, the loop ends." });
      if (!go) break;
      const id = q.shift()!;
      syncQ();
      t.tag("n", id);
      t.vars.n = t.node(id).value;
      for (const x of t.nodes) if (x.state === "active") delete x.state;
      t.state(id, "active");
      t.emit({ line: "lv_poll", tag: "UPDATE", say: `q.poll() takes the node that has waited longest: n = ${t.node(id).value}.` });
      visit(id, "lv_out", `out.add(${t.node(id).value}): visit number ${outList.length + 1}. Nodes are visited in exactly the order they were queued.`);
      const n = t.node(id);
      for (const [side, line, word] of [[0, "lv_ifl", "left"], [1, "lv_ifr", "right"]] as const) {
        const kid = n.kids[side] ?? null;
        if (kid === null) {
          t.emit({ line, tag: "COMPARE", say: `n.${word} != null → false: node ${n.value} has no ${word} child.` });
        } else {
          q.push(kid);
          t.state(kid, "ruled");
          syncQ();
          t.edge(kid, "active");
          t.emit({ line, tag: "UPDATE", say: `n.${word} != null → true: the ${word} child ${t.node(kid).value} joins the back of the queue.` });
        }
      }
      round++;
    }
    t.loops = [];
    delete t.vars.n;
    delete t.vars.q;
    t.tag("n", null);
  }
  t.clearStates();
  for (const n of t.nodes) n.state = "done";
  t.tag("n", null);
  const text = `${mode}: [${outList.join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `println prints “${text}”. ${mode === "inorder" ? "For a binary SEARCH tree, inorder gives the values in sorted order." : mode === "preorder" ? "Preorder lists a parent before its children, handy for copying a tree." : mode === "postorder" ? "Postorder lists children before their parent, handy for deleting a tree." : "Level order reads the tree like a page of text, row by row."}`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<TravInput> {
  const parts = raw.split("|");
  if (parts.length !== 2 || parts[1].trim() === "") return { ok: false, error: `Type the tree, then “|”, then the traversal (${MODES.join(", ")}). Example: 1, 2, 3, 4, 5 | inorder` };
  const tree = parseLevel(parts[0], { maxNodes: 9 });
  if (!tree.ok) return tree;
  const mode = parts[1].trim().toLowerCase().replace(/[-_ ]/g, "") as Mode;
  if (!MODES.includes(mode)) return { ok: false, error: `“${parts[1].trim()}” is not a traversal. Choose one of: ${MODES.join(", ")}.` };
  return { ok: true, value: { a: tree.value, mode } };
}

export const traversals: Lesson<TravInput> = {
  slug: "tree-traversals",
  title: "Tree Traversals",
  category: "Trees",
  difficulty: "Medium",
  intro:
    "A traversal visits every node of a tree exactly once. There are four classic orders. Inorder (left, node, right), preorder (node, left, right) and postorder (left, right, node) are depth-first and use recursion. Level order is breadth-first and uses a queue. Pick the order in the input box (inorder, preorder, postorder or levelorder) and watch the output list build up.",
  notice:
    "All three depth-first orders run the SAME recursion; the only difference is on which line out.add happens: before, between or after the two recursive calls. Notice the call stack, and how a node is only left after both subtrees are finished. Level order has no recursion: a queue hands the nodes out in the order they were found.",
  complexity: {
    time: "O(n)",
    space: "O(h)",
    why: "Every node is visited once, so the time is O(n). Depth-first recursion keeps one call per level of the tree, O(h) space (up to n for a degenerate tree); level order keeps up to a whole level in its queue, O(w) with w the widest level.",
  },
  java,
  pseudocode,
  defaultInput: "1, 2, 3, 4, 5, null, 6 | inorder",
  inputHint: "tree | order, e.g. 1, 2, 3, 4, 5, null, 6 | inorder",
  presets: [
    { label: "Inorder", input: "1, 2, 3, 4, 5, null, 6 | inorder" },
    { label: "Preorder", input: "1, 2, 3, 4, 5, null, 6 | preorder" },
    { label: "Postorder", input: "1, 2, 3, 4, 5, null, 6 | postorder" },
    { label: "Level order", input: "1, 2, 3, 4, 5, null, 6 | levelorder" },
  ],
  parseInput: parse,
  trace,
};

export default traversals;
