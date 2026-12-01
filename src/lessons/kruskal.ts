import { GraphTracer } from "../engine/graphTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { eId, makeNodes, makeWEdges, parseWGraphInput, vId, type WEdge, type WGraphInput } from "./graphKit";
import { strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class Kruskal {"],
  ["p", "    static int[] parent;"],
  ["find", "    static int find(int x) { return parent[x] == x ? x : (parent[x] = find(parent[x])); }"],
  ["blank1", ""],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 5; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1, 2}, {0, 3, 6}, {1, 2, 3}, {1, 3, 8}, {1, 4, 5}, {2, 4, 7}, {3, 4, 9}};"],
  ["sort", "        Arrays.sort(edges, (a, b) -> Integer.compare(a[2], b[2]));"],
  ["pinit", "        parent = new int[n]; for (int i = 0; i < n; i++) parent[i] = i;"],
  ["mst", "        int mstCost = 0, used = 0;"],
  ["for", "        for (int[] e : edges) {"],
  ["uv", "            int u = e[0], v = e[1], w = e[2];"],
  ["roots", "            int ru = find(u), rv = find(v);"],
  ["if", "            if (ru != rv) {"],
  ["take", "                parent[ru] = rv;"],
  ["cost", "                mstCost += w; used++;"],
  ["else", "            }"],
  ["endf", "        }"],
  ["print", "        System.out.println(\"MST cost = \" + mstCost + \" edges = \" + used);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  SET edges TO weighted undirected edges"],
  ["sort", "  SORT edges from smallest weight to largest"],
  ["pinit", "  INITIALIZE Union-Find parent[i] = i"],
  ["mst", "  SET mstCost TO 0, used TO 0"],
  ["for", "  REPEAT for each edge (u, v, w) IN sorted edges"],
  ["roots", "    FIND roots ru = find(u) and rv = find(v)"],
  ["if", "    IF ru ≠ rv THEN   (no cycle!)"],
  ["take", "      UNION ru and rv, ADD w TO mstCost, increment used"],
  ["else", "    ELSE   (same component: skip to avoid a cycle)"],
  ["print", "  PRINT MST total cost and edge count"],
];

export function reference({ n, edges }: WGraphInput): { cost: number; used: number } {
  const sorted = [...edges].sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  let cost = 0;
  let used = 0;
  for (const [u, v, w] of sorted) {
    const ru = find(u);
    const rv = find(v);
    if (ru !== rv) {
      parent[ru] = rv;
      cost += w;
      used++;
    }
  }
  return { cost, used };
}

