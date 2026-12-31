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
  var APP = 'siyagha';
  var PREFIXES = ["kapsula-editor-shell-", "kapsula-editor-imm-"];
  var SCOPE_PATH = '/kapsula-editor/';
  var DEPS = ["/update-pill.js", "/shared/datewheel.js?v=capsule-20261228-1215", "/shared/datewheel.css?v=capsule-20261228-1215", "/vcons.css?v=1", "/boot-guard.js", "/build-watch.js"];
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
  function failResponse(req) {
    if (req && req.mode === 'navigate') return offlinePage();
    return new Response('', { status: 504, statusText: 'offline' });
  }
  /* ٣١ ديسمبر ٢٠٢٦: قبل الرد الفاضي، أقرب نسخة مخزّنة من نفس المسار */
  async function failOrNear(req) {
    if (req && req.mode === 'navigate') return offlinePage();
    var near = await anyCached(new URL(req.url));
    return near || failResponse(req);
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
        return failOrNear(req);
      }
      return withHeaders(res);
    }, function () { return failOrNear(req); });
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
        _resp(Promise.resolve(failOrNear(req)));
      }
    }, opts);
  };
})();

'use strict';
/* PATCH52 الكاش: GitHub Pages مش بيسمح برؤوس Cache-Control مخصّصة، فالملفات الثابتة
   بقت بأسماء فيها hash والـservice worker بيخدّمها cache-first من غير أي revalidation.
   الـhtml بيفضل network-first بـmax-age قصير من السيرفر (600 ثانية). */
const BUILD = 'kapsula-editor-20261231-155332';

/* b17: طلب متجاوز لكاش المتصفح والـCDN، والكاش احتياطي أوفلاين. */
function bustReq(req) {
  var u = req.url, sep = u.indexOf('?') < 0 ? '?' : '&';
  return new Request(u + sep + 'b=' + encodeURIComponent(BUILD), { cache: 'no-store' });
}
const SHELL = 'kapsula-editor-shell-' + BUILD;
const IMMC = 'kapsula-editor-imm-' + BUILD;
const PREV = ['kapsula-editor-shell-b19c40d7e2', 'kapsula-editor-imm-b19c40d7e2', 'kapsula-editor-shell-143611bfdb', 'kapsula-editor-shell-0fd050aab8', 'kapsula-editor-shell-c56a224f3b', 'kapsula-editor-shell-c1ed140637', 'kapsula-editor-imm-c1ed140637', 'kapsula-editor-shell-d38d5ad921', 'kapsula-editor-imm-d38d5ad921', 'kapsula-editor-shell-a1c77d354c', 'kapsula-editor-imm-a1c77d354c', 'kapsula-editor-shell-b8a156e48c', 'kapsula-editor-imm-b8a156e48c', 'a4ebf5f6b5', 'c6573d043a', 'kapsula-editor-shell-88719b55c8', 'kapsula-editor-imm-88719b55c8', 'kapsula-editor-shell-a6e65668be', 'kapsula-editor-imm-a6e65668be', 'kapsula-editor-shell-b3393becea-rb1', 'kapsula-editor-imm-b3393becea-rb1', 'kapsula-editor-shell-4bbc1e27a3', 'kapsula-editor-imm-4bbc1e27a3', 'kapsula-editor-shell-b3393becea', 'kapsula-editor-imm-b3393becea', 'kapsula-editor-shell-1d08a08c90', 'kapsula-editor-imm-1d08a08c90', 'kapsula-editor-shell-302429fc47', 'kapsula-editor-imm-302429fc47', 'kapsula-editor-shell-97ab39007d', 'kapsula-editor-imm-97ab39007d', 'kapsula-editor-shell-2c0d6719bd', 'kapsula-editor-imm-2c0d6719bd', 'kapsula-editor-shell-3f3af1ce68', 'kapsula-editor-imm-3f3af1ce68', 'kapsula-editor-shell-437b019223', 'kapsula-editor-imm-437b019223', 'kapsula-editor-shell-2aa5c0f0ee', 'kapsula-editor-imm-2aa5c0f0ee', 'kapsula-editor-shell-cfe9d737fa', 'kapsula-editor-imm-cfe9d737fa', 'kapsula-editor-shell-7a7151116b', 'kapsula-editor-imm-7a7151116b']; /* النسخة القديمة تفضل للصفحات المفتوحة */
const IMMUTABLE = ['/vcons.css?v=1',
  'fonts/amiri-400.c35e08d6.woff2',
  'fonts/amiri-700.eab4a738.woff2',
  'fonts/aref-ruqaa.616342d1.woff2',
  'fonts/noto-kufi-black.b5a03333.woff2',
  'fonts/tajawal-53a4dddb.woff2',
  'fonts/almarai-47f3fafc.woff2',
  'fonts/plex-5b5cb220.woff2',
  'fonts/katibeh-58c3c4a9.woff2',
  'photos/abouna.29b9593d.webp',
  'favicon-32.5395fd35.png',
  '6-app-icon-192.png',
  '5-app-icon-512.png',
  '7-app-icon-180.png',
  'manifest.webmanifest'
];
const scopeURL = function(p){ return new URL(p, self.registration.scope).href; };
const IMMSET = {};
IMMUTABLE.forEach(function(p){ IMMSET[scopeURL(p)] = 1; });
/* ٢٧ ديسمبر ٢٠٢٦: القشرة بتتولّد من index.html بالـURL النهائي بالظبط (بالـ?v= بتاعه)،
   فكل ملف الصفحة بتطلبه بيتخزن بمفتاحه الصح — قبل كده كانت قايمة صغيرة ثابتة
   وفيها بصمة gold.css قديمة. الخطوط والملفات المشتركة زي ما هي. */
