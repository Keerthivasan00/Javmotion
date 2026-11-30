import { AnimatePresence, motion } from "motion/react";
import { usePlayer } from "../../store/player";
import { LOOKS, mix } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";

const VAR_H = 46;
const VAR_GAP = 10;
const OBJ_H = 78;
const OBJ_GAP = 14;
const COL_W = 150;
const MID = 90;
const TOP = 30;

/** Stack variables on the left, heap objects on the right, an arrow for every reference. */
export function MemoryView() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const { t } = useTiming();
  const step = steps[index];
  if (!step || step.visual.kind !== "memory") return null;
  const v = step.visual;
  const objTop = (k: number) => TOP + k * (OBJ_H + OBJ_GAP);
  const varTop = (k: number) => TOP + k * (VAR_H + VAR_GAP);
  const maxVars = steps.reduce((m, s) => Math.max(m, s.visual.kind === "memory" ? s.visual.vars.length : 0), 1);
  const maxObjs = steps.reduce((m, s) => Math.max(m, s.visual.kind === "memory" ? s.visual.objects.length : 0), 1);
  const height = TOP + Math.max(maxVars * (VAR_H + VAR_GAP), maxObjs * (OBJ_H + OBJ_GAP));
  const width = COL_W + MID + 250;

  const arrows = v.vars.flatMap((variable, k) => {
    if (!variable.ref) return [];
    const j = v.objects.findIndex((o) => o.id === variable.ref);
    if (j < 0) return [];
    const x1 = COL_W;
    const y1 = varTop(k) + VAR_H / 2;
    const x2 = COL_W + MID;
    const y2 = objTop(j) + OBJ_H / 2;
    const mx = (x1 + x2) / 2;
    return [{ name: variable.name, d: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2 - 4} ${y2}`, dead: false }];
  });

  return (
    <div className="w-full overflow-x-auto">
      <div className="relative mx-auto" style={{ width, height }} role="img" aria-label="Stack variables and heap objects">
        <div className="absolute left-0 top-0 text-xs font-semibold uppercase tracking-wider text-faint" style={{ width: COL_W }}>
          Stack · main
        </div>
        <div className="absolute top-0 text-xs font-semibold uppercase tracking-wider text-faint" style={{ left: COL_W + MID }}>
          Heap
        </div>

        <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
          <defs>
            <marker id="mem-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
            </marker>
          </defs>
          {arrows.map((a) => (
            <motion.path
              key={a.name}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2.5}
              markerEnd="url(#mem-arrow)"
              initial={{ d: a.d, opacity: 0 }}
              animate={{ d: a.d, opacity: 1 }}
              transition={{ duration: t(0.5), ease: [0.4, 0, 0.2, 1] }}
            />
          ))}
        </svg>

        <AnimatePresence initial={false}>
          {v.vars.map((variable, k) => (
            <motion.div
              key={variable.name}
              className="absolute flex items-center justify-between gap-2 rounded-lg border-2 px-2 font-mono"
              style={{ left: 0, width: COL_W, height: VAR_H, borderColor: LOOKS.default.border, background: "var(--surface)" }}
              initial={{ opacity: 0, y: varTop(k) }}
              animate={{ opacity: 1, y: varTop(k) }}
              exit={{ opacity: 0 }}
              transition={{ duration: t(0.4) }}
            >
              <span className="text-sm text-muted">
                {variable.type} <span className="font-bold text-text">{variable.name}</span>
              </span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={String(variable.value ?? variable.ref ?? "null")}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: t(0.3) }}
                  className="text-base font-bold"
                  style={{ color: variable.ref !== undefined && variable.ref !== null ? "var(--accent)" : "var(--text)" }}
                >
                  {variable.ref ? "●" : variable.ref === null ? "null" : variable.value}
                </motion.span>
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {v.objects.map((o, j) => (
            <motion.div
              key={o.id}
              className="absolute rounded-xl border-2 px-3 py-1.5"
              style={{
                left: COL_W + MID,
                width: 250,
                height: OBJ_H,
                borderStyle: o.unreachable ? "dashed" : "solid",
                borderColor: o.unreachable ? LOOKS.error.border : mix("var(--accent)", 45, "var(--border)"),
                background: "var(--surface)",
              }}
              initial={{ opacity: 0, y: objTop(j) }}
              animate={{ opacity: o.unreachable ? 0.55 : 1, y: objTop(j) }}
              exit={{ opacity: 0 }}
              transition={{ duration: t(0.4) }}
            >
              <div className="flex items-baseline justify-between font-mono text-sm">
                <span className="font-semibold">{o.type}</span>
                <span className="text-faint">{o.addr}</span>
              </div>
              <div className="mt-1 flex gap-1.5">
                {o.cells.map((c, k) => (
                  <div key={k} className="grid h-8 min-w-8 place-items-center rounded-md border-2 px-1 font-mono text-sm font-bold" style={{ borderColor: LOOKS.default.border }}>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span key={String(c)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: t(0.3) }}>
                        {c}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                ))}
              </div>
              {o.unreachable && <div className="absolute -bottom-0.5 right-2 text-sm font-semibold text-error">no reference → garbage</div>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
