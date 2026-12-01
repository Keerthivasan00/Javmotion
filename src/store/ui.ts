import { create } from "zustand";
import { readJSON, writeJSON } from "../lib/storage";

const COLLAPSED_KEY = "javmotion:collapsed-groups";
const SIDEBAR_KEY = "javmotion:sidebar-pinned";
const DONE_KEY = "javmotion:completed";

interface UIState {
  /** Desktop: sidebar expanded or hidden. */
  sidebarOpen: boolean;
  /** Mobile drawer. */
  drawerOpen: boolean;
  searchOpen: boolean;
  collapsed: Record<string, boolean>;
  completed: string[];
  /** Short notice pill under the navbar; `id` changes on every call so repeats re-animate. */
  toast: { id: number; text: string } | null;
  showToast: (text: string) => void;
  hideToast: () => void;
  toggleSidebar: () => void;
  setDrawer: (v: boolean) => void;
  setSearch: (v: boolean) => void;
  toggleGroup: (name: string, forceOpen?: boolean) => void;
  toggleCompleted: (slug: string) => void;
  markCompleted: (slug: string) => void;
}

export const useUI = create<UIState>((set, get) => ({
  sidebarOpen: readJSON<boolean>(SIDEBAR_KEY, false),
  drawerOpen: false,
  searchOpen: false,
  collapsed: readJSON<Record<string, boolean>>(COLLAPSED_KEY, {}),
  completed: readJSON<string[]>(DONE_KEY, []),
  toast: null,

  showToast: (text) => set((s) => ({ toast: { id: (s.toast?.id ?? 0) + 1, text } })),
  hideToast: () => set({ toast: null }),

  toggleSidebar: () => {
    const v = !get().sidebarOpen;
    writeJSON(SIDEBAR_KEY, v);
    set({ sidebarOpen: v });
  },
  setDrawer: (v) => set({ drawerOpen: v }),
  setSearch: (v) => set({ searchOpen: v }),
  toggleGroup: (name, forceOpen) => {
    const cur = get().collapsed;
    const next = { ...cur, [name]: forceOpen === true ? false : !cur[name] };
    writeJSON(COLLAPSED_KEY, next);
    set({ collapsed: next });
  },
  toggleCompleted: (slug) => {
    const cur = get().completed;
    const next = cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug];
    writeJSON(DONE_KEY, next);
    set({ completed: next });
  },
  markCompleted: (slug) => {
    const cur = get().completed;
    if (cur.includes(slug)) return;
    const next = [...cur, slug];
    writeJSON(DONE_KEY, next);
    set({ completed: next });
  },
}));
