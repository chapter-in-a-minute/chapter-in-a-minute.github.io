'use strict';
const BUILD = 'e0673ce4d2';
const SHELL = 'kapsula-editor-shell-' + BUILD;
const FILES = ['manifest.webmanifest', '6-app-icon-192.png', '5-app-icon-512.png', '7-app-icon-180.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => 0)))));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('kapsula-editor-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req,{cache:'reload'}).then(r => { if (r && r.ok) caches.open(SHELL).then(c => c.put('index.html', r.clone())); return r; }).catch(() => caches.open(SHELL).then(c => c.match('index.html').then(h => h || c.match('./')))));
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(n => { if (n && n.ok && n.type === 'basic') c.put(req, n.clone()); return n; }))));
});
