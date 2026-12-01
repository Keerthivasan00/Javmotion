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
  ["class", "public class ConnectedComponents {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 6; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1}, {1, 2}, {3, 4}};"],
  ["adj", "        List<List<Integer>> adj = new ArrayList<>();"],
  ["init", "        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());"],
  ["fill", "        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }"],
  ["comp", "        int[] comp = new int[n];"],
  ["count", "        int count = 0;"],
  ["sfor", "        for (int s = 0; s < n; s++) {"],
  ["if0", "            if (comp[s] != 0) continue;"],
  ["inc", "            count++;"],
  ["q", "            Queue<Integer> q = new ArrayDeque<>();"],
  ["mark", "            comp[s] = count;"],
  ["offer", "            q.offer(s);"],
  ["while", "            while (!q.isEmpty()) {"],
  ["poll", "                int u = q.poll();"],
  ["forv", "                for (int v : adj.get(u)) {"],
  ["ifv", "                    if (comp[v] == 0) {"],
  ["setc", "                        comp[v] = count;"],
  ["offerv", "                        q.offer(v);"],
  ["endif", "                    }"],
  ["endv", "                }"],
  ["endw", "            }"],
  ["ends", "        }"],
  ["p1", "        System.out.println(\"components = \" + count);"],
  ["p2", "        System.out.println(\"comp = \" + Arrays.toString(comp));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  BUILD undirected adjacency list adj"],
  ["comp", "  CREATE comp array of size n (all 0 = unassigned)"],
  ["count", "  SET count TO 0"],
  ["sfor", "  REPEAT for each vertex s FROM 0 TO n − 1"],
  ["if0", "    IF s already has a component THEN skip it"],
  ["inc", "    INCREMENT count   (found a new component)"],
  ["q", "    CREATE queue q for BFS from s"],
  ["mark", "    ASSIGN s to component count and enqueue s"],
  ["while", "    REPEAT while q is not empty"],
  ["poll", "      DEQUEUE u"],
  ["forv", "      REPEAT for each neighbor v of u"],
  ["ifv", "        IF v has no component yet (comp[v] = 0) THEN"],
  ["setc", "          ASSIGN v to component count and enqueue v"],
  ["p1", "  PRINT total components count"],
  ["p2", "  PRINT component id of every vertex"],
];

export function reference({ n, edges }: GraphInput): { count: number; comp: number[] } {
  const adj = adjListOf(n, edges);
  const comp = Array(n).fill(0);
  let count = 0;
  for (let s = 0; s < n; s++) {
    if (comp[s] !== 0) continue;
    count++;
    const q = [s];
    comp[s] = count;
    for (let h = 0; h < q.length; h++) {
      for (const v of adj[q[h]]) {
        if (comp[v] === 0) {
          comp[v] = count;
          q.push(v);
        }
      }
    }
  }
  return { count, comp };
}

