/** Browser-side helpers for the installable app. Call these from effects and handlers only. */
import type { Drop } from "@/lib/content/schema";
import { CACHE_PREFIX } from "./cache-rules";

/** Safari on an iPhone or iPad (iPadOS 13+ reports itself as a Mac with a touch screen). Other iOS browsers are not it. */
export function isIosSafari(userAgent: string, maxTouchPoints: number): boolean {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return ios && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent);
}

/** True when launched from the home screen. */
export function isStandalone(): boolean {
  const iosFlag = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosFlag || (typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches);
}

export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** Log out: forget every saved page, both directly and through the worker. Never throws. */
export async function clearOfflineCaches(): Promise<void> {
  try {
    if (typeof navigator !== "undefined") navigator.serviceWorker?.controller?.postMessage({ type: "clear-caches" });
    if (typeof caches === "undefined") return;
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX)).map((n) => caches.delete(n)));
  } catch {
    // Best effort: the worker's own message handler is the second line.
  }
}

/** The pages of a drop's sections that built, in Today's order. A teardown has its lesson as well as its page. */
export function todaysPageUrls(drop: Drop): string[] {
  const { date } = drop;
  const urls: string[] = [];
  if (drop.spark.status === "ok") urls.push(`/lesson/${date}/spark`);
  if (drop.wider.status === "ok") urls.push(`/lesson/${date}/wider`);
  if (drop.signal.status === "ok") urls.push(`/signal/${date}`);
  if (drop.founder.status === "ok") {
    urls.push(`/founder/${date}`);
    if (drop.founder.data.kind === "teardown") urls.push(`/lesson/${date}/founder`);
  }
  return urls;
}

const warmedDates = new Set<string>();

/**
 * Asks the service worker to save today's pages so they open offline. Online only, at most once
 * per date per page load. Never throws: without a worker nothing is saved.
 */
export async function warmTodaysPages(date: string, urls: string[]): Promise<void> {
  try {
    if (urls.length === 0 || warmedDates.has(date)) return;
    if (typeof navigator === "undefined" || !navigator.onLine || !navigator.serviceWorker) return;
    warmedDates.add(date);
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({ type: "warm", urls });
  } catch {
    // Best effort.
  }
}
