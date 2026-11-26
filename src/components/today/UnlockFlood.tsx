"use client";

import { useSyncExternalStore } from "react";

export const UNLOCK_KEY = "engineeration:unlocked";

const noSubscription = () => () => {};

function readUnlocked(): boolean {
  try {
    const at = Number(sessionStorage.getItem(UNLOCK_KEY));
    sessionStorage.removeItem(UNLOCK_KEY);
    return Number.isFinite(at) && at > 0 && Date.now() - at < 5000;
  } catch {
    return false;
  }
}

// Read once per arrival: the flag is consumed, and the answer forgotten after the flood has played,
// so coming back to Today later in the same session does not flood again.
let cached: boolean | null = null;
function snapshot(): boolean {
  if (cached === null) {
    cached = readUnlocked();
    if (cached) window.setTimeout(() => (cached = null), 1600);
  }
  return cached;
}

/**
 * Right after the passcode: the glow that sat behind the dots floods the screen and fades as Today
 * rises in. Shown once (the pad leaves a timestamp in sessionStorage). Pure decoration: a fixed,
 * untouchable layer animating transform and opacity, gone under reduced motion.
 */
export function UnlockFlood() {
  const show = useSyncExternalStore(noSubscription, snapshot, () => false);
  if (!show) return null;
  return (
    <div aria-hidden="true" className="unlock-flood pointer-events-none fixed inset-0 z-50 grid place-items-center overflow-hidden motion-reduce:hidden">
      <span className="block size-[60vmax] rounded-full bg-[radial-gradient(closest-side,rgb(255_236_160/0.5),rgb(255_214_10/0.18)_45%,transparent)]" />
    </div>
  );
}
