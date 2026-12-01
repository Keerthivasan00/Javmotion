import { describe, expect, it } from "vitest";
import { layoutGraph } from "../engine/graphLayout";
import { fullOutput } from "../engine/parse";
import { expectValidTrace, rng } from "../engine/testkit";
import { bellmanFord, reference as bfRef } from "./bellmanFord";
import { bfs, reference as bfsRef } from "./bfs";
import { connectedComponents, reference as ccRef } from "./connectedComponents";
import { cycleDetection, reference as cycRef } from "./cycleDetection";
import { dfs, reference as dfsRef } from "./dfs";
import { dijkstra, reference as dijkRef } from "./dijkstra";
import { floydWarshall, reference as fwRef } from "./floydWarshall";
import type { Edge, WEdge } from "./graphKit";
import { graphRepresentation, reference as repRef } from "./graphRepresentation";
import { kruskal, reference as krRef } from "./kruskal";
import { prim, reference as prRef } from "./prim";
import { topologicalSort, reference as topoRef } from "./topologicalSort";
import { reference as ufRef, unionFind } from "./unionFind";

function randEdges(rand: () => number, n: number, maxE: number, directed: boolean): Edge[] {
  const seen = new Set<string>();
  const out: Edge[] = [];
  const count = 1 + Math.floor(rand() * maxE);
  for (let t = 0; t < count * 3 && out.length < count; t++) {
    const u = Math.floor(rand() * n);
    const v = Math.floor(rand() * n);
    if (u === v) continue;
    const k = directed ? `${u}->${v}` : `${Math.min(u, v)}-${Math.max(u, v)}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push([u, v]);
  }
  return out;
}

function randWEdges(rand: () => number, n: number, maxE: number, directed: boolean, minW = 1, maxW = 12): WEdge[] {
  return randEdges(rand, n, maxE, directed).map(([u, v]) => [u, v, minW + Math.floor(rand() * (maxW - minW + 1))]);
}

describe("Graph Representation trace vs reference (50 random graphs)", () => {
  const rand = rng(801);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 4);
    const edges = randEdges(rand, n, 7, false);
    it(`graph ${idx}`, () => {
      const steps = graphRepresentation.trace({ n, edges });
      expectValidTrace(graphRepresentation, steps);
      const ref = repRef({ n, edges });
      expect(fullOutput(steps)).toEqual([
        `matrix: [${ref.matrix.map((r) => `[${r.join(", ")}]`).join(", ")}]`,
        `adj: [${ref.adj.map((r) => `[${r.join(", ")}]`).join(", ")}]`,
      ]);
    });
  }
});

describe("BFS trace vs reference (50 random graphs)", () => {
  const rand = rng(802);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 5);
    const edges = randEdges(rand, n, 9, false);
    it(`graph ${idx}`, () => {
      const steps = bfs.trace({ n, edges });
      expectValidTrace(bfs, steps);
      const dist = bfsRef({ n, edges });
      expect(fullOutput(steps).at(-1)).toBe(`dist = [${dist.join(", ")}]`);
    });
  }
});

describe("DFS trace vs reference (50 random graphs)", () => {
  const rand = rng(803);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 5);
    const edges = randEdges(rand, n, 9, false);
    it(`graph ${idx}`, () => {
      const steps = dfs.trace({ n, edges });
      expectValidTrace(dfs, steps);
      expect(fullOutput(steps)).toEqual(dfsRef({ n, edges }));
    });
  }
});

describe("Connected Components trace vs reference (50 random graphs)", () => {
  const rand = rng(804);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 5);
    const edges = randEdges(rand, n, 7, false);
    it(`graph ${idx}`, () => {
      const steps = connectedComponents.trace({ n, edges });
      expectValidTrace(connectedComponents, steps);
      const ref = ccRef({ n, edges });
      expect(fullOutput(steps)).toEqual([`components = ${ref.count}`, `comp = [${ref.comp.join(", ")}]`]);
    });
  }
});

describe("Cycle Detection trace vs reference (50 random directed graphs)", () => {
  const rand = rng(805);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 5);
    const edges = randEdges(rand, n, 8, true);
    it(`graph ${idx}`, () => {
      const steps = cycleDetection.trace({ n, edges });
      expectValidTrace(cycleDetection, steps);
      expect(fullOutput(steps)).toEqual([`cycle = ${cycRef({ n, edges })}`]);
    });
  }
});

describe("Topological Sort trace vs reference (50 random directed graphs)", () => {
  const rand = rng(806);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 5);
    const edges = randEdges(rand, n, 8, true);
    it(`graph ${idx}`, () => {
      const steps = topologicalSort.trace({ n, edges });
      expectValidTrace(topologicalSort, steps);
      const ref = topoRef({ n, edges });
      expect(fullOutput(steps)).toEqual([ref.ok ? `order = [${ref.order.join(", ")}]` : "cycle detected"]);
    });
  }
});

describe("Dijkstra trace vs reference (50 random weighted graphs)", () => {
  const rand = rng(807);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 5);
    const edges = randWEdges(rand, n, 9, false, 1, 15);
    it(`graph ${idx}`, () => {
      const steps = dijkstra.trace({ n, edges });
      expectValidTrace(dijkstra, steps);
      const dist = dijkRef({ n, edges }).map((x) => (x >= 1_000_000_000 ? 2147483647 : x));
      expect(fullOutput(steps)).toEqual([`dist = [${dist.join(", ")}]`]);
    });
  }
});

describe("Bellman-Ford trace vs reference (50 random weighted graphs)", () => {
  const rand = rng(808);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 4);
    const edges = randWEdges(rand, n, 7, true, -3, 10);
    it(`graph ${idx}`, () => {
      const steps = bellmanFord.trace({ n, edges });
      expectValidTrace(bellmanFord, steps);
      const ref = bfRef({ n, edges });
      expect(fullOutput(steps)).toEqual([ref.negCycle ? "negative cycle" : `dist = [${ref.dist.join(", ")}]`]);
    });
  }
});

describe("Floyd-Warshall trace vs reference (50 random weighted graphs)", () => {
  const rand = rng(809);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 3);
    const edges = randWEdges(rand, n, 6, true, 1, 12);
    it(`graph ${idx}`, () => {
      const steps = floydWarshall.trace({ n, edges });
      expectValidTrace(floydWarshall, steps);
      const dist = fwRef({ n, edges });
      expect(fullOutput(steps)).toEqual([`dist = [${dist.map((r) => `[${r.join(", ")}]`).join(", ")}]`]);
    });
  }
});

describe("Union-Find trace vs reference (50 random command sequences)", () => {
  const rand = rng(810);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 6);
    const count = 2 + Math.floor(rand() * 8);
    const cmds = Array.from({ length: count }, () =>
      rand() < 0.72
        ? { kind: "union" as const, a: Math.floor(rand() * n), b: Math.floor(rand() * n) }
        : { kind: "find" as const, a: Math.floor(rand() * n) },
    );
    it(`seq ${idx}`, () => {
      const steps = unionFind.trace({ n, cmds });
      expectValidTrace(unionFind, steps);
      expect(fullOutput(steps)).toEqual(ufRef({ n, cmds }).out);
    });
  }
});

describe("Kruskal trace vs reference (50 random weighted graphs)", () => {
  const rand = rng(811);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 5);
    const edges = randWEdges(rand, n, 9, false, 1, 15);
    it(`graph ${idx}`, () => {
      const steps = kruskal.trace({ n, edges });
      expectValidTrace(kruskal, steps);
      const ref = krRef({ n, edges });
      expect(fullOutput(steps)).toEqual([`MST cost = ${ref.cost} edges = ${ref.used}`]);
    });
  }
});

describe("Prim trace vs reference (50 random weighted graphs)", () => {
  const rand = rng(812);
  for (let idx = 0; idx < 50; idx++) {
    const n = 2 + Math.floor(rand() * 5);
    const edges = randWEdges(rand, n, 9, false, 1, 15);
    it(`graph ${idx}`, () => {
      const steps = prim.trace({ n, edges });
      expectValidTrace(prim, steps);
      expect(fullOutput(steps)).toEqual([`MST cost = ${prRef({ n, edges })}`]);
    });
  }
});

describe("Graph layout stability", () => {
  it("produces deterministic coordinates across calls", () => {
    const nodes = [{ id: "v0", label: "0" }, { id: "v1", label: "1" }, { id: "v2", label: "2" }, { id: "v3", label: "3" }];
    const edges = [{ id: "e0-1", from: "v0", to: "v1", directed: true }, { id: "e1-2", from: "v1", to: "v2", directed: true }];
    const a = layoutGraph(nodes, edges, "auto");
    const b = layoutGraph(nodes, edges, "auto");
    expect([...a.placed.entries()]).toEqual([...b.placed.entries()]);
  });
});

