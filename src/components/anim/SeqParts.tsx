import { AnimatePresence, motion } from "motion/react";
import type { SeqItem, Strip } from "../../engine/types";
import { LOOKS, lookOf, mix } from "./cellStyle";
import { useTiming } from "./hooks";
import { pointerColor, pointerText } from "./pointerStyle";

const CELL = 34;
const GAP = 6;

/** Labels of the strips that ever show a pointer tag in this trace (their tag row is always reserved, so nothing jumps). */
export function pointerLabels(steps: { visual: { kind: string; strips?: Strip[] } }[]): Set<string> {
  const out = new Set<string>();
  for (const s of steps) for (const st of s.visual.strips ?? []) if (Object.keys(st.pointers).length) out.add(st.label);
  return out;
}

/** A small labelled row of cells (input string, input array, result array) with pointer tags above it. */
export function StripView({ strip, pointerRow }: { strip: Strip; pointerRow: boolean }) {
  const { t } = useTiming();
  const groups = new Map<number, string[]>();
  for (const [name, slot] of Object.entries(strip.pointers)) groups.set(slot, [...(groups.get(slot) ?? []), name]);
  const top = pointerRow ? 24 : 0;
  return (
    <div className="mb-1 flex items-start gap-2">
      <div className="shrink-0 font-mono text-sm font-semibold text-faint" style={{ width: 58, paddingTop: top + 7 }}>
        {strip.label}
      </div>
      <div className="relative" style={{ width: strip.cells.length * (CELL + GAP) - GAP, height: top + CELL + 20 }}>
        {[...groups].map(([slot, names]) => {
          const c = pointerColor(names[0]);
          return (
            <motion.div
              key={names.join("|")}
              className="absolute left-0 top-0 whitespace-nowrap rounded-md border px-1.5 text-sm font-semibold leading-[20px]"
              style={{ borderColor: c, background: mix(c, 16, "var(--surface)"), color: pointerText(names[0]), width: CELL, textAlign: "center" }}
              initial={false}
              animate={{ x: slot * (CELL + GAP), y: 0 }}
              transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
            >
              {names.join("·")}
            </motion.div>
          );
        })}
        {strip.cells.map((c, k) => {
          const look = LOOKS[lookOf(false, false, c.state)];
          return (
            <div key={k} className="absolute" style={{ left: k * (CELL + GAP), top, width: CELL }}>
              <div
                className="grid place-items-center rounded-lg border-2 font-mono text-base font-bold"
                style={{ height: CELL, borderColor: look.border, background: look.bg, color: look.color, transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s` }}
              >
                {c.value}
              </div>
              <div className="text-center font-mono text-sm leading-[18px] text-faint">{k}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** One stack / queue element box. */
export function ItemBox({ item, w, h, fontSize = 17, subInside = false }: { item: SeqItem; w: number; h: number; fontSize?: number; subInside?: boolean }) {
  const { t } = useTiming();
  const look = LOOKS[lookOf(false, false, item.state)];
  return (
    <div
      className="relative grid place-items-center rounded-lg border-2 font-mono font-bold shadow-sm"
      style={{
        width: w,
        height: h,
        fontSize,
        borderStyle: item.state === "ruled" ? "dashed" : "solid",
        borderColor: look.border,
        background: look.bg,
        color: look.color,
        transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s`,
        boxShadow: item.state === "active" || item.state === "error" ? `0 0 14px ${mix(look.border, 45)}` : undefined,
      }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={String(item.value)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: t(0.3) }}>
          {item.value}
        </motion.span>
      </AnimatePresence>
      {item.sub &&
        (subInside ? (
          <span className="absolute right-1.5 top-1/2 -translate-y-1/2 font-mono text-[14px] font-semibold leading-none text-faint">{item.sub}</span>
        ) : (
          <span className="absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap pt-2 font-mono text-[14px] font-semibold leading-none text-faint">{item.sub}</span>
        ))}
    </div>
  );
}
