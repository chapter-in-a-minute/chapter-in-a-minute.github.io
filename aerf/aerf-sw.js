'use strict';
const BUILD = 'aerf4';
const SHELL = 'aerf-shell-' + BUILD;
const FILES = ['/aerf/', '/aerf/index.html', '/aerf/app.webmanifest', '/aerf/20-aerf-icon-192.png',
  '/aerf/21-aerf-icon-512.png', '/aerf/22-aerf-icon-180.png', '/aerf/23-aerf-icon-maskable-512.png',
  '/fonts/plex400.woff2', '/fonts/plex700.woff2', '/katamares/coptic.js', '/katamares/seasons.js'];
const DATA = 'aerf-data';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => { }))))); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('aerf-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'reload' }).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put('index.html', cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match('/aerf/index.html', { ignoreSearch: true }).then(h => h || c.match('./')))));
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
      try { const r = await fetch(req); if (r && r.ok) c.put('/aerf/index.html', r.clone()); return r; }
      catch (err) { return (await c.match('/aerf/index.html')) || Response.error(); }
    })());
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
