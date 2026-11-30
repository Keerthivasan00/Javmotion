/** Engine types — see docs/PROJECT_BRIEF.md section 4. */

/** Stable reference to a visual element (by id, never by index). */
export type Ref = { id: string };

export type Tag = "CONCEPT" | "LOOP" | "COMPARE" | "SWAP" | "UPDATE" | "NOTICE" | "RESULT";

export type LoopCtx = {
  id: string;
  label: string;
  iteration: number;
  total?: number;
  vars: Record<string, number | string>;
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

/**
 * What the renderers draw. Phase 2 only needs the discriminator; each renderer
 * phase adds its own shape (array cells, grid, list nodes, …).
 */
export type VisualState = { kind: string; [key: string]: unknown };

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
  presets: { label: string; input: string }[];
  parseInput: (raw: string) => ParseResult<I>;
  trace: (input: I) => Step[];
};

export const MAX_STEPS = 500;
