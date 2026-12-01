import { GraphTracer } from "../engine/graphTracer";
import type { CodeLines, Lesson, LoopCtx, Step } from "../engine/types";
import { makeNodes, makeWEdges, parseWGraphInput, vId, type WGraphInput } from "./graphKit";

const INF_VAL = 1_000_000_000;

const java: CodeLines = [
  ["import", "import java.util.Arrays;"],
  ["blank0", ""],
  ["class", "public class FloydWarshall {"],
  ["main", "    public static void main(String[] args) {"],
  ["n", "        int n = 4; // the input box replaces these values"],
  ["edges", "        int[][] edges = {{0, 1, 3}, {1, 2, 1}, {2, 3, 2}, {0, 3, 10}, {3, 0, 4}};"],
  ["inf", "        int INF = 1_000_000_000;"],
  ["dist", "        int[][] dist = new int[n][n];"],
  ["init", "        for (int i = 0; i < n; i++) { Arrays.fill(dist[i], INF); dist[i][i] = 0; }"],
  ["fill", "        for (int[] e : edges) dist[e[0]][e[1]] = Math.min(dist[e[0]][e[1]], e[2]);"],
  ["kfor", "        for (int k = 0; k < n; k++) {"],
  ["ifor", "            for (int i = 0; i < n; i++) {"],
  ["jfor", "                for (int j = 0; j < n; j++) {"],
  ["ifrel", "                    if (dist[i][k] < INF && dist[k][j] < INF && dist[i][k] + dist[k][j] < dist[i][j]) {"],
  ["upd", "                        dist[i][j] = dist[i][k] + dist[k][j];"],
  ["endif", "                    }"],
  ["endj", "                }"],
  ["endi", "            }"],
  ["endk", "        }"],
  ["print", "        System.out.println(\"dist = \" + Arrays.deepToString(dist));"],
  ["endmain", "    }"],
  ["endclass", "}"],
];

const pseudocode: CodeLines = [
  ["main", "MAIN"],
  ["n", "  SET n TO the number of vertices"],
  ["edges", "  SET edges TO weighted directed edges"],
  ["init", "  SET diagonal dist[i][i] TO 0 and others TO INF"],
  ["fill", "  FILL direct edges dist[u][v] TO weight"],
  ["kfor", "  REPEAT for each intermediate vertex k FROM 0 TO n − 1"],
  ["ifor", "    REPEAT for each start vertex i FROM 0 TO n − 1"],
  ["jfor", "      REPEAT for each end vertex j FROM 0 TO n − 1"],
  ["ifrel", "        IF path i → k → j is shorter than dist[i][j] THEN"],
  ["upd", "          SET dist[i][j] TO dist[i][k] + dist[k][j]"],
  ["print", "  PRINT all-pairs distance matrix"],
];

export function reference({ n, edges }: WGraphInput): number[][] {
  const dist: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : INF_VAL)));
  for (const [u, v, w] of edges) dist[u][v] = Math.min(dist[u][v], w);
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (dist[i][k] < INF_VAL && dist[k][j] < INF_VAL && dist[i][k] + dist[k][j] < dist[i][j]) dist[i][j] = dist[i][k] + dist[k][j];
  return dist;
}

