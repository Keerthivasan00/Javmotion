import { create } from "zustand";
import { readString, writeString } from "../lib/storage";

export type Theme = "dark" | "light";
const KEY = "javmotion:theme";

const initial = (): Theme => (readString(KEY) === "light" ? "light" : "dark");

const apply = (t: Theme) => document.documentElement.setAttribute("data-theme", t);

interface ThemeState {
  theme: Theme;
  toggle: () => void;
}

export const useTheme = create<ThemeState>((set, get) => {
  const t = initial();
  apply(t);
  return {
    theme: t,
    toggle: () => {
      const next: Theme = get().theme === "dark" ? "light" : "dark";
      apply(next);
      writeString(KEY, next);
      set({ theme: next });
    },
  };
});
