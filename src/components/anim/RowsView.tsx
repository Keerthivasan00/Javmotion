import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp } from "lucide-react";
import type { RangeMark, Row, RowsVisual } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf, mix, opIds } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";
import { useStageHeight } from "./stageSpace";
import { pointerColor, pointerRank, pointerText } from "./pointerStyle";

const GUTTER = 72;
const IDX_H = 20;
const PTR_H = 26;
const BRACE_H = 22;
const ROW_GAP = 6;
const BUCKET_CHIP = 28;
const MIN_CELL = 32;
const MAX_CELL = 50;

type Stats = { bigTop: Set<string>; ptr: Map<string, number>; brace: Map<string, number>; cols: number; labelled: boolean; cmp: boolean; maxBucket: number; buckets: number; valLen: number; labelLen: number };

/** What this trace needs, so nothing jumps while stepping: pointer rows, brace levels, columns, buckets. */
function statsOf(steps: { visual: unknown; ops: { t: string }[] }[]): Stats {
  const st: Stats = { bigTop: new Set(), ptr: new Map(), brace: new Map(), cols: 1, labelled: false, cmp: false, maxBucket: 0, buckets: 0, valLen: 1, labelLen: 0 };
  for (const s of steps) {
    const v = s.visual as RowsVisual;
    if (v.kind !== "rows") continue;
    for (const o of s.ops as { t: string; a?: { id: string }; b?: { id: string } }[]) {
      if (o.t !== "compare" || !o.a || !o.b) continue;
      st.cmp = true;
      // the compare badge sits in the top gap of the lower of the two rows
      const idx = [o.a.id, o.b.id].map((id) => v.rows.findIndex((r) => r.id === id.split(":")[0]));
      const low = v.rows[Math.max(...idx)];
      if (low) st.bigTop.add(low.id);
    }
    for (const r of v.rows) {
      st.cols = Math.max(st.cols, r.offset + r.cells.length);
      st.labelLen = Math.max(st.labelLen, r.label?.length ?? 0);
      for (const c of r.cells) st.valLen = Math.max(st.valLen, String(c.value ?? "").length);
      const per = new Map<number, number>();
      for (const slot of Object.values(r.pointers)) per.set(slot, (per.get(slot) ?? 0) + 1);
      const stack = Math.max(0, ...per.values());
      st.ptr.set(r.id, Math.max(st.ptr.get(r.id) ?? 0, stack));
      for (const m of r.ranges) {
        if (m.style === "brace") st.brace.set(r.id, Math.max(st.brace.get(r.id) ?? 0, (m.level ?? 0) + 1));
        else if (m.label) {
          st.labelled = true;
          st.bigTop.add(r.id);
        }
      }
    }
    if (v.buckets) {
      st.buckets = Math.max(st.buckets, v.buckets.length);
      for (const b of v.buckets) st.maxBucket = Math.max(st.maxBucket, b.items.length);
    }
  }
  return st;
}

type Geo = { size: number; gap: number; pitch: number };

/** Room above a row: big when a compare badge or a range label lives there, otherwise just room for a lifted cell. */
const topFor = (st: Stats, id: string) => (st.bigTop.has(id) ? 34 : 8);

const rowHeight = (r: Row, st: Stats, g: Geo) =>
  topFor(st, r.id) + g.size + (r.index ? IDX_H : 0) + (st.ptr.get(r.id) ?? 0) * PTR_H + (st.brace.get(r.id) ?? 0) * BRACE_H + ROW_GAP;

