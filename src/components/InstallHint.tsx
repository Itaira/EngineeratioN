"use client";

import { useState, useSyncExternalStore } from "react";
import { isIosSafari, isStandalone } from "@/lib/pwa/client";
import { IconClose, IconShare } from "./keynote/icons";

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
    <div role="note" className="flex items-center gap-3 py-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.07)]">
      <IconShare className="size-5 shrink-0 text-spark" />
      <p className="flex-1 text-[14px] leading-snug text-mute">
        <span className="text-ink">Add to Home Screen:</span> tap Share, then Add to Home Screen, for the app and morning notifications.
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
        className="press -mr-3 grid size-11 shrink-0 place-items-center rounded-full text-mute hover:text-ink"
      >
        <IconClose className="size-4" strokeWidth={1.8} />
      </button>
    </div>
  );
}
