/* سكربتات — عمل أوفلاين كامل بعد أول فتحة */
var V = 'scripts-20261231-1400';
var ASSETS = [
  './', 'index.html', 'app.css', 'app.js', 'wheel.css', 'wheel.js', 'manifest.webmanifest',
  'data/books.json', 'data/intro-gen.json', 'data/intro-lev.json',
  'fonts/cairo-arabic-700.woff2', 'fonts/cairo-latin-700.woff2',
  'fonts/arefruqaa-arabic-700.woff2', 'fonts/arefruqaa-latin-700.woff2', 'fonts/naskh.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-48.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) {
      return k.indexOf('scripts-') === 0 && k !== V;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') { var cp = res.clone(); c.put(req, cp).catch(function () {}); }
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return c.match('index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      });
    });
  }));
});
