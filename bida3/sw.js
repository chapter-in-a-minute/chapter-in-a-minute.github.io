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
  var APP = 'bida3';
  var PREFIXES = ["bida3-"];
  var SCOPE_PATH = '/bida3/';
  var DEPS = ["/boot-guard.js", "/update-pill.js", "/build-watch.js", "/vcons.css", "/v7.css", "/v7.js", "/shared/", "/fonts/"];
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
const BUILD = 'bida3-20261227-1705';

/* b17: طلب متجاوز لكاش المتصفح والـCDN، والكاش احتياطي أوفلاين. */
function bustReq(req) {
  var u = req.url, sep = u.indexOf('?') < 0 ? '?' : '&';
  return new Request(u + sep + 'b=' + encodeURIComponent(BUILD), { cache: 'no-store' });
}
var CACHE = 'bida3-' + BUILD;
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/bida3/",P=["bida3-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

/* ٢٦ ديسمبر ٢٠٢٦ (نفس عطل البيت): مدخل القشرة لازم يكون HTML. البلوك اللي بيكتب أي رد
   no-cache/reload/no-store فوق index.html كان بيسمح لملف بيانات (JSON) يكتب نفسه مكان الصفحة.
   htmlOnly بترجّع null لأي مدخل مش text/html، فيروح التنقل للشبكة ويعيد بناء القشرة. */
function htmlOk(r) {
  try { return ((r.headers.get('Content-Type') || '').toLowerCase().indexOf('text/html') === 0); } catch (e) { return false; }
}
async function htmlOnly(r) { return (r && htmlOk(r)) ? r : null; }

