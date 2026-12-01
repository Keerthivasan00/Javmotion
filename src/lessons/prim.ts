import { GraphTracer } from "../engine/graphTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { eId, makeNodes, makeWEdges, parseWGraphInput, vId, wAdjListOf, type WGraphInput } from "./graphKit";
import { strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.List;"],
  ["import3", "import java.util.PriorityQueue;"],
  ["blank0", ""],
  ["class", "public class Prim {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 5; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1, 2}, {0, 3, 6}, {1, 2, 3}, {1, 3, 8}, {1, 4, 5}, {2, 4, 7}, {3, 4, 9}};"],
  ["adj", "        List<List<int[]>> adj = new ArrayList<>();"],
  ["init", "        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());"],
  ["fill", "        for (int[] e : edges) { adj.get(e[0]).add(new int[]{e[1], e[2]}); adj.get(e[1]).add(new int[]{e[0], e[2]}); }"],
  ["in", "        boolean[] inMST = new boolean[n];"],
  ["pq", "        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));"],
  ["offer0", "        pq.offer(new int[]{0, 0, -1}); // {weight, node, parent}"],
  ["cost", "        int mstCost = 0;"],
  ["while", "        while (!pq.isEmpty()) {"],
  ["poll", "            int[] top = pq.poll();"],
  ["vars", "            int w = top[0], u = top[1], p = top[2];"],
  ["skip", "            if (inMST[u]) continue;"],
  ["take", "            inMST[u] = true;"],
  ["addc", "            mstCost += w;"],
  ["forv", "            for (int[] nb : adj.get(u)) {"],
  ["ifv", "                if (!inMST[nb[0]]) pq.offer(new int[]{nb[1], nb[0], u});"],
  ["endv", "            }"],
  ["endw", "        }"],
  ["print", "        System.out.println(\"MST cost = \" + mstCost);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  BUILD weighted undirected adjacency list adj"],
  ["in", "  CREATE inMST flags (all false)"],
  ["pq", "  CREATE min-priority queue pq ordered by edge weight"],
  ["offer0", "  PUSH (0, node 0, parent −1) into pq"],
  ["cost", "  SET mstCost TO 0"],
  ["while", "  REPEAT while pq is not empty"],
  ["poll", "    POP (w, u, p) with smallest weight w"],
  ["skip", "    IF u is already in MST THEN skip"],
  ["take", "    MARK u as inMST (connect edge p–u)"],
  ["addc", "    ADD w TO mstCost"],
  ["forv", "    REPEAT for each neighbor (v, weight) of u"],
  ["ifv", "      IF v is not in MST THEN push (weight, v, u) into pq"],
  ["print", "  PRINT mstCost"],
];

export function reference({ n, edges }: WGraphInput): number {
  const adj = wAdjListOf(n, edges);
  const inMST = Array(n).fill(false);
  const pq: [number, number, number][] = [[0, 0, -1]];
  let cost = 0;
  while (pq.length) {
    pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const [w, u] = pq.shift()!;
    if (inMST[u]) continue;
    inMST[u] = true;
    cost += w;
    for (const [v, wt] of adj[u]) if (!inMST[v]) pq.push([wt, v, u]);
  }
  return cost;
}

