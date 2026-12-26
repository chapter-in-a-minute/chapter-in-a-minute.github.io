/* ═══════════════════════════════════════════════════════════════════
   shield v1 — طبقة الحماية والفصل المشتركة لكل service workers
   تتكتب أول الملف قبل أي كود تاني. وظيفتها ٤ حاجات:
   1) ممنوع أي SW يمسح كاش مش بتاعه (حتى لو الكود بتاعه غلط).
   2) ممنوع skipWaiting قبل ما التثبيت (تخزين القشرة) يخلص.
   3) الـSW بيتعامل مع طلبات نطاقه هو بس + تبعياته المسجّلة، ومش بيرجّع
      خطأ شبكة أبدًا للصفحة (لازم Response حقيقي دايمًا).
   4) أي صفحة HTML بتخرج من الـSW بتاخد هيدرز أمان (CSP وغيره).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var APP = 'defa3iyat';
  var PREFIXES = ["dfa-"];
  var SCOPE_PATH = '/defa3iyat/';
  var DEPS = ["/boot-guard.js", "/update-pill.js", "/build-watch.js", "/vcons.css?v=1", "/fonts/"];
  var EXCLUDE = [];

  var CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob: data:; connect-src 'self' blob: data:; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; frame-ancestors 'none'";
  var SEC = {
    'Content-Security-Policy': CSP,
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'geolocation=(), camera=(), microphone=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin'
  };

  var OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">جرّب تفتحه تاني بعد شوية. لو المشكلة فضلت، افتح التطبيق من النت مرة واحدة.</p></div></body></html>';

  function isOwn(name) {
    var n = String(name);
    for (var i = 0; i < PREFIXES.length; i++) if (n.indexOf(PREFIXES[i]) === 0) return true;
    return false;
  }
  function inScope(path) {
    if (path.indexOf(SCOPE_PATH) === 0) return true;
    for (var i = 0; i < DEPS.length; i++) if (path.indexOf(DEPS[i]) === 0) return true;
    return false;
  }
  function excluded(path) {
    for (var i = 0; i < EXCLUDE.length; i++) if (path.indexOf(EXCLUDE[i]) === 0) return true;
    return false;
  }

  /* (١) قفل المسح: أي كاش مش بتاع التطبيق ده مرفوض، والكود مايعرفش يمسحه */
  try {
    var _del = CacheStorage.prototype.delete;
    CacheStorage.prototype.delete = function (name) {
      if (!isOwn(name)) {
        try { console.warn('[shield:' + APP + '] blocked foreign cache delete: ' + name); } catch (e) { }
        return Promise.resolve(false);
      }
      return _del.call(this, name);
    };
  } catch (e) { }

  /* (٣-أ) شبكة أمان لنتيجة الطلب: مفيش Response.error ولا undefined للصفحة */
  function offlinePage() {
    return new Response(OFFLINE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
  function failResponse(req) {
    if (req && req.mode === 'navigate') return offlinePage();
    return new Response('', { status: 504, statusText: 'offline' });
  }
  function withHeaders(res) {
    try {
      var ct = (res.headers.get('Content-Type') || '');
      if (ct.indexOf('text/html') === -1) return res;
      var h = new Headers(res.headers);
      /* الجسم هنا مفكوك بالفعل، فلازم نشيل هيدرز الضغط/الطول وإلا المتصفح يحاول يفكّه تاني */
      h.delete('Content-Encoding'); h.delete('Content-Length'); h.delete('Transfer-Encoding');
      for (var k in SEC) h.set(k, SEC[k]);
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
    } catch (e) { return res; }
  }
  function harden(req, p) {
    return Promise.resolve(p).then(function (res) {
      if (!res || typeof res !== 'object' || !('headers' in res) || res.status === 0 || res.type === 'error') {
        return failResponse(req);
      }
      return withHeaders(res);
    }, function () { return failResponse(req); });
  }

  var _add = self.addEventListener.bind(self);
  var _skip = self.skipWaiting ? self.skipWaiting.bind(self) : null;
  var readyResolve;
  var ready = new Promise(function (r) { readyResolve = r; });
  setTimeout(function () { try { readyResolve(); } catch (e) { } }, 20000);

  /* (٢) skipWaiting بعد ما التثبيت يخلص على طول — التحديث مابيستناش دوسة.
     مفيش reload للصفحة المفتوحة: أول تنقّل جديد بياخد الملفات الجديدة. */
  var skipRequested = false;
  var hadController = false;
  try { hadController = !!(self.registration && self.registration.active); } catch (e) { }
  _add('message', function (ev) {
    try {
      var d = ev && ev.data;
      if (d === 'skip' || (d && typeof d === 'object' && d.type === 'SKIP_WAITING')) skipRequested = true;
    } catch (e) { }
  });
  if (_skip) {
    self.skipWaiting = function () {
      ready.then(function () {
        try { _skip(); } catch (e) { }
      });
      return Promise.resolve();
    };
  }

  self.addEventListener = function (type, fn, opts) {
    if (typeof fn !== 'function') return _add(type, fn, opts);

    if (type === 'install') {
      return _add(type, function (ev) {
        var waits = [];
        var _w = ev.waitUntil.bind(ev);
        ev.waitUntil = function (p) { waits.push(Promise.resolve(p)); return _w(p); };
        try { fn(ev); } catch (e) { try { console.error('[shield] install error', e); } catch (e2) { } }
        Promise.all(waits).then(function () { readyResolve(); }, function () { readyResolve(); });
      }, opts);
    }

    if (type !== 'fetch') return _add(type, fn, opts);

    return _add(type, function (ev) {
      var req = ev.request;
      if (!req || req.method !== 'GET') return;
      var url;
      try { url = new URL(req.url); } catch (e) { return; }
      if (url.origin !== self.location.origin) return;      /* مش أصلنا */
      if (!inScope(url.pathname)) return;                    /* مش نطاقنا */
      if (excluded(url.pathname)) return;                    /* تطبيق تاني على نفس الأصل */
      var _resp = ev.respondWith.bind(ev);
      ev.respondWith = function (p) { _resp(harden(req, p)); };
      try { fn(ev); } catch (e) {
        try { console.error('[shield] fetch error', e); } catch (e2) { }
        _resp(Promise.resolve(failResponse(req)));
      }
    }, opts);
  };
})();


