'use strict';
/* اعرف › إصحاح: service worker خاص بمجلد /aerf2/bible/ عشان الصفحة تشتغل أوفلاين.
   بيخزّن صفحة /aerf2/bible/ نفسها + ملفات تطبيق إصحاح من /chapter/. */
const BUILD = 'c2df9261e2';
const SHELL = 'aerf2-bible-' + BUILD;
const PAGE = '/aerf2/bible/';
const FILES = [PAGE, '/chapter/style.css', '/chapter/app.js', '/chapter/books-index.json',
  '/chapter/icons/icon-192.png', '/chapter/fonts/cairo-arabic-700.woff2',
  '/chapter/fonts/naskh.woff2', '/chapter/fonts/arefruqaa-arabic-700.woff2'];
const REST = ['/chapter/books.json', '/chapter/icons/icon-512.png', '/chapter/icons/favicon-48.png',
  '/chapter/icons/apple-touch-icon.png', '/chapter/fonts/cairo-latin-700.woff2',
  '/chapter/fonts/arefruqaa-latin-700.woff2', '/chapter/fonts/noto-hebrew-700.woff2',
  '/chapter/fonts/noto-greek-700.woff2'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(async c => {
    await Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' }))));
    setTimeout(() => REST.forEach(f => c.add(new Request(f)).catch(() => 0)), 4000);
  }));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.indexOf('aerf2-bible-') === 0 && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'reload' })
      .then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put(PAGE, cp)); return r; })
      .catch(() => caches.open(SHELL).then(c => c.match(PAGE, { ignoreSearch: true }))));
    return;
  }
  if (/\/books(-index)?\.json$/.test(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(n => {
    if (n && n.ok && n.type === 'basic') c.put(req, n.clone());
    return n;
  }))));
});
