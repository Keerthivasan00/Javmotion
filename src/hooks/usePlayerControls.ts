import { useEffect } from "react";
import { stepMs } from "../engine/timing";
import { usePlayer } from "../store/player";

/** Autoplay clock: each step stays for its own animation time (700ms plain, longer for moves) / speed. */
export function useAutoplay() {
  const playing = usePlayer((s) => s.playing);
  const speed = usePlayer((s) => s.speed);
  const index = usePlayer((s) => s.index);

  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => usePlayer.getState().next(), stepMs(usePlayer.getState().steps[index]) / speed);
    return () => window.clearTimeout(id);
    // `index` re-arms the timer after every step, so each step gets its full time slot.
  }, [playing, speed, index]);
}

/** Elements that own the arrow keys / typing themselves: shortcuts must not fire. */
const ownsKeys = (el: EventTarget | null): boolean => {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  const role = el.getAttribute("role");
  return role === "separator" || role === "slider" || role === "menuitemradio" || role === "menu";
};

/** Buttons / links already use Space to "click", so only Space is left to them. */
const ownsSpace = (el: EventTarget | null): boolean =>
  el instanceof HTMLElement && (el.tagName === "BUTTON" || el.tagName === "A");

/** ← → step, Space play/pause, R reset. */
export function usePlayerShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (ownsKeys(e.target) || document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const p = usePlayer.getState();
      switch (e.key) {
        case "ArrowRight":
          e.preventDefault();
          p.pause();
          p.next();
          break;
        case "ArrowLeft":
          e.preventDefault();
          p.back();
          break;
        case " ":
          if (ownsSpace(e.target)) return;
          e.preventDefault();
          p.togglePlay();
          break;
        case "r":
        case "R":
          e.preventDefault();
          p.reset();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
