/* service worker — أوفلاين كامل. الكاش أولًا (١٧ ديسمبر ٢٠٢٦)، والشبكة بس لو الكاش فاضي.
   قبل كده كان التنقل شبكة-أولًا: كل فتحة أوفلاين كانت بتحاول الشبكة الأول (طلب فاشل)،
   وكل صفحة بتتحفظ باسم index.html — فـ questions-69.html كانت بتفتح الرئيسية أوفلاين،
   ولو اتفتحت مرة على النت كانت بتقلب كاش الرئيسية لصفحة الأسئلة. */
var BUILD = 'tarbeya-20270102-0130';
/* ٢٧ ديسمبر ٢٠٢٦: اسم الكاش بقى مشتق من البيلد. كان ثابت 'td3-20261220-2203'،
   فكل نشر بيفضل يخدم نفس الكاش القديم والطالب عمره ما بيشوف تحديث.
   التنقّل زي ما هو (كاش-أول) — التغيير ده لوحده. */
var V = 'tarbeya-' + BUILD;
var SCOPE = new URL(self.registration.scope).pathname;
var CORE = [
  '/shared/ui/more-wheels.js?v=mw2-20261231-1155','/vcons.css?v=1',
  /* ٢٨ ديسمبر ٢٠٢٦: المفاتيح بقت مطابقة للي index.html بيطلبه بالحرف — كان فيه ١٠ ملفات
     (ستايل وسكربت أساسية) بمفتاح مختلف، فأول فتحة أوفلاين ما كانتش تلاقيهم. */
  '/tarbeya/td8.css?v=20261224-0930',
  './', './index.html', '/shared/ui/fonts.js?v=fonts-4', './questions-69.html',
  './gold.css?v=td3-20261220-2203', './assets/app.css', './assets/app.js?v=tarbeya-20261227-1120', './assets/tfig.js', './assets/data.js', './assets/verse-map.js', './assets/theme-boot.js', './assets/questions.js', './assets/questions-ui.js', './assets/logo.webp',
  '/shared/ui/tokens.css?v=v2-20261224c', '/shared/ui/base.css?v=v2-20261224c', '/shared/ui/components.css?v=v2-20261224c',
  '/shared/ui/wheel.css?v=whl31-20261225-1225', '/shared/ui/wheel.js?v=whl31-20261225-1225',
  '/v7.css?v=v7-20261220-1330', '/v7.js?v=v7-20261220-1330', '/sw-boot.js?v=20261225-2340',
  './manifest.webmanifest',
  './fonts/plex400.woff2', './fonts/plex700.woff2', './fonts/amiri700-ar.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-180.png', './icons/icon-maskable-512.png', "/boot-guard.js", "/update-pill.js", "/build-watch.js",
  "/shared/ui/family-nav.js", "/shared/ui/curtain-wheels-off.js", "/shared/ui/more-wheels.js"];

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

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(V).then(function(c){
    /* كل ملف لوحده: ملف واحد ناقص مايفشّلش تثبيت الكاش كله */
    return Promise.all(CORE.map(function(u){
      return fetch(new Request(u, { cache: 'reload' })).then(function(r){ if(!r||!r.ok) throw new Error('HTTP '+(r&&r.status)); return c.put(u, r.clone()); }).catch(function(){});
    }));
  }).then(function(){
    /* ٢٧ ديسمبر ٢٠٢٦: العامل الجديد ياخد مكان القديم على طول بعد ما القشرة اتخزنت.
       قبل كده كان بيستنى لحد ما كل الصفحات تقفل، فالتحديث يوصل للطالب بعد قفل التطبيق
       وفتحه من جديد. دلوقتي زي باقي التطبيقات: تفعيل فوري + clients.claim في activate. */
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      /* كاشات «td3-» بس. قبل كده كان بيمسح كل كاشات الأصل، وكل التطبيقات على نفس الدومين —
         يعني فتح التربية كان بيمسح أوفلاين بيت أبويا وإصحاح والقطمارس وكل الباقي. */
      return Promise.all(keys.filter(function(k){ return (k.indexOf('tarbeya-') === 0 || k.indexOf('td3-') === 0) && k !== V; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );

  /* 18 ديسمبر 2026: التحكم في الصفحات بعد التنظيف والتحميل المسبق */
  try { e.waitUntil(self.clients.claim()); } catch (err) { }
});

/* كنّاس: لو كاش قديم رجع بعد التفعيل (نسخة الـSW القديمة بتبقى شغالة لحظة التبديل)،
   يتشال مع أول تنقل في النسخة الجديدة — والتنقل بيستنى الحذف يخلص. */
function sweep(){
  return caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return (k.indexOf('tarbeya-') === 0 || k.indexOf('td3-') === 0) && k !== V; }).map(function(k){ return caches.delete(k); }));
  }).catch(function(){});
}

