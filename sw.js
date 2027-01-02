/* ═══════════════════════════════════════════════════════════════════
   shield v1 — طبقة الحماية والفصل المشتركة لكل service workers
   تتكتب أول الملف قبل أي كود تاني. وظيفتها ٤ حاجات:
   1) ممنوع أي SW يمسح كاش مش بتاعه (حتى لو الكود بتاعه غلط).
   2) ممنوع skipWaiting قبل ما التثبيت (تخزين القشرة) يخلص.
   3) الـSW بيتعامل مع طلبات نطاقه هو بس + تبعياته المسجّلة، ومش بيرجّع
      خطأ شبكة أبدًا للصفحة (لازم Response حقيقي دايمًا).
   4) أي صفحة HTML بتخرج من الـSW بتاخد هيدرز أمان (CSP وغيره).
   ═══════════════════════════════════════════════════════════════════ */
var hadController = false;
try { hadController = !!(self.registration && self.registration.active); } catch (e) { }

(function () {
  'use strict';
  var APP = 'personal';
  var PREFIXES = ["hub-shell-"];
  var SCOPE_PATH = '/';
  var DEPS = ["/vcons.css", "/shared/", "/v7.css", "/v7.js", "/sw-boot.js", "/fonts/", "/offline-warm.js", "/offline-manifest.json"];
  var EXCLUDE = ["/agpeya/", "/apps/", "/aqida/", "/ayat/", "/bible-characters/", "/bida3/", "/chapter/", "/defa3iyat/", "/diag/", "/drasat/", "/kapsula/", "/kapsula-editor/", "/kapsulat/", "/katamares/", "/khalas/", "/khoulagy/", "/kitab-eldin/", "/occasions/", "/p-oudq13o7z7f966dgwofy5pig/", "/part4/", "/riyada10/", "/saints/", "/tarbeya/", "/tasbe7/"];
  /* ملفات البيت نفسه اللي بتعيش جوه مسار تطبيق تاني: مستثناة من الاستثناء */
  var ALLOW = ["/chapter/books.json", "/saints/7-c014.jpg", "/search-index.json", "/defa3iyat/icons/icon-192.png", "/agpeya/icons/sec-agpeya.png", "/katamares/coptic.js", "/katamares/seasons.js"];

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
    for (var a = 0; a < ALLOW.length; a++) if (path === ALLOW[a]) return false;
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
const BUILD = 'personal-20270101-122733';
const CACHE = 'hub-shell-' + BUILD + '-rev2';                    /* اسم الكاش = اسم البيلد */
const HOME = '/';
const HOME_HTML = HOME + 'index.html';
const OWN_PREFIXES = ['hub-shell-'];         /* بادئات كاشات التطبيق ده (نفس بادئات shield) */
const KEEP = ['sw-heal', 'hub-offline-v1', 'hub-offline-done'];                     /* كاشات مش مربوطة بالبيلد: بيانات/صور/علامة الإصلاح */
const SHELL = [
  './', 'index.html', '/build-watch.js?v=build-watch-20270102-1045', '/manifest.webmanifest',
  '/icons/hub-mark-v2.png', '/icons/favicon-48-v2.png', '/icons/favicon-32-v2.png',
  '/icons/favicon-16-v2.png', '/icons/hub-96-v2.png', '/icons/favicon-v2.ico',
  '/icons/apple-touch-icon-v2.png', '/shared/ui/wide.js',
  '/shared/ui/tokens.css?v=v2-20261224c', '/shared/ui/base.css?v=v2-20261224c',
  '/shared/ui/components.css?v=v2-20261224c', '/shared/ui/hub.css?v=personal-20270101-122733',
  '/shared/ui/hub3.css?v=personal-20270101-122733', '/privacy/',
  '/shared/ui/curtain-unified.css?v=cu3-20261225-0430',
  '/shared/ui/curtain-unified.js?v=cu11-20270102-1200', '/', '/icons/hub-mark-v2.webp',
  '/chapter/', '/saints/#/today', '/kapsulat/#/today', '/katamares/', '/agpeya/',
  '/icons/t-taamolat.webp', '/occasions/', '/icons/t-occasions.webp', '/icons/t-chapter.webp',
  '/saints/', '/icons/card-saints.webp', '/kapsulat/', '/icons/1-t-kapsula.webp',
  '/icons/card-agpeya.webp', '/khoulagy/', '/icons/card-khoulagy.webp', '/bida3/',
  '/icons/card-bida3.webp', '/defa3iyat/', '/icons/card-defa3iyat.webp', '/hdr.js',
  '/katamares/coptic.js', '/katamares/seasons.js', '/refsearch.js?v=hub3-20261224-193706',
  '/entry.js?v=hub3-20261231-2357', '/hub3.js?v=hub3-20261224-193706', '/appbar.js',
  '/boot-guard.js', '/update-pill.js?v=20261226-1000',
  '/offline-warm.js?v=hub-20261222-113127', '/sw-boot.js?v=20261225-2340',
  '/hub-orbs.js?v=personal-20270101-122733', '', 'icons/favicon-v2.ico',
  'icons/hub-192-v2.png', 'icons/favicon-32-v2.png', 'icons/favicon-16-v2.png',
  'icons/apple-touch-icon-v2.png', '/dark-fix.css?v=20261217-dark1', 'fonts/plex400.woff2',
  'fonts/plex700.woff2', 'fonts/amiri-display-700.woff2', 'entry.js', 'appbar.css',
  'appbar.js', 'hdr.js', 'apps.json', 'manifest.webmanifest', 'icons/hub-96-v2.png',
  'icons/hub-mark-v2.webp', 'icons/card-saints.webp', 'icons/t-taamolat.webp',
  'icons/t-chapter.webp', 'icons/t-men.webp', 'icons/t-women.webp', 'icons/t-occasions.webp',
  'icons/1-t-kapsula.webp', 'icons/card-bida3.webp', 'icons/q-saint.webp',
  '/chapter/books.json', '/search-index.json', 'icons/card-defa3iyat.webp',
  'icons/card-tasbeh.webp', 'icons/cross-coptic.svg', 'icons/card-agpeya.webp',
  'privacy/index.html', '/icons/t-kapsula.webp', '/icons/card-part4.png',
  '/icons/card-aqida.png', '/icons/card-kitab-eldin.png', '/icons/card-tarbeya.png',
  '/icons/card-drasat.png', '/icons/card-nafsiya.png', '/offline-manifest.json', 'hub3.js',
  'refsearch.js'
];
/* ملفات كبيرة بتتخزن بعد التفعيل بهدوء، عشان التثبيت مايتأخرش */
const DEFER = [];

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

/* (١) المسح: كل كاش بتاع التطبيق ده ومش البيلد الحالي بيتشال.
   كاشات التطبيقات التانية على نفس الأصل عمرها ما بتتلمس، والكاشات اللي في KEEP بتفضل. */
async function sweep() {
  var keep = [CACHE].concat(KEEP);
  var names = await caches.keys();
  try { console.log('[hub] caches before sweep (' + names.length + '): ' + names.join(' | ')); } catch (e) { }
  await Promise.all(names.map(function (n) {
    if (keep.indexOf(n) >= 0) return null;
    if (!ownName(n)) return null;
    return caches.delete(n).catch(function () { return false; });
  }));
  try { var after = await caches.keys(); console.log('[hub] caches after sweep (' + after.length + '): ' + after.join(' | ')); } catch (e) { }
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
    await fc.put(flag, new Response(String(Date.now())));
    var c = await caches.open(CACHE);
    await Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'no-cache' })).catch(function () { }); }));
  } catch (e) { } finally { healing = false; }
}

