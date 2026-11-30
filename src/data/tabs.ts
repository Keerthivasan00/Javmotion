export interface Tab {
  label: string;
  to: string;
  soon: boolean;
}

export const TABS: Tab[] = [
  { label: "Coding", to: "/", soon: false },
  { label: "Practice", to: "/practice", soon: true },
  { label: "Challenges", to: "/challenges", soon: true },
  { label: "Cheatsheets", to: "/cheatsheets", soon: true },
];

const SOON_PATHS = new Set(TABS.filter((t) => t.soon).map((t) => t.to));

/** "Coding" owns the home page and every lesson page. */
export const isTabActive = (tab: Tab, pathname: string): boolean =>
  tab.soon ? pathname === tab.to : !SOON_PATHS.has(pathname);
