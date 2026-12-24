/* كل القديسين — بحث قسم «الكتاب المقدس»
   بيدوّر في الـ٢٤٢٥ شخصية بتوع القسم (bc-index.json). السنكسار له صندوقه
   الخاص في تبويبه، فالصندوق ده بيظهر في bc-mode بس.

   مهم: الفلترة على الداتا نفسها قبل الرسم، مش على الكروت المرسومة،
   عشان الشبكة بترسم ١٢٠ كارت للصفحة بس.

   التطبيع العربي قبل المقارنة: تشكيل · تطويل · أ إ آ ا · ى ي · ة ه · ؤ و · ئ ي · «ال» البداية.
   كل الستايل في search.css، ومفيش أي لمس لملف مشترك. */
(function () {
  'use strict';

  var CHUNK = 90;
  var bar, inp, clr, panel, meta, grid, more, emptyEl;
  var DATA = null, LOAD = null, RES = [], SHOWN = 0, TM = 0, active = false, last = '';

  /* ---------- تطبيع عربي ---------- */
  var DIA = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  var PUNCT = /[\u060C\u061B\u061F\u066B\u066C\u00AB\u00BB«»"'`()\[\]{}.,:;!?·•\-\u2013\u2014_\/\\|@#$%^&*+=~<>]/g;
  function norm(s) {
    s = String(s == null ? '' : s).replace(DIA, '');
    s = s.replace(/[أإآٱٲٳ]/g, 'ا');
    s = s.replace(/[ىيئ]/g, 'ي');
    s = s.replace(/[ؤ]/g, 'و');
    s = s.replace(/[ة]/g, 'ه');
    s = s.replace(/[ک]/g, 'ك').replace(/[ی]/g, 'ي');
    /* الحرف المضعّف بيتقلّم لواحد: «شموئيل» ← شمو+ي+يل = «شموييل» = «شمويل»،
       و«داوود» = «داود». نفس القاعدة على المكتوب والمفهرس. */
    s = s.replace(/([\u0621-\u064A])\1+/g, '$1');
    s = s.replace(PUNCT, ' ').replace(/[^\u0600-\u06FF\w\s]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }
  /* «ال» البداية بتتشال من الكلمتين (المكتوب والمفهرس) بنفس القاعدة،
     فـ«القديس» و«قديس» و«اغسطينوس» و«أغسطينوس» بيقابلوا بعض. */
  function stripAl(s) {
    var w = s.split(' '), o = [], i, x;
    for (i = 0; i < w.length; i++) {
      x = w[i];
      if (x.length > 3 && x.slice(0, 2) === 'ال') x = x.slice(2);
      o.push(x);
    }
    return o.join(' ');
  }
  function key(s) { return stripAl(norm(s)); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function initial(n) {
    var m = String(n || '').match(/[\u0621-\u064A]/);
    return m ? m[0] : (String(n || '؟').charAt(0) || '؟');
  }

  /* ---------- بناء الفهرس ---------- */
  function row(o) {
    o.kn = key(o.n);
    o.kc = o.kn.replace(/\s+/g, '');
    o.kk = key(o.cat || '');
    o.ke = key(o.epi || '');
    o.hay = o.kn + ' ' + o.kk + ' ' + o.ke;
    return o;
  }
  function build(bc) {
    var out = [], i, x;
    var A = (bc && bc.items) || [];
    for (i = 0; i < A.length; i++) {
      x = A[i];
      if (!x || !x.n) continue;
      out.push(row({ n: x.n, cat: x.k2 || '', epi: x.e || '', sub: x.k2 || '',
        href: '#/b/c/' + encodeURIComponent(x.k) }));
    }
    return out;
  }
  function load() {
    if (LOAD) return LOAD;
    LOAD = fetch('bc-index.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (j) { DATA = build(j); return DATA; });
    return LOAD;
  }

  /* ---------- المطابقة والترتيب ---------- */
  function rank(it, qn, qc, toks, single) {
    if (!qn) return -1;
    if (it.kn === qn) return 0;                                  /* الاسم زي ما هو */
    if (it.kn.indexOf(qn) === 0) return 1;                       /* الاسم يبدأ بالكلمة */
    if (it.kn.indexOf(' ' + qn) >= 0) return 2;                  /* كلمة جوه الاسم تبدأ بيها */
    if (it.kn.indexOf(qn) > 0) return 3;                         /* جوه الاسم */
    if (single) return -1;                                       /* حرف واحد: الاسم بس، بلا تصنيف */
    if (qc.length >= 3 && it.kc.indexOf(qc) >= 0) return 4;      /* الاسم من غير مسافات */
    if (it.kk.indexOf(qn) >= 0 || it.ke.indexOf(qn) >= 0) return 5;  /* التصنيف أو اللقب */
    if (toks.length > 1) {
      for (var i = 0; i < toks.length; i++) if (it.hay.indexOf(toks[i]) < 0) return -1;
      return 6;                                                  /* كل الكلمات موجودة */
    }
    return -1;
  }

  function run() {
    var raw = inp.value.trim();
    if (!raw) { close(true); return; }
    open();
    last = raw;
    if (!DATA) {
      meta.innerHTML = 'جارٍ البحث…';
      grid.innerHTML = ''; more.hidden = true; emptyEl.hidden = true;
      load().then(function () { if (inp.value.trim() === raw) run(); });
      return;
    }
    var qn = key(raw), qc = qn.replace(/\s+/g, '');
    var toks = qn ? qn.split(' ') : [], single = qn.length <= 1;
    var out = [], i, it, r;
    for (i = 0; i < DATA.length; i++) {
      it = DATA[i];
      r = rank(it, qn, qc, toks, single);
      if (r >= 0) { it._r = r; out.push(it); }
    }
    out.sort(function (a, b) {
      if (a._r !== b._r) return a._r - b._r;
      var c = a.kn.localeCompare(b.kn, 'ar');
      return c || (a.n < b.n ? -1 : a.n > b.n ? 1 : 0);
    });
    RES = out; SHOWN = 0;
    meta.innerHTML = '<b>' + RES.length + '</b> نتيجة لـ«' + esc(raw) + '»';
    paint();
  }

  function card(it) {
    return '<a class="ssr-c" href="' + esc(it.href) + '">'
      + '<span class="ssr-av">' + esc(initial(it.n)) + '</span>'
      + '<span class="ssr-nm">' + esc(it.n) + '</span>'
      + '<span class="ssr-bk">' + esc(it.sub) + '</span></a>';
  }
  function paint(more2) {
    if (!more2) { grid.innerHTML = ''; SHOWN = 0; }
    var next = RES.slice(SHOWN, SHOWN + CHUNK);
    if (next.length) grid.insertAdjacentHTML('beforeend', next.map(card).join(''));
    SHOWN += next.length;
    more.hidden = SHOWN >= RES.length;
    if (!more.hidden) more.textContent = 'المزيد · ' + RES.length + ' نتيجة';
    emptyEl.hidden = RES.length > 0;
    if (!RES.length) emptyEl.innerHTML = 'مفيش نتايج لـ«' + esc(last) + '».<br>جرّب أول حرفين من الاسم، أو الحرف الأول بس، أو التصنيف.'
      + '<br><small>قديسو السنكسار لهم بحثهم في تبويب «السنكسار».</small>';
  }

  /* ---------- الفتح والقفل ---------- */
  function sections(hide) {
    ['app', 'bcsec', 'synsec'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (hide) el.setAttribute('data-ssr', '1'); else el.removeAttribute('data-ssr');
    });
  }
  function open() {
    if (active) return;
    active = true;
    panel.classList.add('on');
    sections(true);
    window.scrollTo(0, 0);
  }
  function close(clear) {
    if (clear) inp.value = '';
    syncClr();
    if (!active) return;
    active = false;
    panel.classList.remove('on');
    sections(false);
  }
  function syncClr() { clr.classList.toggle('on', !!inp.value); }

  /* ---------- التثبيت ---------- */
  function fit() {
    var b = document.getElementById('saintsbar');
    var h = b ? b.getBoundingClientRect().height : 0;
    if (h) document.documentElement.style.setProperty('--ssr-top', Math.round(h) + 'px');
  }
  function boot() {
    bar = document.getElementById('saintsSearch');
    inp = document.getElementById('ssrQ');
    panel = document.getElementById('ssrPanel');
    if (!bar || !inp || !panel) return;
    clr = document.getElementById('ssrClr');
    meta = document.getElementById('ssrMeta');
    grid = document.getElementById('ssrGrid');
    more = document.getElementById('ssrMore');
    emptyEl = document.getElementById('ssrEmpty');

    inp.addEventListener('input', function () {
      syncClr();
      clearTimeout(TM);
      TM = setTimeout(run, 90);
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(true); inp.blur(); }
      else if (e.key === 'Enter') { clearTimeout(TM); run(); }
    });
    clr.addEventListener('click', function () { close(true); inp.focus(); });
    more.addEventListener('click', function () { paint(true); });
    panel.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('.ssr-c') : null;
      if (a) close(true);
    });
    window.addEventListener('hashchange', function () { if (active) close(true); });

    fit();
    /* ارتفاع البار بيتغيّر (البكرة بتتركّب بعده، وتكبير الخط) — فنتابع المقاس نفسه */
    if (window.ResizeObserver) {
      var bb = document.getElementById('saintsbar');
      if (bb) { try { new ResizeObserver(fit).observe(bb); } catch (e) {} }
    }
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
    setTimeout(fit, 400); setTimeout(fit, 1500);

    /* تحميل مسبق هادي، عشان أول حرف يلاقي الداتا جاهزة */
    if (window.requestIdleCallback) requestIdleCallback(function () { load(); }, { timeout: 3000 });
    else setTimeout(function () { load(); }, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
