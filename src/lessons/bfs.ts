import { GraphTracer } from "../engine/graphTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { adjListOf, eId, makeEdges, makeNodes, parseGraphInput, vId, type GraphInput } from "./graphKit";
import { strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.ArrayDeque;"],
  ["import2", "import java.util.ArrayList;"],
  ["import3", "import java.util.Arrays;"],
  ["import4", "import java.util.List;"],
  ["import5", "import java.util.Queue;"],
  ["blank0", ""],
  ["class", "public class BFS {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 6; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1}, {0, 2}, {1, 3}, {1, 4}, {2, 4}, {3, 5}, {4, 5}};"],
  ["adj", "        List<List<Integer>> adj = new ArrayList<>();"],
  ["adjf", "        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());"],
  ["adje", "        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }"],
  ["dist", "        int[] dist = new int[n];"],
  ["fill", "        Arrays.fill(dist, -1);"],
  ["q", "        Queue<Integer> q = new ArrayDeque<>();"],
  ["d0", "        dist[0] = 0;"],
  ["offer0", "        q.offer(0);"],
  ["while", "        while (!q.isEmpty()) {"],
  ["poll", "            int u = q.poll();"],
  ["pnode", "            System.out.println(\"visit \" + u + \" dist=\" + dist[u]);"],
  ["forv", "            for (int v : adj.get(u)) {"],
  ["ifv", "                if (dist[v] == -1) {"],
  ["setd", "                    dist[v] = dist[u] + 1;"],
  ["offerv", "                    q.offer(v);"],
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
  ["edges", "  BUILD the undirected adjacency list adj"],
  ["dist", "  CREATE dist array of size n"],
  ["fill", "  FILL dist with −1 (unvisited)"],
  ["q", "  CREATE an empty queue q"],
  ["d0", "  SET dist[0] TO 0   (source vertex)"],
  ["offer0", "  ENQUEUE 0 into q"],
  ["while", "  REPEAT while q is not empty"],
  ["poll", "    DEQUEUE u from the front of q"],
  ["pnode", "    PRINT u and its distance"],
  ["forv", "    REPEAT for each neighbor v of u"],
  ["ifv", "      IF v has not been visited (dist[v] = −1) THEN"],
  ["setd", "        SET dist[v] TO dist[u] + 1"],
  ["offerv", "        ENQUEUE v into q   (frontier)"],
  ["print", "  PRINT the final distances"],
];

export function reference({ n, edges }: GraphInput): number[] {
  const adj = adjListOf(n, edges);
  const dist = Array(n).fill(-1);
  const q = [0];
  dist[0] = 0;
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    for (const v of adj[u]) {
      if (dist[v] === -1) {
        dist[v] = dist[u] + 1;
        q.push(v);
      }
    }
  }
  return dist;
}

