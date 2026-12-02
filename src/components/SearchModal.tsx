import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { CornerDownLeft, Search } from "lucide-react";
import { topics, type Topic } from "../data/topics";
import { useUI } from "../store/ui";
import { DifficultyBadge, SoonBadge } from "./Badges";

const rank = (t: Topic, q: string): number => {
  const title = t.title.toLowerCase();
  const slug = t.slug;
  if (title === q || slug === q) return 0;
  if (title.startsWith(q)) return 1;
  if (title.split(/\s+/).some((w) => w.startsWith(q))) return 2;
  if (title.includes(q) || slug.includes(q)) return 3;
  if (t.category.toLowerCase().includes(q)) return 4;
  return -1;
};

function Modal({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return topics;
    return topics
      .map((t) => ({ t, r: rank(t, q) }))
      .filter((x) => x.r >= 0)
      .sort((a, b) => a.r - b.r)
      .map((x) => x.t);
  }, [query]);

  useEffect(() => setIndex(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${index}"]`)?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const go = (t: Topic | undefined) => {
    if (!t) return;
    navigate(`/${t.slug}`);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[index]);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search topics">
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="relative w-full max-w-xl overflow-hidden rounded-xl border border-border bg-surface shadow-glow"
        initial={{ opacity: 0, y: -12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -12, scale: 0.98 }}
        transition={{ duration: 0.15 }}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search size={18} className="text-faint" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search topics… (e.g. binary, dijkstra, stack)"
            aria-label="Search topics"
            style={{ outline: "none", borderRadius: 0 }}
            className="h-12 flex-1 bg-transparent text-base text-text placeholder:text-faint"
          />
          <kbd className="rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-faint">Esc</kbd>
        </div>
        <ul ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">No topics match “{query}”.</li>}
          {results.map((t, i) => (
            <li key={t.slug} role="option" aria-selected={i === index} data-i={i}>
              <button
                onMouseMove={() => setIndex(i)}
                onClick={() => go(t)}
                style={{ outline: "none" }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                  i === index ? "bg-primary/20 text-text" : "text-muted"
                }`}
              >
                <span className="flex-1 truncate text-sm font-medium">{t.title}</span>
                <span className="hidden w-24 shrink-0 text-right text-xs text-faint sm:inline">{t.category}</span>
                <span className="flex w-20 shrink-0 justify-center">
                  <DifficultyBadge level={t.difficulty} />
                </span>
                {t.status === "soon" && <SoonBadge />}
                <span className="flex w-4 shrink-0 justify-center">
                  {i === index && <CornerDownLeft size={14} className="text-faint" />}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

export function SearchModal() {
  const { searchOpen, setSearch } = useUI();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch(!useUI.getState().searchOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearch]);

  return <AnimatePresence>{searchOpen && <Modal onClose={() => setSearch(false)} />}</AnimatePresence>;
}