/* (٤) التثبيت: القشرة بالـURLs النهائية بالظبط، وكل ملف لوحده (ملف ناقص مايفشلش التثبيت كله) */
self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    var c = await caches.open(CACHE);
    await Promise.all(SHELL.map(function (u) {
      return c.add(new Request(u, { cache: 'no-cache' })).catch(function () { });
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
    await self.clients.claim();

  })());
});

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
async function navigation(req) {
  /* ١ يناير ٢٠٢٧ (قرار أبونا ٣١ ديسمبر ١١:٥٢ م: «المفروض يفتح المتاح سابقًا لحين عمل تحديث»):
     النسخة المحفوظة بتتعرض فورًا من غير أي انتظار شبكة، والتحديث بيحصل في الخلفية،
     والنسخة الجديدة بتظهر في الفتحة اللي بعدها. مفيش race ولا مهلة ٢.٥ ث.
     مسار buildProbe (X-Build-Check / no-store) زي ما هو — الفحص لازم يقرأ الشبكة. */
  var cached = await shellOf();
  if (!cached) healShell();
  /* تحديث القشرة في الخلفية: مابيعطّلش الرد، وبيحفظ من تنقّل البيت بس (isHomeUrl) */
  function bgUpdate() {
    try {
      fetch(bustReq(req)).then(function (r) {
        var _u = null;
        try { _u = new URL(req.url); } catch (e) { }
        if (r && r.ok && isHtml(r) && _u && isHomeUrl(_u)) {
          shellPut(HOME_HTML, r.clone());
          shellPut(HOME, r.clone());
        }
        return r;
      }).catch(function () { });
    } catch (e) { }
  }
  if (cached) { bgUpdate(); return cached; }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return offline();
  var only = null;
  try { only = await fetch(bustReq(req)); } catch (e) { only = null; }
  if (only && only.ok) {
    var _u2 = null;
    try { _u2 = new URL(req.url); } catch (e) { }
    if (isHtml(only) && _u2 && isHomeUrl(_u2)) { shellPut(HOME_HTML, only.clone()); shellPut(HOME, only.clone()); }
    return only;
  }
  return offline();
}

/* الملفات: الكاش بمفتاحه بالظبط، والشبكة لو المفتاح مش موجود.
   البيلد الجديد = كاش جديد = تنزيل، فالملفات اللي في الكاش مضمونة إنها بتاعة البيلد ده. */
async function asset(req, url) {
  var c;
  try { c = await caches.open(CACHE); } catch (e) { return emptyRes('text/plain; charset=utf-8'); }
  var hit = null;
  try { hit = await c.match(req); } catch (e) { }
  if (hit) return hit;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    var off = await anyCached(url);
    return off || missFor(url);
  }
  try {
    var res = await fetch(fresh(req));
    if (res && res.ok && res.type === 'basic') {
      try { await c.put(req, res.clone()); } catch (e) { }
      return res;
    }
  } catch (e) { }
  try {
    var res2 = await fetch(fresh(req));
    if (res2 && res2.ok && res2.type === 'basic') {
      try { await c.put(req, res2.clone()); } catch (e) { }
      return res2;
    }
  } catch (e) { }
  var near = await anyCached(url);
  return near || missFor(url);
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
function missFor(url) {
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

  e.respondWith(asset(req, url));
});
