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
  var APP = 'tansiq';
  var PREFIXES = ["tansiq-shell-", "tansiq-imm-", "tansiq-data-"];
  var SCOPE_PATH = '/tansiq/';
  var DEPS = ["/update-pill.js"];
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

  var OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">جرّب تفتحه تاني بعد شوية. لو المشكلة فضلت، افتح التطبيق من النت مرة واحدة.<div style="text-align:center"><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/tansiq/",P=["tansiq-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script></div></body></html>';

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
        /* التفعيل عبر زرار «حدّث الآن» زي باقي التطبيقات. */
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

'use strict';
/* كاش «تنسيق»: القشرة (html/css/js/خطوط/أيقونات) بتتخزن عند التثبيت،
   ونص الكتاب المقدس والأقوال بيتخزنوا أول ما يتفتحوا (مرة واحدة) وبعدها أوفلاين.
   الـhtml network-first، والباقي cache-first، والبيانات stale-while-revalidate. */
const BUILD = 'tansiq-20261213-1035';

/* b17: طلب متجاوز لكاش المتصفح والـCDN، والكاش احتياطي أوفلاين. */
function bustReq(req) {
  var u = req.url, sep = u.indexOf('?') < 0 ? '?' : '&';
  return new Request(u + sep + 'b=' + encodeURIComponent(BUILD), { cache: 'no-store' });
}
const SHELL = 'tansiq-shell-' + BUILD;
const IMMC = 'tansiq-imm-' + BUILD;
const DATA = 'tansiq-data-' + BUILD;
const SHELL_FILES = [
  'index.html', 'style.css', 'app.js', 'engine.js', 'plan.js', 'worker.js', 'manifest.webmanifest',
  'icons/favicon.ico', 'icons/icon-16.png', 'icons/icon-32.png', 'icons/icon-48.png',
  'icons/icon-96.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon-180.png',
  'search-core.js', 'data/search-names.json',
  '/update-pill.js'
];
const IMM_FILES = [
  'fonts/amiri-400.c35e08d6.woff2', 'fonts/amiri-700.eab4a738.woff2',
  'fonts/aref-ruqaa.616342d1.woff2', 'fonts/noto-naskh.woff2'
];
/* ملفات البحث: النص الكامل، نص الاقتراح، الأقوال، وأسماء البحث.
   لازم تكون في كاش البيانات (DATA)، وإلا البحث أوفلاين بيرجع صفر نتيجة:
   الطلب بياخد ٥٠٤ والـworker ما بيلاقيش حاجة يقراها. */
const DATA_FILES = [
  'data/search-names.json', 'data/bible.json', 'data/sug-bible.json', 'data/sug-quotes.json',
  /* معجم التخطيط: مواضيع + جمل عظات مربوطة بآياتها + أقوال آبائية + أقوال الإصحاح */
  'data/themes.json', 'data/pairs.json', 'data/sayings.json', 'data/chapter-sayings.json'
];
const scopeURL = function (p) { return new URL(p, self.registration.scope).href; };

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    const c = await caches.open(SHELL);
    await Promise.all(SHELL_FILES.map(function (p) {
      return c.add(new Request(p, { cache: 'no-cache' })).catch(function () { return 0; });
    }));
    /* ملف أسماء البحث بيتقرا من كاش البيانات، فلازم يتخزن هناك كمان عشان البحث يشتغل أوفلاين */
    try {
      const d = await caches.open(DATA);
      await d.add(new Request('data/search-names.json', { cache: 'no-cache' })).catch(function () { return 0; });
    } catch (e) { }
    /* القشرة اتخزنت — اطلب التفعيل؛ طبقة الدرع تقرر: أول تثبيت يتفعّل،
       والتحديث يستنى «حدّث الآن». */
    self.skipWaiting();
  })());
});

