import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { HashVisual, Step } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf, mix, opIds } from "./cellStyle";
import { useTiming } from "./hooks";
import { pointerColor, pointerText } from "./pointerStyle";
import { StripView, pointerLabels } from "./SeqParts";
import { useStageHeight } from "./stageSpace";

const IDX_W = 38;
const BOX_W = 92;
const BOX_H = 30;
const STEP = 118; // box + arrow
const HEAD = 28;
const TABLE_GAP = 44;
const GUTTER = 64;

type Stats = { chain: Map<string, number>; cap: Map<string, number>; calc: boolean; pointers: boolean; maxCap: number; stats: boolean };

function statsOf(steps: Step[]): Stats {
  const st: Stats = { chain: new Map(), cap: new Map(), calc: false, pointers: false, maxCap: 1, stats: false };
  for (const s of steps) {
    if (s.visual.kind !== "hash") continue;
    const v = s.visual;
    if (v.calc) st.calc = true;
    if (v.stats) st.stats = true;
    let cap = 0;
    for (const t of v.tables) {
      st.cap.set(t.id, Math.max(st.cap.get(t.id) ?? 0, t.buckets.length));
      st.chain.set(t.id, Math.max(st.chain.get(t.id) ?? 1, ...t.buckets.map((b) => b.length)));
      if (Object.keys(t.pointers).length) st.pointers = true;
      cap = Math.max(cap, t.buckets.length);
    }
    st.maxCap = Math.max(st.maxCap, cap);
  }
  return st;
}