export function trace({ n, edges }: GraphInput): Step[] {
  const adj = adjListOf(n, edges);
  const dist = Array(n).fill(-1);
  const done = Array(n).fill(false);
  const queue: number[] = [];
  const t = new GraphTracer(
    makeNodes(n, () => ({ dist: "–" })),
    makeEdges(edges),
  );

  const sync = (uPtr?: number, vPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) {
      states[k] = done[k] ? "done" : queue.includes(k) ? "active" : dist[k] === -1 ? "ruled" : "active";
    }
    if (uPtr !== undefined) states[uPtr] = "active";
    t.strips = [
      strip(
        "dist",
        dist.map((d) => (d === -1 ? "−1" : d)),
        states,
        { ...(uPtr !== undefined ? { u: uPtr } : {}), ...(vPtr !== undefined ? { v: vPtr } : {}) },
      ),
    ];
    t.side = {
      title: "Queue (FIFO)",
      items: queue.map((id, k) => ({
        id: `q-${id}`,
        label: `node ${id}`,
        sub: `d=${dist[id]}`,
        state: k === 0 ? "moved" : "default",
      })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Breadth-First Search (BFS) explores a graph layer by layer from vertex 0 using a FIFO queue, finding the shortest path (in edge count) to every reachable vertex.` });
  t.emit({ line: "edges", tag: "CONCEPT", say: `Build adjacency list from ${edges.length} undirected edge${edges.length === 1 ? "" : "s"}.` });
  sync();
  t.emit({ line: "fill", tag: "UPDATE", say: "Arrays.fill(dist, -1): −1 marks every vertex as unvisited." });
  t.emit({ line: "q", tag: "UPDATE", say: "Create an empty queue q for the frontier." });

  dist[0] = 0;
  t.setDist(vId(0), 0);
  t.setNodeState(vId(0), "moved");
  sync();
  t.emit({ line: "d0", tag: "UPDATE", say: "dist[0] = 0: the starting vertex is 0 edges away from itself." });

  queue.push(0);
  t.pushOp({ t: "enqueue", value: 0 });
  sync();
  t.emit({ line: "offer0", tag: "UPDATE", say: "q.offer(0): place vertex 0 into the queue as the initial frontier." });

  let order = 0;
  let wIter = 0;
  const wctx = (fin: boolean): LoopCtx => ({ id: "while", label: "while !q.isEmpty()", iteration: wIter, vars: { size: queue.length }, finished: fin });

  for (;;) {
    const go = queue.length > 0;
    if (go) wIter++;
    t.loops = [wctx(!go)];
    t.emit({ line: "while", tag: go ? "LOOP" : "NOTICE", say: go ? `q is not empty (size ${queue.length}): dequeue the next vertex.` : "q is empty → condition false. All reachable vertices have been visited!" });
    if (!go) break;

    const u = queue.shift()!;
    t.pushOp({ t: "dequeue", value: u });
    t.vars.u = u;
    t.tag("u", vId(u));
    t.setNodeState(vId(u), "active");
    t.setOrder(vId(u), ++order);
    sync(u);
    t.emit({ line: "poll", tag: "UPDATE", say: `u = q.poll() → ${u} (distance ${dist[u]}). This is the current vertex.` });

    t.emit({ line: "pnode", tag: "RESULT", say: `Visit vertex ${u} at distance ${dist[u]}.`, output: [`visit ${u} dist=${dist[u]}`] });

    const nbs = adj[u];
    const fctx = (k: number, fin: boolean): LoopCtx => ({ id: "for-v", label: "for v in adj[u]", iteration: fin ? nbs.length : k + 1, total: nbs.length, vars: { v: fin ? "–" : nbs[k] }, finished: fin });

    for (let k = 0; ; k++) {
      const gf = k < nbs.length;
      t.loops = [wctx(false), fctx(k, !gf)];
      if (!gf) {
        t.tag("v", undefined);
        delete t.vars.v;
        sync(u);
        t.emit({ line: "forv", tag: "NOTICE", say: `Finished checking all neighbors of ${u}.` });
        break;
      }
      const v = nbs[k];
      const eid = eId(u, v);
      t.vars.v = v;
      t.tag("v", vId(v));
      t.pushOp({ t: "compare", a: { id: vId(u) }, b: { id: vId(v) }, result: dist[v] === -1, text: `dist[${v}] == -1` });
      const prevEdge = t.edge(eid).state;
      t.setEdgeState(eid, undefined);
      sync(u, v);
      t.emit({ line: "forv", tag: "LOOP", say: `Inspect neighbor v = ${v} of ${u}.` });

      const unvisited = dist[v] === -1;
      t.emit({
        line: "ifv",
        tag: "COMPARE",
        say: unvisited ? `dist[${v}] == -1 → true: vertex ${v} is unvisited.` : `dist[${v}] == -1 → false: vertex ${v} was already discovered (dist = ${dist[v]}).`,
      });
      if (unvisited) {
        dist[v] = dist[u] + 1;
        t.setDist(vId(v), dist[v]);
        t.setNodeState(vId(v), "moved");
        t.setEdgeState(eid, "done");
        sync(u, v);
        t.emit({ line: "setd", tag: "UPDATE", say: `dist[${v}] = dist[${u}] + 1 = ${dist[v]}: update distance.` });

        queue.push(v);
        t.pushOp({ t: "enqueue", value: v });
        sync(u, v);
        t.emit({ line: "offerv", tag: "UPDATE", say: `q.offer(${v}): add ${v} to the frontier queue.` });
      } else if (prevEdge) {
        t.setEdgeState(eid, prevEdge);
      }
    }

    done[u] = true;
    t.setNodeState(vId(u), "done");
    t.tag("u", undefined);
    delete t.vars.u;
    sync();
  }

  t.loops = [];
  sync();
  const text = `dist = [${dist.join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `Prints ${text}.`, output: [text] });
  return t.steps;
}

export const bfs: Lesson<GraphInput> = {
  slug: "bfs",
  title: "BFS",
  category: "Graphs",
  difficulty: "Medium",
  intro:
    "Breadth-First Search visits vertices in order of increasing distance from the start vertex. By using a FIFO queue, every vertex at distance d is explored before any vertex at distance d + 1, guaranteeing shortest paths in unweighted graphs.",
  notice:
    "Active vertex is solid blue, frontier vertices waiting in the queue are light blue, and finished vertices turn green with their visit order badge. Watch the distance badges roll like odometers when a vertex is first discovered.",
  complexity: {
    time: "O(V + E)",
    space: "O(V)",
    why: "Every vertex is enqueued at most once and every edge is inspected at most twice (undirected). The queue and dist array hold V entries.",
  },
  java,
  pseudocode,
  defaultInput: "6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5",
  inputHint: "vertices (2–6) | edges u-v, e.g. 6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5",
  presets: [
    { label: "6-node mesh", input: "6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5" },
    { label: "Binary tree shape", input: "6 | 0-1, 0-2, 1-3, 1-4, 2-5" },
    { label: "Cycle + tail", input: "5 | 0-1, 1-2, 2-3, 3-0, 2-4" },
    { label: "Disconnected node", input: "5 | 0-1, 1-2, 3-4" },
  ],
  parseInput: (raw) => parseGraphInput(raw, { minN: 2, maxN: 6, maxEdges: 10, example: "6 | 0-1, 0-2, 1-3, 1-4, 2-4, 3-5, 4-5" }),
  trace,
};

export default bfs;
