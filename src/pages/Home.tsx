import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Braces, Gauge, ListOrdered, Play, Search } from "lucide-react";
import { categories, topics } from "../data/topics";
import { usePageMeta } from "../lib/meta";
import { useUI } from "../store/ui";

const FEATURES = [
  { icon: Braces, title: "Real Java code", text: "Every lesson is compilable Java 17 — not pseudo-code pretending to be Java." },
  { icon: ListOrdered, title: "One step per line", text: "We simulate the code exactly, so each executed line gets its own step, loop checks included." },
  { icon: Gauge, title: "See values change", text: "Watch variables, pointers, comparisons and swaps animate inside every loop iteration." },
];

export function HomePage() {
  usePageMeta();
  const setSearch = useUI((s) => s.setSearch);
  const first = topics[0];

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,var(--glow),transparent_65%)]" />
      <div className="relative mx-auto w-full max-w-5xl px-4 py-14 sm:py-20">
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="text-center">
          <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
            Data Structures & Algorithms in Java
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
            Watch Java code <span className="bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">come alive</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted">
            JavMotion runs real Java line by line and animates what every line does to your data — so DSA finally clicks.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={`/${first.slug}`}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-semibold text-on-primary shadow-glow transition hover:brightness-110"
            >
              <Play size={16} /> Start learning
            </Link>
            <button
              onClick={() => setSearch(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-5 py-2.5 font-medium text-muted transition hover:text-text hover:shadow-glow"
            >
              <Search size={16} /> Search topics
              <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-faint">Ctrl K</kbd>
            </button>
          </div>
        </motion.section>

        <section className="mt-16 grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.1 + i * 0.07 }}
              className="rounded-xl border border-border bg-surface p-5 transition hover:shadow-glow"
            >
              <div className="mb-3 grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-accent">
                <Icon size={20} />
              </div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </motion.div>
          ))}
        </section>

        <section className="mt-16">
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Everything we’ll cover</h2>
            <span className="text-sm text-muted">{topics.length} topics · {categories.length} categories</span>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <Link
                key={c.name}
                to={`/${c.topics[0].slug}`}
                className="group rounded-xl border border-border bg-surface p-4 transition hover:border-accent/50 hover:shadow-glow"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold group-hover:text-accent">{c.name}</h3>
                  <span className="font-mono text-xs text-faint">{c.topics.length}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-muted">{c.topics.map((t) => t.title).join(" · ")}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-xl border border-border bg-surface-2 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-faint">Animation legend</h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {[
              ["active", "var(--c-active)"],
              ["comparing", "var(--c-comparing)"],
              ["swapped / moved", "var(--c-moved)"],
              ["done", "var(--c-done)"],
              ["false / error", "var(--c-error)"],
              ["ruled out", "var(--c-ruled)"],
            ].map(([label, color]) => (
              <li key={label} className="flex items-center gap-2 text-muted">
                <span className="h-3 w-3 rounded-full" style={{ background: color }} />
                {label}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
