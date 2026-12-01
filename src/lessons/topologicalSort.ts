import { GraphTracer } from "../engine/graphTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { adjListOf, eId, makeEdges, makeNodes, parseGraphInput, vId, type GraphInput } from "./graphKit";
import { strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.ArrayDeque;"],
  ["import2", "import java.util.ArrayList;"],
  ["import3", "import java.util.List;"],
  ["import4", "import java.util.Queue;"],
  ["blank0", ""],
  ["class", "public class TopologicalSort {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 6; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{5, 2}, {5, 0}, {4, 0}, {4, 1}, {2, 3}, {3, 1}};"],
  ["adj", "        List<List<Integer>> adj = new ArrayList<>();"],
  ["ind", "        int[] inDeg = new int[n];"],
  ["init", "        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());"],
  ["fill", "        for (int[] e : edges) { adj.get(e[0]).add(e[1]); inDeg[e[1]]++; }"],
  ["q", "        Queue<Integer> q = new ArrayDeque<>();"],
  ["qfor", "        for (int i = 0; i < n; i++) {"],
  ["if0", "            if (inDeg[i] == 0) q.offer(i);"],
  ["endq", "        }"],
  ["order", "        List<Integer> order = new ArrayList<>();"],
  ["while", "        while (!q.isEmpty()) {"],
  ["poll", "            int u = q.poll();"],
  ["add", "            order.add(u);"],
  ["forv", "            for (int v : adj.get(u)) {"],
  ["dec", "                inDeg[v]--;"],
  ["ifz", "                if (inDeg[v] == 0) q.offer(v);"],
  ["endv", "            }"],
  ["endw", "        }"],
  ["print", "        System.out.println(order.size() == n ? \"order = \" + order : \"cycle detected\");"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  SET edges TO the directed dependency edges"],
  ["fill", "  BUILD adjacency list adj AND count inDeg[v] for every vertex"],
  ["q", "  CREATE an empty queue q"],
  ["qfor", "  REPEAT for each vertex i FROM 0 TO n − 1"],
  ["if0", "    IF inDeg[i] = 0 THEN enqueue i   (no prerequisites)"],
  ["order", "  CREATE empty result list order"],
  ["while", "  REPEAT while q is not empty"],
  ["poll", "    DEQUEUE u from q"],
  ["add", "    APPEND u to order"],
  ["forv", "    REPEAT for each neighbor v of u"],
  ["dec", "      DECREMENT inDeg[v]   (prerequisite u is done)"],
  ["ifz", "      IF inDeg[v] = 0 THEN enqueue v"],
  ["print", "  PRINT order (or \"cycle detected\" if fewer than n vertices)"],
];

export function reference({ n, edges }: GraphInput): { order: number[]; ok: boolean } {
  const adj = adjListOf(n, edges, true);
  const inDeg = Array(n).fill(0);
  for (const [, v] of edges) inDeg[v]++;
  const q: number[] = [];
  for (let i = 0; i < n; i++) if (inDeg[i] === 0) q.push(i);
  const order: number[] = [];
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    order.push(u);
    for (const v of adj[u]) {
      inDeg[v]--;
      if (inDeg[v] === 0) q.push(v);
    }
  }
  return { order, ok: order.length === n };
}

