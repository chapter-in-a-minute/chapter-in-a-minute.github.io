'use strict';
/* أنماط الشخصية: service worker خاص بـ /p-oudq13o7z7f966dgwofy5pig/patterns/ عشان الصفحة تشتغل أوفلاين.
   الـsw بتاع /p-oudq13o7z7f966dgwofy5pig/ بيتخطى المسار ده عن قصد، فده بيمسكه لوحده. */
const BUILD = 'hf31-20261226-1850';
const SHELL = 'anmat-shell-' + BUILD;
const PAGE = './';
const FILES = [PAGE, 'patterns.css', 'patterns.js', 'anmat.json', '/p-oudq13o7z7f966dgwofy5pig/ui.css', '/p-oudq13o7z7f966dgwofy5pig/ui.js', '/p-oudq13o7z7f966dgwofy5pig/assets/readex.woff2'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => 0)))));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.indexOf('anmat-shell-') === 0 && k !== SHELL) await caches.delete(k);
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
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(n => {
    if (n && n.ok && n.type === 'basic') c.put(req, n.clone());
    return n;
  }))));
});
