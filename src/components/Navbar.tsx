import { Link, useLocation } from "react-router-dom";
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun } from "lucide-react";
import { Logo } from "./Logo";
import { useTheme } from "../store/theme";
import { useUI } from "../store/ui";
import { TABS, isTabActive } from "../data/tabs";

const iconBtn =
  "grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface text-muted transition hover:text-text hover:shadow-glow";

export function Navbar() {
  const { theme, toggle } = useTheme();
  const { sidebarOpen, toggleSidebar, setDrawer, setSearch } = useUI();
  const { pathname } = useLocation();

  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-bg-deep/90 px-3 backdrop-blur md:gap-4 md:px-4">
      {/* mobile: open drawer */}
      <button className={`${iconBtn} md:hidden`} onClick={() => setDrawer(true)} aria-label="Open topics menu">
        <Menu size={18} />
      </button>
      {/* desktop: pin/unpin sidebar (otherwise reveals on left-edge hover) */}
      <button
        className={`${iconBtn} hidden md:grid`}
        onClick={toggleSidebar}
        aria-label={sidebarOpen ? "Unpin sidebar" : "Pin sidebar"}
        title={sidebarOpen ? "Unpin sidebar" : "Pin sidebar (or hover left edge)"}
        aria-pressed={sidebarOpen}
      >
        {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
      </button>

      <Logo />

      <nav aria-label="Primary" className="ml-2 hidden items-center gap-1 md:flex">
        {TABS.map((t) => {
          const on = isTabActive(t, pathname);
          return (
            <Link
              key={t.label}
              to={t.to}
              aria-current={on ? "page" : undefined}
              className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                on ? "bg-primary/15 text-accent shadow-glow" : "text-muted hover:bg-surface hover:text-text"
              }`}
            >
              {t.label}
              {t.soon && (
                <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-faint">
                  Coming soon
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => setSearch(true)}
          className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-sm text-muted transition hover:text-text hover:shadow-glow md:min-w-56"
          aria-label="Search topics (Ctrl+K)"
        >
          <Search size={16} />
          <span className="hidden md:inline">Search topics…</span>
          <kbd className="ml-auto hidden rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-faint md:inline">
            Ctrl K
          </kbd>
        </button>
        <button className={iconBtn} onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
}
