import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { LinkedListVisual, ListNodeV, Step } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf, mix } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";
import { pointerColor, pointerRank, pointerText } from "./pointerStyle";

const NODE_W = 52;
const NODE_H = 40;
const TAG_H = 26;
const RAISE = 62;
const BELOW = 56;
const NULL_W = 46;
const CHIP_W = 74;
const CHIP_H = 30;
const MAP_ZONE = 30 + CHIP_H + 10;

type P = { x: number; y: number };
const r1 = (n: number) => Math.round(n * 10) / 10;
const cubic = (a: P, c1: P, c2: P, b: P) => `M ${r1(a.x)} ${r1(a.y)} C ${r1(c1.x)} ${r1(c1.y)}, ${r1(c2.x)} ${r1(c2.y)}, ${r1(b.x)} ${r1(b.y)}`;

type Stats = { arcs: boolean; slots: number; tagStack: number; raised: boolean; labelled: boolean; labelLen: number; entries: number; map: boolean; lanes: number };

/** What the whole trace needs, so the layout never jumps while stepping. */
function statsOf(steps: Step[]): Stats {
  const st: Stats = { arcs: false, slots: 1, tagStack: 1, raised: false, labelled: false, labelLen: 0, entries: 0, map: false, lanes: 1 };
  for (const s of steps) {
    const v = s.visual;
    if (v.kind !== "list") continue;
    st.lanes = Math.max(st.lanes, v.lanes.length);
    for (const l of v.lanes) {
      const count = v.nodes.filter((n) => n.lane === l.id).length;
      st.slots = Math.max(st.slots, count + (l.nullEnd === false ? 0 : 1));
      if (l.label) {
        st.labelled = true;
        st.labelLen = Math.max(st.labelLen, l.label.length);
      }
    }
    // arrows that go below the lane (skips, back arrows, null stubs) need room under the nodes
    for (const l of v.lanes) {
      const ns = v.nodes.filter((n) => n.lane === l.id);
      const slot = new Map(ns.map((n, i) => [n.id, i]));
      ns.forEach((n, i) => {
        if (n.next === null) {
          if (!(i === ns.length - 1 && l.nullEnd !== false)) st.arcs = true;
        } else {
          const j = slot.get(n.next);
          if (j !== undefined && j !== i + 1) st.arcs = true;
        }
        if (v.doubly && n.prev) {
          const j = slot.get(n.prev);
          if (j !== undefined && j !== i - 1) st.arcs = true;
        }
      });
    }
    if (v.map) st.arcs = true;
    if (v.nodes.some((n) => n.raised)) st.raised = true;
    const per = new Map<string, number>();
    for (const target of Object.values(v.tags)) per.set(target, (per.get(target) ?? 0) + 1);
    st.tagStack = Math.max(st.tagStack, ...per.values());
    if (v.map) {
      st.map = true;
      st.entries = Math.max(st.entries, v.map.entries.length);
    }
  }
  return st;
}

type Geo = { gutter: number; pitch: number; tagZone: number; laneH: number; raise: number };

function Tag({ name, x, y, nearest }: { name: string; x: number; y: number; nearest: boolean }) {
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
        <div
          className="whitespace-nowrap rounded-md border px-1.5 text-sm font-semibold leading-[22px]"
          style={{ borderColor: c, background: mix(c, 16, "var(--surface)"), color: pointerText(name) }}
        >
          {name}
        </div>
        {nearest && (
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-full -translate-x-1/2"
            style={{ width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: `6px solid ${c}` }}
          />
        )}
      </div>
    </motion.div>
  );
}

