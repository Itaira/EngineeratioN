/**
 * The service worker's caching decisions, as pure functions so they can be tested.
 * `public/sw.js` is plain JavaScript with no build step and mirrors these rules by hand; the
 * constants below are asserted against its text in cache-rules.test.ts so the two cannot drift.
 */

/** Bump to retire every older cache: `activate` deletes caches that start with CACHE_PREFIX but are not this one. */
export const CACHE_VERSION = "engineeration-v3";
export const CACHE_PREFIX = "engineeration-";
/** Paths (and everything under them) the worker never touches. */
export const NEVER_CACHE = ["/api", "/login"] as const;
/** Besides navigations, only these are cached. */
export const CACHEABLE_PREFIXES = ["/_next/static/", "/icons/"] as const;
/** Entries kept in the cache; the oldest are dropped first. */
export const MAX_ENTRIES = 60;
/** At most this many pages per `warm` message. */
export const MAX_WARM = 8;

type RequestLike = { method: string; url: string; mode?: string };
type ResponseLike = { status: number; type: string; redirected: boolean; url: string };

const underPath = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);
const isNeverCached = (pathname: string) => NEVER_CACHE.some((p) => underPath(pathname, p));

/** Same-origin GET navigations and static assets, never /api or /login. */
export function shouldHandle(request: RequestLike, origin: string): boolean {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (url.origin !== origin) return false;
  if (isNeverCached(url.pathname)) return false;
  return request.mode === "navigate" || CACHEABLE_PREFIXES.some((p) => url.pathname.startsWith(p));
}

/** A plain 200 from this origin that was not redirected (a redirect to /login must never be stored under the page's URL). */
export function isCacheable(response: ResponseLike): boolean {
  if (response.status !== 200 || response.type !== "basic" || response.redirected) return false;
  return !isNeverCached(new URL(response.url).pathname);
}

/** A path Today may ask the worker to warm: same-origin ("/x", not "//host/x"), never /api or /login. */
export function isWarmable(path: unknown, origin: string): boolean {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) return false;
  const url = new URL(path, origin);
  return url.origin === origin && !isNeverCached(url.pathname);
}
