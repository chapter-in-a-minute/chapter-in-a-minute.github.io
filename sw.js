'use strict';
const BUILD = '893c4f4cccba';
const SHELL = 'ekhah-shell-' + BUILD;
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'books.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-48.png', 'icons/hero.jpg', 'fonts/cairo-arabic-700.woff2', 'fonts/cairo-latin-700.woff2', 'fonts/arefruqaa-arabic-700.woff2', 'fonts/arefruqaa-latin-700.woff2', 'fonts/noto-hebrew-700.woff2', 'fonts/noto-greek-700.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))))); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('ekhah-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Sibling apps on this domain (katamares, bible-characters) have their own workers; never answer for them.
  if (/^\/(katamares|bible-characters)(\/|$)/.test(url.pathname)) return;
  if (req.mode === 'navigate') { e.respondWith(caches.match('index.html').then(r => r || fetch(req))); return; }
  // books.json: network first so updates are seen, fall back to cache
  if (url.pathname.endsWith('/books.json')) {
    e.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
