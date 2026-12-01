import { GraphTracer } from "../engine/graphTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { eId, makeNodes, makeWEdges, parseWGraphInput, vId, wAdjListOf, type WGraphInput } from "./graphKit";
import { strip } from "./recKit";

const INF_VAL = 1_000_000_000;

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.Arrays;"],
  ["import3", "import java.util.List;"],
  ["import4", "import java.util.PriorityQueue;"],
  ["blank0", ""],
  ["class", "public class Dijkstra {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 5; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1, 4}, {0, 2, 1}, {2, 1, 2}, {1, 3, 1}, {2, 3, 5}, {3, 4, 3}};"],
  ["adj", "        List<List<int[]>> adj = new ArrayList<>();"],
  ["init", "        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());"],
  ["fill", "        for (int[] e : edges) { adj.get(e[0]).add(new int[]{e[1], e[2]}); adj.get(e[1]).add(new int[]{e[0], e[2]}); }"],
  ["dist", "        int[] dist = new int[n];"],
  ["dinf", "        Arrays.fill(dist, Integer.MAX_VALUE);"],
  ["d0", "        dist[0] = 0;"],
  ["pq", "        PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Integer.compare(a[0], b[0]) : Integer.compare(a[1], b[1]));"],
  ["offer0", "        pq.offer(new int[]{0, 0}); // {dist, node}"],
  ["while", "        while (!pq.isEmpty()) {"],
  ["poll", "            int[] top = pq.poll();"],
  ["uvars", "            int d = top[0], u = top[1];"],
  ["stale", "            if (d > dist[u]) continue;"],
  ["forv", "            for (int[] nb : adj.get(u)) {"],
  ["vw", "                int v = nb[0], w = nb[1];"],
  ["relax", "                if (dist[u] + w < dist[v]) {"],
  ["upd", "                    dist[v] = dist[u] + w;"],
  ["offerv", "                    pq.offer(new int[]{dist[v], v});"],
  ["endif", "                }"],
  ["endv", "            }"],
  ["endw", "        }"],
  ["print", "        System.out.println(\"dist = \" + Arrays.toString(dist));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  BUILD weighted undirected adjacency list adj"],
  ["dinf", "  FILL dist with ∞, then SET dist[0] TO 0"],
  ["pq", "  CREATE min-priority queue pq ordered by distance"],
  ["offer0", "  PUSH (0, vertex 0) into pq"],
  ["while", "  REPEAT while pq is not empty"],
  ["poll", "    POP (d, u) with the smallest distance d"],
  ["stale", "    IF d > dist[u] THEN skip stale entry"],
  ["forv", "    REPEAT for each neighbor (v, weight w) of u"],
  ["relax", "      IF dist[u] + w < dist[v] THEN   (shorter path found!)"],
  ["upd", "        SET dist[v] TO dist[u] + w"],
  ["offerv", "        PUSH (dist[v], v) into pq"],
  ["print", "  PRINT final shortest distances"],
];

export function reference({ n, edges }: WGraphInput): number[] {
  const adj = wAdjListOf(n, edges);
  const dist = Array(n).fill(INF_VAL);
  dist[0] = 0;
  const pq: [number, number][] = [[0, 0]];
  while (pq.length) {
    pq.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const [d, u] = pq.shift()!;
    if (d > dist[u]) continue;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        pq.push([dist[v], v]);
      }
    }
  }
  return dist;
}

