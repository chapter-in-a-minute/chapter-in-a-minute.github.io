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
  var DEPS = ["/vcons.css?v=1"];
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
'use strict';
const BUILD = 'hf42-20261227-1458';
const SHELL = 'hub-shell-' + BUILD + '-rev2';

/* b17: طلب متجاوز لكاش المتصفح والـCDN. البيلد في الاستعلام عشان النسخة الجديدة
   توصل أول فتحة على النت، والكاش يفضل احتياطي أوفلاين. */
function bustReq(req) {
  var u = req.url, sep = u.indexOf('?') < 0 ? '?' : '&';
  return new Request(u + sep + 'b=' + encodeURIComponent(BUILD), { cache: 'no-store' });
}

/* b17b: الشبكة الأول بمهلة ١٢٠٠ مللي. لو المهلة سبقت الرد، الرد المتأخر بيكمّل
   ويكتب في الكاش لما يوصل، فالفتحة اللي بعدها بتلاقي النسخة الجديدة حتى على نت بطيء. */
function navRace(req, put) {
  var net = fetch(bustReq(req)).then(function (r) {
    if (r && r.ok && r.type === 'basic') { try { put(r.clone()); } catch (e) { } }
    return r;
  }).catch(function () { return null; });
  return Promise.race([net, new Promise(function (res) { setTimeout(function () { res(null); }, 1200); })]);
}
/* نسخة واحدة لورا بتفضل موجودة: الصفحة القديمة اللي لسه مفتوحة عند المستخدم
   لازم تلاقي ملفاتها بعد التفعيل، وإلا تطلع شاشة بيضا أو خطأ.
   (كان فيهم اسمين ناقصين بادئة hub-shell- فكانوا بيشاوروا على كاش مش موجود،
   والنتيجة إن نسخة الأمس كانت بتتمسح بدل ما تفضل.) */
/* ٢٢ ديسمبر ٢٠٢٦: البيت ما بقاش بيسجّل عامل جذري (entry.js بيتخطّى على مسار الجذر)،
   فقايمة الـ٤٦ اسم كاش قديم اتشالت. التنضيف بقى بالبادئة في activate: أي hub-shell- غير الحالي بيتشال. */
const PREV = [];
/* القشرة: كل اللي البيت بيرسمه على أول شاشة.
   - today.json (٣٤٤ كيلو) اتشال: مش مستخدم في أي صفحة، وكان بيبطّي أول تثبيت.
   - books.json و search-index.json وصورة قديس اليوم: البيت نفسه بيطلبهم، وكانوا
     مستثنيين من الكاش (مسارات تطبيقات تانية)، فكانوا بيضيعوا أوفلاين. */
const FILES = ['/vcons.css?v=1','./', 'index.html', 'sw.js', 'icons/favicon-v2.ico', 'icons/hub-192-v2.png', 'icons/favicon-32-v2.png', 'icons/favicon-16-v2.png', 'icons/apple-touch-icon-v2.png', '/dark-fix.css?v=20261217-dark1', 'fonts/plex400.woff2', 'fonts/plex700.woff2', 'fonts/amiri-display-700.woff2', 'entry.js', '/shared/ui/tokens.css?v=v2-20261224c', '/shared/ui/base.css?v=v2-20261224c', '/shared/ui/components.css?v=v2-20261224c', '/shared/ui/hub.css?v=personal-20261224-212221', 'appbar.css', 'appbar.js', 'hdr.js', 'apps.json', 'manifest.webmanifest', 'icons/hub-96-v2.png', 'icons/hub-mark-v2.webp', 'icons/card-saints.webp', 'icons/t-taamolat.webp', 'icons/t-chapter.webp', 'icons/t-men.webp', 'icons/t-women.webp', 'icons/t-occasions.webp', 'icons/1-t-kapsula.webp', 'icons/card-bida3.webp', 'icons/q-saint.webp', '/chapter/books.json', '/search-index.json', 'icons/card-defa3iyat.webp', 'icons/card-tasbeh.webp', 'icons/cross-coptic.svg', 'icons/card-agpeya.webp', 'privacy/index.html', '/katamares/coptic.js', '/katamares/seasons.js', '/build-watch.js?v=20261226-1700', '/icons/card-khoulagy.webp', '/icons/t-kapsula.webp', '/icons/favicon-48-v2.png', '/icons/hub-mark-v2.png', '/icons/card-part4.png', '/icons/card-aqida.png', '/icons/card-kitab-eldin.png', '/icons/card-tarbeya.png', '/icons/card-drasat.png', '/icons/card-nafsiya.png', '/boot-guard.js', '/update-pill.js?v=20261225-2340', '/offline-warm.js', '/offline-manifest.json', 'hub3.js', 'refsearch.js', '/shared/ui/hub3.css?v=personal-20261224-212221'];

