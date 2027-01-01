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
  var APP = 'chapter';
  var PREFIXES = ["ekhah-"];
  var SCOPE_PATH = '/chapter/';
  var DEPS = ["/boot-guard.js", "/update-pill.js", "/build-watch.js", "/vcons.css", "/shared/pageturn.js", "/shared/pageturn.css", "/shared/ui/reader.css", "/shared/ui/reader.js", "/sw-boot.js", "/v7.css", "/v7.js", "/shared/", "/fonts/"];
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

/* ===== كود التطبيق الأصلي كما هو ===== */
/* ═══════════════════════════════════════════════════════════════════
   نواة التخزين — النسخة المعيارية (٢٧ ديسمبر ٢٠٢٦)
   القاعدة اللي بتحكم كل حاجة هنا:
   • اسم الكاش = اسم البيلد بالظبط (CACHE = BUILD). مفيش كاش مشترك بين بيلدين.
   • مفتاح كل ملف في الكاش = الـURL النهائي بالظبط، بالـ?v= بتاعه.
     مفيش ignoreSearch في أي مكان: الـ?v= جزء من المفتاح، فملف اتغيّر
     الـ?v= بتاعه مبقاش ليه أي مفتاح قديم يخدمه.
   • التفعيل بيمسح كل كاش بتاع التطبيق ده مش البيلد الحالي، وبعدين clients.claim.
   • التنقّل شبكة-الأول، والكاش بديل أوفلاين.
   • كل حاجة الصفحة بتطلبها بتتخزّن بمفتاحها بالظبط، فالأوفلاين كامل بعد أول زيارة.
   ═══════════════════════════════════════════════════════════════════ */