export function trace({ n, edges }: WGraphInput): Step[] {
  const dist: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : INF_VAL)));
  const updated: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));
  const t = new GraphTracer(makeNodes(n), makeWEdges(edges, true));
  const showD = (d: number) => (d >= INF_VAL ? "∞" : d);

  const sync = (k?: number, i?: number, j?: number) => {
    t.matrix = {
      title: "dist[i][j] Matrix",
      labels: Array.from({ length: n }, (_, x) => String(x)),
      cells: dist.map((row, r) =>
        row.map((val, c) => ({
          value: showD(val),
          state: val >= INF_VAL ? "ruled" : updated[r][c] ? "done" : undefined,
        })),
      ),
      row: i,
      col: j,
      markRow: k,
      markCol: k,
    };
  };

  t.vars.n = n;
  t.emit({ line: "n", tag: "CONCEPT", say: `Floyd-Warshall finds shortest paths between ALL pairs (i, j) by gradually allowing intermediate vertices k = 0, 1, ..., n − 1.` });
  t.emit({ line: "edges", tag: "CONCEPT", say: `${edges.length} directed weighted edge${edges.length === 1 ? "" : "s"}.` });
  sync();
  t.emit({ line: "init", tag: "UPDATE", say: "Initialize dist[i][i] = 0 and everything else to INF." });

  for (const [u, v, w] of edges) {
    dist[u][v] = Math.min(dist[u][v], w);
    updated[u][v] = true;
  }
  sync();
  t.emit({ line: "fill", tag: "UPDATE", say: "Copy direct edge weights into dist[u][v]." });

  const kctx = (k: number, fin: boolean): LoopCtx => ({ id: "for-k", label: "for k (via)", iteration: fin ? n : k + 1, total: n, vars: { k }, finished: fin });
  for (let k = 0; ; k++) {
    const gk = k < n;
    t.vars.k = k;
    t.loops = [kctx(k, !gk)];
    if (!gk) {
      t.tags = {};
      for (let x = 0; x < n; x++) t.setNodeState(vId(x), "done");
      sync();
      t.emit({ line: "kfor", tag: "NOTICE", say: `k = ${k}: all intermediate vertices processed!` });
      break;
    }
    for (let x = 0; x < n; x++) t.setNodeState(vId(x), x === k ? "active" : undefined);
    t.tags = { k: vId(k) };
    sync(k);
    t.emit({ line: "kfor", tag: "LOOP", say: `k = ${k}: allow paths to pass through intermediate vertex ${k}.` });

    const ictx = (i: number, fin: boolean): LoopCtx => ({ id: "for-i", label: "for i (from)", iteration: fin ? n : i + 1, total: n, vars: { i }, finished: fin });
    for (let i = 0; ; i++) {
      const gi = i < n;
      t.vars.i = i;
      t.loops = [kctx(k, false), ictx(i, !gi)];
      if (!gi) {
        delete t.vars.i;
        t.tag("i", undefined);
        sync(k);
        t.emit({ line: "ifor", tag: "NOTICE", say: `Finished all start vertices i for k = ${k}.` });
        break;
      }
      if (i !== k) t.tag("i", vId(i));
      const jctx = (j: number, fin: boolean): LoopCtx => ({ id: "for-j", label: "for j (to)", iteration: fin ? n : j + 1, total: n, vars: { j }, finished: fin });
      for (let j = 0; j < n; j++) {
        t.vars.j = j;
        t.loops = [kctx(k, false), ictx(i, false), jctx(j, false)];
        if (j !== k && j !== i) t.tag("j", vId(j));
        const via = dist[i][k] < INF_VAL && dist[k][j] < INF_VAL ? dist[i][k] + dist[k][j] : INF_VAL;
        const better = via < dist[i][j];
        if (better || (dist[i][k] < INF_VAL && dist[k][j] < INF_VAL)) {
          sync(k, i, j);
          t.emit({
            line: "ifrel",
            tag: better ? "COMPARE" : "LOOP",
            say: better
              ? `Try ${i} → ${k} → ${j}: ${dist[i][k]} + ${dist[k][j]} = ${via} < ${showD(dist[i][j])} → shorter!`
              : `Try ${i} → ${k} → ${j}: ${via} ≥ ${showD(dist[i][j])}, keep ${showD(dist[i][j])}.`,
          });
          if (better) {
            dist[i][j] = via;
            updated[i][j] = true;
            sync(k, i, j);
            t.emit({ line: "upd", tag: "UPDATE", say: `dist[${i}][${j}] = ${via}.` });
          }
        }
        t.tag("j", undefined);
      }
      delete t.vars.j;
    }
  }

  delete t.vars.k;
  t.loops = [];
  sync();
  const matStr = `[${dist.map((r) => `[${r.join(", ")}]`).join(", ")}]`;
  t.emit({ line: "print", tag: "RESULT", say: `Prints all-pairs shortest path matrix: ${matStr}.`, output: [`dist = ${matStr}`] });
  return t.steps;
}

export const floydWarshall: Lesson<WGraphInput> = {
  slug: "floyd-warshall",
  title: "Floyd-Warshall",
  category: "Graphs",
  difficulty: "Hard",
  intro:
    "Floyd-Warshall solves the all-pairs shortest path problem in three nested loops: for every intermediate vertex k, check if going i → k → j beats the best known path i → j.",
  notice:
    "Row k and column k of the matrix are highlighted as the current intermediate vertex k. Whenever a valid path i → k → j is checked, cell (i, j) glows and updates if shorter.",
  complexity: {
    time: "O(V³)",
    space: "O(V²)",
    why: "Three nested loops of length V update an n×n distance matrix in place.",
  },
  java,
  pseudocode,
  defaultInput: "4 | 0-1:3, 1-2:1, 2-3:2, 0-3:10, 3-0:4",
  inputHint: "vertices (2–4) | directed edges u-v:w, e.g. 4 | 0-1:3, 1-2:1, 2-3:2, 0-3:10, 3-0:4",
  presets: [
    { label: "4-node shortcuts", input: "4 | 0-1:3, 1-2:1, 2-3:2, 0-3:10, 3-0:4" },
    { label: "Negative shortcut", input: "4 | 0-1:5, 1-2:-3, 2-3:2, 0-3:8" },
    { label: "Triangle 3 nodes", input: "3 | 0-1:2, 1-2:3, 0-2:10" },
    { label: "Bidirectional", input: "4 | 0-1:2, 1-0:4, 1-2:3, 2-3:1, 3-1:2" },
  ],
  parseInput: (raw) => parseWGraphInput(raw, { minN: 2, maxN: 4, maxEdges: 8, directed: true, minW: -10, maxW: 20, example: "4 | 0-1:3, 1-2:1, 2-3:2, 0-3:10, 3-0:4" }),
  trace,
};

export default floydWarshall;
