/* ═══════════════════════════════════════════════════════════════════
   «بدع وهرطقات» — service worker مستقل، نطاقه /bida3/ بس.
   قواعد:
   1) مش بيمسح غير الكاش اللي باسمه (bida3-).
   2) الشبكة الأول للصفحات وملفات البيانات (عشان التحديث يوصل)،
      والكاش بديل سريع لما مفيش نت.
   3) الخطوط والأيقونات من الكاش الأول.
   4) مفيش Response.error أبدًا للصفحة.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var APP = 'bida3';
  var VERSION = 'v68-20261215c';
  var CACHE = APP + '-' + VERSION;
  var SCOPE = '/bida3/';
  var SHELL = [
    './', 'index.html', 'app.css', 'bid.css', 'app.js',
    'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
    'fonts/scheherazade.woff2', 'fonts/aref-ruqaa.woff2',
    '/fonts/plex400.woff2', '/fonts/plex700.woff2', '/fonts/amiri-display-700.woff2',
    'data/index.json', 'data/search.json'
  ];

  var OFFLINE = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>بدع وهرطقات</title>' +
    '<body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px">' +
    '<div style="max-width:420px;text-align:center;background:#fffdf7;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px">' +
    '<div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div>' +
    '<p style="margin:0;font-size:.9rem;line-height:1.7;color:#6b5d4d">جرّب تفتحه تاني بعد شوية. لو المشكلة فضلت، افتحه من النت مرة واحدة.</p></div></body></html>';

  function offlinePage() {
    return new Response(OFFLINE, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
  function isOwnCache(name) { return String(name).indexOf(APP + '-') === 0; }

  self.addEventListener('install', function (e) {
    e.waitUntil(
      caches.open(CACHE).then(function (c) {
        return Promise.all(SHELL.map(function (u) {
          return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
        }));
      }).then(function () { return self.skipWaiting(); })
    );
  });

/* حرس القشرة (١٤ ديسمبر): ممنوع يمسح كاش قديم قبل ما يتأكد إن كاش البيلد الجديد فيه index.html.
   لو الجديد فاضي (تثبيت والجهاز أوفلاين أو النت ضعيف) بينقل القشرة من أحدث كاش قديم الأول،
   عشان التنقّل ما يقعش على صفحة «التطبيق ما فتحش صح» زي ما حصل فعلًا على أجهزة المستخدمين. */
async function __shellGuard() {
  try {
    const cur = await caches.open(CACHE);
    if ((await cur.match('index.html', { ignoreSearch: true })) || (await cur.match('./', { ignoreSearch: true }))) return true;
    const olds = (await caches.keys()).filter(k => k.indexOf('bida3-') === 0 && k !== CACHE);
    for (const k of olds) {
      try {
        const oc = await caches.open(k);
        for (const rq of await oc.keys()) { try { const v = await oc.match(rq); if (v) await cur.put(rq, v); } catch (e) { } }
      } catch (e) { }
      if (await cur.match('index.html', { ignoreSearch: true })) return true;
    }
    return false;
  } catch (e) { return false; }
}
  self.addEventListener('activate', function (e) {
    e.waitUntil(
      __shellGuard().then(function () { return caches.keys(); }).then(function (keys) {
        return Promise.all(keys.map(function (k) {
          if (k.indexOf(APP + '-') === 0 && k !== CACHE) return caches.delete(k);
          return Promise.resolve();
        }));
      }).then(function () { return self.clients.claim(); })
    );
  });

  self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var url;
    try { url = new URL(req.url); } catch (err) { return; }
    if (url.origin !== self.location.origin) return;
    if (url.pathname.indexOf(SCOPE) !== 0 && SHELL.indexOf(url.pathname) < 0) return;

    var isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') > -1;
    var isData = url.pathname.indexOf(SCOPE + 'data/') === 0;
    var isCode = /\.(?:js|css)$/.test(url.pathname);
    var isStatic = /\.(?:woff2|png|webp|jpg|svg|ico)$/.test(url.pathname);

    if (isStatic) {
      e.respondWith(
        caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || fetch(req).then(function (r) {
            var cp = r.clone();
            caches.open(CACHE).then(function (c) { c.put(req, cp); }).catch(function () { });
            return r;
          }).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (x) { return x || Response.error(); }); });
        })
      );
      return;
    }

    if (isDoc || isData || isCode) {
      e.respondWith(
        fetch(req).then(function (r) {
          var cp = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cp); }).catch(function () { });
          return r;
        }).catch(function () {
          return caches.match(req, { ignoreSearch: true }).then(function (hit) {
            if (hit) return hit;
            return isDoc ? offlinePage() : Response.error();
          });
        })
      );
      return;
    }

    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || fetch(req).catch(function () { return Response.error(); });
      })
    );
  });
})();