const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/",P=["hub-shell-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script>';
/* ملفات البيت اللي بتعيش جوه مسار تطبيق تاني (shield: ALLOW) */
const CROSS = ['/chapter/books.json', 'icons/q-saint.webp', '/search-index.json', 'icons/card-defa3iyat.webp', 'icons/card-tasbeh.webp', '/katamares/coptic.js', '/katamares/seasons.js'];
const APP_NOTICE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق محتاج نت</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ده محتاج نت مرة واحدة</div><p style="margin:0 0 16px;font-size:.92rem;line-height:1.8;color:#6b5d4d">إنت أوفلاين والتطبيق ده لسه ما نزلش على جهازك. افتحه مرة واحدة والنت شغال، وبعدها هيشتغل أوفلاين معاك.</p><a href="/" style="display:inline-block;font:inherit;font-weight:700;padding:12px 26px;border-radius:12px;background:#0e3440;color:#fff;text-decoration:none">ارجع لبيت أبويا</a></div></body></html>';
function appNotice() { return new Response(APP_NOTICE_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

/* الكاش العام للتحميل الكامل: بيحمل مسارات التطبيقات لما عاملها ما يخدمهاش. */
const OFF_CACHE = 'hub-offline-' + BUILD; /* 21 Dec 2026: tied to the build, was a fixed name that never refreshed */
let DUPMAP = null;
async function dupTarget(pathname) {
  if (DUPMAP === null) {
    try {
      const c = await caches.open(OFF_CACHE);
      const r = await c.match('/offline-manifest.json');
      DUPMAP = r ? ((await r.json()).dup || {}) : {};
    } catch (e) { DUPMAP = {}; }
  }
  return DUPMAP[pathname] || null;
}
async function offlineApp(pathname) {
  try {
    const c = await caches.open(OFF_CACHE);
    const direct = await c.match(pathname, { ignoreSearch: true });
    if (direct) return direct;
    const canon = await dupTarget(pathname);
    if (canon) { const alt = await c.match(canon, { ignoreSearch: true }); if (alt) return alt; }
    if (pathname.slice(-1) === '/') {
      const idx = await c.match(pathname + 'index.html', { ignoreSearch: true });
      if (idx) return idx;
    } else if (pathname.indexOf('.') < 0) {
      const idx2 = await c.match(pathname + '/index.html', { ignoreSearch: true });
      if (idx2) return idx2;
    }
  } catch (e) { }
  return null;
}

/* ٢٦ ديسمبر ٢٠٢٦ (عطل حقيقي — «الرئيسية طلعت JSON»): أي مدخل في كاش القشرة نوعه مش
   text/html بيترجع كأنه مش موجود. السبب: بلوك cache:no-cache/reload/no-store كان بيكتب
   أي رد same-origin فوق مفتاحي index.html و'./'، فـchapter/books.json كتب نفسه مكان
   صفحة البيت. بالحارس ده القشرة المتلخبطة بتتشاف «فاضية» فيروح التنقل للشبكة ويعيد بناءها. */
async function htmlOnly(r) {
  if (!r) return null;
  try {
    const ct = (r.headers.get('Content-Type') || '').toLowerCase();
    if (ct.indexOf('text/html') !== 0) return null;
  } catch (e) { return null; }
  return r;
}

/* صفحة البيت جوه كاش معيّن: صفحة الخصوصية لو المطلوب هو هي، وإلا القشرة */
/* ٢٧ ديسمبر ٢٠٢٦ (فصل التطبيقات): مسار تطبيق تاني مايجيبش قشرة البيت من الكاش أبدًا،
   حتى لو الشبكة فشلت — الأفضل صفحة خطأ عربية بدل واجهة تطبيق غلط. */
function isAppPath(pth) {
  return /^\/(agpeya|apps|aqida|ayat|bible-characters|bida3|chapter|defa3iyat|diag|drasat|kapsula-editor|kapsula|kapsulat|katamares|khalas|khoulagy|kitab-eldin|occasions|p-oudq13o7z7f966dgwofy5pig|part4|riyada10|saints|tarbeya|tasbe7)(\/|$)/.test(String(pth || '/'));
}
async function shellOf(c, pth) {
  if (isAppPath(pth)) return null;
  if (pth && pth.indexOf('/privacy') === 0) {
    const p = await htmlOnly(await c.match('privacy/index.html', { ignoreSearch: true }));
    if (p) return p;
  }
  return (await htmlOnly(await c.match('index.html', { ignoreSearch: true })))
    || (await htmlOnly(await c.match('./', { ignoreSearch: true })))
    || (await htmlOnly(await c.match(new URL('./', self.registration.scope).href, { ignoreSearch: true })))
    || null;
}

/* أي نسخة من البيت موجودة على الجهاز — مش النسخة الحالية بس.
   ده اللي بيخلي التطبيق يفتح أوفلاين لو الكاش الحالي اتمسح أو اتنقل،
   بدل ما يقع على «التطبيق ما فتحش» وفيه نسخة سليمة جنبه. */
async function anyShell(pth) {
  if (isAppPath(pth)) return null;
  const names = [SHELL].concat(PREV);
  for (const n of names) {
    try { const c = await caches.open(n); const h = await shellOf(c, pth); if (h) return h; } catch (e) { }
  }
  try {
    for (const n of await caches.keys()) {
      if (names.indexOf(n) >= 0) continue;
      try { const c = await caches.open(n); const h = await shellOf(c, pth); if (h) return h; } catch (e) { }
    }
  } catch (e) { }
  return null;
}

async function fromCaches(req) {
  for (const name of [SHELL].concat(PREV)) {
    try {
      if (!(await caches.has(name))) continue; /* ممنوع نفتح كاش مش موجود: caches.open بتنشئه فاضي */
      const c = await caches.open(name);
      const h = (req.mode === 'navigate' ? await c.match(req, { ignoreSearch: true }) : null) || (await c.match(req));
      if (h) return h;
    } catch (e) { }
  }
  return null;
}

async function shellOk() {
  try { return !!(await shellOf(await caches.open(SHELL))); } catch (e) { return false; }
}

/* تحديث صامت في الخلف: الصفحة بتتخدم من الكاش فورًا، والنسخة الجديدة بتتحفظ
   لما الشبكة ترد — من غير ما حد يستنى. */
function refresh(req, pth) {
  const key = (pth && pth.indexOf('/privacy') === 0) ? 'privacy/index.html' : 'index.html';
  fetch(req, { cache: 'reload' }).then(r => {
    if (r && r.ok) caches.open(SHELL).then(c => c.put(key, r.clone())).catch(() => { });
  }).catch(() => { });
}

/* التنقل: الكاش الأول (فوري، ومايستناش شبكة)، وبعده الشبكة، وبعدها صفحة عربية.
   الأول كان بيستنى الشبكة ٣ ثواني الأول — وده اللي كان بيعمل شاشة فاضية أوفلاين. */
async function navigation(req) {
  const pth = new URL(req.url).pathname;
  /* b17b: الشبكة الأول بمهلة ١٢٠٠ مللي، والكاش احتياطي. */
  const winner = await navRace(req, function (cp) {
    caches.open(SHELL).then(c => c.put('index.html', cp)).catch(() => { });
  });
  if (winner && winner.ok) return winner;
  const cached = await anyShell(pth);
  if (cached) {
    if (!(await shellOk())) healShell();
    return cached;
  }
  return offline();
}

/* ملفات البيت اللي جوه مسار تطبيق تاني (books.json، صورة قديس اليوم، فهرس البحث):
   بتتخدم من الكاش فورًا وبتتجدد في الخلف. */
/* شبكة بتفشل بسرعة: أي طلب على مسار المستخدم لازم يترد عليه في وقت محدود.
   أوفلاين على iOS الـfetch ممكن يفضل معلّق بدل ما يرفض، والكاش هو اللي بيرد. */
function netTO(req, ms) {
  return Promise.race([
    fetch(req),
    new Promise((_, rej) => setTimeout(() => rej(new Error('net-timeout')), ms))
  ]);
}

async function cross(req) {
  const hit = await fromCaches(req);
  /* الكاش الأول بلا أي محاولة شبكة: القشرة مربوطة بالبيلد، فالبيلد الجديد = كاش جديد.
     التحديث الصامت هنا كان بيعمل طلب فاشل في كل فتحة أوفلاين (١٧ ديسمبر ٢٠٢٦). */
  if (hit) return hit;
  if (!netUp()) return offline();
  try {
    const n = await netTO(req, 2500);
    if (n && n.ok) caches.open(SHELL).then(c => c.put(req, n.clone())).catch(() => { });
    return n;
  } catch (e) { netDownAt = Date.now(); return offline(); }
}

/* ===== إصدارات الملفات (٢١ ديسمبر ٢٠٢٦) =====
   المشكلة: اسم الكاش كان بيتغير مع كل بصمة، فكل نشر بيمسح الكاش القديم وينزّل الموقع كله تاني.
   الحل: مانيفست بصمات (revision-manifest.json). عند التثبيت بنقارن بصمة كل ملف بالنسخة اللي
   في الكاش القديم: لو زيها بننقلها للكاش الجديد من غير شبكة، وبننزّل بس اللي بصمته اتغيرت
   أو مش موجود. مسح الكاش القديم بيحصل بعد الترحيل (في activate). */
const REV_FILE = 'revision-manifest.json';
let __REV = null, __OLDS = null;
async function revMap() {
  if (__REV !== null) return __REV;
  try {
    const r = await fetch(REV_FILE + '?b=' + encodeURIComponent(BUILD), { cache: 'reload' });
    __REV = (r && r.ok) ? (((await r.json()) || {}).files || null) : null;
  } catch (e) { __REV = null; }
  return __REV;
}
async function sha256Hex(buf) {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(d)).map(b => ('0' + b.toString(16)).slice(-2)).join('');
}
async function oldCaches(prefix) {
  if (__OLDS) return __OLDS;
  const out = [];
  for (const k of await caches.keys()) {
    if (k.indexOf(prefix) !== 0 || k === SHELL) continue;
    try { out.push(await caches.open(k)); } catch (e) { }
  }
  __OLDS = out;
  return out;
}
async function revPut(c, f, prefix) {
  const rev = await revMap();
  let want = null;
  if (rev) { try { want = rev[new URL(f, self.registration.scope).pathname]; } catch (e) { } }
  if (want) {
    for (const oc of await oldCaches(prefix)) {
      try {
        const hit = await oc.match(new Request(f), { ignoreSearch: true });
        if (!hit || !hit.ok) continue;
        const buf = await hit.clone().arrayBuffer();
        if ((await sha256Hex(buf)) !== want) continue;
        await c.put(new Request(f), new Response(buf, { status: 200, statusText: 'OK', headers: hit.headers }));
        return 'kept';
      } catch (e) { }
    }
  }
  try {
    const r = await fetch(new Request(f, { cache: 'reload' }));
    if (r && r.ok) { await c.put(new Request(f), r.clone()); return 'net'; }
  } catch (e) { }
  return 'fail';
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    const __st = { kept: 0, net: 0, fail: 0 };
    await Promise.all(FILES.map(f => revPut(c, f, 'hub-shell-').then(r => { __st[r] = (__st[r] || 0) + 1; }).catch(() => { __st.fail++; })));
    try { console.log('[sw] install', JSON.stringify(__st)); } catch (e) { }
    /* متفعّلش نسخة ناقصة: لازم القشرة نفسها تكون اتخزنت */
    if (!(await shellOf(c))) throw new Error('shell incomplete');
    await self.skipWaiting();
  })());
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
/* حرس القشرة (١٤ ديسمبر): ممنوع يمسح كاش قديم قبل ما يتأكد إن كاش البيلد الجديد فيه index.html.
   لو الجديد فاضي (تثبيت والجهاز أوفلاين أو النت ضعيف) بينقل القشرة من أحدث كاش قديم الأول،
   عشان التنقّل ما يقعش على صفحة «التطبيق ما فتحش صح» زي ما حصل فعلًا على أجهزة المستخدمين. */
