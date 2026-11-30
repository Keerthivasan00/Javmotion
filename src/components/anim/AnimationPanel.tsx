import { MotionConfig } from "motion/react";
import { ArrayView } from "./ArrayView";
import { ChangesLog, OutputConsole } from "./InfoPanels";
import { Legend } from "./Legend";
import { LoopTracker } from "./LoopTracker";
import { WatchPanel } from "./WatchPanel";

/** The whole animation area: loops and variables on top, the data structure, change log, console, legend. */
export function AnimationPanel() {
  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="Animation" className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-surface-2">
        <header className="flex h-10 shrink-0 items-center border-b border-border px-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">Animation</h2>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col gap-2 p-2.5">
            <LoopTracker />
            <WatchPanel />
            <div className="flex flex-1 items-center justify-center">
              <ArrayView />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <ChangesLog />
              <OutputConsole />
            </div>
          </div>
        </div>
        <Legend />
      </section>
    </MotionConfig>
  );
}
