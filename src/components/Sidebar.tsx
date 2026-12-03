import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, ChevronRight, X } from "lucide-react";
import { categories, getTopic, topics } from "../data/topics";
import { TABS, isTabActive, soonMessage } from "../data/tabs";
import { useUI } from "../store/ui";
import { SoonBadge } from "./Badges";
import { Logo } from "./Logo";
import { DrawerAuthor } from "./SocialLinks";

let savedScrollTop = 0;

function TopicList({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const { collapsed, completed, toggleGroup } = useUI();
  const activeSlug = pathname.slice(1);
  const activeCategory = useMemo(() => getTopic(activeSlug)?.category, [activeSlug]);
  const navRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (navRef.current && savedScrollTop > 0) navRef.current.scrollTop = savedScrollTop;
  }, []);

  // Make sure the group holding the active topic is open.
  useEffect(() => {
    if (activeCategory && useUI.getState().collapsed[activeCategory]) toggleGroup(activeCategory, true);
  }, [activeCategory, toggleGroup]);

  const total = topics.length;
  const completedCount = useMemo(() => topics.filter((t) => completed.includes(t.slug)).length, [completed]);
  const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  return (
    <nav
      ref={navRef}
      onScroll={(e) => {
        savedScrollTop = e.currentTarget.scrollTop;
      }}
      aria-label="Topics"
      className="flex-1 overflow-y-auto px-2 pb-6"
    >
      <div className="mx-1 mb-2 rounded-lg border border-border bg-surface px-3 py-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider text-faint">Progress</span>
          <span className="font-mono font-semibold text-text">
            {completedCount}/{total} ({pct}%)
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Overall lesson progress"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
        >
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>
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
                          {isDone && <Check size={14} className="text-done-text" aria-label="Completed" />}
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
  const { sidebarOpen, drawerOpen, setDrawer, showToast } = useUI();
  const { pathname } = useLocation();
  const [hovered, setHovered] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);

  const openHover = () => {
    if (closeTimer.current !== undefined) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = undefined;
    }
    setHovered(true);
  };

  const scheduleClose = () => {
    if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setHovered(false), 140);
  };

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  // Close the drawer/hover overlay whenever the route changes.
  useEffect(() => {
    setDrawer(false);
    setHovered(false);
  }, [pathname, setDrawer]);

  // Esc closes the drawer or hover sidebar.
  useEffect(() => {
    if (!drawerOpen && !hovered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawer(false);
        setHovered(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, hovered, setDrawer]);

  return (
    <>
      {/* Desktop pinned sidebar */}
      {sidebarOpen && (
        <aside aria-label="Sidebar" className="hidden w-72 shrink-0 flex-col border-r border-border bg-bg-deep md:flex">
          <div className="flex w-72 flex-1 flex-col overflow-hidden pt-2">
            <TopicList />
          </div>
        </aside>
      )}

      {/* Desktop hover-only left-edge trigger + floating overlay sidebar */}
      {!sidebarOpen && (
        <>
          <div
            onMouseEnter={openHover}
            aria-hidden="true"
            className="group fixed bottom-0 left-0 top-14 z-30 hidden w-3.5 cursor-pointer items-center justify-center md:flex"
          >
            <span className="flex h-12 w-2 items-center justify-center rounded-r-md border border-l-0 border-border bg-surface/90 text-faint shadow-glow transition group-hover:w-3 group-hover:border-accent/60 group-hover:text-accent">
              <ChevronRight size={10} />
            </span>
          </div>
          <AnimatePresence>
            {hovered && (
              <motion.aside
                aria-label="Sidebar"
                onMouseEnter={openHover}
                onMouseLeave={scheduleClose}
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "tween", duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                className="absolute inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-border bg-bg-deep/95 pt-2 shadow-glow backdrop-blur md:flex"
              >
                <TopicList onNavigate={() => setHovered(false)} />
              </motion.aside>
            )}
          </AnimatePresence>
        </>
      )}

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
                  const Icon = t.icon;
                  const cls = `flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                    on ? "bg-primary text-on-primary" : "bg-surface text-muted"
                  }`;
                  const body = (
                    <>
                      <Icon size={14} />
                      {t.label}
                    </>
                  );
                  return t.soon && !on ? (
                    <button key={t.label} type="button" className={cls} onClick={() => showToast(soonMessage(t))}>
                      {body}
                    </button>
                  ) : (
                    <Link key={t.label} to={t.to} className={cls}>
                      {body}
                    </Link>
                  );
                })}
              </div>
              <TopicList onNavigate={() => setDrawer(false)} />
              <DrawerAuthor />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
