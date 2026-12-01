import { GraphTracer } from "../engine/graphTracer";
import type { CellState, CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { adjListOf, eId, makeEdges, makeNodes, parseGraphInput, vId, type GraphInput } from "./graphKit";
import { strip } from "./recKit";

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.List;"],
  ["blank0", ""],
  ["class", "public class CycleDetection {"],
  ["adj", "    static List<List<Integer>> adj = new ArrayList<>();"],
  ["state", "    static int[] state; // 0 = unvisited, 1 = on path, 2 = done"],
  ["blank1", ""],
  ["decl", "    static boolean hasCycle(int u) {"],
  ["enter", "        state[u] = 1;"],
  ["forv", "        for (int v : adj.get(u)) {"],
  ["if1", "            if (state[v] == 1) {"],
  ["hit", "                return true;"],
  ["if0", "            } else if (state[v] == 0 && hasCycle(v)) {"],
  ["prop", "                return true;"],
  ["endif", "            }"],
  ["endv", "        }"],
  ["done", "        state[u] = 2;"],
  ["ret", "        return false;"],
  ["end", "    }"],
  ["blank2", ""],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 4; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1}, {1, 2}, {2, 0}, {2, 3}};"],
  ["init", "        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());"],
  ["fill", "        for (int[] e : edges) adj.get(e[0]).add(e[1]);"],
  ["stinit", "        state = new int[n];"],
  ["var", "        boolean cycle = false;"],
  ["sfor", "        for (int s = 0; s < n; s++) {"],
  ["ifs", "            if (state[s] == 0 && hasCycle(s)) {"],
  ["setc", "                cycle = true;"],
  ["brk", "                break;"],
  ["endsif", "            }"],
  ["ends", "        }"],
  ["print", "        System.out.println(\"cycle = \" + cycle);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["decl", "FUNCTION hasCycle(u)"],
  ["enter", "  SET state[u] TO 1   (on active recursion path)"],
  ["forv", "  REPEAT for each neighbor v of u"],
  ["if1", "    IF v is already on the active path (state[v] = 1) THEN"],
  ["hit", "      RETURN true   (back-edge → cycle!)"],
  ["if0", "    ELSE IF v is unvisited (state[v] = 0) AND hasCycle(v) THEN"],
  ["prop", "      RETURN true"],
  ["done", "  SET state[u] TO 2   (completely safe, remove from path)"],
  ["ret", "  RETURN false"],
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  BUILD directed adjacency list adj"],
  ["stinit", "  CREATE state array (all 0 = unvisited)"],
  ["var", "  SET cycle TO false"],
  ["sfor", "  REPEAT for each vertex s FROM 0 TO n − 1"],
  ["ifs", "    IF s is unvisited AND hasCycle(s) THEN"],
  ["setc", "      SET cycle TO true and stop"],
  ["print", "  PRINT cycle"],
];

export function reference({ n, edges }: GraphInput): boolean {
  const adj = adjListOf(n, edges, true);
  const state = Array(n).fill(0);
  const go = (u: number): boolean => {
    state[u] = 1;
    for (const v of adj[u]) {
      if (state[v] === 1) return true;
      if (state[v] === 0 && go(v)) return true;
    }
    state[u] = 2;
    return false;
  };
  for (let s = 0; s < n; s++) if (state[s] === 0 && go(s)) return true;
  return false;
}

