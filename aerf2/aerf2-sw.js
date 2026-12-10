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
  var APP = 'aerf2';
  var PREFIXES = ["aerf2-"];
  var SCOPE_PATH = '/aerf2/';
  var DEPS = ["/bible-characters/app.js", "/bible-characters/appbar.css", "/bible-characters/appbar.js", "/bible-characters/men/", "/bible-characters/style.css", "/bible-characters/women/", "/boot-guard.js", "/chapter/", "/chapter/app.js", "/chapter/appbar.css", "/chapter/appbar.js", "/chapter/books-index.json", "/chapter/books.json", "/chapter/data/", "/chapter/index.html", "/chapter/style.css", "/entry.css", "/fonts/plex400.woff2", "/fonts/plex700.woff2", "/icons/1-t-kapsula.webp", "/icons/t-chapter.webp", "/icons/t-men.webp", "/icons/t-occasions.webp", "/icons/t-taamolat.webp", "/icons/t-women.webp", "/katamares/app.js", "/katamares/appbar.css", "/katamares/appbar.js", "/katamares/coptic.js", "/katamares/data/sermons.json", "/katamares/seasons.js", "/katamares/style.css", "/occasions/app.js", "/occasions/appbar.css", "/occasions/appbar.js", "/occasions/style.css"];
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

  /* (٢) skipWaiting محكوم بقاعدتين:
     - مايتنفذش قبل ما التثبيت (تخزين القشرة) يخلص.
     - لو فيه نسخة قديمة شغالة (تحديث)، مايتنفّذش لوحده: بيستنى رسالة 'skip'
       من الصفحة (زرار «حدّث الآن»). أول تثبيت أصلًا بيتفعّل عادي.
     وبكده النسخة الجديدة تفضل «مستنية» والكاش القديم مايتمسحش، والزرار يضوي. */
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
        if (!skipRequested && hadController) return; /* استنى دورك */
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
const BUILD = 'aerf2-86c160';
const SHELL = 'aerf2-shell-' + BUILD;
const DATA = 'aerf2-data-' + BUILD;
const IMGS = 'aerf2-img';
/* نسخة واحدة لورا بتفضل موجودة: الصفحة القديمة اللي لسه مفتوحة لازم تلاقي ملفاتها */
const PREV = ['aerf2-shell-aerf2-4d130a', 'aerf2-data-aerf2-4d130a', 'aerf2-shell-aerf2-e29fc6', 'aerf2-data-aerf2-e29fc6', 'aerf2-shell-aerf2-72a772', 'aerf2-data-aerf2-72a772', 'aerf2-shell-aerf2-d8000d', 'aerf2-data-aerf2-d8000d', 'aerf2-shell-aerf2-2e69f8', 'aerf2-data-aerf2-2e69f8', 'aerf2-shell-aerf2-b0141f', 'aerf2-data-aerf2-b0141f', 'aerf2-shell-aerf2-e64b75', 'aerf2-data-aerf2-e64b75', 'aerf2-shell-aerf2-f22874', 'aerf2-data-aerf2-f22874', 'aerf2-shell-aerf2-a1046b', 'aerf2-data-aerf2-a1046b', 'aerf2-shell-aerf2-17fa18', 'aerf2-data-aerf2-17fa18', 'aerf2-shell-aerf2-0e1eda', 'aerf2-data-aerf2-0e1eda', 'aerf2-shell-aerf2-668376', 'aerf2-data-aerf2-668376', 'aerf2-shell-aerf2-61c868', 'aerf2-data-aerf2-61c868', 'aerf2-shell-aerf2-53fa61', 'aerf2-data-aerf2-53fa61', 'aerf2-shell-aerf2-fc477b', 'aerf2-data-aerf2-fc477b', 'aerf2-shell-aerf2-375dba', 'aerf2-data-aerf2-375dba', 'aerf2-shell-aerf2-e4858f', 'aerf2-data-aerf2-e4858f', 'aerf2-shell-aerf2-b3e7a1', 'aerf2-data-aerf2-b3e7a1', 'aerf2-shell-aerf2-fe26db', 'aerf2-data-aerf2-fe26db', 'aerf2-shell-aerf2-3f48c7', 'aerf2-data-aerf2-3f48c7', 'aerf2-shell-aerf2-dcbe55', 'aerf2-data-aerf2-dcbe55', 'aerf2-shell-aerf2-2b1b13', 'aerf2-data-aerf2-2b1b13', 'aerf2-shell-aerf2-02af1c', 'aerf2-data-aerf2-02af1c', 'aerf2-shell-aerf2-9c4d1e', 'aerf2-data-aerf2-9c4d1e', 'aerf2-shell-aerf2-fb101c', 'aerf2-data-aerf2-fb101c', 'aerf2-shell-aerf2-73c412', 'aerf2-data-aerf2-73c412', 'aerf2-shell-aerf2-231705', 'aerf2-data-aerf2-231705', 'aerf2-shell-aerf2-f47f86', 'aerf2-data-aerf2-f47f86', 'aerf2-shell-aerf2-1419ea', 'aerf2-data-aerf2-1419ea', 'aerf2-shell-aerf2-329319', 'aerf2-data-aerf2-329319'];
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/aerf2/",P=["aerf2-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const LITE_SERMONS = location.origin + '/aerf2/data/sermons-lite.json';
const SERMONS_REQ = '/katamares/data/sermons.json';
const MAXCACHE = 6000000;
const MAXENTRIES = 400;
const NETWAIT = 2000;
const PRECACHE_WAIT = 8000;
const CORE = [
  '/aerf2/',
  '/aerf2/index.html',
  '/aerf2/app.webmanifest',
  '/aerf2/daily/',
  '/aerf2/occasions/',
  '/aerf2/bible/',
  '/aerf2/characters/men/',
  '/aerf2/characters/women/',
  '/entry.css',
  '/aerf2/appbar.css',
  '/aerf2/appbar.js',
  '/katamares/appbar.css',
  '/katamares/appbar.js',
  '/occasions/appbar.css',
  '/occasions/appbar.js',
  '/chapter/appbar.css',
  '/chapter/appbar.js',
  '/bible-characters/appbar.css',
  '/bible-characters/appbar.js',
  '/katamares/style.css',
  '/katamares/app.js',
  '/katamares/coptic.js',
  '/katamares/seasons.js',
  '/occasions/style.css',
  '/occasions/app.js',
  '/chapter/',
  '/chapter/index.html',
  '/chapter/style.css',
  '/chapter/app.js',
  '/chapter/books-index.json',
  '/chapter/books.json',
  '/bible-characters/style.css',
  '/bible-characters/app.js',
  '/bible-characters/men/',
  '/bible-characters/women/',
  '/aerf2/icons/aerf2-icon-192-v2.png',
  '/aerf2/icons/aerf2-icon-180-v2.png',
  '/icons/t-men.webp',
  '/icons/t-women.webp',
  '/icons/t-occasions.webp',
  '/icons/t-chapter.webp',
  '/icons/t-taamolat.webp',
  '/icons/1-t-kapsula.webp',
  '/aerf2/icons/t-occasions-aerf2.webp',
  '/aerf2/icons/t-studies-aerf.webp',
  '/aerf2/icons/3-aerf2-icon-192.png',
  '/icons/occasions.png',
  '/fonts/plex400.woff2',
  '/fonts/plex700.woff2',
  '/aerf2/fonts/amiri-display-700.woff2',
  '/aerf2/lite.css', '/aerf2/lite.js',
  '/boot-guard.js', '/update-pill.js'];

