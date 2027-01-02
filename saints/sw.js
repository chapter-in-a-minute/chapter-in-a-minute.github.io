/* ═══════════════════════════════════════════════════════════════════
   shield v1 — كل القديسين
   تتكتب أول الملف قبل أي كود تاني. وظيفتها ٤ حاجات:
   1) ممنوع أي SW يمسح كاش مش بتاعه (حتى لو الكود بتاعه غلط).
   2) ممنوع skipWaiting قبل ما التثبيت (تخزين القشرة) يخلص.
   3) الـSW بيتعامل مع طلبات نطاقه هو بس + تبعياته المسجّلة، ومش بيرجّع
      خطأ شبكة أبدًا للصفحة (لازم Response حقيقي دايمًا).
   4) أي صفحة HTML بتخرج من الـSW بتاخد هيدرز أمان (CSP وغيره).
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var APP = 'saints';
  var PREFIXES = ["saints-"];
  var SCOPE_PATH = '/saints/';
  var DEPS = ["/boot-guard.js", "/update-pill.js", "/vcons.css", "/sw-boot.js", "/v7.css", "/v7.js", "/shared/", "/fonts/"];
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
'use strict';
const BUILD = 'saints-20270102-0130';
const PREV = ['saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', 'saints-20261220-1320', ]; /* النسخ القديمة للصفحات المفتوحة */
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#1c2a2f;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e4dbc7;border-radius:18px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#5b6b70">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/saints/",P=["saints-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
const SHELL = 'saints-shell-' + BUILD;
/* القشرة: كل اللي الصفحة محتاجاه عشان تفتح من غير نت */
const FILES = [
  './', 'index.html', '/shared/ui/fonts.js?v=fonts-7', '/shared/ui/tokens.css?v=v2-20261224c',
  '/shared/ui/base.css?v=v2-20261224c', '/shared/ui/components.css?v=v2-20261224c',
  '2-style-4.css?v=20261226-1910', 'bc.css?v=20261226-1910', 'manifest.webmanifest',
  '/build-watch.js?v=build-watch-20270102-1045', '/boot-guard.js', 'icons/icon-180.png',
  'dark-fix.css?v=20261217-dark1', 'gold.css?v=whlcompact-20261224',
  '/v7.css?v=v7-20261220-1220', '/saints/sa8.css?v=20261226-1910',
  '/saints/sa9.css?v=saints-20261221-154045', 'ch.css?v=whlcompact-20261224',
  'secswitch.css?v=20261226-1910', 'search.css?v=20261226-1920',
  '/shared/ui/curtain-unified.css?v=cu2-20261225-0355',
  '/shared/ui/curtain-unified.js?v=cu11-20270102-1200', '/', '/saints/icons/icon-192.png',
  'syn-app.js?v=saints-20261231-1400', 'bc-app.js?v=saints-20261231-1400',
  'search.js?v=saints-20261224-m3', '/shared/ui/wheel.css?v=whl31-20261225-1225',
  '/shared/ui/wheel.js?v=whl31-20261225-1225', '0-coptic.js',
  '3-app-year-4.js?v=saints-20261225-005507', '/update-pill.js?v=20261226-1055',
  '/sw-boot.js?v=20261225-2340', '/v7.js?v=v7-20270102-1200', 'sa-orbs.js?v=saints-20270102-0245',
  '/vcons.css?v=1', 'sa8.css?v=saints-20261221-154045', 'sa9.css?v=saints-20261221-154045',
  '1-d-links.json', '3-d-chars.json', '4-d-syn.json', '5-d-m1.json', '6-d-m2.json',
  '7-d-m3.json', '8-d-m4.json', '9-d-m5.json', '10-d-m6.json', '11-d-m7.json', '12-d-m8.json',
  '13-d-m9.json', '14-d-m10.json', '15-d-m11.json', '16-d-m12.json', '17-d-m13.json',
  '6-markazi.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'bc-index.json',
  'syn-index.json', 'bc-c01.json', 'bc-c02.json', 'bc-c03.json', 'bc-c04.json', 'bc-c05.json',
  'bc-c06.json', 'bc-c07.json', 'bc-c08.json', 'bc-c09.json', 'bc-c10.json', 'bc-c11.json',
  'bc-c12.json', 'bc-c13.json', 'bc-c14.json', 'bc-c15.json', 'bc-c16.json', 'bc-c17.json',
  'bc-c18.json', 'bc-c19.json', 'bc-c20.json', 'bc-c21.json', 'bc-c22.json', 'bc-c23.json',
  'bc-c24.json', 'bc-c25.json', 'bc-c26.json', 'bc-c27.json', 'bc-c28.json', 'bc-c29.json',
  'bc-c30.json', 'bc-c31.json', 'bc-c32.json', 'bc-c33.json', 'bc-c34.json', 'bc-c35.json',
  'bc-c36.json', 'bc-c37.json', 'bc-c38.json', 'bc-c39.json', 'bc-c40.json', 'bc-c41.json',
  'bc-c42.json', 'bc-c43.json', 'bc-c44.json', 'bc-c45.json', 'bc-c46.json', 'bc-c47.json',
  'bc-c48.json', 'bc-c49.json', 'bc-c50.json', 'bc-c51.json', 'bc-c52.json', 'bc-c53.json',
  'bc-c54.json', 'syn-c01.json', 'syn-c02.json', 'syn-c03.json', 'syn-c04.json',
  'syn-c05.json', 'syn-c06.json', 'syn-c07.json', 'syn-c08.json', 'syn-c09.json',
  'syn-c10.json', 'syn-c11.json', 'syn-c12.json', 'syn-c13.json', 'syn-c14.json',
  '1-d-links2.json', 'syn-c15.json', 'syn-c16.json', 'syn-c17.json',
  'syn-c18.json', 'syn-c19.json', 'syn-c20.json', 'syn-c21.json'
];
/* البيانات الكاملة + الصور: بتتخزن بعد التثبيت بهدوء (٨ ميجا تقريبًا) */
const REST = ["18-d-c1.json", "19-d-c2.json", "20-d-c3.json", "21-d-c4.json", "22-d-c5.json", "23-d-c6.json", "24-d-c7.json", "25-d-c8.json", "26-d-c9.json", "7-c014.jpg", "8-c028.jpg", "9-c033.jpg", "10-c052.jpg", "11-c057.jpg", "12-c061.jpg", "13-c071.jpg", "14-c074.jpg", "15-c322.jpg", "4-chars.json"];
const nf=(req,c,key)=>new Promise(res=>{let done=false;const t=setTimeout(()=>c.match(key).then(h=>{if(h&&!done){done=true;res(h)}}),3000);fetch(req).then(r=>{if(done)return;done=true;clearTimeout(t);if(r&&r.ok){c.put(key,r.clone());res(r)}else c.match(key).then(h=>res(h||r))}).catch(()=>{clearTimeout(t);c.match(key).then(h=>{if(!done){done=true;res(h||Response.error())}})})});
/* ===== إصدارات الملفات (٢١ ديسمبر ٢٠٢٦) — زي البيت وإصحاح =====
   الكاش كان اسمه = البصمة، فكل نشر بيمسح القديم وينزّل كل الملفات تاني.
   دلوقتي: مانيفست بصمات، نقل الملفات المتطابقة من الكاش القديم بدون شبكة،
   وتنزيل المتغيّر بس. المسح بيحصل بعد الترحيل. */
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
  __OLDS = out; return out;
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

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(async c => { await Promise.all(FILES.map(f => revPut(c, f, 'saints-shell-'))); setTimeout(() => REST.forEach(f => revPut(c, f, 'saints-shell-')), 4000); })); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
/* حرس القشرة (١٤ ديسمبر): ممنوع يمسح كاش قديم قبل ما يتأكد إن كاش البيلد الجديد فيه index.html.
   لو الجديد فاضي (تثبيت والجهاز أوفلاين أو النت ضعيف) بينقل القشرة من أحدث كاش قديم الأول،
   عشان التنقّل ما يقعش على صفحة «التطبيق ما فتحش صح» زي ما حصل فعلًا على أجهزة المستخدمين. */
