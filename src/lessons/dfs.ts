import { GraphTracer } from "../engine/graphTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { adjListOf, eId, makeEdges, makeNodes, parseGraphInput, vId, type GraphInput } from "./graphKit";
import { strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.List;"],
  ["blank0", ""],
  ["class", "public class DFS {"],
  ["adj", "    static List<List<Integer>> adj = new ArrayList<>();"],
  ["vis", "    static boolean[] vis;"],
  ["blank1", ""],
  ["decl", "    static void dfs(int u) {"],
  ["mark", "        vis[u] = true;"],
  ["pnode", "        System.out.println(\"visit \" + u);"],
  ["forv", "        for (int v : adj.get(u)) {"],
  ["ifv", "            if (!vis[v]) {"],
  ["rec", "                dfs(v);"],
  ["endif", "            }"],
  ["endv", "        }"],
  ["end", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 6; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1}, {0, 2}, {1, 3}, {1, 4}, {2, 5}};"],
  ["init", "        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());"],
  ["fill", "        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }"],
  ["visinit", "        vis = new boolean[n];"],
  ["go", "        dfs(0);"],
  ["done", "        System.out.println(\"done\");"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["decl", "FUNCTION dfs(u)"],
  ["mark", "  MARK u as visited"],
  ["pnode", "  PRINT u"],
  ["forv", "  REPEAT for each neighbor v of u"],
  ["ifv", "    IF v is not visited THEN"],
  ["rec", "      CALL dfs(v)   (go deeper)"],
  ["end", "  END FUNCTION (backtrack)"],
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  BUILD the undirected adjacency list adj"],
  ["visinit", "  CREATE visited flags vis (all false)"],
  ["go", "  CALL dfs(0)"],
  ["done", "  PRINT \"done\""],
];

export function reference({ n, edges }: GraphInput): string[] {
  const adj = adjListOf(n, edges);
  const vis = Array(n).fill(false);
  const out: string[] = [];
  const go = (u: number) => {
    vis[u] = true;
    out.push(`visit ${u}`);
    for (const v of adj[u]) if (!vis[v]) go(v);
  };
  go(0);
  out.push("done");
  return out;
}

