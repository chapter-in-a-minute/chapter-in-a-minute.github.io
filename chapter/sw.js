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
  var DEPS = ["/boot-guard.js", "/update-pill.js", "/build-watch.js", "/vcons.css?v=1", "/shared/pageturn.js", "/shared/pageturn.css", "/shared/ui/reader.css?v=chapter-reader-20261227-1235", "/shared/ui/reader.js?v=chapter-reader-20261227-1235"];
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
const BUILD = 'hf68-20261227-1657';
const PREV = ['chapter-aq-full-20261218-2150', 'chapter-gold-card-20261218-2114', 'chapter-gold-card-20261218-2058', 'chapter-gold-card-20261218-1625', 'chapter-20261217-8209', 'chapter-20261215-2780', 'chapter-20261214-2690', 'chapter-20261214-2690', 'chapter-20261214-2690', 'chapter-20261214-2690', 'ekhah-shell-chapter-20261214-2690', 'ekhah-shell-chapter-20261214-2690', 'ekhah-shell-chapter-20261214-2690', 'ekhah-shell-chapter-20261214-2690', 'ekhah-shell-chapter-20261214-2690', 'ekhah-shell-chapter-20261214-2690', 'ekhah-shell-chapter-20261214-2690', 'ekhah-shell-chapter-20261214-2690', 'ekhah-shell-f3a9d120', 'ekhah-shell-c658d419', 'ekhah-shell-a054b540', 'ekhah-shell-484cb474', 'ekhah-shell-400ae1f7', 'ekhah-shell-c4a8d03f', 'ekhah-shell-dcf0c7bd80', 'ekhah-shell-8e9c9d82cc', 'ekhah-shell-b72e8a9d61', 'ekhah-shell-0f03f25a68', 'ekhah-shell-00db468f60', 'ekhah-shell-15cfd9999c', 'ekhah-shell-33ad392764', 'ekhah-shell-58cf9b78', 'ekhah-shell-9f3c1e7b', 'ekhah-shell-4b848f95', 'ekhah-shell-5c7d1e02', 'ekhah-shell-5c7d1e03', 'ekhah-shell-b7d2e041', 'ekhah-shell-c41e8b07'];
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/chapter/",P=["ekhah-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
/* مفيش مسح للكاش القديم وفيه صفحة مفتوحة: الصفحة دي لسه بتقرأ ملفاتها منه.
   المسح بيحصل في تفعيل تالي لما مايكونش فيه صفحة مفتوحة. */
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
const SHELL = 'ekhah-shell-' + BUILD;

/* b17: طلب متجاوز لكاش المتصفح والـCDN. البيلد بيتحط في الاستعلام عشان النسخة
   الجديدة توصل أول فتحة على النت، والكاش يفضل احتياطي أوفلاين. */
function bustReq(req) {
  var u = req.url, sep = u.indexOf('?') < 0 ? '?' : '&';
  return new Request(u + sep + 'b=' + encodeURIComponent(BUILD), { cache: 'no-store' });
}
const FILES = ['/shared/sfx-flag.js', '/shared/ui/curtain-unified.js?v=cu9-20261225-2110', '/shared/ui/wheel.js?v=whl31-20261225-1225', 'hybrid.js?v=20261227-1510', 'app-p4.js?v=chapter-p4-20261224-2150', 'hybrid.css?v=20261227-1500', 'night-fix.css?v=chapter-20261225', 'ui-fix.css?v=hf68-20261227-1235', '/shared/ui/wheel.css?v=whl31-20261225-1225', 'wheels.css?v=chapter-20261225-0145', '/shared/ui/curtain-unified.css?v=cu9-20261225-2110', '/vcons.css?v=1','./', 'index.html', 'v2.css?v=chapter-20261224', 'crit-reader.css', 'sync.js?v=20261227-0320', 'app.js?v=20261227-1240', 'aq.js', 'appbar.js', 'polish.js', 'tools-extra.js', '/shared/pageturn.js', '/shared/ui/reader.css?v=chapter-reader-20261227-1235', '/shared/ui/reader.js?v=chapter-reader-20261227-1235', 'sfx/turn.mp3', 'sfx/turn.ogg', 'sfx/turn.webm', 'books-index.json', 'manifest.webmanifest', 'icons/icon-192.png', '/boot-guard.js', '/update-pill.js?v=20261225-2340', '/build-watch.js?v=20261226-1700',
  /* ٢٢ ديسمبر ٢٠٢٦ (أوفلاين): ch4/ch5/pageturn والخطوط كانت بتفشل أوفلاين — التنسيق والتقليب والخطوط مش بتظهر */
  'fonts/naskh.woff2', 'fonts/cairo-arabic-700.woff2', 'fonts/cairo-latin-700.woff2', 'fonts/arefruqaa-arabic-700.woff2', 'fonts/arefruqaa-latin-700.woff2', 'fonts/noto-greek-700.woff2', 'fonts/noto-hebrew-700.woff2', 'fonts/almarai-700.woff2'];
