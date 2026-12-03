import { useState } from "react";
import { Monitor, Smartphone } from "lucide-react";

const SEEN_KEY = "javmotion:device-notice";
const VIEW_KEY = "javmotion:view";

/** True on phones (small physical screen + touch), regardless of the current viewport width. */
function isPhone() {
  if (typeof window === "undefined") return false;
  const small = Math.min(window.screen.width, window.screen.height) < 768;
  return small && window.matchMedia("(pointer: coarse)").matches;
}

function read(key: string) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* storage blocked: the notice just shows again next visit */
  }
}

/**
 * Shown once on phones: JavMotion works best on a laptop/desktop. The visitor can keep
 * the mobile layout or switch to "desktop site" (a wide viewport, same as the browser's
 * own "Request desktop site"). Choices live in sessionStorage, so every new tab or browser session asks again. The early script in index.html re-applies the choice on load.
 */
export function DeviceNotice() {
  const [open, setOpen] = useState(() => isPhone() && !read(SEEN_KEY));
  if (!open) return null;

  const dismiss = () => {
    write(SEEN_KEY, "1");
    setOpen(false);
  };

  const useDesktop = () => {
    write(SEEN_KEY, "1");
    write(VIEW_KEY, "desktop");
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-[200] grid place-items-center bg-black/60 p-5 backdrop-blur-sm" role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="device-notice-title"
        className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-2xl"
      >
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-accent">
          <Monitor size={22} aria-hidden="true" />
        </div>
        <h2 id="device-notice-title" className="mt-4 text-lg font-bold text-text">
          Best on a laptop or desktop
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          JavMotion shows code and animations side by side, so it feels best on a bigger screen. You can still
          continue here, or switch this page to the desktop layout.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={useDesktop}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-on-primary transition hover:brightness-110"
          >
            <Monitor size={16} aria-hidden="true" /> Switch to desktop site
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface-2 text-sm font-semibold text-text transition hover:shadow-glow"
          >
            <Smartphone size={16} aria-hidden="true" /> Continue on mobile
          </button>
        </div>
      </div>
    </div>
  );
}