/* أُزيلت قائمة BULK: كانت ٤٨٩ مسارًا، ٤٥٠ منها ٤٠٤ (مجلد bible-characters/data/k اتشال).
   البيانات بقت runtime caching من نفس الـfetch handler (fromNet → كاش DATA). */




function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

/* أي حاجة متخزنة في DATA أو SHELL — SHELL تبقى احتياطي حقيقي */
async function fromCaches(req) {
  for (const name of [DATA, SHELL].concat(PREV)) {
    const c = await caches.open(name);
    const hit = (await c.match(req)) || (await c.match(req, { ignoreSearch: true }));
    if (hit) return hit;
  }
  return null;
}
async function trim(c) {
  try {
    const keys = await c.keys();
    if (keys.length > MAXENTRIES) for (const k of keys.slice(0, keys.length - MAXENTRIES + 40)) await c.delete(k);
  } catch (e) { }
}
/* جلب من الشبكة مع تحديث الكاش — بترجع null لو الشبكة وقعت */
async function fromNet(req) {
  try {
    const r = await fetch(req);
    if (r && r.ok) {
      const len = +(r.headers.get('content-length') || 0);
      if (!len || len < MAXCACHE) {
        try { const c = await caches.open(DATA); await c.put(req, r.clone()); await trim(c); } catch (err) { }
      }
    }
    return r;
  } catch (err) { return null; }
}
async function precache(list, waitMs) {
  const c = await caches.open(SHELL);
  await Promise.all(list.map(u => Promise.race([
    c.add(new Request(u, { cache: 'no-cache' })).catch(() => { }),
    delay(waitMs)
  ])));
}

