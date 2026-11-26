/* Engineeration service worker. Plain JavaScript, no build step, nothing precached.
 *
 * Caching rules mirror src/lib/pwa/cache-rules.ts (shouldHandle, isCacheable, isWarmable). The constants
 * below are checked against that module's by src/lib/pwa/cache-rules.test.ts: change both together.
 */
const CACHE_VERSION = "engineeration-v3";
const CACHE_PREFIX = "engineeration-";
const NEVER_CACHE = ["/api","/login"];
const CACHEABLE_PREFIXES = ["/_next/static/","/icons/"];
const MAX_ENTRIES = 60;
const MAX_WARM = 8;

// The offline page, in the app's voice and in Hebrew, right to left: Signal's mast with its arcs dark on black,
// one statement, one way back. Plain HTML with system fonts (the app's own fonts may not be cached).
const OFFLINE_HTML =
  '<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<meta name="theme-color" content="#000000"><meta name="robots" content="noindex,nofollow"><title>אין חיבור · Engineeration</title><style>' +
  "html{background:#000;color-scheme:dark}body{margin:0;min-height:100vh;min-height:100dvh;display:flex;background:#000;color:#F5F5F7;" +
  "font:17px/1.4 -apple-system,BlinkMacSystemFont,'SF Pro Text',system-ui,sans-serif;-webkit-font-smoothing:antialiased}" +
  "main{margin:auto;width:100%;max-width:430px;padding:max(env(safe-area-inset-top),32px) 24px 48px;box-sizing:border-box}" +
  "svg{display:block;width:150px;height:120px;margin:0 0 8px;margin-inline-start:-12px}" +
  "p.e{margin:0 0 14px;font-size:13px;font-weight:500;color:#86868B}p.e b{color:#F5F5F7;font-weight:500}" +
  "h1{margin:0;font-size:54px;line-height:1;font-weight:800;letter-spacing:-.02em}" +
  "p.t{margin:16px 0 32px;max-width:28ch;font-size:18px;color:#86868B}p.t b{color:#F5F5F7;font-weight:400}" +
  "a{display:inline-flex;align-items:center;height:54px;padding:0 26px;border-radius:999px;background:#F5F5F7;color:#000;font-weight:600;text-decoration:none;" +
  "box-shadow:0 10px 40px -8px rgba(255,214,10,.45)}a:focus-visible{outline:2px solid #F5F5F7;outline-offset:3px}" +
  '</style></head><body><main>' +
  '<svg viewBox="0 0 200 160" aria-hidden="true" fill="none" stroke="#3A3A3C" stroke-width="2" stroke-linecap="round">' +
  '<path d="M54 98L36 156M54 98l18 58M42 138h24"/><path d="M66 74a26 26 0 0 1 14 22M72 54a50 50 0 0 1 30 42M78 32a76 76 0 0 1 48 64M84 10a104 104 0 0 1 66 86"/>' +
  '<circle cx="54" cy="98" r="4" fill="#3A3A3C" stroke="none"/></svg>' +
  '<p class="e"><b>אין חיבור</b> · <bdi>Engineeration</bdi></p>' +
  "<h1>אין חיבור.</h1>" +
  "<p class=\"t\"><b>הדף הזה עוד לא שמור בטלפון.</b> פתחו אותו פעם אחת עם חיבור, והוא יחכה כאן בפעם הבאה.</p>" +
  '<a href="/">לנסות את היום</a></main></body></html>';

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
  const title = typeof data.title === "string" && data.title ? data.title : "החבילה של היום מוכנה";
  const body = typeof data.body === "string" ? data.body : "יש לך חומר חדש ללמוד";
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
