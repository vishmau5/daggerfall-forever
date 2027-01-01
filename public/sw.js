// Daggerfall Ultimate Offline PWA Service Worker:
// Caches the app shell, WebGL2 JS/shader bundles, and data/grand-strategy/*.json
// so the standalone Android home-screen install runs cleanly 100% offline.

const CACHE_NAME = 'dff-grand-strategy-v1';

const PRECACHE_URLS = [
  './',
  './play/',
  './manifest.webmanifest',
  './data/grand-strategy/factions.json',
  './data/grand-strategy/houses.json',
  './data/grand-strategy/traits.json',
  './data/grand-strategy/guilds.json',
  './data/grand-strategy/tradeRoutes.json',
  './data/grand-strategy/dilemmas.json',
  './data/grand-strategy/buildings.json',
  './data/grand-strategy/innovations.json',
  './data/grand-strategy/artifacts.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first with background refresh for JS, shaders (.glsl/.vert/.frag), CSS, JSON, and icons
  const isStaticAsset = /\.(js|mjs|css|json|glsl|vert|frag|png|webp|svg|woff2|webmanifest)$/i.test(url.pathname);
  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetched = fetch(req).then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone));
          }
          return res;
        }).catch(() => cached);
        return cached || fetched;
      })
    );
    return;
  }

  // Network-first fallback to cache for navigation requests
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone));
      }
      return res;
    }).catch(() => caches.match(req))
  );
});