async function __shellGuard() {
  try {
    const cur = await caches.open(SHELL);
    if ((await cur.match('index.html')) || (await cur.match('./'))) return true;
    const olds = (await caches.keys()).filter(k => k.indexOf('saints-shell-') === 0 && k !== SHELL);
    for (const k of olds) {
      try {
        const oc = await caches.open(k);
        for (const rq of await oc.keys()) { try { const v = await oc.match(rq); if (v && v.ok) await cur.put(rq, v); } catch (e) { } }
      } catch (e) { }
      if (await cur.match('index.html')) return true;
    }
    return false;
  } catch (e) { return false; }
}
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    await __shellGuard();
    /* (٢) مسح كل كاشات saints-shell- القديمة: الكاش الحالي بس اللي يفضل، عشان مفيش كاش قديم يسبق الجديد في البحث */
    for (const k of await caches.keys()) if (k.startsWith('saints-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());

  /* 18 ديسمبر 2026: التحكم في الصفحات بعد التنظيف والتحميل المسبق */
  try { e.waitUntil(self.clients.claim()); } catch (err) { }
});
let healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    const c = await caches.open(SHELL);
    const has = (await c.match('index.html')) || (await c.match('./'));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'saints-heal-1';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    try {
      const c2 = await caches.open(SHELL);
      await Promise.all(FILES.map(u => c2.add(new Request(u, { cache: 'no-cache' })).catch(() => 0)));
    } catch (e) { }
  } catch (e) { } finally { healing = false; }
}
/* التنقل: شبكة بتايم أوت ٣ ثواني — لو الـfetch علّق (مش رفض) بنروح للكاش،
   بدل ما الصفحة تقعد على الشاشة اللي قبلها للأبد. نفس نمط katamares. */
