'use strict';
const BUILD = 'occappbar-20261208b';
const SHELL = 'occ-shell-' + BUILD;
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'appbar.css', 'appbar.js', 'manifest.webmanifest', 'data/occ-lite.json', 'data/occ-sermons.json', 'data/occ-body-shabab.json', 'icons/icon-192-v5.png', 'icons/icon-512-v5.png', 'icons/maskable-512-v5.png', 'icons/apple-touch-icon-v5.png', 'icons/icon-48-v5.png', 'icons/favicon-32-v5.png', 'icons/favicon-16-v5.png', 'icons/favicon-v5.ico', 'fonts/cairo-arabic-700.woff2', 'fonts/elmessiri.woff2', 'fonts/arefruqaa-arabic-700.woff2', 'img/eyad.jpg', 'img/shabab.jpg', 'img/afrah.jpg', 'img/khidma.jpg', 'img/ganayez.jpg', 'img/other.jpg'];
const nf=(req,c,key)=>new Promise(res=>{let done=false;const t=setTimeout(()=>c.match(key).then(h=>{if(h&&!done){done=true;res(h)}}),3000);fetch(req).then(r=>{if(done)return;done=true;clearTimeout(t);if(r&&r.ok){c.put(key,r.clone());res(r)}else c.match(key).then(h=>res(h||r))}).catch(()=>{clearTimeout(t);c.match(key).then(h=>{if(!done){done=true;res(h||Response.error())}})})});
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(async c => { await Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))); setTimeout(async () => { for (const f of ["data/occ-body-eyad.json", "data/occ-body-afrah.json", "data/occ-body-khidma.json", "data/occ-body-ganayez.json", "data/occ-body-other.json", "data/occ-body-shabab.json"]) { try { if (!(await c.match(f))) { const r = await fetch(f); if (r.ok) await c.put(f, r); } } catch (e) { } await new Promise(z => setTimeout(z, 1500)); } }, 8000); })); });
self.addEventListener('activate', e => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('occ-shell-') && k !== SHELL) await caches.delete(k); await self.clients.claim(); })()); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'reload' }).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put('index.html', cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match('index.html', { ignoreSearch: true }).then(h => h || c.match('./')))));
    return;
  }
  if (/\/(app\.js|style\.css)$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put(req, cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  if (/\/data\/occ-body-[a-z]+\.json$/.test(url.pathname)) {
    e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }).then(h => h || fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  if (/\/data\/occ[^/]*\.json$/.test(url.pathname)) { e.respondWith(caches.open(SHELL).then(c => nf(req, c, req))); return; }
  if (req.mode === 'navigate') { e.respondWith(caches.open(SHELL).then(c => nf(req, c, 'index.html'))); return; }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
