// Opens the app without internet, and shows notifications while it is closed.
const CACHE = 'zinda-1';
const FILES = ['/', '/style.css', '/app.js', '/i18n.js', '/lines.js', '/manifest.webmanifest', '/icons/192.png', '/icons/badge.png',
  '/fonts/onest-latin-wght-normal.woff2', '/fonts/gulzar-arabic-400-normal.woff2', '/fonts/noto-sans-arabic-arabic-wght-normal.woff2'];

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^zinda-\d/.test(k) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

// Newest from the internet first, the saved copy when there is none.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const key = e.request.mode === 'navigate' ? '/' : url.pathname;
  if (!FILES.includes(key)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (key.startsWith('/fonts/')) { const hit = await cache.match(key); if (hit) return hit; }
    try {
      const res = await fetch(e.request);
      if (res.ok) e.waitUntil(cache.put(key, res.clone()));
      return res;
    } catch (err) {
      const hit = await cache.match(key);
      if (hit) return hit;
      throw err;
    }
  })());
});

const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
const key = async () => (await (await caches.open('zinda-key')).match('/key'))?.text();

self.addEventListener('push', e => e.waitUntil((async () => {
  let n;
  try { n = e.data.json(); } catch { n = { title: 'Zinda Ho?', body: '', url: '/', kind: 'text' }; }
  for (const c of await windows()) c.postMessage({ refresh: true });
  const urgent = ['late', 'missed', 'astray', 'arrive'].includes(n.kind);
  await self.registration.showNotification(n.title, {
    body: n.body, tag: n.tag, renotify: !!n.tag, lang: n.lang === 'roman' ? 'ur-Latn' : n.lang, dir: n.dir,
    icon: '/icons/192.png', badge: '/icons/badge.png', data: { url: n.url }, actions: n.actions || [],
    requireInteraction: urgent,
    // Each feeling has its own buzz: a heartbeat for "thinking of you", long pulses for an alert.
    vibrate: n.kind === 'yaad' ? [60, 90, 60, 420, 60, 90, 60] : urgent ? [400, 150, 400, 150, 400] : [80, 60, 80]
  });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    if (e.action === 'tap') {
      try {
        const res = await fetch('/api/tap', { method: 'POST', headers: { authorization: 'Bearer ' + await key() } });
        if (res.ok) { for (const c of await windows()) c.postMessage({ refresh: true }); return; }
      } catch {}
      // It didn't go through, so open the app instead of pretending it did.
    }
    const url = e.notification.data?.url || '/', [open] = await windows();
    if (open) { open.postMessage({ go: url.slice(url.indexOf('#')) }); return open.focus(); }
    return self.clients.openWindow(url);
  })());
});

self.addEventListener('pushsubscriptionchange', e => e.waitUntil((async () => {
  const token = await key();
  if (!token) return;
  const raw = (await (await fetch('/api/key')).json()).key;
  const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
  await fetch('/api/push', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify({ sub: sub.toJSON() }) });
})()));
