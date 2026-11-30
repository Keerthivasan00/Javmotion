/** Brief section 2: i #65B8FF, j #C4A5FF, low #34D399, high #FCD34D, mid #075FE8. */
const COLORS: Record<string, string> = {
  i: "var(--p-i)",
  j: "var(--p-j)",
  low: "var(--p-low)",
  high: "var(--p-high)",
  mid: "var(--p-mid)",
  min: "var(--p-min)",
  left: "var(--p-low)",
  right: "var(--p-high)",
  lo: "var(--p-low)",
  hi: "var(--p-high)",
  pivot: "var(--p-min)",
  x: "var(--p-i)",
  size: "var(--accent)",
  k: "var(--p-j)",
};

export const pointerColor = (name: string): string => COLORS[name] ?? "var(--accent)";

/** Stable stacking order when several tags share one cell. */
const ORDER = ["i", "j", "k", "x", "min", "pivot", "left", "lo", "low", "mid", "size", "right", "hi", "high"];
export const pointerRank = (name: string): number => {
  const k = ORDER.indexOf(name);
  return k === -1 ? ORDER.length : k;
};

/** Text colour that stays readable in both themes (pulled toward the theme text colour). */
export const pointerText = (name: string): string => `color-mix(in srgb, ${pointerColor(name)} 70%, var(--text))`;
