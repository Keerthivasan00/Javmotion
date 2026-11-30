import { AnimatePresence, motion } from "motion/react";
import type { CellState } from "../../engine/types";
import { LOOKS, lookOf, mix } from "./cellStyle";
import { useTiming } from "./hooks";
import { pointerColor, pointerRank, pointerText } from "./pointerStyle";

export const NODE_R = 21;
export const TAG_H = 26;

/** A node of a drawn tree: centre in pixels, who its parent is, how it looks. */
export type CNode = {
  id: string;
  text: string | number;
  x: number;
  y: number;
  parent: string | null;
  state?: CellState;
  edge?: CellState;
  order?: number;
  sub?: string;
  end?: boolean;
  elabel?: string;
  floating?: boolean;
  /** Transient highlight from this step's ops. */
  hot?: "comparing" | "moved";
};

const EDGE_COLOR: Record<string, string> = {
  active: "var(--c-active)",
  done: "var(--c-done)",
  error: "var(--c-error)",
  ruled: mix("var(--text)", 22),
  default: mix("var(--text)", 38),
};

function trimmed(a: { x: number; y: number }, b: { x: number; y: number }): { x1: number; y1: number; x2: number; y2: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const r = Math.min(NODE_R, len / 2);
  return { x1: a.x + ux * r, y1: a.y + uy * r, x2: b.x - ux * (r + 1), y2: b.y - uy * (r + 1) };
}

