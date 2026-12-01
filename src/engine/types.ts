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

/** Extended look including explicit comparing / frontier states (used by GraphView and BitsView). */
export type VisualLook = CellState | "comparing" | "moved";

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
export type GridVisual = {
  kind: "grid";
  cells: GridCell[][];
  row?: number;
  col?: number;
  markRow?: number;
  markCol?: number;
  /** Header texts instead of the plain indexes (e.g. the letters of a string, or "item 2"). */
  rowLabels?: string[];
  colLabels?: string[];
  /** DP: the cells the visited cell (`row`/`col`) is computed from. They get an arrow into it and a "moved" outline. */
  deps?: { row: number; col: number }[];
  /** Formula / explanation shown under the table, e.g. `dp[3] = dp[2] + dp[1] = 3`. */
  caption?: string;
  /** Recursion depth: the active calls of a backtracking search, outermost first, shown beside the table. */
  stack?: string[];
};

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


/**
 * One node of a tree. `kids` are the child ids in drawing order (binary trees: [left, right], `null` = no child;
 * tries / segment trees: the existing children). `state` colours the node, `edge` the line from its parent.
 * `order` is a visit-order badge, `sub` a small caption under the node (balance factor, range …),
 * `end` marks the end of a word (trie) and `elabel` is the letter written on the edge from its parent.
 */
export type TreeNodeV = {
  id: string;
  value: number | string;
  kids: (string | null)[];
  state?: CellState;
  edge?: CellState;
  order?: number;
  sub?: string;
  end?: boolean;
  elabel?: string;
};

/**
 * A tree drawn with an automatic layout. `layout: "inorder"` puts node k at the k-th place of the in-order
 * walk (binary trees); `"leaves"` gives every leaf its own column and centres parents over their children
 * (tries, segment trees). `tags` maps a variable (curr, p …) to a node id. `ghosts` are dashed arrows for
 * a pointer that is about to be written (`x.right = y`). Nodes not reachable from `root` are drawn to the right.
 */
export type TreeVisual = {
  kind: "tree";
  layout: "inorder" | "leaves";
  root: string | null;
  nodes: TreeNodeV[];
  tags: Record<string, string>;
  ghosts: { from: string; to: string }[];
  strips: Strip[];
  note?: string;
};

export type HeapItem = { id: string; value: number; state?: CellState };
/** One binary heap stored in an array: `items[0..size)` is the heap, the rest is drawn in the array only (sorted tail). */
export type HeapPart = { id: string; label: string; items: HeapItem[]; size: number; pointers: Record<string, number> };
/** One or more heaps, each drawn as a tree and as its array side by side; `swap` ops use item ids. */
export type HeapVisual = { kind: "heap"; parts: HeapPart[]; strips: Strip[]; note?: string };

export type HashEntryV = { id: string; key: string; value?: number | string; state?: CellState };
/** A bucket array; `buckets[i]` is the chain of bucket i (first entry = head). `marks` tint bucket indexes. */
export type HashTableV = { id: string; label: string; buckets: HashEntryV[][]; marks: Record<number, CellState>; pointers: Record<string, number>; dim?: boolean };
/** Hash tables with their chains. `calc` is the index calculation, e.g. `hash("cat") % 8 = 98262 % 8 = 6`. */
export type HashVisual = { kind: "hash"; tables: HashTableV[]; calc?: string; stats?: string; strips: Strip[]; note?: string };

/** One call on the call stack. `vars` are its parameters and local variables; `got` is a value that just came back from a callee. */
export type CallFrame = {
  id: string;
  title: string;
  vars: { name: string; value: number | string }[];
  state: "active" | "waiting" | "done";
  /** Small caption, e.g. `returns 6`. */
  status?: string;
  /** Value that just returned from the callee, e.g. `← fib(1) returned 1`. */
  got?: string;
};

/** One call of the recursion tree. `hit` = answered from the cache without recursing. */
export type RecNode = { id: string; label: string; parent: string | null; state?: CellState; ret?: number | string; hit?: boolean };

/** The call stack (bottom → top in `frames`), optionally with the recursion tree growing beside it and a few strips (arrays, memo tables). */
export type CallsVisual = { kind: "calls"; frames: CallFrame[]; tree: RecNode[]; showTree: boolean; strips: Strip[]; note?: string };

/** One vertex of a graph. `dist` is shown in an odometer badge attached to the vertex. */
export type GraphNodeV = {
  id: string;
  label: string;
  state?: VisualLook;
  dist?: number | string;
  sub?: string;
  order?: number;
};

/** One edge of a graph. */
export type GraphEdgeV = {
  id: string;
  from: string;
  to: string;
  weight?: number;
  directed?: boolean;
  state?: VisualLook;
};

export type GraphSide = {
  title: string;
  items: { id: string; label: string; sub?: string; state?: VisualLook }[];
};

export type GraphMatrix = {
  title?: string;
  labels: string[];
  cells: GridCell[][];
  row?: number;
  col?: number;
  markRow?: number;
  markCol?: number;
};

export type GraphAdjList = {
  title?: string;
  rows: { node: string; state?: CellState; neighbors: { label: string; state?: CellState }[] }[];
};

/** Graphs, Union-Find forests, and adjacency/distance views. */
export type GraphVisual = {
  kind: "graph";
  layout?: "auto" | "circle" | "dag" | "forest";
  nodes: GraphNodeV[];
  edges: GraphEdgeV[];
  tags?: Record<string, string>;
  side?: GraphSide;
  matrix?: GraphMatrix;
  adjList?: GraphAdjList;
  strips?: Strip[];
  note?: string;
};

/** One row of bits (MSB → LSB). */
export type BitsRow = {
  id: string;
  label: string;
  bits: (0 | 1)[];
  states?: VisualLook[];
  decimal?: number | string;
  op?: string;
  shift?: { dir: "left" | "right"; amount: number };
};

/** Binary digits, masks, bitwise ops and shifts. */
export type BitsVisual = {
  kind: "bits";
  width: number;
  rows: BitsRow[];
  focusBits?: number[];
  pointers?: Record<string, number>;
  caption?: string;
};

/** What the renderers draw. Each renderer phase adds its own member to this union. */
export type VisualState = ArrayVisual | RowsVisual | GridVisual | BarsVisual | MemoryVisual | IntervalsVisual | LinkedListVisual | StackVisual | QueueVisual | TreeVisual | HeapVisual | HashVisual | CallsVisual | GraphVisual | BitsVisual;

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