const BUILD = 'chapter-20270101-103747';
const CACHE = 'ekhah-shell-chapter';                   /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا): اسم الكاش ثابت — البيلد في متغيّر بس، مش في الاسم. كاش جديد مع كل نشرة = تنزيل كامل كل مرة. */
const HOME = '/chapter/';
const HOME_HTML = HOME + 'index.html';
const OWN_PREFIXES = ['ekhah-'];         /* بادئات كاشات التطبيق ده (نفس بادئات shield) */
const KEEP = ['ch-bundles', 'ekhah-data', 'sw-heal'];                     /* كاشات مش مربوطة بالبيلد: بيانات/صور/علامة الإصلاح */
const SHELL = [
  './', 'index.html', '/shared/sfx-flag.js', 'crit-reader.css?v=chapter-20270101-103747',
  '/shared/ui/reader.css?v=chapter-reader-20261227-1235', '/build-watch.js?v=20261226-1700',
  'splash/1290x2796.png', 'splash/1179x2556.png', 'splash/1284x2778.png',
  'splash/1242x2688.png', 'splash/1170x2532.png', 'splash/1125x2436.png',
  'splash/828x1792.png', 'splash/750x1334.png', 'splash/1536x2048.png', 'splash/1668x2388.png',
  'splash/2048x2732.png', 'splash/1640x2360.png', 'splash/1620x2160.png',
  'splash/1488x2266.png', 'sync.js?v=chapter-20270101-103747', 'bible-dl.js?v=chapter-20270101-103747', 'manifest.webmanifest',
  'icons/favicon-48.png', 'icons/apple-touch-icon.png', '/privacy/',
  'v2.css?v=chapter-20270101-103747', 'hybrid.css?v=20261231-1910',
  'night-fix.css?v=chapter-20261225', 'ui-fix.css?v=chapter-20270101-103747',
  '/shared/ui/wheel.css?v=whl31-20261225-1225', 'wheels.css?v=chapter-20270101-103747',
  '/shared/ui/curtain-unified.css?v=cu9-20261225-2110',
  '/shared/ui/curtain-unified.js?v=cu10-20270101-0655', '/shared/pageturn.js?v=20261217-pt1',
  '/shared/ui/wheel.js?v=whl31-20261225-1225',
  '/shared/ui/reader.js?v=chapter-reader-20261231-1324', 'hybrid.js?v=20270101-060443',
  'app.js?v=chapter-20270101-103747', 'ch-more.js?v=chapter-20270101-103747', 'tools-extra.js?v=tlx1-20261226-1200',
  'app-p4.js?v=chapter-p4-20261224-2150', 'appbar.js', '/boot-guard.js',
  '/update-pill.js?v=20261226-1055', 'polish.js?v=chapter-20270101-103747', 'sfx/turn.mp3',
  'sfx/turn.webm', 'sfx/turn.ogg', '/v7.js?v=chapter-20270101-103747', 'aq.js',
  'books-index.json', 'icons/icon-192.png', 'fonts/naskh.woff2',
  'fonts/cairo-arabic-700.woff2', 'fonts/cairo-latin-700.woff2',
  'fonts/arefruqaa-arabic-700.woff2', 'fonts/arefruqaa-latin-700.woff2',
  'fonts/noto-greek-700.woff2', 'fonts/noto-hebrew-700.woff2', 'fonts/almarai-700.woff2',
  /* ٣١ ديسمبر ٢٠٢٦: أصول الصفحة اللي كانت بترجع ٥٠٤ أوفلاين (مقيسة على جهاز نضيف) */
  '/shared/ui/family-nav.js', '/shared/ui/fab-clearance.js', '/shared/ui/wide.js',
  'icons/hero.webp', 'icons/icon-192.webp',
  '/fonts/plex400.woff2', '/fonts/plex700.woff2', 'books.json'
];
/* ملفات كبيرة بتتخزن بعد التفعيل بهدوء، عشان التثبيت مايتأخرش */
const DEFER = [
  'fonts/cairo-arabic-700.woff2', 'fonts/naskh.woff2', 'fonts/arefruqaa-arabic-700.woff2',
  'sermons.json', 'books.json', 'data/tabs-index.json', 'data/df-index.json', 'data/enc-map.json', 'data/read-in.json', 'data/reading-plan.json',
  'bida3-data/index.json', 'bida3-data/refs.json', 'data/aq-chapter-map.json', 'data/bundle/manifest.json',
  'bida3-data/items/adoptionism.json', 'bida3-data/items/aerius.json',
  'bida3-data/items/anomoeanism.json', 'bida3-data/items/anthropomorphism.json',
  'bida3-data/items/apollinarianism.json', 'bida3-data/items/arianism.json',
  'bida3-data/items/docetism.json', 'bida3-data/items/donatism.json',
  'bida3-data/items/ebionism.json', 'bida3-data/items/encratism.json',
  'bida3-data/items/eutychianism.json', 'bida3-data/items/gnosticism.json',
  'bida3-data/items/god-attributes.json', 'bida3-data/items/god-existence.json',
  'bida3-data/items/god-incomprehensible.json', 'bida3-data/items/god-names.json',
  'bida3-data/items/god-unity.json', 'bida3-data/items/iconoclasm.json',
  'bida3-data/items/inc-annunciation.json', 'bida3-data/items/inc-sinless.json',
  'bida3-data/items/inc-testimonies.json', 'bida3-data/items/inc-theotokos.json',
  'bida3-data/items/inc-two-natures.json', 'bida3-data/items/incarnation.json',
  'bida3-data/items/judaizing.json', 'bida3-data/items/macedonianism.json',
  'bida3-data/items/manichaeism.json', 'bida3-data/items/marcionism.json',
  'bida3-data/items/messalianism.json', 'bida3-data/items/millenarianism.json',
  'bida3-data/items/modalism.json', 'bida3-data/items/monothelitism.json',
  'bida3-data/items/montanism.json', 'bida3-data/items/nestorianism.json',
  'bida3-data/items/novatianism.json', 'bida3-data/items/origenism.json',
  'bida3-data/items/pelagianism.json', 'bida3-data/items/redemption.json',
  'bida3-data/items/simony.json', 'bida3-data/items/spirit.json',
  'bida3-data/items/tri-creed.json', 'bida3-data/items/tri-father.json',
  'bida3-data/items/tri-son.json', 'bida3-data/items/tri-spirit.json',
  'bida3-data/items/tri-unity.json', 'bida3-data/items/trinity.json', 'books.json',
  'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png',
  'icons/hero.webp', 'icons/icon-192.webp', 'data/bundle/hashes.json',
  'fonts/cairo-latin-700.woff2', 'fonts/arefruqaa-latin-700.woff2',
  'fonts/noto-hebrew-700.woff2', 'fonts/noto-greek-700.woff2', 'data/bundle/kjv-1.json.gz',
  'data/bundle/kjv-2.json.gz', 'data/bundle/kjv-3.json.gz', 'data/bundle/kjv-4.json.gz',
  'data/bundle/kjv-5.json.gz', 'data/bundle/kjv-6.json.gz', 'data/bundle/kjv-7.json.gz'
];
/* بيانات المحتوى: كاش مستقل عن البيلد، والشبكة الأول عشان التحديث اليومي يوصل. */
const DATA_CACHE = 'ekhah-data';

