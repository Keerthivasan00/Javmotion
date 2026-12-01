import { GraphTracer } from "../engine/graphTracer";
import { parseOneInt, splitParts } from "../engine/parse";
import type { CellState, CodeLines, GraphEdgeV, Lesson, LoopCtx, ParseResult, Step } from "../engine/types";
import { makeNodes, vId } from "./graphKit";
import { strip } from "./recKit";

type OpCmd = { kind: "union" | "find"; a: number; b?: number };
type Input = { n: number; cmds: OpCmd[] };

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class UnionFind {"],
  ["p", "    static int[] parent;"],
  ["r", "    static int[] rank;"],
  ["blank1", ""],
  ["find", "    static int find(int x) {"],
  ["fbase", "        if (parent[x] != x) {"],
  ["fcomp", "            parent[x] = find(parent[x]); // path compression"],
  ["fend", "        }"],
  ["fret", "        return parent[x];"],
  ["fclose", "    }"],
  ["blank2", ""],
  ["uni", "    static void union(int a, int b) {"],
  ["ra", "        int ra = find(a), rb = find(b);"],
  ["same", "        if (ra == rb) return;"],
  ["cmp", "        if (rank[ra] < rank[rb]) {"],
  ["pa", "            parent[ra] = rb;"],
  ["cmp2", "        } else if (rank[ra] > rank[rb]) {"],
  ["pb", "            parent[rb] = ra;"],
  ["else", "        } else {"],
  ["peq", "            parent[rb] = ra;"],
  ["inc", "            rank[ra]++;"],
  ["endcmp", "        }"],
  ["uclose", "    }"],
  ["blank3", ""],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 6; // the input box replaces these values"],
  ["alloc", "        parent = new int[n]; rank = new int[n];"],
  ["init", "        for (int i = 0; i < n; i++) parent[i] = i;"],
  ["cmds", "        String[] cmds = {\"u 0 1\", \"u 2 3\", \"u 1 2\", \"f 3\", \"u 4 5\", \"u 3 5\"};"],
  ["for", "        for (String c : cmds) {"],
  ["split", "            String[] p = c.split(\" \");"],
  ["ifu", "            if (p[0].equals(\"u\")) {"],
  ["callu", "                union(Integer.parseInt(p[1]), Integer.parseInt(p[2]));"],
  ["iff", "            } else {"],
  ["callf", "                System.out.println(\"find(\" + p[1] + \") = \" + find(Integer.parseInt(p[1])));"],
  ["endc", "            }"],
  ["endf", "        }"],
  ["print", "        System.out.println(\"parent = \" + Arrays.toString(parent));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["find", "FUNCTION find(x)"],
  ["fbase", "  IF x is not its own parent THEN"],
  ["fcomp", "    SET parent[x] TO find(parent[x])   (path compression!)"],
  ["fret", "  RETURN parent[x]"],
  ["uni", "FUNCTION union(a, b)"],
  ["ra", "  SET ra TO find(a), rb TO find(b)"],
  ["same", "  IF ra = rb THEN RETURN   (already in same set)"],
  ["cmp", "  IF rank[ra] < rank[rb] THEN"],
  ["pa", "    SET parent[ra] TO rb"],
  ["cmp2", "  ELSE IF rank[ra] > rank[rb] THEN"],
  ["pb", "    SET parent[rb] TO ra"],
  ["peq", "  ELSE SET parent[rb] TO ra AND increment rank[ra]"],
  ["main", "MAIN"],
  ["n", "  SET n TO the number of elements"],
  ["init", "  SET every parent[i] TO i   (n single-node trees)"],
  ["for", "  REPEAT for each command c IN cmds"],
  ["callu", "    CALL union(a, b)"],
  ["callf", "    PRINT find(x)"],
  ["print", "  PRINT final parent array"],
];

export function reference({ n, cmds }: Input): { out: string[]; parent: number[] } {
  const parent = Array.from({ length: n }, (_, i) => i);
  const rank = Array(n).fill(0);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const out: string[] = [];
  for (const c of cmds) {
    if (c.kind === "union") {
      const ra = find(c.a);
      const rb = find(c.b!);
      if (ra !== rb) {
        if (rank[ra] < rank[rb]) parent[ra] = rb;
        else if (rank[ra] > rank[rb]) parent[rb] = ra;
        else {
          parent[rb] = ra;
          rank[ra]++;
        }
      }
    } else {
      out.push(`find(${c.a}) = ${find(c.a)}`);
    }
  }
  out.push(`parent = [${parent.join(", ")}]`);
  return { out, parent };
}

export function trace({ n, cmds }: Input): Step[] {
  const parent = Array.from({ length: n }, (_, i) => i);
  const rank = Array(n).fill(0);
  const t = new GraphTracer(
    makeNodes(n, () => ({ sub: "r=0" })),
    [],
    "forest",
  );

  const rebuildEdges = (highlightNode?: number, compressedEdge?: number) => {
    const edges: GraphEdgeV[] = [];
    for (let i = 0; i < n; i++) {
      if (parent[i] !== i) {
        edges.push({
          id: `p-${i}->${parent[i]}`,
          from: vId(i),
          to: vId(parent[i]),
          directed: true,
          state: compressedEdge === i ? "moved" : "done",
        });
      }
      t.setSub(vId(i), `r=${rank[i]}`);
    }
    t.edges = edges;
    const pStates: Record<number, CellState> = {};
    for (let i = 0; i < n; i++) pStates[i] = highlightNode === i ? "active" : parent[i] === i ? "done" : "default";
    t.strips = [
      strip("parent", parent, pStates, highlightNode !== undefined ? { x: highlightNode } : {}),
      strip("rank", rank, Object.fromEntries(rank.map((_, k) => [k, parent[k] === k ? ("done" as const) : ("ruled" as const)]))),
    ];
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Union-Find (Disjoint Set Union) maintains dynamic sets as trees stored in a parent[] array. Union by rank keeps trees shallow; path compression flattens paths during find().` });
  rebuildEdges();
  t.emit({ line: "init", tag: "UPDATE", say: "parent[i] = i: every element starts as its own root tree of rank 0." });

  const find = (x: number): number => {
    t.vars.x = x;
    t.tag("x", vId(x));
    t.setNodeState(vId(x), "active");
    rebuildEdges(x);
    const notRoot = parent[x] !== x;
    t.emit({ line: "fbase", tag: "COMPARE", say: notRoot ? `parent[${x}] = ${parent[x]} ≠ ${x}: walk up toward root.` : `parent[${x}] == ${x}: reached root ${x}!` });
    if (notRoot) {
      const root = find(parent[x]);
      const oldP = parent[x];
      parent[x] = root;
      t.vars.x = x;
      t.tag("x", vId(x));
      if (oldP !== root) {
        t.setNodeState(vId(x), "moved");
        rebuildEdges(x, x);
        t.emit({ line: "fcomp", tag: "UPDATE", say: `Path compression! Point parent[${x}] directly from ${oldP} to root ${root}.` });
      } else {
        rebuildEdges(x);
        t.emit({ line: "fcomp", tag: "UPDATE", say: `parent[${x}] already points directly to root ${root}.` });
      }
    }
    t.setNodeState(vId(x), "done");
    t.emit({ line: "fret", tag: "RESULT", say: `find(${x}) returns ${parent[x]}.` });
    return parent[x];
  };

  const fctx = (k: number, fin: boolean): LoopCtx => ({
    id: "for-c",
    label: "for cmd",
    iteration: fin ? cmds.length : k + 1,
    total: cmds.length,
    vars: { cmd: fin ? "–" : cmds[k].kind === "union" ? `u ${cmds[k].a} ${cmds[k].b}` : `f ${cmds[k].a}` },
    finished: fin,
  });

  for (let k = 0; ; k++) {
    const go = k < cmds.length;
    t.loops = [fctx(k, !go)];
    if (!go) {
      t.tags = {};
      delete t.vars.x;
      rebuildEdges();
      t.emit({ line: "for", tag: "NOTICE", say: "All Union-Find commands finished." });
      break;
    }
    const c = cmds[k];
    t.emit({ line: "for", tag: "LOOP", say: `Next command: ${c.kind === "union" ? `union(${c.a}, ${c.b})` : `find(${c.a})`}.` });
    if (c.kind === "union") {
      const a = c.a;
      const b = c.b!;
      t.emit({ line: "callu", tag: "LOOP", say: `Call union(${a}, ${b}): first find both roots.` });
      const ra = find(a);
      const rb = find(b);
      t.tag("x", undefined);
      delete t.vars.x;
      t.tag("ra", vId(ra));
      t.tag("rb", vId(rb));
      t.vars.ra = ra;
      t.vars.rb = rb;
      t.emit({ line: "ra", tag: "UPDATE", say: `Roots are ra = ${ra} (rank ${rank[ra]}) and rb = ${rb} (rank ${rank[rb]}).` });

      if (ra === rb) {
        t.emit({ line: "same", tag: "NOTICE", say: `ra == rb (${ra}): ${a} and ${b} are already in the same set!` });
      } else if (rank[ra] < rank[rb]) {
        parent[ra] = rb;
        rebuildEdges();
        t.emit({ line: "pa", tag: "UPDATE", say: `rank[${ra}] < rank[${rb}]: attach root ${ra} under ${rb}.` });
      } else if (rank[ra] > rank[rb]) {
        parent[rb] = ra;
        rebuildEdges();
        t.emit({ line: "pb", tag: "UPDATE", say: `rank[${ra}] > rank[${rb}]: attach root ${rb} under ${ra}.` });
      } else {
        parent[rb] = ra;
        rank[ra]++;
        rebuildEdges();
        t.emit({ line: "peq", tag: "UPDATE", say: `Equal rank (${rank[ra] - 1}): attach ${rb} under ${ra} and increment rank[${ra}] to ${rank[ra]}.` });
      }
      t.tags = {};
      delete t.vars.ra;
      delete t.vars.rb;
    } else {
      const r = find(c.a);
      t.tag("x", undefined);
      delete t.vars.x;
      t.emit({ line: "callf", tag: "RESULT", say: `Prints find(${c.a}) = ${r}.`, output: [`find(${c.a}) = ${r}`] });
    }
    for (let i = 0; i < n; i++) t.setNodeState(vId(i), undefined);
  }

  t.loops = [];
  rebuildEdges();
  const out = `parent = [${parent.join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${out}.`, output: [out] });
  return t.steps;
}

function parse(raw: string): ParseResult<Input> {
  const p = splitParts(raw, 2, "6 | u 0 1, u 2 3, u 1 2, f 3, u 4 5, u 3 5");
  if (!p.ok) return p;
  const nRes = parseOneInt(p.value[0], "Elements", 2, 7);
  if (!nRes.ok) return nRes;
  const n = nRes.value;
  const tokens = p.value[1].split(",").map((s) => s.trim()).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 10) return { ok: false, error: "Give 1 to 10 commands separated by commas (e.g. u 0 1, f 1)." };
  const cmds: OpCmd[] = [];
  for (const tok of tokens) {
    const ps = tok.split(/\s+/);
    if (ps[0] === "u" && ps.length === 3) {
      const a = parseOneInt(ps[1], "a", 0, n - 1);
      const b = parseOneInt(ps[2], "b", 0, n - 1);
      if (!a.ok) return a;
      if (!b.ok) return b;
      cmds.push({ kind: "union", a: a.value, b: b.value });
    } else if (ps[0] === "f" && ps.length === 2) {
      const a = parseOneInt(ps[1], "x", 0, n - 1);
      if (!a.ok) return a;
      cmds.push({ kind: "find", a: a.value });
    } else {
      return { ok: false, error: `Command “${tok}” must be “u a b” or “f x”.` };
    }
  }
  return { ok: true, value: { n, cmds } };
}

export const unionFind: Lesson<Input> = {
  slug: "union-find",
  title: "Union-Find",
  category: "Graphs",
  difficulty: "Medium",
  intro:
    "Union-Find (Disjoint Set Union) tracks elements partitioned into non-overlapping sets. Each set is a tree pointing upward via parent[]; union by rank attaches the shorter tree under the taller root, and path compression flattens paths on find().",
  notice:
    "Watch the trees dynamically merge and flatten: when find() compresses a path, nodes glide directly underneath the root and parent[] updates in the strip below.",
  complexity: {
    time: "O(α(n)) amortized",
    space: "O(n)",
    why: "With union by rank and path compression, every find/union takes inverse Ackermann time — effectively constant (< 5 operations for any realistic n).",
  },
  java,
  pseudocode,
  defaultInput: "6 | u 0 1, u 2 3, u 1 2, f 3, u 4 5, u 3 5",
  inputHint: "elements (2–7) | commands u a b / f x, e.g. 6 | u 0 1, u 2 3, u 1 2, f 3, u 4 5, u 3 5",
  presets: [
    { label: "Merge + path compress", input: "6 | u 0 1, u 2 3, u 1 2, f 3, u 4 5, u 3 5" },
    { label: "Deep tree flatten", input: "5 | u 0 1, u 2 3, u 1 2, u 3 4, f 3" },
    { label: "Redundant union", input: "4 | u 0 1, u 1 2, u 0 2, f 2" },
    { label: "Two components", input: "6 | u 0 1, u 1 2, u 3 4, u 4 5" },
  ],
  parseInput: parse,
  trace,
};

export default unionFind;
