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
  head: "var(--p-low)",
  tail: "var(--p-high)",
  prev: "var(--p-j)",
  curr: "var(--p-i)",
  next: "var(--p-min)",
  slow: "var(--p-low)",
  fast: "var(--p-high)",
  l1: "var(--p-i)",
  l2: "var(--p-j)",
  front: "var(--p-low)",
  rear: "var(--p-high)",
  top: "var(--p-i)",
  back: "var(--p-high)",
  lru: "var(--c-error)",
  root: "var(--p-low)",
  n: "var(--p-i)",
  node: "var(--p-i)",
  cur: "var(--p-i)",
  p: "var(--p-j)",
  q: "var(--p-min)",
  s: "var(--p-min)",
  parent: "var(--p-j)",
  succ: "var(--p-min)",
  l: "var(--p-low)",
  r: "var(--p-high)",
  y: "var(--p-j)",
  t2: "var(--p-min)",
  probe: "var(--p-j)",
  b: "var(--p-j)",
  u: "var(--p-i)",
  v: "var(--p-j)",
  w: "var(--p-min)",
  src: "var(--p-low)",
  dest: "var(--p-high)",
  start: "var(--p-low)",
  bit: "var(--p-i)",
};

export const pointerColor = (name: string): string => COLORS[name] ?? "var(--accent)";

/** Stable stacking order when several tags share one cell. */
const ORDER = ["head", "slow", "l1", "i", "j", "k", "x", "min", "pivot", "left", "lo", "low", "front", "prev", "curr", "next", "mid", "size", "top", "right", "hi", "high", "fast", "l2", "tail", "rear", "back", "lru"];
export const pointerRank = (name: string): number => {
  const k = ORDER.indexOf(name);
  return k === -1 ? ORDER.length : k;
};

/** Text colour that stays readable in both themes (pulled toward the theme text colour). */
export const pointerText = (name: string): string => `color-mix(in srgb, ${pointerColor(name)} 70%, var(--text))`;
