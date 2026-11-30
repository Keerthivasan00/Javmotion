import { TreeTracer } from "../engine/treeTracer";
import { parseIntList } from "../engine/parse";
import type { CodeLines, Lesson, ParseResult, Step } from "../engine/types";
import { Frames } from "./treeKit";

const MAX_INSERTS = 8;

const java: CodeLines = [
  ["class", "public class AvlDemo {"],
  ["node", "    static class Node {"],
  ["node1", "        int val, h = 1; // h = height of the subtree"],
  ["node2", "        Node left, right;"],
  ["node3", "        Node(int val) { this.val = val; }"],
  ["node4", "    }"],
  ["blank0", ""],
  ["hsig", "    static int height(Node n) {"],
  ["h1", "        return n == null ? 0 : n.h;"],
  ["hend", "    }"],
  ["blank1", ""],
  ["rrsig", "    static Node rotateRight(Node y) {"],
  ["rr_x", "        Node x = y.left;"],
  ["rr_t", "        Node t2 = x.right;"],
  ["rr_xr", "        x.right = y;"],
  ["rr_yl", "        y.left = t2;"],
  ["rr_hy", "        y.h = 1 + Math.max(height(y.left), height(y.right));"],
  ["rr_hx", "        x.h = 1 + Math.max(height(x.left), height(x.right));"],
  ["rr_ret", "        return x;"],
  ["rrend", "    }"],
  ["blank2", ""],
  ["rlsig", "    static Node rotateLeft(Node x) {"],
  ["rl_y", "        Node y = x.right;"],
  ["rl_t", "        Node t2 = y.left;"],
  ["rl_yl", "        y.left = x;"],
  ["rl_xr", "        x.right = t2;"],
  ["rl_hx", "        x.h = 1 + Math.max(height(x.left), height(x.right));"],
  ["rl_hy", "        y.h = 1 + Math.max(height(y.left), height(y.right));"],
  ["rl_ret", "        return y;"],
  ["rlend", "    }"],
  ["blank3", ""],
  ["isig", "    static Node insert(Node n, int v) {"],
  ["ai_null", "        if (n == null) {"],
  ["ai_new", "            return new Node(v);"],
  ["ai_endnull", "        }"],
  ["ai_lt", "        if (v < n.val) {"],
  ["ai_left", "            n.left = insert(n.left, v);"],
  ["ai_gt", "        } else if (v > n.val) {"],
  ["ai_right", "            n.right = insert(n.right, v);"],
  ["ai_else", "        } else {"],
  ["ai_dup", "            return n;"],
  ["ai_endelse", "        }"],
  ["ai_h", "        n.h = 1 + Math.max(height(n.left), height(n.right));"],
  ["ai_b", "        int b = height(n.left) - height(n.right);"],
  ["ai_c1", "        if (b > 1) {"],
  ["ai_in1", "            if (height(n.left.left) < height(n.left.right)) {"],
  ["ai_lr", "                n.left = rotateLeft(n.left);"],
  ["ai_endin1", "            }"],
  ["ai_rr", "            return rotateRight(n);"],
  ["ai_endc1", "        }"],
  ["ai_c2", "        if (b < -1) {"],
  ["ai_in2", "            if (height(n.right.right) < height(n.right.left)) {"],
  ["ai_rl", "                n.right = rotateRight(n.right);"],
  ["ai_endin2", "            }"],
  ["ai_ll", "            return rotateLeft(n);"],
  ["ai_endc2", "        }"],
  ["ai_ret", "        return n;"],
  ["iend", "    }"],
  ["blank4", ""],
  ["main", "    public static void main(String[] args) {"],
  ["vals", "        int[] vals = {10, 20, 30, 40, 50, 25}; // the input box replaces these values"],
  ["m_root", "        Node root = null;"],
  ["for", "        for (int v : vals) {"],
  ["m_ins", "            root = insert(root, v);"],
  ["m_print", "            System.out.println(\"insert \" + v + \": root = \" + root.val);"],
  ["endfor", "        }"],
  ["m_h", "        System.out.println(\"height = \" + height(root));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["hsig", "FUNCTION height(n)"],
  ["h1", "  RETURN 0 for null, otherwise the stored height n.h"],
  ["rrsig", "FUNCTION rotateRight(y)"],
  ["rr_x", "  LET x BE the left child of y"],
  ["rr_t", "  LET t2 BE the right child of x"],
  ["rr_xr", "  MAKE y the right child of x"],
  ["rr_yl", "  MAKE t2 the left child of y"],
  ["rr_hy", "  UPDATE the height of y"],
  ["rr_hx", "  UPDATE the height of x"],
  ["rr_ret", "  RETURN x (the new top of this subtree)"],
  ["rlsig", "FUNCTION rotateLeft(x)"],
  ["rl_y", "  LET y BE the right child of x"],
  ["rl_t", "  LET t2 BE the left child of y"],
  ["rl_yl", "  MAKE x the left child of y"],
  ["rl_xr", "  MAKE t2 the right child of x"],
  ["rl_hx", "  UPDATE the height of x"],
  ["rl_hy", "  UPDATE the height of y"],
  ["rl_ret", "  RETURN y (the new top of this subtree)"],
  ["isig", "FUNCTION insert(n, v)"],
  ["ai_null", "  IF n is empty THEN"],
  ["ai_new", "    RETURN a new node holding v"],
  ["ai_lt", "  IF v is smaller than n THEN"],
  ["ai_left", "    SET n's left child TO insert(left child, v)"],
  ["ai_gt", "  ELSE IF v is larger than n THEN"],
  ["ai_right", "    SET n's right child TO insert(right child, v)"],
  ["ai_else", "  ELSE"],
  ["ai_dup", "    RETURN n (v is already there)"],
  ["ai_h", "  UPDATE the height of n"],
  ["ai_b", "  SET b TO height(left) − height(right)"],
  ["ai_c1", "  IF the left side is too tall (b > 1) THEN"],
  ["ai_in1", "    IF the tall child leans right THEN"],
  ["ai_lr", "      ROTATE that child left first"],
  ["ai_rr", "    RETURN n rotated right"],
  ["ai_c2", "  IF the right side is too tall (b < −1) THEN"],
  ["ai_in2", "    IF the tall child leans left THEN"],
  ["ai_rl", "      ROTATE that child right first"],
  ["ai_ll", "    RETURN n rotated left"],
  ["ai_ret", "  RETURN n"],
  ["main", "MAIN"],
  ["vals", "  SET vals TO the input values"],
  ["m_root", "  START with an empty tree"],
  ["for", "  REPEAT for each v in vals"],
  ["m_ins", "    SET root TO insert(root, v)"],
  ["m_print", "    PRINT the root"],
  ["m_h", "  PRINT the height of the tree"],
];

/** Plain reference AVL tree (same algorithm) for the tests. */
export type A = { v: number; h: number; l: A | null; r: A | null };
const ht = (n: A | null) => (n ? n.h : 0);
const fix = (n: A) => (n.h = 1 + Math.max(ht(n.l), ht(n.r)));
function rotR(y: A): A {
  const x = y.l!;
  y.l = x.r;
  x.r = y;
  fix(y);
  fix(x);
  return x;
}
function rotL(x: A): A {
  const y = x.r!;
  x.r = y.l;
  y.l = x;
  fix(x);
  fix(y);
  return y;
}
export function refInsert(n: A | null, v: number): A {
  if (!n) return { v, h: 1, l: null, r: null };
  if (v < n.v) n.l = refInsert(n.l, v);
  else if (v > n.v) n.r = refInsert(n.r, v);
  else return n;
  fix(n);
  const b = ht(n.l) - ht(n.r);
  if (b > 1) {
    if (ht(n.l!.l) < ht(n.l!.r)) n.l = rotL(n.l!);
    return rotR(n);
  }
  if (b < -1) {
    if (ht(n.r!.r) < ht(n.r!.l)) n.r = rotR(n.r!);
    return rotL(n);
  }
  return n;
}
export const refShapeA = (n: A | null): unknown => (n ? [n.v, refShapeA(n.l), refShapeA(n.r)] : null);

export function reference(vals: number[]): { out: string[]; root: A | null } {
  let root: A | null = null;
  const out: string[] = [];
  for (const v of vals) {
    root = refInsert(root, v);
    out.push(`insert ${v}: root = ${root.v}`);
  }
  out.push(`height = ${ht(root)}`);
  return { out, root };
}

export function trace(vals: number[]): Step[] {
  const t = new TreeTracer("inorder");
  const F = new Frames();
  const hm = new Map<string, number>();
  let seq = 0;
  const h = (id: string | null) => (id === null ? 0 : hm.get(id)!);
  const val = (id: string | null) => (id === null ? "null" : t.node(id).value);
  const bf = (id: string) => h(t.left(id)) - h(t.right(id));

  /** Balance factor labels under every node; a node that is out of balance turns red. */
  const refresh = () => {
    for (const n of t.nodes) {
      const b = bf(n.id);
      n.sub = `b=${b > 0 ? "+" : ""}${b}`;
      if (Math.abs(b) > 1) n.state = "error";
      else if (n.state === "error") delete n.state;
    }
  };
  const E = (spec: Parameters<typeof t.emit>[0]) => {
    refresh();
    t.emit(spec);
  };
  const focus = (id: string | null) => {
    for (const n of t.nodes) if (n.state === "active") delete n.state;
    t.tag("n", id);
    if (id && t.node(id).state !== "error") t.state(id, "active");
  };
  const parentOf = (id: string): { parent: string | null; side: 0 | 1 } => {
    for (const n of t.nodes) {
      if (n.kids[0] === id) return { parent: n.id, side: 0 };
      if (n.kids[1] === id) return { parent: n.id, side: 1 };
    }
    return { parent: null, side: 0 };
  };

  E({ line: "vals", tag: "CONCEPT", say: `main creates the values [${vals.join(", ")}] to insert one after another. An AVL tree is a binary search tree that repairs itself: after every insert, the heights of the left and right subtree of any node differ by at most 1.` });
  E({ line: "m_root", tag: "CONCEPT", say: "root starts as null: an empty tree. Every node will show its balance factor b = height(left) − height(right); it must stay at −1, 0 or +1." });

  /** rotateRight(top) / rotateLeft(top): the lifted child becomes the new top of the subtree. */
  const rotate = (top: string, dir: "right" | "left"): string => {
    const R = dir === "right";
    const pre = R ? "rr" : "rl";
    const nearSide: 0 | 1 = R ? 0 : 1; // where `top` takes t2
    const farSide: 0 | 1 = R ? 1 : 0; // where `up` takes top
    const topName = R ? "y" : "x";
    const upName = R ? "x" : "y";
    F.push(`${R ? "rotateRight" : "rotateLeft"}(${val(top)})`, { [topName]: val(top) });
    F.apply(t);
    t.tag(topName, top);
    const up = t.node(top).kids[R ? 0 : 1]!;
    const t2 = t.node(up).kids[R ? 1 : 0] ?? null;
    F.set(upName, val(up));
    F.apply(t);
    t.tag(upName, up);
    t.emit({ line: `${pre}_${R ? "x" : "y"}`, tag: "UPDATE", say: `${upName} = ${topName}.${R ? "left" : "right"}: ${upName} is ${val(up)}, the child that will move UP and become the top of this subtree.` });
    F.set("t2", val(t2));
    F.apply(t);
    t.tag("t2", t2);
    t.emit({ line: `${pre}_t`, tag: "UPDATE", say: t2 ? `t2 = ${upName}.${R ? "right" : "left"}: t2 is ${val(t2)}, the subtree between ${val(up)} and ${val(top)}. It is in the way, so it will change parents.` : `t2 = ${upName}.${R ? "right" : "left"}: there is no subtree in between (t2 is null).` });
    t.ghosts = [{ from: up, to: top }];
    t.emit({ line: `${pre}_${R ? "xr" : "yl"}`, tag: "SWAP", say: `${upName}.${R ? "right" : "left"} = ${topName}: ${val(top)} will hang as the ${R ? "right" : "left"} child of ${val(up)}. (Dashed arrow: the new link.)` });
    if (t2) t.ghosts = [{ from: up, to: top }, { from: top, to: t2 }];
    t.emit({ line: `${pre}_${R ? "yl" : "xr"}`, tag: "SWAP", say: t2 ? `${topName}.${R ? "left" : "right"} = t2: ${val(t2)} becomes the ${R ? "left" : "right"} child of ${val(top)}, the place ${val(up)} used to occupy.` : `${topName}.${R ? "left" : "right"} = t2: that side of ${val(top)} becomes empty (null).` });
    // all pointers are set: the shape changes now
    const { parent, side } = parentOf(top);
    if (parent) t.kid(parent, side, up);
    else t.root = up;
    t.kid(up, farSide, top);
    t.kid(top, nearSide, t2);
    t.ghosts = [];
    const first = top; // heights are fixed bottom-up: top first, then up
    hm.set(first, 1 + Math.max(h(t.left(first)), h(t.right(first))));
    E({ line: `${pre}_${R ? "hy" : "hx"}`, tag: "UPDATE", say: `${topName}.h is recomputed from its new children: ${val(top)} now has height ${h(top)}. The nodes glide into their new places.`, ops: [{ t: "swap", a: { id: top }, b: { id: up } }] });
    hm.set(up, 1 + Math.max(h(t.left(up)), h(t.right(up))));
    E({ line: `${pre}_${R ? "hx" : "hy"}`, tag: "UPDATE", say: `${upName}.h is recomputed: ${val(up)} now has height ${h(up)}.` });
    t.edge(up, "done");
    t.tag(topName, null);
    t.tag(upName, null);
    t.tag("t2", null);
    for (const k of [topName, upName, "t2"]) delete t.vars[k];
    E({ line: `${pre}_ret`, tag: "RESULT", say: `Return ${upName}: ${val(up)} is the new top of this subtree. The tree is shorter and balanced here.` });
    F.pop();
    return up;
  };

  /** insert(n, v) – recursion with the rebalancing walk back up. */
  const ins = (id: string | null, v: number, parent: string | null, side: 0 | 1): string => {
    F.push(`insert(${val(id)}, ${v})`, { n: val(id), v });
    F.apply(t);
    focus(id);
    if (id) t.edge(id, "active");
    E({ line: "ai_null", tag: "COMPARE", say: id === null ? "n == null → true: an empty place: this is where the new value goes." : `n == null → false: n is ${val(id)}.` });
    if (id === null) {
      const nid = `a${seq++}`;
      t.add(nid, v, parent ? { parent, side, state: "done" } : { state: "done" });
      if (!parent) t.root = nid;
      hm.set(nid, 1);
      t.edge(nid, "done");
      E({ line: "ai_new", tag: "UPDATE", say: `A new Node(${v}) is created with height 1 (Node.h starts at 1)${parent ? ` and hangs as the ${side === 0 ? "left" : "right"} child of ${val(parent)}` : ", the root"}.`, ops: [{ t: "highlight", target: { id: nid } }] });
      F.pop();
      return nid;
    }
    const n = t.node(id);
    const nv = n.value as number;
    const less = v < nv;
    E({ line: "ai_lt", tag: "COMPARE", say: `v < n.val → ${v} < ${nv} is ${less}.`, ops: [{ t: "compare", a: { id }, b: { id }, result: less, text: `${v} < ${nv} → ${less}` }] });
    const down = (s: 0 | 1) => {
      const word = s === 0 ? "left" : "right";
      const line = s === 0 ? "ai_left" : "ai_right";
      E({ line, tag: "CONCEPT", say: `Go ${word}: n.${word} = insert(n.${word}, v) recurses into ${val(n.kids[s] ?? null)}.` });
      const res = ins(n.kids[s] ?? null, v, id, s);
      F.apply(t);
      focus(id);
      t.kid(id, s, res);
      E({ line, tag: "UPDATE", say: `Back in ${nv}: n.${word} = ${val(res)}. Now this node re-checks its balance on the way back up.` });
    };
    if (less) down(0);
    else {
      const more = v > nv;
      E({ line: "ai_gt", tag: "COMPARE", say: `v > n.val → ${v} > ${nv} is ${more}.`, ops: [{ t: "compare", a: { id }, b: { id }, result: more, text: `${v} > ${nv} → ${more}` }] });
      if (more) down(1);
      else {
        E({ line: "ai_else", tag: "NOTICE", say: `${v} equals ${nv}: it is already in the tree.` });
        E({ line: "ai_dup", tag: "RESULT", say: "Return n unchanged: a search tree keeps each value once." });
        F.pop();
        return id;
      }
    }
    hm.set(id, 1 + Math.max(h(t.left(id)), h(t.right(id))));
    E({ line: "ai_h", tag: "UPDATE", say: `n.h = 1 + max(${h(t.left(id))}, ${h(t.right(id))}) = ${h(id)}: the height of node ${nv}'s subtree, from its children's heights.` });
    const b = bf(id);
    F.set("b", b);
    F.apply(t);
    E({ line: "ai_b", tag: "UPDATE", say: `b = height(left) − height(right) = ${h(t.left(id))} − ${h(t.right(id))} = ${b}. ${Math.abs(b) <= 1 ? "That is within −1..+1: balanced." : "That is outside −1..+1: this node is out of balance!"}` });
    const c1 = b > 1;
    E({ line: "ai_c1", tag: "COMPARE", say: `b > 1 → ${c1}. ${c1 ? "The LEFT side is too tall." : "The left side is not too tall."}` });
    if (c1) {
      const lc = t.left(id)!;
      const lean = h(t.left(lc)) < h(t.right(lc));
      E({ line: "ai_in1", tag: "COMPARE", say: `height(n.left.left) < height(n.left.right) → ${h(t.left(lc))} < ${h(t.right(lc))} is ${lean}. ${lean ? "The tall child leans RIGHT: a Left-Right case. A single rotation would not help, so rotate the child left first." : "The tall child leans LEFT (or is even): a Left-Left case, one right rotation fixes it."}` });
      if (lean) {
        E({ line: "ai_lr", tag: "CONCEPT", say: `n.left = rotateLeft(n.left): first straighten the zig-zag by rotating ${val(lc)} left.` });
        const up = rotate(lc, "left");
        F.apply(t);
        focus(id);
        t.kid(id, 0, up);
        E({ line: "ai_lr", tag: "UPDATE", say: `n.left now points at ${val(up)}. The zig-zag has become a straight line, a Left-Left case.` });
      }
      E({ line: "ai_rr", tag: "CONCEPT", say: `return rotateRight(n): rotate ${nv} down to the right; its left child takes its place at the top.` });
      const up = rotate(id, "right");
      F.pop();
      return up;
    }
    const c2 = b < -1;
    E({ line: "ai_c2", tag: "COMPARE", say: `b < -1 → ${c2}. ${c2 ? "The RIGHT side is too tall." : "The right side is not too tall either: this node stays as it is."}` });
    if (c2) {
      const rc = t.right(id)!;
      const lean = h(t.right(rc)) < h(t.left(rc));
      E({ line: "ai_in2", tag: "COMPARE", say: `height(n.right.right) < height(n.right.left) → ${h(t.right(rc))} < ${h(t.left(rc))} is ${lean}. ${lean ? "The tall child leans LEFT: a Right-Left case. Rotate the child right first." : "The tall child leans RIGHT (or is even): a Right-Right case, one left rotation fixes it."}` });
      if (lean) {
        E({ line: "ai_rl", tag: "CONCEPT", say: `n.right = rotateRight(n.right): first straighten the zig-zag by rotating ${val(rc)} right.` });
        const up = rotate(rc, "right");
        F.apply(t);
        focus(id);
        t.kid(id, 1, up);
        E({ line: "ai_rl", tag: "UPDATE", say: `n.right now points at ${val(up)}: a Right-Right case.` });
      }
      E({ line: "ai_ll", tag: "CONCEPT", say: `return rotateLeft(n): rotate ${nv} down to the left; its right child takes its place at the top.` });
      const up = rotate(id, "left");
      F.pop();
      return up;
    }
    E({ line: "ai_ret", tag: "RESULT", say: `Balanced, so return n: node ${nv} stays where it is.` });
    t.edge(id, "done");
    F.pop();
    return id;
  };

  for (let k = 0; k <= vals.length; k++) {
    const go = k < vals.length;
    t.loops = [{ id: "for-v", label: "for v in vals", iteration: go ? k + 1 : vals.length, total: vals.length, vars: { v: go ? vals[k] : "–" }, finished: !go }];
    t.clearStates();
    t.tag("n", null);
    for (const x of ["n", "v", "b"]) delete t.vars[x];
    if (go) t.vars.v = vals[k];
    else delete t.vars.v;
    E({ line: "for", tag: go ? "LOOP" : "RESULT", say: go ? `v = ${vals[k]}: the next value to insert.` : "No values are left, so the loop ends." });
    if (!go) break;
    const base = t.loops.slice();
    E({ line: "m_ins", tag: "CONCEPT", say: `insert(root, ${vals[k]}) inserts like an ordinary search tree, then rebalances on the way back up.` });
    const res = ins(t.root, vals[k], null, 0);
    F.apply(t);
    t.loops = base;
    t.root = res;
    t.clearStates();
    t.tag("n", null);
    for (const x of ["n", "v", "b"]) delete t.vars[x];
    t.vars.v = vals[k];
    E({ line: "m_ins", tag: "UPDATE", say: `root = ${val(res)}${res === t.root ? "" : ""}: the root of the tree after the insert (it changes when the top node was rotated).` });
    E({ line: "m_print", tag: "RESULT", say: `println prints “insert ${vals[k]}: root = ${val(res)}”.`, output: [`insert ${vals[k]}: root = ${val(res)}`] });
  }
  t.loops = [];
  const text = `height = ${h(t.root)}`;
  E({ line: "m_h", tag: "RESULT", say: `height(root) is ${h(t.root)} for ${t.nodes.length} node${t.nodes.length === 1 ? "" : "s"}: an AVL tree never gets taller than about 1.44·log₂ n, however the values arrive. println prints “${text}”.`, output: [text] });
  return t.steps;
}

function parse(raw: string): ParseResult<number[]> {
  const r = parseIntList(raw.replace(/insert/gi, " "), MAX_INSERTS, { min: 1, max: 99 });
  return r;
}

export const avl: Lesson<number[]> = {
  slug: "avl-tree",
  title: "AVL Tree",
  category: "Trees",
  difficulty: "Hard",
  intro:
    "A plain binary search tree degrades into a list when values arrive sorted. An AVL tree prevents that: after every insert it checks the balance factor (height of left subtree minus height of right subtree) of each node on the way back up. If a node reaches +2 or −2, a rotation restores balance in O(1). The result: the tree is always about log n tall.",
  notice:
    "Each node shows its balance factor b=. A node turns red the moment it hits ±2; the next steps rotate it. There are four cases: Left-Left and Right-Right need one rotation, Left-Right and Right-Left need two (the dashed arrows show the new links before the nodes glide). Try inserting 10, 20, 30 in order, then 10, 30, 20.",
  complexity: {
    time: "O(log n)",
    space: "O(log n)",
    why: "The tree height is O(log n), an insert walks down and back up once, and each node needs at most two O(1) rotations. The recursion depth is the height, hence O(log n) space.",
  },
  java,
  pseudocode,
  defaultInput: "10, 20, 30, 40, 50, 25",
  inputHint: "numbers to insert in order, e.g. 10, 20, 30, 40",
  presets: [
    { label: "Right-Right, then more", input: "10, 20, 30, 40, 50, 25" },
    { label: "Left-Right (double)", input: "30, 10, 20" },
    { label: "Right-Left (double)", input: "10, 30, 20" },
    { label: "Left-Left + duplicate", input: "30, 20, 10, 5, 4, 10" },
  ],
  parseInput: parse,
  trace,
};

export default avl;