export function trace({ n, edges }: GraphInput): Step[] {
  const adj = adjListOf(n, edges, true);
  const state = Array(n).fill(0);
  const stack: number[] = [];
  const t = new GraphTracer(makeNodes(n), makeEdges(edges, true));

  const sync = (uPtr?: number, vPtr?: number) => {
    const states: Record<number, CellState> = {};
    for (let k = 0; k < n; k++) states[k] = state[k] === 0 ? "ruled" : state[k] === 1 ? "active" : "done";
    t.strips = [
      strip(
        "state",
        state,
        states,
        { ...(uPtr !== undefined ? { u: uPtr } : {}), ...(vPtr !== undefined ? { v: vPtr } : {}) },
      ),
    ];
    t.side = {
      title: "Active Path (Stack)",
      items: [...stack].reverse().map((x, k) => ({
        id: `p-${x}`,
        label: `node ${x}`,
        sub: k === 0 ? "top" : "on path",
        state: k === 0 ? "active" : "moved",
      })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Directed Cycle Detection (3-color DFS): 0 = unvisited, 1 = on current path, 2 = finished safe. Reaching a vertex with state 1 means we found a back-edge into an ancestor — a cycle!` });
  t.emit({ line: "edges", tag: "CONCEPT", say: `${edges.length} directed edge${edges.length === 1 ? "" : "s"}.` });
  sync();
  t.emit({ line: "stinit", tag: "UPDATE", say: "state = new int[n]: all 0 (unvisited)." });
  let cycle = false;
  t.vars.cycle = false;
  t.emit({ line: "var", tag: "UPDATE", say: "cycle = false." });

  const loopStack: LoopCtx[] = [];

  function hasCycle(u: number): boolean {
    stack.push(u);
    t.pushOp({ t: "push", value: u });
    state[u] = 1;
    t.vars.u = u;
    t.tag("u", vId(u));
    t.setNodeState(vId(u), "active");
    sync(u);
    t.emit({ line: "enter", tag: "UPDATE", say: `state[${u}] = 1: ${u} is now on the active recursion path (blue).` });

    const nbs = adj[u];
    const depth = loopStack.length;
    for (let k = 0; ; k++) {
      const go = k < nbs.length;
      loopStack[depth] = { id: `for-${depth}`, label: `hasCycle(${u}): for v`, iteration: go ? k + 1 : nbs.length, total: nbs.length, vars: { v: go ? nbs[k] : "–" }, finished: !go };
      t.loops = loopStack.map((l) => ({ ...l }));
      if (!go) {
        t.tag("v", undefined);
        delete t.vars.v;
        sync(u);
        t.emit({ line: "forv", tag: "NOTICE", say: `All outgoing edges from ${u} checked with no cycle.` });
        break;
      }
      const v = nbs[k];
      const eid = eId(u, v, true);
      t.vars.v = v;
      t.tag("v", vId(v));
      t.pushOp({ t: "compare", a: { id: vId(u) }, b: { id: vId(v) }, result: state[v] === 1, text: `state[${v}] == 1` });
      sync(u, v);
      t.emit({ line: "forv", tag: "LOOP", say: `Inspect edge ${u} → ${v}.` });

      const hit = state[v] === 1;
      t.emit({ line: "if1", tag: "COMPARE", say: hit ? `state[${v}] == 1 → true! ${v} is already on the active path — back-edge ${u} → ${v} closes a cycle!` : `state[${v}] == 1 → false (state[${v}] = ${state[v]}).` });
      if (hit) {
        t.setEdgeState(eid, "error");
        t.setNodeState(vId(v), "error");
        t.setNodeState(vId(u), "error");
        t.emit({ line: "hit", tag: "RESULT", say: `return true: cycle found via ${u} → ${v}!` });
        loopStack.length = depth;
        return true;
      }

      const fresh = state[v] === 0;
      t.emit({ line: "if0", tag: "COMPARE", say: fresh ? `state[${v}] == 0 → true: recurse into hasCycle(${v}).` : `state[${v}] == 2 → already checked safe, skip.` });
      if (fresh) {
        t.setEdgeState(eid, "active");
        const found = hasCycle(v);
        t.vars.u = u;
        t.tag("u", vId(u));
        t.tag("v", undefined);
        delete t.vars.v;
        if (found) {
          t.loops = loopStack.map((l) => ({ ...l }));
          t.emit({ line: "prop", tag: "RESULT", say: `hasCycle(${v}) returned true → propagate true up.` });
          loopStack.length = depth;
          return true;
        }
        t.setEdgeState(eid, "done");
      }
    }

    loopStack.length = depth;
    t.loops = loopStack.map((l) => ({ ...l }));
    state[u] = 2;
    t.setNodeState(vId(u), "done");
    stack.pop();
    t.pushOp({ t: "pop", value: u });
    sync(stack[stack.length - 1]);
    t.emit({ line: "done", tag: "UPDATE", say: `state[${u}] = 2: mark ${u} completely safe (green) and remove it from the active path.` });
    t.emit({ line: "ret", tag: "RESULT", say: `return false from hasCycle(${u}).` });
    return false;
  }

  for (let s = 0; ; s++) {
    const go = s < n;
    loopStack[0] = { id: "for-s", label: "for s", iteration: go ? s + 1 : n, total: n, vars: { s }, finished: !go };
    t.loops = [loopStack[0]];
    t.vars.s = s;
    if (!go) {
      t.tag("s", undefined);
      sync();
      t.emit({ line: "sfor", tag: "NOTICE", say: `s = ${s}: ${s} < ${n} → false. No cycle anywhere.` });
      break;
    }
    t.tag("s", vId(s));
    sync(s);
    t.emit({ line: "sfor", tag: "LOOP", say: `s = ${s}: check vertex ${s}.` });
    const unvis = state[s] === 0;
    t.emit({ line: "ifs", tag: "COMPARE", say: unvis ? `state[${s}] == 0 → true: launch hasCycle(${s}).` : `state[${s}] == ${state[s]} → already visited, skip.` });
    if (unvis && hasCycle(s)) {
      cycle = true;
      t.vars.cycle = true;
      t.loops = [];
      t.emit({ line: "setc", tag: "RESULT", say: "cycle = true: stop searching." });
      break;
    }
  }

  delete t.vars.s;
  delete t.vars.u;
  delete t.vars.v;
  t.loops = [];
  t.tags = {};
  sync();
  t.emit({ line: "print", tag: "RESULT", say: `Prints cycle = ${cycle}.`, output: [`cycle = ${cycle}`] });
  return t.steps;
}

export const cycleDetection: Lesson<GraphInput> = {
  slug: "cycle-detection",
  title: "Cycle Detection",
  category: "Graphs",
  difficulty: "Medium",
  intro:
    "In a directed graph, simply seeing an already-visited neighbor is not always a cycle (two paths can meet at the same vertex in a DAG). Tracking three states — unvisited (0), on the active recursion stack (1), and finished (2) — catches real back-edges.",
  notice:
    "Blue vertices are currently on the active path (state 1); green vertices finished safely (state 2). If DFS ever steps onto a blue vertex, the back-edge flashes red.",
  complexity: {
    time: "O(V + E)",
    space: "O(V)",
    why: "Every vertex enters state 1 and state 2 at most once, and every directed edge is examined once.",
  },
  java,
  pseudocode,
  defaultInput: "4 | 0-1, 1-2, 2-0, 2-3",
  inputHint: "vertices (2–6) | directed edges u-v, e.g. 4 | 0-1, 1-2, 2-0, 2-3",
  presets: [
    { label: "Has cycle (0→1→2→0)", input: "4 | 0-1, 1-2, 2-0, 2-3" },
    { label: "Diamond DAG (no cycle)", input: "4 | 0-1, 0-2, 1-3, 2-3" },
    { label: "2-node cycle", input: "4 | 0-1, 1-2, 2-1, 2-3" },
    { label: "Disconnected cycle", input: "5 | 0-1, 2-3, 3-4, 4-2" },
  ],
  parseInput: (raw) => parseGraphInput(raw, { minN: 2, maxN: 6, maxEdges: 10, directed: true, example: "4 | 0-1, 1-2, 2-0, 2-3" }),
  trace,
};

export default cycleDetection;
