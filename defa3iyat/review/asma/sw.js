/* service worker لصفحة مراجعة «أسماء آباء محتاجة قرار» بس — نطاقه /defa3iyat/review/asma/.
   بيخزّن الصفحة نفسها بعد أول فتح، فبتفتح بدون إنترنت. */
var V = 'asma-review-20261215-2010';
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(['./', 'index.html']); }).catch(function () { }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('asma-review-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (h) {
    return h || fetch(e.request).then(function (r) {
      var cp = r.clone();
      caches.open(V).then(function (c) { c.put(e.request, cp); });
      return r;
    }).catch(function () { return caches.match('index.html'); });
  }));
});
