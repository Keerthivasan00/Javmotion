import { useLayoutEffect } from "react";
import { Group, Panel, useDefaultLayout } from "react-resizable-panels";
import type { AnyLesson } from "../../lessons";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { useAutoplay, usePlayerShortcuts } from "../../hooks/usePlayerControls";
import { readString, writeString } from "../../lib/storage";
import { usePlayer } from "../../store/player";
import { useUI } from "../../store/ui";
import { AnimationPlaceholder } from "./AnimationPlaceholder";
import { CodeView } from "./CodeView";
import { ConceptPanel } from "./ConceptPanel";
import { LessonHeader } from "./LessonHeader";
import { PlayerDock } from "./PlayerDock";
import { ResizeHandle } from "./ResizeHandle";

/** localStorage wrapped in try/catch (blocked storage must never break the page). */
const safeStorage = { getItem: readString, setItem: writeString };

function JavaView({ lesson }: { lesson: AnyLesson }) {
  const line = usePlayer((s) => s.steps[s.index]?.line);
  return <CodeView title="Java code" lines={lesson.java} language="java" activeKey={line} copy className="h-full" />;
}

function PseudoView({ lesson }: { lesson: AnyLesson }) {
  const line = usePlayer((s) => s.steps[s.index]?.line);
  return (
    <CodeView title="Pseudocode" lines={lesson.pseudocode} language="pseudo" activeKey={line} lineNumbers={false} className="h-full" />
  );
}

function DesktopLayout({ lesson }: { lesson: AnyLesson }) {
  const main = useDefaultLayout({ id: "javmotion:lesson:main", storage: safeStorage });
  const right = useDefaultLayout({ id: "javmotion:lesson:right", storage: safeStorage });

  return (
    <div className="absolute inset-0 flex flex-col gap-3 p-3">
      <div className="min-h-0 flex-1">
        <Group
          orientation="horizontal"
          id="javmotion:lesson:main"
          defaultLayout={main.defaultLayout}
          onLayoutChanged={main.onLayoutChanged}
        >
          <Panel id="left" defaultSize="46%" minSize="28%">
            <div className="flex h-full min-h-0 flex-col gap-3 pr-2">
              <div className="max-h-[55%] shrink-0 space-y-3 overflow-y-auto pr-1">
                <LessonHeader lesson={lesson} />
                <ConceptPanel lesson={lesson} />
              </div>
              <div className="min-h-[140px] flex-1">
                <JavaView lesson={lesson} />
              </div>
            </div>
          </Panel>

          <ResizeHandle direction="col" label="Resize lesson and animation panels" />

          <Panel id="right" defaultSize="54%" minSize="30%">
            <div className="h-full pl-2">
              <Group
                orientation="vertical"
                id="javmotion:lesson:right"
                defaultLayout={right.defaultLayout}
                onLayoutChanged={right.onLayoutChanged}
              >
                <Panel id="animation" defaultSize="62%" minSize="30%">
                  <div className="h-full pb-2">
                    <AnimationPlaceholder />
                  </div>
                </Panel>

                <ResizeHandle direction="row" label="Resize animation and pseudocode panels" />

                <Panel id="pseudo" defaultSize="38%" minSize="15%">
                  <div className="h-full pt-2">
                    <PseudoView lesson={lesson} />
                  </div>
                </Panel>
              </Group>
            </div>
          </Panel>
        </Group>
      </div>
      <PlayerDock lesson={lesson} className="shrink-0" />
    </div>
  );
}

/** Mobile order (brief section 3): animation → player → concept → Java → pseudocode. */
function MobileLayout({ lesson }: { lesson: AnyLesson }) {
  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="h-64">
        <AnimationPlaceholder />
      </div>
      <PlayerDock lesson={lesson} />
      <LessonHeader lesson={lesson} />
      <ConceptPanel lesson={lesson} />
      <div className="h-80">
        <JavaView lesson={lesson} />
      </div>
      <div className="h-56">
        <PseudoView lesson={lesson} />
      </div>
    </div>
  );
}

export function LessonWorkspace({ lesson }: { lesson: AnyLesson }) {
  const isDesktop = useIsDesktop();
  const loaded = usePlayer((s) => s.lesson?.slug === lesson.slug);
  const atEnd = usePlayer((s) => s.steps.length > 0 && s.index === s.steps.length - 1);
  const markCompleted = useUI((s) => s.markCompleted);

  // Load before paint so the first frame already has steps.
  useLayoutEffect(() => {
    usePlayer.getState().load(lesson);
    return () => usePlayer.getState().pause();
  }, [lesson]);

  useAutoplay();
  usePlayerShortcuts();

  // Reaching the final step of a lesson counts as completing it.
  useLayoutEffect(() => {
    if (loaded && atEnd) markCompleted(lesson.slug);
  }, [loaded, atEnd, lesson.slug, markCompleted]);

  if (!loaded) return null;
  return isDesktop ? <DesktopLayout lesson={lesson} /> : <MobileLayout lesson={lesson} />;
}