function navTO(req) {
  const cached = () => caches.open(SHELL).then(c => c.match('index.html')
    .then(h => h || c.match('./')).then(h => h || offline()));
  return Promise.race([
    fetch(req, { cache: 'reload' }).then(r => {
      if (r && r.ok) { const cp = r.clone(), cp2 = r.clone(); caches.open(SHELL).then(c => { c.put('index.html', cp).catch(() => { }); c.put('./', cp2).catch(() => { }); }).catch(() => { }); }
      return r;
    }),
    new Promise(res => setTimeout(() => res(null), 3000))
  ]).then(r => r || cached()).catch(() => cached());
}

/* ١٩ ديسمبر ٢٠٢٦ (قرار المالك): التنقل بقى شبكة-الأول بمهلة ١.٢ ثانية والكاش بديل فوري.
   السبب: الكاش-الأول كان بيخلّي الجهاز المثبَّت يفضل على البيلد القديم لحد ما الـSW نفسه يتحدّث. */
function navFirst(req, fallback) {
  return Promise.race([
    fetch(new Request(req.url, { cache: 'reload' })),
    new Promise(function (res) { setTimeout(function () { res(null); }, 1200); })
  ]).then(function (r) { return (r && r.ok) ? r : fallback(); })
    .catch(function () { return fallback(); });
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

/* ١ يناير ٢٠٢٧: بحث احتياطي عن صفحة البيت في كاشات التطبيق نفسه.
   سباق تغيير البيلد: الكاش القديم بيتشال والجديد لسه فاضي، فالقشرة تبقى مش موجودة
   والتطبيق يطلع صفحة «ما فتحش». الدالة دي مابتتنادش غير لما القشرة مش موجودة. */
async function shellFromAnyCache() {
  try {
    var names = await caches.keys();
    var PRE = ['saints-shell-', 'saints-'];
    for (var i = 0; i < names.length; i++) {
      var n = String(names[i]);
      if (n === SHELL) continue;
      var own = false;
      for (var k = 0; k < PRE.length; k++) if (n.indexOf(PRE[k]) === 0) { own = true; break; }
      if (!own) continue;
      try {
        var c = await caches.open(n);
        var hit = (await c.match('index.html')) || (await c.match('./')) || (await c.match('/'));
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

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  /* ٢٥ ديسمبر ٢٠٢٦: فحص البيلد لازم يقرأ الشبكة مش الكاش — وبما إن الرد HTML طازة،
     بنصلّح بيه نسخة القشرة تحت المفتاحين (index.html و'./') فأي إدخال قديم يتمسح. */
  if (req.headers.get('X-Build-Check') === '1') {
    e.respondWith(fetch(new Request(req.url, { cache: 'no-store' })).then(function (n) {
      if (n && n.ok) {
        var a = n.clone(), b = n.clone();
        caches.open(SHELL).then(function (c) { c.put('index.html', a).catch(function () { }); c.put('./', b).catch(function () { }); }).catch(function () { });
      }
      return n;
    }).catch(function () {
      return caches.open(SHELL).then(function (c) { return c.match('index.html'); }).then(function (h) { return h || Response.error(); });
    }));
    return;
  }
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js?v=20261226-1055','/build-watch.js?v=build-watch-20270102-1045'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  /* التنقل: القشرة من الكاش فورًا (صفر طلبات)، والشبكة بس لو الكاش فاضي (بيلد جديد) — ١٧ ديسمبر ٢٠٢٦ */
  if (req.mode === 'navigate') {
    healShell();
    e.respondWith((function () { var __cf = function () { return caches.open(SHELL).then(c => c.match('index.html').then(h => h || c.match('./')))
      .then(h => h || shellFromAnyCache())
      .then(h => h || navTO(req)); }; return req.mode === 'navigate' ? ((typeof navigator !== 'undefined' && navigator.onLine === false) ? __cf() : navFirst(req, __cf)) : __cf(); })());
    return;
  }
  /* ملفات البيانات: من الكاش الأول، ولو مش موجودة نجيبها ونخزّنها */
  if (/\.json$/.test(url.pathname)) {
    e.respondWith(caches.open(SHELL).then(c => c.match(req).then(r => r || fetch(req).then(n => { if (n && n.ok) c.put(req, n.clone()); return n; })))).catch(() => anyCached(url, SHELL).then(h => h || Response.error()));
    return;
  }
  /* ٢٧ ديسمبر ٢٠٢٦: المطابقة بالـURL النهائي بالظبط — الـ?v= جزء من المفتاح.
     الكاش مربوط بالبيلد، فالبيلد الجديد = كاش جديد = ملفات جديدة (١٧ ديسمبر ٢٠٢٦). */
  e.respondWith(caches.open(SHELL).then(c => c.match(req).then(r => r || fetch(req).then(n => { if (n && n.ok && n.type === 'basic') c.put(req, n.clone()); return n; })))).catch(() => anyCached(url, SHELL).then(h => h || Response.error()));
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