/* ١ يناير ٢٠٢٧ (أوفلاين): حزم الكتاب (data/bundle · data/light) التطبيق بيخزّنها في
   كاش ch-bundles، والـSW ما كانش بيقرا منه — فأوفلاين كان بيرجّع ٥٠٤ على نص السفر.
   بنقرا منه هنا، بالمسند بالحرف وبالمسار لو الـ?v= اختلف. */
async function bundlesGet(req, url) {
  try {
    var c = await caches.open('ch-bundles');
    var h = await c.match(req);
    if (h) return h;
    var ks = await c.keys();
    for (var i = ks.length - 1; i >= 0; i--) {
      if (new URL(ks[i].url).pathname === url.pathname) { var h2 = await c.match(ks[i]); if (h2) return h2; }
    }
  } catch (e) { }
  return null;
}


/* ١ يناير ٢٠٢٧ (أوفلاين · قرار أبونا): أول ما حزمة سفر تتكاش، بنسخّن رفقاءها في الخلفية —
   روابط الآيات (vl) والمراجع (xr) وvxc وvx والمقدمة الخفيفة (light). بأولوية منخفضة،
   كل ملف لوحده (فشل واحد ما يوقفش الباقي)، ومش بنحاول أصلًا لو الجهاز أوفلاين. */
function warmSiblings(url) {
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    var m = url.pathname.match(/\/data\/(bundle|light)\/chapter-([a-z0-9]+)-(\d+)\.json\.gz$/);
    if (!m) return;
    var book = m[2], ch = m[3], base = url.origin + '/chapter/';
    var list = [
      base + 'data/bundle/vl-' + book + '.json.gz',
      base + 'data/bundle/xr-' + book + '.json.gz',
      base + 'data/bundle/vxc-' + book + '-' + ch + '.json.gz',
      base + 'data/bundle/vx-' + book + '.json.gz',
      base + 'data/light/' + book + '-' + ch + '.json.gz'
    ];
    list.forEach(function (u) {
      fetch(new Request(u, { cache: 'no-cache', credentials: 'same-origin' }))
        .then(function (r) { if (r && r.ok) return caches.open('ch-bundles').then(function (c) { return c.put(u, r.clone()); }); })
        .catch(function () { });
    });
  } catch (e) { }
}

