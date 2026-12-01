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

/** Names that share one slot are written on one tag when that is short ("i·j"), else stacked on top of each other. */
const joinable = (names: string[]) => names.join("·").length <= 4;

/** For every strip label: how many tag rows its pointers need at most over the whole trace (0 = no pointers). */
export function pointerRows(steps: { visual: { kind: string; strips?: Strip[] } }[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of steps)
    for (const st of s.visual.strips ?? []) {
      const groups = new Map<number, string[]>();
      for (const [name, slot] of Object.entries(st.pointers)) groups.set(slot, [...(groups.get(slot) ?? []), name]);
      let rows = groups.size ? 1 : 0;
      for (const names of groups.values()) if (!joinable(names)) rows = Math.max(rows, names.length);
      out.set(st.label, Math.max(out.get(st.label) ?? 0, rows));
    }
  return out;
}

/** A small labelled row of cells (input string, input array, result array) with pointer tags above it. */
export function StripView({ strip, pointerRow, rows }: { strip: Strip; pointerRow: boolean; /** Tag rows to reserve (from `pointerRows`); without it, names sharing a slot are always joined. */ rows?: number }) {
  const { t } = useTiming();
  const groups = new Map<number, string[]>();
  for (const [name, slot] of Object.entries(strip.pointers)) groups.set(slot, [...(groups.get(slot) ?? []), name]);
  const stack = rows !== undefined;
  const top = pointerRow ? 24 * (stack ? Math.max(rows, 1) : 1) : 0;
  return (
    <div className="mb-1 flex items-start gap-2">
      <div className="shrink-0 font-mono text-sm font-semibold text-faint" style={{ width: 58, paddingTop: top + 7 }}>
        {strip.label}
      </div>
      <div className="relative" style={{ width: strip.cells.length * (CELL + GAP) - GAP, height: top + CELL + 20 }}>
        {[...groups].flatMap(([slot, names]) => {
          const parts = stack && !joinable(names) ? names : [names.join("·")];
          return parts.map((label, k) => {
            const c = pointerColor(label.split("·")[0]);
            const y = top - 24 * (k + 1);
            return (
              <motion.div
                key={`${slot}:${label}`}
                className="absolute left-0 top-0 flex justify-center"
                style={{ width: CELL }}
                initial={false}
                animate={{ x: slot * (CELL + GAP), y }}
                transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
              >
                <span
                  className="whitespace-nowrap rounded-md border px-1.5 text-center text-sm font-semibold leading-[20px]"
                  style={{ borderColor: c, background: mix(c, 16, "var(--surface)"), color: pointerText(label.split("·")[0]), minWidth: CELL }}
                >
                  {label}
                </span>
              </motion.div>
            );
          });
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
