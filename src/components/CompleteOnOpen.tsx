"use client";

import { useEffect } from "react";

/**
 * Renders nothing. Calls `complete` once after the page is shown in the browser, so a prefetch of
 * the page (which only renders it on the server) never marks the section done.
 */
export function CompleteOnOpen({ complete }: { complete: () => Promise<unknown> }) {
  useEffect(() => {
    complete().catch(() => {});
    // Once per mount. `complete` is a bound Server Action and changes identity on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
