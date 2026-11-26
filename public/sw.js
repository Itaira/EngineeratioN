/* Engineeration service worker. Plain JavaScript, no build step, nothing precached.
 *
 * Caching rules mirror src/lib/pwa/cache-rules.ts (shouldHandle, isCacheable, isWarmable). The constants
 * below are checked against that module's by src/lib/pwa/cache-rules.test.ts: change both together.
 */
const CACHE_VERSION = "engineeration-v1";
const CACHE_PREFIX = "engineeration-";
const NEVER_CACHE = ["/api","/login"];
const CACHEABLE_PREFIXES = ["/_next/static/","/icons/"];
const MAX_ENTRIES = 60;
const MAX_WARM = 8;

const OFFLINE_HTML =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  "<title>Offline · Engineeration</title><style>" +
  "body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0B0F1A;color:#F4F6FB;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px}" +
  "h1{font-size:24px;margin:0 0 8px}p{margin:0 0 20px;opacity:.7}a{display:inline-block;background:#FFD60A;color:#0B0F1A;font-weight:700;padding:12px 24px;border-radius:999px;text-decoration:none}" +
  '</style></head><body><main><h1>You\'re offline</h1><p>This page isn\'t saved on your phone yet. Open it once with a connection and it will be here next time.</p><a href="/">Try Today</a></main></body></html>';

function underPath(pathname, base) {
  return pathname === base || pathname.startsWith(base + "/");
}

function shouldHandle(request) {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (NEVER_CACHE.some((p) => underPath(url.pathname, p))) return false;
  return request.mode === "navigate" || CACHEABLE_PREFIXES.some((p) => url.pathname.startsWith(p));
}

function isCacheable(response) {
  if (response.status !== 200 || response.type !== "basic" || response.redirected) return false;
  return !NEVER_CACHE.some((p) => underPath(new URL(response.url).pathname, p));
}

// A same-origin path ("/x", not "//host/x") outside /api and /login: what Today may ask the worker to save.
function isWarmable(path) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) return false;
  const url = new URL(path, self.location.origin);
  return url.origin === self.location.origin && !NEVER_CACHE.some((p) => underPath(url.pathname, p));
}

async function store(request, response) {
  const cache = await caches.open(CACHE_VERSION);
  await cache.delete(request); // so a refreshed entry counts as the newest
  await cache.put(request, response);
  const keys = await cache.keys(); // oldest first
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)).map((k) => cache.delete(k)));
}

async function networkFirst(event) {
  const request = event.request;
  try {
    const response = await fetch(request);
    if (isCacheable(response)) event.waitUntil(store(request, response.clone()).catch(() => {}));
    return response;
  } catch {
    const cached = await caches.match(request, { ignoreVary: true });
    if (cached) return cached;
    if (request.mode === "navigate") {
      return new Response(OFFLINE_HTML, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    return Response.error();
  }
}

// Today asks for today's lesson pages so they open offline even if he never visited them.
// Each is fetched like a navigation with the session cookie and stored under the same rules.
async function warm(paths) {
  const list = Array.isArray(paths) ? paths.filter(isWarmable).slice(0, MAX_WARM) : [];
  await Promise.all(
    list.map(async (path) => {
      const url = new URL(path, self.location.origin).href;
      try {
        const response = await fetch(url, { credentials: "same-origin" });
        if (isCacheable(response)) await store(url, response);
      } catch {
        // Skipped; Today asks again on its next load.
      }
    }),
  );
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX) && n !== CACHE_VERSION).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  if (!shouldHandle(event.request)) return;
  event.respondWith(networkFirst(event));
});

// Log out: the page asks the worker to forget every saved page. Today: save today's pages.
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "clear-caches") {
    event.waitUntil(caches.keys().then((names) => Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX)).map((n) => caches.delete(n)))));
  }
  if (event.data && event.data.type === "warm") {
    event.waitUntil(warm(event.data.urls));
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = typeof data.title === "string" && data.title ? data.title : "Today's drop is ready";
  const body = typeof data.body === "string" ? data.body : "Your daily drop is here";
  const url = typeof data.url === "string" && data.url.startsWith("/") && !data.url.startsWith("//") ? data.url : "/";
  event.waitUntil(
    self.registration.showNotification(title, { body, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: "daily-drop", data: { url } }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((c) => new URL(c.url).origin === self.location.origin);
      if (open) {
        await open.focus();
        if ("navigate" in open) await open.navigate(url).catch(() => {});
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
