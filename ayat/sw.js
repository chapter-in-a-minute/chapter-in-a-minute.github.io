const CACHE = 'ayat-v16';
const ASSETS = ['./', 'index.html', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  // add each file on its own: one failure must not abort the whole install (keeps stale SW from surviving)
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => 0)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // network-first for navigations: never serve a stale shell
    e.respondWith(fetch(req, { cache: 'reload' }).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put('index.html', cp)).catch(() => {}); }
      return r;
    }).catch(() => caches.open(CACHE).then(c => c.match('index.html').then(h => h || c.match('./')))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: false }).then(r => r || fetch(req).then(res => {
    if (res && res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(req))));
});