/* مفيش مسح للكاش القديم وفيه صفحة مفتوحة: الصفحة دي لسه بتقرأ ملفاتها منه.
   المسح بيحصل في تفعيل تالي لما مايكونش فيه صفحة مفتوحة. */
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
var ASSETS = ['/shared/sfx-flag.js', '/shared/ui/curtain-unified.js?v=cu9-20261225-2110', '/shared/ui/wheel.js?v=whl31-20261225-1225', '/sw-boot.js?v=20261225-2340', 'orbs.js?v=bida3-orbs-320-20261227', '/shared/ui/tokens.css?v=v2-20261224c', '/shared/ui/base.css?v=v2-20261224c', '/shared/ui/components.css?v=v2-20261224c', '/shared/ui/curtain-unified.css?v=cu3-20261225-0430', '/shared/ui/wheel.css?v=whl31-20261225-1225', '/vcons.css?v=1',
    './', 'index.html', 'app.css', 'sakinah.css?v=bida3-20261220-2223', 'gold.css?v=bida3-20261220-2223', 'bid.css', 'aqtab.css?v=bida3-20261226-1730', 'bid3.css', 'm5.css?v=bida3-20261226-1730', 'bd8.css?v=bida3-20261226-1730', 'bd9.css?v=bida3-20261221-154045', 'bd10.css?v=bida3-20261221-154045', 'aqtab.js?v=bida3-20261222-171214', 'app.js', 'ch.css?v=bida3-20261221-214334', 'ch-notes.js?v=bida3-20261221-214334', 'bd8.js?v=bida8-20261221-0600',
    'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
    'fonts/scheherazade.woff2', 'fonts/aref-ruqaa.woff2',
    '/fonts/plex400.woff2', '/fonts/plex700.woff2', '/fonts/amiri-display-700.woff2',
    'data/index.json', 'data/search.json', 'aqtab.css?v=bida3-20261226-1730', 'aqtab.js?v=bida3-20261222-171214', 'data/aqtab-add.json', 'data/aq/index.json', 'data/aq/axes.json', 'data/aq/bab/1.json', 'data/aq/bab/2.json', 'data/aq/bab/3.json', 'data/aq/bab/4.json', 'data/aq/bab/5.json', 'data/aq/bab/6.json', 'data/aq/bab/7.json', 'data/aq/bab/8.json', 'data/aq/bab/9.json', 'data/aq/bab/10.json', 'data/aq/bab/11.json', 'data/aq/bab/12.json', 'data/aq/bab/13.json', 'data/aq/bab/14.json', 'data/aq/bab/15.json',
    './data/guide.json',
    './data/index.json',
    './data/items/trinity-doctrine.json',
    './data/items/god-doctrine.json',
    './data/items/incarnation-doctrine.json',
    './data/items/redemption-doctrine.json',
    './data/items/resurrection-doctrine.json',
    './data/items/spirit-doctrine.json',
    './data/items/church-doctrine.json',
    './data/items/sacraments-doctrine.json',
    './data/items/eschata-doctrine.json',
    './data/items/scripture-doctrine.json',
    './data/items/creation-doctrine.json',
    './data/items/saints-doctrine.json',
    './data/items/mary-doctrine.json',
    './data/intro.json',
    './data/items/tome-of-leo.json', './data/items/peter-fuller.json', './data/items/apollonius-tyana.json',
    './data/items/elchasai.json', './data/items/barlaam.json',
    './data/items/adoptionism.json',
    './data/items/aerius.json',
    './data/items/alogi.json',
    './data/items/anglican.json',
    './data/items/anomoeanism.json',
    './data/items/anthropomorphism.json',
    './data/items/apollinarianism.json',
    './data/items/arianism.json',
    './data/items/baptist.json',
    './data/items/basilides.json',
    './data/items/carpocrates.json',
    './data/items/cerinthus.json',
    './data/items/ch-apostolic.json',
    './data/items/ch-body.json',
    './data/items/ch-catholic.json',
    './data/items/ch-forgiveness.json',
    './data/items/ch-holy.json',
    './data/items/ch-one.json',
    './data/items/christian-science.json',
    './data/items/cre-fall.json',
    './data/items/cre-man.json',
    './data/items/cre-providence.json',
    './data/items/cre-world.json',
    './data/items/docetism.json',
    './data/items/davinci-code.json',
    './data/items/donatism.json',
    './data/items/ebionism.json',
    './data/items/encratism.json',
    './data/items/esc-eternal.json',
    './data/items/esc-judgment.json',
    './data/items/esc-second-coming.json',
    './data/items/esc-signs.json',
    './data/items/eutychianism.json',
    './data/items/gnosticism.json',
    './data/items/god-attributes.json',
    './data/items/god-existence.json',
    './data/items/god-incomprehensible.json',
    './data/items/god-names.json',
    './data/items/god-unity.json',
    './data/items/homoiousians.json',
    './data/items/iconoclasm.json',
    './data/items/icons.json',
    './data/items/inc-annunciation.json',
    './data/items/inc-sinless.json',
    './data/items/inc-testimonies.json',
    './data/items/inc-theotokos.json',
    './data/items/inc-two-natures.json',
    './data/items/incarnation.json',
    './data/items/jehovahs-witnesses.json',
    './data/items/judaizing.json',
    './data/items/liberal-theology.json',
    './data/items/lutheran.json',
    './data/items/macedonianism.json',
    './data/items/manichaeism.json',
    './data/items/marcionism.json',
    './data/items/mary-ever-virgin.json',
    './data/items/mary-mother-church.json',
    './data/items/mary-new-eve.json',
    './data/items/menander.json',
    './data/items/messalianism.json',
    './data/items/methodist.json',
    './data/items/millenarianism.json',
    './data/items/modalism.json',
    './data/items/monothelitism.json',
    './data/items/montanism.json',
    './data/items/mormonism.json',
    './data/items/nestorianism.json',
    './data/items/nicolaitans.json',
    './data/items/novatianism.json',
    './data/items/ophites.json',
    './data/items/origenism.json',
    './data/items/paulianists.json',
    './data/items/pelagianism.json',
    './data/items/pentecostal.json',
    './data/items/prayer-departed.json',
    './data/items/purgatory.json',
    './data/items/quartodeciman.json',
    './data/items/red-grace-faith.json',
    './data/items/red-justification.json',
    './data/items/red-not-to-devil.json',
    './data/items/red-repentance.json',
    './data/items/red-sanctification.json',
    './data/items/red-why-cross.json',
    './data/items/redemption.json',
    './data/items/reformed.json',
    './data/items/res-body.json',
    './data/items/res-ours.json',
    './data/items/res-third-day.json',
    './data/items/sac-baptism.json',
    './data/items/sac-chrismation.json',
    './data/items/sac-eucharist.json',
    './data/items/sac-intro.json',
    './data/items/sac-marriage.json',
    './data/items/sac-priesthood.json',
    './data/items/sac-repentance.json',
    './data/items/sac-unction.json',
    './data/items/saints-intercession.json',
    './data/items/scr-canon.json',
    './data/items/scr-inspiration.json',
    './data/items/scr-tradition.json',
    './data/items/seventh-day.json',
    './data/items/simony.json',
    './data/items/spirit-god.json',
    './data/items/spirit-person.json',
    './data/items/spirit-procession.json',
    './data/items/spirit-witness.json',
    './data/items/spirit-works.json',
    './data/items/spirit.json',
    './data/items/tongues.json',
    './data/items/tri-creed.json',
    './data/items/tri-father.json',
    './data/items/tri-son.json',
    './data/items/tri-spirit.json',
    './data/items/tri-unity.json',
    './data/items/trinity.json',
    './data/items/unitarian.json',
    './data/items/valentinians.json',
    './data/items/mixed-marriage.json',
    './data/items/immaculate-conception.json',
    './data/items/same-sex-marriage.json',
    './data/items/limbo.json',
    './data/items/women-priesthood.json',
    './data/items/christian-zionism.json',
    './data/items/millerites.json',
    './data/items/mark-ibn-kunbar.json',
    './data/items/sabians.json',
    './data/items/soul-sleep.json',
    './data/items/seventy-weeks.json',
    './data/items/azazil-novel.json',
    './data/items/tall-brothers.json',
    './data/items/episcopal-kingship.json',
    './data/items/non-denominationalism.json',
    './data/items/max-michel.json',
    './data/items/buddhism-borrowing.json',
    './data/items/mujaddidun.json',
    './data/items/bardaisan.json',
    './data/items/saturninus.json',
    './data/items/tatian.json',
    './data/items/beryllus.json',
    './data/items/lucian-antioch.json',
    './data/items/hieracas.json',
    './data/items/magdy-sadek-books.json',
    './data/items/tritheism.json',
    './data/search.json',
    '/build-watch.js?v=20261226-1700', '/boot-guard.js', '/update-pill.js?v=20261225-2340', 'fonts/amiri400.woff2', 'fonts/amiri700.woff2'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  /* بنحمّل كل ملف لوحده: لو ملف واحد ناقص على السيرفر، التثبيت مايفشلش كله
     والكاش مايفضلش فاضي (addAll كانت بتفشل كلها لو واحد رجع 404) */
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
    }));
  }));
});

