import { BaseTracer } from "./baseTracer";
import type {
  GraphAdjList,
  GraphEdgeV,
  GraphMatrix,
  GraphNodeV,
  GraphSide,
  GraphVisual,
  Op,
  Strip,
  VisualLook,
} from "./types";

/**
 * Tracer for graph algorithms and Union-Find: manages nodes, edges, pointer tags, side panels
 * (Queue / Stack / PriorityQueue / Edges), optional matrix/adjList views, and strips below.
 */
export class GraphTracer extends BaseTracer<GraphVisual> {
  nodes: GraphNodeV[];
  edges: GraphEdgeV[];
  tags: Record<string, string> = {};
  side?: GraphSide;
  matrix?: GraphMatrix;
  adjList?: GraphAdjList;
  strips: Strip[] = [];
  note?: string;
  private pendingOps: Op[] = [];

  constructor(
    nodes: GraphNodeV[],
    edges: GraphEdgeV[],
    public layout: GraphVisual["layout"] = "auto",
  ) {
    super();
    this.nodes = nodes.map((n) => ({ ...n }));
    this.edges = edges.map((e) => ({ ...e }));
  }

  node(id: string): GraphNodeV {
    const n = this.nodes.find((x) => x.id === id);
    if (!n) throw new Error(`no graph node ${id}`);
    return n;
  }

  edge(id: string): GraphEdgeV {
    const e = this.edges.find((x) => x.id === id);
    if (!e) throw new Error(`no graph edge ${id}`);
    return e;
  }

  setNodeState(id: string, state: VisualLook | undefined): void {
    const n = this.node(id);
    if (state === undefined) delete n.state;
    else n.state = state;
  }

  setDist(id: string, dist: number | string | undefined): void {
    const n = this.node(id);
    const old = n.dist;
    if (dist === undefined) delete n.dist;
    else n.dist = dist;
    if (old !== dist && dist !== undefined) {
      this.pendingOps.push({ t: "set", target: { id }, old: old ?? null, value: dist });
    }
  }

  setOrder(id: string, order: number | undefined): void {
    const n = this.node(id);
    if (order === undefined) delete n.order;
    else n.order = order;
  }

  setSub(id: string, sub: string | undefined): void {
    const n = this.node(id);
    if (sub === undefined) delete n.sub;
    else n.sub = sub;
  }

  setEdgeState(id: string, state: VisualLook | undefined): void {
    const e = this.edge(id);
    if (state === undefined) delete e.state;
    else e.state = state;
  }

  tag(name: string, nodeId: string | undefined): void {
    if (nodeId === undefined) delete this.tags[name];
    else this.tags[name] = nodeId;
  }

  pushOp(op: Op): void {
    this.pendingOps.push(op);
  }

  protected autoOps(): Op[] {
    const ops = this.pendingOps;
    this.pendingOps = [];
    return ops;
  }

  protected snapshot(): GraphVisual {
    return structuredClone({
      kind: "graph" as const,
      layout: this.layout,
      nodes: this.nodes,
      edges: this.edges,
      tags: this.tags,
      ...(this.side ? { side: this.side } : {}),
      ...(this.matrix ? { matrix: this.matrix } : {}),
      ...(this.adjList ? { adjList: this.adjList } : {}),
      ...(this.strips.length ? { strips: this.strips } : {}),
      ...(this.note ? { note: this.note } : {}),
    });
  }
}
