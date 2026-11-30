import type { Step } from "./types";

/** Time one plain step stays on screen at 1x (brief section 5). */
export const BASE_STEP_MS = 700;
/** Steps that slide / drop cells need a little longer so the motion can finish. */
export const MOTION_STEP_MS = 950;

/** How long autoplay waits on `step` at 1x. Every animation of the step is shorter than this. */
export const stepMs = (step: Step | undefined): number =>
  step && step.ops.some((o) => o.t === "swap" || o.t === "move" || o.t === "set") ? MOTION_STEP_MS : BASE_STEP_MS;
