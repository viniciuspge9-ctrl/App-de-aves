/* App de Aves — service worker (PWA com servidor) */
const CACHE = 'app-de-aves-v3'; // v3: correção da sincronização/publicação (v2 engolia erros e escondia registros locais)
const SHELL = [
  './',
  './index.html',
  './app.js',
  './species.json',
  './manifest.json',
  './icons/icon.svg'
];
const TILE_CACHE = 'app-de-aves-tiles-v1';
const MAX_TILES = 150;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()) // 1ª visita offline: instala mesmo assim
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== TILE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function trimTiles() {
  const cache = await caches.open(TILE_CACHE);
  const keys = await cache.keys();
  if (keys.length > MAX_TILES) {
    await Promise.all(keys.slice(0, keys.length - MAX_TILES).map((k) => cache.delete(k)));
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Nominatim (busca de lugar / geocodificação reversa): sempre rede, nunca cache.
  if (url.hostname.includes('nominatim.openstreetmap.org')) return;

  // Tiles do mapa: cache-first, com limite de entradas.
  if (url.hostname.includes('tile.openstreetmap.org')) {
    event.respondWith(
      caches.open(TILE_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res && res.ok) { cache.put(req, res.clone()); trimTiles(); }
          return res;
        } catch (e) { return hit || Response.error(); }
      })
    );
    return;
  }

  // CDN do Leaflet e do Supabase JS: stale-while-revalidate.
  if (url.hostname.includes('unpkg.com') || url.hostname.includes('cdn.jsdelivr.net')) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        const net = fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  // Arquivos do próprio app: cache-first, com atualização em segundo plano.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const hit = await cache.match(req, { ignoreSearch: true });
        const net = fetch(req).then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
