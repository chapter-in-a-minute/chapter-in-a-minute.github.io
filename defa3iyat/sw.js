/* الدفاعيات — عامل الخدمة: أوفلاين كامل بعد أول فتح */
var V = 'dfa-20261219-1315';
var CORE = ['/vcons.css?v=1',
  './', 'index.html', 'app.css?v=v0340', 'gold.css?v=dfa-20261219-1055', 'df2.css?v=dfa-20261219-1315', 'data/add1.json', 'pascha.css?v=v0340', 'df.css?v=v0340', 'app.js?v=v0340',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-192-flat.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png',
  'fonts/scheherazade.woff2', 'fonts/aref-ruqaa.woff2', 'fonts/amiri400.woff2', 'fonts/amiri700.woff2',
  'data/axes.json', 'data/books.json', 'data/verses.json', 'data/build.json',
  /* محاور الدفاعيات (١١ ملف، ٦٨ كيلو) — من غيرها أول فتحة أوفلاين على محور بتفشل (١٧ ديسمبر ٢٠٢٦) */
  'data/axis/1.json', 'data/axis/2.json', 'data/axis/3.json', 'data/axis/4.json', 'data/axis/5.json',
  'data/axis/6.json', 'data/axis/7.json', 'data/axis/8.json', 'data/axis/9.json', 'data/axis/10.json',
  'data/axis/11.json', "/boot-guard.js", "/update-pill.js", "/build-watch.js"];

/* تسخين أسفار الدفاعيات (٧٣ ملف، ~١٦ ميجا) بعد التفعيل، واحد ورا واحد على نت المستخدم.
   مفتاح واحد: حطّه false وخلاص. */
var WARM_BOOKS = true;

/* لا نخزّن إلا ردًا ناجحًا (١٧ ديسمبر ٢٠٢٦): الرد الفاشل (404/500) لو اتخزن بيفضل يخدم
   من الكاش للأبد — وده اللي كان بيعمل «تعذّر تحميل البنود» على أي جهاز خزّن رد فاشل مرة. */
function good(r) { return !!(r && r.ok && r.type !== 'opaque' && !r.redirected); }
function keep(req, r) {
  if (!good(r)) return;
  try {
    var cp = r.clone();
    caches.open(V).then(function (c) { c.put(req, cp); }).catch(function () { });
  } catch (e) { }
}
function drop(req) {
  try {
    var path = new URL(req.url).pathname;
    caches.open(V).then(function (c) {
      return c.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) {
          if (new URL(k.url).pathname !== path) return null;
          return c.delete(k).catch(function () { });
        }));
      });
    }).catch(function () { });
  } catch (e) { }
}
function sweep() {
  return caches.open(V).then(function (c) {
    return c.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return c.match(k).then(function (m) { if (m && !m.ok) return c.delete(k); }).catch(function () { });
      }));
    });
  }).catch(function () { });
}

function warmBooks() {
  if (!WARM_BOOKS) return Promise.resolve();
  return fetch('data/books.json').then(function (r) {
    return (r && r.ok) ? r.json() : null;
  }).then(function (list) {
    if (!Array.isArray(list)) return;
    var ids = list.map(function (b) { return b && b.id; }).filter(Boolean);
    return ids.reduce(function (p, id) {
      return p.then(function () {
        var u = 'data/b/' + id + '.json';
        return caches.open(V).then(function (c) {
          return c.match(u, { ignoreSearch: true }).then(function (hit) {
            if (hit && hit.ok) return;
            return fetch(u).then(function (r) { keep(u, r); }).catch(function () { });
          });
        }).catch(function () { });
      });
    }, Promise.resolve());
  }).catch(function () { });
}

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(CORE.map(function (u) {
      /* ١٩ ديسمبر ٢٠٢٦: fetch بـcache:'reload' بدل c.add — عشان البيلد الجديد ما ياخدش نسخة قديمة من كاش الـHTTP */
      return fetch(new Request(u, { cache: 'reload' })).then(function (r) {
        if (!r || !r.ok) throw new Error('HTTP ' + (r && r.status));
        return c.put(u, r.clone());
      }).catch(function () { });
    }));
  }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    /* كاشات «dfa-» بس. قبل ١٧ ديسمبر ٢٠٢٦ كان بيمسح كل كاشات الأصل — يعني فتح الدفاعيات
       كان بيمسح كاش بيت أبويا وإصحاح والقطمارس وتسبيح كلهم، وده كان بيكسر الأوفلاين في كل التطبيقات. */
    return Promise.all(ks.filter(function (k) { return k.indexOf('dfa-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return sweep(); }).then(function () { return self.clients.claim(); })
    .then(function () { warmBooks(); }));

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
  var isShell = /\.(html|js|css)(\?|$)/.test(url.pathname) || url.pathname.endsWith('/');
  if (isShell) {
    /* القشرة: الكاش أولًا (١٧ ديسمبر ٢٠٢٦). الكاش مربوط بالبيلد، فالبيلد الجديد = كاش جديد = تنزيل.
       الشبكة بس لو الكاش فاضي — كده مفيش محاولة شبكة تفشل أوفلاين ولا على واي فاي من غير نت. */
    e.respondWith((function () { var __cf = function () { return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit && hit.ok) return hit;
      if (hit) drop(req);                       /* مدخل فاشل قديم: نشيله ونروح للشبكة */
      return fetch(req).then(function (r) {
        keep(req, r);
        return r;
      }).catch(function () { return caches.match('index.html', { ignoreSearch: true }).then(function (m) { return m || new Response('', { status: 504 }); }); });
    }); }; return req.mode === 'navigate' ? navFirst(req, __cf) : __cf(); })());
    return;
  }
  /* البيانات: الكاش أولًا — بس الكاش الناجح بس */
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (m) {
    if (m && m.ok) return m;
    if (m) drop(req);
    return fetch(req).then(function (r) {
      keep(req, r);
      return r;
    });
  }));
});
