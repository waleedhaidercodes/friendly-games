// Offline cache: network first, falling back to the cache, so the games work without a connection once loaded.
const CACHE = 'friendly-games-v3';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'js/main.js', 'js/engine.js', 'js/assets.js', 'js/assets-manifest.js',
  'js/games/fliprunner.js', 'js/games/stickit.js', 'js/games/brickhop.js', 'js/games/quickdraw.js', 'js/games/ringout.js', 'js/games/trails.js'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) =>
  Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request)));
});
