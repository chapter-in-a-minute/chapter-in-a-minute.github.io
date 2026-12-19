/* العقيدة — عامل الخدمة: أوفلاين كامل بعد أول فتح، وكاش مستقل باسمه هو فقط */
var V = 'aqida-20261219-1325';
var OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;font-family:system-ui;display:flex;align-items:center;justify-content:center;min-height:100dvh"><div style="background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px;text-align:center">التطبيق ما فتحش صح — جرّب تفتحه من النت مرة واحدة.</div></body></html>';
var CORE = ['/vcons.css?v=1',
  './', 'index.html', 'app.css', 'gold.css?v=aqida-20261219-1325', 'pascha.css', 'df.css', 'aq.css', 'app.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png',
  'fonts/scheherazade.woff2', 'fonts/aref-ruqaa.woff2', 'fonts/amiri400.woff2', 'fonts/amiri700.woff2',
  'fonts/amiri-display-700.woff2', 'fonts/plex400.woff2', 'fonts/plex700.woff2',
  'data/axes.json',
  './data/axes.json', './data/bab/1.json', './data/bab/10.json', './data/bab/2.json', './data/bab/3.json', './data/bab/4.json', './data/bab/5.json', './data/bab/6.json', './data/bab/7.json', './data/bab/8.json', './data/bab/9.json', "/boot-guard.js", "/update-pill.js", "/build-watch.js"];
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) {
    var failed = [];
    return Promise.all(CORE.map(function (u) {
      /* ١٩ ديسمبر ٢٠٢٦: التحميل المسبق بيتخطّى كاش المتصفح (cache:'reload')،
         وإلا البيلد الجديد يقدر ياخد نسخة قديمة من index.html أو app.js من كاش الـHTTP
         ويبقى التطبيق على البيلد القديم بعد النشر. */
      return fetch(new Request(u, { cache: 'reload' })).then(function (r) {
        if (!r || !r.ok) throw new Error('HTTP ' + (r && r.status));
        return c.put(u, r.clone());
      }).catch(function (err) {
        failed.push(u);
        try { console.warn('[aqida] precache failed: ' + u + ' - ' + (err && err.message)); } catch (e2) { }
      });
    })).then(function () {
      if (failed.length) { try { console.error('[aqida] precache incomplete: ' + failed.length + '/' + CORE.length + ' - ' + failed.join(' , ')); } catch (e3) { } }
    });
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('aqida-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));

  /* 18 ديسمبر 2026: التحكم في الصفحات بعد التنظيف والتحميل المسبق */
  try { e.waitUntil(self.clients.claim()); } catch (err) { }
});
/* ١٩ ديسمبر ٢٠٢٦ (قرار المالك): التنقل بقى شبكة-الأول بمهلة ١.٢ ثانية والكاش بديل فوري.
   السبب: الكاش-الأول كان بيخلّي الجهاز المثبَّت يفضل على البيلد القديم لحد ما الـSW نفسه يتحدّث. */
function navFirst(req, fallback) {
  return Promise.race([
    fetch(new Request(req.url, { cache: 'reload' })),
    new Promise(function (res) { setTimeout(function () { res(null); }, 1200); })
  ]).then(function (r) { return (r && r.ok) ? r : fallback(); })
    .catch(function () { return fallback(); });
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js','/build-watch.js'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  var isNav = req.mode === 'navigate';
  /* الكاش الأول لكل حاجة (١٧ ديسمبر ٢٠٢٦): الكاش مربوط بالبيلد، فالبيلد الجديد = كاش جديد = تنزيل.
     الشبكة بس لو الكاش فاضي — كده مفيش محاولة شبكة تفشل أوفلاين ولا على واي فاي من غير نت. */
  e.respondWith((function () { var __cf = function () { return caches.match(isNav ? './index.html' : req, { ignoreSearch: true })
      .then(function (h) { return h || (isNav ? caches.match('./index.html', { ignoreSearch: true }) : null); })
      .then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (r) {
          if (r && r.ok) { var cp = r.clone(); caches.open(V).then(function (c) { c.put(isNav ? './index.html' : req, cp); }).catch(function () { }); }
          return r;
        }).catch(function () { return isNav ? new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : new Response('', { status: 504 }); });
      }); }; return isNav ? navFirst(req, __cf) : __cf(); })());
});
