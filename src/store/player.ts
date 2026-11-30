import { create } from "zustand";
import { MAX_STEPS, type Step } from "../engine/types";
import type { AnyLesson } from "../lessons";

export const SPEEDS = [0.5, 1, 1.5, 2] as const;
export type Speed = (typeof SPEEDS)[number];

/** Base time one step stays on screen at 1x (brief section 5). */
export const BASE_STEP_MS = 700;

interface PlayerState {
  lesson: AnyLesson | null;
  steps: Step[];
  index: number;
  playing: boolean;
  speed: Speed;
  /** Text in the input box (may differ from the input that produced `steps`). */
  rawInput: string;
  /** Parse / trace error for the last Run, shown under the input box. */
  error: string | null;

  load: (lesson: AnyLesson) => void;
  setRawInput: (raw: string) => void;
  run: (raw?: string) => boolean;
  next: () => void;
  back: () => void;
  reset: () => void;
  setIndex: (i: number) => void;
  togglePlay: () => void;
  pause: () => void;
  setSpeed: (s: Speed) => void;
}

const clamp = (i: number, len: number) => Math.max(0, Math.min(i, Math.max(len - 1, 0)));

/** Run parseInput + trace, turning any failure into an error message. */
const build = (lesson: AnyLesson, raw: string): { steps: Step[] } | { error: string } => {
  const parsed = lesson.parseInput(raw);
  if (!parsed.ok) return { error: parsed.error };
  try {
    const steps = lesson.trace(parsed.value);
    if (steps.length === 0) return { error: "This input produced no steps." };
    if (steps.length > MAX_STEPS)
      return { error: `This input needs ${steps.length} steps (max ${MAX_STEPS}). Try a smaller input.` };
    return { steps };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not run this input." };
  }
};

export const usePlayer = create<PlayerState>((set, get) => ({
  lesson: null,
  steps: [],
  index: 0,
  playing: false,
  speed: 1,
  rawInput: "",
  error: null,

  load: (lesson) => {
    const r = build(lesson, lesson.defaultInput);
    set({
      lesson,
      steps: "steps" in r ? r.steps : [],
      index: 0,
      playing: false,
      rawInput: lesson.defaultInput,
      error: "error" in r ? r.error : null,
    });
  },

  setRawInput: (raw) => set({ rawInput: raw }),

  run: (raw) => {
    const { lesson, rawInput } = get();
    if (!lesson) return false;
    const text = raw ?? rawInput;
    const r = build(lesson, text);
    if ("error" in r) {
      // Keep the previous (valid) trace on screen; only report the error.
      set({ error: r.error, rawInput: text, playing: false });
      return false;
    }
    set({ steps: r.steps, index: 0, playing: false, error: null, rawInput: text });
    return true;
  },

  next: () => {
    const { index, steps, playing } = get();
    if (index >= steps.length - 1) {
      if (playing) set({ playing: false });
      return;
    }
    set({ index: index + 1, playing: playing && index + 1 < steps.length - 1 });
  },

  back: () => set((s) => ({ index: clamp(s.index - 1, s.steps.length), playing: false })),

  reset: () => set({ index: 0, playing: false }),

  setIndex: (i) => set((s) => ({ index: clamp(i, s.steps.length), playing: false })),

  togglePlay: () => {
    const { playing, index, steps } = get();
    if (steps.length === 0) return;
    if (playing) return set({ playing: false });
    // Pressing Play on the last step replays from the start.
    set({ playing: true, index: index >= steps.length - 1 ? 0 : index });
  },

  pause: () => set({ playing: false }),

  setSpeed: (speed) => set({ speed }),
}));
