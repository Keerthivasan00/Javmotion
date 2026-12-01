import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Step, TreeVisual } from "../../engine/types";
import { layoutTree, traceExtent } from "../../engine/treeLayout";
import { usePlayer } from "../../store/player";
import { opIds } from "./cellStyle";
import { NODE_R, TAG_H, TreeCanvas, type CNode } from "./TreeParts";
import { StripView, pointerLabels } from "./SeqParts";
import { useStageHeight } from "./stageSpace";

const PAD = 14;

type Stats = { width: number; depth: number; tagStack: number; sub: boolean; subLen: number };

function statsOf(steps: Step[]): Stats {
  const trees = steps.map((s) => s.visual).filter((v): v is TreeVisual => v.kind === "tree");
  const { width, depth } = traceExtent(trees);
  let tagStack = 1;
  let sub = false;
  let subLen = 0;
  for (const v of trees) {
    const per = new Map<string, number>();
    for (const id of Object.values(v.tags)) per.set(id, (per.get(id) ?? 0) + 1);
    tagStack = Math.max(tagStack, ...per.values());
    for (const n of v.nodes) {
      if (n.sub) {
        sub = true;
        subLen = Math.max(subLen, n.sub.length);
      }
    }
  }
  return { width, depth, tagStack, sub, subLen };
}

/** Binary trees, tries and segment trees: nodes slide to their new place when the shape changes, edges can be highlighted. */
export function TreeView() {
  const steps = usePlayer((s) => s.steps);
  const index = usePlayer((s) => s.index);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const stageH = useStageHeight();

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const st = useMemo(() => statsOf(steps), [steps]);
  const ptr = useMemo(() => pointerLabels(steps), [steps]);
  const step = steps[index];
  if (!step || step.visual.kind !== "tree") return null;
  const v: TreeVisual = step.visual;

  const layout = layoutTree(v);
  const minPitchX = st.subLen > 4 ? Math.min(88, Math.ceil(st.subLen * 7.8) + 8) : 46;
  const pitchX = Math.max(minPitchX, Math.min(Math.max(74, minPitchX), Math.floor(((width || 560) - 2 * PAD) / st.width)));
  const tagZone = TAG_H + 8;
  // shrink the rows when the panel is short, so a deep tree fits without scrolling
  const roomY = stageH > 0 ? stageH - (v.strips.length ? 64 * v.strips.length : 0) - 34 - tagZone - NODE_R * 2 - (st.sub ? 22 : 8) : Infinity;
  const pitchY = st.depth === 0 ? 68 : Math.max(46, Math.min(st.sub ? 82 : 68, Math.floor(roomY / st.depth)));
  const canvasW = Math.max(st.width * pitchX + 2 * PAD, 120);
  const canvasH = tagZone + st.depth * pitchY + NODE_R * 2 + (st.sub ? 22 : 8);
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of layout.placed.values()) {
    lo = Math.min(lo, p.slot);
    hi = Math.max(hi, p.slot);
  }
  const used = Number.isFinite(lo) ? hi - lo + 1 : 1;
  const shift = (st.width - used) / 2 - (Number.isFinite(lo) ? lo : 0);

  const comparing = new Set<string>();
  for (const o of step.ops) if (o.t === "compare") (comparing.add(o.a.id), comparing.add(o.b.id));
  const moved = opIds(step.ops, ["swap", "move", "set", "highlight"]);

  const byId = new Map(v.nodes.map((n) => [n.id, n]));
  const nodes: CNode[] = [...layout.placed.values()].map((p) => {
    const n = byId.get(p.id)!;
    return {
      id: n.id,
      text: n.value,
      x: PAD + (p.slot + shift + 0.5) * pitchX,
      y: tagZone + NODE_R + p.depth * pitchY,
      parent: p.parent,
      state: n.state,
      edge: n.edge,
      order: n.order,
      sub: n.sub,
      end: n.end,
      elabel: n.elabel,
      floating: p.floating,
      hot: comparing.has(n.id) ? "comparing" : moved.has(n.id) ? "moved" : undefined,
    };
  });

  const count = v.nodes.length;
  return (
    <div className="flex w-full flex-col items-center gap-2" ref={wrapRef}>
      <div className="max-w-full overflow-x-auto overflow-y-hidden" role="img" aria-label={`Tree with ${count} node${count === 1 ? "" : "s"}`}>
        <TreeCanvas nodes={nodes} width={canvasW} height={canvasH} tags={v.tags} ghosts={v.ghosts} tagTop={tagZone} />
      </div>
      {v.strips.length > 0 && (
        <div className="max-w-full overflow-x-auto">
          {v.strips.map((s) => (
            <StripView key={s.label} strip={s} pointerRow={ptr.has(s.label)} />
          ))}
        </div>
      )}
      {v.note && <div className="text-center text-sm font-semibold text-muted">{v.note}</div>}
    </div>
  );
}
