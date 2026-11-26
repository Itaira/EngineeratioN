"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { he } from "@/i18n/he";
import { accentStyle } from "./sections";

type Tab = { href: string; label: string; icon: ReactNode; matches: (path: string) => boolean };

/**
 * The active tab's light: the same neutral white on every tab. The section hues belong to the
 * sections, so the bar never adds a second colour to the screen above it.
 */
const TAB_LIGHT = "var(--color-ink)";

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" className="size-[22px]" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

/**
 * Today also owns the screens it opens: lessons, Signal, Founder, the archive and settings. The list
 * runs in the page's direction, so Today sits at the right and the order reads right to left.
 */
const TABS: Tab[] = [
  {
    href: "/",
    label: he.tabs.today,
    icon: icon("M2.5 12c1.6-5.2 3.2-5.2 4.75 0s3.15 5.2 4.75 0 3.15-5.2 4.75 0 3.15 5.2 4.75 0"),
    matches: (p) => !["/map", "/quests", "/ideas"].some((b) => under(p, b)),
  },
  {
    href: "/map",
    label: he.tabs.map,
    icon: icon("M5 18.5l4.5-9 6 4 3.5-8.5M5 18.5h.01M9.5 9.5h.01M15.5 13.5h.01M19 5h.01"),
    matches: (p) => under(p, "/map"),
  },
  {
    href: "/quests",
    label: he.tabs.quests,
    icon: icon("M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"),
    matches: (p) => under(p, "/quests"),
  },
  {
    href: "/ideas",
    label: he.tabs.ideas,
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
    <>
      {/* From 1024px the bar floats as a pill over the page. Content scrolling under it sinks into the
          dark first (the bottom 96px fade to black), so the pill reads as resting on the stage rather than
          lying across a line of text. The page's bottom padding still lets everything scroll clear of it. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 z-[19] hidden h-24 bg-linear-to-t from-black to-transparent lg:block" />
    <nav
      aria-label={he.tabs.nav}
      className="fixed inset-x-0 bottom-0 z-20 bg-black/75 shadow-[inset_0_1px_0_rgb(255_255_255/0.07)] backdrop-blur-2xl backdrop-saturate-150 lg:inset-x-auto lg:bottom-6 lg:left-1/2 lg:-translate-x-1/2 lg:rounded-full lg:bg-[rgb(22_22_24/0.72)] lg:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),0_20px_60px_-20px_rgb(0_0_0/0.9)]"
    >
      <ul className="mx-auto flex max-w-[430px] px-2 pb-[env(safe-area-inset-bottom)] lg:max-w-none lg:gap-1 lg:px-2 lg:pb-0">
        {TABS.map((tab) => {
          const active = tab.matches(path);
          return (
            <li key={tab.href} className="flex-1 lg:flex-none">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                style={accentStyle(TAB_LIGHT)}
                className={`press relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors lg:h-14 lg:w-[112px] lg:flex-row lg:gap-2 lg:rounded-full lg:text-[13px] ${
                  active ? "text-ink" : "text-mute hover:text-ink"
                }`}
              >
                {active && (
                  <span aria-hidden="true" className="absolute top-1 size-9 rounded-full lg:top-auto lg:start-3 lg:size-10 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_22%,transparent),transparent)]" />
                )}
                <span className="relative">{tab.icon}</span>
                <span className="relative">{tab.label}</span>
                {active && <span aria-hidden="true" className="absolute bottom-1.5 size-1 rounded-full lg:bottom-1 bg-[var(--accent)] shadow-[0_0_8px_2px_var(--accent)]" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
    </>
  );
}
