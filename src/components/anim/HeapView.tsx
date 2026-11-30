import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { HeapPart, HeapVisual, Step } from "../../engine/types";
import { heapPos } from "../../engine/treeLayout";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf, mix, opIds } from "./cellStyle";
import { useTiming } from "./hooks";
import { pointerColor, pointerRank, pointerText } from "./pointerStyle";
import { NODE_R, TAG_H, TreeCanvas, type CNode } from "./TreeParts";
import { StripView, pointerLabels } from "./SeqParts";
import { useStageHeight } from "./stageSpace";

const PITCH_X = 52;
const CELL_W = 56;

type PartStats = { depth: number; slots: number; tagStack: number };

function statsOf(steps: Step[]): Map<string, PartStats> {
  const out = new Map<string, PartStats>();
  for (const s of steps) {
    if (s.visual.kind !== "heap") continue;
    for (const p of s.visual.parts) {
      const cur = out.get(p.id) ?? { depth: 0, slots: 1, tagStack: 1 };
      cur.depth = Math.max(cur.depth, Math.floor(Math.log2(Math.max(p.size, 1))));
      cur.slots = Math.max(cur.slots, p.items.length);
      const per = new Map<number, number>();
      for (const slot of Object.values(p.pointers)) per.set(slot, (per.get(slot) ?? 0) + 1);
      cur.tagStack = Math.max(cur.tagStack, ...per.values());
      out.set(p.id, cur);
    }
  }
  return out;
}