const SHELLFILES = [
  '/build-watch.js', '/boot-guard.js', 'fonts/amiri-400.c35e08d6.woff2',
  'fonts/amiri-700.eab4a738.woff2', 'manifest.webmanifest', 'splash/v2-1320x2868.png',
  'splash/v2-1206x2622.png', 'splash/v2-1290x2796.png', 'splash/v2-1179x2556.png',
  'splash/v2-1170x2532.png', 'splash/v2-1080x2340.png', 'splash/v2-1284x2778.png',
  'splash/v2-1242x2688.png', 'splash/v2-1125x2436.png', 'splash/v2-828x1792.png',
  'splash/v2-750x1334.png', 'splash/v2-1488x2266.png', 'splash/v2-1536x2048.png',
  'splash/v2-1620x2160.png', 'splash/v2-1640x2360.png', 'splash/v2-1668x2224.png',
  'splash/v2-1668x2388.png', 'splash/v2-2048x2732.png', 'splash/v2-1668x2420.png',
  'splash/v2-2064x2752.png', 'favicon-32.5395fd35.png', '7-app-icon-180.png',
  '/shared/datewheel.css?v=capsule-20261228-1215', 'gold.css?v=kapsula-editor-20261227-1800',
  '/v7.css?v=v7-20261220-1425', 'ks8.css?v=ks8-20261227-1800', '/shared/datewheel.js?v=capsule-20261228-1215',
  'siyagha-mark-96.png', '/privacy/', '/update-pill.js?v=20261225-2340',
  '/sw-boot.js?v=20261225-2340', '/v7.js?v=v7-20261220-1425', 'fonts/cairo.woff2',
  'fonts/harmattan.woff2', 'fonts/lateef.woff2', 'fonts/noto-naskh.woff2',
  'fonts/reem-kufi.woff2', 'fonts/scheherazade.woff2'
];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(SHELL).then(function(c){
    return Promise.all(SHELLFILES.map(function(u){
      return c.add(new Request(u, { cache: 'no-cache' })).catch(function(){});
    }).concat([]));
  }));
  self.skipWaiting();
});
function warm(){
  return caches.open(IMMC).then(function(c){
    return Promise.all(IMMUTABLE.map(function(p){
      if (p.indexOf('aref-ruqaa') >= 0) return 0; /* خط القول الآبائي بيتحمّل عند الحاجة بس */
      var u = scopeURL(p);
      return c.match(u).then(function(hit){
        if(hit) return 0;
        return fetch(u,{credentials:'same-origin'}).then(function(r){ if(r && r.ok) return c.put(u,r); }).catch(function(){});
      }).catch(function(){});
    }));
  });
}
self.addEventListener('message', function(e){
  if(e.data === 'skip') return self.skipWaiting();
  if(e.data && e.data.type === 'warm') e.waitUntil(warm());
});
self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    for (const k of await caches.keys()) {
      if ((k.indexOf('kapsula-editor-shell-') === 0 || k.indexOf('kapsula-editor-imm-') === 0) && k !== SHELL && k !== IMMC) await caches.delete(k);
    }
    await self.clients.claim();
  })());

  /* 18 ديسمبر 2026: التحكم في الصفحات بعد التنظيف والتحميل المسبق */
  try { e.waitUntil(self.clients.claim()); } catch (err) { }
});

