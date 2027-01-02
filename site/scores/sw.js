// Scores: offline support. Network first for the page, cache fallback.
const C = 'scores-v25';
const CORE = ['/scores/', '/scores/core.js?v=11', '/scores/manifest.webmanifest', '/scores/icon-192.png?v=2', '/scores/sans.woff2', '/scores/cond.woff2'];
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

// Alerts arrive empty. The phone then asks the server what they were, using a fingerprint of its own subscription.
self.addEventListener('push', e => e.waitUntil((async () => {
  let list = [];
  try {
    const s = await self.registration.pushManager.getSubscription(), h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s.endpoint)));
    list = (await (await fetch('/api/scores-push?inbox=' + [...h.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join(''), { cache: 'no-store' })).json()).alerts || [];
  } catch (err) {}
  const base = { icon: '/scores/icon-192.png?v=2', badge: '/scores/badge.png' };
  if (!list.length) return self.registration.showNotification('Scores', { ...base, body: 'Something is happening in one of your games.', tag: 'scores' });
  for (const a of list) await self.registration.showNotification(a.title, { ...base, body: a.body, tag: a.id });
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => {
  const w = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => c.url.includes('/scores/'));
  return w ? w.focus() : self.clients.openWindow('/scores/');
})()); });
