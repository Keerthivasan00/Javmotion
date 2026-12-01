import { Link, useLocation } from "react-router-dom";
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun } from "lucide-react";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";
import { useTheme } from "../store/theme";
import { useUI } from "../store/ui";
import { TABS, isTabActive, soonMessage } from "../data/tabs";

const iconBtn =
  "grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-surface text-muted transition hover:text-text hover:shadow-glow";

const tabBase =
  "flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function Navbar() {
  const { theme, toggle } = useTheme();
  const { sidebarOpen, toggleSidebar, setDrawer, setSearch, showToast } = useUI();
  const { pathname } = useLocation();

  return (
    <header className="z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-bg-deep/90 px-3 backdrop-blur md:gap-3 md:px-4">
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

      <nav aria-label="Primary" className="hidden flex-1 items-center justify-center gap-1 md:flex">
        {TABS.map((t) => {
          const on = isTabActive(t, pathname);
          const Icon = t.icon;
          const cls = `${tabBase} ${
            on ? "bg-primary text-on-primary shadow-md shadow-primary/30" : "text-muted hover:bg-surface hover:text-text"
          }`;
          const body = (
            <>
              <Icon size={18} />
              <span className="hidden lg:inline">{t.label}</span>
            </>
          );
          return t.soon && !on ? (
            <button key={t.label} type="button" className={cls} onClick={() => showToast(soonMessage(t))} title={t.label}>
              {body}
            </button>
          ) : (
            <Link key={t.label} to={t.to} aria-current={on ? "page" : undefined} className={cls} title={t.label}>
              {body}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex items-center gap-2 md:ml-0">
        <button
          onClick={() => setSearch(true)}
          className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-sm text-muted transition hover:text-text hover:shadow-glow xl:min-w-64"
          aria-label="Search topics (Ctrl+K)"
        >
          <Search size={17} />
          <span className="hidden xl:inline">Search topics…</span>
          <kbd className="ml-auto hidden rounded-md border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-faint xl:inline">
            Ctrl K
          </kbd>
        </button>
        <button className={iconBtn} onClick={toggle} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <SocialLinks />
      </div>
    </header>
  );
}
