/* سكربتات — عمل أوفلاين كامل بعد أول فتحة */
var V = 'scripts-20270101-102414';
var ASSETS = [
  './', 'index.html', 'app.css', 'app.js', 'wheel.css', 'wheel.js', 'manifest.webmanifest',
  'data/books.json', 'data/intro-gen.json', 'data/intro-lev.json', 'data/intro-psa.json',
  'fonts/cairo-arabic-700.woff2', 'fonts/cairo-latin-700.woff2',
  'fonts/arefruqaa-arabic-700.woff2', 'fonts/arefruqaa-latin-700.woff2', 'fonts/naskh.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-48.png'
];

/* ٣١ ديسمبر ٢٠٢٦: مفتاح مش موجود والشبكة فشلت → أقرب نسخة مخزّنة من نفس المسار
   من كاش البيلد الحالي، بدل رد فاضي (سكربت فاضي = تطبيق أبيض من غير أي خطأ). */
/* ٣١ ديسمبر ٢٠٢٦: مفتاح مش موجود والشبكة فشلت → أقرب نسخة مخزّنة من نفس المسار
   من كاش البيلد الحالي، بدل رد فاضي (سكربت فاضي = تطبيق أبيض من غير أي خطأ). */
async function anyCached(url, cacheName) {
  try {
    var target = (url instanceof Request) ? new URL(url.url) : ((typeof url === 'string') ? new URL(url, self.location.href) : url);
    var c = await caches.open(cacheName || CACHE);
    var keys = await c.keys();
    for (var i = keys.length - 1; i >= 0; i--) {
      var u; try { u = new URL(keys[i].url); } catch (e) { continue; }
      if (u.pathname === target.pathname) { var hit = await c.match(keys[i]); if (hit) return hit; }
    }
  } catch (e) { }
  return null;
}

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
        return anyCached(req.url, V).then(function (near) {
          return near || new Response('', { status: 504, statusText: 'offline' });
        });
      });
    });
  }));
});