/** Hash tables: bucket index → chain of entries. Entries keep their id, so a rehash makes them glide into the new table. */
export function HashTableView() {
  const steps = usePlayer((s) => s.steps);
  const index = usePlayer((s) => s.index);
  const { t } = useTiming();
  const stageH = useStageHeight();
  const st = useMemo(() => statsOf(steps), [steps]);
  const ptr = useMemo(() => pointerLabels(steps), [steps]);
  const step = steps[index];
  if (!step || step.visual.kind !== "hash") return null;
  const v: HashVisual = step.visual;

  const avail = stageH > 0 ? stageH - 120 - (v.strips.length ? 64 : 0) : 300;
  const rowH = Math.max(28, Math.min(42, Math.floor(avail / st.maxCap)));
  const boxH = Math.min(BOX_H, rowH - 4);
  const comparing = new Set<string>();
  for (const o of step.ops) if (o.t === "compare") (comparing.add(o.a.id), comparing.add(o.b.id));
  const hot = opIds(step.ops, ["swap", "move", "set", "highlight", "visit"]);

  // x origin of every table (tables are laid out left to right, widths follow the longest chain ever shown)
  const gutter = st.pointers ? GUTTER : 0;
  let x = gutter;
  const origin = new Map<string, number>();
  for (const tb of v.tables) {
    origin.set(tb.id, x);
    x += IDX_W + 16 + (st.chain.get(tb.id) ?? 1) * STEP - 18 + TABLE_GAP;
  }
  const totalW = Math.max(x - TABLE_GAP, 200);
  const totalH = HEAD + st.maxCap * rowH + 4;
  const yOf = (b: number) => HEAD + b * rowH + (rowH - boxH) / 2;
  const ease = [0.4, 0, 0.2, 1] as const;

  type Placed = { id: string; table: string; x: number; y: number; prev: { x: number; y: number }; first: boolean };
  const placed: Placed[] = [];
  const entries = new Map<string, HashVisual["tables"][number]["buckets"][number][number]>();
  for (const tb of v.tables) {
    const ox = origin.get(tb.id)!;
    tb.buckets.forEach((chain, b) => {
      chain.forEach((e, k) => {
        entries.set(e.id, e);
        const ex = ox + IDX_W + 16 + k * STEP;
        const prevRight = k === 0 ? ox + IDX_W : ex - STEP + BOX_W;
        placed.push({ id: e.id, table: tb.id, x: ex, y: yOf(b), prev: { x: prevRight, y: yOf(b) + boxH / 2 }, first: k === 0 });
      });
    });
  }

  const total = v.tables.reduce((n, tb) => n + tb.buckets.reduce((m, b) => m + b.length, 0), 0);
  return (
    <div className="flex w-full flex-col items-center gap-2" role="img" aria-label={`Hash table${v.tables.length > 1 ? "s" : ""} holding ${total} entr${total === 1 ? "y" : "ies"}`}>
      {st.calc && (
        <div className="flex min-h-[40px] items-center">
          <AnimatePresence mode="popLayout" initial={false}>
            {v.calc && (
              <motion.div
                key={v.calc}
                className="rounded-lg border-2 px-3 py-1 font-mono text-base font-bold"
                style={{ borderColor: "var(--accent)", background: mix("var(--accent)", 12, "var(--surface)"), color: "var(--text)" }}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: t(0.3) }}
              >
                {v.calc}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
      {v.strips.length > 0 && (
        <div className="max-w-full overflow-x-auto">
          {v.strips.map((s) => (
            <StripView key={s.label} strip={s} pointerRow={ptr.has(s.label)} />
          ))}
        </div>
      )}
      <div className="max-w-full overflow-x-auto overflow-y-hidden">
        <div className="relative mx-auto" style={{ width: totalW, height: totalH }}>
          {v.tables.map((tb) => {
            const ox = origin.get(tb.id)!;
            return (
              <div key={tb.id} style={{ opacity: tb.dim ? 0.7 : 1, transition: `opacity ${t(0.4)}s` }}>
                <div className="absolute font-mono text-sm font-semibold text-faint" style={{ left: ox, top: 0, width: 260 }}>
                  {tb.label}
                </div>
                {tb.buckets.map((chain, b) => {
                  const mark = tb.marks[b];
                  const look = LOOKS[lookOf(false, false, mark)];
                  const names = Object.entries(tb.pointers).filter(([, slot]) => slot === b).map(([n]) => n);
                  return (
                    <div key={b}>
                      {names.map((n) => (
                        <div
                          key={n}
                          className="absolute whitespace-nowrap rounded-md border px-1.5 text-sm font-semibold leading-[22px]"
                          style={{ left: ox - GUTTER + 4, top: yOf(b) + (boxH - 24) / 2, borderColor: pointerColor(n), background: mix(pointerColor(n), 16, "var(--surface)"), color: pointerText(n) }}
                        >
                          {n} →
                        </div>
                      ))}
                      <div
                        className="absolute grid place-items-center rounded-md border-2 font-mono text-sm font-bold"
                        style={{ left: ox, top: yOf(b), width: IDX_W, height: boxH, borderColor: mark ? look.border : mix("var(--text)", 22), background: mark ? look.bg : "var(--surface-2)", color: mark ? look.color : "var(--text-muted)", transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s` }}
                      >
                        {b}
                      </div>
                      {chain.length === 0 && (
                        <div className="absolute font-mono text-sm text-faint" style={{ left: ox + IDX_W + 12, top: yOf(b), lineHeight: `${boxH}px` }}>
                          null
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          <svg className="pointer-events-none absolute inset-0" width={totalW} height={totalH} aria-hidden="true">
            <defs>
              <marker id="ht-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
                <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
              </marker>
            </defs>
            <AnimatePresence initial={false}>
              {placed.map((p) => (
                <motion.line
                  key={`arrow-${p.id}`}
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  markerEnd="url(#ht-arrow)"
                  initial={{ opacity: 0, x1: p.prev.x, y1: p.prev.y, x2: p.x - 2, y2: p.y + boxH / 2 }}
                  animate={{ opacity: 1, x1: p.prev.x, y1: p.prev.y, x2: p.x - 2, y2: p.y + boxH / 2 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: t(0.5), ease }}
                />
              ))}
            </AnimatePresence>
          </svg>

          <AnimatePresence initial={false}>
            {placed.map((p) => {
              const e = entries.get(p.id)!;
              const look = LOOKS[lookOf(comparing.has(e.id), hot.has(e.id), e.state)];
              const glow = e.state === "active" || e.state === "error" || comparing.has(e.id) || hot.has(e.id);
              return (
                <motion.div
                  key={e.id}
                  className="absolute left-0 top-0 grid place-items-center whitespace-nowrap rounded-lg border-2 font-mono text-[15px] font-bold shadow-sm"
                  style={{ width: BOX_W, height: boxH, borderColor: look.border, background: look.bg, color: look.color, zIndex: 2, transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s`, boxShadow: glow ? `0 0 12px ${mix(look.border, 45)}` : undefined }}
                  initial={{ opacity: 0, scale: 0.7, x: p.x, y: p.y }}
                  animate={{ opacity: 1, scale: 1, x: p.x, y: p.y }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ duration: t(0.55), ease }}
                >
                  {e.key}
                  {e.value !== undefined && <span className="text-faint">:</span>}
                  {e.value !== undefined && e.value}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
      {st.stats && <div className="min-h-[22px] text-center font-mono text-sm font-semibold text-muted">{v.stats ?? ""}</div>}
      {v.note && <div className="text-center text-sm font-semibold text-muted">{v.note}</div>}
    </div>
  );
}
