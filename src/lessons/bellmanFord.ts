import { GraphTracer } from "../engine/graphTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { eId, makeNodes, makeWEdges, parseWGraphInput, vId, type WGraphInput } from "./graphKit";
import { strip } from "./recKit";

const INF_VAL = 1_000_000_000;

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class BellmanFord {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 4; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1, 4}, {0, 2, 5}, {1, 2, -3}, {2, 3, 2}};"],
  ["dist", "        int[] dist = new int[n];"],
  ["inf", "        int INF = 1_000_000_000;"],
  ["fill", "        Arrays.fill(dist, INF);"],
  ["d0", "        dist[0] = 0;"],
  ["pfor", "        for (int pass = 1; pass < n; pass++) {"],
  ["efor", "            for (int[] e : edges) {"],
  ["uvw", "                int u = e[0], v = e[1], w = e[2];"],
  ["ifrel", "                if (dist[u] < INF && dist[u] + w < dist[v]) {"],
  ["upd", "                    dist[v] = dist[u] + w;"],
  ["endif", "                }"],
  ["ende", "            }"],
  ["endp", "        }"],
  ["neg", "        boolean negCycle = false;"],
  ["cfor", "        for (int[] e : edges) {"],
  ["ifneg", "            if (dist[e[0]] < INF && dist[e[0]] + e[2] < dist[e[1]]) {"],
  ["setn", "                negCycle = true;"],
  ["endn", "            }"],
  ["endc", "        }"],
  ["print", "        System.out.println(negCycle ? \"negative cycle\" : \"dist = \" + Arrays.toString(dist));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  SET edges TO the directed weighted edges (negative weights allowed)"],
  ["fill", "  FILL dist with INF, then SET dist[0] TO 0"],
  ["pfor", "  REPEAT pass FROM 1 TO n − 1"],
  ["efor", "    REPEAT for each directed edge (u → v, weight w)"],
  ["ifrel", "      IF u is reachable AND dist[u] + w < dist[v] THEN"],
  ["upd", "        SET dist[v] TO dist[u] + w"],
  ["neg", "  SET negCycle TO false"],
  ["cfor", "  REPEAT one extra pass over all edges"],
  ["ifneg", "    IF an edge can still relax THEN"],
  ["setn", "      SET negCycle TO true"],
  ["print", "  PRINT \"negative cycle\" or final distances"],
];

export function reference({ n, edges }: WGraphInput): { negCycle: boolean; dist: number[] } {
  const dist = Array(n).fill(INF_VAL);
  dist[0] = 0;
  for (let pass = 1; pass < n; pass++) {
    for (const [u, v, w] of edges) {
      if (dist[u] < INF_VAL && dist[u] + w < dist[v]) dist[v] = dist[u] + w;
    }
  }
  let negCycle = false;
  for (const [u, v, w] of edges) {
    if (dist[u] < INF_VAL && dist[u] + w < dist[v]) negCycle = true;
  }
  return { negCycle, dist };
}