/* إصلاح ذاتي للقشرة: iOS بيمسح الكاش من غير ما يمسح الـSW. لو التنقل لقى القشرة ناقصة،
   بنعيد تعبئتها مرة واحدة. العلامة بتتحفظ في كاش منفصل (sw-heal) وبتتشال بعد النجاح،
   فمفيش تكرار في كل تنقل — ولو الكاش اتمسح تاني، العلامة بتكون اتمسحت معاه فيشتغل تاني.
   مقصور على نطاق /kapsula-editor/ وملفاته بس. */
const HEAL_FILES = ['index.html', '/update-pill.js'];
let healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    const c = await caches.open(SHELL);
    const has = (await c.match('index.html')) || (await c.match('./'));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'siyagha-' + SHELL;
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    try {
      const c2 = await caches.open(SHELL);
      await Promise.all(HEAL_FILES.map(function (u) { return c2.add(new Request(u, { cache: 'no-cache' })).catch(function () { return 0; }); }));
    } catch (e) { }
  } catch (e) { } finally { healing = false; }
}

self.addEventListener('fetch', function(e){
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js','/build-watch.js'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  if (req.mode === 'navigate') {
    healShell();
    /* PATCH53 التنقل بيتخطى كاش المتصفح والـCDN (GitHub Pages بيدّي html ماكس-إيدج ٦٠٠ ثانية)،
       فالنسخة الجديدة بتوصل أول فتحة على النت مش بعد عشر دقايق. الأوفلاين لسه من الكاش. */
    e.respondWith(Promise.race([
      fetch(bustReq(req)).then(function(r){
        if (r && r.ok) caches.open(SHELL).then(function(c){ c.put('index.html', r.clone()); });
        return r;
      }),
      new Promise(function(res){ setTimeout(function(){ res(null); }, 1200); })
    ]).then(function(r){
      if (r) return r;
      return caches.open(SHELL).then(function(c){ return c.match('index.html'); }).then(function(h){ return h || c.match('./'); });
    }).catch(function(){
      return caches.open(SHELL).then(function(c){ return c.match('index.html').then(function(h){ return h || c.match('./'); }); });
    }));
    return;
  }
  if (IMMSET[url.href]) {
    e.respondWith(caches.open(IMMC).then(function(c){
      return c.match(url.href).then(function(hit){
        return hit || fetch(req).then(function(n){ if (n && n.ok && n.type === 'basic') c.put(url.href, n.clone()); return n; });
      });
    }));
    return;
  }
  /* b17: الكود (CSS/JS) الشبكة الأول بمهلة، والكاش احتياطي. */
  if (/\.(css|js)$/.test(url.pathname)) {
    e.respondWith(Promise.race([
      fetch(bustReq(req)),
      new Promise(function (_, rej) { setTimeout(function () { rej(new Error('net-timeout')); }, 1200); })
    ]).then(function (n) {
      if (n && n.ok && n.type === 'basic') caches.open(SHELL).then(function (c) { c.put(req, n.clone()); }).catch(function () { });
      return n;
    }).catch(function () {
      return caches.open(SHELL).then(function (c) { return c.match(req); }).then(function (h) { return h || Response.error(); });
    }));
    return;
  }
  e.respondWith(caches.open(SHELL).then(function(c){
    return c.match(req).then(function(r){
      return r || fetch(req).then(function(n){ if (n && n.ok && n.type === 'basic') c.put(req, n.clone()); return n; });
    });
  }));
});
