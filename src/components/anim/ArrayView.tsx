import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp } from "lucide-react";
import type { ArrayCell } from "../../engine/types";
import { LOOKS, lookOf, mix, opIds, type Look } from "./cellStyle";
import { usePlayer } from "../../store/player";
import { useStepTransition, useTiming } from "./hooks";
import { useStageHeight } from "./stageSpace";
import { pointerColor, pointerRank, pointerText } from "./pointerStyle";

const BADGE_H = 34;
const LABEL_H = 20;
const MIN_CELL = 40;
const MAX_CELL = 50;

function Cell(props: {
  cell: ArrayCell;
  size: number;
  look: Look;
  orderKey: string;
  lift: number;
  arc: number;
  pulse: boolean;
  label?: string;
}) {
  const { cell, size, look, orderKey, lift, arc, pulse, label } = props;
  const { t } = useTiming();
  const c = LOOKS[look];
  return (
    <motion.div
      layout="position"
      layoutDependency={orderKey}
      transition={{ layout: { duration: t(0.5), ease: [0.4, 0, 0.2, 1] } }}
      style={{ width: size, height: size, flex: "none", position: "relative", zIndex: lift !== 0 ? 2 : 1 }}
      data-cell-id={cell.id}
    >
      <motion.div
        className="absolute inset-0"
        animate={{ y: arc !== 0 ? [0, arc, 0] : 0 }}
        transition={{ duration: t(0.5), ease: "easeInOut" }}
      >
        <motion.div
          className="absolute inset-0 grid place-items-center rounded-lg border-2 font-mono font-bold shadow-sm"
          animate={{ y: lift, scale: pulse ? [1, 1.14, 1] : 1 }}
          transition={{ duration: t(0.3), ease: "easeOut" }}
          style={{
            borderColor: c.border,
            background: c.bg,
            color: c.color,
            fontSize: size >= 52 ? 20 : 17,
            transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s, color ${t(0.3)}s`,
            boxShadow: look === "comparing" || look === "moved" ? `0 0 14px ${mix(c.border, 45)}` : undefined,
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={cell.value}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: t(0.3) }}
            >
              {cell.value}
            </motion.span>
          </AnimatePresence>
          <AnimatePresence>
            {label && (
              <motion.span
                key="label"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: t(0.25) }}
                className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md px-1.5 text-sm font-bold"
                style={{ top: -LABEL_H + 2, color: "var(--c-moved)" }}
              >
                {label}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function ArrayView() {
  const steps = usePlayer((s) => s.steps);
  const { index, from, delta } = useStepTransition();
  const { t } = useTiming();
  const stageH = useStageHeight();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // Auto-fit: re-measure whenever the panel is resized.
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Reserve space for features this trace uses, so nothing jumps while stepping.
  const { hasHeld, ptrRows } = useMemo(() => {
    const names = new Set<string>();
    let held = false;
    for (const s of steps) {
      if (s.visual.kind !== "array") continue;
      if (s.visual.held) held = true;
      for (const n of Object.keys(s.visual.pointers)) names.add(n);
    }
    return { hasHeld: held, ptrRows: Math.max(1, names.size) };
  }, [steps]);

  const step = steps[index];
  if (!step || step.visual.kind !== "array") return null;
  const prev = steps[from] ?? step;
  const v = step.visual;
  const n = v.cells.length;

  const gap = width > 0 && (width - 8) / n < MIN_CELL + 10 ? 6 : 10;
  // Height fit: lane (when a cell can be held) + badge row + cells + index row + pointer rows.
  const fixedH = BADGE_H + 22 + ptrRows * 28 + 8 + (hasHeld ? LABEL_H + 6 : 0);
  const heightSize = stageH > 0 ? Math.floor((stageH - fixedH) / (hasHeld ? 2 : 1)) : MAX_CELL;
  const size = Math.max(MIN_CELL, Math.min(MAX_CELL, Math.floor(((width || 520) - 8 - (n - 1) * gap) / n), Math.max(heightSize, MIN_CELL)));
  const pitch = size + gap;
  const rowW = n * size + (n - 1) * gap;
  const laneH = hasHeld ? size + LABEL_H + 6 : 0;
  const heldLift = -(size + 6 + BADGE_H);

  const comparingIds = new Set<string>();
  const cmp = step.ops.find((o) => o.t === "compare");
  if (cmp?.t === "compare") for (const r of [cmp.a, cmp.b]) comparingIds.add(r.id);
  const movedIds = opIds(step.ops, ["move", "swap", "set", "highlight", "visit"]);

  // Arcs / pop-in only between neighbouring steps (forward uses this step's ops, Back uses the step we left).
  const tOps = Math.abs(delta) === 1 ? steps[Math.max(index, from)].ops : [];
  const arcOf = new Map<string, number>();
  for (const o of tOps) if (o.t === "swap") (arcOf.set(o.a.id, -size * 0.55), arcOf.set(o.b.id, size * 0.55));
  const prevDone = new Set(Object.entries(prev.visual.kind === "array" ? prev.visual.states : {}).filter(([, s]) => s === "done").map(([id]) => id));
  const orderKey = `${v.cells.map((c) => c.id).join(",")}|${v.held?.id ?? ""}`;

  const slotOf = (id: string) => v.cells.findIndex((c) => c.id === id);
  let badgeX: number | undefined;
  if (cmp?.t === "compare") {
    const xs = [cmp.a.id, cmp.b.id].map(slotOf).filter((k) => k >= 0).map((k) => k * pitch + size / 2);
    if (xs.length) badgeX = xs.reduce((a, b) => a + b, 0) / xs.length;
  }

  const tagsAt = (slot: number) =>
    Object.entries(v.pointers)
      .filter(([, at]) => at === slot)
      .map(([name]) => name)
      .sort((a, b) => pointerRank(a) - pointerRank(b));

  return (
    <div ref={wrapRef} className="w-full overflow-x-auto overflow-y-hidden" role="img" aria-label={`Array ${v.cells.map((c) => c.value).join(", ")}`}>
      <div className="mx-auto w-max px-1 pb-1">
        {hasHeld && <div style={{ height: laneH }} aria-hidden="true" />}

        {/* compare badge */}
        <div className="relative" style={{ height: BADGE_H, width: rowW }}>
          <AnimatePresence initial={false}>
            {cmp?.t === "compare" && badgeX !== undefined && (
              <div key={`badge-${index}`} className="absolute top-0 z-10" style={{ left: badgeX, transform: "translateX(-50%)" }}>
                <motion.div
                  initial={{ opacity: 0, scale: 0.85, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: t(0.1) } }}
                  transition={{ duration: t(0.25), delay: t(0.08) }}
                  className="whitespace-nowrap rounded-full border px-3 py-0.5 font-mono text-sm font-semibold"
                  style={
                    cmp.result
                      ? { borderColor: "var(--c-comparing)", background: mix("var(--c-comparing)", 22, "var(--surface)"), color: "var(--text)" }
                      : {
                          borderColor: mix("var(--c-error)", 55),
                          background: mix("var(--c-error)", 14, "var(--surface)"),
                          color: mix("var(--c-error)", 65, "var(--text)"),
                        }
                  }
                >
                  {cmp.text}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* slots (static guides + the stale "ghost" of a held cell) and the cells above them */}
        <div className="relative" style={{ width: rowW, height: size }}>
          <div className="absolute inset-0 flex" style={{ gap }}>
            {v.cells.map((_, k) => {
              const ghost = v.ghost?.slot === k ? v.ghost : undefined;
              return (
                <div
                  key={k}
                  className="grid place-items-center rounded-lg border-2 border-dashed font-mono"
                  style={{
                    width: size,
                    height: size,
                    flex: "none",
                    fontSize: size >= 52 ? 18 : 16,
                    borderColor: ghost ? mix("var(--c-moved)", 70) : mix("var(--text)", 12),
                    color: mix("var(--text)", 40),
                    transition: `border-color ${t(0.3)}s`,
                  }}
                >
                  <AnimatePresence>
                    {ghost && (
                      <motion.span key="ghost" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: t(0.3) }}>
                        {ghost.value}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          <div className="absolute inset-0 flex" style={{ gap }}>
            {v.cells.map((cell) => {
              const isHeld = v.held?.id === cell.id;
              const comparing = comparingIds.has(cell.id);
              return (
                <Cell
                  key={cell.id}
                  cell={cell}
                  size={size}
                  orderKey={orderKey}
                  look={lookOf(comparing, movedIds.has(cell.id) || isHeld, v.states[cell.id])}
                  lift={isHeld ? heldLift : comparing ? -8 : 0}
                  arc={arcOf.get(cell.id) ?? 0}
                  pulse={v.states[cell.id] === "done" && !prevDone.has(cell.id)}
                  label={isHeld ? v.held?.label : undefined}
                />
              );
            })}
          </div>
        </div>

        {/* index labels */}
        <div className="mt-1 flex" style={{ gap }} aria-hidden="true">
          {v.cells.map((_, k) => (
            <span key={k} className="text-center font-mono text-sm text-faint" style={{ width: size, flex: "none" }}>
              {k}
            </span>
          ))}
        </div>

        {/* pointer tags: one shared layoutId per name, so a tag glides when its index changes */}
        <div className="flex" style={{ gap, minHeight: ptrRows * 28 }}>
          {v.cells.map((_, k) => (
            <div key={k} className="flex flex-col items-center gap-0.5" style={{ width: size, flex: "none" }}>
              {tagsAt(k).map((name) => (
                <motion.span
                  key={name}
                  layoutId={`ptr-${name}`}
                  transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
                  className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-md border px-1 text-sm font-bold leading-6"
                  style={{ color: pointerText(name), borderColor: pointerColor(name), background: mix(pointerColor(name), 16) }}
                >
                  <ArrowUp size={12} aria-hidden="true" />
                  {name}
                </motion.span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
