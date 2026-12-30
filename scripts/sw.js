/* سكربتات — عمل أوفلاين كامل بعد أول فتحة */
var V = 'scripts-20261230-1000';
var ASSETS = [
  './', 'index.html', 'app.css', 'app.js', 'wheel.css', 'wheel.js', 'manifest.webmanifest',
  'data/scripts/psa-55.json',
  'data/scripts/psa-56.json',
  'data/scripts/psa-57.json',
  'data/scripts/psa-58.json',
  'data/scripts/psa-59.json',
  'data/scripts/psa-60.json',
  'data/scripts/lev-1.json',
  'data/scripts/lev-2.json',
  'data/scripts/lev-3.json',
  'data/scripts/lev-4.json',
  'data/scripts/lev-5.json',
  'data/scripts/lev-6.json',
  'data/scripts/lev-7.json',
  'data/scripts/lev-8.json',
  'data/scripts/lev-9.json',
  'data/scripts/lev-10.json',
  'data/scripts/lev-11.json',
  'data/scripts/lev-12.json',
  'data/scripts/lev-13.json',
  'data/scripts/lev-14.json',
  'data/scripts/lev-15.json',
  'data/scripts/lev-16.json',
  'data/scripts/lev-17.json',
  'data/scripts/lev-18.json',
  'data/scripts/lev-19.json',
  'data/scripts/lev-20.json',
  'data/scripts/lev-21.json',
  'data/scripts/lev-22.json',
  'data/scripts/lev-23.json',
  'data/scripts/lev-24.json',
  'data/scripts/lev-25.json',
  'data/scripts/lev-26.json',
  'data/scripts/lev-27.json',
  'data/scripts/psa-61.json',
  'data/scripts/psa-62.json',
  'data/scripts/psa-63.json',
  'data/scripts/psa-64.json',
  'data/scripts/psa-65.json',
  'data/scripts/psa-66.json',
  'data/books.json', 'data/intro-gen.json', 'data/intro-lev.json', 'data/scripts/gen-1.json',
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
    /* نمسح كاشات التطبيق نفسه بس (اللي اسمها يبدأ بـscripts-) — أي كاش لتطبيق تاني على نفس الأصل يفضل زي ما هو */
    return Promise.all(ks.filter(function (k) { return k.indexOf('scripts-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  /* ندور في مخزن التطبيق نفسه بس، مش في كل كاشات الأصل */
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        var copy = res.clone();
        c.put(req, copy);
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return c.match('index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      });
    });
  }));
});
