import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CallFrame, CallsVisual, CellState, RecNode } from "../../engine/types";
import { usePlayer } from "../../store/player";
import { LOOKS, mix } from "./cellStyle";
import { useStepTransition, useTiming } from "./hooks";
import { StripView, pointerRows } from "./SeqParts";

const FRAME_W = 300;
/** Panel width (px) from which the stack and the tree are drawn side by side by default. */
const WIDE = 700;
const MIN_NODE_W = 64;
const NODE_H = 30;
const X_GAP = 12;
const Y_GAP = 40;
/** Smallest zoom for a wide recursion tree before it falls back to horizontal scrolling (labels stay readable). */
const MIN_TREE_SCALE = 0.6;

const FRAME_LOOK: Record<CallFrame["state"], CellState> = { active: "active", waiting: "default", done: "done" };

/** One call: its name and arguments, its local variables, what it is waiting for or returning. */
function Frame({ frame }: { frame: CallFrame }) {
  const { t } = useTiming();
  const look = LOOKS[FRAME_LOOK[frame.state]];
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: -46, scale: 0.96 }}
      animate={{ opacity: frame.state === "waiting" ? 0.82 : 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 34, scale: 0.94 }}
      transition={{ duration: t(0.45), ease: [0.4, 0, 0.2, 1] }}
      className="rounded-xl border-2 px-3 py-1"
      style={{
        width: FRAME_W,
        minHeight: 46,
        borderColor: look.border,
        background: look.bg,
        boxShadow: frame.state === "active" ? `0 0 14px ${mix("var(--c-active)", 40)}` : undefined,
        transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s`,
      }}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-mono text-base font-bold text-text">{frame.title}</span>
        {frame.vars.map((x) => (
          <span key={x.name} className="rounded-md border border-border bg-surface px-1.5 font-mono text-sm leading-6 text-text">
            <span className="text-faint">{x.name} = </span>
            <span className="font-bold">{x.value}</span>
          </span>
        ))}
        <AnimatePresence initial={false}>
          {frame.got && (
            <motion.span
              key={frame.got}
              initial={{ opacity: 0, y: -22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: t(0.5), ease: "easeOut" }}
              className="rounded-md border px-1.5 font-mono text-sm font-semibold leading-6"
              style={{ borderColor: "var(--c-moved)", background: mix("var(--c-moved)", 20), color: "var(--text)" }}
            >
              {frame.got}
            </motion.span>
          )}
        </AnimatePresence>
        {frame.status && (
          <span className="ml-auto rounded-md px-1.5 font-mono text-sm font-semibold" style={{ color: frame.state === "done" ? "var(--c-done)" : "var(--text-muted)", background: frame.state === "done" ? mix("var(--c-done)", 16) : undefined }}>
            {frame.status}
          </span>
        )}
      </div>
    </motion.div>
  );
}

type Placed = RecNode & { x: number; y: number };

/** Final layout of the recursion tree: leaves get their own column in call order, parents sit above the middle of their children. */
function layoutTree(nodes: RecNode[], nodeW: number): { placed: Map<string, Placed>; w: number; h: number } {
  const kids = new Map<string | null, RecNode[]>();
  for (const n of nodes) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n]);
  const placed = new Map<string, Placed>();
  let leaf = 0;
  let maxDepth = 0;
  const go = (n: RecNode, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth);
    const ks = kids.get(n.id) ?? [];
    let x: number;
    if (ks.length === 0) x = leaf++ * (nodeW + X_GAP);
    else {
      const xs = ks.map((k) => go(k, depth + 1));
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    placed.set(n.id, { ...n, x, y: depth * (NODE_H + Y_GAP + 14) });
    return x;
  };
  for (const r of kids.get(null) ?? []) go(r, 0);
  return { placed, w: Math.max(leaf, 1) * (nodeW + X_GAP) - X_GAP, h: (maxDepth + 1) * (NODE_H + Y_GAP + 14) - Y_GAP };
}

/** The recursion tree: laid out once for the whole run, so a node simply appears in its place when its call happens. */
function RecTree({ all, live }: { all: RecNode[]; live: RecNode[] }) {
  const { t, reduced } = useTiming();
  const nodeW = useMemo(() => {
    const maxLen = all.reduce((m, n) => Math.max(m, n.label.length), 0);
    return Math.max(MIN_NODE_W, Math.ceil(maxLen * 8.6) + 14);
  }, [all]);
  const { placed, w, h } = useMemo(() => layoutTree(all, nodeW), [all, nodeW]);
  const liveMap = new Map(live.map((n) => [n.id, n]));
  const PAD = 6;
  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  // Shrink a tree that is wider than its box so the whole tree stays visible; scroll only below MIN_TREE_SCALE.
  const [boxW, setBoxW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    setBoxW(el.clientWidth);
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fullW = w + PAD * 2;
  const fullH = h + PAD * 2;
  const scale = boxW > 0 && fullW > boxW ? Math.max(MIN_TREE_SCALE, boxW / fullW) : 1;
  // Keep the running call in view when the tree is still wider than its box.
  const active = live.find((n) => n.state === "active") ?? live[live.length - 1];
  const activeX = active ? placed.get(active.id)?.x : undefined;
  useEffect(() => {
    const el = scroller.current;
    if (!el || activeX === undefined) return;
    el.scrollTo({ left: Math.max(0, (activeX + nodeW / 2 + PAD) * scale - el.clientWidth / 2), behavior: reduced ? "auto" : "smooth" });
  }, [activeX, nodeW, reduced, scale]);
  return (
    <div ref={box} className="min-w-0 max-w-full grow basis-[240px]" role="img" aria-label={`Recursion tree with ${live.length} call${live.length === 1 ? "" : "s"} so far`}>
      <div className="mb-1 font-mono text-sm font-semibold text-faint">recursion tree</div>
      <div ref={scroller} className="overflow-x-auto pb-1">
      <div style={{ width: fullW * scale, height: fullH * scale }}>
      <div className="relative origin-top-left" style={{ width: fullW, height: fullH, transform: scale < 1 ? `scale(${scale})` : undefined }}>
        <svg className="absolute left-0 top-0" width={w + PAD * 2} height={h + PAD * 2} aria-hidden="true">
          {[...placed.values()].map((n) => {
            const cur = liveMap.get(n.id);
            const p = n.parent ? placed.get(n.parent) : undefined;
            if (!cur || !p) return null;
            const col = cur.hit ? "var(--c-moved)" : cur.state === "done" ? "var(--c-done)" : cur.state === "active" ? "var(--c-active)" : "var(--text-faint)";
            return (
              <motion.line
                key={n.id}
                x1={p.x + nodeW / 2 + PAD}
                y1={p.y + NODE_H + 22 + PAD}
                x2={n.x + nodeW / 2 + PAD}
                y2={n.y + PAD}
                strokeWidth={2.5}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, stroke: col }}
                transition={{ duration: t(0.35) }}
              />
            );
          })}
        </svg>
        <AnimatePresence initial={false}>
          {[...placed.values()].map((n) => {
            const cur = liveMap.get(n.id);
            if (!cur) return null;
            const look = cur.hit ? LOOKS.moved : cur.state === "done" ? LOOKS.done : cur.state === "active" ? LOOKS.active : LOOKS.default;
            return (
              <motion.div
                key={n.id}
                className="absolute text-center"
                style={{ left: n.x + PAD, top: n.y + PAD, width: nodeW }}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: t(0.35) }}
              >
                <div
                  className="rounded-lg border-2 px-1 font-mono text-sm font-bold leading-[26px] text-text"
                  style={{ height: NODE_H, borderColor: look.border, background: look.bg, borderStyle: cur.hit ? "dashed" : "solid", boxShadow: cur.state === "active" ? `0 0 12px ${mix("var(--c-active)", 50)}` : undefined, transition: `border-color ${t(0.3)}s, background-color ${t(0.3)}s` }}
                >
                  {cur.label}
                </div>
                <div className="font-mono text-sm font-semibold leading-5" style={{ color: cur.hit ? "var(--c-moved)" : "var(--c-done)", minHeight: 20 }}>
                  {cur.ret !== undefined ? `= ${cur.ret}` : ""}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      </div>
      </div>
    </div>
  );
}

type Show = "both" | "stack" | "tree";
const SHOW_LABEL: Record<Show, string> = { both: "Both", stack: "Stack", tree: "Tree" };

/** Call stack (grows upward; a returning call sinks into its caller carrying its value) plus the recursion tree beside it. */
export function CallStackView() {
  const steps = usePlayer((s) => s.steps);
  const { index } = useStepTransition();
  const [picked, setPicked] = useState<Show | null>(null);
  const [width, setWidth] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Until the learner chooses, show both views only when the panel is wide enough for them side by side.
  const show: Show = picked ?? (width >= WIDE ? "both" : "stack");
  const ptr = useMemo(() => pointerRows(steps), [steps]);
  const maxDepth = useMemo(() => steps.reduce((m, s) => Math.max(m, s.visual.kind === "calls" ? s.visual.frames.length : 0), 1), [steps]);
  const treeAll = useCompleteTree(steps, index);
  const step = steps[index];
  if (!step || step.visual.kind !== "calls") return null;
  const v: CallsVisual = step.visual;
  const top = v.frames[v.frames.length - 1];
  const hasTree = v.showTree;
  const showStack = !hasTree || show !== "tree";
  const showTree = hasTree && show !== "stack" && treeAll.length > 0;
  return (
    <div ref={wrapRef} className="w-full" role="img" aria-label={`Call stack with ${v.frames.length} call${v.frames.length === 1 ? "" : "s"}, top is ${top?.title ?? "empty"}`}>
      {v.strips.length > 0 && (
        <div className="mx-auto mb-3 w-max max-w-full overflow-x-auto">
          {v.strips.map((s) => (
            <StripView key={s.label} strip={s} pointerRow={(ptr.get(s.label) ?? 0) > 0} rows={ptr.get(s.label) ?? 0} />
          ))}
        </div>
      )}
      {hasTree && (
        <div className="mb-2 flex items-center justify-center gap-1.5" role="group" aria-label="What to show">
          <span className="mr-1 text-sm text-faint">Show</span>
          {(Object.keys(SHOW_LABEL) as Show[]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={show === k}
              onClick={() => setPicked(k)}
              className="rounded-md border px-2.5 py-0.5 text-sm font-medium transition-colors hover:bg-surface"
              style={{ borderColor: show === k ? "var(--c-active)" : "var(--border)", background: show === k ? mix("var(--c-active)", 22, "var(--surface)") : "transparent", color: "var(--text)" }}
            >
              {SHOW_LABEL[k]}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-start justify-center gap-x-6 gap-y-4">
        {showStack && (
          <div style={{ maxWidth: "100%" }}>
            <div className="mb-1 font-mono text-sm font-semibold text-faint">call stack (top is running)</div>
            <div className="flex flex-col-reverse justify-start gap-1.5" style={{ minHeight: Math.min(maxDepth, 7) * 52 }}>
              <AnimatePresence initial={false} mode="popLayout">
                {v.frames.map((f) => (
                  <Frame key={f.id} frame={f} />
                ))}
              </AnimatePresence>
            </div>
            <div className="mt-1 min-h-[22px] text-sm font-semibold text-muted">{v.note ?? ""}</div>
          </div>
        )}
        {showTree && <RecTree all={treeAll} live={v.tree} />}
        {hasTree && show === "tree" && treeAll.length === 0 && (
          <div className="py-4 text-center font-mono text-sm text-faint">The recursion tree grows once the first recursive call starts.</div>
        )}
      </div>
    </div>
  );
}

/** The complete tree the current step belongs to (a run can have several, e.g. fact then fib): the fullest later snapshot with the same root. */
function useCompleteTree(steps: ReturnType<typeof usePlayer.getState>["steps"], index: number): RecNode[] {
  return useMemo(() => {
    const cur = steps[index]?.visual;
    if (!cur || cur.kind !== "calls" || cur.tree.length === 0) return [];
    const root = cur.tree[0].id;
    let found: RecNode[] = cur.tree;
    for (const s of steps) if (s.visual.kind === "calls" && s.visual.tree[0]?.id === root && s.visual.tree.length >= found.length) found = s.visual.tree;
    return found;
  }, [steps, index]);
}
