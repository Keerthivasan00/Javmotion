import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { G_NODE_R, layoutGraph, type PlacedGraphNode } from "../../engine/graphLayout";
import type { GraphAdjList, GraphEdgeV, GraphMatrix, GraphSide, GraphVisual, VisualLook } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf, mix, opIds } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";
import { pointerColor, pointerRank, pointerText } from "./pointerStyle";
import { StripView, pointerRows } from "./SeqParts";

const lookFor = (cmp: boolean, mv: boolean, state: VisualLook | undefined) =>
  lookOf(cmp || state === "comparing", mv || state === "moved", state === "comparing" || state === "moved" ? undefined : state);

const EDGE_COLOR: Record<string, string> = {
  comparing: "var(--c-comparing)",
  moved: "var(--c-moved)",
  active: "var(--c-active)",
  done: "var(--c-done)",
  error: "var(--c-error)",
  ruled: mix("var(--text)", 24),
  default: mix("var(--text)", 42),
};

function DistOdometer({ value, dir }: { value: string; dir: number }) {
  const { t } = useTiming();
  return (
    <span className="relative inline-flex h-5 min-w-[1.2ch] items-center justify-center overflow-hidden font-mono text-xs font-bold">
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.span
          key={value}
          custom={dir}
          variants={{
            enter: (d: number) => ({ y: d >= 0 ? "100%" : "-100%", opacity: 0 }),
            center: { y: 0, opacity: 1 },
            exit: (d: number) => ({ y: d >= 0 ? "-100%" : "100%", opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: t(0.28), ease: "easeOut" }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

type EdgeGeom = { path: string; mx: number; my: number };

function edgeGeometry(a: PlacedGraphNode, b: PlacedGraphNode, curved: boolean, directed: boolean): EdgeGeom {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const rStart = G_NODE_R + 1;
  const rEnd = directed ? G_NODE_R + 6 : G_NODE_R + 1;

  if (!curved) {
    const x1 = a.x + ux * rStart;
    const y1 = a.y + uy * rStart;
    const x2 = b.x - ux * rEnd;
    const y2 = b.y - uy * rEnd;
    return { path: `M ${x1} ${y1} L ${x2} ${y2}`, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }

  // Offset perpendicular to edge direction so opposite directed edges (u→v, v→u) stay separated.
  const nx = -uy;
  const ny = ux;
  const bow = Math.min(28, Math.max(16, len * 0.16));
  const cx = (a.x + b.x) / 2 + nx * bow;
  const cy = (a.y + b.y) / 2 + ny * bow;

  const sdx = cx - a.x;
  const sdy = cy - a.y;
  const slen = Math.hypot(sdx, sdy) || 1;
  const x1 = a.x + (sdx / slen) * rStart;
  const y1 = a.y + (sdy / slen) * rStart;

  const edx = b.x - cx;
  const edy = b.y - cy;
  const elen = Math.hypot(edx, edy) || 1;
  const x2 = b.x - (edx / elen) * rEnd;
  const y2 = b.y - (edy / elen) * rEnd;

  const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
  const my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
  return { path: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`, mx, my };
}

function SideList({ side }: { side: GraphSide }) {
  const { t } = useTiming();
  return (
    <div className="w-[178px] shrink-0 rounded-xl border border-border bg-surface p-2">
      <div className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-faint">{side.title}</div>
      <div className="flex flex-col gap-1" style={{ minHeight: 36 }}>
        <AnimatePresence initial={false}>
          {side.items.map((it) => {
            const look = LOOKS[lookFor(false, false, it.state)];
            return (
              <motion.div
                key={it.id}
                layout="position"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 14 }}
                transition={{ duration: t(0.28) }}
                className="flex items-center justify-between gap-2 rounded-lg border px-2 py-1 font-mono text-sm font-semibold"
                style={{ borderColor: look.border, background: look.bg, color: look.color }}
              >
                <span className="truncate">{it.label}</span>
                {it.sub !== undefined && <span className="shrink-0 text-xs text-muted">{it.sub}</span>}
              </motion.div>
            );
          })}
        </AnimatePresence>
        {side.items.length === 0 && <div className="py-1 font-mono text-xs text-faint">(empty)</div>}
      </div>
    </div>
  );
}

function MatrixSide({ m }: { m: GraphMatrix }) {
  const { t } = useTiming();
  const n = m.labels.length;
  const cellSize = n > 5 ? 32 : 38;
  return (
    <div className="shrink-0 rounded-xl border border-border bg-surface p-2.5">
      {m.title && <div className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-faint">{m.title}</div>}
      <div className="grid gap-1" style={{ gridTemplateColumns: `24px repeat(${n}, ${cellSize}px)` }}>
        <div />
        {m.labels.map((lbl, c) => (
          <div
            key={`mc-${c}`}
            className="text-center font-mono text-xs font-semibold"
            style={{ color: m.markCol === c ? "var(--c-active)" : "var(--text-faint)" }}
          >
            {lbl}
          </div>
        ))}
        {m.cells.map((row, r) => (
          <div key={`mr-${r}`} className="contents">
            <div
              className="flex items-center justify-center font-mono text-xs font-semibold"
              style={{ color: m.markRow === r ? "var(--c-active)" : "var(--text-faint)" }}
            >
              {m.labels[r]}
            </div>
            {row.map((cell, c) => {
              const here = m.row === r && m.col === c;
              const band = m.markRow === r || m.markCol === c;
              const l = LOOKS[lookOf(false, false, here ? "active" : cell.state)];
              return (
                <motion.div
                  key={`${r}:${c}`}
                  animate={{ scale: here ? 1.07 : 1 }}
                  transition={{ duration: t(0.22) }}
                  className="grid place-items-center rounded-md border font-mono text-sm font-bold"
                  style={{
                    height: cellSize,
                    borderColor: l.border,
                    background: band && !here && !cell.state ? mix("var(--c-active)", 12, "var(--surface)") : l.bg,
                    color: l.color,
                    boxShadow: here ? `0 0 12px ${mix("var(--c-active)", 65)}` : undefined,
                  }}
                >
                  {cell.value}
                </motion.div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function AdjListSide({ adj }: { adj: GraphAdjList }) {
  return (
    <div className="min-w-[180px] shrink-0 rounded-xl border border-border bg-surface p-2.5">
      {adj.title && <div className="mb-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-faint">{adj.title}</div>}
      <div className="flex flex-col gap-1.5">
        {adj.rows.map((r) => {
          const rowLook = LOOKS[lookOf(false, false, r.state)];
          return (
            <div key={r.node} className="flex items-center gap-1.5 font-mono text-sm">
              <span
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md border font-bold"
                style={{ borderColor: rowLook.border, background: rowLook.bg, color: rowLook.color }}
              >
                {r.node}
              </span>
              <span className="text-faint">→</span>
              <div className="flex flex-wrap gap-1">
                {r.neighbors.length === 0 ? (
                  <span className="text-xs text-faint">∅</span>
                ) : (
                  r.neighbors.map((nb, k) => {
                    const nl = LOOKS[lookOf(false, false, nb.state)];
                    return (
                      <span
                        key={`${r.node}-${nb.label}-${k}`}
                        className="rounded-md border px-1.5 py-0.5 text-xs font-semibold"
                        style={{ borderColor: nl.border, background: nl.bg, color: nl.color }}
                      >
                        {nb.label}
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Graph renderer: stable deterministic layout across steps (and animated tree-forest layout
 * for Union-Find), directed/undirected/weighted edges, odometer distance badges, pointer tags,
 * side panel (Queue/Stack/PQ/Edges), optional matrix/adjList views, and strips below.
 */
export function GraphView() {
  const steps = usePlayer((s) => s.steps);
  const { index, from, delta } = useStepTransition();
  const { t } = useTiming();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute fixed coordinates once across all steps (for auto / circle / dag) so vertices never jump.
  const fixedLayout = useMemo(() => {
    const first = steps.find((s) => s.visual.kind === "graph")?.visual as GraphVisual | undefined;
    if (!first || first.layout === "forest") return null;
    const allEdges: GraphEdgeV[] = [];
    const seen = new Set<string>();
    for (const s of steps) {
      if (s.visual.kind !== "graph") continue;
      for (const e of s.visual.edges) {
        const k = `${e.from}->${e.to}`;
        if (!seen.has(k)) {
          seen.add(k);
          allEdges.push(e);
        }
      }
    }
    return layoutGraph(first.nodes, allEdges, first.layout ?? "auto");
  }, [steps]);

  const ptr = useMemo(() => pointerRows(steps.map((s) => ({ visual: { kind: s.visual.kind, strips: s.visual.kind === "graph" ? s.visual.strips : undefined } }))), [steps]);

  const step = steps[index];
  if (!step || step.visual.kind !== "graph") return null;
  const v: GraphVisual = step.visual;
  const prev = steps[from]?.visual.kind === "graph" ? (steps[from].visual as GraphVisual) : v;
  const prevDist = new Map(prev.nodes.map((n) => [n.id, n.dist]));
  const dir = delta < 0 ? -1 : 1;

  const layout = fixedLayout ?? layoutGraph(v.nodes, v.edges, v.layout ?? "forest");
  const placed = new Map<string, PlacedGraphNode>();
  for (const n of v.nodes) {
    const p = layout.placed.get(n.id);
    if (p) placed.set(n.id, { ...n, x: p.x, y: p.y });
  }

  const comparing = new Set<string>();
  for (const o of step.ops) if (o.t === "compare") (comparing.add(o.a.id), comparing.add(o.b.id));
  const moved = opIds(step.ops, ["set", "highlight", "visit"]);

  const dirPairs = new Set(v.edges.filter((e) => e.directed).map((e) => `${e.from}->${e.to}`));
  const byTarget = new Map<string, string[]>();
  for (const [name, id] of Object.entries(v.tags ?? {})) {
    if (placed.has(id)) byTarget.set(id, [...(byTarget.get(id) ?? []), name]);
  }
  const chipW = (name: string) => 16 + 8.6 * name.length;
  const tagItems = [...byTarget].flatMap(([id, names]) => {
    const node = placed.get(id)!;
    names.sort((a, b) => pointerRank(a) - pointerRank(b));
    const total = names.reduce((w, nm) => w + chipW(nm), 0) + (names.length - 1) * 4;
    let x0 = node.x - total / 2;
    return names.map((name) => {
      const w = chipW(name);
      const item = { name, x: x0 + w / 2, y: node.y - G_NODE_R - 30 };
      x0 += w + 4;
      return item;
    });
  });

  const ease = [0.4, 0, 0.2, 1] as const;

  return (
    <div ref={wrapRef} className="flex w-full flex-col items-center gap-3" role="img" aria-label={`Graph with ${v.nodes.length} vertices and ${v.edges.length} edges`}>
      <div className="flex w-full flex-wrap items-start justify-center gap-4">
        <div className="max-w-full overflow-x-auto rounded-xl border border-border/60 bg-bg-deep/40 p-1">
          <div className="relative" style={{ width: layout.width, height: layout.height }}>
            <svg className="pointer-events-none absolute inset-0" width={layout.width} height={layout.height} aria-hidden="true">
              <defs>
                {(Object.keys(EDGE_COLOR) as (keyof typeof EDGE_COLOR)[]).map((k) => (
                  <marker key={k} id={`g-arr-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                    <path d="M 0 0 L 10 5 L 0 10 z" style={{ fill: EDGE_COLOR[k] }} />
                  </marker>
                ))}
              </defs>
              {v.edges.map((e) => {
                const a = placed.get(e.from);
                const b = placed.get(e.to);
                if (!a || !b || a.id === b.id) return null;
                const curved = !!e.directed && dirPairs.has(`${e.to}->${e.from}`);
                const geom = edgeGeometry(a, b, curved, !!e.directed);
                const ek = comparing.has(e.id) ? "comparing" : moved.has(e.id) ? "moved" : (e.state ?? "default");
                const color = EDGE_COLOR[ek];
                const thick = ek === "default" || ek === "ruled" ? 2.5 : 4;
                return (
                  <g key={e.id}>
                    <motion.path
                      d={geom.path}
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={ek === "ruled" ? "5 5" : undefined}
                      markerEnd={e.directed ? `url(#g-arr-${ek})` : undefined}
                      initial={false}
                      animate={{ d: geom.path, stroke: color, strokeWidth: thick, opacity: ek === "ruled" ? 0.5 : 1 }}
                      transition={{ duration: t(0.35), ease }}
                    />
                  </g>
                );
              })}
            </svg>

            {v.edges.map((e) => {
              if (e.weight === undefined) return null;
              const a = placed.get(e.from);
              const b = placed.get(e.to);
              if (!a || !b) return null;
              const curved = !!e.directed && dirPairs.has(`${e.to}->${e.from}`);
              const geom = edgeGeometry(a, b, curved, !!e.directed);
              const ek = comparing.has(e.id) ? "comparing" : moved.has(e.id) ? "moved" : (e.state ?? "default");
              return (
                <span
                  key={`w-${e.id}`}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-md border bg-surface px-1.5 font-mono text-xs font-bold leading-5"
                  style={{
                    left: geom.mx,
                    top: geom.my,
                    borderColor: ek === "default" ? "var(--border)" : EDGE_COLOR[ek],
                    color: ek === "ruled" ? "var(--c-ruled)" : "var(--text)",
                  }}
                >
                  {e.weight}
                </span>
              );
            })}

            <AnimatePresence initial={false}>
              {v.nodes.map((n) => {
                const p = placed.get(n.id);
                if (!p) return null;
                const cmp = comparing.has(n.id);
                const mv = moved.has(n.id);
                const lookKey = lookFor(cmp, mv, n.state);
                const look = LOOKS[lookKey];
                const glow = n.state === "active" || n.state === "error" || cmp || mv;
                const distChanged = prevDist.get(n.id) !== n.dist && n.dist !== undefined;
                return (
                  <motion.div
                    key={n.id}
                    className="absolute left-0 top-0"
                    style={{ width: G_NODE_R * 2, height: G_NODE_R * 2, marginLeft: -G_NODE_R, marginTop: -G_NODE_R, zIndex: 2 }}
                    initial={false}
                    animate={{ x: p.x, y: p.y, scale: n.state === "active" ? 1.08 : 1 }}
                    transition={{ duration: t(0.42), ease }}
                  >
                    <div
                      className="relative grid h-full w-full place-items-center rounded-full border-2 font-mono text-base font-bold shadow-sm"
                      style={{
                        borderStyle: n.state === "ruled" ? "dashed" : "solid",
                        borderColor: look.border,
                        background: look.bg,
                        color: look.color,
                        transition: `border-color ${t(0.28)}s, background-color ${t(0.28)}s`,
                        boxShadow: glow ? `0 0 14px ${mix(look.border, 52)}` : undefined,
                      }}
                    >
                      {n.label}
                      <AnimatePresence initial={false}>
                        {n.order !== undefined && (
                          <motion.span
                            key="ord"
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                            transition={{ duration: t(0.28) }}
                            className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full border-2 px-1 font-mono text-xs font-bold leading-none"
                            style={{ borderColor: "var(--c-done)", background: "var(--surface)", color: "var(--text)" }}
                          >
                            {n.order}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                    {n.dist !== undefined && (
                      <div
                        className="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap rounded-md border px-1.5 font-mono leading-5"
                        style={{
                          borderColor: distChanged ? "var(--accent)" : "var(--border)",
                          background: distChanged ? mix("var(--accent)", 18, "var(--surface)") : "var(--surface)",
                          color: distChanged ? "var(--accent)" : "var(--text)",
                          transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s`,
                        }}
                      >
                        <DistOdometer value={String(n.dist)} dir={dir} />
                      </div>
                    )}
                    {n.sub !== undefined && n.sub !== "" && (
                      <div className="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap font-mono text-xs font-semibold text-faint">
                        {n.sub}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>

            <AnimatePresence initial={false}>
              {tagItems.map((tg) => {
                const c = pointerColor(tg.name);
                return (
                  <motion.div
                    key={tg.name}
                    className="pointer-events-none absolute left-0 top-0 z-10"
                    initial={{ x: tg.x, y: tg.y, opacity: 0 }}
                    animate={{ x: tg.x, y: tg.y, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: t(0.4), ease }}
                  >
                    <div
                      style={{ transform: "translateX(-50%)", borderColor: c, background: mix(c, 16, "var(--surface)"), color: pointerText(tg.name) }}
                      className="whitespace-nowrap rounded-md border px-1.5 font-mono text-xs font-bold leading-5"
                    >
                      {tg.name}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {v.side && <SideList side={v.side} />}
        {v.matrix && <MatrixSide m={v.matrix} />}
        {v.adjList && <AdjListSide adj={v.adjList} />}
      </div>

      {v.strips && v.strips.length > 0 && (
        <div className="max-w-full overflow-x-auto">
          {v.strips.map((s) => (
            <StripView key={s.label} strip={s} pointerRow={(ptr.get(s.label) ?? 0) > 0} rows={ptr.get(s.label) ?? 0} />
          ))}
        </div>
      )}

      {v.note && <div className="text-center font-mono text-sm font-semibold text-muted">{v.note}</div>}
    </div>
  );
}
