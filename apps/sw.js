/* تطبيقاتي — service worker: يخزّن الصفحة وأيقونات التطبيقات للعمل بدون إنترنت */
const CACHE = 'apps-shell-v5';
const SHELL = ["/apps/", "/apps/index.html", "/apps/manifest.webmanifest", "/apps/icon-192.png", "/apps/icon-512.png", "/apps/apple-touch-icon.png"];
const ICONS = ["/aerf2/icons/3-aerf2-icon-192.png", "/aerf2/icons/aerf2-icon-192-v3.png", "/ayat/icons/icon-192.png", "/icons/characters.png", "/icons/hub-192.png", "/icons/t-chapter.webp", "/icons/t-kapsula.webp", "/icons/t-men.webp", "/icons/t-occasions.webp", "/icons/t-psychopathy.webp", "/icons/t-taamolat.webp", "/icons/t-women.webp", "/kapsulat/icon-192.png", "/part4/icons/icon-192.png"];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const u of SHELL) { try { await c.add(new Request(u, {cache:'reload'})); } catch (err) {} }
    for (const u of ICONS) { try { await c.add(new Request(u, {cache:'reload'})); } catch (err) {} }
    self.skipWaiting();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('apps-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        const c = await caches.open(CACHE);
        c.put('/apps/', r.clone()).catch(() => {});
        return r;
      } catch (err) {
        return (await caches.match('/apps/')) || (await caches.match('/apps/index.html')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req, {ignoreSearch: true});
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && r.ok && (url.pathname.startsWith('/apps/') || url.pathname.startsWith('/icons/'))) {
        const c = await caches.open(CACHE); c.put(req, r.clone()).catch(() => {});
      }
      return r;
    } catch (err) {
      return Response.error();
    }
  })());
});