async function warmImm() {
  const c = await caches.open(IMMC);
  await Promise.all(IMM_FILES.map(async function (p) {
    const u = scopeURL(p);
    if (await c.match(u)) return 0;
    try { const r = await fetch(u, { credentials: 'same-origin' }); if (r && r.ok) await c.put(u, r); } catch (e) { }
  }));
}
self.addEventListener('message', function (e) {
  if (e.data === 'skip') return self.skipWaiting();
  if (e.data && e.data.type === 'warm') e.waitUntil(warmImm());
  /* التطبيق بيطلب ده أول ما يفتح: تخزين ملفات البحث في الخلفية (مرة واحدة لكل بناء) */
  if (e.data && e.data.type === 'warmdata') e.waitUntil(warmData());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    const keys = await caches.keys();
    /* أحدث كاش بيانات قديم يفضل موجود كاحتياطي لحد ما كاش البناء الجديد يكمّل،
       وإلا البحث أوفلاين يفضل فاضي بعد كل نشر لحد ما حد يفتح التطبيق بالنت. */
    let keepOld = null;
    for (const k of keys) {
      if (k.indexOf('tansiq-data-') === 0 && k !== DATA && (!keepOld || k > keepOld)) keepOld = k;
    }
    for (const k of keys) {
      const mine = k.indexOf('tansiq-shell-') === 0 || k.indexOf('tansiq-imm-') === 0 || k.indexOf('tansiq-data-') === 0;
      if (mine && k !== SHELL && k !== IMMC && k !== DATA && k !== keepOld) await caches.delete(k);
    }
    await self.clients.claim();
    /* ملفات البحث مابتنزلش لوحدها وقت التفعيل: كانت بتاكل نت التحميل الأول
       وتخلّي الاقتراح يستنى دقيقة. التطبيق بيطلبها لما يبقى جاهز. */
  })());
});

function offlinePage() {
  return new Response('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تنسيق</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,Tahoma,Arial;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fffdf7;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش</div><p style="margin:0;font-size:.9rem;line-height:1.7;color:#6b5d4d">افتحه من النت مرة واحدة وبعدها يشتغل أوفلاين.</p></div></body></html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

/* ===== الإصلاح الذاتي: القشرة ناقصة؟ نعيد تخزينها، مرة كل ٦ ساعات على الأكثر ===== */
let healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    const c = await caches.open(SHELL);
    const has = await c.match('index.html', { ignoreSearch: true });
    if (has) return;
    const fc = await caches.open('sw-heal');
    const prev = await fc.match('tansiq-heal');
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put('tansiq-heal', new Response(String(Date.now())));
    await Promise.all(SHELL_FILES.map(function (x) {
      return c.add(new Request(x, { cache: 'no-cache' })).catch(function () { return 0; });
    }));
  } catch (e) { } finally { healing = false; }
}

/* ===== ملفات البحث: تخزين مضمون، تحميل واحد مشترك، وإعادة تحميل في الخلفية ===== */
const dataJob = new Map();
function dataURL(p) { return new URL(p, self.registration.scope).href; }
async function dataHit(url) {
  try {
    const c = await caches.open(DATA);
    const hit = await c.match(url, { ignoreSearch: true });
    if (hit) return hit;
  } catch (e) { }
  /* كاش بناء قديم لسه موجود (وقت التحديث): نستعمله بدل ما نرجّع ٥٠٤ */
  try {
    const keys = await caches.keys();
    for (const k of keys) {
      if (k === DATA || k.indexOf('tansiq-data-') !== 0) continue;
      const c2 = await caches.open(k);
      const hit2 = await c2.match(url, { ignoreSearch: true });
      if (hit2) return hit2;
    }
  } catch (e) { }
  return null;
}
/* تحميل واحد لكل ملف، كل الطلبات بتستناه بدل ما تنزّل الملف كذا مرة */
function dataFetch(url) {
  let job = dataJob.get(url);
  if (job) return job;
  job = (async function () {
    /* سكون الشبكة: لو ٣٠ ثانية عدّت من غير ولا بايت، بنلغي الطلب. من غير كده
       الطلب بيفضل معلّق للأبد والمهمة تفضل في dataJob تمنع كل محاولة بعدها. */
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    let last = Date.now();
    const idle = setInterval(function () {
      if (Date.now() - last > 30000) { try { if (ctl) ctl.abort(); } catch (e) { } }
    }, 2000);
    try {
      const opt = { cache: 'no-cache' };
      if (ctl) opt.signal = ctl.signal;
      const r = await fetch(url, opt);
      if (!r || !r.ok) throw new Error('http-' + (r ? r.status : 0) + ' ' + url);
      /* بنقرا الرد بايت بايت عشان نعرف الشبكة ساكنة ولا بتنزّل، وبعدين بنخزّنه.
         التخزين لازم يخلص قبل ما نرد: ده اللي بيخلّي البحث شغال أوفلاين. */
      const c = await caches.open(DATA);
      if (!r.body || !r.body.getReader) { await c.put(url, r); return true; }
      const reader = r.body.getReader(), chunks = [];
      for (;;) {
        const step = await reader.read();
        if (step.done) break;
        last = Date.now();
        chunks.push(step.value);
      }
      const blob = new Blob(chunks, { type: r.headers.get('Content-Type') || 'application/json' });
      await c.put(url, new Response(blob, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }));
      return true;
    } finally { clearInterval(idle); }
  })();
  dataJob.set(url, job);
  job.then(function () { dataJob.delete(url); }, function () { dataJob.delete(url); });
  return job;
}
async function ensureData(url) {
  const hit = await dataHit(url);
  if (hit) return hit;
  await dataFetch(url);
  return await dataHit(url);
}
/* تخزين ملفات البحث كلها مرة واحدة لكل بناء. لو النت قطع في النص، اللي اتخزن بيفضل،
   والمرة الجاية بيكمّل من الباقي. */
