'use strict';
const BUILD = 'c421b36be466';
const SHELL = 'hub-shell-' + BUILD;
const FILES = ['./', 'index.html', 'entry.css', 'entry.js', 'apps.json', 'manifest.webmanifest', 'icons/hub-192.png', 'icons/hub-512.png', 'icons/taamolat.png', 'icons/chapter.png', 'icons/men.png', 'icons/women.png', 'icons/psychopathy.png', 'icons/occasions.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))))); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('hub-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Apps on this domain have their own workers (or manage their own caches); only serve the entry's own files.
  if (/^\/(katamares|bible-characters|psychopathy|chapter|occasions)(\/|$)/.test(url.pathname)) return;
  if (req.mode === 'navigate') { e.respondWith(caches.open(SHELL).then(c => c.match('index.html')).then(r => r || fetch(req))); return; }
  // apps.json: network first so new apps appear, fall back to cache
  if (url.pathname.endsWith('/apps.json')) {
    e.respondWith(fetch(req).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
