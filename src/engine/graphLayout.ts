import type { GraphEdgeV, GraphNodeV, GraphVisual } from "./types";

export const G_NODE_R = 22;

export type PlacedGraphNode = GraphNodeV & { x: number; y: number };
export type GraphLayoutResult = { placed: Map<string, PlacedGraphNode>; width: number; height: number };

const PAD_X = 56;
const PAD_TOP = 58;
const PAD_BOTTOM = 54;

/**
 * Deterministic graph layout computed from node order and edge structure so vertices stay fixed
 * across steps (except in `forest` mode where Union-Find merges and path-compressions glide trees).
 */
export function layoutGraph(
  nodes: GraphNodeV[],
  edges: GraphEdgeV[],
  mode: GraphVisual["layout"] = "auto",
): GraphLayoutResult {
  const n = nodes.length;
  const placed = new Map<string, PlacedGraphNode>();
  if (n === 0) return { placed, width: 220, height: 160 };

  if (mode === "forest") return layoutForest(nodes, edges);
  if (mode === "dag") return layoutDag(nodes, edges);

  if (n === 1) {
    placed.set(nodes[0].id, { ...nodes[0], x: 110, y: 90 });
    return { placed, width: 220, height: 180 };
  }

  // Elliptical layout starting top-left/top, clockwise: zero collinear nodes, wide-panel friendly.
  const rx = Math.max(95, Math.min(185, 62 + n * 18));
  const ry = Math.max(72, Math.min(130, 48 + n * 13));
  const cx = PAD_X + rx;
  const cy = PAD_TOP + ry;
  const startAngle = n <= 4 ? -Math.PI * 0.75 : -Math.PI / 2;

  nodes.forEach((node, idx) => {
    const a = startAngle + (idx * 2 * Math.PI) / n;
    placed.set(node.id, {
      ...node,
      x: Math.round(cx + rx * Math.cos(a)),
      y: Math.round(cy + ry * Math.sin(a)),
    });
  });

  return { placed, width: cx + rx + PAD_X, height: cy + ry + PAD_BOTTOM };
}

function layoutDag(nodes: GraphNodeV[], edges: GraphEdgeV[]): GraphLayoutResult {
  const placed = new Map<string, PlacedGraphNode>();
  const ids = nodes.map((n) => n.id);
  const inDeg = new Map(ids.map((id) => [id, 0]));
  const adj = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const e of edges) {
    if (!inDeg.has(e.from) || !inDeg.has(e.to) || e.from === e.to) continue;
    adj.get(e.from)!.push(e.to);
    inDeg.set(e.to, (inDeg.get(e.to) ?? 0) + 1);
  }
  const depth = new Map(ids.map((id) => [id, 0]));
  const q: string[] = ids.filter((id) => inDeg.get(id) === 0);
  const seen = new Set(q);
  for (let head = 0; head < q.length; head++) {
    const u = q[head];
    for (const v of adj.get(u) ?? []) {
      depth.set(v, Math.max(depth.get(v) ?? 0, (depth.get(u) ?? 0) + 1));
      inDeg.set(v, (inDeg.get(v) ?? 0) - 1);
      if (inDeg.get(v) === 0 && !seen.has(v)) {
        seen.add(v);
        q.push(v);
      }
    }
  }
  const maxD = Math.max(0, ...depth.values());
  const cols: GraphNodeV[][] = Array.from({ length: maxD + 1 }, () => []);
  for (const node of nodes) cols[depth.get(node.id) ?? 0].push(node);

  const colPitch = Math.max(92, Math.min(130, Math.floor(460 / Math.max(cols.length, 1))));
  const rowPitch = 78;
  const maxRows = Math.max(1, ...cols.map((c) => c.length));
  const totalH = Math.max(180, PAD_TOP + (maxRows - 1) * rowPitch + PAD_BOTTOM + 24);
  const totalW = PAD_X * 2 + Math.max(0, cols.length - 1) * colPitch;

  cols.forEach((col, cIdx) => {
    const x = PAD_X + cIdx * colPitch;
    const span = (col.length - 1) * rowPitch;
    const y0 = (totalH - PAD_TOP - PAD_BOTTOM - span) / 2 + PAD_TOP;
    col.forEach((node, rIdx) => {
      placed.set(node.id, { ...node, x, y: Math.round(y0 + rIdx * rowPitch) });
    });
  });

  return { placed, width: Math.max(240, totalW), height: totalH };
}

function layoutForest(nodes: GraphNodeV[], edges: GraphEdgeV[]): GraphLayoutResult {
  const placed = new Map<string, PlacedGraphNode>();
  const parentOf = new Map<string, string>();
  const kids = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    // Directed edge `from -> to` means `from`'s parent is `to`.
    if (e.from !== e.to && kids.has(e.to) && kids.has(e.from)) {
      parentOf.set(e.from, e.to);
      kids.get(e.to)!.push(e.from);
    }
  }
  const roots = nodes.filter((n) => !parentOf.has(n.id));
  const byId = new Map(nodes.map((n) => [n.id, n]));

  const pitchX = 68;
  const pitchY = 74;
  let leaf = 0;
  let maxDepth = 0;
  const visited = new Set<string>();

  const place = (id: string, depth: number): number => {
    visited.add(id);
    maxDepth = Math.max(maxDepth, depth);
    const ch = (kids.get(id) ?? []).filter((k) => !visited.has(k));
    let x: number;
    if (ch.length === 0) {
      x = PAD_X + leaf++ * pitchX;
    } else {
      const xs = ch.map((k) => place(k, depth + 1));
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    const node = byId.get(id)!;
    placed.set(id, { ...node, x: Math.round(x), y: PAD_TOP + depth * pitchY });
    return x;
  };

  for (const r of roots) {
    if (!visited.has(r.id)) place(r.id, 0);
  }
  for (const n of nodes) {
    if (!visited.has(n.id)) place(n.id, 0);
  }

  const width = Math.max(220, PAD_X * 2 + Math.max(leaf - 1, 0) * pitchX);
  const height = Math.max(160, PAD_TOP + maxDepth * pitchY + PAD_BOTTOM + 16);
  return { placed, width, height };
}
