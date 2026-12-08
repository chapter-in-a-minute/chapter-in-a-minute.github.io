'use strict';
const BUILD = '9f21c4ab77';
const SHELL = 'ekhah-shell-' + BUILD;
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'appbar.css', 'appbar.js', 'books-index.json', 'sermons.json', 'manifest.webmanifest', 'icons/icon-192.png', 'fonts/cairo-arabic-700.woff2', 'fonts/naskh.woff2', 'fonts/arefruqaa-arabic-700.woff2'];
const REST = ['books.json', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-48.png', 'icons/hero.jpg', 'fonts/cairo-latin-700.woff2', 'fonts/arefruqaa-latin-700.woff2', 'fonts/noto-hebrew-700.woff2', 'fonts/noto-greek-700.woff2'];
const nf=(req,c,key)=>new Promise(res=>{let done=false;const t=setTimeout(()=>c.match(key).then(h=>{if(h&&!done){done=true;res(h)}}),3000);fetch(req).then(r=>{if(done)return;done=true;clearTimeout(t);if(r&&r.ok){c.put(key,r.clone());res(r)}else c.match(key).then(h=>res(h||r))}).catch(()=>{clearTimeout(t);c.match(key).then(h=>{if(!done){done=true;res(h||Response.error())}})})});
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(async c => { await Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))); setTimeout(() => REST.forEach(f => c.add(new Request(f)).catch(() => 0)), 4000); })); });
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
  if (/\/data\//.test(url.pathname)) return;
  if (req.mode === 'navigate') { e.respondWith(fetch(req, { cache: 'reload' }).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put('index.html', cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match('index.html', { ignoreSearch: true })))); return; }
  // books.json: network first so updates are seen, fall back to cache
  if (/\/books(-index)?\.json$/.test(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(n => { if (n && n.ok && n.type === 'basic') c.put(req, n.clone()); return n; }))));
});
