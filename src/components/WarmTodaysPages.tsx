"use client";

import { useEffect } from "react";
import { warmTodaysPages } from "@/lib/pwa/client";

/** Renders nothing. Once Today is on screen online, asks the service worker to save today's pages for offline reading. */
export function WarmTodaysPages({ date, urls }: { date: string; urls: string[] }) {
  const key = urls.join("\n");
  useEffect(() => {
    void warmTodaysPages(date, key ? key.split("\n") : []);
  }, [date, key]);
  return null;
}