export function trace({ n, edges }: GraphInput): Step[] {
  const adj = adjListOf(n, edges);
  const comp = Array(n).fill(0);
  let count = 0;
  const queue: number[] = [];
  const t = new GraphTracer(makeNodes(n), makeEdges(edges));

  const sync = (sPtr?: number, uPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) states[k] = comp[k] === 0 ? "ruled" : comp[k] === count && queue.length ? "active" : "done";
    t.strips = [
      strip(
        "comp",
        comp,
        states,
        { ...(sPtr !== undefined ? { s: sPtr } : {}), ...(uPtr !== undefined ? { u: uPtr } : {}) },
      ),
    ];
    t.side = {
      title: "BFS Queue",
      items: queue.map((x, k) => ({ id: `q-${x}`, label: `node ${x}`, sub: `C${comp[x]}`, state: k === 0 ? "moved" : "default" })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Connected Components: split the graph into maximal connected islands by launching BFS from every unassigned vertex.` });
  t.emit({ line: "edges", tag: "CONCEPT", say: `${edges.length} edge${edges.length === 1 ? "" : "s"} in the graph.` });
  sync();
  t.emit({ line: "comp", tag: "UPDATE", say: "comp = new int[n]: 0 means the vertex does not belong to any component yet." });
  t.vars.count = count;
  t.emit({ line: "count", tag: "UPDATE", say: "count = 0: start with zero components discovered so far." });

  const sctx = (s: number, fin: boolean): LoopCtx => ({ id: "for-s", label: "for s (start)", iteration: fin ? n : s + 1, total: n, vars: { s }, finished: fin });
  for (let s = 0; ; s++) {
    const go = s < n;
    t.vars.s = s;
    t.loops = [sctx(s, !go)];
    if (!go) {
      t.tag("s", undefined);
      sync();
      t.emit({ line: "sfor", tag: "NOTICE", say: `s = ${s}: ${s} < ${n} → false. Every vertex now has its component number.` });
      break;
    }
    t.tag("s", vId(s));
    sync(s);
    t.emit({ line: "sfor", tag: "LOOP", say: `s = ${s}: check whether vertex ${s} needs a new component.` });

    const skip = comp[s] !== 0;
    t.emit({ line: "if0", tag: "COMPARE", say: skip ? `comp[${s}] != 0 (it is ${comp[s]}) → already visited, skip!` : `comp[${s}] == 0 → unvisited! Start a new component.` });
    if (skip) continue;

    count++;
    t.vars.count = count;
    t.emit({ line: "inc", tag: "UPDATE", say: `count++ → ${count}: discovered component #${count}.` });

    comp[s] = count;
    t.setSub(vId(s), `C${count}`);
    t.setNodeState(vId(s), "active");
    queue.push(s);
    t.pushOp({ t: "enqueue", value: s });
    sync(s);
    t.emit({ line: "mark", tag: "UPDATE", say: `comp[${s}] = ${count} and enqueue ${s}.` });

    let wIter = 0;
    const wctx = (fin: boolean): LoopCtx => ({ id: "while", label: "while !q.isEmpty()", iteration: wIter, vars: { size: queue.length }, finished: fin });
    for (;;) {
      const wgo = queue.length > 0;
      if (wgo) wIter++;
      t.loops = [sctx(s, false), wctx(!wgo)];
      t.emit({ line: "while", tag: wgo ? "LOOP" : "NOTICE", say: wgo ? `Queue has ${queue.length} vertex/vertices in component #${count}.` : `Component #${count} is complete!` });
      if (!wgo) break;

      const u = queue.shift()!;
      t.pushOp({ t: "dequeue", value: u });
      t.vars.u = u;
      t.tag("u", vId(u));
      sync(s, u);
      t.emit({ line: "poll", tag: "UPDATE", say: `u = q.poll() → ${u}.` });

      for (const v of adj[u]) {
        const eid = eId(u, v);
        t.vars.v = v;
        t.tag("v", vId(v));
        t.pushOp({ t: "compare", a: { id: vId(u) }, b: { id: vId(v) }, result: comp[v] === 0, text: `comp[${v}] == 0` });
        sync(s, u);
        t.emit({ line: "forv", tag: "LOOP", say: `Inspect neighbor v = ${v} of ${u}.` });
        const fresh = comp[v] === 0;
        t.emit({ line: "ifv", tag: "COMPARE", say: fresh ? `comp[${v}] == 0 → true: assign ${v} to component #${count}.` : `comp[${v}] == 0 → false: already in component #${comp[v]}.` });
        if (fresh) {
          comp[v] = count;
          t.setSub(vId(v), `C${count}`);
          t.setNodeState(vId(v), "moved");
          t.setEdgeState(eid, "done");
          queue.push(v);
          t.pushOp({ t: "enqueue", value: v });
          sync(s, u);
          t.emit({ line: "setc", tag: "UPDATE", say: `comp[${v}] = ${count} and q.offer(${v}).` });
        }
      }
      t.setNodeState(vId(u), "done");
      t.tag("v", undefined);
      t.tag("u", undefined);
      delete t.vars.v;
      delete t.vars.u;
    }
    for (let k = 0; k < n; k++) if (comp[k] === count) t.setNodeState(vId(k), "done");
  }

  delete t.vars.s;
  t.loops = [];
  t.tag("s", undefined);
  sync();
  const compText = `comp = [${comp.join(", ")}]`;
  t.emit({ line: "p1", tag: "RESULT", say: `Prints components = ${count}.`, output: [`components = ${count}`] });
  t.emit({ line: "p2", tag: "RESULT", say: `Prints ${compText}.`, output: [compText] });
  return t.steps;
}

export const connectedComponents: Lesson<GraphInput> = {
  slug: "connected-components",
  title: "Connected Components",
  category: "Graphs",
  difficulty: "Medium",
  intro:
    "An undirected graph can consist of several separate islands (connected components). Looping over every vertex and launching a BFS whenever we hit an unvisited one discovers and labels every island in one linear pass.",
  notice:
    "Each vertex gets a component label (C1, C2, ...) shown beneath it and in the comp[] strip. Isolated vertices still form their own component of size 1.",
  complexity: {
    time: "O(V + E)",
    space: "O(V)",
    why: "The outer loop checks every vertex once, and BFS visits each vertex and edge at most once across all components combined.",
  },
  java,
  pseudocode,
  defaultInput: "6 | 0-1, 1-2, 3-4",
  inputHint: "vertices (2–6) | edges u-v, e.g. 6 | 0-1, 1-2, 3-4",
  presets: [
    { label: "3 islands (6 nodes)", input: "6 | 0-1, 1-2, 3-4" },
    { label: "All connected", input: "5 | 0-1, 1-2, 2-3, 3-4" },
    { label: "Two pairs", input: "4 | 0-1, 2-3" },
    { label: "Isolated nodes", input: "4 | " },
  ],
  parseInput: (raw) => parseGraphInput(raw, { minN: 2, maxN: 6, maxEdges: 10, allowEmpty: true, example: "6 | 0-1, 1-2, 3-4" }),
  trace,
};

export default connectedComponents;
