import { BookOpen, CodeXml, FileText, Trophy, type LucideIcon } from "lucide-react";
import { getTopic, topics } from "./topics";

export interface Tab {
  label: string;
  to: string;
  soon: boolean;
  icon: LucideIcon;
}

export const TABS: Tab[] = [
  { label: "Learn", to: `/${topics[0].slug}`, soon: false, icon: BookOpen },
  { label: "Practice", to: "/practice", soon: true, icon: CodeXml },
  { label: "Cheatsheets", to: "/cheatsheets", soon: true, icon: FileText },
  { label: "Challenges", to: "/challenges", soon: true, icon: Trophy },
];

/**
 * "Learn" is active only on a topic page (e.g. /big-o) — not on the home page, a soon page or a 404.
 * Soon tabs are active only on their own page.
 */
export const isTabActive = (tab: Tab, pathname: string): boolean =>
  tab.soon ? pathname === tab.to : !!getTopic(pathname.replace(/^\//, ""));

export const soonMessage = (tab: Tab): string => `${tab.label} is coming soon.`;
