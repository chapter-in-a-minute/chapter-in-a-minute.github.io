/* ═══════════════════════════════════════════════════════════════════
   «بدع وهرطقات» — service worker مستقل، نطاقه /bida3/ بس.
   قواعد:
   1) مش بيمسح غير الكاش اللي باسمه (bida3-).
   2) الشبكة الأول للصفحات وملفات البيانات (عشان التحديث يوصل)،
      والكاش بديل سريع لما مفيش نت.
   3) الخطوط والأيقونات من الكاش الأول.
   4) مفيش Response.error أبدًا للصفحة.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var APP = 'bida3';
  var VERSION = 'bida3-20261222-163955';
  var CACHE = APP + '-' + VERSION;
  var SCOPE = '/bida3/';
  var SHELL = ['/vcons.css?v=1',
    './', 'index.html', 'app.css', 'sakinah.css?v=bida3-20261220-2223', 'gold.css?v=bida3-20261220-2223', 'bid.css', 'aqtab.css', 'bid3.css', 'bd8.css?v=bida8-20261221-0600', 'bd9.css?v=bida3-20261221-154045', 'bd10.css?v=bida3-20261221-154045', 'aqtab.js', 'app.js', 'ch.css?v=bida3-20261221-214334', 'ch-notes.js?v=bida3-20261221-214334', 'bd8.js?v=bida8-20261221-0600',
    'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
    'fonts/scheherazade.woff2', 'fonts/aref-ruqaa.woff2',
    '/fonts/plex400.woff2', '/fonts/plex700.woff2', '/fonts/amiri-display-700.woff2',
    'data/index.json', 'data/search.json', 'aqtab.css', 'aqtab.js', 'data/aqtab-add.json', 'data/aq/index.json', 'data/aq/axes.json', 'data/aq/bab/1.json', 'data/aq/bab/2.json', 'data/aq/bab/3.json', 'data/aq/bab/4.json', 'data/aq/bab/5.json', 'data/aq/bab/6.json', 'data/aq/bab/7.json', 'data/aq/bab/8.json', 'data/aq/bab/9.json', 'data/aq/bab/10.json', 'data/aq/bab/11.json', 'data/aq/bab/12.json', 'data/aq/bab/13.json', 'data/aq/bab/14.json', 'data/aq/bab/15.json',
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
    '/build-watch.js', '/boot-guard.js', '/update-pill.js', 'fonts/amiri400.woff2', 'fonts/amiri700.woff2'
  ];

  var OFFLINE = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>بدع وهرطقات</title>' +
    '<body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px">' +
    '<div style="max-width:420px;text-align:center;background:#fffdf7;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px">' +
    '<div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div>' +
    '<p style="margin:0;font-size:.9rem;line-height:1.7;color:#6b5d4d">جرّب تفتحه تاني بعد شوية. لو المشكلة فضلت، افتحه من النت مرة واحدة.</p></div></body></html>';

  function offlinePage() {
    return new Response(OFFLINE, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }

  /* لا نخزّن إلا ردًا ناجحًا (١٧ ديسمبر ٢٠٢٦): الرد الفاشل (404/500) لو اتخزن بيفضل يخدم
     من الكاش للأبد — وده اللي كان بيعمل «تعذّر تحميل العنصر» على أي جهاز خزّن رد فاشل مرة. */
  function good(r) { return !!(r && r.ok && r.type !== 'opaque' && !r.redirected); }
  function keep(req, r) {
    if (!good(r)) return;
    try {
      var cp = r.clone();
      caches.open(CACHE).then(function (c) { c.put(req, cp); }).catch(function () { });
    } catch (e) { }
  }
  function drop(req) {
    try {
      var path = new URL(req.url).pathname;
      caches.open(CACHE).then(function (c) {
        return c.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) {
            if (new URL(k.url).pathname !== path) return null;
            return c.delete(k).catch(function () { });
          }));
        });
      }).catch(function () { });
    } catch (e) { }
  }
  function sweep() {
    return caches.open(CACHE).then(function (c) {
      return c.keys().then(function (keys) {
        return Promise.all(keys.map(function (k) {
          return c.match(k).then(function (m) { if (m && !m.ok) return c.delete(k); }).catch(function () { });
        }));
      });
    }).catch(function () { });
  }
  function isOwnCache(name) { return String(name).indexOf(APP + '-') === 0; }

  self.addEventListener('install', function (e) {
    e.waitUntil(
      caches.open(CACHE).then(function (c) {
        return Promise.all(SHELL.map(function (u) {
          return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
        }));
      }).then(function () { return self.skipWaiting(); })
    );
  });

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
    e.waitUntil(
      __shellGuard().then(function () { return caches.keys(); }).then(function (keys) {
        return Promise.all(keys.map(function (k) {
          if (k.indexOf(APP + '-') === 0 && k !== CACHE) return caches.delete(k);
          return Promise.resolve();
        }));
      }).then(function () { return sweep(); }).then(function () { return self.clients.claim(); })
    );
  
  /* 18 ديسمبر 2026: التحكم في الصفحات بعد التنظيف والتحميل المسبق */
  try { e.waitUntil(self.clients.claim()); } catch (err) { }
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
  self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var url;
    try { url = new URL(req.url); } catch (err) { return; }
    if (url.origin !== self.location.origin) return;
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js','/build-watch.js'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
    if (url.pathname.indexOf(SCOPE) !== 0 && SHELL.indexOf(url.pathname) < 0 && ['/build-watch.js', '/boot-guard.js', '/update-pill.js'].indexOf(url.pathname) < 0) return;

    var isDoc = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') > -1;
    var isData = url.pathname.indexOf(SCOPE + 'data/') === 0;
    var isCode = /\.(?:js|css)$/.test(url.pathname);
    var isStatic = /\.(?:woff2|png|webp|jpg|svg|ico)$/.test(url.pathname);

    if (isStatic) {
      e.respondWith(
        caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit && hit.ok) return hit;
          if (hit) drop(req);
          return fetch(req).then(function (r) {
            keep(req, r);
            return r;
          }).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (x) { return (x && x.ok) ? x : Response.error(); }); });
        })
      );
      return;
    }

    /* ١٩ ديسمبر ٢٠٢٦ (بلاغ أبونا «تاب العقيدة لا يعمل»): الكود (js/css) كان بيتجاب
       من الكاش بـignoreSearch، فطلب aqtab.js?v=<جديد> كان بيرجّع نسخة قديمة مخزّنة
       والـHTML جديد — التطبيق يفتح والتاب فاضي. الكود بقى شبكة-أولًا مع كاش احتياطي. */
    if (isCode) {
      e.respondWith(fetch(req).then(function (r) { keep(req, r); return r; })
        .catch(function () {
          return caches.match(req, { ignoreSearch: true }).then(function (h) {
            return (h && h.ok) ? h : Response.error();
          });
        }));
      return;
    }

    if (isDoc || isData) {
      /* الكاش الأول (١٧ ديسمبر ٢٠٢٦): الكاش مربوط بالبيلد، فالبيلد الجديد = كاش جديد = تنزيل.
         الشبكة بس لو الكاش فاضي — كده مفيش محاولة شبكة تفشل عند الفتح أوفلاين
         ولا على واي فاي من غير نت. */
      e.respondWith((function () { var __cf = function () { return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          if (hit && hit.ok) return hit;
          if (hit) drop(req);                     /* مدخل فاشل قديم: نشيله ونروح للشبكة */
          return fetch(req).then(function (r) {
            keep(req, r);
            return r;
          }).catch(function () { return isDoc ? offlinePage() : Response.error(); });
        }); }; return isDoc ? navFirst(req, __cf) : __cf(); })());
      return;
    }

    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit && hit.ok) return hit;
        if (hit) drop(req);
        return fetch(req).catch(function () { return Response.error(); });
      })
    );
  });
})();
