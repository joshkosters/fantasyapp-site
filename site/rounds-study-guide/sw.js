// Rounds: offline support. Network first for the page, cache fallback.
const C = 'rounds-v2';
const CORE = ['', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'systems.js', 'data.js', 'top.js', 'extras.js', 'app.js', 'pdf.js', 'fonts.js', 'jspdf.umd.min.js'].map(f => '/rounds-study-guide/' + f);
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('rounds-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  const mine = u.pathname.startsWith('/rounds-study-guide/'), font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!mine && !font) return;
  e.respondWith((async () => {
    const cache = await caches.open(C);
    if (font) { const hit = await cache.match(req); if (hit) return hit; }
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return (await cache.match(req)) || (await cache.match('/rounds-study-guide/'));
    }
  })());
});