function TagChip({ name, x, y, nearest }: { name: string; x: number; y: number; nearest: boolean }) {
  const { t } = useTiming();
  const c = pointerColor(name);
  return (
    <motion.div
      className="pointer-events-none absolute left-0 top-0 z-10"
      initial={{ x, y, opacity: 0 }}
      animate={{ x, y, opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
    >
      <div style={{ transform: "translateX(-50%)" }} className="relative">
        <div className="whitespace-nowrap rounded-md border px-1.5 text-sm font-semibold leading-[22px]" style={{ borderColor: c, background: mix(c, 16, "var(--surface)"), color: pointerText(name) }}>
          {name}
        </div>
        {nearest && (
          <span aria-hidden="true" className="absolute left-1/2 top-full -translate-x-1/2" style={{ width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: `6px solid ${c}` }} />
        )}
      </div>
    </motion.div>
  );
}

/**
 * Draws positioned tree nodes with their edges, pointer tags and dashed "about to be written" arrows.
 * Everything is keyed by id, so when positions change nodes glide and edges stretch with them.
 */
export function TreeCanvas({ nodes, width, height, tags, ghosts = [], tagTop }: { nodes: CNode[]; width: number; height: number; tags: Record<string, string>; ghosts?: { from: string; to: string }[]; tagTop: number }) {
  const { t } = useTiming();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const ease = [0.4, 0, 0.2, 1] as const;

  const edges = nodes.flatMap((n) => {
    const p = n.parent ? byId.get(n.parent) : undefined;
    return p ? [{ n, p, ...trimmed(p, n) }] : [];
  });

  const byTarget = new Map<string, string[]>();
  for (const [name, id] of Object.entries(tags)) if (byId.has(id)) byTarget.set(id, [...(byTarget.get(id) ?? []), name]);
  // several tags on one node sit side by side above it, so the stage needs just one row for tags
  const chipW = (name: string) => 16 + 8.6 * name.length;
  const tagItems = [...byTarget].flatMap(([id, names]) => {
    const n = byId.get(id)!;
    names.sort((a, b) => pointerRank(a) - pointerRank(b));
    const total = names.reduce((w, name) => w + chipW(name), 0) + (names.length - 1) * 4;
    let x0 = n.x - total / 2;
    return names.map((name) => {
      const w = chipW(name);
      const item = { name, x: x0 + w / 2, y: n.y - NODE_R - 8 - TAG_H + 2, nearest: names.length === 1 };
      x0 += w + 4;
      return item;
    });
  });

  return (
    <div className="relative" style={{ width, height, paddingTop: 0 }} data-tag-top={tagTop}>
      <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
        <defs>
          <marker id="tr-ghost" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--c-comparing)" />
          </marker>
        </defs>
        <AnimatePresence initial={false}>
          {edges.map(({ n, x1, y1, x2, y2 }) => {
            const key = n.edge ?? "default";
            const color = EDGE_COLOR[key];
            return (
              <motion.line
                key={`edge-${n.id}`}
                strokeLinecap="round"
                strokeDasharray={key === "ruled" || n.floating ? "5 5" : undefined}
                initial={{ x1, y1, x2, y2, opacity: 0, stroke: color, strokeWidth: 2.5 }}
                animate={{ x1, y1, x2, y2, opacity: 1, stroke: color, strokeWidth: key === "default" || key === "ruled" ? 2.5 : 4 }}
                exit={{ opacity: 0 }}
                transition={{ duration: t(0.5), ease }}
              />
            );
          })}
        </AnimatePresence>
        {ghosts.map((g) => {
          const a = byId.get(g.from);
          const b = byId.get(g.to);
          if (!a || !b) return null;
          const l = trimmed(a, b);
          return <line key={`ghost-${g.from}-${g.to}`} {...l} stroke="var(--c-comparing)" strokeWidth={3} strokeDasharray="7 5" strokeLinecap="round" markerEnd="url(#tr-ghost)" />;
        })}
      </svg>

      {edges.map(({ n, p }) =>
        n.elabel ? (
          <motion.div
            key={`el-${n.id}`}
            className="pointer-events-none absolute left-0 top-0 grid place-items-center rounded-md border border-border bg-surface px-1 font-mono text-sm font-bold leading-[18px]"
            style={{ minWidth: 18, marginLeft: -9, marginTop: -9, color: "var(--accent)" }}
            initial={false}
            animate={{ x: (p.x + n.x) / 2 + (n.x < p.x ? -7 : n.x > p.x ? 7 : 9), y: (p.y + n.y) / 2 }}
            transition={{ duration: t(0.5), ease }}
          >
            {n.elabel}
          </motion.div>
        ) : null,
      )}

      <AnimatePresence initial={false}>
        {nodes.map((n) => {
          const look = LOOKS[lookOf(n.hot === "comparing", n.hot === "moved", n.state)];
          const glow = n.state === "active" || n.state === "error" || n.hot !== undefined;
          const text = String(n.text);
          return (
            <motion.div
              key={n.id}
              className="absolute left-0 top-0"
              style={{ width: NODE_R * 2, height: NODE_R * 2, marginLeft: -NODE_R, marginTop: -NODE_R, zIndex: 2 }}
              initial={{ opacity: 0, scale: 0.5, x: n.x, y: n.y }}
              animate={{ opacity: n.floating ? 0.75 : 1, scale: 1, x: n.x, y: n.y }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ duration: t(0.5), ease }}
            >
              <div
                className="relative grid h-full w-full place-items-center rounded-full border-2 font-mono font-bold shadow-sm"
                style={{
                  fontSize: text.length > 3 ? 13 : 17,
                  borderStyle: n.state === "ruled" ? "dashed" : "solid",
                  borderColor: look.border,
                  background: look.bg,
                  color: look.color,
                  transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s`,
                  boxShadow: [glow ? `0 0 14px ${mix(look.border, 45)}` : "", n.end ? `0 0 0 3px var(--surface), 0 0 0 5px ${mix("var(--c-done)", 90)}` : ""].filter(Boolean).join(", ") || undefined,
                }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: t(0.3) }}>
                    {text}
                  </motion.span>
                </AnimatePresence>
                <AnimatePresence initial={false}>
                  {n.order !== undefined && (
                    <motion.span
                      key="order"
                      className="absolute -right-2.5 -top-2.5 grid h-[22px] min-w-[22px] place-items-center rounded-full border-2 px-1 font-mono text-[13px] font-bold leading-none"
                      style={{ borderColor: "var(--c-done)", background: "var(--surface)", color: "var(--text)" }}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{ duration: t(0.35) }}
                    >
                      {n.order}
                    </motion.span>
                  )}
                </AnimatePresence>
                {n.sub !== undefined && n.sub !== "" && (
                  <span className="absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap pt-0.5 font-mono text-sm font-semibold leading-[18px] text-faint">{n.sub}</span>
                )}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {tagItems.map((tg) => (
          <TagChip key={tg.name} name={tg.name} x={tg.x} y={tg.y} nearest={tg.nearest} />
        ))}
      </AnimatePresence>
    </div>
  );
}
