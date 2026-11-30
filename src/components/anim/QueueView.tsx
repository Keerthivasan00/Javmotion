import { useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { QueueVisual, Step } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { mix } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";
import { pointerColor, pointerText } from "./pointerStyle";
import { ItemBox, StripView, pointerLabels } from "./SeqParts";
import { useStageHeight } from "./stageSpace";

const IW = 54;
const IH = 46;
const PITCH = 62;
const TAG = 26;

function Pill({ name, label }: { name: string; label?: string }) {
  const c = pointerColor(name);
  return (
    <div className="whitespace-nowrap rounded-md border px-1.5 text-sm font-semibold leading-[22px]" style={{ borderColor: c, background: mix(c, 16, "var(--surface)"), color: pointerText(name) }}>
      {label ?? name}
    </div>
  );
}

function maxItems(steps: Step[]): number {
  let n = 1;
  for (const s of steps) if (s.visual.kind === "queue") n = Math.max(n, s.visual.capacity ?? 0, s.visual.items.length);
  return n;
}

/** Direction the items of this step enter / leave: -1 = left (front), +1 = right (rear). */
function direction(step: Step): number {
  for (const o of step.ops) {
    if (o.t === "push" || o.t === "pop" || o.t === "enqueue" || o.t === "dequeue") {
      const end = o.end ?? (o.t === "dequeue" || o.t === "push" ? "front" : "back");
      return end === "front" ? -1 : 1;
    }
  }
  return 1;
}

function Line({ v, slots, dir }: { v: QueueVisual; slots: number; dir: number }) {
  const { t } = useTiming();
  const w = slots * PITCH + 6;
  const n = v.items.length;
  return (
    <div className="relative" style={{ width: w + 8, height: TAG + 8 + IH + 28 }}>
      <div className="absolute left-0 border-y-[3px]" style={{ top: TAG + 4, width: w, height: IH + 8, borderColor: mix("var(--text)", 30) }} />
      {v.capacity !== undefined &&
        Array.from({ length: v.capacity }, (_, k) => (
          <div key={k} className="absolute rounded-lg border-2 border-dashed" style={{ left: 4 + k * PITCH, top: TAG + 8, width: IW, height: IH, borderColor: mix("var(--text)", 14) }} />
        ))}
      <AnimatePresence initial={false} custom={dir}>
        {v.items.map((it, k) => (
          <motion.div
            key={it.id}
            custom={dir}
            variants={{
              enter: (d: number) => ({ opacity: 0, x: 4 + k * PITCH + d * 56 }),
              center: { opacity: 1, x: 4 + k * PITCH },
              exit: (d: number) => ({ opacity: 0, x: 4 + k * PITCH + d * 56 }),
            }}
            className="absolute left-0 top-0"
            style={{ top: TAG + 8 }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
          >
            <ItemBox item={it} w={IW} h={IH} />
          </motion.div>
        ))}
      </AnimatePresence>
      {n > 0 && <Tags v={v} />}
    </div>
  );
}

function Tags({ v }: { v: QueueVisual }) {
  const { t } = useTiming();
  const n = v.items.length;
  const same = n === 1;
  const names = ["front", "rear"];
  return (
    <>
      {names.map((name, which) => {
        const slot = which === 0 ? 0 : n - 1;
                return (
          <motion.div
            key={name}
            className="absolute left-0 top-0"
            initial={false}
            animate={{ x: 4 + slot * PITCH + IW / 2 + (same ? (which === 0 ? -26 : 26) : 0), y: 0 }}
            transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
          >
            <div style={{ transform: "translateX(-50%)" }}>
              <Pill name={name} />
            </div>
          </motion.div>
        );
      })}
    </>
  );
}

/** Circular buffer: slots on a ring, front / rear tags glide around it and wrap from the last slot to slot 0. */
function Ring({ v, stageH }: { v: QueueVisual; stageH: number }) {
  const { t } = useTiming();
  const ring = v.ring!;
  const N = ring.slots.length;
  const box = 46;
  const margin = 48;
  const need = Math.round((N * 62) / (2 * Math.PI));
  const fit = stageH > 0 ? Math.floor((stageH - 110 - 26 - box - 2 * margin) / 2) : 100;
  const R = Math.max(need, 72, Math.min(100, fit));
  const size = 2 * R + box + 2 * margin;
  const c = size / 2;
  const ang = (k: number) => -Math.PI / 2 + (k * 2 * Math.PI) / N;
  const at = (k: number, r: number) => ({ x: c + r * Math.cos(ang(k)), y: c + r * Math.sin(ang(k)) });
  const tagPos = (k: number, extra: number) => at(k, R + box / 2 + 10 + extra + 26 * Math.abs(Math.cos(ang(k))) + 12 * Math.abs(Math.sin(ang(k))));

  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} role="img" aria-label={`Circular queue, ${ring.size} of ${N} slots used`}>
      <svg className="absolute inset-0" width={size} height={size} aria-hidden="true">
        <defs>
          <marker id="ring-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-faint)" />
          </marker>
        </defs>
        <circle cx={c} cy={c} r={R} fill="none" stroke={mix("var(--text)", 18)} strokeWidth={2} strokeDasharray="3 6" />
        {(() => {
          const a = at(N - 0.62, R);
          const b = at(N - 0.38, R);
          return <path d={`M ${a.x} ${a.y} A ${R} ${R} 0 0 1 ${b.x} ${b.y}`} stroke="var(--text-faint)" strokeWidth={2} fill="none" markerEnd="url(#ring-arrow)" />;
        })()}
      </svg>
      {ring.slots.map((it, k) => {
        const p = at(k, R);
        const q = at(k, R - box / 2 - 14);
        return (
          <div key={k}>
            <div className="absolute" style={{ left: p.x - box / 2, top: p.y - box / 2, width: box, height: box }}>
              <div className="absolute inset-0 rounded-lg border-2 border-dashed" style={{ borderColor: mix("var(--text)", 18) }} />
              <AnimatePresence initial={false}>
                {it && (
                  <motion.div
                    key={it.id}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: it.state === "ruled" ? 0.6 : 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
                  >
                    <ItemBox item={it} w={box} h={box} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="absolute font-mono text-sm font-semibold text-faint" style={{ left: q.x - 8, top: q.y - 10, width: 16, textAlign: "center" }}>
              {k}
            </div>
          </div>
        );
      })}
      {(["front", "rear"] as const).map((name) => {
        const slot = name === "front" ? ring.front : ring.rear;
        if (slot === null) return null;
        const same = ring.front !== null && ring.front === ring.rear;
        const p = tagPos(slot, same && name === "rear" ? 26 : 0);
        return (
          <motion.div
            key={name}
            className="absolute left-0 top-0"
            initial={false}
            animate={{ x: p.x, y: p.y - 12 }}
            transition={{ duration: t(0.6), ease: [0.4, 0, 0.2, 1] }}
          >
            <div style={{ transform: "translateX(-50%)" }}>
              <Pill name={name} />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

/** Queue / deque as a horizontal tube (front on the left), or a circular queue drawn as a ring. */
export function QueueView() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const wrapRef = useRef<HTMLDivElement>(null);
  const slots = useMemo(() => maxItems(steps), [steps]);
  const ptr = useMemo(() => pointerLabels(steps), [steps]);
  const stageH = useStageHeight();
  const step = steps[index];
  if (!step || step.visual.kind !== "queue") return null;
  const v = step.visual;

  return (
    <div ref={wrapRef} className="flex w-full flex-col items-center gap-2" aria-label="Queue">
      {v.strips.length > 0 && (
        <div className="max-w-full overflow-x-auto pt-1">
          {v.strips.map((s) => (
            <StripView key={s.label} strip={s} pointerRow={ptr.has(s.label)} />
          ))}
        </div>
      )}
      <div className="max-w-full overflow-x-auto px-8" role="img" aria-label={`${v.mode} with ${v.items.length} items: ${v.items.map((i) => i.value).join(", ")}`}>
        {v.mode === "ring" ? <Ring v={v} stageH={stageH} /> : <Line v={v} slots={slots} dir={direction(step)} />}
      </div>
      <div className="min-h-[22px] text-center text-sm font-semibold text-muted">{v.ring?.note ?? v.note ?? ""}</div>
    </div>
  );
}
