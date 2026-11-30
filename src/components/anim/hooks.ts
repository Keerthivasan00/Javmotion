import { useRef } from "react";
import { useReducedMotion } from "motion/react";
import { usePlayer } from "../../store/player";

/**
 * Where the player just came from. `delta` is +1 for Next, -1 for Back, 0 on re-render and larger
 * when the slider jumps. Animations only play "between neighbours": a jump simply slides cells.
 */
export function useStepTransition() {
  const index = usePlayer((s) => s.index);
  const ref = useRef({ index, from: index });
  if (ref.current.index !== index) ref.current = { index, from: ref.current.index };
  return { index, from: ref.current.from, delta: index - ref.current.from };
}

/** Animation durations in seconds at 1x → scaled by the speed setting; 0 when the user prefers reduced motion. */
export function useTiming() {
  const speed = usePlayer((s) => s.speed);
  const reduced = !!useReducedMotion();
  return { speed, reduced, t: (seconds: number) => (reduced ? 0 : seconds / speed) };
}
