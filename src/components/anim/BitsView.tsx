import { AnimatePresence, motion } from "motion/react";
import type { BitsRow, BitsVisual } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { LOOKS, lookOf, mix } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";
import { pointerColor, pointerText } from "./pointerStyle";

const BIT_W = 38;
const BIT_GAP = 6;
const LABEL_W = 124;
const DEC_W = 68;

function DecimalOdometer({ value, dir }: { value: string; dir: number }) {
  const { t } = useTiming();
  return (
    <span className="relative inline-flex h-6 min-w-[2ch] items-center justify-start overflow-hidden font-mono text-base font-bold text-text">
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.span
          key={value}
          custom={dir}
          variants={{
            enter: (d: number) => ({ y: d >= 0 ? "100%" : "-100%", opacity: 0 }),
            center: { y: 0, opacity: 1 },
            exit: (d: number) => ({ y: d >= 0 ? "-100%" : "100%", opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: t(0.28), ease: "easeOut" }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function BitRowView({ row, width, focus, dir }: { row: BitsRow; width: number; focus: Set<number>; dir: number }) {
  const { t } = useTiming();
  const shiftDx = row.shift && row.shift.amount > 0 ? (row.shift.dir === "left" ? 24 : -24) : 0;

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: t(0.28) }}
    >
      {row.op && (
        <div className="my-1 flex items-center gap-2">
          <div className="shrink-0 text-right font-mono text-sm font-bold text-accent" style={{ width: LABEL_W }}>
            {row.op}
          </div>
          <div className="h-[2px] rounded-full bg-border" style={{ width: width * (BIT_W + BIT_GAP) - BIT_GAP }} />
        </div>
      )}
      <div className="flex items-center gap-2">
        <div className="shrink-0 truncate text-right font-mono text-sm font-semibold text-muted" style={{ width: LABEL_W }}>
          {row.label}
        </div>
        <motion.div
          key={row.shift ? `${row.id}-${row.bits.join("")}` : row.id}
          initial={shiftDx !== 0 ? { x: shiftDx, opacity: 0.55 } : false}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: t(0.4), ease: [0.4, 0, 0.2, 1] }}
          className="flex items-center"
          style={{ gap: BIT_GAP }}
        >
          {row.bits.map((bit, k) => {
            const bitPos = width - 1 - k;
            const st = row.states?.[k];
            const isFocus = focus.has(bitPos);
            const look = LOOKS[lookOf(st === "comparing", st === "moved", st === "comparing" || st === "moved" ? undefined : st)];
            return (
              <div
                key={bitPos}
                className="relative grid place-items-center rounded-lg border-2 font-mono text-base font-bold"
                style={{
                  width: BIT_W,
                  height: BIT_W,
                  borderStyle: st === "ruled" ? "dashed" : "solid",
                  borderColor: isFocus && (!st || st === "ruled" || st === "default") ? "var(--c-comparing)" : look.border,
                  background: isFocus && (!st || st === "ruled" || st === "default") ? mix("var(--c-comparing)", 14, "var(--surface)") : look.bg,
                  color: look.color,
                  boxShadow: st === "active" || st === "error" || isFocus ? `0 0 12px ${mix(isFocus ? "var(--c-comparing)" : look.border, 45)}` : undefined,
                  transition: `border-color ${t(0.25)}s, background-color ${t(0.25)}s`,
                }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={`${bit}`}
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ duration: t(0.22) }}
                  >
                    {bit}
                  </motion.span>
                </AnimatePresence>
              </div>
            );
          })}
        </motion.div>
        <div className="flex shrink-0 items-center gap-1 font-mono text-sm text-faint" style={{ width: DEC_W }}>
          {row.decimal !== undefined && (
            <>
              <span>=</span>
              <DecimalOdometer value={String(row.decimal)} dir={dir} />
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/** Binary digits, bit masks, column-wise bitwise ops (AND/OR/XOR/NOT) and left/right shift animations. */
export function BitsView() {
  const steps = usePlayer((s) => s.steps);
  const { index, delta } = useStepTransition();
  const { t } = useTiming();
  const step = steps[index];
  if (!step || step.visual.kind !== "bits") return null;
  const v: BitsVisual = step.visual;
  const width = v.width;
  const focus = new Set(v.focusBits ?? []);
  const dir = delta < 0 ? -1 : 1;
  const rowW = width * (BIT_W + BIT_GAP) - BIT_GAP;
  const hasPointers = steps.some((s) => s.visual.kind === "bits" && Object.keys(s.visual.pointers ?? {}).length > 0);

  return (
    <div className="w-full overflow-x-auto" role="img" aria-label={`Bit manipulation view, ${width}-bit rows`}>
      <div className="mx-auto flex w-max flex-col gap-1.5 px-2 py-1">
        {hasPointers && (
          <div className="flex items-center gap-2" aria-hidden="true">
            <div style={{ width: LABEL_W }} />
            <div className="relative" style={{ width: rowW, height: 24 }}>
              {Object.entries(v.pointers ?? {}).map(([name, bitPos]) => {
                const col = width - 1 - bitPos;
                const c = pointerColor(name);
                return (
                  <motion.div
                    key={name}
                    className="absolute top-0 flex justify-center"
                    style={{ width: BIT_W }}
                    initial={false}
                    animate={{ x: col * (BIT_W + BIT_GAP) }}
                    transition={{ duration: t(0.4), ease: [0.4, 0, 0.2, 1] }}
                  >
                    <span
                      className="rounded-md border px-1.5 font-mono text-xs font-bold leading-5"
                      style={{ borderColor: c, background: mix(c, 16, "var(--surface)"), color: pointerText(name) }}
                    >
                      {name}={bitPos}
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center gap-2" aria-hidden="true">
          <div className="text-right font-mono text-xs font-semibold text-faint" style={{ width: LABEL_W }}>
            bit index
          </div>
          <div className="flex" style={{ gap: BIT_GAP }}>
            {Array.from({ length: width }, (_, k) => {
              const bitPos = width - 1 - k;
              return (
                <div
                  key={bitPos}
                  className="text-center font-mono text-xs font-semibold"
                  style={{ width: BIT_W, color: focus.has(bitPos) ? "var(--c-comparing)" : "var(--text-faint)" }}
                >
                  {bitPos}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2" aria-hidden="true">
          <div className="text-right font-mono text-xs text-faint/80" style={{ width: LABEL_W }}>
            2^bit
          </div>
          <div className="flex" style={{ gap: BIT_GAP }}>
            {Array.from({ length: width }, (_, k) => {
              const bitPos = width - 1 - k;
              return (
                <div key={bitPos} className="text-center font-mono text-[11px] text-faint/80" style={{ width: BIT_W }}>
                  {1 << bitPos}
                </div>
              );
            })}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {v.rows.map((r) => (
            <BitRowView key={r.id} row={r} width={width} focus={focus} dir={dir} />
          ))}
        </AnimatePresence>

        {v.caption && (
          <div className="mt-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-center font-mono text-sm font-semibold text-text">
            {v.caption}
          </div>
        )}
      </div>
    </div>
  );
}