/* لو الصفحة طلبت التفعيل الفوري */
self.addEventListener('message', function (e) { if (e.data === 'skip') self.skipWaiting(); });

/* حرس القشرة (١٤ ديسمبر): ممنوع يمسح كاش قديم قبل ما يتأكد إن كاش البيلد الجديد فيه index.html.
   لو الجديد فاضي (تثبيت والجهاز أوفلاين أو النت ضعيف) بينقل القشرة من أحدث كاش قديم الأول،
   عشان التنقّل ما يقعش على صفحة «التطبيق ما فتحش صح» زي ما حصل فعلًا على أجهزة المستخدمين. */
async function __shellGuard() {
  try {
    const cur = await caches.open(CACHE);
    if ((await cur.match('index.html', { ignoreSearch: true })) || (await cur.match('./', { ignoreSearch: true }))) return true;
    const olds = (await caches.keys()).filter(k => k.indexOf('bida3-') === 0 && k !== CACHE);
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
self.addEventListener('activate', function (e) {
  /* يمسح كاشات «bida3-» القديمة بس. كاشات التطبيقات التانية على نفس الأصل محدش يمسحها من هنا. */
  e.waitUntil(__shellGuard().then(function () { return caches.keys(); }).then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('bida3-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));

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
    const c = await caches.open(CACHE);
    const has = (await htmlOnly(await c.match('index.html', { ignoreSearch: true }))) || (await htmlOnly(await c.match('./', { ignoreSearch: true })));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'bida3-bida3-v80';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    try {
      const c2 = await caches.open(CACHE);
      await Promise.all(ASSETS.map(u => c2.add(new Request(u, { cache: 'no-cache' })).catch(() => 0)));
    } catch (e) { }
  } catch (e) { } finally { healing = false; }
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
           فوق صفحة التطبيق. بقت لصفحة التطبيق نفسها (/bida3/ أو /bida3/index.html) وردّ HTML بس. */
        try {
          var isHome = (url.pathname === '/bida3/' || url.pathname === '/bida3/index.html');
          var isHtml = ((n && n.headers && n.headers.get('Content-Type')) || '').toLowerCase().indexOf('text/html') === 0;
          if (n && n.ok && isHome && isHtml) {
            var a = n.clone(), b = n.clone();
            caches.open(CACHE).then(function (c) { c.put('index.html', a).catch(function () { }); c.put('./', b).catch(function () { }); }).catch(function () { });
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
    if (['/vcons.css','/boot-guard.js','/update-pill.js?v=20261225-2340','/build-watch.js?v=20261226-1700'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  var isNav = req.mode === 'navigate';
  if (isNav) healShell();
  /* الكاش الأول لكل حاجة (١٧ ديسمبر ٢٠٢٦): القشرة والكود مربوطين بالبيلد، فالبيلد الجديد = كاش جديد = تنزيل.
     الشبكة بس لو الكاش فاضي — كده مفيش محاولة شبكة تفشل أوفلاين ولا على واي فاي من غير نت. */
  e.respondWith((function () { var __cf = function () { return caches.match(isNav ? './index.html' : req, { ignoreSearch: true })
      .then(function (h) { return h || (isNav ? caches.match('./index.html', { ignoreSearch: true }) : null); })
      .then(function (hit) {
        if (hit && (!isNav || htmlOk(hit))) return hit;   /* ٢٦ ديسمبر: مدخل القشرة لازم يكون HTML */
        return fetch(req).then(function (res) {
          if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(isNav ? './index.html' : req, cp); }).catch(function () { }); }
          return res;
        }).catch(function () { return isNav ? offline() : new Response('', { status: 504 }); });
      }); }; return isNav ? navFirst(req, __cf) : __cf(); })());
});