async function __shellGuard() {
  try {
    const cur = await caches.open(SHELL);
    if ((await cur.match('index.html', { ignoreSearch: true })) || (await cur.match('./', { ignoreSearch: true }))) return true;
    const olds = (await caches.keys()).filter(k => k.indexOf('hub-shell-') === 0 && k !== SHELL);
    for (const k of olds) {
      try {
        const oc = await caches.open(k);
        for (const rq of await oc.keys()) { try { const v = await oc.match(rq); if (v && v.ok) await cur.put(rq, v); } catch (e) { } }
      } catch (e) { }
      if (await cur.match('index.html', { ignoreSearch: true })) return true;
    }
    return false;
  } catch (e) { return false; }
}
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    await __shellGuard();
    for (const k of await caches.keys()) if (k.startsWith('hub-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

/* إصلاح ذاتي للقشرة: iOS بيمسح الكاش من غير ما يمسح الـSW. لو التنقل لقى القشرة ناقصة،
   بنعيد تعبئتها. العلامة بتمنع تكرار المحاولة كل تنقل، بس بتتشال أول ما التعبئة تنجح،
   ومدتها دقيقتين مش ٦ ساعات — قبل كده كانت محاولة أوفلاين فاشلة بتقفل الإصلاح لـ٦ ساعات. */
let healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    const c = await caches.open(SHELL);
    if (await shellOf(c)) return;
    /* أوفلاين مفيش حاجة نجيبه بيها — منحرقش المهلة على محاولة فاشلة */
    try { if (self.navigator && self.navigator.onLine === false) return; } catch (e) { }
    const fc = await caches.open('sw-heal');
    const flag = 'hub-hub7c1e5a2d93';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 2 * 60e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    await Promise.all(FILES.map(u => c.add(new Request(u, { cache: 'no-cache' })).catch(() => 0)));
    if (await shellOf(c)) await fc.delete(flag).catch(() => { });
  } catch (e) { } finally { healing = false; }
}