export function trace({ n, edges }: WGraphInput): Step[] {
  const dist = Array(n).fill(INF_VAL);
  const t = new GraphTracer(
    makeNodes(n, () => ({ dist: "∞" })),
    makeWEdges(edges, true),
  );
  const showD = (d: number) => (d >= INF_VAL ? "∞" : d);

  const sync = (activeEdge?: number, uPtr?: number, vPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) states[k] = dist[k] < INF_VAL ? "done" : "ruled";
    if (vPtr !== undefined) states[vPtr] = "active";
    t.strips = [
      strip("dist", dist.map(showD), states, { ...(uPtr !== undefined ? { u: uPtr } : {}), ...(vPtr !== undefined ? { v: vPtr } : {}) }),
    ];
    t.side = {
      title: "Directed Edges",
      items: edges.map(([u, v, w], k) => ({
        id: `edge-${k}`,
        label: `${u} → ${v}`,
        sub: `w=${w}`,
        state: activeEdge === k ? "active" : "default",
      })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Bellman-Ford handles negative edge weights by relaxing every edge n − 1 times. An extra pass detects negative-weight cycles.` });
  t.emit({ line: "edges", tag: "CONCEPT", say: `${edges.length} directed edge${edges.length === 1 ? "" : "s"}.` });
  dist[0] = 0;
  t.setDist(vId(0), 0);
  t.setNodeState(vId(0), "done");
  sync();
  t.emit({ line: "fill", tag: "UPDATE", say: "dist[0] = 0; all other distances start at INF." });

  const pctx = (pass: number, fin: boolean): LoopCtx => ({ id: "for-pass", label: "for pass", iteration: fin ? Math.max(n - 1, 0) : pass, total: Math.max(n - 1, 0), vars: { pass }, finished: fin });
  for (let pass = 1; ; pass++) {
    const go = pass < n;
    t.vars.pass = pass;
    t.loops = [pctx(pass, !go)];
    if (!go) {
      sync();
      t.emit({ line: "pfor", tag: "NOTICE", say: `pass = ${pass}: all n − 1 relaxation passes finished.` });
      break;
    }
    t.emit({ line: "pfor", tag: "LOOP", say: `Pass ${pass} of ${n - 1}: try relaxing every edge.` });
    const ectx = (k: number, fin: boolean): LoopCtx => ({ id: "for-e", label: "for e in edges", iteration: fin ? edges.length : k + 1, total: edges.length, vars: { e: fin ? "–" : `${edges[k][0]}→${edges[k][1]}` }, finished: fin });
    for (let k = 0; ; k++) {
      const ge = k < edges.length;
      t.loops = [pctx(pass, false), ectx(k, !ge)];
      if (!ge) {
        t.tags = {};
        delete t.vars.u;
        delete t.vars.v;
        delete t.vars.w;
        sync();
        t.emit({ line: "efor", tag: "NOTICE", say: `End of pass ${pass}.` });
        break;
      }
      const [u, v, w] = edges[k];
      const eid = eId(u, v, true);
      t.vars.u = u;
      t.vars.v = v;
      t.vars.w = w;
      t.tag("u", vId(u));
      t.tag("v", vId(v));
      const can = dist[u] < INF_VAL && dist[u] + w < dist[v];
      t.pushOp({ t: "compare", a: { id: vId(u) }, b: { id: vId(v) }, result: can, text: `${showD(dist[u])} + ${w} < ${showD(dist[v])}` });
      sync(k, u, v);
      t.emit({ line: "efor", tag: "LOOP", say: `Check edge ${u} → ${v} (weight ${w}).` });
      t.emit({
        line: "ifrel",
        tag: "COMPARE",
        say: can
          ? `dist[${u}] + (${w}) = ${dist[u] + w} < ${showD(dist[v])} → true! Relax edge.`
          : dist[u] >= INF_VAL
            ? `dist[${u}] is INF, cannot relax yet.`
            : `${dist[u] + w} < ${showD(dist[v])} → false.`,
      });
      if (can) {
        dist[v] = dist[u] + w;
        t.setDist(vId(v), dist[v]);
        t.setNodeState(vId(v), "moved");
        t.setEdgeState(eid, "done");
        sync(k, u, v);
        t.emit({ line: "upd", tag: "UPDATE", say: `dist[${v}] = ${dist[v]}.` });
      }
    }
  }

  delete t.vars.pass;
  let negCycle = false;
  t.vars.negCycle = false;
  t.loops = [];
  sync();
  t.emit({ line: "neg", tag: "UPDATE", say: "Check for negative-weight cycles reachable from 0." });

  for (let k = 0; k < edges.length; k++) {
    const [u, v, w] = edges[k];
    const eid = eId(u, v, true);
    t.loops = [{ id: "for-c", label: "cycle check", iteration: k + 1, total: edges.length, vars: { e: `${u}→${v}` }, finished: false }];
    const still = dist[u] < INF_VAL && dist[u] + w < dist[v];
    sync(k, u, v);
    t.emit({ line: "cfor", tag: "LOOP", say: `Check edge ${u} → ${v} (${w}) after n − 1 passes.` });
    t.emit({ line: "ifneg", tag: "COMPARE", say: still ? `Still improves (${dist[u] + w} < ${dist[v]}) → negative cycle detected!` : "Does not improve." });
    if (still) {
      negCycle = true;
      t.vars.negCycle = true;
      t.setEdgeState(eid, "error");
      t.setNodeState(vId(v), "error");
      sync(k, u, v);
      t.emit({ line: "setn", tag: "RESULT", say: "negCycle = true!" });
    }
  }
  t.loops = [{ id: "for-c", label: "cycle check", iteration: edges.length, total: edges.length, vars: { e: "–" }, finished: true }];
  t.tags = {};
  sync();
  const out = negCycle ? "negative cycle" : `dist = [${dist.join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${out}.`, output: [out] });
  return t.steps;
}

export const bellmanFord: Lesson<WGraphInput> = {
  slug: "bellman-ford",
  title: "Bellman-Ford",
  category: "Graphs",
  difficulty: "Hard",
  intro:
    "Unlike Dijkstra, Bellman-Ford works even with negative edge weights. It performs V − 1 full passes over all directed edges, relaxing each one. Any edge that can still shrink a distance on pass V proves a negative-weight cycle exists.",
  notice:
    "Watch negative weights pull distances down across passes. If an edge still relaxes in the final check pass, it turns red to flag a negative cycle.",
  complexity: {
    time: "O(V · E)",
    space: "O(V)",
    why: "It runs V − 1 passes over all E edges, plus one extra E-edge check pass.",
  },
  java,
  pseudocode,
  defaultInput: "4 | 0-1:4, 0-2:5, 1-2:-3, 2-3:2",
  inputHint: "vertices (2–5) | directed edges u-v:w (-10..20), e.g. 4 | 0-1:4, 0-2:5, 1-2:-3, 2-3:2",
  presets: [
    { label: "Negative weight (1→2:-3)", input: "4 | 0-1:4, 0-2:5, 1-2:-3, 2-3:2" },
    { label: "Negative cycle!", input: "4 | 0-1:1, 1-2:-2, 2-1:-1, 2-3:3" },
    { label: "Positive weights", input: "4 | 0-1:5, 0-2:2, 2-1:1, 1-3:3" },
    { label: "5-vertex chain", input: "5 | 0-1:6, 0-2:7, 1-3:5, 2-3:-4, 3-4:2" },
  ],
  parseInput: (raw) => parseWGraphInput(raw, { minN: 2, maxN: 5, maxEdges: 8, directed: true, minW: -10, maxW: 20, example: "4 | 0-1:4, 0-2:5, 1-2:-3, 2-3:2" }),
  trace,
};

export default bellmanFord;
