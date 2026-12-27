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
  var APP = 'kapsulat';
  var PREFIXES = ["kaps-"];
  var SCOPE_PATH = '/kapsulat/';
  var DEPS = ["/boot-guard.js", "/update-pill.js", "/shared/datewheel.css", "/shared/datewheel.js", "/vcons.css?v=1"];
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
const BUILD = 'kapsulat-20261227-1455';

/* b17: طلب متجاوز لكاش المتصفح والـCDN، والكاش احتياطي أوفلاين. */
function bustReq(req) {
  var u = req.url, sep = u.indexOf('?') < 0 ? '?' : '&';
  return new Request(u + sep + 'b=' + encodeURIComponent(BUILD), { cache: 'no-store' });
}
const V = BUILD;
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/kapsulat/",P=["kaps-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){try{return new URL(r.scope).pathname===B}catch(e){return false}}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})&&k!=="kaps-data-v1"}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}</script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
/* مفيش مسح للكاش القديم وفيه صفحة مفتوحة: الصفحة دي لسه بتقرأ ملفاتها منه.
   المسح بيحصل في تفعيل تالي لما مايكونش فيه صفحة مفتوحة. */
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
const SHELL=['/vcons.css?v=1','./','index.html','kapsulat-top.js?v=20261227-1450','kp8.css?v=kapsulat-20261221-154045','kp10.css?v=kapsulat-20261224-011708', 'kp9.css?v=kapsulat-20261221-154045','gold.css?v=kaps-20261220-1420','sw.js','fonts/amiri-400.woff2','fonts/amiri-700.woff2','fonts/plex400.woff2','fonts/plex700.woff2','appbar.css','appbar.js','data.json','manifest.json','icon-192.png','/boot-guard.js', '/update-pill.js?v=20261226-1055', '/shared/datewheel.css', '/shared/datewheel.js', "/build-watch.js?v=20261226-1700"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>0))))) });
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
/* حرس القشرة (١٤ ديسمبر): ممنوع يمسح كاش قديم قبل ما يتأكد إن كاش البيلد الجديد فيه index.html.
   لو الجديد فاضي (تثبيت والجهاز أوفلاين أو النت ضعيف) بينقل القشرة من أحدث كاش قديم الأول،
   عشان التنقّل ما يقعش على صفحة «التطبيق ما فتحش صح» زي ما حصل فعلًا على أجهزة المستخدمين. */
/* ٢٣ ديسمبر ٢٠٢٦: البادئة كانت «kaps-» والكاش اسمه «kapsulat-<البناء>»،
   فمكانش بيمسح أي كاش قديم ومكانش بيلاقي قشرة قديمة يستعيدها. اتصلحت للبادئة الصح. */
