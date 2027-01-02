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
  var APP = 'occasions';
  var PREFIXES = ["occ-"];
  var SCOPE_PATH = '/occasions/';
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
const BUILD = 'occasions-20270102-0130';
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/occasions/",P=["occ-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
/* مفيش مسح للكاش القديم وفيه صفحة مفتوحة: الصفحة دي لسه بتقرأ ملفاتها منه.
   المسح بيحصل في تفعيل تالي لما مايكونش فيه صفحة مفتوحة. */
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
const SHELL = 'occ-shell-' + BUILD;
const PREV = ['occasions-20261212-2425', 'occasions-20261212-2400', 'occasions-20261212-2330', 'occasions-20261211-1530', 'occasions-20261211-1500', 'occasions-20261211-1450', 'occasions-20261211-1400', 'occasions-20261211-1350', 'occasions-20261211-1315', 'occasions-20261211-1236', 'occasions-20261211-1221', 'occasions-20261211-1202', 'occasions-20261211-1021', 'occasions-20261211-1005', 'd41b7c92', '25ee1c6b', 'occ-shell-occappbar-0b1a0c57fe', 'occ-shell-occappbar-a2c9bfb9ec', 'occ-shell-occappbar-ed1095d179', 'occ-shell-occappbar-135a26dba9', 'occ-shell-occappbar-c799ec1fb3', 'occ-shell-occappbar-31b86e1083', 'occ-shell-occappbar-9b7d5aa457', 'occ-shell-1c0c31b7']; /* النسخة القديمة للصفحات المفتوحة */
const FILES = [
  '/shared/ui/curtain-wheels-off.js?v=cwo6-20261231-1155',
  './', 'index.html', '/shared/ui/fonts.js?v=fonts-8', 'print.html?v=occasions-20261231-1400', 'print.css?v=occasions-20261231-1400', 'oc-print.js?v=occasions-20261228-0030', '/shared/ui/tokens.css?v=v2-20261224c',
  '/shared/ui/base.css?v=v2-20261224c', '/shared/ui/components.css?v=v2-20261224c',
  '/shared/sfx-flag.js', '/build-watch.js?v=build-watch-20270102-1045', 'splash/1290x2796.png',
  'splash/1179x2556.png', 'splash/1284x2778.png', 'splash/1242x2688.png',
  'splash/1170x2532.png', 'splash/1125x2436.png', 'splash/828x1792.png', 'splash/750x1334.png',
  'splash/1536x2048.png', 'splash/1668x2388.png', 'splash/2048x2732.png',
  'splash/1640x2360.png', 'splash/1620x2160.png', 'splash/1488x2266.png',
  'manifest.webmanifest', 'icons/icon-192-v5.png', 'icons/icon-48-v5.png',
  'icons/favicon-32-v5.png', 'icons/favicon-16-v5.png', 'icons/favicon-v5.ico',
  'icons/apple-touch-icon-v5.png', 'fonts/cairo-arabic-700.woff2',
  'style.css?v=occasions-20261229-1423', 'appbar.css?v=occasions-20261226-1100',
  'gold.css?v=occasions-20261226-1100', 'sakinah.css?v=occasions-20261226-1100',
  '/v7.css?v=v7-20261220-1430', '/occasions/oc8.css?v=occasions-20261229-1423',
  '/occasions/oc9.css?v=occasions-20261226-1100',
  '/occasions/oc10.css?v=occasions-20261226-1100',
  '/occasions/ch.css?v=occasions-20261226-1100', '/shared/ui/curtain.css?v=v2-20261224c',
  '/shared/ui/curtain-unified.css?v=cu2-20261225-0355',
  '/shared/ui/curtain-unified.js?v=cu11-20270102-1200',
  '/shared/ui/wheel.js?v=whl31-20261225-1225', 'app.js?v=occasions-20261228-2128', '/privacy/',
  'appbar.js', '/boot-guard.js', '/update-pill.js?v=20261226-1055',
  '/v7.js?v=v7-20270102-1200', '/occasions/occ-chapter.js?v=occasions-20261223-095337',
  '/sw-boot.js?v=20261225-2340', '/shared/ui/curtain.js?v=occasions-20261223-231759',
  '/shared/ui/wheel.css?v=whl31-20261225-1225',
  '/occasions/night.css?v=occasions-20261226-1100', 'oc-orbs.js?v=occasions-20270102-0245',
  'oc-match.css?v=occasions-20261229-1540', 'oc-pbtn.css?v=occasions-20261229-1600',
  'fonts/occ-amiri400.woff2', 'fonts/occ-amiri700.woff2', 'fonts/occ-naskh.woff',
  'fonts/occ-kufi.woff', 'fonts/occ-ruqaa400.woff2', 'fonts/occ-ruqaa700.woff2',
  'data/occ-lite.json', 'data/occ-sermons.json', 'data/occ-body-shabab.json',
  'icons/icon-512-v5.png', 'icons/maskable-512-v5.png', 'fonts/elmessiri.woff2',
  'fonts/arefruqaa-arabic-700.woff2', 'img/logo-eyad.svg', 'img/logo-shabab.svg',
  'img/logo-afrah.svg', 'img/logo-khidma.svg', 'img/logo-ganayez.svg', 'img/logo-other.svg',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'data/occ-body-afrah-0.json', 'data/occ-body-afrah-1.json', 'data/occ-body-afrah-2.json',
  'data/occ-body-afrah-3.json', 'data/occ-body-afrah-4.json', 'data/occ-body-afrah-5.json',
  'data/occ-body-afrah-6.json', 'data/occ-body-afrah-7.json', 'data/occ-body-afrah-8.json',
  'data/occ-body-afrah-9.json', 'data/occ-body-afrah.json', 'data/occ-body-eyad-0.json',
  'data/occ-body-eyad-1.json', 'data/occ-body-eyad-10.json', 'data/occ-body-eyad-11.json',
  'data/occ-body-eyad-12.json', 'data/occ-body-eyad-13.json', 'data/occ-body-eyad-14.json',
  'data/occ-body-eyad-15.json', 'data/occ-body-eyad-16.json', 'data/occ-body-eyad-17.json',
  'data/occ-body-eyad-18.json', 'data/occ-body-eyad-2.json', 'data/occ-body-eyad-3.json',
  'data/occ-body-eyad-4.json', 'data/occ-body-eyad-5.json', 'data/occ-body-eyad-6.json',
  'data/occ-body-eyad-7.json', 'data/occ-body-eyad-8.json', 'data/occ-body-eyad-9.json',
  'data/occ-body-eyad.json', 'data/occ-body-ganayez-0.json', 'data/occ-body-ganayez-1.json',
  'data/occ-body-ganayez-2.json', 'data/occ-body-ganayez-3.json',
  'data/occ-body-ganayez-4.json', 'data/occ-body-ganayez-5.json',
  'data/occ-body-ganayez-6.json', 'data/occ-body-ganayez-7.json',
  'data/occ-body-ganayez-8.json', 'data/occ-body-ganayez-9.json', 'data/occ-body-ganayez.json',
  'data/occ-body-khidma-0.json', 'data/occ-body-khidma-1.json', 'data/occ-body-khidma-2.json',
  'data/occ-body-khidma-3.json', 'data/occ-body-khidma-4.json', 'data/occ-body-khidma-5.json',
  'data/occ-body-khidma-6.json', 'data/occ-body-khidma-7.json', 'data/occ-body-khidma-8.json',
  'data/occ-body-khidma-9.json', 'data/occ-body-khidma.json', 'data/occ-body-other-0.json',
  'data/occ-body-other-1.json', 'data/occ-body-other-2.json', 'data/occ-body-other-3.json',
  'data/occ-body-other-4.json', 'data/occ-body-other-5.json', 'data/occ-body-other-6.json',
  'data/occ-body-other-7.json', 'data/occ-body-other-8.json', 'data/occ-body-other-9.json',
  'data/occ-body-other-10.json', 'data/occ-body-other-11.json', 'data/occ-body-other-12.json',
  'data/occ-body-other.json', 'data/occ-body-shabab-0.json', 'data/occ-body-shabab-1.json',
  'data/occ-body-shabab-2.json', 'data/occ-body-shabab-3.json', 'data/occ-body-shabab-4.json',
  'data/occ-body-shabab-5.json', 'data/occ-body-shabab-6.json', 'data/occ-body-shabab-7.json',
  'data/occ-body-shabab-8.json', 'data/occ-body-shabab-9.json', 'data/occ.json'
];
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

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(async c => { await Promise.all(FILES.map(f => revPut(c, f, 'occ-shell-'))); setTimeout(async () => { for (const f of ["data/occ-body-eyad.json", "data/occ-body-afrah.json", "data/occ-body-khidma.json", "data/occ-body-ganayez.json", "data/occ-body-other.json", "data/occ-body-shabab.json"]) { try { if (!(await c.match(f))) { const r = await fetch(f); if (r.ok) await c.put(f, r); } } catch (e) { } await new Promise(z => setTimeout(z, 1500)); } }, 8000); })); });
/* حرس القشرة (١٤ ديسمبر): ممنوع نمسح كاش قديم قبل ما نتأكد إن الكاش الجديد فيه index.html.
   لو الجديد فاضي (تثبيت والجهاز أوفلاين/النت ضعيف) بننقل القشرة من أحدث كاش قديم بدل ما نمسحها،
   وإلا التنقّل بيرجّع «التطبيق ما فتحش صح» زي ما حصل فعلًا. */
