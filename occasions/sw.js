'use strict';
const BUILD = 'occske1e2d3';
const SHELL = 'occ-shell-' + BUILD;
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.webmanifest', 'data/occ.json', 'icons/icon-192.png', 'icons/icon-512.png', 'fonts/cairo-arabic-700.woff2', 'fonts/arefruqaa-arabic-700.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))))); });
self.addEventListener('activate', e => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('occ-shell-') && k !== SHELL) await caches.delete(k); await self.clients.claim(); })()); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\/(app\.js|style\.css)$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put(req, cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  if (url.pathname.endsWith('/data/occ.json')) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put(req, cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  if (req.mode === 'navigate') { e.respondWith(caches.open(SHELL).then(c => c.match('index.html')).then(r => r || fetch(req))); return; }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