async function dataAsset(req, url) {
  /* ٣١ ديسمبر ٢٠٢٦ (حجم): حزم الكتاب (/data/bundle/ و/data/light/) التطبيق بيخزّنها
     في كاش ch-bundles. كانت بتتخزن كمان هنا في ekhah-data — نسختين من نفس الملف،
     وده ضاعف التسخين (مقيس: ١٥٥٣ مفتاح في الاتنين). بنسيب نسخة واحدة. */
  var _ownBundle = !!(url && /\/data\/(bundle|light)\//.test(url.pathname));
  var hit = null;
  try { var d = await caches.open(DATA_CACHE); hit = await d.match(req); } catch (e) { }
  if (!hit) hit = await shellGet(req);
  if (!hit && _ownBundle) hit = await bundlesGet(req, url);
  /* ١ يناير ٢٠٢٧: أي ملف بيانات متخزّن في القشرة لازم يطابق بالمسار كمان —
     ?b= / ?v= مختلف كان بيرجّع ٥٠٤ أوفلاين (مقيس: read-in.json). */
  if (!hit) { try { hit = await matchOrPath(await caches.open(CACHE), req); } catch (e) { } }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return hit || emptyRes('application/json; charset=utf-8');
  }
  try {
    var res = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
    if (res && res.ok && res.type === 'basic') {
      try { if (!_ownBundle) { var d2 = await caches.open(DATA_CACHE); await d2.put(req, res.clone()); } } catch (e) { }
      if (_ownBundle) warmSiblings(url);
      return res;
    }
  } catch (e) { }
  return hit || emptyRes('application/json; charset=utf-8');
}

const NAV_MS = 2500;                       /* مهلة التنقّل قبل ما نرجع الكاش */

function bustReq(req) {
  var u = req.url, sep = u.indexOf('?') < 0 ? '?' : '&';
  return new Request(u + sep + 'b=' + encodeURIComponent(BUILD), { cache: 'no-store' });
}
function offline() {
  return new Response(OFFLINE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
function emptyRes(type) {
  return new Response('', { status: 504, statusText: 'offline', headers: { 'Content-Type': type } });
}
function isHtml(res) {
  try { return ((res.headers.get('Content-Type') || '').toLowerCase().indexOf('text/html') === 0); } catch (e) { return false; }
}
function later(ms, v) { return new Promise(function (r) { setTimeout(function () { r(v); }, ms); }); }
function fresh(req) { return new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }); }
function ownName(n) {
  for (var i = 0; i < OWN_PREFIXES.length; i++) if (String(n).indexOf(OWN_PREFIXES[i]) === 0) return true;
  return false;
}
function isHomeUrl(url) { return url.pathname === HOME || url.pathname === HOME_HTML; }

/* (٣) القراءة من كاش البيلد بمفتاح بالظبط — من غير ignoreSearch */
async function shellGet(key) {
  try { var c = await caches.open(CACHE); return (await c.match(key)) || null; } catch (e) { return null; }
}
async function shellPut(key, res) {
  try { var c = await caches.open(CACHE); await c.put(key, res); } catch (e) { }
}
async function shellOf() { return (await shellGet(HOME_HTML)) || (await shellGet(HOME)); }

/* ٣١ ديسمبر ٢٠٢٦ (تنضيف مرة واحدة): النسخة المكررة من حزم الكتاب كانت بتتخزن في
   ekhah-data كمان (نفس ملفات /data/bundle/ و/data/light/ اللي في ch-bundles)،
   وده ضاعف حجم التسخين (مقيس: ١٥٥٣ مفتاح مكرر). بنمسح المكرر مرة واحدة بس،
   وبنعلّم في كاش sw-heal عشان مايتكررش. ch-bundles وأي كاش تاني ما بيتلمسوش،
   وأي فشل هنا ما بيكسرش التفعيل. */
