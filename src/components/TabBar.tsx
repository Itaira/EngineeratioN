"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { accentStyle } from "./sections";

type Tab = { href: string; label: string; accent: string; icon: ReactNode; matches: (path: string) => boolean };

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

/** Today also owns the screens it opens: lessons, Signal, Founder, the archive and settings. */
const TABS: Tab[] = [
  {
    href: "/",
    label: "Today",
    accent: "var(--color-spark)",
    icon: icon("M13 2.5L4.5 13.5h6.5L10 21.5l8.5-11h-6.5z"),
    matches: (p) => !["/map", "/quests", "/ideas"].some((b) => under(p, b)),
  },
  {
    href: "/map",
    label: "Map",
    accent: "var(--color-wider)",
    icon: icon("M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20"),
    matches: (p) => under(p, "/map"),
  },
  {
    href: "/quests",
    label: "Quests",
    accent: "var(--color-levelup)",
    icon: icon("M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"),
    matches: (p) => under(p, "/quests"),
  },
  {
    href: "/ideas",
    label: "Ideas",
    accent: "var(--color-founder)",
    icon: icon("M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"),
    matches: (p) => under(p, "/ideas"),
  },
];

/** A lesson plays full screen with its own close button, so it hides the bar. */
const hidesTabBar = (path: string) => path.startsWith("/lesson/");

/** The fixed four-tab bar. It sits above the home indicator through the bottom safe-area inset. */
export function TabBar() {
  const path = usePathname();
  if (hidesTabBar(path)) return null;
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-white/[0.06] bg-bg/80 backdrop-blur-xl">
      <ul className="mx-auto flex max-w-[430px] px-2 pb-[env(safe-area-inset-bottom)]">
        {TABS.map((tab) => {
          const active = tab.matches(path);
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                style={accentStyle(tab.accent)}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors active:scale-95 ${
                  active ? "accent-text" : "text-ink/45 hover:text-ink/80"
                }`}
              >
                {active && (
                  <span aria-hidden="true" className="accent-solid absolute top-0 h-[3px] w-8 rounded-b-full" />
                )}
                {tab.icon}
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
