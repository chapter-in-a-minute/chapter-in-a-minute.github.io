/* ═══════════════════════════════════════════════════════════════════════════
   ٢٨ ديسمبر ٢٠٢٦ — قرار أبونا (بند ٦ من صفحة القرارات): الأوفلاين في إصحاح
   يبقى زرار واحد: «نزّل الكتاب المقدس كله».

   • بينزّل كل أسفار الكتاب المقدس الـ٧٣ (النص والتفسير والشواهد والترجمة
     والفهارس) في نفس الكاش اللي القارئ بيقرا منه (ch-bundles)، فمفيش تنزيل
     مكرر ولا نسخة تانية من البيانات.
   • بيكمّل من حيث ما وقف: لو النت فصل بيستنى ويرجع لوحده، ولو الصفحة اتقفلت
     بيرجع يكمّل أول ما تتفتح.
   • بيقول للمستخدم نزّل كام من كام: «12 من 73 سفر» + شريط نسبة.
   • شغّال على الموبايل والآيباد والكمبيوتر: زرار 46px، آمن مع حواف الشاشة،
     والشريط بيقعد فوق شريط التنزيل التاني ومش بيغطّي المحتوى.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__BIBLE_DL__) return;
  window.__BIBLE_DL__ = 1;

  var STORE = 'chapter-bible-dl.v1';       /* {ids:[...], bytes, active, at} */
  var CACHE = 'ch-bundles';                /* كاش القارئ نفسه */
  var HUB = 'hub-offline-v1';              /* الكاش العام بتاع «بيت أبويا» */
  /* حزم تطبيق الدفاعيات مش جزء من الكتاب المقدس، وبتتنزّل لما المستخدم يفتحها */
  var SKIP = { apbook: 1, apch: 1, apolo: 1, apolo2: 1 };
  var PAR = 2;                             /* حزمتين في نفس الوقت — مش هنزحم الخط */
  var RETRY = [1000, 3000, 8000, 20000];   /* محاولات إعادة المحاولة بعد كل قطع */
  var AR = '٠١٢٣٤٥٦٧٨٩';
  /* ١٩ ديسمبر ٢٠٢٦ (قرار أبونا ٨): كل الأرقام إنجليزي */
  function num(n) { return String(n); }

  var plan = null, running = false, stop = false, el = null, booted = false;
  var doneIds = {}, failIds = {}, lastErr = '';
  var state = load();

  function load() { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { } }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function bundleUrl(b) { return 'data/bundle/' + b.id + '.json.gz?v=' + encodeURIComponent(b.hash); }
  function absUrl(b) { try { return new URL(bundleUrl(b), location.href).href; } catch (e) { return bundleUrl(b); } }
  function absBase(b) { try { return new URL('data/bundle/' + b.id + '.json.gz', location.href).pathname; } catch (e) { return 'data/bundle/' + b.id + '.json.gz'; } }

  /* ── خطة التنزيل: كل حزمة تابعة لسفر من الأسفار الـ٧٣ ───────────────── */
  function buildPlan(manifest, books) {
    var byBook = {}, extras = [], total = 0, bytes = 0, all = [];
    var ids = (books || []).slice();
    /* لو books.json ماوصلش، الأسفار الـ٧٣ بناخدها من حزم الفهرس (kind=chapters) */
    if (!ids.length) {
      (manifest.bundles || []).forEach(function (b) {
        if (b && b.kind === 'chapters' && b.books) b.books.forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
      });
    }
    var valid = {};
    ids.forEach(function (i) { valid[i] = 1; });
    (manifest.bundles || []).forEach(function (b) {
      if (!b || !b.id || SKIP[b.kind]) return;
      all.push(b);
      total++; bytes += (b.gz || b.bytes || 0);
      var bs = (b.books || []).filter(function (id) { return valid[id]; });
      if (!bs.length) { extras.push(b); return; }
      bs.forEach(function (id) {
        if (!byBook[id]) byBook[id] = [];
        byBook[id].push(b);
      });
    });
    /* ترتيب الأسفار زي books.json (ترتيب الكتاب المقدس) */
    var ordered = ids.filter(function (id) { return byBook[id]; });
    return { byBook: byBook, extras: extras, books: ordered, total: total, bytes: bytes, all: all };
  }

  /* ── الحزم الموجودة فعلًا على الجهاز ─────────────────────────────────── */
  async function snapshot() {
    var exact = {}, base = {};
    try {
      var c = await caches.open(CACHE);
      (await c.keys()).forEach(function (r) { exact[r.url] = 1; });
    } catch (e) { }
    try {
      var g = await caches.open(HUB);
      (await g.keys()).forEach(function (r) { try { base[new URL(r.url).pathname] = 1; } catch (e) { } });
    } catch (e) { }
    var have = {};
    plan.all.forEach(function (b) {
      if (exact[absUrl(b)] || base[absBase(b)]) have[b.id] = 1;
    });
    return have;
  }

  function counters() {
    var doneBooks = 0;
    plan.books.forEach(function (id) {
      var ok = true;
      (plan.byBook[id] || []).forEach(function (b) { if (!doneIds[b.id]) ok = false; });
      if (ok) doneBooks++;
    });
    var totalBundles = plan.all.length, doneBundles = 0;
    plan.all.forEach(function (b) { if (doneIds[b.id]) doneBundles++; });
    return {
      books: doneBooks, totalBooks: plan.books.length,
      bundles: doneBundles, totalBundles: totalBundles,
      pct: totalBundles ? Math.round(doneBundles / totalBundles * 100) : 0,
      left: totalBundles - doneBundles, fails: Object.keys(failIds).length
    };
  }

  function missing() {
    var out = [], seen = {};
    plan.books.forEach(function (id) {
      (plan.byBook[id] || []).forEach(function (b) {
        if (seen[b.id] || doneIds[b.id]) return;
        seen[b.id] = 1; out.push(b);
      });
    });
    (plan.extras || []).forEach(function (b) {
      if (!doneIds[b.id] && !seen[b.id]) { seen[b.id] = 1; out.push(b); }
    });
    return out;
  }

  /* ── الشريط ──────────────────────────────────────────────────────────── */
  function style() {
    if (document.getElementById('bdl-css')) return;
    var s = document.createElement('style');
    s.id = 'bdl-css';
    s.textContent = [
      /* الشريط القديم («إدارة التنزيلات») بيتشال — القرار: زرار واحد بس */
      '#offlinebar{display:none!important}',
      '#bibledl{position:fixed;inset-inline:0;bottom:0;z-index:9998;display:flex;flex-direction:column;gap:8px;',
      'padding:10px 14px calc(18px + env(safe-area-inset-bottom,0px));',
      'background:linear-gradient(180deg,#6d1f2b,#5b1723);color:#f7ead0;',
      'border-top:1px solid rgba(224,178,92,.45);box-shadow:0 -8px 24px -18px rgba(0,0,0,.6);',
      'font-family:inherit;font-size:13.5px;line-height:1.5;text-align:start;',
      'max-width:760px;margin-inline:auto;border-radius:14px 14px 0 0}',
      '#bibledl .bdl-row{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}',
      '#bibledl .bdl-t{font-weight:800;font-size:14.5px;letter-spacing:.2px}',
      '#bibledl .bdl-n{font-weight:700;font-variant-numeric:tabular-nums;color:#f2d79b}',
      '#bibledl .bdl-bar{height:6px;border-radius:999px;background:rgba(247,234,208,.22);overflow:hidden}',
      '#bibledl .bdl-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#e8c887,#f7ead0);transition:width .25s ease}',
      '#bibledl .bdl-b{min-height:46px;width:100%;border:0;border-radius:12px;background:#f7ead0;color:#6d1f2b;',
      'font-family:inherit;font-weight:800;font-size:15.5px;cursor:pointer;padding:10px 14px}',
      '#bibledl .bdl-b[disabled]{opacity:.72;cursor:default}',
      '#bibledl .bdl-b:active{transform:translateY(1px)}',
      '#bibledl .bdl-sub{font-size:12.5px;color:#f2d79b;opacity:.95}',
      'html[data-night="1"] #bibledl,body.night #bibledl{background:linear-gradient(180deg,#2a1418,#1d0f12)}',
      /* زرار «المزيد» العايم بتاع التطبيق يتزحزح فوق الشريط بدل ما يركبه */
      /* ١ يناير ٢٠٢٧ (قرار أبونا): القاعدة اللي كانت بتزق زر «المزيد» فوق شريط التنزيل اتشالت —
         الزر بقى على موضع ثابت (160px + safe-area) والشريط بيظهر تحته. */
      '@media (min-width:820px){#bibledl{font-size:14.5px;padding-inline:18px}}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function mount() {
    if (el && document.body.contains(el)) return el;
    style();
    el = document.getElementById('bibledl');
    if (!el) {
      el = document.createElement('div');
      el.id = 'bibledl';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.innerHTML = '<div class="bdl-row"><span class="bdl-t">الكتاب المقدس كله</span>' +
        '<span class="bdl-n" id="bdl-n"></span></div>' +
        '<div class="bdl-bar"><i id="bdl-i"></i></div>' +
        '<button class="bdl-b" id="bdl-go" type="button">نزّل الكتاب المقدس كله</button>' +
        '<span class="bdl-sub" id="bdl-s"></span>';
      document.body.appendChild(el);
      el.querySelector('#bdl-go').onclick = function () { start(true); };
    }
    return el;
  }

  function dock() {
    if (!el) return;
    /* فوق شريط التنزيل التاني لو ظاهر، ومحتوى الصفحة بيتزحزح بمقدار الشريط */
    var sb = document.getElementById('syncbar');
    var sbH = (sb && sb.classList && sb.classList.contains('on')) ? Math.round(sb.getBoundingClientRect().height) : 0;
    el.style.bottom = sbH + 'px';
    var h = Math.round(el.getBoundingClientRect().height);
    try { document.documentElement.style.setProperty('--bdl-h', h + 'px'); } catch (e) { }
    /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا): المساحة = الشريطين مع بعض + مسافة. */
    document.body.style.paddingBottom = (h + sbH + 16) + 'px';
  }

  function render(mode) {
    if (!plan) return;
    var c = counters();
    mount();
    var n = el.querySelector('#bdl-n'), i = el.querySelector('#bdl-i'),
      go = el.querySelector('#bdl-go'), s = el.querySelector('#bdl-s');
    if (mode === 'done' || (!c.left && !c.fails)) {
      if (n) n.textContent = num(c.totalBooks) + ' من ' + num(c.totalBooks) + ' سفر';
      if (i) i.style.width = '100%';
      if (go) { go.textContent = 'الكتاب المقدس كله على جهازك ✓'; go.disabled = true; }
      if (s) s.textContent = 'تقدر تقرا كل الأسفار من غير نت.';
      dock();
      setTimeout(function () { var e2 = document.getElementById('bibledl'); if (e2) e2.remove(); document.body.style.paddingBottom = ''; }, 6000);
      return;
    }
    if (n) n.textContent = num(c.books) + ' من ' + num(c.totalBooks) + ' سفر · ' + num(c.pct) + '%';
    if (i) i.style.width = c.pct + '%';
    if (go) go.disabled = false;
    if (mode === 'running' || running) {
      if (go) { go.textContent = 'بيتنزّل… ' + num(c.bundles) + ' من ' + num(c.totalBundles); go.disabled = true; }
      if (s) s.textContent = state.paused ? 'النت قطع — بيكمّل لوحده أول ما يرجع.' : 'سيب الصفحة مفتوحة، التنزيل بيكمّل لوحده.';
    } else if (c.fails) {
      if (go) go.textContent = 'نزّل الكتاب المقدس كله';
      if (s) s.textContent = num(c.fails) + ' حزمة ما نزلتش — اضغط الزرار تاني وهيكمّل.';
    } else {
      if (go) go.textContent = 'نزّل الكتاب المقدس كله';
      if (s) s.textContent = 'مرة واحدة، وبعدها كل الأسفار تشتغل من غير نت.';
    }
    dock();
  }

  /* ── التنزيل ─────────────────────────────────────────────────────────── */
  function waitOnline() {
    return new Promise(function (resolve) {
      if (navigator.onLine !== false) return resolve();
      var t = setInterval(function () { if (navigator.onLine !== false) { clearInterval(t); resolve(); } }, 2000);
      window.addEventListener('online', function on() {
        window.removeEventListener('online', on); clearInterval(t); resolve();
      });
    });
  }

  async function grab(b) {
    for (var attempt = 0; attempt <= RETRY.length; attempt++) {
      if (stop) return;
      if (navigator.onLine === false) {
        state.paused = 1; save(); render();
        await waitOnline();
        state.paused = 0; save(); render('running');
      }
      try {
        var res = await fetch(bundleUrl(b), { cache: 'no-store' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var buf = await res.arrayBuffer();
        if (!buf || buf.byteLength < 64) throw new Error('empty bundle');
        /* لو الحزمة ناقصة (قطع في النص) بنعتبرها فشلت وبنعيد */
        if (b.gz && buf.byteLength < b.gz * 0.98) throw new Error('short ' + buf.byteLength + '/' + b.gz);
        var c = await caches.open(CACHE);
        await c.put(absUrl(b), new Response(buf, { headers: { 'Content-Type': 'application/gzip' } }));
        doneIds[b.id] = 1; delete failIds[b.id];
        state.ids = Object.keys(doneIds);
        state.bytes = (state.bytes || 0) + buf.byteLength;
        state.at = Date.now(); save();
        render('running');
        return;
      } catch (e) {
        lastErr = String((e && e.message) || e);
        if (attempt < RETRY.length) { await sleep(RETRY[attempt]); continue; }
        failIds[b.id] = 1;
        render('running');
      }
    }
  }

  async function pool(list) {
    var i = 0;
    async function worker() {
      while (i < list.length && !stop) {
        var b = list[i++];
        if (doneIds[b.id]) continue;
        await grab(b);
      }
    }
    var ws = [];
    for (var k = 0; k < Math.min(PAR, list.length); k++) ws.push(worker());
    await Promise.all(ws);
  }

  async function ready() {
    if (plan) return plan;
    var m = null;
    try { if (window.CH_BUNDLE && window.CH_BUNDLE.manifest) m = await window.CH_BUNDLE.manifest(); } catch (e) { }
    if (!m) {
      try {
        var r = await fetch('data/bundle/manifest.json', { cache: 'default' });
        if (r.ok) m = await r.json();
      } catch (e) { }
    }
    if (!m || !m.bundles) return null;
    var books = null;
    try { var j = window.loadBooks ? await window.loadBooks() : null; books = (j && j.books || []).map(function (x) { return x.id; }); } catch (e) { }
    plan = buildPlan(m, books);
    doneIds = await snapshot();
    save();
    return plan;
  }

  async function start(manual) {
    if (running) return;
    running = true; stop = false;
    state.active = 1; state.at = Date.now(); save();
    try {
      var p = await ready();
      if (!p) { running = false; state.active = 0; save(); if (manual) { mount(); render(); } return; }
      render('running');
      var list = missing();
      if (!list.length) { running = false; state.active = 0; save(); render('done'); return; }
      await pool(list);
      running = false;
      var left = missing();
      state.active = left.length ? 1 : 0; save();
      render(left.length ? 'idle' : 'done');
      if (manual && left.length) { /* هيظهر «X حزمة ما نزلتش — اضغط تاني» */ }
    } catch (e) {
      running = false; state.active = 1; save(); render('idle');
    }
  }

  /* ── البداية ─────────────────────────────────────────────────────────── */
  async function boot() {
    if (booted) return;
    try {
      if (!document.body) { setTimeout(boot, 300); return; }
      var p = await ready();
      if (!p) { setTimeout(function () { booted = false; boot(); }, 4000); return; }
      booted = true;
      /* أي زرار تنزيل تاني جوه التطبيق (رسالة السفر اللي لسه ما نزّلش) بينزّل الكتاب كله — زرار واحد بس */
      try { window.chapterSyncAll = function () { return start(true); }; } catch (e) { }
      mount();
      var c = counters();
      if (!c.left && !c.fails) { render('done'); return; }
      render();
      /* كمّل لوحده لو التنزيل كان شغّال واتقطع (قفل شاشة / الصفحة اتقفلت) */
      /* ٣١ ديسمبر ٢٠٢٦: كان بيكمّل التنزيل الكامل لوحده في كل فتحة لو state.active
         (يعني لحد ١١٢ ميجا كل مرة من غير ما حد يطلب). بقى مايكملش لوحده —
         الزرار هو اللي بيكمّل، والتنزيل الجزئي بيتحفظ زي ما هو. */
    } catch (e) { setTimeout(function () { booted = false; boot(); }, 5000); }
  }

  window.addEventListener('online', function () { if (plan && missing().length && !running) start(false); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 1500); });
  else setTimeout(boot, 1500);

  /* خطّاف للاختبار والقياس */
  window.bibleDownload = {
    start: start,
    state: function () { return plan ? counters() : null; },
    refresh: async function () { await ready(); render(); return counters(); }
  };
})();