const LATE = ['fonts/cairo-arabic-700.woff2', 'fonts/naskh.woff2', 'fonts/arefruqaa-arabic-700.woff2', 'sermons.json', 'books.json', 'data/read-in.json', 'data/reading-plan.json', 'bida3-data/index.json', 'bida3-data/refs.json', 'data/aq-chapter-map.json'];
const REST = ['bida3-data/items/adoptionism.json', 'bida3-data/items/aerius.json', 'bida3-data/items/anomoeanism.json', 'bida3-data/items/anthropomorphism.json', 'bida3-data/items/apollinarianism.json', 'bida3-data/items/arianism.json', 'bida3-data/items/docetism.json', 'bida3-data/items/donatism.json', 'bida3-data/items/ebionism.json', 'bida3-data/items/encratism.json', 'bida3-data/items/eutychianism.json', 'bida3-data/items/gnosticism.json', 'bida3-data/items/god-attributes.json', 'bida3-data/items/god-existence.json', 'bida3-data/items/god-incomprehensible.json', 'bida3-data/items/god-names.json', 'bida3-data/items/god-unity.json', 'bida3-data/items/iconoclasm.json', 'bida3-data/items/inc-annunciation.json', 'bida3-data/items/inc-sinless.json', 'bida3-data/items/inc-testimonies.json', 'bida3-data/items/inc-theotokos.json', 'bida3-data/items/inc-two-natures.json', 'bida3-data/items/incarnation.json', 'bida3-data/items/judaizing.json', 'bida3-data/items/macedonianism.json', 'bida3-data/items/manichaeism.json', 'bida3-data/items/marcionism.json', 'bida3-data/items/messalianism.json', 'bida3-data/items/millenarianism.json', 'bida3-data/items/modalism.json', 'bida3-data/items/monothelitism.json', 'bida3-data/items/montanism.json', 'bida3-data/items/nestorianism.json', 'bida3-data/items/novatianism.json', 'bida3-data/items/origenism.json', 'bida3-data/items/pelagianism.json', 'bida3-data/items/redemption.json', 'bida3-data/items/simony.json', 'bida3-data/items/spirit.json', 'bida3-data/items/tri-creed.json', 'bida3-data/items/tri-father.json', 'bida3-data/items/tri-son.json', 'bida3-data/items/tri-spirit.json', 'bida3-data/items/tri-unity.json', 'bida3-data/items/trinity.json', 'books.json', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-48.png', 'icons/hero.webp','icons/icon-192.webp','data/bundle/hashes.json', 'fonts/cairo-latin-700.woff2', 'fonts/arefruqaa-latin-700.woff2', 'fonts/noto-hebrew-700.woff2', 'fonts/noto-greek-700.woff2', 'data/bundle/kjv-1.json.gz', 'data/bundle/kjv-2.json.gz', 'data/bundle/kjv-3.json.gz', 'data/bundle/kjv-4.json.gz', 'data/bundle/kjv-5.json.gz', 'data/bundle/kjv-6.json.gz', 'data/bundle/kjv-7.json.gz'];
const nf=(req,c,key)=>new Promise(res=>{let done=false;const t=setTimeout(()=>c.match(key).then(h=>{if(h&&!done){done=true;res(h)}}),3000);fetch(req).then(r=>{if(done)return;done=true;clearTimeout(t);if(r&&r.ok){c.put(key,r.clone());res(r)}else c.match(key).then(h=>res(h||r))}).catch(()=>{clearTimeout(t);c.match(key).then(h=>{if(!done){done=true;res(h||Response.error())}})})});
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

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(async c => {
  /* الموجة ١ (٢٧ ديسمبر ٢٠٢٦ — قياس الأداء): التثبيت بقى ٨ ملفات حرجة بس، والباقي بعد ٣٠ ثانية
     بحد توازي ٢، والمانيفست وحزمة تكوين ١ بعد ٩٠ ثانية. السبب: الحلقة المتسلسلة على ٣٤ ملف
     كانت بتزاحم طلبات الفتح الأولى (القياس: تثبيت لسه شغال بعد ١٠٧ ثانية على شبكة بطيئة). */
  await c.add(new Request('index.html', { cache: 'reload' })).catch(() => 0);
  const CRIT = ['crit-reader.css', 'v2.css?v=chapter-20261224', 'app.js?v=20261227-1240',
    'sync.js?v=20261227-0320', '/shared/ui/reader.css?v=chapter-reader-20261227-1235',
    '/shared/ui/reader.js?v=chapter-reader-20261227-1235', 'books-index.json', 'fonts/naskh.woff2',
    /* ٢٧ ديسمبر ٢٠٢٦: شريط علوي/تلميع ناقصين في أول دقيقة = عيب ظاهر أوفلاين — دول جزء من الشاشة */
    'appbar.js', 'polish.js'];
  for (const f of CRIT) { await revPut(c, f, 'ekhah-shell-').catch(() => 0); }
  const rest = FILES.filter(f => f !== 'index.html' && CRIT.indexOf(f) < 0);
  const two = async (list) => { for (let i = 0; i < list.length; i += 2) { await Promise.all(list.slice(i, i + 2).map(f => revPut(c, f, 'ekhah-shell-').catch(() => 0))); } };
  setTimeout(() => { two(rest); }, 30000);
  setTimeout(() => { two(LATE); }, 60000);
  setTimeout(() => { (async () => {
    try {
      const mf = await (await fetch('data/bundle/manifest.json', { cache: 'no-store' })).json();
      await c.add(new Request('data/bundle/manifest.json', { cache: 'reload' })).catch(() => 0);
      const want = ['chapter-gen-1', 'chmeta-1'];
      for (const id of want) {
        const b = (mf.bundles || []).find(x => x.id === id);
        if (b) await c.add(new Request('data/bundle/' + b.id + '.json.gz?v=' + b.hash, { cache: 'reload' })).catch(() => 0);
      }
    } catch (e) { }
  })(); }, 90000);
})); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
/* حرس القشرة (١٤ ديسمبر): ممنوع يمسح كاش قديم قبل ما يتأكد إن كاش البيلد الجديد فيه index.html.
   لو الجديد فاضي (تثبيت والجهاز أوفلاين أو النت ضعيف) بينقل القشرة من أحدث كاش قديم الأول،
   عشان التنقّل ما يقعش على صفحة «التطبيق ما فتحش صح» زي ما حصل فعلًا على أجهزة المستخدمين. */
