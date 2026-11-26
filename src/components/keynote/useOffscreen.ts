"use client";

import { useCallback, useRef } from "react";

/**
 * A callback ref that marks its element `data-offscreen="true"` while it is out of view, so the CSS
 * loops inside it (`.breathe`) pause off-screen. Without IntersectionObserver it does nothing.
 */
export function useOffscreen<T extends HTMLElement>() {
  const observer = useRef<IntersectionObserver | null>(null);
  return useCallback((el: T | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el || typeof IntersectionObserver === "undefined") return;
    observer.current = new IntersectionObserver(([entry]) => {
      el.dataset.offscreen = entry.isIntersecting ? "false" : "true";
    });
    observer.current.observe(el);
  }, []);
}
