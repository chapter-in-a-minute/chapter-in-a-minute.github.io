/* الدفاعيات — عامل الخدمة: أوفلاين كامل بعد أول فتح */
var V = 'dfa-20261217-1544';
var CORE = [
  './', 'index.html', 'app.css?v=v0340', 'pascha.css?v=v0340', 'df.css?v=v0340', 'app.js?v=v0340',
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
    /* كاشات «dfa-» بس. قبل ١٧ ديسمبر ٢٠٢٦ كان بيمسح كل كاشات الأصل — يعني فتح الدفاعيات
       كان بيمسح كاش بيت أبويا وإصحاح والقطمارس وتسبيح كلهم، وده كان بيكسر الأوفلاين في كل التطبيقات. */
    return Promise.all(ks.filter(function (k) { return k.indexOf('dfa-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var isShell = /\.(html|js|css)(\?|$)/.test(url.pathname) || url.pathname.endsWith('/');
  if (isShell) {
    /* القشرة: الكاش أولًا (١٧ ديسمبر ٢٠٢٦). الكاش مربوط بالبيلد، فالبيلد الجديد = كاش جديد = تنزيل.
       الشبكة بس لو الكاش فاضي — كده مفيش محاولة شبكة تفشل أوفلاين ولا على واي فاي من غير نت. */
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (r) {
        var cp = r.clone();
        caches.open(V).then(function (c) { c.put(req, cp); }).catch(function () { });
        return r;
      }).catch(function () { return caches.match('index.html', { ignoreSearch: true }).then(function (m) { return m || new Response('', { status: 504 }); }); });
    }));
    return;
  }
  /* البيانات: الكاش أولًا */
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (m) {
    if (m) return m;
    return fetch(req).then(function (r) {
      var cp = r.clone();
      caches.open(V).then(function (c) { c.put(req, cp); });
      return r;
    });
  }));
});