let warming = null;
function warmData() {
  if (warming) return warming;
  warming = (async function () {
    for (const p of DATA_FILES) {
      try { await ensureData(dataURL(p)); } catch (e) { }
    }
    /* الجديد كمل: نمسح كاشات البيانات القديمة اللي كانت احتياطي وقت التحديث */
    try {
      const keys = await caches.keys();
      for (const k of keys) if (k.indexOf('tansiq-data-') === 0 && k !== DATA) await caches.delete(k);
    } catch (e) { }
  })();
  warming.then(function () { warming = null; }, function () { warming = null; });
  return warming;
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const p = url.pathname;
  if (p.indexOf('/tansiq/') !== 0) return;

  if (req.mode === 'navigate') {
    healShell();
    e.respondWith((async function () {
      try {
        /* b17b: مهلة ١٢٠٠ مللي، والرد المتأخر بيكتب في الكاش لما يوصل. */
        const r = await Promise.race([
          fetch(bustReq(req)).then(async function (res) {
            if (res && res.ok) { const c = await caches.open(SHELL); c.put('index.html', res.clone()).catch(function () { }); }
            return res;
          }),
          new Promise(function (res2) { setTimeout(function () { res2(null); }, 1200); })
        ]);
        if (r && r.ok) return r;
      } catch (err) { }
      const c = await caches.open(SHELL);
      const hit = await c.match('index.html', { ignoreSearch: true });
      return hit || offlinePage();
    })());
    return;
  }

  if (p.indexOf('/tansiq/data/') === 0) {
    e.respondWith((async function () {
      const u = new URL(req.url); u.search = '';
      const key = u.href;
      const hit = await dataHit(key);
      if (hit) return hit;
      try {
        const r = await ensureData(key);
        if (r) return r;
      } catch (err) { }
      return new Response('', { status: 504 });
    })());
    return;
  }

  /* b17: الكود (CSS/JS) الشبكة الأول بمهلة، والكاش احتياطي. */
  if (/\.(css|js)$/.test(p)) {
    e.respondWith((async function () {
      try {
        const r = await Promise.race([
          fetch(bustReq(req)),
          new Promise((_, rej) => setTimeout(() => rej(new Error('net-timeout')), 1200))
        ]);
        if (r && r.ok) { const c2 = await caches.open(SHELL); c2.put(req, r.clone()).catch(function () { }); return r; }
      } catch (err) { }
      const c1 = await caches.open(IMMC), c2 = await caches.open(SHELL);
      return (await c1.match(req)) || (await c2.match(req)) || new Response('', { status: 504 });
    })());
    return;
  }
  e.respondWith((async function () {
    const c1 = await caches.open(IMMC), c2 = await caches.open(SHELL);
    const hit = (await c1.match(req)) || (await c2.match(req));
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && r.ok) { c2.put(req, r.clone()).catch(function () { }); }
      return r;
    } catch (err) { return new Response('', { status: 504 }); }
  })());
});
