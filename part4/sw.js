var CACHE = 'part4-v26';
var ASSETS = ['./', './index.html', './app.css', './app.js', './appbar.css', './appbar.js', './data.js',
  './manifest.webmanifest', './fonts/scheherazade.woff2', './fonts/aref-ruqaa.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './sfx/turn.webm', './sfx/turn.ogg', './sfx/turn.mp3'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  /* بنحمّل كل ملف لوحده: لو ملف واحد ناقص على السيرفر، التثبيت مايفشلش كله
     والكاش مايفضلش فاضي (addAll كانت بتفشل كلها لو واحد رجع 404) */
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
    }));
  }));
});

/* لو الصفحة طلبت التفعيل الفوري */
self.addEventListener('message', function (e) { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  /* يمسح كاشات «part4-» القديمة بس. كاشات التطبيقات التانية على نفس الأصل محدش يمسحها من هنا. */
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('part4-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var isNav = req.mode === 'navigate';
  var isSW = /(^|\/)sw\.js$/.test(url.pathname);
  var isCode = /(^|\/)(app\.js|app\.css)$/.test(url.pathname);
  /* التنقلات وسكربت الـSW: من الشبكة الأول. والكود (app.js/app.css) كمان من الشبكة
     مع إعادة تحقق، عشان مايحصلش أبدًا إن index.html جديد يشتغل مع app.js قديم من الكاش */
  if (isNav || isSW || isCode) {
    e.respondWith(
      fetch(req, { cache: (isNav || isSW) ? 'no-store' : 'no-cache' }).then(function (res) {
        if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(isNav ? './index.html' : req, cp); }); }
        return res;
      }).catch(function () {
        return caches.match(isNav ? './index.html' : req).then(function (h) { return h || caches.match('./index.html'); });
      })
    );
    return;
  }
  /* الأصول الثابتة: من الكاش الأول */
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
      return res;
    });
  }));
});