async function dedupeBundles() {
  try {
    var fc = await caches.open('sw-heal');
    var FLAG = 'dedupe-bundles-v2';
    /* ٣١ ديسمبر ٢٠٢٦: بقى بيتنفّذ في كل تفعيل (مش مرة واحدة). السبب المقيس: بعد أول تنضيف
       (١٥٥٣ → ١٠٠٢ مفتاح) رجعت مفاتيح تانية في نفس الجلسة من طلبات كانت شغالة وقت التفعيل،
       والعلامة منعتها من التنضيف تاني. التنضيف رخيص (مسح مفاتيح، من غير شبكة) وآمن،
       فالأفضل يتنفّذ مع كل بيلد. ch-bundles ما بيتلمسش. */
    try { if (await fc.match(FLAG)) { /* العلامة للتوثيق بس — مش شرط تنفيذ */ } } catch (e) { }
    try {
      var d = await caches.open(DATA_CACHE);
      var ks = await d.keys();
      await Promise.all(ks.map(function (k) {
        try {
          var p = new URL(k.url).pathname;
          if (p.indexOf('/data/bundle/') !== -1 || p.indexOf('/data/light/') !== -1) {
            return d.delete(k).catch(function () { return false; });
          }
        } catch (e) { }
        return null;
      }));
    } catch (e) { }
    try { await fc.put(FLAG, new Response(String(Date.now()))); } catch (e) { }
  } catch (e) { }
}

/* (١) المسح: كل كاش بتاع التطبيق ده ومش البيلد الحالي بيتشال.
   كاشات التطبيقات التانية على نفس الأصل عمرها ما بتتلمس، والكاشات اللي في KEEP بتفضل. */
async function sweep() {
  /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا): مفيش مسح للكاش. بنشيل بس المدخلات اللي الـURL بتاعها
     مش في قائمة الأصول الحالية (SHELL)، وأي كاش قديم من أيام «الكاش باسم البيلد». */
  /* ٣١ ديسمبر ٢٠٢٦: المسح بالمسار كان بيمسح أصول لسه الصفحة بتطلبها
     (زي family-nav.js و fab-clearance.js اللي اتضافوا بعد قايمة SHELL)،
     وبعدها الـSW بيرد أوفلاين بجسم فاضي = تطبيق أبيض. القايمة بقت:
     SHELL + DEFER + كل أصل مذكور في index.html المخزّن. */
  var want = {};
  function wantAdd(u) { try { want[new URL(u, self.location.href).pathname] = 1; } catch (e) { } }
  SHELL.forEach(wantAdd);
  DEFER.forEach(wantAdd);
  try {
    var _home = await shellOf();
    if (_home) {
      var _html = await _home.text();
      var _re = /(?:src|href)\s*=\s*["']([^"']+)["']/g, _m;
      while ((_m = _re.exec(_html))) {
        var _p = _m[1];
        if (!_p || _p.charAt(0) === '#' || _p.indexOf('data:') === 0) continue;
        try { want[new URL(_p, self.location.href).pathname] = 1; } catch (e) { }
      }
    }
  } catch (e) { }
  try {
    var c = await caches.open(CACHE);
    var keys = await c.keys();
    await Promise.all(keys.map(function (k) {
      try { if (!want[new URL(k.url).pathname]) return c.delete(k).catch(function () { return false; }); } catch (e) { }
      return null;
    }));
  } catch (e) { }
  try {
    var names = await caches.keys();
    await Promise.all(names.map(function (n) {
      if (n === CACHE || KEEP.indexOf(n) >= 0) return null;
      if (!ownName(n)) return null;
      if (n.indexOf('ekhah-shell-') !== 0) return null;      /* كاشات البيانات والبنلات بتفضل */
      return caches.delete(n).catch(function () { return false; });
    }));
  } catch (e) { }
}

/* حرس القشرة (١٤ ديسمبر ٢٠٢٦): ممنوع نمسح كاش قديم قبل ما نتأكد إن كاش البيلد الجديد
   فيه صفحة البيت. لو التثبيت رجع ناقص (نت ضعيف/أوفلاين) بننقل القشرة من أحدث كاش قديم
   الأول، عشان التنقّل ما يقعش على صفحة «التطبيق ما فتحش صح». */