async function __shellGuard() {
  try {
    const cur = await caches.open(SHELL);
    if ((await cur.match('index.html', { ignoreSearch: true })) || (await cur.match('./', { ignoreSearch: true }))) return true;
    const olds = (await caches.keys()).filter(k => k.indexOf('ekhah-shell-') === 0 && k !== SHELL);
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
    for (const k of await caches.keys()) if (k.startsWith('ekhah-shell-') && k !== SHELL) await caches.delete(k);
    /* الموجة ٢ (٢٧ ديسمبر ٢٠٢٦): كاش المانيفست مربوط ببصمة البيلد — بنشيل أي نسخة ببصمة قديمة */
    try {
      const dc = await caches.open('ch-bundles');
      for (const rq of await dc.keys()) {
        if (rq.url.indexOf('data/bundle/manifest.json') < 0) continue;
        if (rq.url.indexOf('b=' + encodeURIComponent(BUILD)) < 0) await dc.delete(rq);
      }
    } catch (e) { }
    await self.clients.claim();
  })());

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
    const has = (await c.match('index.html', { ignoreSearch: true })) || (await c.match('./', { ignoreSearch: true }));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'ekhah-2b7d5e10c4';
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

/* التنقل: شبكة بس بتايم أوت — لو الـfetch علّق (مش رفض) بنروح للكاش،
   بدل ما الصفحة تقعد على الشاشة اللي قبلها للأبد. نفس نمط katamares. */