export function trace({ n, edges }: WGraphInput): Step[] {
  const t = new GraphTracer(makeNodes(n), makeWEdges(edges));
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const status: ("wait" | "take" | "skip")[] = edges.map(() => "wait");
  let list: WEdge[] = [...edges];

  const sync = (activeIdx?: number, uPtr?: number, vPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) states[k] = parent[k] === k ? "done" : "default";
    t.strips = [
      strip("parent", parent, states, { ...(uPtr !== undefined ? { u: uPtr } : {}), ...(vPtr !== undefined ? { v: vPtr } : {}) }),
    ];
    t.side = {
      title: "Edges (sorted w)",
      items: list.map(([u, v, w], k) => ({
        id: `ke-${u}-${v}`,
        label: `${u} – ${v}`,
        sub: `w=${w}`,
        state: activeIdx === k ? "active" : status[k] === "take" ? "done" : status[k] === "skip" ? "ruled" : "default",
      })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Kruskal's algorithm builds a Minimum Spanning Tree (MST) greedily: sort edges lightest-first and add each edge that connects two different components (checked with Union-Find).` });
  sync();
  t.emit({ line: "edges", tag: "CONCEPT", say: `${edges.length} weighted edge${edges.length === 1 ? "" : "s"}.` });

  list = [...edges].sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]);
  sync();
  t.emit({ line: "sort", tag: "UPDATE", say: `Sort edges by weight: ${list.map(([u, v, w]) => `${u}–${v}(${w})`).join(", ")}.` });
  t.emit({ line: "pinit", tag: "UPDATE", say: "Initialize Union-Find: parent[i] = i." });

  let mstCost = 0;
  let used = 0;
  t.vars.mstCost = mstCost;
  t.vars.used = used;
  t.emit({ line: "mst", tag: "UPDATE", say: "mstCost = 0, used = 0." });

  const ectx = (k: number, fin: boolean): LoopCtx => ({
    id: "for-e",
    label: "for e in sorted edges",
    iteration: fin ? list.length : k + 1,
    total: list.length,
    vars: { e: fin ? "–" : `${list[k][0]}–${list[k][1]}` },
    finished: fin,
  });

  for (let k = 0; ; k++) {
    const go = k < list.length;
    t.loops = [ectx(k, !go)];
    if (!go) {
      t.tags = {};
      delete t.vars.u;
      delete t.vars.v;
      delete t.vars.w;
      delete t.vars.ru;
      delete t.vars.rv;
      sync();
      t.emit({ line: "for", tag: "NOTICE", say: "All edges checked: MST is complete!" });
      break;
    }
    const [u, v, w] = list[k];
    const eid = eId(u, v);
    t.vars.u = u;
    t.vars.v = v;
    t.vars.w = w;
    t.tag("u", vId(u));
    t.tag("v", vId(v));
    t.setEdgeState(eid, "active");
    sync(k, u, v);
    t.emit({ line: "for", tag: "LOOP", say: `Consider lightest remaining edge ${u}–${v} (weight ${w}).` });

    const ru = find(u);
    const rv = find(v);
    t.vars.ru = ru;
    t.vars.rv = rv;
    t.emit({ line: "roots", tag: "COMPARE", say: `find(${u}) = ${ru}, find(${v}) = ${rv}.` });

    const diff = ru !== rv;
    t.emit({
      line: "if",
      tag: "COMPARE",
      say: diff ? `${ru} ≠ ${rv} → different components! Safe to add without forming a cycle.` : `${ru} == ${rv} → same component! Adding ${u}–${v} would create a cycle, so skip.`,
    });

    if (diff) {
      parent[ru] = rv;
      mstCost += w;
      used++;
      t.vars.mstCost = mstCost;
      t.vars.used = used;
      status[k] = "take";
      t.setEdgeState(eid, "done");
      t.setNodeState(vId(u), "done");
      t.setNodeState(vId(v), "done");
      sync(k, u, v);
      t.emit({ line: "take", tag: "UPDATE", say: `Union(${ru}, ${rv}), add edge ${u}–${v} to MST: mstCost = ${mstCost}, used = ${used}.` });
    } else {
      status[k] = "skip";
      t.setEdgeState(eid, "error");
      sync(k, u, v);
      t.emit({ line: "else", tag: "NOTICE", say: `Reject ${u}–${v}: cycle avoided.` });
      t.setEdgeState(eid, "ruled");
    }
  }

  t.loops = [];
  sync();
  const out = `MST cost = ${mstCost} edges = ${used}`;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${out}.`, output: [out] });
  return t.steps;
}

export const kruskal: Lesson<WGraphInput> = {
  slug: "kruskal",
  title: "Kruskal",
  category: "Graphs",
  difficulty: "Hard",
  intro:
    "Kruskal's algorithm finds a Minimum Spanning Tree by sorting all edges in ascending order of weight and greedily adding each edge that joins two disconnected components, using Union-Find to reject edges that would create a cycle.",
  notice:
    "Edges chosen for the MST turn green; edges that would close a cycle flash red and fade out as ruled-out dashed lines. Watch parent[] merge components as edges are accepted.",
  complexity: {
    time: "O(E log E)",
    space: "O(V + E)",
    why: "Sorting E edges takes O(E log E); the E Union-Find checks take nearly O(E) amortized.",
  },
  java,
  pseudocode,
  defaultInput: "5 | 0-1:2, 0-3:6, 1-2:3, 1-3:8, 1-4:5, 2-4:7, 3-4:9",
  inputHint: "vertices (2–6) | weighted edges u-v:w, e.g. 5 | 0-1:2, 0-3:6, 1-2:3, 1-3:8, 1-4:5, 2-4:7, 3-4:9",
  presets: [
    { label: "5-node MST", input: "5 | 0-1:2, 0-3:6, 1-2:3, 1-3:8, 1-4:5, 2-4:7, 3-4:9" },
    { label: "4-node cycle", input: "4 | 0-1:1, 1-2:2, 2-3:3, 3-0:4, 0-2:5" },
    { label: "Diamond + tail", input: "5 | 0-1:4, 0-2:1, 1-2:2, 1-3:5, 2-3:3, 3-4:2" },
    { label: "Disconnected forest", input: "5 | 0-1:3, 1-2:2, 3-4:4" },
  ],
  parseInput: (raw) => parseWGraphInput(raw, { minN: 2, maxN: 6, maxEdges: 10, minW: 1, maxW: 20, example: "5 | 0-1:2, 0-3:6, 1-2:3, 1-3:8, 1-4:5, 2-4:7, 3-4:9" }),
  trace,
};

export default kruskal;