async function shellGuard() {
  try {
    if (await shellOf()) return true;
    var olds = (await caches.keys()).filter(function (k) { return ownName(k) && k !== CACHE; });
    for (var i = 0; i < olds.length; i++) {
      try {
        var oc = await caches.open(olds[i]);
        var keys = await oc.keys();
        for (var j = 0; j < keys.length; j++) {
          try { var v = await oc.match(keys[j]); if (v && v.ok) await shellPut(keys[j], v); } catch (e) { }
        }
      } catch (e) { }
      if (await shellOf()) return true;
    }
    return false;
  } catch (e) { return false; }
}

/* إصلاح ذاتي للقشرة: iOS بيمسح الكاش من غير ما يمسح الـSW. لو التنقّل لقى القشرة ناقصة،
   بنعيد تعبئتها مرة واحدة كل ٦ ساعات (العلامة في كاش sw-heal اللي في KEEP). */
var healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    if (await shellOf()) return;
    var fc = await caches.open('sw-heal');
    var flag = 'heal-' + BUILD;
    var prev = await fc.match(flag);
    var last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    var c = await caches.open(CACHE);
    await Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'no-cache' })).catch(function () { }); }));
    /* ٣١ ديسمبر ٢٠٢٦: العلامة بعد النجاح بس — قبل كده كانت بتتحط قبل المحاولة،
       فأول فتحة أوفلاين بتحرق الـ٦ ساعات والجهاز يفضل من غير قشرة. */
    if (await shellOf()) await fc.put(flag, new Response(String(Date.now())));
  } catch (e) { } finally { healing = false; }
}

/* (٤) التثبيت: القشرة بالـURLs النهائية بالظبط، وكل ملف لوحده (ملف ناقص مايفشلش التثبيت كله) */
self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    var c = await caches.open(CACHE);
    /* ١ يناير ٢٠٢٧: DEFER (ملفات البيانات الصغيرة، ٤.٠ ميجا / ٧٧ ملف) بتتكاش وقت
       التثبيت. السبب المقيس: ٩ ثواني أونلاين على جهاز نضيف = صفر ملف بيانات في
       الكاش، وكل طلبات القراية أوفلاين بترجع ٥٠٤. */
    await Promise.all(SHELL.concat(DEFER).map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
    }));
    await shellGuard();

    /* (٢) skipWaiting بعد ما القشرة خلصت — shield بيأجّلها لآخر التثبيت */
    await self.skipWaiting();
  })());
});

self.addEventListener('message', function (e) {
  try { if (e.data === 'skip' || (e.data && e.data.type === 'SKIP_WAITING')) self.skipWaiting(); } catch (x) { }
});

/* (١+٢) التفعيل: حرس القشرة، مسح كل كاش مش البيلد الحالي، وبعدين التحكم في الصفحات */
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    await shellGuard();
    await sweep();
    try { await dedupeBundles(); } catch (e) { }   /* تنضيف المكرر — ما بيكسرش التفعيل */
    await self.clients.claim();
    /* الملفات الكبيرة بعد التفعيل بهدوء */
    try { e.waitUntil(warmDefer()); } catch (x) { }
  })());
});

/* ١ يناير ٢٠٢٧: warmDefer متنادية في التفعيل (سطر ٤٤٢) ومش متعرّفة في الملف خالص،
   فالـReferenceError كان بيتاكل في try/catch وملفات DEFER عمرها ما اتخزنت. */
async function warmDefer() {
  try {
    var c = await caches.open(CACHE);
    for (var i = 0; i < DEFER.length; i++) {
      try {
        var k = new URL(DEFER[i], self.location.href).href;
        if (await c.match(k)) continue;
        var r = await fetch(new Request(k, { cache: 'reload' }));
        if (r && r.ok && r.type === 'basic') await c.put(k, r);
      } catch (e) { }
    }
  } catch (e) { }
}

