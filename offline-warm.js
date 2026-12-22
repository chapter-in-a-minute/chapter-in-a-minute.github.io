/* ═══ التحميل الكامل أوفلاين لبيت أبويا (قرار أبونا ٢١ ديسمبر ٢٠٢٦: «ينزل كله مرة واحدة») ═══
   - بيبدأ بعد load + مهلة قصيرة، فمش بيأثر على أول رسم ولا بيجمّد الواجهة.
   - بينزّل كل ملف في الشجرة (offline-manifest.json) بحد أقصى ٣ طلبات متوازية.
   - بيسجّل العامل بتاع كل تطبيق الأول، فالملفات بتتخزن في كاش التطبيق نفسه وتشتغل أوفلاين.
   - التقدّم محفوظ في localStorage، فلو القفل اتقفل يكمل من مكانه في الفتحة اللي بعدها.
   - بيتوقف لو الجهاز أوفلاين، ويكمّل أول ما النت يرجع. */
(function () {
  'use strict';
  var KEY = 'hub.warm', KPROG = 'hub.warm.p';
  var state = { running: false, done: 0, total: 0, bytes: 0, failed: 0, startedAt: 0, finishedAt: 0 };
  window.__hubWarm = state;

  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  function regApps(files) {
    var dirs = {}, jobs = [];
    files.forEach(function (f) {
      var seg = f.u.split('/').filter(Boolean);
      if (seg.length > 1) dirs[seg[0]] = 1;
    });
    var hasSw = {};
    files.forEach(function (f) {
      var m = f.u.match(/^\/([^/]+)\/sw\.js$/);
      if (m) hasSw[m[1]] = 1;
    });
    Object.keys(hasSw).forEach(function (d) {
      if (!navigator.serviceWorker) return;
      jobs.push(navigator.serviceWorker.register('/' + d + '/sw.js', { scope: '/' + d + '/', updateViaCache: 'none' })
        .catch(function () { return null; }));
    });
    return Promise.all(jobs);
  }

  var CACHE = 'hub-offline-v1';
  var cacheP = null;
  function getCache() { if (!cacheP) cacheP = caches.open(CACHE); return cacheP; }
  /* بنخزّن في كاش واحد عام تحت إدارة بيت أبويا — مش بنعتمد على سياسة كاش كل تطبيق،
     لأن عوامل التطبيقات بتعدّي بيانات الـbundles من الشبكة من غير ما تخزّنها. */
  function fetchOne(f) {
    return getCache().then(function (c) {
      return c.match(f.u).then(function (hit) {
        if (hit) return 0; /* متخزّن من فتحة سابقة */
        return fetch(f.u, { cache: 'reload', credentials: 'same-origin' }).then(function (r) {
          if (!r || !r.ok) { state.failed++; return 0; }
          var cl = +(r.headers.get('content-length') || 0);
          var copy = r.clone();
          return r.arrayBuffer().then(function (b) {
            try { c.put(f.u, copy); } catch (e) { }
            return cl || (b && b.byteLength) || f.s || 0;
          }).catch(function () { return cl || f.s || 0; });
        }).catch(function () { state.failed++; return 0; });
      });
    });
  }

  function run() {
    if (state.running) return;
    state.running = true;
    var build = document.querySelector('meta[name="app-build"]');
    build = build ? build.getAttribute('content') : 'dev';
    var progKey = KPROG + '.' + build;
    fetch('/offline-manifest.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('manifest ' + r.status); return r.json(); })
      .then(function (m) {
        var dup = m.dup || {};
        /* المكرر بيتحمّل مرة واحدة بس — الـSW بيخدم باقي المسارات من النسخة الأصلية */
        /* ٢١ ديسمبر ٢٠٢٦: ممنوع تسخين الموقع كله على الموبايل.
           المانيفست فيه ٢٨٧٣ ملف = ٢٠٩.٨ ميجا، وكان بيتنزّل كله مع أول فتحة.
           دلوقتي بنسخّن ملفات التطبيق اللي المستخدم واقف فيه بس، والباقي
           بيتخزّن عند أول زيارة ليه (كل تطبيق له عامله وكاشه). */
        var here = (location.pathname.split('/')[1] || '');
        var files;
        if (!here) files = [];                      /* البيت: قشرته محفوظة في كاش الـSW، مفيش تسخين جماعي */
        else files = (m.files || []).filter(function (f) { return !dup[f.u] && f.u.indexOf('/' + here + '/') === 0; });
        state.skipped = (m.files || []).length - files.length;
        state.total = files.length;
        if (!files.length) { state.running = false; return Promise.reject(new Error('nothing to warm')); }
        var prog = ls(progKey, { i: 0, bytes: 0 });
        state.done = prog.i || 0; state.bytes = prog.bytes || 0;
        return files;   /* ٢٢ ديسمبر ٢٠٢٦: ممنوع تسجيل عوامل التطبيقات من الرئيسية — كل تطبيق بيسجّل عامله */
      })
      .then(function (files) {
        state.startedAt = Date.now();
        var i = state.done, CONC = 3, active = 0, stopped = false;
        return new Promise(function (resolve) {
          function pump() {
            if (stopped) return;
            if (stopFlag) { stopped = true; resolve('stopped'); return; }
            if (state.done % 25 === 0) { ui(); uiText('بيتزل التحميل الكامل… ' + state.done + ' من ' + files.length + ' · ' + (state.bytes/1048576).toFixed(1) + ' م.ب'); }
            if (!navigator.onLine) { stopped = true; resolve('offline'); return; }
            if (i >= files.length && active === 0) { resolve('done'); return; }
            while (active < CONC && i < files.length) {
              var f = files[i++];
              active++;
              fetchOne(f).then(function (n) {
                active--; state.done++; state.bytes += n;
                if (state.done % 25 === 0) save(KPROG + '.' + (document.querySelector('meta[name="app-build"]') || {}).content, { i: state.done, bytes: state.bytes });
                pump();
              });
            }
          }
          window.addEventListener('online', function () { if (stopped) { stopped = false; state.running = false; run(); } });
          pump();
        });
      })
      .then(function (why) {
        state.running = false;
        if (why === 'done') {
          state.finishedAt = Date.now();
          save(KEY + '.done', { build: (document.querySelector('meta[name="app-build"]') || {}).content, count: state.done, bytes: state.bytes, ms: state.finishedAt - state.startedAt });
          ui(); uiText('تم التحميل الكامل — ' + state.done + ' ملف · ' + (state.bytes/1048576).toFixed(1) + ' م.ب', true); setTimeout(uiHide, 12000);
          try { window.dispatchEvent(new CustomEvent('hub-offline-done', { detail: { count: state.done, bytes: state.bytes } })); } catch (e) { }
        }
      })
      .catch(function () { state.running = false; });
  }

  /* ---------- شريط تقدّم صغير + إيقاف/مسح (طلب المنسّق ٢١ ديسمبر ٢٠٢٦) ---------- */
  var pill = null, stopFlag = false;
  function ui() {
    if (pill || !document.body) return pill;
    pill = document.createElement('div');
    pill.id = 'hubWarmPill';
    pill.dir = 'rtl';
    pill.style.cssText = 'position:fixed;inset-inline:10px;bottom:10px;z-index:2147483000;background:#241D17;color:#EFE7DA;'
      + 'border:1px solid rgba(232,201,138,.4);border-radius:14px;padding:9px 12px;font:600 12.5px/1.5 system-ui,Tahoma,Arial;'
      + 'box-shadow:0 6px 18px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;justify-content:space-between';
    pill.innerHTML = '<span id="hubWarmTxt">بيتزل التحميل الكامل…</span>'
      + '<span style="display:flex;gap:8px"><button id="hubWarmStop" type="button" style="font:inherit;padding:5px 12px;border-radius:999px;border:1px solid rgba(232,201,138,.5);background:transparent;color:#E8C98A">إيقاف</button></span>';
    document.body.appendChild(pill);
    pill.querySelector('#hubWarmStop').onclick = function () { api.stop(); };
    return pill;
  }
  function uiText(t, withClear) {
    var el = document.getElementById('hubWarmTxt'); if (!el) return;
    el.textContent = t;
    var btn = document.getElementById('hubWarmStop');
    if (withClear && btn) { btn.textContent = 'مسح التحميل'; btn.onclick = function () { api.clear(); }; }
  }
  function uiHide() { if (pill) { pill.remove(); pill = null; } }
  var api = {
    status: function () { return { done: state.done, total: state.total, bytes: state.bytes, failed: state.failed, running: state.running }; },
    stop: function () { stopFlag = true; state.running = false; uiText('اتوقف التحميل — هيكمّل في الفتحة الجاية', false); setTimeout(uiHide, 4000); },
    clear: function () {
      var build = (document.querySelector('meta[name="app-build"]') || {}).content || 'dev';
      caches.delete('hub-offline-v1').catch(function () { });
      try { localStorage.removeItem('hub.warm.done'); localStorage.removeItem(KPROG + '.' + build); } catch (e) { }
      uiText('اتمسح — أعد تحميل الصفحة', false);
      setTimeout(function () { location.reload(); }, 900);
    }
  };
  window.hubOffline = api;

  function start() {
    /* ٢١ ديسمبر ٢٠٢٦ (٤:٤٠ م): على الصفحة الرئيسية مفيش ملفات تتسخّن،
       فالسكربت كان بيرسم شريط «تم التحميل الكامل — ٠ ملف · ٠.٠ م.ب» وزر «مسح التحميل»
       لمدة ١٢ ثانية على البيت. ده اللي بيخلّي المستخدم يفتكر إن فيه تحميل شغال.
       على البيت: مفيش تسخين ومفيش شريط خالص. التسخين لسه شغال جوّه كل تطبيق. */
    if (!(location.pathname.split('/')[1] || '')) return;
    var done = ls(KEY + '.done', null);
    var build = (document.querySelector('meta[name="app-build"]') || {}).content;
    if (done && done.build === build && done.count) { state.done = done.count; state.bytes = done.bytes; state.finishedAt = done.ms; return; }
    /* ٢١ ديسمبر ٢٠٢٦ (طلب المنسّق): التحميل ما يبدأش غير بعد ما الصفحة تبقى تفاعلية —
       بعد load + وقت خمول، عشان ما يزاحمش أول رسم على نت بطيء. */
    /* ٢١ ديسمبر ٢٠٢٦ (٤:٤٥ م): ممنوع التحميل التلقائي جوّه أي تطبيق.
       القياس: /chapter/ لوحده ١٧٧٥ ملف = ١١٩.٨ ميجا، وكل التطبيقات ٢٠٩.٨ ميجا —
       وكان بيبدأ لوحده بعد load من غير أي طلب من المستخدم.
       دلوقتي: زر صريح بس، والمستخدم هو اللي يبدأ. */
    offerButton();
  }
  function offerButton() {
    function put() {
      if (document.getElementById('hubWarmOffer')) return;
      var b = document.createElement('button');
      b.id = 'hubWarmOffer'; b.type = 'button'; b.dir = 'rtl';
      b.textContent = 'تحميل التطبيق أوفلاين';
      b.style.cssText = 'position:fixed;inset-inline:10px;bottom:10px;z-index:2147483000;background:#241D17;color:#E8C98A;'
        + 'border:1px solid rgba(232,201,138,.45);border-radius:14px;padding:10px 14px;font:600 13px/1.4 system-ui,Tahoma,Arial;'
        + 'box-shadow:0 6px 18px rgba(0,0,0,.35);cursor:pointer';
      b.onclick = function () { b.remove(); run(); };
      document.body.appendChild(b);
      setTimeout(function () { if (b.parentNode) b.remove(); }, 12000);
    }
    if (document.readyState === 'complete') setTimeout(put, 1500);
    else window.addEventListener('load', function () { setTimeout(put, 1500); });
  }
  start();
})();