function navTO(req) {
  const cached = () => caches.open(SHELL).then(c => c.match('index.html', { ignoreSearch: true })
    .then(h => h || c.match('./')).then(h => h || offline()));
  return Promise.race([
    fetch(bustReq(req)).then(r => {
      if (r && r.ok) { const cp = r.clone(), cp2 = r.clone(); caches.open(SHELL).then(c => { c.put('index.html', cp).catch(() => { }); c.put('./', cp2).catch(() => { }); }).catch(() => { }); }
      return r;
    }),
    new Promise(res => setTimeout(() => res(null), 1200))
  ]).then(r => r || cached()).catch(() => cached());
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
      return caches.open(SHELL).then(function (c) { return c.match('index.html', { ignoreSearch: true }); }).then(function (h) { return h || Response.error(); });
    }));
    return;
  }
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js?v=20261225-2340','/build-watch.js?v=20261226-1700','/v7.css','/v7.js'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  /* navigator.onLine مش موجود في بيئة الاختبار الوهمية (sw-test) — بنحسبه بأمان */
  const netUp = !(typeof navigator !== 'undefined' && navigator.onLine === false);
  /* ٢٢ ديسمبر ٢٠٢٦: الـfallback كان بيرجّع index.html لأي أصل مش في الكاش (CSS/JS/خط) —
     فالمتصفح كان بيرفضهم. القشرة بتتخدم للتنقّل بس؛ أي أصل تاني يفشل بنظافة. */
  const shell = () => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }).then(h => h || (req.mode === 'navigate' ? c.match('index.html', { ignoreSearch: true }) : null)));
  /* مانيفست الحزم: شبكة الأول وقت وجود نت (نسخة جديدة توصل)، وكاش على طول أوفلاين */
  if (/\/data\/bundle\/manifest\.json$/.test(url.pathname)) {
    if (!netUp) {
      /* ٢١ ديسمبر ٢٠٢٦: المانيفست كمان بيتاخد من الكاش العام بتاع «بيت أبويا» لو مش موجود هنا */
      e.respondWith(caches.open('ch-bundles').then(c => c.match(req, { ignoreSearch: true }))
        .then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || Response.error()));
      return;
    }
    e.respondWith(fetch(new Request(req.url, { cache: 'no-store' }))
      .then(r => { if (r && r.ok) { const cp = r.clone(); caches.open('ch-bundles').then(c => c.put(req, cp)).catch(() => { }); } return r; })
      .catch(() => caches.open('ch-bundles').then(c => c.match(req, { ignoreSearch: true }))
        .then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || Response.error())));
    return;
  }
  /* حزم المحتوى: كاش دائم أولًا (sync.js بيخزّنها في ch-bundles) — أوفلاين كامل.
     التخزين هنا مش بيعمل clone على جسم متدفق: ده كان بيكسر الرد في كروم. */
  if (/\/data\/bundle\//.test(url.pathname)) {
    /* ٢١ ديسمبر ٢٠٢٦: التحميل الكامل في «بيت أبويا» بيخزّن في كاش عام hub-offline-v1.
       لو الحزمة مش في ch-bundles، بندوّر في الكاش العام قبل ما نرجّع فشل أوفلاين. */
    e.respondWith(caches.open('ch-bundles').then(c => c.match(req))
      .then(r => r || caches.match(req, { ignoreSearch: true })
        .then(g => g || (netUp ? fetch(req).catch(() => caches.match(req, { ignoreSearch: true }).then(x => x || Response.error())) : Response.error()))));
    return;
  }
  /* بقية ملفات المحتوى (التفسير إصحاح بإصحاح · الخلفيات · الملخصات · كروت الكلمات · الموسوعة):
     كاش دائم أولًا، والشبكة لو مش موجودة. كده أي ملف اتقرأ مرة بيفضل شغال أوفلاين. */
  if (/\/data\//.test(url.pathname)) {
    /* ٢٠ ديسمبر ٢٠٢٦ (أوفلاين): data/reading-plan.json وdata/read-in.json بيتخزّنوا في كاش القشرة
       (قايمة LATE)، والفرع ده كان بيدوّر في ekhah-data بس — فرجعوا ٥٠٤ أوفلاين وسطرين
       «عهد قديم / عهد جديد» في كارطة اقرأ اليوم غابوا. بقى بيدوّر في كل الكاشات الأول. */
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      if (!netUp) return Response.error();
      return caches.open('ekhah-data').then(c => c.match(req).then(hit0 => {
      if (hit0) return hit0;
      return fetch(req).then(n => {
        if (!n || !n.ok) return n;
        return n.arrayBuffer().then(buf => {
          try { c.put(req, new Response(buf, { status: n.status, headers: n.headers })).catch(() => { }); } catch (e) { }
          return new Response(buf, { status: n.status, statusText: n.statusText, headers: n.headers });
        });
      });
      }));
    }));
    return;
  }
  /* عظات القناة (١٩ ديسمبر ٢٠٢٦): شبكة الأول في كل فتحة — الملف بيتحدّث يوميًا في الريبو،
     والكاش الدائم كان بيحجب الجديد للأبد. أوفلاين: آخر نسخة مخزّنة. */
  if (/\/sermons\.json$/.test(url.pathname)) {
    e.respondWith(caches.open('ekhah-data').then(c => fetch(new Request(req.url, { cache: 'no-store' }))
      .then(n => { if (n && n.ok) { const cp = n.clone(); c.put(req, cp).catch(() => { }); } return n; })
      .catch(() => c.match(req, { ignoreSearch: true }).then(h => h || Response.error()))));
    return;
  }
  /* التنقل: القشرة من الكاش فورًا (صفر طلبات)، والشبكة بس لو الكاش فاضي (بيلد جديد) */
  if (req.mode === 'navigate') {
    healShell();
    /* ١٩ ديسمبر ٢٠٢٦ (قرار المالك): التنقل بقى **شبكة الأول** بمهلة ١.٢ ثانية، والكاش بديل فوري.
       السبب: الكاش-الأول كان بيخلي الجهاز المثبَّت يفضل على البيلد القديم لحد ما الـSW نفسه يتحدّث،
       فالتحديث يوصل متأخر أو ما يوصلش. دلوقتي أول فتحة بتروح للشبكة (index.html بيبقى طازة دايمًا)
       وأوفلاين أو شبكة بطيئة بيرجع للكاش على طول — مفيش انتظار ومفيش شاشة فاضية. */
    e.respondWith(netUp ? navTO(req) : caches.open(SHELL).then(c => c.match('index.html', { ignoreSearch: true })
      .then(h => h || c.match('./')).then(h => h || offline())));
    return;
  }
  /* الكود وbooks.json: الكاش الأول (الكاش مربوط بالبيلد، فالبيلد الجديد = كاش جديد = تنزيل) */
  /* ٢٧ ديسمبر ٢٠٢٦ (عطل «إصحاح لا يستجيب» — شاشة بيضا):
     كان هنا ignoreSearch:true، فطلب app.js?v=<جديد> كان بيتلقط على app.js?v=<قديم> المخزّن،
     والتطبيق كان بيشتغل بـHTML جديد + JS قديم. ممنوع ignoreSearch على أصل متنسّخ:
     المفتاح لازم يطابق الـURL كامل بالـquery، ولو الـ?v= مختلف → مفيش مطابقة → شبكة.
     لو الشبكة فشلت، بنرجّع فشل نظيف بدل نسخة من إصدار تاني. */
  e.respondWith(caches.open(SHELL).then(c => c.match(req).then(r => r
    || (netUp ? fetch(req).then(n => { if (n && n.ok && n.type === 'basic') c.put(req, n.clone()).catch(() => { }); return n; }).catch(() => Response.error()) : Response.error()))));
});
