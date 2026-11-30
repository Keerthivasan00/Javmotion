/** Engine types — see docs/PROJECT_BRIEF.md section 4. */

/** Stable reference to a visual element (by id, never by index). */
export type Ref = { id: string };

export type Tag = "CONCEPT" | "LOOP" | "COMPARE" | "SWAP" | "UPDATE" | "NOTICE" | "RESULT";

export type LoopCtx = {
  id: string;
  label: string;
  iteration: number;
  total?: number;
  /** `total` is only an upper bound (while-loops): shown as "at most N". */
  totalIsMax?: boolean;
  vars: Record<string, number | string>;
  /** Set on the step where the loop condition evaluated to false. */
  finished?: boolean;
  /** Custom text instead of "iteration n of m" (used for the recursion call stack). */
  text?: string;
};

export type Op =
  | { t: "compare"; a: Ref; b: Ref; result: boolean; text: string }
  | { t: "swap"; a: Ref; b: Ref }
  | { t: "move"; from: Ref; to: Ref; value: unknown }
  | { t: "set"; target: Ref; old: unknown; value: unknown }
  | { t: "pointer"; name: string; from?: number; to: number }
  | { t: "push" | "pop" | "enqueue" | "dequeue"; value: unknown; /** Deques: which end the value enters / leaves. */ end?: "front" | "back" }
  | { t: "visit" | "highlight"; target: Ref }
  | { t: "return"; value: unknown };

/** Persistent look of an array cell (comparing / moved are transient, derived from `ops`). */
export type CellState = "default" | "active" | "done" | "ruled" | "error";

/** One array element. `id` is stable for the whole trace; it never changes when the value moves. */
export type ArrayCell = { id: string; value: number };

/**
 * State of an array after a step, in slot order (left to right).
 *  - `held`: a cell lifted out of the array (the `temp` / `key` variable). It still sits at
 *    its slot in `cells` (the hole it will be written back into) but hovers above it.
 *  - `ghost`: the stale value Java still has in the hole while a cell is held.
 */
export type ArrayVisual = {
  kind: "array";
  cells: ArrayCell[];
  pointers: Record<string, number>;
  states: Record<string, CellState>;
  held?: { id: string; label: string };
  ghost?: { slot: number; value: number };
};

/** One slot of a row. `null` is an empty slot (e.g. unused ArrayList capacity). */
export type SlotCell = { value: number | string | null; state?: CellState };

/** A box around (`box`) or a bracket under (`brace`, stacked by `level`) a range of slots in a row. */
export type RangeMark = {
  id: string;
  from: number;
  to: number;
  label?: string;
  style?: "box" | "brace";
  level?: number;
  tone?: "active" | "done" | "comparing" | "moved";
};

/** One labelled row of slots. Slot refs in ops are `"<row id>:<slot>"`. `offset` shifts the whole row right. */
export type Row = {
  id: string;
  label?: string;
  offset: number;
  cells: SlotCell[];
  pointers: Record<string, number>;
  ranges: RangeMark[];
  index: boolean;
  indexBase: number;
};

export type Bucket = { label: string; items: { value: number; taken?: boolean }[] };

/** Several aligned rows (text over pattern, array over count array …), optionally with digit buckets below. */
export type RowsVisual = { kind: "rows"; rows: Row[]; buckets?: Bucket[] };

export type GridCell = { value: number | string | null; state?: CellState; order?: number };

/** A 2D table. `row`/`col` is the cell being visited; `markRow`/`markCol` tint a whole row / column. */
export type GridVisual = { kind: "grid"; cells: GridCell[][]; row?: number; col?: number; markRow?: number; markCol?: number };

export type Bar = { id: string; label: string; formula: string; value: number | null };
/** Bars whose length is the number of steps an algorithm needs for input size `n`. */
export type BarsVisual = { kind: "bars"; n: number | null; bars: Bar[] };

export type MemoryVar = { name: string; type: string; value?: number | string; ref?: string | null };
export type MemoryObject = { id: string; type: string; addr: string; cells: (number | string)[]; unreachable?: boolean };
/** Stack variables (left) pointing at objects on the heap (right). */
export type MemoryVisual = { kind: "memory"; vars: MemoryVar[]; objects: MemoryObject[] };