export function trace({ n, edges }: GraphInput): Step[] {
  const adj = adjListOf(n, edges);
  const vis = Array(n).fill(false);
  const finished = Array(n).fill(false);
  const stack: number[] = [];
  const t = new GraphTracer(makeNodes(n), makeEdges(edges));
  let order = 0;

  const sync = (uPtr?: number, vPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) states[k] = finished[k] ? "done" : vis[k] ? "active" : "ruled";
    t.strips = [
      strip(
        "vis",
        vis.map((b) => (b ? "T" : "F")),
        states,
        { ...(uPtr !== undefined ? { u: uPtr } : {}), ...(vPtr !== undefined ? { v: vPtr } : {}) },
      ),
    ];
    t.side = {
      title: "Call Stack (DFS)",
      items: [...stack].reverse().map((id, k) => ({
        id: `s-${id}`,
        label: `dfs(${id})`,
        sub: k === 0 ? "top" : "wait",
        state: k === 0 ? "active" : "default",
      })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Depth-First Search (DFS) plunges as deep as possible along each branch before backtracking to try another neighbor.` });
  t.emit({ line: "edges", tag: "CONCEPT", say: `Build adjacency list from ${edges.length} edge${edges.length === 1 ? "" : "s"}.` });
  sync();
  t.emit({ line: "visinit", tag: "UPDATE", say: "vis = new boolean[n]: all false initially." });

  const loopStack: LoopCtx[] = [];

  function dfs(u: number): void {
    stack.push(u);
    t.pushOp({ t: "push", value: u });
    vis[u] = true;
    t.vars.u = u;
    t.tag("u", vId(u));
    t.setNodeState(vId(u), "active");
    t.setOrder(vId(u), ++order);
    sync(u);
    t.emit({ line: "mark", tag: "UPDATE", say: `vis[${u}] = true: enter vertex ${u} (order #${order}).` });
    t.emit({ line: "pnode", tag: "RESULT", say: `Prints visit ${u}.`, output: [`visit ${u}`] });

    const nbs = adj[u];
    const depth = loopStack.length;
    for (let k = 0; ; k++) {
      const go = k < nbs.length;
      loopStack[depth] = { id: `for-${depth}`, label: `dfs(${u}): for v`, iteration: go ? k + 1 : nbs.length, total: nbs.length, vars: { v: go ? nbs[k] : "–" }, finished: !go };
      t.loops = loopStack.map((l) => ({ ...l }));
      if (!go) {
        t.tag("v", undefined);
        delete t.vars.v;
        sync(u);
        t.emit({ line: "forv", tag: "NOTICE", say: `All neighbors of ${u} have been checked.` });
        break;
      }
      const v = nbs[k];
      const eid = eId(u, v);
      t.vars.v = v;
      t.tag("v", vId(v));
      t.pushOp({ t: "compare", a: { id: vId(u) }, b: { id: vId(v) }, result: !vis[v], text: `!vis[${v}]` });
      sync(u, v);
      t.emit({ line: "forv", tag: "LOOP", say: `Check neighbor v = ${v} of ${u}.` });

      const fresh = !vis[v];
      t.emit({ line: "ifv", tag: "COMPARE", say: fresh ? `!vis[${v}] → true: ${v} is unvisited, recurse into dfs(${v}).` : `!vis[${v}] → false: ${v} was already visited, skip.` });
      if (fresh) {
        t.setEdgeState(eid, "done");
        t.emit({ line: "rec", tag: "LOOP", say: `Call dfs(${v}): pause dfs(${u}) on the stack.` });
        dfs(v);
        t.vars.u = u;
        t.tag("u", vId(u));
        t.tag("v", undefined);
        delete t.vars.v;
        sync(u);
      }
    }

    loopStack.length = depth;
    t.loops = loopStack.map((l) => ({ ...l }));
    finished[u] = true;
    t.setNodeState(vId(u), "done");
    stack.pop();
    t.pushOp({ t: "pop", value: u });
    sync(stack[stack.length - 1]);
    t.emit({ line: "end", tag: "RESULT", say: `dfs(${u}) finishes and backtracks to ${stack.length ? `dfs(${stack[stack.length - 1]})` : "main"}.` });
  }

  t.emit({ line: "go", tag: "LOOP", say: "Start DFS at vertex 0: call dfs(0)." });
  dfs(0);

  delete t.vars.u;
  t.tag("u", undefined);
  t.loops = [];
  sync();
  t.emit({ line: "done", tag: "RESULT", say: "Prints done: DFS traversal is complete.", output: ["done"] });
  return t.steps;
}

export const dfs: Lesson<GraphInput> = {
  slug: "dfs",
  title: "DFS",
  category: "Graphs",
  difficulty: "Medium",
  intro:
    "Depth-First Search follows one path as far as it goes before backing up to try another branch. Recursion naturally supplies the call stack, remembering which vertex and neighbor index to resume when backtracking.",
  notice:
    "Active vertices currently on the recursion call stack stay bright blue; once all their neighbors are explored, they turn green and pop off the stack on the right.",
  complexity: {
    time: "O(V + E)",
    space: "O(V)",
    why: "Each vertex is visited once and every edge is examined at most twice. The recursion stack and visited array take O(V) space.",
  },
  java,
  pseudocode,
  defaultInput: "6 | 0-1, 0-2, 1-3, 1-4, 2-5",
  inputHint: "vertices (2–6) | edges u-v, e.g. 6 | 0-1, 0-2, 1-3, 1-4, 2-5",
  presets: [
    { label: "Tree (6 nodes)", input: "6 | 0-1, 0-2, 1-3, 1-4, 2-5" },
    { label: "With cycle", input: "5 | 0-1, 1-2, 2-0, 2-3, 3-4" },
    { label: "Line graph", input: "5 | 0-1, 1-2, 2-3, 3-4" },
    { label: "Disconnected", input: "5 | 0-1, 1-2, 3-4" },
  ],
  parseInput: (raw) => parseGraphInput(raw, { minN: 2, maxN: 6, maxEdges: 10, example: "6 | 0-1, 0-2, 1-3, 1-4, 2-5" }),
  trace,
};

export default dfs;
