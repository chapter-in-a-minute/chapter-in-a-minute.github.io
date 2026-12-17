/* مزامنة حزم الداتا (طلب أبونا ١٧ ديسمبر ٢٠٢٦): التطبيق ينزّل كل الداتا مرة واحدة في الخلفية
   بدل سفر بسفر عند الفتح. الحزم يبنيها tools/mkbundles.mjs وقت البيلد، وmanifest.json صغير بيتقرا الأول. */
(function () {
  var MAN = 'data/bundle/manifest.json';
  var KEY = 'chapter-bundles.v1';
  var mem = {}, man = null, running = false, queue = null;
  function st() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  /* الحزم مضغوطة gzip؛ بنفكّها في المتصفح بـ DecompressionStream.
     لو المتصفح مش داعمها، المزامنة بتتوقف بهدوء والتطبيق يفضل شغال سفر بسفر زي الأول. */
  var CACHE = 'ch-bundles';
  function decompress(r) {
    if (typeof DecompressionStream !== 'function') return Promise.reject(new Error('no DecompressionStream'));
    return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
  }
  /* الحزم بتتخزن في كاش دائم (مش في الذاكرة): بعد أول مزامنة صفر طلبات شبكة
     لحزم المحتوى، والتطبيق بيفتح أوفلاين (قرار أبونا ١٧ ديسمبر ٢٠٢٦). */
  function getJson(url) {
    if (!window.caches) return fetch(url).then(decompress);
    return caches.open(CACHE).then(function (c) {
      return c.match(url).then(function (hit) {
        if (hit) return decompress(hit);
        return fetch(url).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          try { c.put(url, r.clone()).catch(function () { }); } catch (e) { }
          return decompress(r);
        });
      });
    });
  }
  function manifest() {
    if (man) return Promise.resolve(man);
    var net = fetch(MAN, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) return null;
      try { if (window.caches) caches.open(CACHE).then(function (c) { c.put(MAN, r.clone()).catch(function () { }); }); } catch (e) { }
      return r.clone().json();
    });
    return net.then(function (j) {
      if (j) { man = j; return j; }
      return caches.open(CACHE).then(function (c) { return c.match(MAN); })
        .then(function (h) { return h ? h.json() : null; })
        .then(function (k) { man = k; return k; });
    }).catch(function () {
      if (!window.caches) return null;
      return caches.open(CACHE).then(function (c) { return c.match(MAN); })
        .then(function (h) { return h ? h.json() : null; }).then(function (k) { man = k; return k; });
    });
  }
  function find(m, kind, id) {
    if (!m || !m.bundles) return null;
    for (var i = 0; i < m.bundles.length; i++) {
      var b = m.bundles[i];
      if (b.kind === kind && (b.books || []).indexOf(id) >= 0) return b;
    }
    return null;
  }
  /* قراءة عنصر من الحزمة: من الذاكرة، وإلا بنجيب الحزمة كاملة مرة واحدة */
  function get(kind, id) {
    return manifest().then(function (m) {
      var b = find(m, kind, id);
      if (!b) return null;
      if (mem[b.id]) return mem[b.id][id] || null;
      return getJson('data/bundle/' + b.id + '.json.gz').then(function (j) {
        mem[b.id] = j; return j[id] || null;
      }).catch(function () { return null; });
    });
  }
  function isWifi() {
    var c = navigator.connection || null;
    if (!c || !c.type) return true;   /* متصفح مكتبي أو متصفح مش بيبلّغ عن نوع الشبكة: نعتبره Wi-Fi */
    return c.type === 'wifi' || c.type === 'ethernet';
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
  function paint(done, total, label) {
    var e = ui();
    e.className = 'syncbar on' + (done >= total ? ' ok' : '');
    e.querySelector('.sbtxt').textContent = label;
    e.querySelector('.sbbar i').style.width = total ? Math.round(done / total * 100) + '%' : '0%';
    if (done >= total) setTimeout(function () { e.className = 'syncbar'; }, 2500);
  }
  function download(list, s, label) {
    var done = 0, total = list.length;
    paint(0, total, label + ' ٠ من ' + total);
    return list.reduce(function (p, b) {
      return p.then(function () {
        return getJson('data/bundle/' + b.id + '.json.gz').then(function () {
          s.ids.push(b.id); save(s); done++;
          paint(done, total, label + ' ' + done + ' من ' + total);
        });
      });
    }, Promise.resolve()).catch(function () { paint(0, total, 'التنزيل اتوقف — هيكمّل المرة الجاية'); });
  }
  /* المزامنة: الدفاعيات والمقدمة تلقائي على أي شبكة · التفسير على Wi-Fi أو بزرار */
  function sync(opts) {
    if (running) return queue;
    return manifest().then(function (m) {
      if (!m || !m.bundles || !m.bundles.length) return;
      var s = st();
      if (s.version !== m.version) { s = { version: m.version, ids: [] }; save(s); }
      var have = {}; (s.ids || []).forEach(function (i) { have[i] = 1; });
      var auto = [], wifi = isWifi();
      m.bundles.forEach(function (b) {
        if (have[b.id]) return;
        if ((b.kind === 'tafsir' || b.kind === 'chapters') && !wifi && !(opts && opts.tafsir)) return;
        auto.push(b);
      });
      if (!auto.length) { if (!(opts && opts.tafsir)) offerButton(m, s, wifi); return; }
      running = true;
      queue = download(auto, s, 'بينزّل…').then(function () { running = false; offerButton(m, s, isWifi()); });
      return queue;
    }).catch(function () { running = false; });
  }
  /* زرار «نزّل التفسير كامل» على الداتا */
  function offerButton(m, s, wifi) {
    var have = {}; (s.ids || []).forEach(function (i) { have[i] = 1; });
    var rest = (m.bundles || []).filter(function (b) { return (b.kind === 'tafsir' || b.kind === 'chapters') && !have[b.id]; });
    if (!rest.length) return;
    /* الحجم اللي المستخدم بينزّله فعلًا = حجم الملف المضغوط (gz)؛ bytes هو حجم المحتوى قبل الضغط وبيبقى ~٤ أضعاف الحقيقة */
    var mb = Math.round(rest.reduce(function (a, b) { return a + (b.gz || b.bytes); }, 0) / 1048576);
    var btn = document.getElementById('syncoffer');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'syncoffer';
      btn.className = 'syncoffer';
      document.body.appendChild(btn);
      btn.addEventListener('click', function () {
        btn.disabled = true; btn.textContent = 'بينزّل التفسير…';
        sync({ tafsir: true }).then(function () { btn.remove(); });
      });
    }
    btn.textContent = 'نزّل كل المحتوى (' + mb + ' ميجا) — يشتغل أوفلاين بعدها';
    btn.disabled = false;
  }
  /* ضمان وجود حزمة نوع معيّن لسفر: بتنزّل حزمة المجموعة مرة واحدة لو مش موجودة.
     بتتنادى لما المستخدم يفتح سفر — فالمجموعة اللي بيقرأ فيها بتبقى أوفلاين. */
  function ensure(kind, id) {
    return manifest().then(function (m) {
      var b = find(m, kind, id);
      if (!b) return null;
      return caches.open(CACHE).then(function (c) {
        return c.match('data/bundle/' + b.id + '.json.gz').then(function (hit) {
          if (hit) return true;
          var s = st();
          return getJson('data/bundle/' + b.id + '.json.gz').then(function () {
            if ((s.ids || []).indexOf(b.id) < 0) { s.ids = (s.ids || []).concat([b.id]); save(s); }
            return true;
          }).catch(function () { return false; });
        });
      });
    }).catch(function () { return null; });
  }
  window.CH_BUNDLE = { get: get, sync: sync, manifest: manifest, ensure: ensure };
  /* يبدأ بعد أول رسم للشاشة، من غير ما يعطّل الفتح */
  function start() { setTimeout(function () { sync(); }, 1200); }
  if (document.readyState === 'complete' || document.readyState === 'interactive') start();
  else document.addEventListener('DOMContentLoaded', start);
})();
