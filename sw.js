/* Lightweight offline PWA Service Worker for The Longbottom Chronicles */
const CACHE_NAME = "neville-shelf-v16";
const OFFLINE_BOOK_CACHE = "neville-offline-books-v1";
const CORE_SHELL = [
  "./",
  "./index.html",
  "./books.json",
  "./manifest.webmanifest",
  "./css/main.css",
  "./assets/shelf-bg.jpg",
  "./assets/icon.svg",
  "./assets/avatars/finn.jpg",
  "./assets/avatars/duncan.jpg",
  "./assets/avatars/poorva.jpg",
  "./assets/avatars/matt.jpg",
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
      .then((cache) => Promise.all(
        CORE_SHELL.map((u) => cache.add(new Request(u, { cache: "reload" })).catch(() => {}))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== OFFLINE_BOOK_CACHE)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/* Serve cached book MP3s with proper 206 Partial Content Range support (iOS Safari safe) */
async function respondWithCachedAudio(req) {
  const bookCache = await caches.open(OFFLINE_BOOK_CACHE);
  const cached = await bookCache.match(req.url, { ignoreSearch: true });
  if (!cached) {
    return fetch(req);
  }
  const rangeHeader = req.headers.get("range");
  if (!rangeHeader) {
    return cached;
  }
  const buf = await cached.arrayBuffer();
  const total = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/i.exec(rangeHeader);
  if (!m) {
    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Content-Length": String(total)
      }
    });
  }
  const start = m[1] === "" ? 0 : Math.min(parseInt(m[1], 10), Math.max(0, total - 1));
  const end = m[2] === "" ? Math.max(0, total - 1) : Math.min(parseInt(m[2], 10), Math.max(0, total - 1));
  if (start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${total}` }
    });
  }
  const chunk = buf.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "audio/mpeg",
      "Accept-Ranges": "bytes",
      "Content-Range": `bytes ${start}-${end}/${total}`,
      "Content-Length": String(chunk.byteLength)
    }
  });
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Offline-saved book MP3s: serve from OFFLINE_BOOK_CACHE with 206 Range support;
  // otherwise leave Range/audio requests untouched for native streaming.
  if (req.headers.has("range") || req.destination === "audio") {
    if (/\/books\/book-0\d\/audio\/.+\.mp3$/i.test(url.pathname)) {
      event.respondWith(respondWithCachedAudio(req));
    }
    return;
  }

  const isDocOrData = req.mode === "navigate" || /\.(?:html|json|webmanifest|js|css)$/i.test(url.pathname);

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
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  // Cache-first for static assets, images, and offline-saved book pages
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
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
