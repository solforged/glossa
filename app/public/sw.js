// Lightweight offline-first Service Worker for the Glossa shell.
// Caches shell assets (HTML/JS/CSS/WASM/fonts) and falls back to cached catalog.json when offline.
// Binary packs (.db / .db.zst / .pack.zst) bypass HTTP caching because they are stored persistently in OPFS.
// Production builds stamp a content-hashed CACHE_NAME and PRECACHE_URLS (vite.app.config.ts).
const CACHE_NAME = "classics-reader-shell-dev";
const PRECACHE_URLS = [];

const offlineResponse = () => new Response("Offline", { status: 503, statusText: "Service Unavailable" });

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => (PRECACHE_URLS.length ? cache.addAll(PRECACHE_URLS) : undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Let binary pack downloads stream straight from network without filling CacheStorage.
  if (url.pathname.endsWith(".db") || url.pathname.endsWith(".zst")) return;

  // Network-first for catalog.json and navigation HTML so updates land cleanly while staying offline-capable.
  if (url.pathname.endsWith("catalog.json") || req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit ?? (req.mode === "navigate" ? caches.match("./") : undefined)).then((hit) => hit ?? offlineResponse())),
    );
    return;
  }

  // Cache-first for Vite content-hashed assets (JS chunks, CSS, sqlite3.wasm, fonts).
  // These filenames embed content hashes and never mutate in place.
  if (url.pathname.includes("/assets/")) {
    event.respondWith(
      caches.match(req).then((cached) => cached ?? fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => offlineResponse())),
    );
    return;
  }

  // Stale-while-revalidate for unhashed static shell assets (manifest, icons, etc.).
  event.respondWith(
    caches.match(req).then((cached) => {
      const fresh = fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached ?? offlineResponse());
      return cached ?? fresh;
    }),
  );
});
