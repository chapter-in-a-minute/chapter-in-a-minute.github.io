'use strict';
const BUILD = 'hub7c1e5a2d91';
const SHELL = 'hub-shell-' + BUILD;
const FILES = ['./', 'entry.css', 'fonts/plex400.woff2', 'fonts/amiri-display-700.woff2', 'fonts/plex700.woff2', 'entry.js', 'appbar.css', 'appbar.js', 'apps.json', 'manifest.webmanifest', 'icons/hub-192.png', 'icons/apple-touch-icon.png', 'icons/hub-96.png', 'icons/t-taamolat.webp', 'icons/t-chapter.webp', 'icons/t-men.webp', 'icons/t-women.webp', 'icons/t-psychopathy.webp', 'icons/t-occasions.webp', 'icons/1-t-kapsula.webp'];
const nf=(req,c,key)=>new Promise(res=>{let done=false;const t=setTimeout(()=>c.match(key).then(h=>{if(h&&!done){done=true;res(h)}}),3000);fetch(req).then(r=>{if(done)return;done=true;clearTimeout(t);if(r&&r.ok){c.put(key,r.clone());res(r)}else c.match(key).then(h=>res(h||r))}).catch(()=>{clearTimeout(t);c.match(key).then(h=>{if(!done){done=true;res(h||Response.error())}})})});
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'no-cache' })))))); });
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
  if (/^\/(katamares|bible-characters|psychopathy|chapter|occasions|diag|ayat|kapsulat)(\/|$)/.test(url.pathname)) return;
  if (req.mode === 'navigate') { e.respondWith(caches.open(SHELL).then(c => nf(req, c, 'index.html'))); return; }
  // apps.json: network first so new apps appear, fall back to cache
  if (url.pathname.endsWith('/apps.json')) {
    e.respondWith(fetch(req).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
