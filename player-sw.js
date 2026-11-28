// Service Worker para Ronda 2.0 — Guía Móvil de Jugadores (network-first siempre fresco)
const CACHE_NAME = 'ronda-player-v6';
const ASSETS = [
  './player.html',
  './player-manifest.webmanifest',
  './src/styles/player/main.css',
  './src/presentation/player-pwa/main.js',
  './assets/icons/icon48.png',
  './assets/icons/icon128.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Always bypass browser HTTP cache when online so phones get GitHub Pages updates immediately
  event.respondWith(
    fetch(req, { cache: 'no-store' })
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