async function shellGuard() {
  try {
    const cur = await caches.open(SHELL);
    const has = (await cur.match('index.html')) || (await cur.match('./'));
    if (has) return true;
    const olds = (await caches.keys()).filter(k => k.startsWith('occ-shell-') && k !== SHELL);
    for (const k of olds) {
      try {
        const oc = await caches.open(k);
        const rq = await oc.keys();
        for (const r of rq) { try { const v = await oc.match(r); if (v && v.ok) await cur.put(r, v); } catch (e) { } }
      } catch (e) { }
      if (await cur.match('index.html')) return true;
    }
    return false;
  } catch (e) { return false; }
}
self.addEventListener('activate', e => { e.waitUntil((async () => { const ok = await shellGuard(); if (ok) { for (const k of await caches.keys()) if (k.startsWith('occ-shell-') && k !== SHELL) await caches.delete(k); } await self.clients.claim(); })()); 
  /* 18 ديسمبر 2026: التحكم في الصفحات بعد التنظيف والتحميل المسبق */
  try { e.waitUntil(self.clients.claim()); } catch (err) { }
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
    const has = (await c.match('index.html')) || (await c.match('./'));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'occ-occappbar-20261208e';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 2 * 60e3) return;   /* بدل ٦ ساعات: دقيقتين */
    await fc.put(flag, new Response(String(Date.now())));
    try {
      const c2 = await caches.open(SHELL);
      await Promise.all(FILES.map(u => c2.add(new Request(u, { cache: 'no-cache' })).catch(() => 0)));
    } catch (e) { }
  } catch (e) { } finally { healing = false; }
}

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
/* التنقل: شبكة بتايم أوت ٣ ثواني — لو الـfetch علّق (مش رفض) بنروح للكاش،
   بدل ما الصفحة تقعد على الشاشة اللي قبلها للأبد. نفس نمط katamares. */