/* navigator.onLine مش موجود في بيئة الاختبار الوهمية (sw-test) — بنحسبه بأمان.
   وكمان: أي فشل شبكة بيعلّم «النت واقف» لمدة ٣٠ ثانية، عشان «واي فاي من غير نت» مايعملش
   محاولات فاشلة متكررة (بلاغ أبونا ١٧ ديسمبر ٢٠٢٦). */
let netDownAt = 0;
function netUp() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return (Date.now() - netDownAt) > 30000;
}
/* ٢١ ديسمبر ٢٠٢٦ (سبب حقيقي للتحديث المتوقّف): sw.js كان جوه CROSS وبيتخدم كاش-أول بلا شبكة،
   فالمتصفح مايشوفش نسخة جديدة أبدًا. أي طلب لسكربت العامل بقى شبكة-أول، والكاش احتياطي فقط. */
async function swScript(req) {
  try {
    const n = await fetch(new Request(req.url, { cache: 'no-store' }));
    if (n && n.ok) return n;
  } catch (e) { }
  const hit = await fromCaches(req);
  return hit || new Response('', { status: 504 });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  /* ٢٥ ديسمبر ٢٠٢٦: فحص البيلد لازم يقرأ الشبكة مش الكاش — الـSW كان بيرد من الكاش،
     فالمقارنة تبقى «قديم × قديم» والجهاز يعلق للأبد. والرد الطازة بيصلّح القشرة تحت المفتاحين. */
  try {
    if (req.cache === 'no-cache' || req.cache === 'reload' || req.cache === 'no-store') {
      e.respondWith(fetch(new Request(req.url, { cache: 'no-store' })).then(function (n) {
        /* ٢٦ ديسمبر ٢٠٢٦ (عطل حقيقي): الكتابة كانت بتحصل لأي رد same-origin — فـchapter/books.json
           (بيتطلب cache:no-cache) كتب نفسه فوق صفحة البيت والرئيسية بقت تطلع JSON خام.
           الكتابة بقت لصفحة البيت نفسها (‏'/' أو '/index.html') وردّ HTML بس. */
        try {
          var isHome = (url.pathname === '/' || url.pathname === '/index.html');
          var isHtml = ((n && n.headers && n.headers.get('Content-Type')) || '').toLowerCase().indexOf('text/html') === 0;
          if (n && n.ok && isHome && isHtml) {
            var a = n.clone(), b = n.clone();
            caches.open(SHELL).then(function (c) { c.put('index.html', a).catch(function () { }); c.put('./', b).catch(function () { }); }).catch(function () { });
          }
        } catch (y) { }
        return n;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (h) { return h || Response.error(); });
      }));
      return;
    }
  } catch (x) { }
  if (url.pathname === '/sw.js' || /\/sw\.js$/.test(url.pathname)) { e.respondWith(swScript(req)); return; }
  // Apps on this domain have their own workers (or manage their own caches); only serve the entry's own files.
  // كل مسارات التطبيقات بتتخطى هنا: كل تطبيق له عامله وكاشه. القايمة كانت ناقصة
  // kapsula-editor و kapsula و part4 و privacy، فلما عامل تطبيق لسه
  // ما اشتغلش (أول زيارة) أو فشل تسجيله، الجذر كان بياخد المسار ويرجّع صفحته.
  if (CROSS.indexOf(url.pathname) >= 0) { e.respondWith(cross(req)); return; }
  /* ١٧ ديسمبر ٢٠٢٦: القائمة بقت كل مجلدات التطبيقات في الريبو + التطبيقات اللي على مسارات
     من ريبوهات تانية (katamares · bible-characters · ayat). أي مسار هنا بيتساب لصاحبه،
     عشان البيت مايرجّعش index.html بتاعه لتطبيق تاني. */
  if (/^\/(agpeya|apps|aqida|ayat|bible-characters|bida3|chapter|defa3iyat|diag|drasat|kapsula-editor|kapsula|kapsulat|katamares|khalas|khoulagy|kitab-eldin|occasions|p-oudq13o7z7f966dgwofy5pig|part4|riyada10|saints|tarbeya|tasbe7)(\/|$)/.test(url.pathname)) {
    /* ١٨ ديسمبر ٢٠٢٦: مسار تطبيق مالوش عامل شغّال (لسه ما اتسجّلش). أوفلاين بنعرض صفحة عربية
       بدل صفحة كروم ERR_INTERNET_DISCONNECTED. لو التطبيق مسجّل، عامله هو اللي بياخد الطلب قبلنا. */
    /* ٢١ ديسمبر ٢٠٢٦: التحميل الكامل أوفلاين (قرار أبونا). كاش عام تحت إدارة البيت،
       وبيتخدم مسارات التطبيقات اللي عاملها مش شغّال أو رجّع فشل. */
    if (req.mode === 'navigate') {
      e.respondWith(offlineApp(url.pathname).then(function (hit) {
        if (hit) return hit;
        return Promise.race([
          fetch(req).catch(function () { return appNotice(url.pathname); }),
          new Promise(function (res) { setTimeout(function () { res(appNotice(url.pathname)); }, 2500); })
        ]);
      }));
      return;
    }
    e.respondWith(offlineApp(url.pathname).then(function (hit) { return hit || fetch(req); }).catch(function () { return fetch(req); }));
    return;
  }
  /* التنقل: القشرة من الكاش فورًا (صفر طلبات)، والشبكة بس لو الكاش فاضي (بيلد جديد).
     نفس نمط إصحاح ٨٢١٧ — عشان «واي فاي من غير نت» مايعملش محاولة فاشلة. */
  if (req.mode === 'navigate') {
    e.respondWith(anyShell(new URL(req.url).pathname).then(h => h || (netUp() ? navigation(req) : offline())));
    return;
  }
  // apps.json: network first so new apps appear, fall back to cache
  if (url.pathname.endsWith('/apps.json')) {
    e.respondWith(netTO(req, 2500)
      .then(n => n || fromCaches(req))
      .then(r => r || new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }))
      .catch(() => fromCaches(req).then(r => r || new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }))));
    return;
  }
  /* b17: الكود (CSS/JS) بقى الشبكة الأول بمهلة ١٢٠٠ مللي، والكاش احتياطي أوفلاين. */
  if (/\.(css|js)$/.test(url.pathname)) {
    /* الكود: الكاش الأول (الكاش مربوط بالبيلد) — نفس نمط ٨٢١٧ */
    e.respondWith(fromCaches(req).then(hit => hit || (netUp() ? Promise.race([
      fetch(bustReq(req)).then(n => {
        if (n && n.ok && n.type === 'basic') caches.open(SHELL).then(c => c.put(req, n.clone())).catch(() => { });
        return n;
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('net-timeout')), 1200))
    ]).catch(() => fromCaches(req).then(r => r || offline())) : offline())));
    return;
  }
  e.respondWith(fromCaches(req).then(r => r || fetch(req).then(n => {
    if (n && n.ok && n.type === 'basic') caches.open(SHELL).then(c => c.put(req, n.clone())).catch(() => { });
    return n;
  }).catch(() => offline())));
});
