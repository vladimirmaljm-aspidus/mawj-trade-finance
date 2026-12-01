// Aspidus DMCC — Service Worker
// Caches the app shell for offline use and installability.

const CACHE_VERSION = "aspidus-v6-cbi";
const APP_SHELL = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png?v=6",
  "/icons/icon-512.png?v=6",
  "/icons/apple-touch-icon.png?v=6",
  "/icons/cbi-logo-sm.png",
  "/icons/cbi-logo-full.png",
  "/icons/cbi-logo-white-sm.png",
  "/icons/cbi-logo-white.png",
  "/icons/cbi-symbol.png",
];

// Install: pre-cache the app shell.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

// Activate: clean up old caches.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Fetch strategy:
// - Navigation requests: network-first, fall back to cached "/" (offline shell).
// - Static assets / same-origin GET: stale-while-revalidate.
// - Cross-origin: go straight to network.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // App navigations -> network first, fallback to cached root.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put("/", copy));
          return response;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // Everything else same-origin -> stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