/** The array of a heap as a vertical column of cells; item ids slide when values swap places. */
function HeapArray({ part, stat, hot, comparing, CELL_H }: { part: HeapPart; stat: PartStats; hot: Set<string>; comparing: Set<string>; CELL_H: number }) {
  const { t } = useTiming();
  const groups = new Map<number, string[]>();
  for (const [name, slot] of Object.entries(part.pointers)) groups.set(slot, [...(groups.get(slot) ?? []), name].sort((a, b) => pointerRank(a) - pointerRank(b)));
  const height = stat.slots * CELL_H;
  return (
    <div className="shrink-0" aria-label={`${part.label} array`}>
      <div className="mb-1 text-center font-mono text-sm font-semibold text-faint">array</div>
      <div className="relative" style={{ width: CELL_W + 40 + 70, height }}>
        {Array.from({ length: stat.slots }, (_, k) => (
          <div key={k} className="absolute flex items-center" style={{ left: 0, top: k * CELL_H, height: CELL_H - 4 }}>
            <span className="w-[34px] pr-2 text-right font-mono text-sm leading-none text-faint">{k}</span>
            <div className="rounded-lg border-2 border-dashed" style={{ width: CELL_W, height: CELL_H - 4, borderColor: mix("var(--text)", 14) }} />
          </div>
        ))}
        <AnimatePresence initial={false}>
          {part.items.map((it, k) => {
            const look = LOOKS[lookOf(comparing.has(it.id), hot.has(it.id), k >= part.size && !it.state ? "ruled" : it.state)];
            return (
              <motion.div
                key={it.id}
                className="absolute left-0 top-0 grid place-items-center rounded-lg border-2 font-mono text-[17px] font-bold"
                style={{ marginLeft: 34, width: CELL_W, height: CELL_H - 4, borderColor: look.border, background: look.bg, color: look.color }}
                initial={{ opacity: 0, x: 0, y: k * CELL_H - 10 }}
                animate={{ opacity: 1, x: 0, y: k * CELL_H }}
                exit={{ opacity: 0 }}
                transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
              >
                {it.value}
              </motion.div>
            );
          })}
        </AnimatePresence>
        {[...groups].map(([slot, names]) => {
          const c = pointerColor(names[0]);
          return (
            <motion.div
              key={names.join("|")}
              className="absolute left-0 top-0 flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 text-sm font-semibold leading-[20px]"
              style={{ marginLeft: 34 + CELL_W + 6, borderColor: c, background: mix(c, 16, "var(--surface)"), color: pointerText(names[0]) }}
              initial={false}
              animate={{ x: 0, y: slot * CELL_H + (CELL_H - 4 - 22) / 2 }}
              transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
            >
              ← {names.join("·")}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** Compact variant for several heaps: the array as a horizontal row of cells under the tree. */
function HeapArrayRow({ part, stat, hot, comparing }: { part: HeapPart; stat: PartStats; hot: Set<string>; comparing: Set<string> }) {
  const { t } = useTiming();
  const W = 40;
  const H = 34;
  return (
    <div className="mt-1" aria-label={`${part.label} array`}>
      <div className="relative" style={{ width: stat.slots * (W + 4), height: H + 18 }}>
        {Array.from({ length: stat.slots }, (_, k) => (
          <div key={k} className="absolute" style={{ left: k * (W + 4), top: 0 }}>
            <div className="rounded-lg border-2 border-dashed" style={{ width: W, height: H, borderColor: mix("var(--text)", 14) }} />
            <div className="text-center font-mono text-sm leading-[16px] text-faint">{k}</div>
          </div>
        ))}
        <AnimatePresence initial={false}>
          {part.items.map((it, k) => {
            const look = LOOKS[lookOf(comparing.has(it.id), hot.has(it.id), k >= part.size && !it.state ? "ruled" : it.state)];
            return (
              <motion.div
                key={it.id}
                className="absolute left-0 top-0 grid place-items-center rounded-lg border-2 font-mono text-[16px] font-bold"
                style={{ width: W, height: H, borderColor: look.border, background: look.bg, color: look.color }}
                initial={{ opacity: 0, x: k * (W + 4), y: -8 }}
                animate={{ opacity: 1, x: k * (W + 4), y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
              >
                {it.value}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

function HeapPartView({ part, stat, comparing, hot, PITCH_Y, CELL_H, compact }: { part: HeapPart; stat: PartStats; comparing: Set<string>; hot: Set<string>; PITCH_Y: number; CELL_H: number; compact: boolean }) {
  const tagZone = TAG_H + 8;
  const leaves = 2 ** stat.depth;
  const pitchX = compact ? 42 : PITCH_X;
  const w = Math.max(leaves * pitchX + 28, 100);
  const h = tagZone + stat.depth * PITCH_Y + NODE_R * 2 + 6;
  const nodes: CNode[] = part.items.slice(0, part.size).map((it, i) => {
    const { slot, depth } = heapPos(i, stat.depth);
    return {
      id: it.id,
      text: it.value,
      x: 14 + (slot + 0.5) * pitchX,
      y: tagZone + NODE_R + depth * PITCH_Y,
      parent: i === 0 ? null : part.items[(i - 1) >> 1].id,
      state: it.state,
      edge: it.state === "active" ? "active" : undefined,
      hot: comparing.has(it.id) ? "comparing" : hot.has(it.id) ? "moved" : undefined,
    };
  });
  const tags: Record<string, string> = {};
  for (const [name, slot] of Object.entries(part.pointers)) if (slot < part.size) tags[name] = part.items[slot].id;
  return (
    <div className="flex flex-col items-center">
      <div className="mb-1 font-mono text-sm font-semibold text-faint">{part.label}</div>
      <div className={compact ? "flex flex-col items-center" : "flex flex-wrap items-start justify-center gap-x-4 gap-y-2"}>
        <div className="max-w-full overflow-x-auto overflow-y-hidden" role="img" aria-label={`${part.label} as a tree: ${part.items.slice(0, part.size).map((i) => i.value).join(", ") || "empty"}`}>
          <TreeCanvas nodes={nodes} width={w} height={h} tags={tags} tagTop={tagZone} />
        </div>
        {compact ? <HeapArrayRow part={part} stat={stat} comparing={comparing} hot={hot} /> : <HeapArray part={part} stat={stat} comparing={comparing} hot={hot} CELL_H={CELL_H} />}
      </div>
    </div>
  );
}

/** A binary heap as a tree and as its array, side by side. Both highlight together; swaps slide in both. */
export function HeapView() {
  const steps = usePlayer((s) => s.steps);
  const index = usePlayer((s) => s.index);
  const stats = useMemo(() => statsOf(steps), [steps]);
  const stageH = useStageHeight();
  const ptr = useMemo(() => pointerLabels(steps), [steps]);
  const step = steps[index];
  if (!step || step.visual.kind !== "heap") return null;
  const v: HeapVisual = step.visual;
  const comparing = new Set<string>();
  for (const o of step.ops) if (o.t === "compare") (comparing.add(o.a.id), comparing.add(o.b.id));
  const hot = opIds(step.ops, ["swap", "move", "set", "highlight"]);
  // shrink rows and cells when the panel is short
  let maxDepth = 1;
  let maxSlots = 1;
  for (const st of stats.values()) (maxDepth = Math.max(maxDepth, st.depth), (maxSlots = Math.max(maxSlots, st.slots)));
  const room = stageH > 0 ? stageH - (v.strips.length ? 64 * v.strips.length : 0) - 34 : Infinity;
  const PITCH_Y = Math.max(44, Math.min(62, Math.floor((room - 24 - (TAG_H + 8) - NODE_R * 2 - (v.parts.length > 1 ? 56 : 0)) / maxDepth)));
  const CELL_H = Math.max(28, Math.min(36, Math.floor((room - 24 - 22) / maxSlots)));
  const compact = v.parts.length > 1;
  return (
    <div className="flex w-full flex-col items-center gap-2">
      {v.strips.length > 0 && (
        <div className="max-w-full overflow-x-auto">
          {v.strips.map((s) => (
            <StripView key={s.label} strip={s} pointerRow={ptr.has(s.label)} />
          ))}
        </div>
      )}
      <div className={compact ? "flex flex-wrap items-start justify-center gap-x-8 gap-y-4" : "flex flex-wrap items-start justify-center gap-x-10 gap-y-4"}>
        {v.parts.map((p) => (
          <HeapPartView key={p.id} part={p} stat={stats.get(p.id) ?? { depth: 0, slots: 1, tagStack: 1 }} comparing={comparing} hot={hot} PITCH_Y={PITCH_Y} CELL_H={CELL_H} compact={v.parts.length > 1} />
        ))}
      </div>
      {v.note && <div className="text-center text-sm font-semibold text-muted">{v.note}</div>}
    </div>
  );
}
