import { GraphTracer } from "../engine/graphTracer";
import type { CodeLines, GridCell, Lesson, LoopCtx, Step } from "../engine/types";
import { eId, makeNodes, parseGraphInput, vId, type GraphInput } from "./graphKit";

const java: CodeLines = [
  ["import", "import java.util.ArrayList;"],
  ["import2", "import java.util.Arrays;"],
  ["import3", "import java.util.List;"],
  ["blank0", ""],
  ["class", "public class GraphRepresentation {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 4; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1}, {0, 2}, {1, 2}, {2, 3}};"],
  ["mat", "        int[][] matrix = new int[n][n];"],
  ["list", "        List<List<Integer>> adj = new ArrayList<>();"],
  ["lfor", "        for (int i = 0; i < n; i++) {"],
  ["ladd", "            adj.add(new ArrayList<>());"],
  ["endl", "        }"],
  ["efor", "        for (int[] e : edges) {"],
  ["uv", "            int u = e[0], v = e[1];"],
  ["m1", "            matrix[u][v] = 1;"],
  ["m2", "            matrix[v][u] = 1;"],
  ["a1", "            adj.get(u).add(v);"],
  ["a2", "            adj.get(v).add(u);"],
  ["ende", "        }"],
  ["p1", "        System.out.println(\"matrix: \" + Arrays.deepToString(matrix));"],
  ["p2", "        System.out.println(\"adj: \" + adj);"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  SET edges TO the list of undirected edges"],
  ["mat", "  CREATE an n × n matrix filled with 0"],
  ["list", "  CREATE an empty adjacency list"],
  ["lfor", "  REPEAT for each vertex i FROM 0 TO n − 1"],
  ["ladd", "    ADD an empty neighbor list for vertex i"],
  ["efor", "  REPEAT for each edge (u, v) IN edges"],
  ["uv", "    SET u, v TO the two endpoints"],
  ["m1", "    SET matrix[u][v] TO 1"],
  ["m2", "    SET matrix[v][u] TO 1   (undirected: symmetric)"],
  ["a1", "    APPEND v to adj[u]"],
  ["a2", "    APPEND u to adj[v]"],
  ["p1", "  PRINT the matrix"],
  ["p2", "  PRINT the adjacency list"],
];

export function reference({ n, edges }: GraphInput): { matrix: number[][]; adj: number[][] } {
  const matrix = Array.from({ length: n }, () => Array(n).fill(0));
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    matrix[u][v] = 1;
    matrix[v][u] = 1;
    adj[u].push(v);
    adj[v].push(u);
  }
  return { matrix, adj };
}

