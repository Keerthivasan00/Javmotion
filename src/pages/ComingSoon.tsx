import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, Dumbbell, FileText, Trophy, type LucideIcon } from "lucide-react";
import { usePageMeta } from "../lib/meta";

export interface SoonConfig {
  title: string;
  blurb: string;
  icon: LucideIcon;
  bullets: string[];
}

export const SOON_PAGES: Record<string, SoonConfig> = {
  practice: {
    title: "Practice",
    blurb: "Solve problems on the topics you just learned, with the same step-by-step Java animation to check your thinking.",
    icon: Dumbbell,
    bullets: ["Curated problems per topic", "Predict-the-output drills", "Instant trace feedback"],
  },
  challenges: {
    title: "Challenges",
    blurb: "Timed and themed challenges to push your DSA skills from comfortable to interview-ready.",
    icon: Trophy,
    bullets: ["Weekly challenge sets", "Progressive difficulty", "Track your streak"],
  },
  cheatsheets: {
    title: "Cheatsheets",
    blurb: "Compact Java DSA references: complexities, templates, and the patterns that show up again and again.",
    icon: FileText,
    bullets: ["Big-O at a glance", "Copy-ready Java templates", "Pattern-by-pattern recap"],
  },
};

export function ComingSoonPage({ id }: { id: keyof typeof SOON_PAGES }) {
  const cfg = SOON_PAGES[id];
  usePageMeta(`${cfg.title} — JavMotion`, cfg.blurb);
  const Icon = cfg.icon;
  return (
    <div className="relative grid min-h-full place-items-center px-4 py-16">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,var(--glow),transparent_60%)]" />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative w-full max-w-lg rounded-xl border border-border bg-surface p-8 text-center shadow-glow"
      >
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-xl border border-border bg-primary/15 text-accent">
          <Icon size={26} />
        </div>
        <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent">
          Coming soon
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">{cfg.title}</h1>
        <p className="mt-3 text-muted">{cfg.blurb}</p>
        <ul className="mx-auto mt-6 max-w-xs space-y-2 text-left text-sm text-muted">
          {cfg.bullets.map((b) => (
            <li key={b} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              {b}
            </li>
          ))}
        </ul>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary transition hover:brightness-110 hover:shadow-glow"
        >
          <ArrowLeft size={16} /> Back to Coding
        </Link>
      </motion.div>
    </div>
  );
}

