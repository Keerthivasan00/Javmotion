import { useLayoutEffect, useRef, useState } from "react";
import { MotionConfig } from "motion/react";
import { usePlayer } from "../../store/player";
import { ArrayView } from "./ArrayView";
import { BarsView } from "./BarsView";
import { GridView } from "./GridView";
import { IntervalsView } from "./IntervalsView";
import { LinkedListView } from "./LinkedListView";
import { QueueView } from "./QueueView";
import { StackView } from "./StackView";
import { TreeView } from "./TreeView";
import { HeapView } from "./HeapView";
import { HashTableView } from "./HashTableView";
import { CallStackView } from "./CallStackView";
import { GraphView } from "./GraphView";
import { BitsView } from "./BitsView";
import { MemoryView } from "./MemoryView";
import { RowsView } from "./RowsView";
import { ChangesLog, OutputConsole } from "./InfoPanels";
import { Legend } from "./Legend";
import { LoopTracker } from "./LoopTracker";
import { StageSpace } from "./stageSpace";
import { WatchPanel } from "./WatchPanel";

/** Picks the renderer that matches the lesson's visual kind. */
function Stage() {
  const kind = usePlayer((s) => s.steps[s.index]?.visual.kind);
  switch (kind) {
    case "array":
      return <ArrayView />;
    case "rows":
      return <RowsView />;
    case "grid":
      return <GridView />;
    case "bars":
      return <BarsView />;
    case "memory":
      return <MemoryView />;
    case "intervals":
      return <IntervalsView />;
    case "list":
      return <LinkedListView />;
    case "stack":
      return <StackView />;
    case "queue":
      return <QueueView />;
    case "tree":
      return <TreeView />;
    case "heap":
      return <HeapView />;
    case "hash":
      return <HashTableView />;
    case "calls":
      return <CallStackView />;
    case "graph":
      return <GraphView />;
    case "bits":
      return <BitsView />;
    default:
      return null;
  }
}

/** The whole animation area: loops and variables on top, the data structure, change log, console, legend. */
export function AnimationPanel() {
  const bodyRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState(0);

  // Tell the stage how much height it can use, so it shrinks its cells before the panel has to scroll.
  useLayoutEffect(() => {
    const body = bodyRef.current;
    const top = topRef.current;
    if (!body || !top) return;
    const measure = () => setSpace(Math.max(0, body.clientHeight - top.offsetHeight - 26));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(body);
    ro.observe(top);
    return () => ro.disconnect();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <section aria-label="Animation" className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-surface-2">
        <header className="flex h-8 shrink-0 items-center border-b border-border px-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-faint">Animation</h2>
        </header>
        <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex min-h-full flex-col gap-1.5 p-2">
            <div ref={topRef} className="flex flex-col gap-2">
              <LoopTracker />
              <WatchPanel />
            </div>
            <div className="flex min-w-0 w-full flex-1 items-center justify-center">
              <StageSpace.Provider value={space}>
                <Stage />
              </StageSpace.Provider>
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