export function trace({ n, edges }: WGraphInput): Step[] {
  const adj = wAdjListOf(n, edges);
  const dist = Array(n).fill(INF_VAL);
  const settled = Array(n).fill(false);
  const pq: { id: string; d: number; u: number }[] = [];
  let seq = 0;
  const t = new GraphTracer(
    makeNodes(n, () => ({ dist: "∞" })),
    makeWEdges(edges),
  );
  const showD = (d: number) => (d >= INF_VAL ? "∞" : d);

  const sync = (uPtr?: number, vPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) states[k] = settled[k] ? "done" : dist[k] < INF_VAL ? "default" : "ruled";
    if (uPtr !== undefined) states[uPtr] = "active";
    t.strips = [
      strip(
        "dist",
        dist.map(showD),
        states,
        { ...(uPtr !== undefined ? { u: uPtr } : {}), ...(vPtr !== undefined ? { v: vPtr } : {}) },
      ),
    ];
    const sorted = [...pq].sort((a, b) => a.d - b.d || a.u - b.u);
    t.side = {
      title: "PriorityQueue (min d)",
      items: sorted.map((it, k) => ({
        id: it.id,
        label: `node ${it.u}`,
        sub: `d=${it.d}`,
        state: k === 0 ? "moved" : it.d > dist[it.u] ? "ruled" : "default",
      })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Dijkstra's algorithm finds the shortest path from source 0 to every vertex in a non-negative weighted graph using a min-PriorityQueue.` });
  t.emit({ line: "edges", tag: "CONCEPT", say: `${edges.length} weighted edge${edges.length === 1 ? "" : "s"}.` });
  dist[0] = 0;
  t.setDist(vId(0), 0);
  t.setNodeState(vId(0), "moved");
  sync();
  t.emit({ line: "dinf", tag: "UPDATE", say: "Initialize all distances to ∞ except dist[0] = 0." });
  t.emit({ line: "pq", tag: "UPDATE", say: "Create min-PriorityQueue ordered by distance." });
  pq.push({ id: `pq-${++seq}`, d: 0, u: 0 });
  t.pushOp({ t: "enqueue", value: "(0, 0)" });
  sync();
  t.emit({ line: "offer0", tag: "UPDATE", say: "Push (dist=0, node=0) into pq." });

  let wIter = 0;
  const wctx = (fin: boolean): LoopCtx => ({ id: "while", label: "while !pq.isEmpty()", iteration: wIter, vars: { size: pq.length }, finished: fin });

  for (;;) {
    const go = pq.length > 0;
    if (go) wIter++;
    t.loops = [wctx(!go)];
    t.emit({ line: "while", tag: go ? "LOOP" : "NOTICE", say: go ? `pq has ${pq.length} entry/entries.` : "pq is empty: all shortest paths are finalized!" });
    if (!go) break;

    pq.sort((a, b) => a.d - b.d || a.u - b.u);
    const top = pq.shift()!;
    t.pushOp({ t: "dequeue", value: `(${top.d}, ${top.u})` });
    const d = top.d;
    const u = top.u;
    t.vars.d = d;
    t.vars.u = u;
    t.tag("u", vId(u));
    sync(u);
    t.emit({ line: "poll", tag: "UPDATE", say: `Pop smallest entry: d = ${d}, u = ${u}.` });

    const stale = d > dist[u];
    t.emit({ line: "stale", tag: "COMPARE", say: stale ? `d > dist[${u}] (${d} > ${dist[u]}) → stale entry, skip!` : `d == dist[${u}] (${d}) → settle vertex ${u}.` });
    if (stale) continue;

    settled[u] = true;
    t.setNodeState(vId(u), "active");
    sync(u);

    for (const [v, w] of adj[u]) {
      const eid = eId(u, v);
      t.vars.v = v;
      t.vars.w = w;
      t.tag("v", vId(v));
      const cand = dist[u] + w;
      const better = cand < dist[v];
      t.pushOp({ t: "compare", a: { id: vId(u) }, b: { id: vId(v) }, result: better, text: `${cand} < ${showD(dist[v])}` });
      sync(u, v);
      t.emit({ line: "forv", tag: "LOOP", say: `Check edge ${u}–${v} with weight ${w}.` });

      t.emit({
        line: "relax",
        tag: "COMPARE",
        say: better
          ? `dist[${u}] + ${w} = ${cand} < ${showD(dist[v])} → true! Found a shorter path to ${v}.`
          : `dist[${u}] + ${w} = ${cand} < ${showD(dist[v])} → false: keep existing ${showD(dist[v])}.`,
      });
      if (better) {
        dist[v] = cand;
        t.setDist(vId(v), cand);
        t.setNodeState(vId(v), "moved");
        t.setEdgeState(eid, "done");
        pq.push({ id: `pq-${++seq}`, d: cand, u: v });
        t.pushOp({ t: "enqueue", value: `(${cand}, ${v})` });
        sync(u, v);
        t.emit({ line: "upd", tag: "UPDATE", say: `Relaxation: dist[${v}] updates to ${cand} and (${cand}, ${v}) is pushed into pq.` });
      }
    }

    t.setNodeState(vId(u), "done");
    t.tag("v", undefined);
    t.tag("u", undefined);
    delete t.vars.v;
    delete t.vars.w;
    delete t.vars.u;
    delete t.vars.d;
  }

  t.loops = [];
  sync();
  const out = `dist = [${dist.map((x) => (x >= INF_VAL ? 2147483647 : x)).join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${out}.`, output: [out] });
  return t.steps;
}

export const dijkstra: Lesson<WGraphInput> = {
  slug: "dijkstra",
  title: "Dijkstra",
  category: "Graphs",
  difficulty: "Hard",
  intro:
    "Dijkstra's algorithm computes shortest paths from a source vertex when all edge weights are non-negative. At each step, a min-PriorityQueue picks the unsettled vertex with the smallest tentative distance and relaxes its outgoing edges.",
  notice:
    "Watch the distance badges below vertices roll with an odometer animation whenever an edge relaxes to a shorter path. Stale entries still sitting in the PriorityQueue are dimmed and skipped when popped.",
  complexity: {
    time: "O((V + E) log V)",
    space: "O(V + E)",
    why: "Each relaxation pushes into the min-heap of size at most E, taking O(log V) per heap operation.",
  },
  java,
  pseudocode,
  defaultInput: "5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3",
  inputHint: "vertices (2–6) | weighted edges u-v:w, e.g. 5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3",
  presets: [
    { label: "5-node shortest path", input: "5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3" },
    { label: "Detour beats direct", input: "4 | 0-1:10, 0-2:2, 2-3:2, 3-1:2" },
    { label: "Diamond weights", input: "4 | 0-1:1, 0-2:4, 1-3:5, 2-3:1" },
    { label: "6-node network", input: "6 | 0-1:2, 0-2:5, 1-2:1, 1-3:4, 2-4:2, 3-5:1, 4-5:3" },
  ],
  parseInput: (raw) => parseWGraphInput(raw, { minN: 2, maxN: 6, maxEdges: 10, minW: 1, maxW: 20, example: "5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3" }),
  trace,
};

export default dijkstra;
