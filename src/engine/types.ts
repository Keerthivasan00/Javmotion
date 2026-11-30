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
};

export type Op =
  | { t: "compare"; a: Ref; b: Ref; result: boolean; text: string }
  | { t: "swap"; a: Ref; b: Ref }
  | { t: "move"; from: Ref; to: Ref; value: unknown }
  | { t: "set"; target: Ref; old: unknown; value: unknown }
  | { t: "pointer"; name: string; from?: number; to: number }
  | { t: "push" | "pop" | "enqueue" | "dequeue"; value: unknown }
  | { t: "visit" | "highlight"; target: Ref }
  | { t: "return"; value: unknown };

/** Persistent look of an array cell (comparing / moved are transient, derived from `ops`). */
export type CellState = "default" | "active" | "done" | "ruled";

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

/** What the renderers draw. Each renderer phase adds its own member to this union. */
export type VisualState = ArrayVisual;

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
