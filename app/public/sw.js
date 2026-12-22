// Lightweight offline-first Service Worker for the Glossa shell.
// Caches shell assets (HTML/JS/CSS/WASM/fonts) and falls back to cached catalog.json when offline.
// Binary packs (.db / .db.zst / .pack.zst) bypass HTTP caching because they are stored persistently in OPFS.
// Production builds stamp a content-hashed CACHE_NAME and PRECACHE_URLS (vite.app.config.ts).
const CACHE_NAME = "glossa-shell-dev";
// Content-hashed lazy assets (script fonts, manuscript plates) live in a stable cache so pack-warmed
// assets survive shell updates and remain available when opening a freshly downloaded pack offline.
const ASSETS_CACHE = "glossa-assets-v1";
const PRECACHE_URLS = [];

const offlineResponse = () => new Response("Offline", { status: 503, statusText: "Service Unavailable" });

// Refuse Cloudflare Pages SPA fallback HTML for non-HTML requests so missing assets never poison CacheStorage
// or overwrite a cached catalog.json / manifest.webmanifest.
function isCacheableResponse(url, res) {
  if (!res.ok) return false;
  const expectsHtml = url.pathname.endsWith("/") || url.pathname.endsWith(".html");
  const contentType = (res.headers.get("content-type") || "").toLowerCase();
  return expectsHtml || !contentType.includes("text/html");
}

function putCache(event, cacheName, req, url, res) {
  if (!isCacheableResponse(url, res)) return;
  const copy = res.clone();
  event.waitUntil(
    caches.open(cacheName)
      .then((cache) => cache.put(req, copy))
      .catch(() => {}),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => (PRECACHE_URLS.length ? cache.addAll(PRECACHE_URLS) : undefined))
      .then(() => {
        // Activate immediately on first install; on updates, wait so open tabs keep their hashed chunks.
        if (!self.registration.active) return self.skipWaiting();
      }),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith("glossa-shell-") && k !== CACHE_NAME).map((k) => caches.delete(k)),
      ))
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
  // Account and sync responses are per learner and must be current; Pages Functions serve them from the site root.
  if (url.pathname.startsWith("/api/")) return;

  // Network-first for catalog.json, manifest.webmanifest, and navigation HTML so updates land cleanly while staying offline-capable.
  // Navigation HTML is never written back: after an interrupted deploy it would name chunks that are not cached, and
  // the app could not start offline. The precached copy always matches the precached chunks.
  if (url.pathname.endsWith("catalog.json") || url.pathname.endsWith("manifest.webmanifest") || req.mode === "navigate") {
    const fromShell = async () => {
      const shell = await caches.open(CACHE_NAME);
      const hit = await shell.match(req) ?? (req.mode === "navigate" ? await shell.match("./") : undefined);
      // Pages redirects *.html URLs, so their precached copies are marked redirected, which a navigation refuses.
      return hit?.redirected ? new Response(hit.body, hit) : hit;
    };
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (req.mode !== "navigate") putCache(event, CACHE_NAME, req, url, res);
          else if (res.status >= 500) return await fromShell() ?? res;
          return res;
        })
        .catch(async () => await fromShell() ?? offlineResponse()),
    );
    return;
  }

  // Cache-first for Vite content-hashed assets (JS chunks, CSS, sqlite3.wasm, fonts, manuscript plates).
  // These filenames embed content hashes and never mutate in place.
  if (url.pathname.includes("/assets/")) {
    event.respondWith(
      caches.match(req, { cacheName: CACHE_NAME })
        .then((hit) => hit ?? caches.match(req, { cacheName: ASSETS_CACHE }))
        .then((cached) => cached ?? fetch(req).then((res) => {
        putCache(event, ASSETS_CACHE, req, url, res);
        return res;
      }).catch(() => offlineResponse())),
    );
    return;
  }

  // Stale-while-revalidate for unhashed static shell assets (icons, etc.).
  event.respondWith(
    caches.match(req, { cacheName: CACHE_NAME }).then((cached) => {
      const fresh = fetch(req).then((res) => {
        putCache(event, CACHE_NAME, req, url, res);
        return res;
      }).catch(() => cached ?? offlineResponse());
      if (cached) event.waitUntil(fresh);
      return cached ?? fresh;
    }),
  );
});
