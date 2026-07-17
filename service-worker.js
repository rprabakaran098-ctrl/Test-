/* =========================================================================
   service-worker.js
   Caches the app shell (HTML/CSS/JS) so the tracker keeps working with no
   network connection. Audit data itself lives in IndexedDB, not the cache.
   ========================================================================= */

const CACHE_NAME = "remix-qa-tracker-v1";

const APP_SHELL = [
  "./index.html",
  "./dashboard.html",
  "./audit.html",
  "./history.html",
  "./analysis.html",
  "./reports.html",
  "./settings.html",
  "./about.html",
  "./css/style.css",
  "./js/app.js",
  "./js/database.js",
  "./js/chart.js",
  "./manifest.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Network-first for navigation, falling back to cache when offline.
// Cache-first for static assets (CSS/JS) for fast repeat loads.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const isNavigation = req.mode === "navigate";

  if (isNavigation) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(() => caches.match(req).then((res) => res || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          return res;
        })
        .catch(() => cached);
    })
  );
});
