"use client";

import { useState, useSyncExternalStore } from "react";
import { isIosSafari, isStandalone } from "@/lib/pwa/client";

const DISMISSED_KEY = "engineeration:install-hint-dismissed";

const noSubscription = () => () => {};

function readEligible(): boolean {
  try {
    if (localStorage.getItem(DISMISSED_KEY) === "1") return false;
  } catch {
    // storage blocked: just show the hint
  }
  return isIosSafari(navigator.userAgent, navigator.maxTouchPoints) && !isStandalone();
}

/**
 * Today only: on iOS Safari outside the installed app, one dismissible line about adding the app
 * to the Home Screen (iPhone notifications only work once it is). Dismissal is remembered in
 * localStorage. Renders nothing until the browser is known, so server and first client render match.
 */
export function InstallHint() {
  // useSyncExternalStore: the server snapshot is false, so hydration matches, then the browser is read.
  const eligible = useSyncExternalStore(noSubscription, readEligible, () => false);
  const [dismissed, setDismissed] = useState(false);
  const show = eligible && !dismissed;

  if (!show) return null;
  return (
    <div role="note" className="mb-1 flex items-center gap-3 rounded-2xl bg-white/[0.06] py-2 pr-2 pl-4 ring-1 ring-white/10">
      <p className="flex-1 text-sm text-ink/85">
        <span className="font-bold">Add to Home Screen:</span> tap Share, then Add to Home Screen, for the app and morning notifications.
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => {
          setDismissed(true);
          try {
            localStorage.setItem(DISMISSED_KEY, "1");
          } catch {
            // best effort
          }
        }}
        className="press grid size-11 shrink-0 place-items-center rounded-full text-ink/60 hover:bg-white/10 hover:text-ink"
      >
        <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </div>
  );
}
