const OFFLINE_CACHE = "astrebar-offline-shell-v18";
const OFFLINE_ASSETS = [
  "/404.html",
  "/styles.css",
  "/i18n.js",
  "/notify.js",
  "/auth.js",
  "/router.js",
  "/app.js",
  "/logo.svg",
  "/favicon.ico",
  "/badges/army.webp",
  "/badges/navy.webp",
  "/badges/airforce.webp",
  "/badges/police.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(OFFLINE_CACHE)
      .then((cache) => cache.addAll(OFFLINE_ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== OFFLINE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function serveOfflineErrorPage(mode, statusCode) {
  const cached = await caches.match("/404.html");
  if (!cached) {
    return new Response("Site unavailable", { status: statusCode, headers: { "Content-Type": "text/plain" } });
  }
  const html = await cached.text();
  const patched = html.replace('data-error-page="true"', `data-error-page="true" data-error-mode="${mode}"`);
  return new Response(patched, {
    status: statusCode,
    headers: { "Content-Type": "text/html; charset=UTF-8" }
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Navigation requests: always network-first; fall back to cached 404/offline page ONLY when site is down or 5xx
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.status >= 500) {
            return serveOfflineErrorPage(String(res.status), res.status);
          }
          return res;
        })
        .catch(() => serveOfflineErrorPage("down", 404))
    );
    return;
  }

  // Static shell assets: network-first so updates are always fresh, fallback to cache ONLY if server is unreachable
  if (OFFLINE_ASSETS.includes(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(OFFLINE_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(request))
    );
  }
});
