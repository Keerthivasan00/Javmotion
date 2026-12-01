import type { CellState, GraphEdgeV, GraphNodeV, ParseResult } from "../engine/types";
import { parseOneInt, splitParts } from "../engine/parse";

export type Edge = [number, number];
export type WEdge = [number, number, number];

export type GraphInput = { n: number; edges: Edge[] };
export type WGraphInput = { n: number; edges: WEdge[] };

export const vId = (u: number) => `v${u}`;
export const eId = (u: number, v: number, directed = false) =>
  directed ? `e${u}-${v}` : `e${Math.min(u, v)}-${Math.max(u, v)}`;

export function makeNodes(n: number, extra: (u: number) => Partial<GraphNodeV> = () => ({})): GraphNodeV[] {
  return Array.from({ length: n }, (_, u) => ({ id: vId(u), label: String(u), ...extra(u) }));
}

export function makeEdges(edges: Edge[], directed = false): GraphEdgeV[] {
  return edges.map(([u, v]) => ({ id: eId(u, v, directed), from: vId(u), to: vId(v), directed }));
}

export function makeWEdges(edges: WEdge[], directed = false): GraphEdgeV[] {
  return edges.map(([u, v, w]) => ({ id: eId(u, v, directed), from: vId(u), to: vId(v), weight: w, directed }));
}

export function adjListOf(n: number, edges: Edge[], directed = false): number[][] {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) {
    adj[u].push(v);
    if (!directed) adj[v].push(u);
  }
  return adj;
}

export function wAdjListOf(n: number, edges: WEdge[], directed = false): [number, number][][] {
  const adj: [number, number][][] = Array.from({ length: n }, () => []);
  for (const [u, v, w] of edges) {
    adj[u].push([v, w]);
    if (!directed) adj[v].push([u, w]);
  }
  return adj;
}

export function boolStrip(vals: boolean[], doneLabel = "T", restLabel = "F"): Record<number, CellState> {
  return Object.fromEntries(vals.map((b, k) => [k, b ? ("done" as const) : ("default" as const)]));
  void doneLabel;
  void restLabel;
}

/** Parse `"5 | 0-1, 0-2, 1-3, 2-4"` into `{ n, edges }`. */
export function parseGraphInput(
  raw: string,
  opts: { minN?: number; maxN?: number; maxEdges?: number; directed?: boolean; allowEmpty?: boolean; example?: string } = {},
): ParseResult<GraphInput> {
  const minN = opts.minN ?? 2;
  const maxN = opts.maxN ?? 6;
  const maxEdges = opts.maxEdges ?? 10;
  const directed = opts.directed ?? false;
  const example = opts.example ?? "5 | 0-1, 0-2, 1-3, 2-4";
  const parts = raw.split(/[|;]/).map((s) => s.trim());
  if (parts.length !== 2 || parts[0] === "") {
    return { ok: false, error: `Give vertex count and edges separated by “|”. Example: ${example}` };
  }
  const nRes = parseOneInt(parts[0], "Vertices", minN, maxN);
  if (!nRes.ok) return nRes;
  const n = nRes.value;
  if (parts[1] === "") {
    if (opts.allowEmpty) return { ok: true, value: { n, edges: [] } };
    return { ok: false, error: `List at least one edge after “|”, e.g. ${example}` };
  }
  const tokens = parts[1].split(/[,\s]+/).filter(Boolean);
  if (tokens.length > maxEdges) {
    return { ok: false, error: `Too many edges (${tokens.length}). Use at most ${maxEdges}.` };
  }
  const edges: Edge[] = [];
  const seen = new Set<string>();
  for (const tok of tokens) {
    const m = /^(\d+)-(\d+)$/.exec(tok);
    if (!m) return { ok: false, error: `Edge “${tok}” must look like u-v (for example 0-1).` };
    const u = Number(m[1]);
    const v = Number(m[2]);
    if (u >= n || v >= n) return { ok: false, error: `Edge “${tok}” uses a vertex outside 0..${n - 1}.` };
    if (u === v) return { ok: false, error: `Self-loop “${tok}” is not allowed here.` };
    const key = directed ? `${u}->${v}` : `${Math.min(u, v)}-${Math.max(u, v)}`;
    if (seen.has(key)) return { ok: false, error: `Duplicate edge “${tok}”.` };
    seen.add(key);
    edges.push([u, v]);
  }
  return { ok: true, value: { n, edges } };
}

/** Parse `"5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1"` into `{ n, edges }`. */
export function parseWGraphInput(
  raw: string,
  opts: { minN?: number; maxN?: number; maxEdges?: number; directed?: boolean; minW?: number; maxW?: number; example?: string } = {},
): ParseResult<WGraphInput> {
  const minN = opts.minN ?? 2;
  const maxN = opts.maxN ?? 6;
  const maxEdges = opts.maxEdges ?? 10;
  const directed = opts.directed ?? false;
  const minW = opts.minW ?? 1;
  const maxW = opts.maxW ?? 20;
  const example = opts.example ?? "5 | 0-1:4, 0-2:1, 2-1:2, 1-3:1";
  const p = splitParts(raw, 2, example);
  if (!p.ok) return p;
  const nRes = parseOneInt(p.value[0], "Vertices", minN, maxN);
  if (!nRes.ok) return nRes;
  const n = nRes.value;
  const tokens = p.value[1].split(/[,\s]+/).filter(Boolean);
  if (tokens.length > maxEdges) {
    return { ok: false, error: `Too many edges (${tokens.length}). Use at most ${maxEdges}.` };
  }
  const edges: WEdge[] = [];
  const seen = new Set<string>();
  for (const tok of tokens) {
    const m = /^(\d+)-(\d+):(-?\d+)$/.exec(tok);
    if (!m) return { ok: false, error: `Weighted edge “${tok}” must look like u-v:w (for example 0-1:4).` };
    const u = Number(m[1]);
    const v = Number(m[2]);
    const w = Number(m[3]);
    if (u >= n || v >= n) return { ok: false, error: `Edge “${tok}” uses a vertex outside 0..${n - 1}.` };
    if (u === v) return { ok: false, error: `Self-loop “${tok}” is not allowed here.` };
    if (w < minW || w > maxW) return { ok: false, error: `Weight ${w} in “${tok}” must be between ${minW} and ${maxW}.` };
    const key = directed ? `${u}->${v}` : `${Math.min(u, v)}-${Math.max(u, v)}`;
    if (seen.has(key)) return { ok: false, error: `Duplicate edge “${tok}”.` };
    seen.add(key);
    edges.push([u, v, w]);
  }
  return { ok: true, value: { n, edges } };
}