function navTO(req) {
  const cached = async () => {
    const c = await caches.open(SHELL);
    let h = (await c.match('index.html')) || (await c.match('./'));
    if (h) return h;
    /* القشرة مش في كاش البيلد الحالي: بندوّر في أي كاش occ-* تاني قبل صفحة الخطأ */
    for (const k of await caches.keys()) {
      if (k.indexOf('occ-') !== 0) continue;
      try {
        const cc = await caches.open(k);
        h = (await cc.match('index.html')) || (await cc.match('./'));
        if (h) return h;
      } catch (e) { }
    }
    return offline();
  };
  return Promise.race([
    fetch(req, { cache: 'reload' }).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(SHELL).then(c => c.put('index.html', cp)).catch(() => { }); }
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
   والتطبيق يطلع صفحة «ما فتحش». الدالة دي مابتتناداش غير لما القشرة مش موجودة. */
async function shellFromAnyCache() {
  try {
    var names = await caches.keys();
    var PRE = ['occ-shell-', 'occasions-', 'occ-'];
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
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js?v=20261226-1055','/build-watch.js?v=build-watch-20270102-1045'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  /* الكاش الأول لكل حاجة (١٧ ديسمبر ٢٠٢٦): القشرة والكود والبيانات مربوطة بالبيلد،
     فالبيلد الجديد = كاش جديد = تنزيل. كده مفيش محاولة شبكة تفشل أوفلاين ولا على واي فاي من غير نت.
     و«المحتوى ما يتقدمش قديم بعد النشر» مضمون لأن اسم الكاش فيه البيلد. */
  if (req.mode === 'navigate') {
    healShell();
    e.respondWith((function () { var __cf = function () { return caches.open(SHELL).then(c => c.match('index.html').then(h => h || c.match('./'))).then(h => h || shellFromAnyCache()).then(h => h || navTO(req)); }; return req.mode === 'navigate' ? navFirst(req, __cf) : __cf(); })());
    return;
  }
  if (/\/(app\.js|style\.css)$/.test(url.pathname)) {
    e.respondWith(caches.open(SHELL).then(c => c.match(req).then(r => r || fetch(req, { cache: 'no-cache' }).then(n => { if (n && n.ok) c.put(req, n.clone()).catch(() => { }); return n; })))).catch(() => anyCached(url, SHELL).then(h => h || Response.error()));
    return;
  }
  if (/\/data\/occ-body-[a-z]+(-\d+)?\.json$/.test(url.pathname) || /\/data\/occ[^/]*\.json$/.test(url.pathname)) {
    e.respondWith(caches.open(SHELL).then(c => c.match(req).then(r => r || fetch(req, { cache: 'no-cache' }).then(n => { if (n && n.ok) c.put(req, n.clone()).catch(() => { }); return n; })))).catch(() => anyCached(url, SHELL).then(h => h || Response.error()));
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req)).then(r => r || fetch(req))).catch(() => anyCached(url, SHELL).then(h => h || Response.error()));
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
