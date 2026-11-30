import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Step } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { mix } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";
import { pointerColor, pointerText } from "./pointerStyle";
import { ItemBox, StripView, pointerLabels } from "./SeqParts";
import { useStageHeight } from "./stageSpace";

const W = 112;

function slotsOf(steps: Step[]): number {
  let n = 1;
  for (const s of steps) if (s.visual.kind === "stack") n = Math.max(n, s.visual.capacity ?? 0, s.visual.items.length + 1);
  return n;
}

/** A vertical stack: push drops a box in from above, pop lifts the top box out. The `top` tag follows the top. */
export function StackView() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const { t } = useTiming();
  const stageH = useStageHeight();
  const slots = useMemo(() => slotsOf(steps), [steps]);
  const ptr = useMemo(() => pointerLabels(steps), [steps]);
  const step = steps[index];
  if (!step || step.visual.kind !== "stack") return null;
  const v = step.visual;
    const avail = stageH > 0 ? stageH - 56 : 320;
  const pitch = Math.max(32, Math.min(46, Math.floor(avail / slots)));
  const itemH = pitch - 6;
  const height = slots * pitch + 8;
  const topOf = (k: number) => (slots - 1 - k) * pitch + 2;
  const n = v.items.length;
  const tc = pointerColor("top");

  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-x-8 gap-y-2" role="img" aria-label={`Stack with ${n} item${n === 1 ? "" : "s"}, top is ${n ? v.items[n - 1].value : "empty"}`}>
      {v.strips.length > 0 && (
        <div className="max-w-full overflow-x-auto pt-5">
          {v.strips.map((s) => (
            <StripView key={s.label} strip={s} pointerRow={ptr.has(s.label)} />
          ))}
        </div>
      )}
      <div>
        <div className="mb-1 text-center font-mono text-sm font-semibold text-faint">{v.label ?? "Stack"}</div>
        <div className="relative mx-auto" style={{ width: W + 74, height }}>
          <div
            className="absolute left-0 top-0 rounded-b-xl border-x-[3px] border-b-[3px]"
            style={{ width: W, height, borderColor: mix("var(--text)", 30) }}
          />
          {v.capacity !== undefined &&
            Array.from({ length: v.capacity }, (_, k) => (
              <div
                key={k}
                className="absolute rounded-lg border-2 border-dashed"
                style={{ left: 8, top: topOf(k), width: W - 16, height: itemH, borderColor: mix("var(--text)", 14) }}
              />
            ))}
          <AnimatePresence initial={false}>
            {v.items.map((it, k) => (
              <motion.div
                key={it.id}
                className="absolute left-0 top-0"
                style={{ marginLeft: 8 }}
                initial={{ opacity: 0, y: topOf(k) - 70 }}
                animate={{ opacity: 1, y: topOf(k) }}
                exit={{ opacity: 0, y: topOf(k) - 70 }}
                transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
              >
                <ItemBox item={it} w={W - 16} h={itemH} subInside />
              </motion.div>
            ))}
          </AnimatePresence>
          <motion.div
            className="absolute left-0 top-0 flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 text-sm font-semibold leading-[22px]"
            style={{ marginLeft: W + 8, borderColor: tc, background: mix(tc, 16, "var(--surface)"), color: pointerText("top") }}
            initial={false}
            animate={{ y: topOf(Math.max(n - 1, 0)) + itemH / 2 - 12 }}
            transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
          >
            ← {n === 0 ? "empty" : "top"}
          </motion.div>
        </div>
        <div className="min-h-[22px] text-center text-sm font-semibold text-muted">{v.note ?? ""}</div>
      </div>
    </div>
  );
}