self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* ١٩ ديسمبر ٢٠٢٦ (قرار المالك): التنقل بقى شبكة-الأول بمهلة ١.٢ ثانية والكاش بديل فوري.
   السبب: الكاش-الأول كان بيخلّي الجهاز المثبَّت يفضل على البيلد القديم لحد ما الـSW نفسه يتحدّث. */
function navFirst(req, fallback) {
  return Promise.race([
    fetch(new Request(req.url, { cache: 'reload' })),
    new Promise(function (res) { setTimeout(function () { res(null); }, 1200); })
  ]).then(function (r) { return (r && r.ok) ? r : fallback(); })
    .catch(function () { return fallback(); });
}
self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js','/build-watch.js','/v7.css','/v7.js','/sw-boot.js'].indexOf(url.pathname) >= 0 || url.pathname.indexOf('/shared/') === 0) {
      /* ٢٨ ديسمبر ٢٠٢٦: الملفات المشتركة (/shared/ui/*) وv7 وsw-boot كانت بتتخزن في الكاش
         ومحدش بيخدمها — الفرع ده كان بيرجّع قبل ما يشوفها، فالأوفلاين كان بيفشل فيها. */
      e.respondWith(caches.open(V).then(function (c) {
        return c.match(e.request).then(function (h) { return h || c.match(url.pathname); });
      }).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  if(url.pathname.indexOf(SCOPE) !== 0) return;

  /* التنقل: الصفحة المطلوبة نفسها من الكاش فورًا — صفر طلبات أوفلاين.
     والشبكة بس لو الصفحة مش مخزّنة (بيلد جديد أو صفحة جديدة). */
  if(req.mode === 'navigate'){
    e.respondWith((function () { var __cf = function () { return sweep().then(function(){ return caches.open(V); }).then(function(c){
      return c.match(req, {ignoreSearch:true}).then(function(hit){
        if(hit) return hit;
        return fetch(req).then(function(r){
          if(r && r.ok && r.type === 'basic'){ var cp = r.clone(); c.put(req, cp).catch(function(){}); }
          return r;
        }).catch(function(){
          /* صفحة مش مخزّنة والشبكة غايبة: قشرة التطبيق بدل شاشة خطأ المتصفح */
          return c.match('./index.html', {ignoreSearch:true}).then(function(m){
            return m || anyCached(url, V).then(function (h) {
              return h || new Response('', {status:504, headers:{'Content-Type':'text/html; charset=utf-8'}});
            });
          });
        });
      });
    }); }; return req.mode === 'navigate' ? navFirst(req, __cf) : __cf(); })());
    return;
  }

  /* الأصول: الكاش أولًا، وignoreSearch لأن بعض الصفحات بتطلب ?v= والكاش مخزّن بالاسم */
  /* ٢ يناير ٢٠٢٧: ignoreSearch كانت بتتجاهل ?v= فالكاش بيرجّع الملف القديم لأي نسخة جديدة.
     المطابقة بالحرف الأول، والشبكة بعدها، والمطابقة المتساهلة احتياطي لما الشبكة تفشل. */
  e.respondWith(caches.open(V).then(function(c){
    return c.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(r){
        if(r && r.ok && r.type === 'basic'){ var cp = r.clone(); c.put(req, cp).catch(function(){}); }
        return r;
      }).catch(function(){
        return c.match(req, {ignoreSearch:true}).then(function(old){ return old || Response.error(); });
      });
    });
  }));
});
