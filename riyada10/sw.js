/* خدمة العمل بدون إنترنت — رياضة 10 دقائق */
/* ٢٤ ديسمبر ٢٠٢٦: ختم بيلد — نفس قيمة app-build في index.html، والكاش بيتغيّر معاه.
   قبل كده الصفحة كان فيها ختم والـSW لأ، فالكاش عمره ما اتدوّر مع بيلد. */
var BUILD = 'riyada10-20261226-1900';
var CACHE = 'riyada10-' + BUILD;
var FILES = ['./', './index.html', './app.css', './data.js', './app.js',
  './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    /* ١٩ ديسمبر ٢٠٢٦: يمسح كاشات «riyada10-» القديمة بس — مش كاشات التطبيقات التانية على نفس الأصل */
    return Promise.all(ks.filter(function (k) { return k.indexOf('riyada10-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/riyada10/') !== 0) return;   /* نطاق التطبيق بس */
  e.respondWith(
    fetch(e.request).then(function (r) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return r;
    }).catch(function () {
      return caches.match(e.request).then(function (m) { return m || caches.match('./index.html'); });
    })
  );
});
