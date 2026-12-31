// Scores: offline support. Network first for the page, cache fallback.
const C = 'scores-v1';
const CORE = ['/scores/', '/scores/core.js?v=1', '/scores/manifest.webmanifest', '/scores/icon-192.png?v=1', '/scores/sans.woff2', '/scores/cond.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('scores-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const mine = u.pathname.startsWith('/scores/'), font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!mine && !font) return;
  e.respondWith((async () => {
    const cache = await caches.open(C);
    if (font) { const hit = await cache.match(req); if (hit) return hit; }
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return (await cache.match(req)) || (await cache.match('/scores/'));
    }
  })());
});
