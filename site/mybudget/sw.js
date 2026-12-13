// My Budget service worker. Pushes arrive empty; the reminder text was cached on this phone by the app.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let list = [];
    try { const r = await (await caches.open('mybudget-alerts')).match('/mybudget/alerts.json'); if (r) list = await r.json(); } catch (err) {}
    const now = Date.now(), due = list.filter(a => a.at <= now + 5 * 60e3 && a.at > now - 3 * 3600e3);
    const opts = a => ({ body: a.body, icon: '/mybudget/icon-192.png', badge: '/mybudget/icon-192.png', tag: a.id, data: { go: a.go } });
    if (!due.length) return self.registration.showNotification('My Budget', { body: 'You have a reminder.', icon: '/mybudget/icon-192.png', tag: 'mybudget' });
    // Same tag replaces instead of stacking, so a repeated push can't double up.
    for (const a of due) await self.registration.showNotification(a.title, opts(a));
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = '/mybudget/?do=' + encodeURIComponent((e.notification.data && e.notification.data.go) || 'home');
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = all.find(c => c.url.includes('/mybudget/'));
    if (open) { await open.focus(); return open.navigate(url); }
    return self.clients.openWindow(url);
  })());
});
