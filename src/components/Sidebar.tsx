import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, X } from "lucide-react";
import { categories, getTopic } from "../data/topics";
import { TABS, isTabActive } from "../data/tabs";
import { useUI } from "../store/ui";
import { SoonBadge } from "./Badges";
import { Logo } from "./Logo";

function TopicList({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { collapsed, completed, toggleGroup } = useUI();
  const activeSlug = pathname.slice(1);
  const activeCategory = useMemo(() => getTopic(activeSlug)?.category, [activeSlug]);

  // Make sure the group holding the active topic is open.
  useEffect(() => {
    if (activeCategory && useUI.getState().collapsed[activeCategory]) toggleGroup(activeCategory, true);
  }, [activeCategory, toggleGroup]);

  return (
    <nav aria-label="Topics" className="flex-1 overflow-y-auto px-2 pb-6">
      {categories.map((cat) => {
        const open = !collapsed[cat.name];
        const done = cat.topics.filter((t) => completed.includes(t.slug)).length;
        const panelId = `grp-${cat.slug}`;
        return (
          <section key={cat.name} className="mt-1">
            <button
              onClick={() => toggleGroup(cat.name)}
              aria-expanded={open}
              aria-controls={panelId}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[11px] font-semibold uppercase tracking-wider text-faint transition hover:bg-surface hover:text-muted"
            >
              <ChevronDown size={14} className={`transition-transform ${open ? "" : "-rotate-90"}`} />
              <span className="flex-1">{cat.name}</span>
              <span className="font-mono text-[11px] normal-case tracking-normal">
                {done}/{cat.topics.length}
              </span>
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <motion.ul
                  id={panelId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden"
                >
                  {cat.topics.map((t) => {
                    const active = t.slug === activeSlug;
                    const isDone = completed.includes(t.slug);
                    return (
                      <li key={t.slug}>
                        <Link
                          to={`/${t.slug}`}
                          onClick={onNavigate}
                          aria-current={active ? "page" : undefined}
                          className={`group ml-3 flex items-center gap-2 rounded-lg border-l-2 px-3 py-1.5 text-sm transition ${
                            active
                              ? "border-accent bg-primary/15 font-medium text-text shadow-glow"
                              : "border-border text-muted hover:border-accent/60 hover:bg-surface hover:text-text"
                          }`}
                        >
                          <span className="flex-1 truncate">{t.title}</span>
                          {isDone && <Check size={14} className="text-done" aria-label="Completed" />}
                          {t.status === "soon" && <SoonBadge />}
                        </Link>
                      </li>
                    );
                  })}
                </motion.ul>
              )}
            </AnimatePresence>
          </section>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  const { sidebarOpen, drawerOpen, setDrawer } = useUI();
  const { pathname } = useLocation();

  // Close the drawer whenever the route changes.
  useEffect(() => setDrawer(false), [pathname, setDrawer]);

  // Esc closes the drawer.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, setDrawer]);

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label="Sidebar"
        className={`hidden shrink-0 flex-col border-r border-border bg-bg-deep transition-[width] duration-200 md:flex ${
          sidebarOpen ? "w-72" : "w-0 overflow-hidden border-r-0"
        }`}
      >
        <div className="flex w-72 flex-1 flex-col overflow-hidden pt-2">
          <TopicList />
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Topics menu">
            <motion.div
              className="absolute inset-0 bg-black/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.div
              className="absolute inset-y-0 left-0 flex w-[85%] max-w-80 flex-col border-r border-border bg-bg-deep shadow-glow"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.22 }}
            >
              <div className="flex h-14 items-center justify-between px-4">
                <Logo />
                <button
                  onClick={() => setDrawer(false)}
                  aria-label="Close menu"
                  className="grid h-9 w-9 place-items-center rounded-lg border border-border text-muted hover:text-text"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 px-3 pb-2">
                {TABS.map((t) => {
                  const on = isTabActive(t, pathname);
                  return (
                    <Link
                      key={t.label}
                      to={t.to}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                        on ? "bg-primary/15 text-accent" : "bg-surface text-muted"
                      }`}
                    >
                      {t.label}
                      {t.soon && <span className="ml-1 text-faint">· soon</span>}
                    </Link>
                  );
                })}
              </div>
              <TopicList onNavigate={() => setDrawer(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
