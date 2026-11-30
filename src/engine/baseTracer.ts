import type { LoopCtx, Op, Step, Tag, VisualState } from "./types";

export type StepSpec = { line: string; tag: Tag; say: string; ops?: Op[]; output?: string[] };

/**
 * Shared machinery of every tracer: the variables and loop stack the lesson mutates, plus `emit`,
 * which snapshots everything into an immutable Step (one per executed Java line).
 */
export abstract class BaseTracer<V extends VisualState> {
  readonly steps: Step[] = [];
  vars: Record<string, unknown> = {};
  loops: LoopCtx[] = [];

  /** Deep copy of what the renderer should draw right now. */
  protected abstract snapshot(): V;
  /** Ops the tracer derives by itself (e.g. pointer moves) – prepended to the spec's ops. */
  protected autoOps(): Op[] {
    return [];
  }

  emit(spec: StepSpec): void {
    const prev = this.steps[this.steps.length - 1];
    const changed = prev ? Object.keys(this.vars).filter((k) => !(k in prev.vars) || !Object.is(prev.vars[k], this.vars[k])) : [];
    this.steps.push({
      line: spec.line,
      tag: spec.tag,
      say: spec.say,
      vars: { ...this.vars },
      changed,
      loops: this.loops.map((l) => ({ ...l, vars: { ...l.vars } })),
      visual: this.snapshot(),
      ops: [...this.autoOps(), ...(spec.ops ?? [])],
      output: spec.output,
    });
  }
}

/** Tracer for visuals that are simple data: mutate `visual` directly, `emit` clones it. */
export class VisualTracer<V extends VisualState> extends BaseTracer<V> {
  constructor(public visual: V) {
    super();
  }
  protected snapshot(): V {
    return structuredClone(this.visual);
  }
}