/* فحص البيلد (build-watch): لازم يقرأ الشبكة مش الكاش، والرد الطازة بيصلّح القشرة تحت مفتاحيها */
async function buildProbe(req, url) {
  try {
    var n = await fetch(fresh(req));
    if (n && n.ok && isHtml(n) && isHomeUrl(url)) {
      await shellPut(HOME_HTML, n.clone());
      await shellPut(HOME, n.clone());
    }
    return n;
  } catch (e) {
    var h = await shellOf();
    return h || emptyRes('text/html; charset=utf-8');
  }
}

/* (٥) التنقّل: شبكة-الأول، والكاش بديل. أوفلاين: الكاش على طول من غير محاولة شبكة. */
/* ١ يناير ٢٠٢٧: بحث احتياطي عن صفحة البيت في كاشات التطبيق نفسه.
   سباق تغيير البيلد: sweep بيمسح كاش البيلد القديم والجديد لسه فاضي، فالقشرة تبقى مش
   موجودة والتطبيق يطلع صفحة «ما فتحش». الدالة دي مابتتناداش غير لما القشرة مش موجودة. */
async function shellFromAnyCache() {
  try {
    var names = await caches.keys();
    var PRE = OWN_PREFIXES;
    for (var i = 0; i < names.length; i++) {
      var n = String(names[i]);
      if (n === CACHE) continue;
      var own = false;
      for (var k = 0; k < PRE.length; k++) if (n.indexOf(PRE[k]) === 0) { own = true; break; }
      if (!own) continue;
      try {
        var c = await caches.open(n);
        var hit = (await c.match(HOME_HTML)) || (await c.match(HOME)) || (await c.match('index.html')) || (await c.match('./'));
        if (hit) return hit;
      } catch (e) { }
    }
    /* ملاذ أخير: كاش البيت (hub-shell-*) فيه نسخة من صفحة كل تطبيق.
       قراءة بس — مفيش أي كتابة في كاش البيت. بيتدوّر بعد كل كاشات التطبيق. */
    for (var j = 0; j < names.length; j++) {
      var hn = String(names[j]);
      if (hn.indexOf('hub-shell-') !== 0) continue;
      try {
        var hc = await caches.open(hn);
        var h2 = (await hc.match('index.html')) || (await hc.match('./'));
        if (h2) return h2;
      } catch (e3) { }
    }
  } catch (e2) { }
  return null;
}

async function navigation(req) {
  /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا): الكاش فورًا — أبونا ما يستناش الشبكة ولا مرة —
     والتحديث في الخلفية (stale-while-revalidate). الشبكة بتحصل في نفس الوقت بس مش
     بتعطّل العرض. لو مفيش كاش خالص: نستنى الشبكة، وبعدها الأوفلاين. */
  var cached = await shellOf();
  /* ١ يناير ٢٠٢٧: لو القشرة مش موجودة (سباق بيلد) بندوّر في كاشات التطبيق التانية قبل ما نستسلم */
  if (!cached) cached = await shellFromAnyCache();
  if (!cached) healShell();
  var net = fetch(bustReq(req)).then(function (r) {
    if (r && r.ok && isHtml(r)) {
      shellPut(HOME_HTML, r.clone());
      shellPut(HOME, r.clone());
    }
    return r;
  }).catch(function () { return null; });
  if (cached) { net.catch(function () { }); return cached; }
  var only = await net;
  return (only && only.ok) ? only : offline();
}

/* الملفات: الكاش بمفتاحه بالظبط، والشبكة لو المفتاح مش موجود.
   البيلد الجديد = كاش جديد = تنزيل، فالملفات اللي في الكاش مضمونة إنها بتاعة البيلد ده. */
