/* مزامنة حزم المحتوى (١٧ ديسمبر ٢٠٢٦ — أوفلاين كامل):
   التطبيق بينزّل حزم الداتا مرة واحدة (gzip) ويقرا منها بعد كده من غير أي طلب شبكة.
   الحزم بيبنيها tools/mkbundles.mjs وقت البيلد، وmanifest.json صغير بيتقرا الأول.
   كل حزمة بتتخزن في كاش دائم (ch-bundles) — يعني صفر تنزيل متكرر عند كل فتحة. */
(function () {
  var MAN = 'data/bundle/manifest.json';
  var KEY = 'chapter-bundles.v2';      /* v2: أنواع الحزم الجديدة (ملخصات · خلفيات · دفاعيات الإصحاح · الموسوعة) */
  var BUILT = 'chapter-content.v1';    /* بصمة محتوى books.json: لما تتغيّر بنمسح كاش الملفات المفردة مرة واحدة */
  var CACHE = 'ch-bundles';
  var DATA_CACHE = 'ekhah-data';
  /* الحزم الصغيرة بتتنزّل تلقائي على أي شبكة؛ الكبيرة على Wi-Fi أو بزرار «نزّل كل المحتوى» */
  var AUTO = { apolo: 1, meta: 1, chmeta: 1, apbook: 1, apolo2: 1 };
  var MEM_MAX = 3;                     /* أقصى عدد حزم مفكوكة في الذاكرة (حماية من نفاد الذاكرة على الموبايل) */
  var mem = {}, memOrder = [], MANIFEST = null, running = false, queue = null;

  function st() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function num(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function isWifi() {
    var c = navigator.connection || null;
    if (!c || !c.type) return true;   /* متصفح مكتبي أو مش بيبلّغ عن نوع الشبكة: نعتبره Wi-Fi */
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
  /* تنزيل حزمة واحدة (أو قراءتها من الكاش الدائم) وفكّها */
  function getJson(url) {
    if (!window.caches) return fetch(url).then(decompress);
    return caches.open(CACHE).then(function (c) {
      return c.match(url).then(function (hit) {
        if (hit) return decompress(hit.clone());
        return fetch(url).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          try { c.put(url, r.clone()).catch(function () { }); } catch (e) { }
          return decompress(r);
        });
      });
    });
  }
  function manifest() {
    if (MANIFEST) return Promise.resolve(MANIFEST);
    function fromCache() {
      if (!window.caches) return Promise.resolve(null);
      return caches.open(CACHE).then(function (c) { return c.match(MAN); })
        .then(function (h) { return h ? h.json() : null; }).catch(function () { return null; });
    }
    if (navigator.onLine === false) return fromCache().then(function (k) { MANIFEST = k; return k; });
    return fetch(MAN, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('man');
      return r.json().then(function (j) {
        try { if (window.caches) caches.open(CACHE).then(function (c) { c.put(MAN, new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } })).catch(function () { }); }); } catch (e) { }
        MANIFEST = j; return j;
      });
    }).catch(function () { return fromCache().then(function (k) { MANIFEST = k; return k; }); });
  }
  function find(m, kind, id) {
    if (!m || !m.bundles) return null;
    for (var i = 0; i < m.bundles.length; i++) {
      var b = m.bundles[i];
      if (b.kind === kind && (b.books || []).indexOf(id) >= 0) return b;
    }
    return null;
  }
  /* قراءة من الحزمة لو متخزنة بس — من غير أي طلب شبكة (مسار الفتح السريع) */
  function peek(kind, id) {
    return manifest().then(function (m) {
      var b = find(m, kind, id);
      if (!b) return null;
      if (mem[b.id]) return mem[b.id][id] || null;
      if (!window.caches) return null;
      var u = 'data/bundle/' + b.id + '.json.gz';
      return caches.open(CACHE).then(function (c) {
        return c.match(u).then(function (hit) {
          if (!hit) return null;
          return getJson(u).then(function (j) { keep(b.id, j); return j[id] || null; });
        });
      }).catch(function () { return null; });
    }).catch(function () { return null; });
  }
  /* قراءة من الحزمة، ولو مش موجودة بننزّلها الأول */
  function get(kind, id) {
    return peek(kind, id).then(function (v) {
      if (v) return v;
      return manifest().then(function (m) {
        var b = find(m, kind, id);
        if (!b) return null;
        return getJson('data/bundle/' + b.id + '.json.gz').then(function (j) { keep(b.id, j); return j[id] || null; })
          .catch(function () { return null; });
      });
    });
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
    var cls = 'syncbar on' + (done >= total ? ' ok' : '');
    if (e.className !== cls) e.className = cls;
    var t = e.querySelector('.sbtxt');
    if (t && t.textContent !== label) t.textContent = label;
    var b = e.querySelector('.sbbar i');
    var w = total ? Math.round(done / total * 100) + '%' : '0%';
    if (b && b.style.width !== w) b.style.width = w;
    if (done >= total) setTimeout(function () { e.className = 'syncbar'; }, 2500);
  }
  /* تنزيل قائمة حزم بالترتيب: فشل حزمة مايوقفش الباقي، وبتتجرّب تاني في الفتحة الجاية */
  function download(list, label) {
    var done = 0, total = list.length, failed = 0;
    paint(0, total, label + ' ' + num(0) + ' من ' + num(total));
    return list.reduce(function (p, b) {
      return p.then(function () {
        if (navigator.onLine === false) return;
        return getJson('data/bundle/' + b.id + '.json.gz').then(function () {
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
  function missing(m, s) {
    var have = {}; (s.ids || []).forEach(function (i) { have[i] = 1; });
    return (m.bundles || []).filter(function (b) { return !have[b.id]; });
  }
  /* المزامنة: الصغيرة تلقائي على أي شبكة · الباقي على Wi-Fi · أو بزرار «نزّل كل المحتوى» */
  function sync(opts) {
    if (running) return queue;
    if (navigator.onLine === false) return Promise.resolve();   /* أوفلاين: صفر طلبات */
    return manifest().then(function (m) {
      if (!m || !m.bundles || !m.bundles.length) return;
      var s = st();
      if (s.version !== m.version) { s = { version: m.version, ids: [] }; save(s); }
      var wifi = isWifi(), list = [];
      missing(m, s).forEach(function (b) {
        if (opts && opts.all) { list.push(b); return; }
        if (AUTO[b.kind]) { list.push(b); return; }
        if (wifi) list.push(b);
      });
      if (!list.length) { offerButton(m, s); return; }
      running = true;
      queue = download(list, 'بينزّل المحتوى…').then(function () {
        running = false;
        offerButton(m, st());
      });
      return queue;
    }).catch(function () { running = false; });
  }
  /* سطر أوفلاين واضح في وش الصفحة (قرار ١٧ ديسمبر ٢٠٢٦): المستخدم لازم يشوف إن التطبيق
     محتاج ينزّل المحتوى مرة واحدة، مش أيقونة صغيرة في الركن. بيختفي أول ما التنزيل يخلص. */
  function offerButton(m, s) {
    var rest = missing(m, s);
    var bar = document.getElementById('offlinebar');
    if (!rest.length) { if (bar) bar.remove(); return; }
    var mb = Math.max(1, Math.round(rest.reduce(function (a, b) { return a + (b.gz || b.bytes); }, 0) / 1048576));
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'offlinebar';
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:sticky;top:0;z-index:9997;background:#0f766e;color:#fff;padding:10px 12px;display:flex;gap:10px;align-items:center;font-family:inherit;font-size:14px;line-height:1.55;box-shadow:0 4px 14px rgba(0,0,0,.16)';
      bar.innerHTML = '<span style="flex:1">التطبيق محتاج ينزّل المحتوى مرة واحدة عشان يشتغل من غير نت.</span>';
      var b = document.createElement('button');
      b.id = 'syncoffer';
      b.style.cssText = 'font-family:inherit;font-weight:700;padding:9px 14px;border:0;border-radius:10px;background:#fff;color:#0f766e;white-space:nowrap';
      b.addEventListener('click', function () {
        b.disabled = true; b.textContent = 'بينزّل…';
        sync({ all: true }).then(function () { if (!missing(m, st()).length) bar.remove(); else { b.disabled = false; offerButton(m, st()); } });
      });
      bar.appendChild(b);
      try { document.body.insertBefore(bar, document.body.firstChild); } catch (e) { document.body.appendChild(bar); }
    }
    var btn = bar.querySelector('button');
    btn.textContent = 'نزّل كل المحتوى (' + num(mb) + ' ميجا)';
    btn.disabled = false;
  }
  /* ضمان حزمة مجموعة سفر قبل القراءة (Wi-Fi بس — على الموبايل بنستنى الزرار) */
  function ensure(kind, id) {
    return manifest().then(function (m) {
      var b = find(m, kind, id);
      if (!b) return null;
      if (mem[b.id]) return true;
      var u = 'data/bundle/' + b.id + '.json.gz';
      return caches.open(CACHE).then(function (c) {
        return c.match(u).then(function (hit) {
          if (hit) return true;
          if (!isWifi() || navigator.onLine === false) return false;
          return download([b], 'بينزّل مجموعة السفر…').then(function () { offerButton(m, st()); return true; });
        });
      });
    }).catch(function () { return null; });
  }
  /* بوابة المحتوى: لو books.json build اتغيّر، كاش الملفات المفردة بيتمسح مرة واحدة
     (الحزم ليها بصمة نسختها، فمش بتتنزّل تاني لو المحتوى زي ما هو) */
  function contentGate() {
    try {
      return fetch('books.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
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
  window.CH_BUNDLE = { get: get, peek: peek, sync: sync, manifest: manifest, ensure: ensure };
  function start() {
    if (navigator.onLine === false) { offerButton0(); return; }
    contentGate().then(function () { sync(); });
  }
  /* أوفلاين من أول فتحة: الزرار بيظهر من الكاش من غير أي طلب */
  function offerButton0() { manifest().then(function (m) { if (m) offerButton(m, st()); }).catch(function () { }); }
  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(start, 1200);
  else document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 1200); });
})();