export function trace({ n, edges }: GraphInput): Step[] {
  const adj = adjListOf(n, edges, true);
  const inDeg = Array(n).fill(0);
  for (const [, v] of edges) inDeg[v]++;
  const done = Array(n).fill(false);
  const queue: number[] = [];
  const order: number[] = [];
  const t = new GraphTracer(
    makeNodes(n, (u) => ({ sub: `in=${inDeg[u]}` })),
    makeEdges(edges, true),
    "dag",
  );

  const sync = (iPtr?: number, vPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) states[k] = done[k] ? "done" : queue.includes(k) ? "active" : "default";
    for (let k = 0; k < n; k++) t.setSub(vId(k), `in=${inDeg[k]}`);
    t.strips = [
      strip("inDeg", inDeg, states, { ...(iPtr !== undefined ? { i: iPtr } : {}), ...(vPtr !== undefined ? { v: vPtr } : {}) }),
      strip("order", order.length ? order : ["∅"], order.length ? Object.fromEntries(order.map((_, k) => [k, "done" as const])) : { 0: "ruled" }),
    ];
    t.side = {
      title: "Ready Queue (in=0)",
      items: queue.map((x, k) => ({ id: `q-${x}`, label: `node ${x}`, state: k === 0 ? "moved" : "default" })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Topological Sort (Kahn's algorithm): order vertices of a DAG so every edge u → v puts u before v. Start with vertices whose in-degree is 0.` });
  sync();
  t.emit({ line: "fill", tag: "UPDATE", say: `Count incoming edges for every vertex: inDeg = [${inDeg.join(", ")}].` });
  t.emit({ line: "q", tag: "UPDATE", say: "Create empty queue q for vertices with in-degree 0." });

  const qctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [qctx(i, !go)];
    if (!go) {
      t.tag("i", undefined);
      sync();
      t.emit({ line: "qfor", tag: "NOTICE", say: `Initial scan done. Ready queue: [${queue.join(", ")}].` });
      break;
    }
    t.tag("i", vId(i));
    sync(i);
    t.emit({ line: "qfor", tag: "LOOP", say: `i = ${i}: check if inDeg[${i}] == 0.` });
    const ready = inDeg[i] === 0;
    if (ready) {
      queue.push(i);
      t.pushOp({ t: "enqueue", value: i });
      t.setNodeState(vId(i), "moved");
    }
    sync(i);
    t.emit({ line: "if0", tag: ready ? "UPDATE" : "COMPARE", say: ready ? `inDeg[${i}] == 0 → true: enqueue ${i}.` : `inDeg[${i}] = ${inDeg[i]} ≠ 0 → wait for prerequisites.` });
  }
  delete t.vars.i;
  t.emit({ line: "order", tag: "UPDATE", say: "Create empty output list order." });

  let wIter = 0;
  const wctx = (fin: boolean): LoopCtx => ({ id: "while", label: "while !q.isEmpty()", iteration: wIter, vars: { size: queue.length }, finished: fin });
  for (;;) {
    const go = queue.length > 0;
    if (go) wIter++;
    t.loops = [wctx(!go)];
    t.emit({ line: "while", tag: go ? "LOOP" : "NOTICE", say: go ? `q has ${queue.length} ready vertex/vertices.` : "q is empty: topological pass finished." });
    if (!go) break;

    const u = queue.shift()!;
    t.pushOp({ t: "dequeue", value: u });
    t.vars.u = u;
    t.tag("u", vId(u));
    t.setNodeState(vId(u), "active");
    sync();
    t.emit({ line: "poll", tag: "UPDATE", say: `u = q.poll() → ${u}.` });

    order.push(u);
    done[u] = true;
    t.setOrder(vId(u), order.length);
    sync();
    t.emit({ line: "add", tag: "UPDATE", say: `order.add(${u}) → [${order.join(", ")}].` });

    for (const v of adj[u]) {
      const eid = eId(u, v, true);
      t.vars.v = v;
      t.tag("v", vId(v));
      t.setEdgeState(eid, "active");
      sync(undefined, v);
      t.emit({ line: "forv", tag: "LOOP", say: `Check outgoing edge ${u} → ${v}.` });

      inDeg[v]--;
      t.setEdgeState(eid, "done");
      sync(undefined, v);
      t.emit({ line: "dec", tag: "UPDATE", say: `inDeg[${v}]-- → ${inDeg[v]}: prerequisite ${u} is completed.` });

      const ready = inDeg[v] === 0;
      if (ready) {
        queue.push(v);
        t.pushOp({ t: "enqueue", value: v });
        t.setNodeState(vId(v), "moved");
      }
      sync(undefined, v);
      t.emit({ line: "ifz", tag: ready ? "UPDATE" : "COMPARE", say: ready ? `inDeg[${v}] == 0 → true! Enqueue ${v}.` : `inDeg[${v}] = ${inDeg[v]} > 0 → still waiting.` });
    }
    t.setNodeState(vId(u), "done");
    t.tag("v", undefined);
    t.tag("u", undefined);
    delete t.vars.v;
    delete t.vars.u;
  }

  t.loops = [];
  sync();
  const out = order.length === n ? `order = [${order.join(", ")}]` : "cycle detected";
  t.emit({ line: "print", tag: "RESULT", say: order.length === n ? `Prints ${out}: valid topological ordering!` : `Only ${order.length} of ${n} vertices placed — a cycle blocks the rest.`, output: [out] });
  return t.steps;
}

export const topologicalSort: Lesson<GraphInput> = {
  slug: "topological-sort",
  title: "Topological Sort",
  category: "Graphs",
  difficulty: "Medium",
  intro:
    "Topological sorting orders a directed acyclic graph (DAG) so every edge u → v has u before v — like scheduling courses after their prerequisites. Kahn's algorithm repeatedly picks any vertex with in-degree 0 and reduces its neighbors' in-degrees.",
  notice:
    "Vertices are laid out left-to-right in DAG layers. Each node shows its current in-degree (in=...) below it; when in=0, it enters the ready queue on the right.",
  complexity: {
    time: "O(V + E)",
    space: "O(V)",
    why: "Each vertex is enqueued/dequeued at most once and every edge decrements one in-degree once.",
  },
  java,
  pseudocode,
  defaultInput: "6 | 5-2, 5-0, 4-0, 4-1, 2-3, 3-1",
  inputHint: "vertices (2–6) | directed edges u-v, e.g. 6 | 5-2, 5-0, 4-0, 4-1, 2-3, 3-1",
  presets: [
    { label: "6-node DAG", input: "6 | 5-2, 5-0, 4-0, 4-1, 2-3, 3-1" },
    { label: "Build pipeline", input: "5 | 0-1, 0-2, 1-3, 2-3, 3-4" },
    { label: "Chain 0→1→2→3", input: "4 | 0-1, 1-2, 2-3" },
    { label: "Cycle (impossible)", input: "4 | 0-1, 1-2, 2-0, 2-3" },
  ],
  parseInput: (raw) => parseGraphInput(raw, { minN: 2, maxN: 6, maxEdges: 10, directed: true, example: "6 | 5-2, 5-0, 4-0, 4-1, 2-3, 3-1" }),
  trace,
};

export default topologicalSort;
