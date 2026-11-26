"use client";

import { useEffect } from "react";

/** Registers /sw.js once the app shell mounts. Renders nothing; a failed registration just means no offline or push. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