async function fillOne(c, u) {
  try { const hit = await c.match(u, { ignoreSearch: true }); if (hit) return; } catch (e) { }
  try { const r = await fetch(new Request(u, { cache: 'reload' })); if (r && r.ok) await c.put(u, r.clone()); } catch (e) { }
}
/* تعبئة تدريجية بعد التفعيل: ما لا يتّسع له التثبيت يُجلب في الخلفية */
async function fillAll(list, conc) {
  const c = await caches.open(SHELL);
  let i = 0;
  const worker = async () => { while (i < list.length) { const u = list[i++]; await fillOne(c, u); } };
  await Promise.all(Array.from({ length: conc }, worker));
}
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try { await precache(CORE, PRECACHE_WAIT); } catch (err) { }
    /* متفعّلش نسخة ناقصة: لازم القشرة نفسها تكون في الكاش */
    const c = await caches.open(SHELL);
    const shell = (await c.match('/aerf2/index.html', { ignoreSearch: true })) || (await c.match('/aerf2/', { ignoreSearch: true }));
    if (!shell) throw new Error('shell incomplete');
    await self.skipWaiting();
  })());
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('aerf2-shell-') || k.startsWith('aerf2-data-')) && k !== SHELL && k !== DATA && PREV.indexOf(k) < 0) await caches.delete(k);
    await self.clients.claim();
  })());
});

/* إصلاح ذاتي للقشرة: iOS بيمسح الكاش من غير ما يمسح الـSW. لو التنقل لقى القشرة ناقصة،
   بنعيد تعبئتها مرة واحدة. العلامة بتتحفظ في كاش منفصل (sw-heal) وبتتشال بعد النجاح،
   فمفيش تكرار في كل تنقل — ولو الكاش اتمسح تاني، العلامة بتكون اتمسحت معاه فيشتغل تاني. */
let healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    const c = await caches.open(SHELL);
    const has = (await c.match('index.html', { ignoreSearch: true })) || (await c.match('./', { ignoreSearch: true }));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'aerf2-aerf2-206';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    try {
      const c2 = await caches.open(SHELL);
      await Promise.all(CORE.map(u => c2.add(new Request(u, { cache: 'no-cache' })).catch(() => 0)));
    } catch (e) { }
  } catch (e) { } finally { healing = false; }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    if (req.destination === 'image') {
      e.respondWith((async () => {
        const c = await caches.open(IMGS);
        const hit = await c.match(req);
        if (hit) return hit;
        try { const r = await fetch(req); if (r) { try { await c.put(req, r.clone()); } catch (err) { } } return r; }
        catch (err) { return Response.error(); }
      })());
    }
    return;
  }
  if (url.pathname.indexOf('/chapter/data/') === 0) return;
  /* المانيفست لازم ييجي من الشبكة الأول: عليه بيتوقف وصول تحديث الأيقونة والاسم */
  if (url.pathname === '/aerf2/app.webmanifest') {
    e.respondWith((async () => {
      try {
        const r = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
        if (r && r.ok) {
          try { const c = await caches.open(SHELL); await c.put(url.origin + url.pathname, r.clone()); } catch (err) { }
          return r;
        }
        return (await fromCaches(req)) || r;
      } catch (err) {
        return (await fromCaches(req)) || Response.error();
      }
    })());
    return;
  }
  if (url.pathname === SERMONS_REQ) {
    /* نسخة اعرف المخففة: ٣ عظات لكل يوم بدل الملف الكامل */
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(LITE_SERMONS);
      if (hit) return hit;
      /* مهم: لو النسخة المخففة مش موجودة، ماينفعش نجيب sermons.json الكامل (١٦٫٦ ميجا) */
      try {
        const r = await fetch(LITE_SERMONS, { credentials: 'same-origin' });
        if (r && r.ok) { try { await c.put(LITE_SERMONS, r.clone()); } catch (err) { } }
        return r;
      } catch (err) { return Response.error(); }
    })());
    return;
  }
  if (req.mode === 'navigate') {
    healShell();
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const key = url.origin + url.pathname;
      try {
        const r = await fetch(req, { cache: 'reload' });
        if (r && r.ok) { try { await c.put(key, r.clone()); } catch (err) { } return r; }
        return (await fromCaches(req)) || r;
      } catch (err) {
        return (await fromCaches(req)) || (await c.match(key, { ignoreSearch: true })) || (await c.match(location.origin + '/aerf2/index.html')) || (await c.match(location.origin + '/aerf2/')) || offline();
      }
    })());
    return;
  }
  if (req.destination === 'font' || req.destination === 'image') {
    e.respondWith((async () => {
      const hit = await fromCaches(req);
      if (hit) { fromNet(req); return hit; }
      return (await fromNet(req)) || Response.error();
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await fromCaches(req);
    if (hit) {
      const net = fromNet(req);
      const fresh = await Promise.race([net, delay(NETWAIT)]);
      return (fresh && fresh.ok) ? fresh : hit;
    }
    return (await fromNet(req)) || Response.error();
  })());
});