export function trace({ n, edges }: GraphInput): Step[] {
  const t = new GraphTracer(makeNodes(n), [], "circle");
  const mat: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const matState: (GridCell["state"] | undefined)[][] = Array.from({ length: n }, () => Array(n).fill(undefined));
  const adj: number[][] = Array.from({ length: n }, () => []);
  let activeRow: number | undefined;
  let activeCell: [number, number] | undefined;

  const sync = () => {
    if (matState.length) {
      t.matrix = {
        title: "Adjacency Matrix (O(V²) space)",
        labels: Array.from({ length: n }, (_, k) => String(k)),
        cells: mat.map((row, r) => row.map((value, c) => ({ value, state: matState[r][c] }))),
        row: activeCell?.[0],
        col: activeCell?.[1],
      };
    }
    t.adjList = {
      title: "Adjacency List (O(V + E) space)",
      rows: adj.map((nbs, k) => ({
        node: String(k),
        state: activeRow === k ? "active" : undefined,
        neighbors: nbs.map((v) => ({ label: String(v), state: activeRow === k && v === nbs[nbs.length - 1] && activeCell ? "done" : undefined })),
      })),
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `We have ${n} vertices (0..${n - 1}). Two classic ways to store a graph in Java: a 2D matrix (O(V²) space) and an adjacency list of neighbors (O(V + E) space).` });
  t.emit({ line: "edges", tag: "CONCEPT", say: `${edges.length} undirected edge${edges.length === 1 ? "" : "s"} to store: ${edges.map(([u, v]) => `(${u}, ${v})`).join(", ")}.` });

  t.matrix = {
    title: "Adjacency Matrix (O(V²) space)",
    labels: Array.from({ length: n }, (_, k) => String(k)),
    cells: mat.map((row) => row.map((value) => ({ value }))),
  };
  t.emit({ line: "mat", tag: "UPDATE", say: `Allocate matrix = new int[${n}][${n}]: all zeros at first, meaning no edges.` });

  t.adjList = { title: "Adjacency List (O(V + E) space)", rows: [] };
  t.emit({ line: "list", tag: "UPDATE", say: "Create an empty outer ArrayList for adj." });

  const lctx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
  for (let i = 0; ; i++) {
    const go = i < n;
    t.vars.i = i;
    t.loops = [lctx(i, !go)];
    t.emit({ line: "lfor", tag: go ? "LOOP" : "NOTICE", say: go ? `i = ${i}: ${i} < ${n} → true, create neighbor list for vertex ${i}.` : `i = ${i}: ${i} < ${n} → false. Every vertex has its empty list.` });
    if (!go) break;
    activeRow = i;
    t.setNodeState(vId(i), "active");
    sync();
    t.emit({ line: "ladd", tag: "UPDATE", say: `adj.add(new ArrayList<>()): vertex ${i} now has an empty neighbor list.` });
    t.setNodeState(vId(i), undefined);
    activeRow = undefined;
  }
  delete t.vars.i;

  const ectx = (k: number, fin: boolean): LoopCtx => ({
    id: "for-e",
    label: "for e in edges",
    iteration: fin ? edges.length : k + 1,
    total: edges.length,
    vars: { e: fin ? "–" : `(${edges[k][0]}, ${edges[k][1]})` },
    finished: fin,
  });

  for (let k = 0; ; k++) {
    const go = k < edges.length;
    t.loops = [ectx(k, !go)];
    if (!go) {
      t.tags = {};
      activeRow = undefined;
      activeCell = undefined;
      sync();
      t.emit({ line: "efor", tag: "NOTICE", say: "All edges have been inserted into both representations." });
      break;
    }
    const [u, v] = edges[k];
    t.emit({ line: "efor", tag: "LOOP", say: `Next edge e = (${u}, ${v}).` });
    t.vars.u = u;
    t.vars.v = v;
    t.tag("u", vId(u));
    t.tag("v", vId(v));
    t.setNodeState(vId(u), "active");
    t.setNodeState(vId(v), "active");
    const id = eId(u, v);
    t.edges.push({ id, from: vId(u), to: vId(v), directed: false, state: "active" });
    sync();
    t.emit({ line: "uv", tag: "UPDATE", say: `u = ${u}, v = ${v}: add edge (${u}, ${v}) to the graph.` });

    mat[u][v] = 1;
    matState[u][v] = "done";
    activeCell = [u, v];
    sync();
    t.emit({ line: "m1", tag: "UPDATE", say: `matrix[${u}][${v}] = 1: mark that ${u} connects to ${v}.` });

    mat[v][u] = 1;
    matState[v][u] = "done";
    activeCell = [v, u];
    sync();
    t.emit({ line: "m2", tag: "UPDATE", say: `matrix[${v}][${u}] = 1: undirected edges appear twice across the diagonal.` });

    activeCell = undefined;
    adj[u].push(v);
    activeRow = u;
    sync();
    t.emit({ line: "a1", tag: "UPDATE", say: `adj.get(${u}).add(${v}): append ${v} to ${u}'s list.` });

    adj[v].push(u);
    activeRow = v;
    sync();
    t.emit({ line: "a2", tag: "UPDATE", say: `adj.get(${v}).add(${u}): append ${u} to ${v}'s list.` });

    activeRow = undefined;
    t.setNodeState(vId(u), "done");
    t.setNodeState(vId(v), "done");
    t.setEdgeState(id, "done");
  }

  delete t.vars.u;
  delete t.vars.v;
  t.loops = [];
  t.tags = {};
  sync();
  const matText = `[${mat.map((r) => `[${r.join(", ")}]`).join(", ")}]`;
  const adjText = `[${adj.map((r) => `[${r.join(", ")}]`).join(", ")}]`;
  t.emit({ line: "p1", tag: "RESULT", say: `Prints matrix = ${matText}.`, output: [`matrix: ${matText}`] });
  t.emit({ line: "p2", tag: "RESULT", say: `Prints adj = ${adjText}. Sparse graphs save huge memory with the adjacency list!`, output: [`adj: ${adjText}`] });
  return t.steps;
}

export const graphRepresentation: Lesson<GraphInput> = {
  slug: "graph-representation",
  title: "Graph Representation",
  category: "Graphs",
  difficulty: "Easy",
  intro:
    "Before running any graph algorithm, you must store the graph in memory. An adjacency matrix uses an n×n grid for O(1) edge lookup but O(V²) space; an adjacency list stores only existing neighbors per vertex in O(V + E) space.",
  notice:
    "Watch each edge appear in three views at once: the graph on the left, the symmetric 1s in the matrix, and the compact neighbor lists on the right. Notice how many zeros the matrix stores when the graph is sparse.",
  complexity: {
    time: "O(V + E) list · O(V²) matrix",
    space: "O(V + E) list · O(V²) matrix",
    why: "Building the matrix initializes V² entries; building the adjacency list creates V empty lists and appends each edge twice (undirected).",
  },
  java,
  pseudocode,
  defaultInput: "4 | 0-1, 0-2, 1-2, 2-3",
  inputHint: "vertices (2–5) | edges u-v, e.g. 4 | 0-1, 0-2, 1-2, 2-3",
  presets: [
    { label: "4 vertices, 4 edges", input: "4 | 0-1, 0-2, 1-2, 2-3" },
    { label: "5-vertex line", input: "5 | 0-1, 1-2, 2-3, 3-4" },
    { label: "Dense 4-clique", input: "4 | 0-1, 0-2, 0-3, 1-2, 1-3, 2-3" },
    { label: "Star graph", input: "5 | 0-1, 0-2, 0-3, 0-4" },
  ],
  parseInput: (raw) => parseGraphInput(raw, { minN: 2, maxN: 5, maxEdges: 8, example: "4 | 0-1, 0-2, 1-2, 2-3" }),
  trace,
};

export default graphRepresentation;