export type IntervalItem = { id: string; start: number; end: number; state?: CellState };
/** Horizontal bars on a number line: the input intervals (one row each) and the merged result (one shared row). */
export type IntervalsVisual = {
  kind: "intervals";
  min: number;
  max: number;
  items: IntervalItem[];
  merged: IntervalItem[];
  current?: string;
};

/**
 * One node of a linked list. `id` is stable. Nodes of a lane are drawn left → right in the order they
 * appear in `nodes`; `next` / `prev` are the real pointers (they may point anywhere, e.g. backwards).
 */
export type ListNodeV = {
  id: string;
  value: number | string;
  next: string | null;
  prev?: string | null;
  lane: string;
  state?: CellState;
  /** Lifted above its lane: a node that is not linked into the list yet (or just got unlinked). */
  raised?: boolean;
  /** Sentinel / dummy node: drawn dashed. */
  dummy?: boolean;
};

export type ListLane = { id: string; label?: string; /** Draw the `null` terminator after the last node. Default true. */ nullEnd?: boolean };
export type MapEntry = { key: string; node: string | null; state?: CellState };

/**
 * Linked lists as boxes and arrows. `tags` maps a pointer variable (head, curr …) to a node id, or to
 * `null:<laneId>` for a variable that is null. `map` is an optional HashMap drawn under the lanes
 * whose entries point at nodes (LRU cache).
 */
export type LinkedListVisual = {
  kind: "list";
  doubly: boolean;
  lanes: ListLane[];
  nodes: ListNodeV[];
  tags: Record<string, string>;
  map?: { title: string; entries: MapEntry[] };
};

/** A little labelled row of cells shown next to a stack / queue (the input string, the result array …). */
export type Strip = { label: string; cells: { value: number | string; state?: CellState }[]; pointers: Record<string, number> };

/** One element of a stack / queue. `sub` is a small caption (e.g. the index it came from). */
export type SeqItem = { id: string; value: number | string; state?: CellState; sub?: string };

/** A vertical stack, bottom → top in `items`. `capacity` draws empty slots up to that size. */
export type StackVisual = { kind: "stack"; items: SeqItem[]; capacity?: number; strips: Strip[]; label?: string; note?: string };

/**
 * A horizontal queue / deque (front → rear in `items`) or a circular buffer drawn as a ring (`ring`).
 * In ring mode `slots[k]` is the content of array slot k.
 */
export type QueueVisual = {
  kind: "queue";
  mode: "queue" | "deque" | "ring";
  items: SeqItem[];
  capacity?: number;
  ring?: { slots: (SeqItem | null)[]; front: number | null; rear: number | null; size: number; note?: string };
  strips: Strip[];
  label?: string;
  note?: string;
};

/** What the renderers draw. Each renderer phase adds its own member to this union. */
export type VisualState = ArrayVisual | RowsVisual | GridVisual | BarsVisual | MemoryVisual | IntervalsVisual | LinkedListVisual | StackVisual | QueueVisual;

export type Step = {
  /** Line key shared by `java` and `pseudocode`. */
  line: string;
  say: string;
  tag: Tag;
  vars: Record<string, unknown>;
  changed: string[];
  loops: LoopCtx[];
  visual: VisualState;
  ops: Op[];
  output?: string[];
};

export type Difficulty = "Easy" | "Medium" | "Hard";

export type CodeLines = [lineKey: string, text: string][];

export type ParseResult<I> = { ok: true; value: I } | { ok: false; error: string };

export type Lesson<I = unknown> = {
  slug: string;
  title: string;
  category: string;
  difficulty: Difficulty;
  intro: string;
  notice?: string;
  complexity: { time: string; space: string; why: string };
  java: CodeLines;
  pseudocode: CodeLines;
  defaultInput: string;
  /** Placeholder for the input box, e.g. "4, 7, 1, 9 | 7". */
  inputHint?: string;
  presets: { label: string; input: string }[];
  parseInput: (raw: string) => ParseResult<I>;
  trace: (input: I) => Step[];
};

export const MAX_STEPS = 500;
