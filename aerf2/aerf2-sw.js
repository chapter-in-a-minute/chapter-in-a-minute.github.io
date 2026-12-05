'use strict';
const BUILD = 'aerf2-17';
const SHELL = 'aerf2-shell-' + BUILD;
const DATA = 'aerf2-data-' + BUILD;
const IMGS = 'aerf2-img';
const APPS = /^\/(katamares|occasions|bible-characters|chapter)\//;
const MAXCACHE = 1200000;
const NETWAIT = 2000;
const FILES = ['/aerf2/', '/aerf2/index.html', '/aerf2/app.webmanifest',
  '/aerf2/daily/', '/aerf2/occasions/', '/aerf2/bible/', '/aerf2/characters/men/', '/aerf2/characters/women/',
  '/aerf2/icon-192.png', '/aerf2/icon-180.png', '/aerf2/icon-512.png',
  '/entry.css',
  '/katamares/style.css', '/katamares/app.js', '/katamares/coptic.js', '/katamares/seasons.js', '/katamares/data/days.json',
  '/occasions/style.css', '/occasions/app.js', '/occasions/data/occ-lite.json',
  '/chapter/style.css', '/chapter/app.js', '/chapter/books-index.json', '/chapter/books.json',
  '/bible-characters/style.css', '/bible-characters/app.js', '/bible-characters/men/', '/bible-characters/women/',
  '/bible-characters/data/men-lite.json', '/bible-characters/data/women-lite.json',
  '/bible-characters/data/portraits.json', '/bible-characters/data/charbooks.json',
  '/icons/t-men.webp', '/icons/t-women.webp', '/icons/t-occasions.webp', '/aerf2/icons/t-occasions-aerf2.webp', '/aerf2/icons/t-studies-aerf.webp', '/icons/t-chapter.webp', '/icons/t-taamolat.webp',
  '/fonts/plex400.woff2', '/fonts/plex700.woff2'];

/* أي حاجة متخزنة في SHELL أو DATA — SHELL تبقى احتياطي حقيقي */
async function fromCaches(req) {
  for (const name of [DATA, SHELL]) {
    const c = await caches.open(name);
    const hit = (await c.match(req)) || (await c.match(req, { ignoreSearch: true }));
    if (hit) return hit;
  }
  return null;
}
/* جلب من الشبكة مع تحديث الكاش — بترجع null لو الشبكة وقعت */
async function fromNet(req) {
  try {
    const r = await fetch(req);
    if (r && r.ok) {
      const len = +(r.headers.get('content-length') || 0);
      if (!len || len < MAXCACHE) {
        try { const c = await caches.open(DATA); await c.put(req, r.clone()); } catch (err) { }
      }
    }
    return r;
  } catch (err) { return null; }
}

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => { })))));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('aerf2-shell-') || k.startsWith('aerf2-data-')) && k !== SHELL && k !== DATA) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    if (req.destination === 'image') {
      e.respondWith((async () => {
        const c = await caches.open(IMGS);
        const hit = await c.match(req);
        if (hit) return hit;
        try { const r = await fetch(req); if (r) { try { await c.put(req, r.clone()); } catch (err) { } } return r; }
        catch (err) { return Response.error(); }
      })());
    }
    return;
  }
  if (APPS.test(url.pathname)) {
    e.respondWith((async () => {
      const cached = await fromCaches(req);
      if (cached) {
        /* لو الشبكة ردت بسرعة نستخدم الجديد، ولو اتأخرت نستخدم المخزّن والتحديث يكمل في الخلفية */
        const net = fromNet(req);
        const fresh = await Promise.race([net, new Promise(res => setTimeout(() => res(null), NETWAIT))]);
        return (fresh && fresh.ok) ? fresh : cached;
      }
      const r = await fromNet(req);
      return r || Response.error();
    })());
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const key = new URL(req.url).pathname;
      try {
        const r = await fetch(req);
        if (r && r.ok) { try { await c.put(key, r.clone()); } catch (err) { } return r; }
        return (await fromCaches(req)) || r;
      } catch (err) {
        return (await fromCaches(req)) || (await c.match(key, { ignoreSearch: true })) || (await c.match('/aerf2/index.html')) || (await c.match('/aerf2/')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await fromCaches(req);
    if (hit) return hit;
    return (await fromNet(req)) || Response.error();
  })());
});
