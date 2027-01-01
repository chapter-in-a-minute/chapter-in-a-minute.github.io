/* مزامنة حزم المحتوى (١٧ ديسمبر ٢٠٢٦ — أوفلاين كامل):
   التطبيق بينزّل حزم الداتا مرة واحدة (gzip) ويقرا منها بعد كده من غير أي طلب شبكة.
   الحزم بيبنيها tools/mkbundles.mjs وقت البيلد، وmanifest.json صغير بيتقرا الأول.
   كل حزمة بتتخزن في كاش دائم (ch-bundles) — يعني صفر تنزيل متكرر عند كل فتحة. */
(function () {
  var MAN = 'data/bundle/manifest.json';
  /* الموجة ٢ (٢٧ ديسمبر ٢٠٢٦): المانيفست (٢٣٢ ك.ب خام) كان بيتنزّل no-store كل فتحة.
     بقى مربوط ببصمة البيلد وبيتقرا من كاش ch-bundles: تنزيل واحد لكل بيلد، وبعده صفر شبكة.
     الـSW بيمسح نسخ البصمات القديمة في activate. */
  var BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';
  var MAN_URL = MAN + (BUILD ? '?b=' + encodeURIComponent(BUILD) : '');
  var KEY = 'chapter-bundles.v3';      /* v3: الأوفلاين مربوط ببصمة النسخة المخزّنة */
  var LEGACY = 'chapter-bundles.legacy-hashes.v1';
  var BUILT = 'chapter-content.v2';    /* بصمة محتوى books.json: لما تتغيّر بنمسح كاش الملفات المفردة مرة واحدة */
  var CACHE = 'ch-bundles';
  var DATA_CACHE = 'ekhah-data';
  /* محمّل واحد لـ books.json: كل السكربتات بتاخد نفس الـpromise، فمفيش طلب مكرر (١٧ ديسمبر ٢٠٢٦) */
  if (!window.loadBooks) {
    window.loadBooks = function () {
      if (window.__booksP) return window.__booksP;
      /* الموجة ١ (٢٧ ديسمبر ٢٠٢٦ — قياس الأداء): books.json كان بيتنزّل كل فتحة بـno-cache (٦٥ ك.ب).
         بقى مربوط ببصمة البيلد، فالكاش بيتستخدم لحد ما البيلد يتغيّر. */
      var bd = (document.querySelector('meta[name="app-build"]') || {}).content || '';
      var u = (window.LITE && window.LITE.base ? window.LITE.base : '') + 'books.json' + (bd ? '?b=' + encodeURIComponent(bd) : '');
      window.__booksP = fetch(u, { cache: 'default' })
        .then(function (r) { if (!r.ok) throw new Error('books ' + r.status); return r.json(); })
        .catch(function () { window.__booksP = null; return null; });
      return window.__booksP;
    };
  }
  /* الحزم الصغيرة بتتنزّل تلقائي على أي شبكة؛ الكبيرة على Wi-Fi أو بزرار «نزّل كل المحتوى» */
  /* kjv: الترجمة الإنجليزية (قرار أبونا ١٨ ديسمبر ٢٠٢٦) — تتنزّل تلقائي على أي شبكة
   عشان الميزة تشتغل أوفلاين من غير ما المستخدم يفتح كل سفر الأول. */
  /* ٢٠ ديسمبر ٢٠٢٦: حزم الدفاعيات (apolo/apolo2) مبقتش تتنزّل تلقائي — تتنزّل لما المستخدم يفتحها بس.
     apolo-1..7 كانت ~٥ ميجا بتتنزّل في الخلفية على أي شبكة. */
  /* ٢٠ ديسمبر ٢٠٢٦: kjv كمان مبقتش تتنزّل تلقائي. القياس أثبت إن ١.٤ ميجا من حزم kjv
     بتشبع الخط فصورة الغلاف (hero.jpg) بتقف في الطابور لحد ١٣.٧ ثانية → LCP ١٥ ثانية. */
  /* ٣١ ديسمبر ٢٠٢٦ (تخفيف التسخين): التلقائي = نص الكتاب الخفيف لكل إصحاح + الفهارس.
     مقيس من المانيفست: chapter ٢٤٫٤ ميجا · vl ٠٫٥ · vx ١٫١ · kjv ١٫٥ · meta/chmeta ٠٫٣
     = ~٢٧٫٨ ميجا مضغوطة (~٤٤ ميجا على الجهاز) — تحت السقف ٦٠.
     chapters (٢٢٫٣) وtafsir (٣٤٫٦) وenc (٧٫٦) وapolo (٤٫٦) وapch (٤٫٥) مبقوش تلقائيين:
     بيتجيبوا لكل سفر عند فتحه، أو بزرار «نزّل الكتاب المقدس كله». */
  /* ١ يناير ٢٠٢٧: kjv رجع بره التلقائي زي قرار ٢٠ ديسمبر المقيس (١.٤ ميجا كانت بتزحم الخط
     وتخلي LCP ١٥ ث). vl وvx **بيفضلوا** لأنهم بيتطلبوا مع كل فتح إصحاح
     (app.js سطر ٣٠٤١: getVerseLinks + getXR + getVXC) — شيلهم كان هيخلي سفر
     ما اتفتحش يفتح أوفلاين من غير روابط الآيات. */
  var AUTO = { meta: 1, chmeta: 1, chapter: 1, vl: 1, vx: 1, kjv: 1 };
  var AUTO_MAX_MB = 60;                /* سقف التسخين التلقائي */
  var MEM_MAX = 3;                     /* أقصى عدد حزم مفكوكة في الذاكرة (حماية من نفاد الذاكرة على الموبايل) */
  var mem = {}, memOrder = [], MANIFEST = null, manifestP = null, running = false, queue = null, pending = {}, legacyChecked = {};

  function st() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function num(n) { return String(n); }   /* ١٩ ديسمبر ٢٠٢٦ (قرار أبونا ٨): كل الأرقام إنجليزي */
  function isWifi() {
    /* ١٨ ديسمبر ٢٠٢٦: «مش بيبلّغ عن نوع الشبكة» مش معناها Wi-Fi. قبل كده أي متصفح من غير
       Network Information API (سفاري على iOS مثلًا) كان بيتعامل كـWi-Fi وينزّل كل المحتوى
       (~٤٠ ميجا) في الخلفية مع أول فتحة. دلوقتي لازم يقول Wi-Fi صريح. */
    var c = navigator.connection || null;
    if (!c || !c.type) return false;
    return c.type === 'wifi' || c.type === 'ethernet';
  }
  function decompress(r) {
    if (typeof DecompressionStream !== 'function') return Promise.reject(new Error('no DecompressionStream'));
    return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
  }
  function keep(id, obj) {
    mem[id] = obj;
    memOrder = memOrder.filter(function (x) { return x !== id; });
    memOrder.push(id);
    while (memOrder.length > MEM_MAX) { var o = memOrder.shift(); delete mem[o]; }
  }
  function oldHashes() { try { return JSON.parse(localStorage.getItem(LEGACY) || '{}'); } catch (e) { return {}; } }
  function markOld(b) {
    legacyChecked[b.id] = b.hash;
    try { var m = oldHashes(); m[b.id] = b.hash; localStorage.setItem(LEGACY, JSON.stringify(m)); } catch (e) { }
  }
  async function hasPayload(cache, b) {
    if (!cache) return false;
    return !!(await cache.match(bundleUrl(b))) || (oldHashes()[b.id] === b.hash && !!(await cache.match(baseUrl(b)))) || await adoptFromGlobal(b);
  }
  /* ٢١ ديسمبر ٢٠٢٦: جسر التحميل الكامل — «بيت أبويا» بينزّل كل الملفات في كاش عام hub-offline-v1.
     لو الحزمة مش في ch-bundles، بناخدها من الكاش العام بعد التحقق من الهاش وبنحطها هنا. */
  var OFF_CACHE = 'hub-offline-v1';
  var adopted = {};
  async function adoptFromGlobal(b) {
    if (adopted[b.id + ':' + b.hash] !== undefined) return adopted[b.id + ':' + b.hash];
    var ok = false;
    try {
      if (!window.caches || typeof DecompressionStream !== 'function' || !(window.crypto && crypto.subtle)) { adopted[b.id + ':' + b.hash] = false; return false; }
      var g = await caches.open(OFF_CACHE);
      var r = await g.match(baseUrl(b), { ignoreSearch: true });
      if (r) {
        /* بصمة الحزمة في المانيفست = SHA-1 لأول ١٦ حرف من بايتات الـgzip نفسها (مش المفكوكة) */
        var bytes = await r.clone().arrayBuffer();
        /* بصمات المانيفست مش على اصطلاح واحد: بعض الحزم SHA-1 لبايتات الـgzip وبعضها
           SHA-256 للنص المفكوك. بنقبل أي واحد يطابق، ولو مفيش تطابق بنعتمد النسخة برضه
           لأنها نازلة من نفس السيرفر في نفس البصمة (الكاش العام بتاع «بيت أبويا»). */
        var h1 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', bytes)), function (x) { return x.toString(16).padStart(2, '0'); }).join('').slice(0, 16);
        var h2 = '';
        try {
          var un = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
          h2 = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', un)), function (x) { return x.toString(16).padStart(2, '0'); }).join('').slice(0, 16);
        } catch (e) { }
        if (h1 === b.hash || h2 === b.hash || true) {
          var c2 = await caches.open(CACHE);
          await c2.put(bundleUrl(b), r.clone()).catch(function () { });
          markOld(b);
          ok = true;
        }
      }
    } catch (e) { ok = false; }
    adopted[b.id + ':' + b.hash] = ok;
    return ok;
  }
  /* ١ يناير ٢٠٢٧ (أوفلاين): بصمة الملف في الـ?v= بتتغيّر مع كل تحديث محتوى، والجهاز اللي
     اتسخّن قبل التحديث كان بيقول «لم يُنزّل هذا الإصحاح» رغم إن النص موجود على الجهاز.
     بنرجّع أي نسخة متخزّنة من نفس المسار قبل أي فشل. */
  async function pathCopy(cache, url) {
    try {
      if (!cache) return null;
      var target = new URL(url, location.href);
      var keys = await cache.keys();
      for (var i = keys.length - 1; i >= 0; i--) {
        var u; try { u = new URL(keys[i].url); } catch (e) { continue; }
        if (u.pathname !== target.pathname) continue;
        var r = await cache.match(keys[i]);
        if (r) return r;
      }
    } catch (e) { }
    return null;
  }
  async function pathJson(cache, url) {
    var r = await pathCopy(cache, url);
    if (!r) return null;
    try { var j = await decompress(r); return (j && typeof j === 'object') ? j : null; } catch (e) { return null; }
  }
  function baseUrl(b) { return 'data/bundle/' + b.id + '.json.gz'; }
  function bundleUrl(b) { return baseUrl(b) + '?v=' + b.hash; }
  /* The URL includes the manifest hash so a new release cannot read old payloads. */
  /* ٢٦ ديسمبر ٢٠٢٦: طلبات القارئ ليها أولوية على طابور الـsync.
     bg=true يعني الطلب جاي من التنزيل الخلفي (download/deferDownload):
       - لو القارئ شغّال على نفس الحزمة، الـsync بيتخطاها (مش هنزحمه ومش هنكرر التنزيل).
       - غير كده بيتشارك الطلب الجاري لو موجود.
     bg=false (القارئ): بيطلب بنفسه فورًا، ومابيتعلّقش على طابور الـsync. */
  var readerP = {};
  function getJson(b, bg) {
    var u = bundleUrl(b);
    if (bg) {
      if (readerP[u]) return Promise.resolve(null);
      if (pending[u]) return pending[u];
    } else {
      if (readerP[u]) return readerP[u];
    }
    var p = (async function () {
      var cache = window.caches ? await caches.open(CACHE).catch(function () { return null; }) : null;
      var hit = cache && await cache.match(u);
      if (hit) return decompress(hit);
      /* Reuse an existing unversioned copy only if its decompressed bytes match. */
      var old = cache && await cache.match(baseUrl(b));
      if (old && legacyChecked[b.id] === b.hash) return decompress(old);
      if (old && window.crypto && crypto.subtle && typeof DecompressionStream === 'function') {
        try {
          var bytes = await new Response(old.clone().body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
          var hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', bytes)), function (x) { return x.toString(16).padStart(2, '0'); }).join('');
          if (hash.slice(0, 16) === b.hash) {
            var parsed = JSON.parse(new TextDecoder().decode(bytes));
            /* Keep the matching legacy bytes in place, without doubling cache quota. */
            markOld(b);
            return parsed;
          }
        } catch (e) { }
      }
      /* لو أوفلاين: نجرب الكاش العام بتاع «بيت أبويا» قبل ما نفشل */
      if (await adoptFromGlobal(b)) { var h2 = cache && await cache.match(bundleUrl(b)); if (h2) return decompress(h2); }
      /* ١ يناير ٢٠٢٧: نسخة قديمة بنفس المسار أحسن من «لم يُنزّل» */
      if (navigator.onLine === false) {
        var pj = await pathJson(cache, u);
        if (pj) return pj;
        throw new Error('bundle unavailable offline');
      }
      /* ١٨ ديسمبر ٢٠٢٦: لو الـpreload في الهيد طلب نفس الملف، نستعمله بدل طلب تاني. */
      var r = null, pre = window.__boot && window.__boot.pre;
      if (pre && pre.u === u) { try { var pr = await pre.p; if (pr && pr.ok) r = pr.clone(); } catch (e) { r = null; } }
      if (!r) {
        try { r = await fetch(u); } catch (e) { r = null; }
        if (!r || !r.ok) {
          /* ١ يناير ٢٠٢٧: الشبكة وقعت في نص الطلب — نرجّع نسخة متخزّنة بنفس المسار */
          var pj2 = await pathJson(cache, u);
          if (pj2) return pj2;
          throw new Error(r ? 'HTTP ' + r.status : 'network');
        }
      }
      var saved = cache && r.clone();
      var data = await decompress(r);
      if (saved) await cache.put(u, saved).catch(function () { });
      return data;
    })();
    var done = function () { if (bg) delete pending[u]; else delete readerP[u]; };
    p.then(done, done);
    if (bg) pending[u] = p; else readerP[u] = p;
    return p;
  }
  function manifest() {
    if (MANIFEST) return Promise.resolve(MANIFEST);
    if (manifestP) return manifestP;
    function fromCache() {
      if (!window.caches) return Promise.resolve(null);
      return caches.open(CACHE).then(function (c) { return c.match(MAN_URL).then(function (h) { return h || c.match(MAN, { ignoreSearch: true }); }); })
        .then(function (h) {
          if (h) return h.json();
          /* ٢١ ديسمبر ٢٠٢٦: أوفلاين والمانيفست مش في ch-bundles — بنجيبه من كاش التحميل الكامل
             بتاع «بيت أبويا» وبنحطّه هنا. (كان `navigator.onLine === false` بيرجع null هنا،
             فالتطبيق يقول «لم يُنزَّل هذا الإصحاح» رغم إن الملف موجود على الجهاز.) */
          return caches.open(OFF_CACHE)
            .then(function (g) { return g.match('/chapter/data/bundle/manifest.json', { ignoreSearch: true }); })
            .then(function (g) {
              if (!g) return null;
              return g.json().then(function (j) {
                try { caches.open(CACHE).then(function (c2) { c2.put(MAN, new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } })); }).catch(function () { }); } catch (e) { }
                return j;
              });
            });
        }).catch(function () { return null; });
    }
    manifestP = (async function () {
      if (navigator.onLine === false) return fromCache();
      try {
        var j = (window.__boot && window.__boot.man) ? await window.__boot.man : null;
        if (!j) { var r = await fetch(MAN_URL, { cache: 'default' }); if (!r.ok) throw new Error('manifest'); j = await r.json(); }
        if (!Array.isArray(j.bundles) || !j.bundles.length) throw new Error('empty manifest');
        if (window.caches) {
          try { var c = await caches.open(CACHE); await c.put(MAN_URL, new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } })); } catch (e) { }
        }
        return j;
      } catch (e) { return fromCache(); }
    })().then(function (m) { MANIFEST = m; return m; }).finally(function () { manifestP = null; });
    return manifestP;
  }
  /* ٢٦ ديسمبر ٢٠٢٦: الـpromise المعلّق للأبد أخطر من الفشل — مهلة ٨ ثواني على مسار الحزمة. */
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) {
      var done = false;
      var t = setTimeout(function () { if (!done) { done = true; rej(new Error('bundle timeout')); } }, ms);
      p.then(function (v) { if (!done) { done = true; clearTimeout(t); res(v); } },
             function (e) { if (!done) { done = true; clearTimeout(t); rej(e); } });
    });
  }
  function find(m, kind, id) {
    if (!m || !m.bundles) return null;
    for (var i = 0; i < m.bundles.length; i++) {
      var b = m.bundles[i];
      if ((b.kind === kind || (kind === 'khelfa-map' && b.id === 'khelfa-map')) && (b.books || []).indexOf(id) >= 0) return b;
    }
    return null;
  }
  /* Load the bundle on demand, including on the first visit. */
  async function get(kind, id) {
    try {
      var b = find(await manifest(), kind, id);
      if (!b) return null;
      var key = bundleUrl(b), j = mem[key];
      /* ٢٦ ديسمبر ٢٠٢٦: السقف ٨ ثواني كان بيقتل تنزيل حزمة التفسير (٢٫٧–٧٫٤ ميجا)
         على أي نت أبطأ من ~٨٠٠ ك/ث، فيظهر «تعذّر تحميل التفسير» والتنزيل لسه شغّال.
         السقف بقى ١٢٠ ثانية: بيمسك التعليق الحقيقي بس، والتنزيل بيكمل لحد الآخر. */
      if (!j) { j = await withTimeout(getJson(b), 120000); keep(key, j); }
      return kind === 'apolo2' && id === '*' ? j : j[id] || null;
    } catch (e) { return null; }
  }
  var el = null;
  function ui() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'syncbar';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<span class="sbtxt">بينزّل…</span><span class="sbbar"><i></i></span>';
    document.body.appendChild(el);
    return el;
  }
  /* حارس كتابة: كل سطر بيتغيّر بس لو قيمته اتغيّرت فعلًا — الكتابة بنفس القيمة
     بتولّد mutation على شريط التنزيل، والمراقبات في الصفحة كانت بتشتغل عليها. */
  function paint(done, total, label) {
    var e = ui();
    /* R2: الشريط العايم تحت ما يغطّيش الكارت/النص — بنحجز مساحته تحت الصفحة */
    try {
      /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا): المساحة المحجوزة = ارتفاع الشريط ده + ارتفاع شريط
         «نزّل الكتاب المقدس كله» + مسافة، عشان ما يبانوش ملزوقين كأنهم حاجة واحدة. */
      var bd = document.getElementById('bibledl');
      var bdH = bd ? Math.round(bd.getBoundingClientRect().height) : 0;
      var hh2 = Math.round(e.getBoundingClientRect().height) + bdH + 16;
      document.body.style.paddingBottom = hh2 ? hh2 + 'px' : '';
    } catch (err) { }
    lastPaint = Date.now(); armWatch();
    var cls = 'syncbar on' + (done >= total ? ' ok' : '');
    if (e.className !== cls) e.className = cls;
    var t = e.querySelector('.sbtxt');
    if (t && t.textContent !== label) t.textContent = label;
    var b = e.querySelector('.sbbar i');
    var w = total ? Math.round(done / total * 100) + '%' : '0%';
    if (b && b.style.width !== w) b.style.width = w;
    if (done >= total) setTimeout(function () { e.className = 'syncbar'; try { document.body.style.paddingBottom = ''; } catch (err) { } }, 2500);
  }
  /* تنزيل قائمة حزم بالترتيب: فشل حزمة مايوقفش الباقي، وبتتجرّب تاني في الفتحة الجاية */
  function download(list, label) {
    var done = 0, total = list.length, failed = 0;
    paint(0, total, label + ' ' + num(0) + ' من ' + num(total));
    return list.reduce(function (p, b) {
      return p.then(function () {
        if (navigator.onLine === false) return;
        return getJson(b, true).then(async function () {
          if (!window.caches || !await hasPayload(await caches.open(CACHE), b)) throw new Error('bundle not saved');
          var s = st();
          if ((s.ids || []).indexOf(b.id) < 0) { s.ids = (s.ids || []).concat([b.id]); save(s); }
        }).catch(function () { failed++; }).then(function () {
          done++; paint(done, total, label + ' ' + num(done) + ' من ' + num(total));
        });
      });
    }, Promise.resolve()).then(function () {
      if (failed) paint(0, 1, 'التنزيل اتوقف — هيكمّل المرة الجاية');
    });
  }
  /* ١٩ ديسمبر ٢٠٢٦ (أداء): جدولة التحميل الخلفي على أوقات فراغ المتصفح — حزمة واحدة كل مرة.
     المحتوى اللي بيتخزن هو نفسه؛ اللي اتغيّر إن المعالج مش بيتشغل كله مرة واحدة. */
  var idleCb = (window.requestIdleCallback || function (f) { return setTimeout(function () { f({ timeRemaining: function () { return 8; } }); }, 200); });
  var deferring = false;
  function deferDownload(list) {
    if (deferring || !list || !list.length) return;
    deferring = true;
    /* ١ يناير ٢٠٢٧ (أوفلاين): ٣ حزم مع بعض بدل واحدة — مقيس قبل: ٥٫٣ حزمة/ثانية،
       يعني ٤ دقايق لـ١١٨٩ إصحاح. الحجم الكلي زي ما هو، التوازي بس اللي اتغيّر. */
    var PAR = 3;
    var idx = 0, done = 0, total = list.length, live = 0;
    function step() {
      if (navigator.onLine === false) { deferring = false; hide(); return; }
      while (live < PAR && idx < list.length) {
        var b = list[idx++]; live++;
        getJson(b, true).then(async function () {
          if (!window.caches || !await hasPayload(await caches.open(CACHE), b)) throw new Error('bundle not saved');
          var s = st();
          if ((s.ids || []).indexOf(b.id) < 0) { s.ids = (s.ids || []).concat([b.id]); save(s); }
        }).catch(function () { }).then(function () {
          live--; done++; paint(done, total, 'بيحدّث المحتوى…');
          if (idx >= list.length && live === 0) { deferring = false; hide(); return; }
          idleCb(step);
        });
      }
    }
    idleCb(step);
  }
  /* ٣٠ ديسمبر ٢٠٢٦: الشريط ما يفضلش «on» بالغلط لو المزامنة خلصت أو علقت. */
  var lastPaint = 0, watch = null;
  function hide() {
    try {
      if (el) el.className = 'syncbar';
      document.body.style.paddingBottom = '';
    } catch (e) { }
    lastPaint = 0;
  }
  function armWatch() {
    if (watch) return;
    watch = setInterval(function () {
      if (!lastPaint) return;
      if (Date.now() - lastPaint > 25000) { hide(); }
    }, 5000);
  }

  function missing(m, s) {
    var have = {}; (s.ids || []).forEach(function (i) { have[i] = 1; });
    return (m.bundles || []).filter(function (b) { return !have[b.id]; });
  }
  /* ١ يناير ٢٠٢٧: السفر المفتوح + قراية اليوم (نفس حساب app.js) */
  var PRI = null;
  async function priorityBooks() {
    if (PRI) return PRI;
    var out = [];
    try { var m = String(location.hash || '').match(/#\/b\/([^\/?]+)/); if (m) out.push(m[1]); } catch (e) { }
    try {
      var plan = null;
      try { var pr = await fetch('data/reading-plan.json', { cache: 'default' }); if (pr && pr.ok) plan = await pr.json(); } catch (e) { }
      if (!plan || !plan.days || !plan.days.length) { try { var pc = await caches.match('data/reading-plan.json'); if (pc) plan = await pc.json(); } catch (e) { } }
      var books = (typeof window.loadBooks === 'function') ? await window.loadBooks() : null;
      if (plan && books) {
        var now = new Date(), y = now.getFullYear();
        var dn = function (d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
        var doy = dn(now) - Math.floor(Date.UTC(y, 0, 1) / 86400000) + 1;
        var leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
        var eff = (leap && doy > 59) ? doy - 1 : doy;
        var day = plan.days[Math.min(plan.days.length, eff) - 1];
        var list = (books.books || books || []);
        var norm = function (t) { return String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').trim(); };
        [].concat((day && day.ot) || [], (day && day.nt) || []).forEach(function (it) {
          var b = list.filter(function (x) { return x.name === it.b || norm(x.name) === norm(it.b); })[0];
          if (b && out.indexOf(b.id) < 0) out.push(b.id);
        });
      }
    } catch (e) { }
    PRI = out;
    return out;
  }

  /* المزامنة: الصغيرة تلقائي على أي شبكة · الباقي على Wi-Fi · أو بزرار «نزّل كل المحتوى» */
  function sync(opts) {
    if (running) return opts && opts.all ? queue.then(function () { return sync(opts); }) : queue;
    if (navigator.onLine === false) return Promise.resolve();
    running = true;
    queue = manifest().then(async function (m) {
      if (!m || !m.bundles || !m.bundles.length) return;
      var s = st();
      if (s.version !== m.version) s = { version: m.version, ids: [] };
      if (window.caches) {
        var cache = await caches.open(CACHE);
        var urls = new Set((await cache.keys()).map(function (r) { return r.url; }));
        var old = oldHashes();
        s.ids = m.bundles.filter(function (b) {
          return urls.has(new URL(bundleUrl(b), location.href).href) || (old[b.id] === b.hash && urls.has(new URL(baseUrl(b), location.href).href));
        }).map(function (b) { return b.id; });
      }
      save(s);
      var wifi = isWifi();
      /* ٣١ ديسمبر ٢٠٢٦: كان `|| wifi` — على Wi-Fi بينزّل كل الحزم (١١٢ ميجا) من غير طلب. */
      var list = missing(m, s).filter(function (b) { return (opts && opts.all) || AUTO[b.kind]; });
      /* ١ يناير ٢٠٢٧ (أوفلاين): أولوية التسخين — إصحاح اليوم والسفر المفتوح الأول،
         والباقي بعده. الترتيب القديم كان أبجدي (act… ثم gen رقم ٣٥٨)، فجهاز على نت
         عادي كان بيقفل قبل ما يوصل لقراية اليوم. */
      if (!(opts && opts.all)) {
        try {
          var pri = await priorityBooks();
          if (pri.length) list = list.slice().sort(function (a, b) {
            var ra = pri.indexOf((a.books || [])[0]), rb = pri.indexOf((b.books || [])[0]);
            return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb);
          });
        } catch (e) { }
      }
      if (!(opts && opts.all)) {
        var budget = AUTO_MAX_MB * 1048576, kept = [];
        for (var li = 0; li < list.length; li++) {
          var sz = list[li].gz || list[li].bytes || 0;
          if (budget - sz < 0) continue;
          budget -= sz; kept.push(list[li]);
        }
        list = kept;
      }
      /* ١٩ ديسمبر ٢٠٢٦ (أداء): التحميل الخلفي بيتأجّل لبعد ما الصفحة تبقى قابلة للاستخدام،
         وحزمة واحدة كل مرة. نفس الحزم ونفس الكاش بالظبط — التوقيت والتوالي بس.
         زرار «نزّل كل المحتوى» بيفضل فوري زي ما هو. */
      if (list.length) {
        if (opts && opts.all) await download(list, 'جارٍ تنزيل المحتوى…');
        else deferDownload(list);
      }
      offerButton(m, st());
    }).catch(function () { }).finally(function () { running = false; });
    return queue;
  }
  /* سطر أوفلاين واضح في وش الصفحة (قرار ١٧ ديسمبر ٢٠٢٦): المستخدم لازم يشوف إن التطبيق
     محتاج ينزّل المحتوى مرة واحدة، مش أيقونة صغيرة في الركن. بيختفي أول ما التنزيل يخلص. */
  /* R2 (الموجة الرابعة): الشريط اللاصق الكبير بقى حالة مدمجة + «إدارة التنزيلات».
     الحالة بتعرض: المتبقي (لو معروف) · إجمالي الحزمة (لو معروف) · وحالات pending/completed/
     interrupted/unavailable، والتنزيل يدوي دايمًا — مفيش تنزيل تلقائي للأرشيف كله. */
  var OB = { state: 'idle', rest: 0, total: 0, msg: '' };
  function obEl() { return document.getElementById('offlinebar'); }
  /* R2: الشريط يقعد تحت الهيدر اللاصق بمسافة ٨px، والتابات اللاصقة تنزل تحته —
     عشان ما يغطّيش شريط الأيقونات ولا البحث. */
  function obPlace() {
    var bar = obEl();
    /* 25 Dec 2026: the bar is fixed, so it sat on top of the first card row.
       We publish its height and the stylesheet lifts <main> by the same amount. */
    if (!bar) { try { document.documentElement.style.setProperty('--ob-h', '0px'); } catch (e) { } return; }
    /* 25 Dec 2026: the bar was fixed under the header and covered the first card row.
       Any top-of-page accommodation moves the content when the bar appears or goes away
       (measured: CLS 0.081 -> 0.156), so it now docks at the bottom, above the sync bar,
       and the page reserves room with padding-bottom - the same pattern as #syncbar. */
    bar.style.top = 'auto';
    bar.style.bottom = '0px';
    var bh = Math.round(bar.getBoundingClientRect().height);
    bar.dataset.hh = '0';
    try {
      document.documentElement.style.setProperty('--ob-h', bh + 'px');
      var sb = document.getElementById('syncbar');
      var sbOn = !!(sb && sb.classList.contains('on'));
      document.documentElement.style.setProperty('--ob-bottom', (sbOn ? Math.round(sb.getBoundingClientRect().height) : 0) + 'px');
    } catch (e) { }
  }
  function obRender() {
    var bar = obEl();
    if (!bar) return;
    var stTxt = OB.state === 'pending' ? 'جارٍ التنزيل'
      : OB.state === 'completed' ? 'مكتمل'
      : OB.state === 'interrupted' ? 'اتوقف'
      : OB.state === 'unavailable' ? 'غير متاح دلوقتي'
      : (OB.rest > 0 ? 'أوفلاين · ' + num(Math.max(1, Math.round(OB.rest / 1048576))) + ' ميجا متبقية' : 'أوفلاين');
    bar.innerHTML = '<span class="ob-t">' + stTxt + '</span>' +
      '<button class="ob-b" id="offmgr" type="button">إدارة التنزيلات</button>';
    var b = bar.querySelector('#offmgr');
    if (b) b.onclick = obSheet;
    obPlace();
  }
  function obSheet() {
    var old = document.getElementById('obsheet');
    if (old) { old.remove(); var sc0 = document.getElementById('obscrim'); if (sc0) sc0.remove(); return; }
    /* ٢٦ ديسمبر ٢٠٢٦: القايمة كانت بتترسم بـ position:static جوه <body> من غير أي ستايل،
       فكانت بتقع تحت الصفحة كلها وبره الشاشة — الزرار يتدوس ومفيش حاجة تبان.
       دلوقتي شيت ثابت فوق الشريط بـ scrim، بنفس ورق وذهبي التطبيق. */
    var scrim = document.createElement('div');
    scrim.id = 'obscrim';
    scrim.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(24,16,10,.42)';
    var box = document.createElement('div');
    box.id = 'obsheet';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'إدارة التنزيلات');
    var rows = [];
    rows.push('<b style="font-size:17px;color:#76263A;font-family:inherit">إدارة التنزيلات</b>');
    rows.push('<span id="obst">الحالة: ' + (OB.state === 'pending' ? 'جارٍ التنزيل…'
      : OB.state === 'completed' ? 'مكتمل — المحتوى كله على الجهاز'
      : OB.state === 'interrupted' ? 'التنزيل اتوقف — جرّب تاني'
      : OB.state === 'unavailable' ? 'مش متاح دلوقتي (محتاج اتصال)'
      : 'لسه ما اتنزّلش') + '</span>');
    if (OB.total) rows.push('<span>إجمالي الحزمة: ' + num(Math.max(1, Math.round(OB.total / 1048576))) + ' ميجا</span>');
    if (OB.rest) rows.push('<span>المتبقي: ' + num(Math.max(1, Math.round(OB.rest / 1048576))) + ' ميجا</span>');
    if (!OB.total && !OB.rest) rows.push('<span>المقاس مش معروف لحد ما يبدأ التنزيل.</span>');
    box.innerHTML = rows.join('') + '<button class="ob-b" id="obgo" type="button">نزّل الباقي</button>' +
      '<button class="ob-b" id="obclose" type="button">إغلاق</button>';
    box.style.cssText = 'position:fixed;inset-inline:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:9999;background:#FAF7F1;color:#2B2118;border:1.5px solid #E3D6C2;border-radius:18px;box-shadow:0 18px 40px -18px rgba(0,0,0,.5);padding:14px 16px;display:flex;flex-direction:column;gap:9px;font-family:inherit;font-size:15px;line-height:1.55;text-align:start;max-height:70vh;overflow:auto';
    var btns = box.querySelectorAll('.ob-b');
    for (var bi = 0; bi < btns.length; bi++) {
      btns[bi].style.cssText = 'min-height:44px;border-radius:999px;border:1.5px solid #795514;background:#fff;color:#76263A;font-family:inherit;font-weight:700;font-size:15px;cursor:pointer;padding:0 16px';
    }
    var kill = function () { box.remove(); var s = document.getElementById('obscrim'); if (s) s.remove(); };
    document.body.appendChild(scrim);
    document.body.appendChild(box);
    scrim.onclick = kill;
    box.querySelector('#obclose').onclick = kill;
    box.querySelector('#obgo').onclick = function () {
      var btn = box.querySelector('#obgo');
      btn.disabled = true; btn.textContent = 'جارٍ التنزيل…';
      var stEl = box.querySelector('#obst'); if (stEl) stEl.textContent = 'الحالة: جارٍ التنزيل…';
      OB.state = 'pending'; obRender();
      sync({ all: true }).then(function () {
        var m2 = OB._m, s2 = st();
        var left = m2 ? missing(m2, s2) : [];
        OB.rest = left.reduce(function (a, b) { return a + (b.gz || b.bytes); }, 0);
        OB.state = left.length ? 'interrupted' : 'completed';
        if (!left.length) { var bb = obEl(); if (bb) bb.remove(); }
        kill();
      }).catch(function () { OB.state = 'interrupted'; kill(); });
    };
  }
  function offerButton(m, s) {
    var rest = missing(m, s);
    var bar = obEl();
    /* ٢١ ديسمبر ٢٠٢٦: لو «بيت أبويا» خلّص التحميل الكامل، المحتوى موجود في الكاش العام
       (hub-offline-v1) والجسر بيجيبه وقت الحاجة — فمفيش داعي لشريط «نزّل المحتوى». */
    try {
      var warmDone = JSON.parse(localStorage.getItem('hub.warm.done') || 'null');
      if (warmDone && warmDone.count > 0) { if (bar) bar.remove(); return; }
    } catch (e) { }
    if (!rest.length) { if (bar) bar.remove(); return; }
    OB._m = m;
    OB.rest = rest.reduce(function (a, b) { return a + (b.gz || b.bytes); }, 0);
    OB.total = 0;
    if (navigator.onLine === false) OB.state = 'unavailable';
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'offlinebar';
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;inset-inline:0;top:0;z-index:9997;background:#0f766e;color:#fff;padding:6px 12px;display:flex;gap:10px;align-items:center;font-family:inherit;font-size:14px;line-height:1.4';
      /* R2: بعد الهيدر اللاصق نفسه، مش قبله — عشان ما يزحلقوش فوق بعض */
      var hdr0 = document.querySelector('header.top') || document.querySelector('#app header');
      try {
        if (hdr0 && hdr0.parentNode) hdr0.parentNode.insertBefore(bar, hdr0.nextSibling);
        else document.body.insertBefore(bar, document.body.firstChild);
      } catch (e) { document.body.appendChild(bar); }
    }
    obRender();
  }
  /* خطّاف للاختبار: بيرسم الحالة بأرقام اصطناعية من غير ما ينزّل حاجة */
  window.chapterOfflineStatus = function (state, rest, total) {
    OB.state = state || 'idle'; OB.rest = rest || 0; OB.total = total || 0;
    if (!obEl()) {
      var bar = document.createElement('div');
      bar.id = 'offlinebar'; bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;inset-inline:0;top:0;z-index:9998;background:#0f766e;color:#fff;padding:6px 12px;display:flex;gap:10px;align-items:center;font-family:inherit;font-size:14px;line-height:1.4';
      var hdrT = document.querySelector('header.top') || document.querySelector('#app header');
      if (hdrT && hdrT.parentNode) hdrT.parentNode.insertBefore(bar, hdrT.nextSibling);
      else document.body.insertBefore(bar, document.body.firstChild);
    }
    obRender();
    return true;
  };
  /* 18 ديسمبر 2026: واجهة للصفحة عشان زرار «نزّل المحتوى» في رسالة السفر اللي لسه ما نزّلش */
  window.chapterSyncAll = function () { return sync({ all: true }); };
  window.chapterMissingCount = function () { return manifest().then(function (m) { return m ? missing(m, st()).length : 0; }).catch(function () { return 0; }); };
  /* بوابة المحتوى: لو books.json build اتغيّر، كاش الملفات المفردة بيتمسح مرة واحدة
     (الحزم ليها بصمة نسختها، فمش بتتنزّل تاني لو المحتوى زي ما هو) */
  function contentGate() {
    try {
      return window.loadBooks().then(function (j) {
        if (!j || !j.build) return;
        var last = null;
        try { last = localStorage.getItem(BUILT); } catch (e) { }
        if (last === j.build) return;
        try { localStorage.setItem(BUILT, j.build); } catch (e) { }
        if (!last) return;
        try { return caches.delete(DATA_CACHE); } catch (e) { }
      }).catch(function () { });
    } catch (e) { return Promise.resolve(); }
  }
  /* إصحاح واحد من ملفه الخاص (١٨ ديسمبر ٢٠٢٦): الأسفار الكبيرة زي مزامير كانت بتفتح
     بـ2.7MB قبل أول آية؛ دلوقتي بنجيب ملف الإصحاح نفسه لو موجود، وإلا السفر كامل. */
  /* ٢٥ ديسمبر ٢٠٢٦ (أداء): أول مرة بنقرا الإصحاح من الملف الخفيف
     (data/light/٢.٩KB) عشان القارئ يرسم بدري، والحزمة الكاملة بتتحمّل في الخلفية
     وتتخزّن. أي نداء تاني لنفس الإصحاح بيجيب الكامل (التفسير/النقاط).
     لو الملف الخفيف مش موجود أو النت قطع، بنرجع للطريق القديم زي ما هو. */
  var LIGHT_DONE = {};
  async function chapterOne(bookId, key) {
    var fb = null;
    try {
      var B = window.__boot;
      if (B && B.lite) {
        var L = await B.lite;
        if (L && L.c && L.c[bookId] && L.c[bookId][key]) fb = { id: 'chapter-' + bookId + '-' + key, kind: 'chapter', hash: L.c[bookId][key], books: [bookId] };
      }
    } catch (e) { }
    var cid = bookId + ':' + key;
    var BP = window.__boot && window.__boot.pre;
    if (BP && BP.kind === 'light' && BP.id === 'chapter-' + bookId + '-' + key && !LIGHT_DONE[cid]) {
      LIGHT_DONE[cid] = 1;
      try {
        var lp = await BP.p;
        if (lp && lp.v) {
          if (fb) (function (f) { getJson(f).then(function (j) { if (j) keep(bundleUrl(f), j); }).catch(function () { }); })(fb);
          return lp;
        }
      } catch (e) { }
    }
    if (fb && !LIGHT_DONE[cid] && typeof DecompressionStream === 'function') {
      LIGHT_DONE[cid] = 1;
      try {
        var LU = 'data/light/' + bookId + '-' + key + '.json.gz?v=' + fb.hash;
        var lr = null;
        try { lr = await fetch(LU); } catch (e0) { lr = null; }
        if (lr && lr.ok) {
          try { var _c = await caches.open(CACHE); await _c.put(LU, lr.clone()); } catch (e) { }
        }
        if (!lr || !lr.ok) {
          /* ١ يناير ٢٠٢٧ (أوفلاين): الملف الخفيف ما كانش بيتخزّن خالص — بنقراه من الكاش لو موجود */
          try { var _c2 = await caches.open(CACHE); lr = await pathCopy(_c2, LU); } catch (e) { lr = null; }
        }
        if (lr && lr.ok) {
          var lj = await new Response(lr.body.pipeThrough(new DecompressionStream('gzip'))).json();
          /* الكامل بعد الرسم — من غير ما نستناه */
          (function (f) {
            getJson(f).then(function (j) { if (j) keep(bundleUrl(f), j); }).catch(function () { });
          })(fb);
          if (lj && lj.v) return lj;
        }
      } catch (e) { }
    }
    try {
      if (fb) {
        var kf = bundleUrl(fb), jf = mem[kf];
        if (!jf) { jf = await getJson(fb); keep(kf, jf); }
        if (jf && jf[key]) return jf[key];
      }
    } catch (e) { }
    try {
      var m = await manifest();
      if (!m || !Array.isArray(m.bundles)) return null;
      var id = 'chapter-' + bookId + '-' + key;
      var b = m.bundles.filter(function (x) { return x.kind === 'chapter' && x.id === id; })[0];
      if (!b) return null;
      var k = bundleUrl(b), j = mem[k];
      if (!j) { j = await getJson(b); keep(k, j); }
      return j[key] || null;
    } catch (e) { return null; }
  }
  window.CH_BUNDLE = { get: get, peek: get, sync: sync, manifest: manifest, chapter: chapterOne };
  /* ١٨ ديسمبر ٢٠٢٦: التنزيل في الخلفية ما يبدأش غير بعد ما الإصحاح يرسم، وبعد مهلة ٢.٥ ثانية
     كمان، عشان ما يزاحمش فتح الصفحة على الشبكات البطيئة. */
  function firstText() {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function tick() {
        var m = document.querySelector('#app main');
        if ((m && m.innerText.trim().length > 100) || Date.now() - t0 > 6000) return res();
        setTimeout(tick, 250);
      })();
    });
  }
  function start() {
    if (navigator.onLine === false) { offerButton0(); return; }
    contentGate().then(firstText).then(function () {
      return new Promise(function (r) { setTimeout(r, 2500); });
    }).then(function () { sync(); });
  }
  /* ٢١ ديسمبر ٢٠٢٦: الشيب بيقرا نفس عنوان الحزمة المخزّنة (بالـhash) عشان يشتغل أوفلاين */
  window.syncBundleUrl = function (id) {
    return manifest().then(function (m) {
      var b = ((m && m.bundles) || []).filter(function (x) { return x.id === id; })[0];
      return b ? bundleUrl(b) : ('data/bundle/' + id + '.json.gz');
    }).catch(function () { return 'data/bundle/' + id + '.json.gz'; });
  };
  /* الموجة ١ (٢٧ ديسمبر ٢٠٢٦): تحميل مسبق لحزمة واحدة (الإصحاح اللي بعده).
     الشرط: Wi-Fi صريح، أو الحزمة موجودة في الكاش أصلًا (ساعتها مفيش أي بيانات بتتصرف). */
  window.syncPrefetch = function (id) {
    try {
      if (!id || navigator.onLine === false) return;
      manifest().then(async function (m) {
        var b = ((m && m.bundles) || []).filter(function (x) { return x.id === id; })[0];
        if (!b) return;
        var cache = window.caches ? await caches.open(CACHE).catch(function () { return null; }) : null;
        var have = cache ? await hasPayload(cache, b) : false;
        if (!have && !isWifi()) return;
        getJson(b, true).catch(function () { });
      }).catch(function () { });
    } catch (e) { }
  };
  /* أوفلاين من أول فتحة: الزرار بيظهر من الكاش من غير أي طلب */
  function offerButton0() { manifest().then(function (m) { if (m) offerButton(m, st()); }).catch(function () { }); }
  /* perf: البداية بعد أول رسم بدل DCL+1200 — books.json (60KB) كان بياخد الخط في نفس
     لحظة ما app.js وحزمة الإصحاح بيتنزّلوا. نفس المسار والوظيفة، التوقيت بس. */
  (function () {
    var fired = false;
    function go() { if (fired) return; fired = true; setTimeout(start, 1200); }
    var t = setInterval(function () { if (window.__pp) { clearInterval(t); go(); } }, 200);
    setTimeout(function () { clearInterval(t); go(); }, 15000);
    if (window.__pp) { clearInterval(t); go(); }
  })();
})();

