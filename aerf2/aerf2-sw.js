'use strict';
const BUILD = 'aerf2-16';
const SHELL = 'aerf2-shell-' + BUILD;
const DATA = 'aerf2-data-' + BUILD;
const IMGS = 'aerf2-img';
const FILES = ['/aerf2/', '/aerf2/index.html', '/aerf2/app.webmanifest',
  '/aerf2/daily/', '/aerf2/occasions/', '/aerf2/bible/', '/aerf2/characters/men/', '/aerf2/characters/women/',
  '/aerf2/icon-192.png', '/aerf2/icon-180.png', '/aerf2/icon-512.png',
  '/entry.css',
  '/katamares/style.css', '/katamares/app.js', '/katamares/coptic.js', '/katamares/seasons.js',
  '/occasions/style.css', '/occasions/app.js', '/occasions/data/occ-lite.json',
  '/chapter/style.css', '/chapter/app.js', '/chapter/books-index.json',
  '/bible-characters/style.css', '/bible-characters/app.js',
  '/icons/t-men.webp', '/icons/t-women.webp', '/icons/t-occasions.webp', '/aerf2/icons/t-occasions-aerf2.webp', '/aerf2/icons/t-studies-aerf.webp', '/icons/t-chapter.webp', '/icons/t-taamolat.webp',
  '/fonts/plex400.woff2', '/fonts/plex700.woff2'];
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
  if (/^\/(katamares|occasions|bible-characters|chapter)\//.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(DATA);
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r && r.ok) {
        const len = +(r.headers.get('content-length') || 0);
        if (!len || len < 1200000) { try { await c.put(req, r.clone()); } catch (err) { } }
      }
      return r;
    })());
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const key = new URL(req.url).pathname;
      try { const r = await fetch(req); if (r && r.ok) { try { await c.put(key, r.clone()); } catch (err) { } } return r; }
      catch (err) {
        return (await c.match(req, { ignoreSearch: true })) || (await c.match(key)) || (await c.match('/aerf2/index.html')) || (await c.match('/aerf2/')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
