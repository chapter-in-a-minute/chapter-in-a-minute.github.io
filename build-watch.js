/* build-watch.js — يضمن إن أي بيلد جديد يوصل، ويتأكد إنه وصل فعلًا قبل أي إعادة تحميل.
   المالك الوحيد لإعادة التحميل في كل التطبيقات (update-pill بيعرض الإشعار بس، وentry.js
   بيسجّل العامل بس). القواعد:
   ١) الفحص بيقرأ الصفحة من الشبكة (cache:'no-store') ويقارن meta app-build.
   ٢) لو فيه بيلد أحدث: بنطلب تحديث العامل، وبنكتب الـHTML الجديد في نفس الكاش اللي العامل
      بيخدم منه — فالصفحة اللي بعد الـreload تطلع على البيلد الجديد مضمون، حتى لو العامل
      نفسه ما اتحدّثش (كاش سفاري بيمسك سكربت العامل أحيانًا).
   ٣) مفيش reload غير بعد التأكد إن الكاش بقى فيه البيلد الجديد، وبسقف ٢ في الفتحة الواحدة
      (العدّاد في sessionStorage). يعني مستحيل يحصل loop.
   ٤) أوفلاين: مفيش أي طلب. فشل أي طلب: صامت، والمحاولة الجاية بعد شوية.
   (٢٦ ديسمبر ٢٠٢٦) */
