import { BaseTracer } from "./baseTracer";
import type { CallsVisual, CellState, LoopCtx, Op, RecNode, Strip } from "./types";

type Val = number | string;
type Frame = {
  id: string;
  fn: string;
  title: string;
  vars: [string, Val][];
  state: "active" | "waiting" | "done";
  status?: string;
  got?: string;
  loop?: LoopCtx;
  treeId?: string;
  ret?: Val;
  returned: boolean;
};

/**
 * Tracer for recursion: a simulated call stack. `call` pushes a frame (and a node of the recursion tree),
 * `set` changes a local variable of the running call, `ret` marks the running call as returning a value and
 * `pop` removes it, handing the value back to the caller (shown as a chip on the caller's frame for one step).
 * `vars` of each step are the static variables plus the locals of the running call; the loop stack is built from
 * the `loop` of every frame, so a `for` inside a recursive call shows up as one loop row per active call.
 */
export class CallTracer extends BaseTracer<CallsVisual> {
  frames: Frame[] = [];
  tree: RecNode[] = [];
  statics: Record<string, Val> = {};
  strips: Strip[] = [];
  note?: string;
  private serial = 0;
  private pendingOps: Op[] = [];

  constructor(public showTree = true) {
    super();
  }

  get top(): Frame {
    return this.frames[this.frames.length - 1];
  }

  /** Push a call. `label` is the recursion-tree text (default: the title). Returns the frame id. */
  call(fn: string, args: [string, Val][], opts: { label?: string; noTree?: boolean } = {}): string {
    const caller = this.frames[this.frames.length - 1];
    const id = `f${++this.serial}`;
    const title = `${fn}(${args.map(([, v]) => v).join(", ")})`;
    const frame: Frame = { id, fn, title, vars: args.map(([k, v]) => [k, v]), state: "active", returned: false };
    if (this.showTree && !opts.noTree) {
      const parent = caller?.treeId ?? null;
      if (parent === null) this.tree = [];
      frame.treeId = id;
      this.tree.push({ id, label: opts.label ?? title, parent });
      if (parent !== null) this.setNode(parent, undefined);
      this.setNode(id, "active");
    }
    if (caller) {
      caller.state = "waiting";
      caller.status = `waiting for ${title}`;
    }
    this.frames.push(frame);
    this.pendingOps.push({ t: "push", value: title });
    return id;
  }

  private setNode(id: string, state: CellState | undefined): void {
    const n = this.tree.find((x) => x.id === id);
    if (!n) return;
    if (state === undefined) delete n.state;
    else n.state = state;
  }

  /** Set (or add) a local variable of the running call. */
  set(name: string, value: Val): void {
    const f = this.top;
    const slot = f.vars.find(([k]) => k === name);
    if (slot) slot[1] = value;
    else f.vars.push([name, value]);
  }
  /** Read a local of the running call. */
  get(name: string): Val {
    return this.top.vars.find(([k]) => k === name)![1];
  }
  /** Remove a local variable from the running call. */
  unset(name: string): void {
    this.top.vars = this.top.vars.filter(([k]) => k !== name);
  }

  /** The running call executes `return value`: it turns green and shows what it returns. */
  ret(value?: Val, hit = false): void {
    const f = this.top;
    f.state = "done";
    f.returned = true;
    f.ret = value;
    f.status = value === undefined ? "returns" : `returns ${value}`;
    if (f.treeId) {
      const n = this.tree.find((x) => x.id === f.treeId)!;
      n.state = "done";
      if (value !== undefined) n.ret = value;
      if (hit) n.hit = true;
    }
    this.pendingOps.push({ t: "return", value: value ?? null });
  }

  /** The running call is over: remove its frame; the caller runs again and receives the value. */
  pop(): void {
    const f = this.frames.pop()!;
    this.pendingOps.push({ t: "pop", value: f.title });
    const caller = this.top;
    if (caller) {
      caller.state = "active";
      caller.status = undefined;
      caller.got = f.ret === undefined ? `← ${f.title} finished` : `← ${f.title} returned ${f.ret}`;
      if (caller.treeId) this.setNode(caller.treeId, "active");
    }
  }

  loop(ctx: LoopCtx | undefined): void {
    this.top.loop = ctx;
  }

  protected autoOps(): Op[] {
    const ops = this.pendingOps;
    this.pendingOps = [];
    return ops;
  }

  protected snapshot(): CallsVisual {
    return {
      kind: "calls",
      frames: this.frames.map((f) => ({
        id: f.id,
        title: f.title,
        vars: f.vars.map(([name, value]) => ({ name, value })),
        state: f.state,
        ...(f.status ? { status: f.status } : {}),
        ...(f.got ? { got: f.got } : {}),
      })),
      tree: this.tree.map((n) => ({ ...n })),
      showTree: this.showTree,
      strips: structuredClone(this.strips),
      ...(this.note ? { note: this.note } : {}),
    };
  }

  emit(spec: Parameters<BaseTracer<CallsVisual>["emit"]>[0]): void {
    const top = this.frames[this.frames.length - 1];
    this.vars = { ...this.statics, ...Object.fromEntries(top ? top.vars : []) };
    this.loops = this.frames.flatMap((f, k) => (f.loop ? [{ ...f.loop, id: `${f.loop.id}@${k}` }] : []));
    super.emit(spec);
    for (const f of this.frames) f.got = undefined;
  }
}