function Slot({ cell, x, geo, top, look, lifted, delay }: { cell: Row["cells"][number]; x: number; geo: Geo; top: number; look: ReturnType<typeof lookOf>; lifted: boolean; delay: number }) {
  const { t } = useTiming();
  const empty = cell.value === null;
  const c = LOOKS[look];
  return (
    <motion.div
      className="absolute grid place-items-center rounded-lg border-2 font-mono font-bold"
      style={{
        left: x,
        top,
        width: geo.size,
        height: geo.size,
        fontSize: geo.size >= 44 ? 18 : 16,
        borderStyle: empty ? "dashed" : "solid",
        borderColor: empty ? mix("var(--text)", 16) : c.border,
        background: empty ? "transparent" : c.bg,
        color: c.color,
        transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s, color ${t(0.3)}s`,
        boxShadow: look === "comparing" || look === "moved" ? `0 0 12px ${mix(c.border, 45)}` : undefined,
      }}
      animate={{ y: lifted ? -8 : 0 }}
      transition={{ duration: t(0.25) }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {!empty && (
          <motion.span
            key={String(cell.value)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: t(0.3), delay } }}
            exit={{ opacity: 0, transition: { duration: t(0.2) } }}
          >
            {cell.value}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function RangeBox({ m, row, geo, st, top }: { m: RangeMark; row: Row; geo: Geo; st: Stats; top: number }) {
  const { t } = useTiming();
  const tone = m.tone ?? "active";
  const color = LOOKS[tone === "comparing" ? "comparing" : tone === "moved" ? "moved" : tone === "done" ? "done" : "active"].border;
  const left = m.from * geo.pitch;
  const width = (m.to - m.from + 1) * geo.pitch - geo.gap;
  if (m.style === "brace") {
    const y = top + geo.size + (row.index ? IDX_H : 0) + (st.ptr.get(row.id) ?? 0) * PTR_H + (m.level ?? 0) * BRACE_H;
    return (
      <motion.div
        initial={{ opacity: 0, left, width, top: y }}
        animate={{ opacity: 1, left, width, top: y }}
        exit={{ opacity: 0 }}
        transition={{ duration: t(0.4) }}
        className="absolute"
        style={{ height: BRACE_H }}
      >
        <div className="h-2 rounded-b-md border-x-2 border-b-2" style={{ borderColor: color }} />
        {m.label && (
          <div className="whitespace-nowrap text-center text-sm font-semibold leading-[16px]" style={{ color: mix(color, 75, "var(--text)") }}>
            {m.label}
          </div>
        )}
      </motion.div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, left: left - 6, width: width + 12 }}
      animate={{ opacity: 1, left: left - 6, width: width + 12 }}
      exit={{ opacity: 0 }}
      transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
      className="pointer-events-none absolute rounded-xl border-2"
      style={{ top: top - 6, height: geo.size + 12, borderColor: color, background: mix(color, 9), zIndex: 0 }}
    >
      {m.label && (
        <span
          className="absolute -top-[26px] left-1 whitespace-nowrap rounded-md border px-1.5 text-sm font-bold leading-5"
          style={{ color: mix(color, 70, "var(--text)"), borderColor: color, background: "var(--surface)" }}
        >
          {m.label}
        </span>
      )}
    </motion.div>
  );
}

function RowBlock(props: { row: Row; top: number; geo: Geo; st: Stats; gutter: number; comparing: Set<string>; moved: Set<string>; fillDelay: Set<string> }) {
  const { row, top, geo, st, gutter, comparing, moved, fillDelay } = props;
  const { t } = useTiming();
  const slotY = topFor(st, row.id);
  const per = new Map<number, number>();
  const tags = Object.entries(row.pointers)
    .sort(([a], [b]) => pointerRank(a) - pointerRank(b))
    .map(([name, slot]) => {
      const k = per.get(slot) ?? 0;
      per.set(slot, k + 1);
      return { name, slot, k };
    });
  return (
    <motion.div
      className="absolute left-0 w-full"
      style={{ height: rowHeight(row, st, geo) }}
      initial={{ opacity: 0, y: top }}
      animate={{ opacity: 1, y: top }}
      exit={{ opacity: 0 }}
      transition={{ duration: t(0.4), ease: [0.4, 0, 0.2, 1] }}
    >
      {gutter > 0 && (
        <div className="absolute left-0 flex items-center font-mono text-sm text-muted" style={{ top: slotY, height: geo.size, width: gutter - 6 }}>
          {row.label}
        </div>
      )}
      <motion.div
        className="absolute top-0"
        style={{ left: gutter, width: "100%", height: "100%" }}
        initial={false}
        animate={{ x: row.offset * geo.pitch }}
        transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
      >
        <AnimatePresence initial={false}>
          {row.ranges.map((m) => (
            <RangeBox key={m.id} m={m} row={row} geo={geo} st={st} top={slotY} />
          ))}
        </AnimatePresence>
        {row.cells.map((cell, k) => {
          const id = `${row.id}:${k}`;
          const cmp = comparing.has(id);
          return (
            <Slot
              key={k}
              cell={cell}
              x={k * geo.pitch}
              geo={geo}
              top={slotY}
              look={lookOf(cmp, moved.has(id), cell.state)}
              lifted={cmp}
              delay={fillDelay.has(id) ? t(0.4) : 0}
            />
          );
        })}
        {row.index &&
          row.cells.map((_, k) => (
            <span
              key={`i${k}`}
              aria-hidden="true"
              className="absolute text-center font-mono text-sm text-faint"
              style={{ left: k * geo.pitch, top: slotY + geo.size + 2, width: geo.size }}
            >
              {row.indexBase + k}
            </span>
          ))}
        <AnimatePresence initial={false}>
          {tags.map(({ name, slot, k }) => (
            <motion.div
              key={name}
              className="absolute flex justify-center"
              style={{ left: 0, top: 0, width: geo.size }}
              initial={{ opacity: 0, x: slot * geo.pitch, y: slotY + geo.size + (row.index ? IDX_H : 0) + k * PTR_H }}
              animate={{ opacity: 1, x: slot * geo.pitch, y: slotY + geo.size + (row.index ? IDX_H : 0) + k * PTR_H }}
              exit={{ opacity: 0 }}
              transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
            >
              <span
                className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-md border px-1 text-sm font-bold leading-6"
                style={{ color: pointerText(name), borderColor: pointerColor(name), background: mix(pointerColor(name), 16) }}
              >
                <ArrowUp size={12} aria-hidden="true" />
                {name}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

/** Several aligned rows of slots: text over pattern, array over count array, ArrayList backing arrays … */
export function RowsView() {
  const steps = usePlayer((s) => s.steps);
  const { index, from, delta } = useStepTransition();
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
  const stageH = useStageHeight();
  const step = steps[index];
  if (!step || step.visual.kind !== "rows") return null;
  const v = step.visual;
  const hasLabels = v.rows.some((r) => !!r.label);
  const cols = Math.max(st.cols, st.buckets);
  const gutter = hasLabels ? Math.min(GUTTER, Math.round(14 + st.labelLen * 8.6)) : 0;
  const minCell = st.valLen >= 3 ? 40 : MIN_CELL;
  const gap = cols > 9 ? 6 : 8;
  const avail = (width || 560) - gutter - 8;
  const widthSize = Math.floor((avail - (cols - 1) * gap) / cols);
  // Height fit: every visible row costs `size` plus fixed extras; shrink the cells before the panel has to scroll.
  const fixedH = v.rows.reduce((a, r) => a + rowHeight(r, st, { size: 0, gap, pitch: 0 }), 0) + (st.buckets ? 26 + st.maxBucket * (BUCKET_CHIP + 4) + 8 : 0);
  const heightSize = stageH > 0 ? Math.floor((stageH - fixedH) / Math.max(1, v.rows.length)) : MAX_CELL;
  const size = Math.max(minCell, Math.min(MAX_CELL, widthSize, Math.max(heightSize, MIN_CELL)));
  const geo: Geo = { size, gap, pitch: size + gap };

  const tops = new Map<string, number>();
  let y = 0;
  for (const r of v.rows) {
    tops.set(r.id, y);
    y += rowHeight(r, st, geo);
  }
  const rowsH = y;
  const bucketsH = st.buckets ? 26 + st.maxBucket * (BUCKET_CHIP + 4) + 8 : 0;
  const totalW = gutter + cols * geo.pitch - gap + 8;

  const comparing = new Set<string>();
  const cmp = step.ops.find((o) => o.t === "compare");
  if (cmp?.t === "compare") for (const r of [cmp.a, cmp.b]) comparing.add(r.id);
  const moved = opIds(step.ops, ["move", "set", "highlight", "visit"]);
  for (const o of step.ops) if (o.t === "move") moved.add(o.to.id);
  const forward = delta === 1;
  const fillDelay = new Set<string>();
  if (forward) for (const o of step.ops) if (o.t === "move") fillDelay.add(o.to.id);

  const center = (refId: string): { x: number; y: number; rowTop: number } | undefined => {
    const [rid, slot] = refId.split(":");
    const row = v.rows.find((r) => r.id === rid);
    if (!row) return undefined;
    const rt = tops.get(rid) ?? 0;
    return { x: gutter + (row.offset + Number(slot)) * geo.pitch + size / 2, y: rt + topFor(st, rid) + size / 2, rowTop: rt };
  };

  let badge: { x: number; y: number } | undefined;
  if (cmp?.t === "compare") {
    const pts = [cmp.a, cmp.b].map((r) => center(r.id)).filter((p): p is NonNullable<typeof p> => !!p);
    if (pts.length) badge = { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: Math.max(...pts.map((p) => p.rowTop)) + 2 };
  }
  const tokens = forward
    ? step.ops.flatMap((o, k) => {
        if (o.t !== "move") return [];
        const a = center(o.from.id);
        const b = center(o.to.id);
        return a && b ? [{ k, a, b, value: o.value as string | number }] : [];
      })
    : [];
  void from;

  const bucketTop = rowsH + 6;
  return (
    <div ref={wrapRef} className="w-full overflow-x-auto overflow-y-hidden" role="img" aria-label="Rows of values">
      <div className="relative mx-auto" style={{ width: totalW, height: rowsH + bucketsH }}>
        <AnimatePresence initial={false}>
          {v.rows.map((r) => (
            <RowBlock key={r.id} row={r} top={tops.get(r.id) ?? 0} geo={geo} st={st} gutter={gutter} comparing={comparing} moved={moved} fillDelay={fillDelay} />
          ))}
        </AnimatePresence>

        {v.buckets && (
          <div className="absolute left-0 w-full" style={{ top: bucketTop }}>
            <div className="absolute left-0 flex items-center font-mono text-sm text-muted" style={{ width: gutter - 6, height: 24 }}>
              buckets
            </div>
            {v.buckets.map((b, bi) => (
              <div key={bi} className="absolute" style={{ left: gutter + bi * geo.pitch, width: size }}>
                <div className="h-6 text-center font-mono text-sm font-semibold text-faint">{b.label}</div>
                <div className="flex min-h-0 flex-col gap-1 border-t-2 pt-1" style={{ borderColor: mix("var(--text)", 20) }}>
                  <AnimatePresence initial={false}>
                    {b.items.map((it, k) => (
                      <motion.div
                        key={`${bi}-${k}-${it.value}`}
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: it.taken ? 0.35 : 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: t(0.35) }}
                        className="grid place-items-center rounded-md border-2 font-mono text-sm font-bold"
                        style={{ height: BUCKET_CHIP, borderColor: it.taken ? LOOKS.ruled.border : LOOKS.moved.border, background: it.taken ? "transparent" : LOOKS.moved.bg }}
                      >
                        {it.value}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
        )}

        <AnimatePresence initial={false}>
          {badge && cmp?.t === "compare" && (
            <div key={`badge-${index}`} className="absolute z-10" style={{ left: badge.x, top: badge.y, transform: "translateX(-50%)" }}>
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: t(0.1) } }}
                transition={{ duration: t(0.25), delay: t(0.08) }}
                className="whitespace-nowrap rounded-full border px-3 py-0.5 font-mono text-sm font-semibold"
                style={
                  cmp.result
                    ? { borderColor: "var(--c-comparing)", background: mix("var(--c-comparing)", 22, "var(--surface)"), color: "var(--text)" }
                    : { borderColor: mix("var(--c-error)", 55), background: mix("var(--c-error)", 14, "var(--surface)"), color: mix("var(--c-error)", 65, "var(--text)") }
                }
              >
                {cmp.text}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {tokens.map(({ k, a, b, value }) => (
          <motion.div
            key={`tok-${index}-${k}`}
            className="pointer-events-none absolute z-20 grid place-items-center rounded-lg border-2 font-mono font-bold"
            style={{ left: -size / 2, top: -size / 2, width: size, height: size, fontSize: size >= 44 ? 18 : 16, borderColor: LOOKS.moved.border, background: LOOKS.moved.bg, color: "var(--text)", boxShadow: `0 0 14px ${mix(LOOKS.moved.border, 50)}` }}
            initial={{ x: a.x, y: a.y, opacity: 1 }}
            animate={{ x: [a.x, (a.x + b.x) / 2, b.x], y: [a.y, Math.min(a.y, b.y) - (a.y === b.y ? size * 0.6 : 0), b.y], opacity: [1, 1, 0] }}
            transition={{ duration: t(0.55), ease: "easeInOut", times: [0, 0.5, 1] }}
          >
            {value}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
