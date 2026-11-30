import type { ListTracer } from "../engine/listTracer";
import type { LoopCtx } from "../engine/types";

/** Small helpers shared by the linked-list lessons: variables that are drawn as tags, loop contexts, clean-up. */
export function listHelpers(t: ListTracer, laneOf: (id: string) => string = () => t.lanes[0].id) {
  /** `Node(4)` / `null` – how a node variable looks in the watch panel. */
  const nm = (id: string | null | undefined): string => (id === null || id === undefined ? "null" : `[${t.node(id).value}]`);

  /** Make variable `name` point at `id` (null allowed): it is shown as a tag and as a watch chip. `active` also highlights the node. */
  const point = (name: string, id: string | null, opts: { active?: boolean; lane?: string } = {}) => {
    t.tag(name, id, opts.lane ?? (id ? laneOf(id) : undefined));
    t.vars[name] = nm(id);
    if (opts.active) {
      for (const n of t.nodes) if (n.state === "active") t.state(n.id, undefined);
      if (id !== null) t.state(id, "active");
    }
  };

  const drop = (...names: string[]) => {
    for (const k of names) {
      t.tag(k, undefined);
      delete t.vars[k];
    }
  };

  /** Loop context of a `while`: `k` is the 1-based number of this condition check, `max` an upper bound on the iterations. */
  const whileCtx = (label: string, k: number, go: boolean, max: number, vars: Record<string, string | number> = {}): LoopCtx => ({
    id: label,
    label,
    iteration: go ? k : k - 1,
    total: Math.max(max, go ? k : k - 1),
    totalIsMax: true,
    vars,
    finished: !go,
  });

  return { nm, point, drop, whileCtx };
}