/** Boxes and arrows for singly / doubly linked lists, with pointer tags, null terminators and relinking animations. */
export function LinkedListView() {
  const steps = usePlayer((s) => s.steps);
  const { index, delta } = useStepTransition();
  const { t } = useTiming();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const st = useMemo(() => statsOf(steps), [steps]);
  const step = steps[index];
  if (!step || step.visual.kind !== "list") return null;
  const v: LinkedListVisual = step.visual;
  const prevStep = steps[index - 1];
  const before = prevStep && prevStep.visual.kind === "list" ? prevStep.visual : undefined;

  const gutter = st.labelled || st.lanes > 1 ? Math.round(16 + st.labelLen * 8.6) : 0;
  const slots = Math.max(st.slots, st.map ? st.entries : 0);
  const pitch = Math.max(76, Math.min(100, Math.floor(((width || 560) - gutter - 12) / slots)));
  const raise = st.raised ? RAISE : 0;
  const tagZone = st.tagStack * TAG_H + 12;
  const laneH = tagZone + raise + NODE_H + (st.arcs ? BELOW : 10);
  const geo: Geo = { gutter, pitch, tagZone, laneH, raise };
  const lanesH = v.lanes.length * laneH;
  const totalH = lanesH + (st.map ? MAP_ZONE : 0);
  const totalW = gutter + slots * pitch + 8;

  const laneIdx = new Map(v.lanes.map((l, k) => [l.id, k]));
  const laneNodes = new Map(v.lanes.map((l) => [l.id, v.nodes.filter((n) => n.lane === l.id)]));
  const rowY = (li: number) => li * geo.laneH + geo.tagZone + geo.raise;
  type Placed = { n: ListNodeV; slot: number; li: number; x: number; y: number };
  const placed = new Map<string, Placed>();
  for (const l of v.lanes)
    laneNodes.get(l.id)!.forEach((n, slot) => {
      const li = laneIdx.get(l.id)!;
      placed.set(n.id, { n, slot, li, x: gutter + slot * pitch, y: rowY(li) - (n.raised ? raise : 0) });
    });
  const nullEnd = (laneId: string) => v.lanes.find((l) => l.id === laneId)?.nullEnd !== false;

  /** Path of `src.next` (or `.prev`) aiming at `target`, or undefined when nothing is drawn. */
  const route = (src: Placed, target: string | null, kind: "next" | "prev"): { d: string; from: P } | undefined => {
    const dy = v.doubly ? (kind === "next" ? -7 : 7) : 0;
    const side = v.doubly ? (kind === "next" ? 9 : -9) : 9;
    const sCy = src.y + NODE_H / 2;
    if (target === null) {
      if (kind === "prev") return undefined;
      const count = laneNodes.get(src.n.lane)!.length;
      if (src.slot === count - 1 && nullEnd(src.n.lane)) {
        const a = { x: src.x + NODE_W, y: sCy + dy };
        const b = { x: gutter + count * pitch, y: rowY(src.li) + NODE_H / 2 + dy };
        const m = Math.max(8, (b.x - a.x) / 2);
        return { d: cubic(a, { x: a.x + m, y: a.y }, { x: b.x - m, y: b.y }, b), from: a };
      }
      const a = { x: src.x + NODE_W / 2 + (v.doubly ? 0 : -12), y: src.y + NODE_H };
      return { d: cubic(a, { x: a.x, y: a.y + 8 }, { x: a.x, y: a.y + 14 }, { x: a.x, y: a.y + 24 }), from: a };
    }
    const tg = placed.get(target);
    if (!tg) return undefined;
    if (tg.li !== src.li) {
      const down = tg.li > src.li;
      const a = { x: src.x + NODE_W / 2 + side, y: down ? src.y + NODE_H : src.y };
      const b = { x: tg.x + NODE_W / 2 + side, y: down ? tg.y : tg.y + NODE_H };
      const m = Math.max(14, Math.abs(b.y - a.y) / 2);
      return { d: cubic(a, { x: a.x, y: a.y + (down ? m : -m) }, { x: b.x, y: b.y + (down ? -m : m) }, b), from: a };
    }
    const d = tg.slot - src.slot;
    if (d === 0) {
      const a = { x: src.x + NODE_W / 2 + 12, y: src.y + NODE_H };
      const b = { x: src.x + NODE_W / 2 - 12, y: src.y + NODE_H };
      return { d: cubic(a, { x: a.x + 14, y: a.y + 40 }, { x: b.x - 14, y: b.y + 40 }, b), from: a };
    }
    if ((kind === "next" && d === 1) || (kind === "prev" && d === -1)) {
      const fwd = d === 1;
      const a = { x: fwd ? src.x + NODE_W : src.x, y: sCy + dy };
      const b = { x: fwd ? tg.x : tg.x + NODE_W, y: tg.y + NODE_H / 2 + dy };
      const m = Math.max(8, Math.abs(b.x - a.x) / 2);
      return { d: cubic(a, { x: a.x + (fwd ? m : -m), y: a.y }, { x: b.x + (fwd ? -m : m), y: b.y }, b), from: a };
    }
    const depth = 22 + 9 * Math.min(Math.abs(d), 5) + (kind === "prev" ? 8 : 0);
    const a = { x: src.x + NODE_W / 2 + side, y: src.y + NODE_H };
    const b = { x: tg.x + NODE_W / 2 + side, y: tg.y + NODE_H };
    return { d: cubic(a, { x: a.x, y: a.y + depth * 1.3 }, { x: b.x, y: b.y + depth * 1.3 }, b), from: a };
  };

  type Arrow = { key: string; d: string; from: P; kind: "next" | "prev"; hot: boolean; ghost?: string };
  const arrows: Arrow[] = [];
  for (const p of placed.values()) {
    for (const kind of ["next", "prev"] as const) {
      if (kind === "prev" && !v.doubly) continue;
      const target = kind === "next" ? p.n.next : (p.n.prev ?? null);
      const r = route(p, target, kind);
      if (!r) continue;
      const old = before?.nodes.find((x) => x.id === p.n.id);
      const oldTarget = old ? (kind === "next" ? old.next : (old.prev ?? null)) : target;
      const hot = !!old && oldTarget !== target;
      let ghost: string | undefined;
      if (hot && delta === 1) {
        const g = oldTarget === null || placed.has(oldTarget) ? route(p, oldTarget, kind) : undefined;
        if (g && g.d !== r.d) ghost = g.d;
      }
      arrows.push({ key: `${p.n.id}:${kind}`, d: r.d, from: r.from, kind, hot, ghost });
    }
  }

  // pointer tags, grouped by what they point at
  const byTarget = new Map<string, string[]>();
  for (const [name, target] of Object.entries(v.tags)) byTarget.set(target, [...(byTarget.get(target) ?? []), name]);
  const tagItems: { name: string; x: number; y: number; nearest: boolean }[] = [];
  for (const [target, names] of byTarget) {
    names.sort((a, b) => pointerRank(a) - pointerRank(b));
    let x: number;
    let top: number;
    if (target.startsWith("null:")) {
      const lane = target.slice(5);
      const li = laneIdx.get(lane) ?? 0;
      x = gutter + laneNodes.get(lane)!.length * pitch + NULL_W / 2;
      top = rowY(li) + (NODE_H - 26) / 2;
    } else {
      const p = placed.get(target);
      if (!p) continue;
      x = p.x + NODE_W / 2;
      top = p.y;
    }
    names.forEach((name, k) => tagItems.push({ name, x, y: top - 8 - (k + 1) * TAG_H + 2, nearest: k === 0 }));
  }

  // hash map chips under the lanes
  const chipX = (k: number) => gutter + k * (CHIP_W + 10);
  const chipY = lanesH + 28;
  const mapArrows = (v.map?.entries ?? []).flatMap((e, k) => {
    const p = e.node ? placed.get(e.node) : undefined;
    if (!p) return [];
    const a = { x: chipX(k) + CHIP_W / 2, y: chipY };
    const b = { x: p.x + NODE_W / 2, y: p.y + NODE_H };
    const m = Math.max(16, Math.abs(a.y - b.y) / 2);
    return [{ key: `map:${e.key}`, d: cubic(a, { x: a.x, y: a.y - m }, { x: b.x, y: b.y + m }, b), from: a }];
  });

  const aria = `Linked list: ${v.lanes.map((l) => laneNodes.get(l.id)!.map((n) => n.value).join(" → ")).join(" / ")}`;
  const colorOf = (a: Arrow) => (a.hot ? "var(--c-comparing)" : a.kind === "prev" ? "var(--p-j)" : "var(--accent)");
  const markerOf = (a: Arrow) => (a.hot ? "ll-hot" : a.kind === "prev" ? "ll-prev" : "ll-next");

  return (
    <div ref={wrapRef} className="w-full overflow-x-auto overflow-y-hidden" role="img" aria-label={aria}>
      <div className="relative mx-auto" style={{ width: totalW, height: totalH }}>
        {v.lanes.map((l, li) =>
          l.label ? (
            <div key={l.id} className="absolute left-0 flex items-center font-mono text-sm font-semibold text-faint" style={{ top: rowY(li), height: NODE_H, width: gutter - 6 }}>
              {l.label}
            </div>
          ) : null,
        )}

        {v.lanes.map((l, li) => {
          if (l.nullEnd === false) return null;
          const count = laneNodes.get(l.id)!.length;
          const x = gutter + count * pitch;
          const y = rowY(li) + (NODE_H - 26) / 2;
          return (
            <motion.div
              key={`null-${l.id}`}
              className="absolute left-0 top-0 grid place-items-center rounded-md border-2 border-dashed font-mono text-sm font-semibold text-faint"
              style={{ width: NULL_W, height: 26, borderColor: mix("var(--text)", 22) }}
              initial={false}
              animate={{ x, y }}
              transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
            >
              null
            </motion.div>
          );
        })}

        <AnimatePresence initial={false}>
          {[...placed.values()].map(({ n, x, y }) => {
            const look = LOOKS[lookOf(false, false, n.state)];
            return (
              <motion.div
                key={n.id}
                className="absolute left-0 top-0 grid place-items-center rounded-lg border-2 font-mono font-bold shadow-sm"
                style={{
                  width: NODE_W,
                  height: NODE_H,
                  fontSize: String(n.value).length > 3 ? 14 : 17,
                  borderStyle: n.dummy ? "dashed" : "solid",
                  borderColor: look.border,
                  background: n.dummy && !n.state ? "transparent" : look.bg,
                  color: n.dummy && !n.state ? "var(--text-muted)" : look.color,
                  transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s`,
                  boxShadow: n.state === "active" || n.raised ? `0 0 14px ${mix(look.border, 45)}` : undefined,
                  zIndex: n.raised ? 3 : 1,
                }}
                initial={{ opacity: 0, scale: 0.7, x, y }}
                animate={{ opacity: 1, scale: 1, x, y }}
                exit={{ opacity: 0, scale: 0.7, y: y + 22 }}
                transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={String(n.value)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: t(0.3) }}>
                    {n.value}
                  </motion.span>
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {[...placed.values()].map((p) => {
          const stub = p.n.next === null && !(p.slot === laneNodes.get(p.n.lane)!.length - 1 && nullEnd(p.n.lane));
          return stub ? (
            <motion.span
              key={`stub-${p.n.id}`}
              className="absolute left-0 top-0 font-mono text-sm font-semibold text-faint"
              style={{ marginLeft: -14 }}
              initial={false}
              animate={{ x: p.x + NODE_W / 2 + (v.doubly ? 0 : -12), y: p.y + NODE_H + 24 }}
              transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
            >
              null
            </motion.span>
          ) : null;
        })}

        <svg className="pointer-events-none absolute inset-0 z-[2]" width={totalW} height={totalH} aria-hidden="true">
          <defs>
            {[
              ["ll-next", "var(--accent)"],
              ["ll-prev", "var(--p-j)"],
              ["ll-hot", "var(--c-comparing)"],
              ["ll-ghost", "var(--c-error)"],
            ].map(([id, c]) => (
              <marker key={id} id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={c} />
              </marker>
            ))}
          </defs>
          <AnimatePresence initial={false}>
            {arrows.map((a) => (
              <motion.g key={a.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: t(0.35) }}>
                <motion.path
                  fill="none"
                  strokeLinecap="round"
                  markerEnd={`url(#${markerOf(a)})`}
                  initial={{ d: a.d, stroke: colorOf(a), strokeWidth: 2.5 }}
                  animate={{ d: a.d, stroke: colorOf(a), strokeWidth: a.hot ? 4 : 2.5 }}
                  transition={{ duration: t(0.55), ease: [0.4, 0, 0.2, 1] }}
                />
                <motion.circle r={4} initial={{ cx: a.from.x, cy: a.from.y }} animate={{ cx: a.from.x, cy: a.from.y, fill: colorOf(a) }} transition={{ duration: t(0.55), ease: [0.4, 0, 0.2, 1] }} />
              </motion.g>
            ))}
          </AnimatePresence>
          {arrows.map((a) =>
            a.ghost ? (
              <motion.path
                key={`ghost-${index}-${a.key}`}
                d={a.ghost}
                fill="none"
                stroke="var(--c-error)"
                strokeWidth={3}
                strokeDasharray="6 5"
                markerEnd="url(#ll-ghost)"
                initial={{ opacity: 0.85 }}
                animate={{ opacity: 0 }}
                transition={{ duration: t(0.9), delay: t(0.15), ease: "easeOut" }}
              />
            ) : null,
          )}
          {mapArrows.map((a) => (
            <motion.path
              key={a.key}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2}
              strokeDasharray="2 5"
              strokeLinecap="round"
              markerEnd="url(#ll-next)"
              initial={{ d: a.d, opacity: 0 }}
              animate={{ d: a.d, opacity: 1 }}
              transition={{ duration: t(0.55), ease: [0.4, 0, 0.2, 1] }}
            />
          ))}
        </svg>

        <AnimatePresence initial={false}>
          {tagItems.map((tg) => (
            <Tag key={tg.name} name={tg.name} x={tg.x} y={tg.y} nearest={tg.nearest} />
          ))}
        </AnimatePresence>

        {v.map && (
          <>
            <div className="absolute font-mono text-sm font-semibold text-faint" style={{ left: 0, top: lanesH + 4, width: Math.max(gutter, 8) + 200 }}>
              {v.map.title}
            </div>
            <AnimatePresence initial={false}>
              {v.map.entries.map((e, k) => {
                const l = LOOKS[lookOf(false, false, e.state)];
                return (
                  <motion.div
                    key={e.key}
                    className="absolute left-0 top-0 flex items-center justify-center gap-1.5 rounded-lg border-2 font-mono text-sm font-bold"
                    style={{ width: CHIP_W, height: CHIP_H, borderColor: l.border, background: l.bg, color: l.color }}
                    initial={{ opacity: 0, x: chipX(k), y: chipY + 10 }}
                    animate={{ opacity: 1, x: chipX(k), y: chipY }}
                    exit={{ opacity: 0, y: chipY + 14 }}
                    transition={{ duration: t(0.45) }}
                  >
                    {e.key}
                    <span className="text-faint">→</span>
                    <span style={{ color: "var(--accent)" }}>●</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
}
