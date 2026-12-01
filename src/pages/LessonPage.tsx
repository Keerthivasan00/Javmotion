import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Hammer, Search } from "lucide-react";
import { getNeighbors, getTopic, type Topic } from "../data/topics";
import { usePageMeta } from "../lib/meta";
import { useUI } from "../store/ui";
import { DifficultyBadge } from "../components/Badges";
import { hasLesson, loadLesson, type AnyLesson } from "../lessons";
import type { LessonWorkspace as LessonWorkspaceType } from "../components/lesson/LessonWorkspace";
import { NotFoundPage } from "./NotFound";

type Workspace = typeof LessonWorkspaceType;
type Loaded = { slug: string; lesson?: AnyLesson; Workspace?: Workspace; error?: string };

/**
 * The workspace (renderers, prism, panels) is its own chunk, so the home page doesn't pay for it.
 * Cached once loaded; a failed load is dropped so "Try again" re-fetches.
 */
let workspaceChunk: Promise<Workspace> | undefined;
const loadWorkspace = (): Promise<Workspace> => {
  if (!workspaceChunk) {
    workspaceChunk = import("../components/lesson/LessonWorkspace").then((m) => m.LessonWorkspace);
    workspaceChunk.catch(() => (workspaceChunk = undefined));
  }
  return workspaceChunk;
};

/** Lazy-loads a lesson module (one chunk per lesson) and exposes loading / error state. */
function LazyLesson({ topic }: { topic: Topic }) {
  const { slug } = topic;
  const [state, setState] = useState<Loaded>();
  const [attempt, setAttempt] = useState(0);
  const loaded = state?.slug === slug ? state.lesson : undefined;
  usePageMeta(
    `${loaded?.title ?? topic.title} in Java — JavMotion`,
    loaded?.intro ?? `Interactive step-by-step Java animation for ${topic.title} (${topic.category}).`,
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadLesson(slug), loadWorkspace()]).then(
      ([lesson, Workspace]) => !cancelled && setState({ slug, lesson, Workspace }),
      (e: unknown) => !cancelled && setState({ slug, error: e instanceof Error ? e.message : "Could not load this lesson." }),
    );
    return () => {
      cancelled = true;
    };
  }, [slug, attempt]);

  if (state?.slug === slug && state.lesson && state.Workspace)
    return <state.Workspace key={slug} lesson={state.lesson} />;
  if (state?.slug === slug && state.error)
    return (
      <div role="alert" className="grid h-full place-items-center p-6 text-center">
        <div>
          <p className="font-semibold">This lesson could not be loaded.</p>
          <p className="mt-1 text-sm text-muted">{state.error}</p>
          <button
            onClick={() => {
              setState(undefined);
              setAttempt((a) => a + 1);
            }}
            className="mt-3 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary hover:brightness-110"
          >
            Try again
          </button>
        </div>
      </div>
    );
  return (
    <div className="grid h-full place-items-center text-sm text-muted" role="status">
      Loading lesson…
    </div>
  );
}

export function LessonPage() {
  const { slug } = useParams();
  const topic = getTopic(slug);
  const setSearch = useUI((s) => s.setSearch);

  if (!topic) return <NotFoundPage />;
  if (hasLesson(topic.slug)) return <LazyLesson topic={topic} />;
  const { prev, next } = getNeighbors(topic.slug);

  return (
    <div className="relative mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--glow),transparent_60%)]" />
      <motion.div
        key={topic.slug}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative rounded-xl border border-border bg-surface p-6 shadow-glow sm:p-8"
      >
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>{topic.category}</span>
          <span className="text-faint">/</span>
          <DifficultyBadge level={topic.difficulty} />
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{topic.title}</h1>

        <div className="mt-6 flex items-start gap-4 rounded-xl border border-border bg-surface-2 p-4">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/15 text-accent">
            <Hammer size={20} />
          </div>
          <div>
            <p className="font-semibold">This lesson is being built</p>
            <p className="mt-1 text-sm text-muted">
              Soon you’ll watch real Java code for <strong className="text-text">{topic.title}</strong> run line by line,
              with every variable, comparison and swap animated.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {["Real Java 21 code", "Step-by-step animation", "Plain-English pseudocode"].map((f) => (
            <div key={f} className="rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-muted">
              {f}
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {prev && (
              <Link
                to={`/${prev.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted transition hover:text-text hover:shadow-glow"
              >
                <ArrowLeft size={16} /> {prev.title}
              </Link>
            )}
            {next && (
              <Link
                to={`/${next.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted transition hover:text-text hover:shadow-glow"
              >
                {next.title} <ArrowRight size={16} />
              </Link>
            )}
          </div>
          <button
            onClick={() => setSearch(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-on-primary transition hover:brightness-110"
          >
            <Search size={16} /> Find another topic
          </button>
        </div>
      </motion.div>
    </div>
  );
}
