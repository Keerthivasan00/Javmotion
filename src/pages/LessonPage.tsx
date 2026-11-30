import { Link, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Hammer, Search } from "lucide-react";
import { getNeighbors, getTopic } from "../data/topics";
import { useUI } from "../store/ui";
import { DifficultyBadge } from "../components/Badges";
import { getLesson } from "../lessons";
import { LessonWorkspace } from "../components/lesson/LessonWorkspace";
import { NotFoundPage } from "./NotFound";

export function LessonPage() {
  const { slug } = useParams();
  const topic = getTopic(slug);
  const setSearch = useUI((s) => s.setSearch);

  if (!topic) return <NotFoundPage />;
  const lesson = getLesson(topic.slug);
  if (lesson) return <LessonWorkspace lesson={lesson} />;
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
          {["Real Java 17 code", "Step-by-step animation", "Plain-English pseudocode"].map((f) => (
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
