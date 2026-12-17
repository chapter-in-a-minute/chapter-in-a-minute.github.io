/* الدفاعيات — عامل الخدمة: أوفلاين كامل بعد أول فتح */
var V = 'dfa-20261217-1437';
var CORE = [
  './', 'index.html', 'app.css?v=v0341', 'pascha.css?v=v0341', 'df.css?v=v0341', 'app.js?v=v0341',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-192-flat.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png',
  'fonts/scheherazade.woff2', 'fonts/aref-ruqaa.woff2', 'fonts/amiri400.woff2', 'fonts/amiri700.woff2',
  'data/axes.json', 'data/books.json', 'data/verses.json', 'data/build.json'
];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(CORE.map(function (u) { return c.add(u).catch(function () { }); }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var isShell = /\.(html|js|css)(\?|$)/.test(url.pathname) || url.pathname.endsWith('/');
  if (isShell) {
    /* القشرة: الشبكة أولًا مع رجوع سريع للكاش */
    e.respondWith(fetch(req).then(function (r) {
      var cp = r.clone();
      caches.open(V).then(function (c) { c.put(req, cp); });
      return r;
    }).catch(function () { return caches.match(req).then(function (m) { return m || caches.match('index.html'); }); }));
    return;
  }
  /* البيانات: الكاش أولًا */
  e.respondWith(caches.match(req).then(function (m) {
    if (m) return m;
    return fetch(req).then(function (r) {
      var cp = r.clone();
      caches.open(V).then(function (c) { c.put(req, cp); });
      return r;
    });
  }));
});