const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#7c2233;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/defa3iyat/",P=["dfa-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

/* ٢٦ ديسمبر ٢٠٢٦ (نفس عطل البيت): مدخل القشرة لازم يكون HTML. البلوك اللي بيكتب أي رد
   no-cache/reload/no-store فوق index.html كان بيسمح لملف بيانات (JSON) يكتب نفسه مكان الصفحة.
   htmlOnly بترجّع null لأي مدخل مش text/html، فيروح التنقل للشبكة ويعيد بناء القشرة. */
function htmlOk(r) {
  try { return ((r.headers.get('Content-Type') || '').toLowerCase().indexOf('text/html') === 0); } catch (e) { return false; }
}
async function htmlOnly(r) { return (r && htmlOk(r)) ? r : null; }

/* إصلاح ذاتي للقشرة (sw-heal): iOS بيمسح الكاش من غير ما يمسح الـSW */
let healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    const c = await caches.open(V);
    const has = (await htmlOnly(await c.match('index.html', { ignoreSearch: true }))) || (await htmlOnly(await c.match('./', { ignoreSearch: true })));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'dfa-heal-v1';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    try { const c2 = await caches.open(V); await Promise.all(FILES.map(u => c2.add(new Request(u, { cache: 'no-cache' })).catch(() => 0))); } catch (e) { }
  } catch (e) { } finally { healing = false; }
}
/* الدفاعيات — عامل الخدمة: أوفلاين كامل بعد أول فتح */
const BUILD = 'defa3iyat-20261226-1805';
var V = BUILD;
var FILES = ['/vcons.css?v=1',
  './', 'index.html',
  /* ٢٣ ديسمبر ٢٠٢٦ (خطة ب): ستايل واحد على نظام v2 بدل ١٢ ملف قديم + البلوك المضمّن */
  'v2.css?v=defa3iyat-20261226-1100',
  'dfis7.js?v=8', 'dfis8.js?v=10', 'data/add1.json', 'data/sproul.json', 'app.js?v=defa3iyat-20261226-1100', 'ch-notes.js?v=defa3iyat-20261223-095337',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-192-flat.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png',
  'fonts/scheherazade.woff2', 'fonts/aref-ruqaa.woff2', 'fonts/amiri400.woff2', 'fonts/amiri700.woff2',
  'data/axes.json', 'data/books.json', 'data/verses.json', 'data/build.json',
  /* ٢١ ديسمبر ٢٠٢٦: أبواب العقيدة الـ١٥ (٥٨٥ بندًا) — منقولة من تاب العقيدة */
  'data/aq1.json',
  /* محاور الدفاعيات (١١ ملف، ٦٨ كيلو) — من غيرها أول فتحة أوفلاين على محور بتفشل (١٧ ديسمبر ٢٠٢٦) */
  'data/axis/1.json', 'data/axis/2.json', 'data/axis/3.json', 'data/axis/4.json', 'data/axis/5.json',
  'data/axis/6.json', 'data/axis/7.json', 'data/axis/8.json', 'data/axis/9.json', 'data/axis/10.json',
  'data/axis/11.json', "/boot-guard.js", "/update-pill.js", "/build-watch.js?v=20261226-1700"];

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
    return Promise.all(FILES.map(function (u) {
      /* ١٩ ديسمبر ٢٠٢٦: fetch بـcache:'reload' بدل c.add — عشان البيلد الجديد ما ياخدش نسخة قديمة من كاش الـHTTP */
      return fetch(new Request(u, { cache: 'reload' })).then(function (r) {
        if (!r || !r.ok) throw new Error('HTTP ' + (r && r.status));
        return c.put(u, r.clone());
      }).catch(function () { });
    }));
  }));
});
self.addEventListener('message', function (e) { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    /* كاشات الدفاعيات بس. قبل ١٧ ديسمبر ٢٠٢٦ كان بيمسح كل كاشات الأصل — يعني فتح الدفاعيات
       كان بيمسح كاش بيت أبويا وإصحاح والقطمارس وتسبيح كلهم، وده كان بيكسر الأوفلاين في كل التطبيقات.
       ٢٣ ديسمبر ٢٠٢٦: الفلتر كان بيدوّر على «dfa-» والكاش اسمه «defa3iyat-<البناء>»،
       فمكانش بيمسح أي كاش قديم أبدًا. دلوقتي البادئة صح، والكاش الحالي مستثنى. */
    return Promise.all(ks.filter(function (k) { return k.indexOf('defa3iyat-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); }));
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
  /* ٢٥ ديسمبر ٢٠٢٦: فحص البيلد لازم يقرأ الشبكة مش الكاش — الـSW كان بيرد من الكاش،
     فالمقارنة تبقى «قديم × قديم» والجهاز يعلق للأبد. والرد الطازة بيصلّح القشرة تحت المفتاحين. */
  try {
    if (req.cache === 'no-cache' || req.cache === 'reload' || req.cache === 'no-store') {
      e.respondWith(fetch(new Request(req.url, { cache: 'no-store' })).then(function (n) {
        /* ٢٦ ديسمبر ٢٠٢٦: الكتابة كانت لأي رد same-origin، فملفات البيانات (JSON) كتبت نفسها
           فوق صفحة التطبيق. بقت لصفحة التطبيق نفسها (/defa3iyat/ أو /defa3iyat/index.html) وردّ HTML بس. */
        try {
          var isHome = (url.pathname === '/defa3iyat/' || url.pathname === '/defa3iyat/index.html');
          var isHtml = ((n && n.headers && n.headers.get('Content-Type')) || '').toLowerCase().indexOf('text/html') === 0;
          if (n && n.ok && isHome && isHtml) {
            var a = n.clone(), b = n.clone();
            caches.open(V).then(function (c) { c.put('index.html', a).catch(function () { }); c.put('./', b).catch(function () { }); }).catch(function () { });
          }
        } catch (y) { }
        return n;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (h) { return h || Response.error(); });
      }));
      return;
    }
  } catch (x) { }
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js?v=20261226-1055','/build-watch.js?v=20261226-1700'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  var isShell = /\.(html|js|css)(\?|$)/.test(url.pathname) || url.pathname.endsWith('/');
  var isDoc = req.mode === 'navigate' || /\.html(\?|$)/.test(url.pathname) || url.pathname.slice(-1) === '/';
  /* ٢٠ ديسمبر ٢٠٢٦ (نفس عيب بدع): الكود (js/css) كان بيتجاب من الكاش بـignoreSearch،
     فطلب app.js?v=<جديد> كان ممكن يرجّع نسخة قديمة مخزّنة مع HTML جديد.
     الكود بقى شبكة-أولًا مع كاش احتياطي؛ المستندات والبيانات زي ما هي. */
  var isCode = /\.(js|css)(\?|$)/.test(url.pathname) && req.mode !== 'navigate';
  if (isCode) {
    e.respondWith(fetch(req).then(function (r) { keep(req, r); return r; })
      .catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (h) {
          return (h && h.ok) ? h : Response.error();
        });
      }));
    return;
  }
  if (req.mode === 'navigate') healShell();
  if (isShell) {
    /* القشرة: الكاش أولًا (١٧ ديسمبر ٢٠٢٦). الكاش مربوط بالبيلد، فالبيلد الجديد = كاش جديد = تنزيل.
       الشبكة بس لو الكاش فاضي — كده مفيش محاولة شبكة تفشل أوفلاين ولا على واي فاي من غير نت. */
    e.respondWith((function () { var __cf = function () { return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit && hit.ok && (!isDoc || htmlOk(hit))) return hit;
      if (hit) drop(req);                       /* مدخل فاشل قديم: نشيله ونروح للشبكة */
      return fetch(req).then(function (r) {
        keep(req, r);
        return r;
      }).catch(function () { return caches.match('index.html', { ignoreSearch: true }).then(function (m) { return (m && (!isDoc || htmlOk(m))) ? m : offline(); }); });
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