async function asset(req, url) {
  var c;
  try { c = await caches.open(CACHE); } catch (e) { return emptyRes('text/plain; charset=utf-8'); }
  var hit = null;
  try { hit = await matchOrPath(c, req); } catch (e) { }
  if (hit) return hit;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return missFor(url);
  try {
    var res = await fetch(fresh(req));
    if (res && res.ok && res.type === 'basic') {
      try { await c.put(req, res.clone()); } catch (e) { }
      return res;
    }
  } catch (e) { }
  return missFor(url);
}
/* ٣١ ديسمبر ٢٠٢٦ (نفس عيب الدفاعيات): لو مفتاح النسخة بالظبط مش في الكاش، الرد الفاضي
   على سكربت/ستايل بيسيب التطبيق فاضي لحظة التحديث. بنرجّع أي نسخة مخزّنة من نفس المسار. */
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
async function missFor(url) {
  /* أي نسخة مخزّنة من نفس المسار قبل أي رد فاضي */
  try { var _h = await anyCached(new Request(url.href)); if (_h) return _h; } catch (e) { }
  var p = url.pathname;
  if (/\.css$/i.test(p)) return emptyRes('text/css; charset=utf-8');
  if (/\.m?js$/i.test(p)) return emptyRes('text/javascript; charset=utf-8');
  if (/\.json$/i.test(p)) return emptyRes('application/json; charset=utf-8');
  if (/\.webmanifest$/i.test(p)) return emptyRes('application/manifest+json; charset=utf-8');
  if (/\.(woff2?|ttf|otf)$/i.test(p)) return emptyRes('font/woff2');
  if (/\.(png|webp|jpe?g|gif|svg|ico)$/i.test(p)) return emptyRes('image/png');
  if (/\.html$/i.test(p)) return offline();
  return emptyRes('application/octet-stream');
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (x) { return; }
  if (url.origin !== location.origin) return;

  /* ٢٥ ديسمبر ٢٠٢٦: فحص البيلد لازم يقرأ الشبكة — الـSW كان بيرد من الكاش،
     فالمقارنة تبقى «قديم × قديم» والجهاز يعلق على بيلد قديم. */
  var probe = false;
  try {
    probe = req.headers.get('X-Build-Check') === '1' || req.cache === 'no-store' ||
      req.cache === 'reload' || req.cache === 'no-cache';
  } catch (x) { }
  if (probe) { e.respondWith(buildProbe(req, url)); return; }

  if (req.mode === 'navigate') { e.respondWith(navigation(req)); return; }
  /* بيانات المحتوى: الشبكة الأول دايمًا (بتتحدّث من غير بيلد)، والكاش احتياطي أوفلاين. */
  if (url.pathname.indexOf('/data/') !== -1 || url.pathname.indexOf('/bida3-data/') !== -1) { e.respondWith(dataAsset(req, url)); return; }
  e.respondWith(asset(req, url));
});

/* ١ يناير ٢٠٢٧ (أوفلاين): مطابقة الكاش تتجاهل الـquery.
   لو المفتاح بالحرف مش موجود، بندوّر بنفس المسار — عشان أي تغيير في ?v= ما يكسرش الأوفلاين.
   ولو الطلب صفحة HTML، بنرجّع index.html من الكاش. */
async function _byPath(c, url) {
  try {
    var keys = await c.keys();
    for (var i = keys.length - 1; i >= 0; i--) {
      var k = new URL(keys[i].url);
      if (k.pathname === url.pathname) { var h = await c.match(keys[i]); if (h) return h; }
    }
    if (/\.html?$/.test(url.pathname) || /\/$/.test(url.pathname)) {
      for (var j = keys.length - 1; j >= 0; j--) {
        if (/\/index\.html$/.test(new URL(keys[j].url).pathname)) { var h2 = await c.match(keys[j]); if (h2) return h2; }
      }
    }
  } catch (e) { }
  return null;
}
async function matchOrPath(c, req) {
  var h = null;
  try { h = await c.match(req); } catch (e) { }
  if (h) return h;
  var u; try { u = new URL(req.url || req); } catch (e) { return null; }
  return _byPath(c, u);
}