export function trace({ n, edges }: WGraphInput): Step[] {
  const adj = wAdjListOf(n, edges);
  const inMST = Array(n).fill(false);
  const pq: { id: string; w: number; u: number; p: number }[] = [];
  let seq = 0;
  let mstCost = 0;
  let order = 0;
  const t = new GraphTracer(makeNodes(n), makeWEdges(edges));

  const sync = (uPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) states[k] = inMST[k] ? "done" : "ruled";
    if (uPtr !== undefined) states[uPtr] = "active";
    t.strips = [
      strip("inMST", inMST.map((b) => (b ? "T" : "F")), states, uPtr !== undefined ? { u: uPtr } : {}),
    ];
    const sorted = [...pq].sort((a, b) => a.w - b.w || a.u - b.u);
    t.side = {
      title: "PriorityQueue (min w)",
      items: sorted.map((it, k) => ({
        id: it.id,
        label: it.p === -1 ? `node ${it.u}` : `${it.p}–${it.u}`,
        sub: `w=${it.w}`,
        state: k === 0 ? "moved" : inMST[it.u] ? "ruled" : "default",
      })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Prim's algorithm grows a single Minimum Spanning Tree outward from vertex 0, always picking the cheapest frontier edge connecting the MST to an outside vertex.` });
  sync();
  t.emit({ line: "in", tag: "UPDATE", say: "inMST = new boolean[n]: all false initially." });
  pq.push({ id: `pq-${++seq}`, w: 0, u: 0, p: -1 });
  t.pushOp({ t: "enqueue", value: "(0, 0)" });
  sync();
  t.emit({ line: "offer0", tag: "UPDATE", say: "Push (weight=0, node=0) to start the tree at vertex 0." });
  t.vars.mstCost = 0;
  t.emit({ line: "cost", tag: "UPDATE", say: "mstCost = 0." });

  let wIter = 0;
  const wctx = (fin: boolean): LoopCtx => ({ id: "while", label: "while !pq.isEmpty()", iteration: wIter, vars: { size: pq.length }, finished: fin });

  for (;;) {
    const go = pq.length > 0;
    if (go) wIter++;
    t.loops = [wctx(!go)];
    t.emit({ line: "while", tag: go ? "LOOP" : "NOTICE", say: go ? `pq has ${pq.length} candidate edge(s).` : "pq is empty: Prim's MST is complete!" });
    if (!go) break;

    pq.sort((a, b) => a.w - b.w || a.u - b.u);
    const top = pq.shift()!;
    t.pushOp({ t: "dequeue", value: top.u });
    const { w, u, p } = top;
    t.vars.w = w;
    t.vars.u = u;
    t.vars.p = p;
    t.tag("u", vId(u));
    sync(u);
    t.emit({ line: "poll", tag: "UPDATE", say: `Pop cheapest candidate: node ${u} with edge weight ${w}${p >= 0 ? ` (from ${p})` : ""}.` });

    const already = inMST[u];
    t.emit({ line: "skip", tag: "COMPARE", say: already ? `inMST[${u}] is true → ${u} is already in the tree, skip stale entry.` : `inMST[${u}] is false → add ${u} to the MST!` });
    if (already) continue;

    inMST[u] = true;
    t.setNodeState(vId(u), "active");
    t.setOrder(vId(u), ++order);
    if (p >= 0) t.setEdgeState(eId(p, u), "done");
    sync(u);
    t.emit({ line: "take", tag: "UPDATE", say: `inMST[${u}] = true${p >= 0 ? `: lock in edge ${p}–${u}` : ""}.` });

    mstCost += w;
    t.vars.mstCost = mstCost;
    t.emit({ line: "addc", tag: "UPDATE", say: `mstCost += ${w} → ${mstCost}.` });

    for (const [v, wt] of adj[u]) {
      t.vars.v = v;
      t.tag("v", vId(v));
      const fresh = !inMST[v];
      if (fresh) {
        pq.push({ id: `pq-${++seq}`, w: wt, u: v, p: u });
        t.pushOp({ t: "enqueue", value: v });
        if (t.node(vId(v)).state !== "done") t.setNodeState(vId(v), "moved");
      }
      sync(u);
      t.emit({ line: "ifv", tag: fresh ? "UPDATE" : "COMPARE", say: fresh ? `Neighbor ${v} not in MST: push (${u}–${v}, w=${wt}) into pq.` : `Neighbor ${v} is already in MST, ignore.` });
    }

    t.setNodeState(vId(u), "done");
    t.tag("v", undefined);
    t.tag("u", undefined);
    delete t.vars.v;
    delete t.vars.u;
    delete t.vars.w;
    delete t.vars.p;
  }

  t.loops = [];
  sync();
  const out = `MST cost = ${mstCost}`;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${out}.`, output: [out] });
  return t.steps;
}

export const prim: Lesson<WGraphInput> = {
  slug: "prim",
  title: "Prim",
  category: "Graphs",
  difficulty: "Hard",
  intro:
    "Prim's algorithm grows a Minimum Spanning Tree from a starting vertex like a spreading vine: at every step, a min-PriorityQueue picks the lightest edge connecting the growing tree to a vertex not yet in the tree.",
  notice:
    "Watch the green tree grow outward from vertex 0, while light-blue frontier nodes wait in the PriorityQueue. Stale heap entries for vertices already in the MST appear faint and are skipped.",
  complexity: {
    time: "O((V + E) log V)",
    space: "O(V + E)",
    why: "Each edge pushes at most once into the PriorityQueue of size O(E), taking O(log V) per heap operation.",
  },
  java,
  pseudocode,
  defaultInput: "5 | 0-1:2, 0-3:6, 1-2:3, 1-3:8, 1-4:5, 2-4:7, 3-4:9",
  inputHint: "vertices (2–6) | weighted edges u-v:w, e.g. 5 | 0-1:2, 0-3:6, 1-2:3, 1-3:8, 1-4:5, 2-4:7, 3-4:9",
  presets: [
    { label: "5-node MST", input: "5 | 0-1:2, 0-3:6, 1-2:3, 1-3:8, 1-4:5, 2-4:7, 3-4:9" },
    { label: "4-node cycle", input: "4 | 0-1:1, 1-2:2, 2-3:3, 3-0:4, 0-2:5" },
    { label: "Diamond + tail", input: "5 | 0-1:4, 0-2:1, 1-2:2, 1-3:5, 2-3:3, 3-4:2" },
    { label: "Star from 0", input: "5 | 0-1:3, 0-2:1, 0-3:4, 0-4:2" },
  ],
  parseInput: (raw) => parseWGraphInput(raw, { minN: 2, maxN: 6, maxEdges: 10, minW: 1, maxW: 20, example: "5 | 0-1:2, 0-3:6, 1-2:3, 1-3:8, 1-4:5, 2-4:7, 3-4:9" }),
  trace,
};

export default prim;