(function () {
  'use strict';
  if (window.__buildWatch) return;
  window.__buildWatch = 1;

  var MAX_RELOADS = 2;                  /* سقف إعادة التحميل في الفتحة الواحدة */
  var DELAYS = [1500, 12000, 40000, 90000, 180000, 300000, 600000]; /* ثم كل ١٠ دقايق */
  var RL_KEY = 'bw-rl';                 /* {n:عدد الـreloads, build:البيلد المستهدف} */
  var busy = false, step = 0, timer = null;

  function pageBuild() { var m = document.querySelector('meta[name="app-build"]'); return m ? (m.getAttribute('content') || '') : ''; }
  function online() { try { return navigator.onLine !== false; } catch (e) { return true; } }

  var META_RE = /<meta[^>]+name=["']app-build["'][^>]*content=["']([^"']+)["']/i;
  function pick(html) { var m = html ? html.match(META_RE) : null; return m ? m[1] : ''; }
  function probeUrl() {
    var url = location.origin + location.pathname + location.search;
    return url + (url.indexOf('?') < 0 ? '?' : '&') + 'bw=' + Date.now();
  }

  /* ٢ يناير ٢٠٢٧ (عيب مقيس: كل تحميل كان بينزّل صفحة index كاملة — ٨٣ ك.ب خام —
     علشان يقارن سطر البيلد بس). بقى بيقرا أول كام كيلو من الرد من غير ما يكمّل
     التنزيل، وبيقفل الاتصال أول ما يلاقي <meta name="app-build">. */
  function probe() {
    return fetch(probeUrl(), { cache: 'no-store', credentials: 'same-origin', headers: { 'X-Build-Check': '1' } })
      .then(function (r) {
        if (!r || !r.ok) return { build: '', html: '' };
        if (!r.body || !r.body.getReader || typeof TextDecoder === 'undefined') {
          return r.text().then(function (t) { return { build: pick(t), html: '' }; });
        }
        var rd = r.body.getReader(), dec = new TextDecoder('utf-8'), acc = '';
        function pump() {
          return rd.read().then(function (ch) {
            if (ch.done) return { build: pick(acc), html: '' };
            acc += dec.decode(ch.value, { stream: true });
            var b = pick(acc);
            if (b || acc.length > 24576) { try { rd.cancel(); } catch (e) { } return { build: b, html: '' }; }
            return pump();
          });
        }
        return pump();
      })
      .catch(function () { return { build: '', html: '' }; });
  }

  /* الصفحة كاملة — بتتنزّل بس لما يكون فيه بيلد أحدث فعلًا (علشان تتكتب في كاش العامل) */
  function fullPage() {
    return fetch(probeUrl(), { cache: 'no-store', credentials: 'same-origin', headers: { 'X-Build-Check': '1' } })
      .then(function (r) { return (r && r.ok) ? r.text() : ''; })
      .catch(function () { return ''; });
  }

  /* الكاش اللي العامل بيخدم منه: بنكتب فيه الـHTML الجديد تحت نفس المفاتيح اللي بيدوّر بيها.
     بنلمس بس الكاشات اللي فيها صفحة البيت/التطبيق بالفعل — مش بننشئ كاش جديد ولا بنمسح حاجة. */
  function repair(html) {
    if (!window.caches || !caches.keys) return Promise.resolve(false);
    var dirUrl = new URL('./', location.href).href;
    var body = function () { return new Response(html, { status: 200, statusText: 'OK', headers: { 'Content-Type': 'text/html; charset=utf-8' } }); };
    return caches.keys().then(function (names) {
      return Promise.all(names.map(function (n) {
        return caches.open(n).then(function (c) {
          return Promise.all([
            c.match('index.html', { ignoreSearch: true }),
            c.match(dirUrl, { ignoreSearch: true }),
            c.match(location.pathname, { ignoreSearch: true })
          ]).then(function (hits) {
            if (!hits[0] && !hits[1] && !hits[2]) return false;
            var jobs = [];
            if (hits[0]) jobs.push(c.put('index.html', body()));
            if (hits[1]) jobs.push(c.put(dirUrl, body()));
            if (hits[2]) jobs.push(c.put(location.pathname, body()));
            return Promise.all(jobs.map(function (p) { return p.catch(function () { }); })).then(function () { return true; });
          });
        }).catch(function () { return false; });
      }));
    }).then(function (rs) { return rs.some(Boolean); }).catch(function () { return false; });
  }

  /* الكاش بقى فيه البيلد الجديد فعلًا؟ (بنقرا نفس المفاتيح اللي العامل بيخدم منها) */
  function shellHas(build) {
    if (!window.caches || !caches.keys) return Promise.resolve(true);
    var dirUrl = new URL('./', location.href).href;
    return caches.keys().then(function (names) {
      return Promise.all(names.map(function (n) {
        return caches.open(n).then(function (c) {
          return Promise.all([
            c.match('index.html', { ignoreSearch: true }),
            c.match(dirUrl, { ignoreSearch: true }),
            c.match(location.pathname, { ignoreSearch: true })
          ]).then(function (hits) {
            var real = hits.filter(Boolean);
            if (!real.length) return null;
            return real[0].text().then(function (t) {
              var m = t.match(/<meta[^>]+name=["']app-build["'][^>]*content=["']([^"']+)["']/i);
              return m ? (m[1] === build) : null;
            });
          });
        }).catch(function () { return null; });
      })).then(function (rs) {
        var real = rs.filter(function (x) { return x !== null; });
        return real.length ? real.every(Boolean) : true;
      });
    }).catch(function () { return true; });
  }

  function swUpdate() {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.update) r.update().catch(function () { }); }).catch(function () { });
      }
    } catch (e) { }
  }

  function rlState() { try { return JSON.parse(sessionStorage.getItem(RL_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function rlSet(o) { try { sessionStorage.setItem(RL_KEY, JSON.stringify(o)); } catch (e) { } }
  function rlClear() { try { sessionStorage.removeItem(RL_KEY); } catch (e) { } }

  function reloadOnce(build) {
    var st = rlState();
    var n = (st.build === build ? (+st.n || 0) : 0);
    if (n >= MAX_RELOADS) return false;
    rlSet({ n: n + 1, build: build });
    location.reload();
    return true;
  }

  function tick() {
    if (busy) return;
    if (!online()) return;
    var cur = pageBuild();
    if (!cur) return;
    busy = true;
    probe().then(function (res) {
      if (!res.build || res.build === cur) {
        /* إحنا على آخر بيلد — بنصفّر عدّاد الـreload */
        var st = rlState();
        if (st && st.n) rlClear();
        busy = false;
        return;
      }
      /* فيه بيلد أحدث على السيرفر */
      swUpdate();
      return fullPage().then(repair).then(function () { return shellHas(res.build); }).then(function (ok) {
        if (ok) { if (!reloadOnce(res.build)) busy = false; return; }
        /* لسه الكاش مش فيه الجديد — محاولة تانية بعد شوية، من غير أي reload */
        busy = false;
      });
    }).catch(function () { busy = false; });
  }

  function schedule() {
    var d = DELAYS[Math.min(step, DELAYS.length - 1)];
    step++;
    timer = setTimeout(function () { tick(); schedule(); }, d);
  }

  /* العامل أخد التحكم (تحديث نزل): نفحص على طول بدل ما نستنى الدورة الجاية */
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.addEventListener) {
      navigator.serviceWorker.addEventListener('controllerchange', function () { step = 0; tick(); });
    }
  } catch (e) { }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { step = 0; tick(); }
  });
  try { addEventListener('online', function () { step = 0; tick(); }); } catch (e) { }

  if (document.readyState === 'complete') schedule();
  else addEventListener('load', schedule);
})();
