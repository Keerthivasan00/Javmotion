import { memo, useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { Group, Panel, useDefaultLayout } from "react-resizable-panels";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { getNeighbors } from "../../data/topics";
import type { AnyLesson } from "../../lessons";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import { useAutoplay, usePlayerShortcuts } from "../../hooks/usePlayerControls";
import { readString, writeString } from "../../lib/storage";
import { usePlayer } from "../../store/player";
import { useUI } from "../../store/ui";
import { AnimationPanel } from "../anim/AnimationPanel";
import { CodeView } from "./CodeView";
import { ConceptPanel, StepBanner } from "./ConceptPanel";
import { LessonHeader } from "./LessonHeader";
import { PlayerDock } from "./PlayerDock";
import { ResizeHandle } from "./ResizeHandle";

/** localStorage wrapped in try/catch (blocked storage must never break the page). */
const safeStorage = { getItem: readString, setItem: writeString };

const JavaView = memo(function JavaView({ lesson, showStepBanner = false }: { lesson: AnyLesson; showStepBanner?: boolean }) {
  const line = usePlayer((s) => s.steps[s.index]?.line);
  return (
    <CodeView
      title="Java code"
      lines={lesson.java}
      language="java"
      activeKey={line}
      copy
      banner={showStepBanner ? <StepBanner /> : undefined}
      className="h-full"
    />
  );
});

const PseudoView = memo(function PseudoView({ lesson }: { lesson: AnyLesson }) {
  const line = usePlayer((s) => s.steps[s.index]?.line);
  return (
    <CodeView title="Pseudocode" lines={lesson.pseudocode} language="pseudo" activeKey={line} lineNumbers={false} className="h-full" />
  );
});

function LessonNav({ slug }: { slug: string }) {
  const { prev, next } = getNeighbors(slug);
  const atEnd = usePlayer((s) => s.steps.length > 0 && s.index === s.steps.length - 1);
  return (
    <nav aria-label="Lesson navigation" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-1.5">
      <div>
        {prev ? (
          <Link
            to={`/${prev.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted transition hover:text-text hover:shadow-glow"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Previous: {prev.title}</span>
          </Link>
        ) : (
          <span className="text-xs text-faint">First lesson</span>
        )}
      </div>
      {atEnd && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-done/45 bg-done/12 px-2.5 py-0.5 text-xs font-semibold text-done-text">
          <CheckCircle2 size={13} aria-hidden="true" /> Lesson completed
        </span>
      )}
      <div>
        {next ? (
          <Link
            to={`/${next.slug}`}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              atEnd
                ? "border-accent/60 bg-primary text-on-primary shadow-glow hover:brightness-110"
                : "border-border bg-surface-2 text-muted hover:text-text hover:shadow-glow"
            }`}
          >
            <span>Next: {next.title}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        ) : (
          <span className="text-xs font-medium text-done-text">All lessons finished!</span>
        )}
      </div>
    </nav>
  );
}

function DesktopLayout({ lesson }: { lesson: AnyLesson }) {
  const main = useDefaultLayout({ id: "javmotion:lesson:main:v2", storage: safeStorage });
  const left = useDefaultLayout({ id: "javmotion:lesson:left:v2", storage: safeStorage });

  return (
    <div className="absolute inset-0 p-3">
      <Group
        orientation="horizontal"
        id="javmotion:lesson:main:v2"
        defaultLayout={main.defaultLayout}
        onLayoutChanged={main.onLayoutChanged}
        className="h-full"
      >
        <Panel id="left" defaultSize="50%" minSize="30%">
          <div className="flex h-full min-h-0 flex-col gap-2 pr-2">
            <div className="max-h-[40%] shrink-0 overflow-y-auto">
              <LessonHeader lesson={lesson} compact />
            </div>
            <div className="min-h-0 flex-1">
              <Group
                orientation="vertical"
                id="javmotion:lesson:left:v2"
                defaultLayout={left.defaultLayout}
                onLayoutChanged={left.onLayoutChanged}
              >
                <Panel id="java" defaultSize="64%" minSize="25%">
                  <div className="h-full pb-1.5">
                    <JavaView lesson={lesson} showStepBanner />
                  </div>
                </Panel>

                <ResizeHandle direction="row" label="Resize Java code and pseudocode panels" />

                <Panel id="pseudo" defaultSize="36%" minSize="18%">
                  <div className="h-full pt-1.5">
                    <PseudoView lesson={lesson} />
                  </div>
                </Panel>
              </Group>
            </div>
          </div>
        </Panel>

        <ResizeHandle direction="col" label="Resize lesson and animation panels" />

        <Panel id="right" defaultSize="50%" minSize="30%">
          <div className="flex h-full min-h-0 flex-col gap-2 pl-2">
            <div className="min-h-0 flex-1">
              <AnimationPanel />
            </div>
            <PlayerDock lesson={lesson} className="shrink-0" />
            <div className="shrink-0">
              <LessonNav slug={lesson.slug} />
            </div>
          </div>
        </Panel>
      </Group>
    </div>
  );
}

/** Mobile order (brief section 3): animation → player → concept → Java → pseudocode. */
function MobileLayout({ lesson }: { lesson: AnyLesson }) {
  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="h-[34rem]">
        <AnimationPanel />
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
      <LessonNav slug={lesson.slug} />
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
