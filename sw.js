/* Lightweight offline PWA Service Worker for The Longbottom Chronicles */
const CACHE_NAME = "neville-shelf-v6";
const CORE_SHELL = [
  "./",
  "./index.html",
  "./books.json",
  "./manifest.webmanifest",
  "./css/main.css",
  "./assets/shelf-bg.jpg",
  "./assets/icon.svg",
  "./data/characters.json",
  "./data/spells.json",
  "./js/audio.js",
  "./js/shelf.js",
  "./js/quests.js",
  "./js/collab.js",
  "./js/spells.js",
  "./js/duel.js",
  "./js/passport.js",
  "./js/readalong-enhance.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  // Never intercept Range media requests (iOS Safari & Chromium <audio> safety)
  if (req.headers.has("range") || req.destination === "audio") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isDocOrData = req.mode === "navigate" || /\.(?:html|json|webmanifest)$/i.test(url.pathname);

  if (isDocOrData) {
    // Network-first so GitHub Pages updates appear immediately, falling back to cache offline
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  // Cache-first for static assets, images, and visited book pages
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