async function __shellGuard() {
  try {
    const cur = await caches.open(V);
    if ((await cur.match('index.html', { ignoreSearch: true })) || (await cur.match('./', { ignoreSearch: true }))) return true;
    const olds = (await caches.keys()).filter(k => k.indexOf('kapsulat-') === 0 && k !== V);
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
self.addEventListener('activate',e=>{e.waitUntil(__shellGuard().then(()=>caches.keys()).then(ks=>Promise.all(ks.filter(k=>k.indexOf('kapsulat-')===0&&k!==V).map(k=>caches.delete(k)))).then(()=>clients.claim()))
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
    const c = await caches.open(V);
    const has = (await c.match('index.html', { ignoreSearch: true })) || (await c.match('./', { ignoreSearch: true }));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'kaps-kaps-v89';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    try {
      const c2 = await caches.open(V);
      await Promise.all(SHELL.map(u => c2.add(new Request(u, { cache: 'no-cache' })).catch(() => 0)));
    } catch (e) { }
  } catch (e) { } finally { healing = false; }
}

/* التنقل: شبكة بتايم أوت ٣ ثواني — لو الـfetch علّق (مش رفض) بنروح للكاش،
   بدل ما الصفحة تقعد على الشاشة اللي قبلها للأبد. نفس نمط katamares. */
function navTO(req) {
  const cached = () => caches.open(V).then(c => c.match('index.html', { ignoreSearch: true })
    .then(h => h || c.match('./')).then(h => h || offline()));
  return Promise.race([
    fetch(bustReq(req)).then(r => {
      if (r && r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put('index.html', cp)).catch(() => { }); }
      return r;
    }),
    new Promise(res => setTimeout(() => res(null), 1200))
  ]).then(r => r || cached()).catch(() => cached());
}

/* ١٩ ديسمبر ٢٠٢٦ (قرار المالك): التنقل بقى شبكة-الأول بمهلة ١.٢ ثانية والكاش بديل فوري.
   السبب: الكاش-الأول كان بيخلّي الجهاز المثبَّت يفضل على البيلد القديم لحد ما الـSW نفسه يتحدّث. */
function navFirst(req, fallback) {
  return Promise.race([
    fetch(new Request(req.url, { cache: 'reload' })),
    new Promise(function (res) { setTimeout(function () { res(null); }, 4000); })
  ]).then(function (r) { return (r && r.ok) ? r : fallback(); })
    .catch(function () { return fallback(); });
}
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  /* ٢٥ ديسمبر ٢٠٢٦: build-watch بيطلب الصفحة بـcache:'no-cache' عشان يقارن البيلد بالشبكة.
     الـSW كان بيرد من الكاش، فالمقارنة كانت بيلد قديم × بيلد قديم والجهاز يفضل عالق. */
  try{
    if(e.request.cache==='no-cache'||e.request.cache==='reload'||e.request.cache==='no-store'){
      e.respondWith(fetch(new Request(e.request.url,{cache:'no-store',credentials:'same-origin'})).catch(function(){ return caches.match(e.request,{ignoreSearch:true}).then(function(h){ return h||Response.error(); }); }));
      return;
    }
  }catch(x){}
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js?v=20261226-1055','/build-watch.js?v=20261226-1700'].indexOf(u.pathname) >= 0) {
      e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  /* الكاش الأول لكل حاجة (١٧ ديسمبر ٢٠٢٦): القشرة والكود مربوطة بالبيلد، فالبيلد الجديد = كاش جديد = تنزيل.
     الشبكة بس لو الكاش فاضي — كده مفيش محاولة شبكة تفشل أوفلاين ولا على واي فاي من غير نت. */
  /* ١٨ ديسمبر ٢٠٢٦: صور المصغّرات من /kapsulat-media/ (مسار بره نطاق التطبيق) بتتخزّن في كاش مستقل
     عشان تفضل شغالة أوفلاين؛ الاسم مش بيبدأ بـkaps- فمش بيتمسح مع تغيير البيلد. */
  /* ٢٣ ديسمبر ٢٠٢٦: صور الكبسولات (/kapsulat-media/) بتتخزّن وقت الطلب بس — مفيش تنزيل مسبق.
     الرد الـopaque مقبول (نفس-الأوريجن بيرجّع basic، وبره الأوريجن بيرجّع opaque) عشان الصورة تفضل أوفلاين.
     سقف ٤٠٠ صورة: الأقدم بيتشال لما نعدّيه، عشان مايكلّفش مساحة على الموبايل. */
  if(u.pathname.indexOf('/kapsulat-media/')===0){
    var MEDIA='media-kapsulat-2', MEDIA_MAX=400;
    e.respondWith(caches.open(MEDIA).then(function(c){
      return c.match(e.request,{ignoreSearch:true}).then(function(h){
        if(h) return h;
        var req = (u.origin!==location.origin) ? new Request(e.request.url,{mode:'no-cors'}) : e.request;
        return fetch(req).then(function(res){
          try{
            if(res && (res.ok || res.type==='opaque')){
              c.put(e.request, res.clone()).then(function(){
                return c.keys().then(function(ks){
                  if(ks.length<=MEDIA_MAX) return;
                  return Promise.all(ks.slice(0,ks.length-MEDIA_MAX).map(function(k){return c.delete(k);}));
                });
              }).catch(function(){});
            }
          }catch(x){}
          return res;
        }).catch(function(){ return h || Response.error(); });
      });
    }));
    return;
  }
  if(e.request.mode==='navigate'){
    healShell();
    e.respondWith((function () { var __cf = function () { return caches.open(V).then(c=>c.match('index.html',{ignoreSearch:true}).then(h=>h||c.match('./')).then(h=>h||navTO(e.request))); }; return e.request.mode === 'navigate' ? navFirst(e.request, __cf) : __cf(); })());
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{
    if(res&&res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp)).catch(()=>{})}
    return res}).catch(()=>caches.match('index.html',{ignoreSearch:true}).then(h=>h||offline()))));
});
