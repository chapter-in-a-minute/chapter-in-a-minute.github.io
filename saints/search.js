/* كل القديسين — فهرس واحد للكتاب المقدس والسنكسار (الموجة الخامسة، ٢٤ ديسمبر ٢٠٢٦)
   البريف (M3): اسم البحث الأول، ثم قديس اليوم، ثم مُبدّل مصدر مختصر (الكل · كتاب ·
   سنكسار · فيه المصدرين)، ثم النتايج. الإحصاءات انتقلت إلى «عن الفهرس»، والحروف
   بتتفتح عند الطلب بعدّادات و«مسح الكل»، وعلى الشاشات الواسعة الشريط بيفضل ظاهر.
   النتايج سطور: الاسم + المصدر + التذكار/السفر. الهوية الثابتة لكل صف هي مسار
   المصدر نفسه (b:<مفتاح الشخصية> أو s:<رقم السنكسار>)، فالأسماء المتشابهة
   ما تتلخبطش. الرجوع من الصفحة بيرجّع البحث والفلتر والصفوف والتركيز.

   كل الستايل في search.css، ومفيش أي لمس لملف مشترك. */
(function () {
  'use strict';

  var CHUNK = 90;
  var bar, inp, clr, panel, meta, grid, more, emptyEl, top;
  var BC = null, SYN = null, ALL = [], LOAD = null;
  var RES = [], SHOWN = 0, TM = 0, active = false, last = '';
  var ST = { q: '', f: 'all', letter: '' };
  var K_RET = 'saints.all.ret';

  /* ---------- تطبيع عربي (نفس قواعد البحث القديم) ---------- */
  var DIA = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  var PUNCT = /[\u060C\u061B\u061F\u066B\u066C\u00AB\u00BB«»"'`()\[\]{}.,:;!?·•\-\u2013\u2014_\/\\|@#$%^&*+=~<>]/g;
  function norm(s) {
    s = String(s == null ? '' : s).replace(DIA, '');
    s = s.replace(/[أإآٱٲٳ]/g, 'ا');
    s = s.replace(/[ىيئ]/g, 'ي');
    s = s.replace(/[ؤ]/g, 'و');
    s = s.replace(/[ة]/g, 'ه');
    s = s.replace(/[ک]/g, 'ك').replace(/[ی]/g, 'ي');
    s = s.replace(/([\u0621-\u064A])\1+/g, '$1');
    s = s.replace(PUNCT, ' ').replace(/[^\u0600-\u06FF\w\s]/g, ' ');
    return s.replace(/\s+/g, ' ').trim();
  }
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

  /* ---------- الحروف ---------- */
  var LETTERS = ['ا','ب','ت','ث','ج','ح','خ','د','ذ','ر','ز','س','ش','ص','ض','ط','ظ','ع','غ','ف','ق','ك','ل','م','ن','ه','و','ي'];
  function letterOf(n) {
    var s = norm(n).replace(/^ال/, '');
    var m = s.match(/[\u0621-\u064A]/);
    if (!m) return '؟';
    var c = m[0];
    if (c === 'ا' || c === 'أ' || c === 'إ' || c === 'آ') return 'ا';
    return c;
  }

  /* ---------- بناء الفهرس الموحّد ---------- */
  function load() {
    if (LOAD) return LOAD;
    LOAD = Promise.all([
      fetch((function(){var m=document.querySelector('meta[name="app-build"]');var b=m?(m.getAttribute('content')||''):'';return 'bc-index.json'+(b?('?v='+encodeURIComponent(b)):'');})(), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('syn-index.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      fetch('1-d-links2.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (j) {
      BC = j[0] || { items: [] }; SYN = j[1] || { items: [] };
      var out = [], i, x, LINK = j[2] || {}, LINKED_SYN = {};
      /* ٢٤ ديسمبر ٢٠٢٦: «فيه المصدرين» بقى على خريطة ربط منسّقة (شخص واحد بعينه)،
         مش على تطابق الاسم المجرّد — الاسم لوحده كان بيدمج أشخاص مختلفين. */
      Object.keys(LINK).forEach(function (k) {
        (LINK[k] || []).forEach(function (row) { if (row && row.i != null) LINKED_SYN[row.i] = 1; });
      });
      (BC.items || []).forEach(function (b) {
        if (!b || !b.n) return;
        out.push({
          id: 'b:' + b.k, n: b.n, src: 'b', label: 'كتاب',
          meta: b.k2 || '', both: !!LINK[b.k],
          href: '#/b/c/' + encodeURIComponent(b.k),
          kn: key(b.n), kc: key(b.n).replace(/\s+/g, ''), km: key(b.k2 || '')
        });
      });
      (SYN.items || []).forEach(function (s, idx) {
        if (!s || !s.n) return;
        var i2 = (s.i == null ? idx : s.i);
        out.push({
          id: 's:' + i2, n: s.n, src: 's', label: 'سنكسار',
          meta: (s.d && s.d.label ? s.d.label : '') + (s.k ? ' · ' + s.k : ''), both: !!LINKED_SYN[i2],
          href: '#/s/c/' + i2,
          kn: key(s.n), kc: key(s.n).replace(/\s+/g, ''), km: key((s.d && s.d.label ? s.d.label : '') + ' ' + (s.k || ''))
        });
      });
      out.forEach(function (r) { r.letter = letterOf(r.n); r.hay = r.kn + ' ' + r.km; });
      ALL = out;
      return out;
    });
    return LOAD;
  }

  /* ---------- المطابقة ---------- */
  function rank(it, qn, qc, toks, single) {
    if (!qn) return 0;
    if (it.kn === qn) return 0;
    if (it.kn.indexOf(qn) === 0) return 1;
    if (it.kn.indexOf(' ' + qn) >= 0) return 2;
    if (it.kn.indexOf(qn) > 0) return 3;
    if (single) return -1;
    if (qc.length >= 3 && it.kc.indexOf(qc) >= 0) return 4;
    if (it.km.indexOf(qn) >= 0) return 5;
    /* ٣١ ديسمبر ٢٠٢٦: الاستعلام متعدد الكلمات — كل كلمة لازم تتحقق، ومطابقة بداية الكلمة
       مقبولة كمان، عشان «حننيا عزور» أو «لامك نوح» يوصلوا لصاحبهم. */
    if (toks.length > 1) {
      var words = it.hay ? it.hay.split(' ') : [], allWord = true, allPrefix = true, i, j;
      for (i = 0; i < toks.length; i++) {
        var t = toks[i], inWord = false, inPrefix = false;
        if (!t) continue;
        if (it.hay.indexOf(t) >= 0) { inWord = true; inPrefix = true; }
        else {
          for (j = 0; j < words.length; j++) {
            var w = words[j];
            if (!w) continue;
            if (w.indexOf(t) === 0 || (t.length > 3 && t.indexOf(w) === 0)) { inPrefix = true; break; }
          }
        }
        if (!inWord) allWord = false;
        if (!inPrefix) { allPrefix = false; break; }
      }
      if (allWord) return 6;
      if (allPrefix) return 7;
      return -1;
    }
    return -1;
  }
  function passFilter(it) {
    if (ST.f === 'b') return it.src === 'b';
    if (ST.f === 's') return it.src === 's';
    if (ST.f === 'both') return it.both && it.src === 'b';
    return true;
  }

  /* ---------- عناصر الواجهة ---------- */
  function counts() {
    var c = { all: ALL.length, b: 0, s: 0, both: 0 };
    /* «فيه المصدرين» = تطبيع الاسم ثم مساواة تامة، ويتحسب مرة واحدة (صف الكتاب) */
    ALL.forEach(function (x) { if (x.src === 'b') { c.b++; if (x.both) c.both++; } else c.s++; });
    return c;
  }
  function filterBar() {
    var c = counts(), f = ST.f;
    var items = [['all', 'الكل', c.all], ['b', 'كتاب', c.b], ['s', 'سنكسار', c.s], ['both', 'فيه المصدرين', c.both]];
    return '<div class="ssr-f" role="group" aria-label="مصدر النتايج">' + items.map(function (x) {
      return '<button type="button" class="ssr-fb" data-f="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">'
        + '<span>' + x[1] + '</span><b>' + x[2] + '</b></button>';
    }).join('') + '</div>';
  }

  function paint(more2) {
    if (!more2) { grid.innerHTML = ''; SHOWN = 0; }
    var next = RES.slice(SHOWN, SHOWN + CHUNK);
    if (next.length) grid.insertAdjacentHTML('beforeend', next.map(row).join(''));
    SHOWN += next.length;
    more.hidden = SHOWN >= RES.length;
    if (!more.hidden) more.textContent = 'المزيد · ' + RES.length + ' نتيجة';
    emptyEl.hidden = RES.length > 0;
    if (!RES.length) emptyEl.innerHTML = 'مفيش نتايج لـ«' + esc(last) + '».<br>جرّب أول حرفين من الاسم، أو الحرف الأول بس، أو التذكار.'
      + '<br><small>«مسح الكل» بيرجّع الفهرس كامل.</small>';
  }
  function row(it) {
    return '<a class="ssr-r" href="' + esc(it.href) + '" data-id="' + esc(it.id) + '">'
      + '<span class="ssr-rn">' + esc(it.n) + '</span>'
      + '<span class="ssr-rs' + (it.src === 's' ? ' syn' : '') + '">' + it.label + '</span>'
      + '<span class="ssr-rm">' + esc(it.meta) + (it.both && it.src === 'b' ? ' · في السنكسار' : '') + '</span></a>';
  }

  function run() {
    var raw = inp.value.trim();
    ST.q = raw;
    if (!raw && !ST.letter) { close(); syncTop(); return; }
    open();
    last = raw;
    if (!ALL.length) {
      meta.innerHTML = 'جارٍ البحث…';
      grid.innerHTML = ''; more.hidden = true; emptyEl.hidden = true;
      load().then(function () { run(); });
      return;
    }
    var qn = key(raw), qc = qn.replace(/\s+/g, '');
    var toks = qn ? qn.split(' ') : [], single = qn.length <= 1;
    var out = [];
    for (var i = 0; i < ALL.length; i++) {
      var it = ALL[i];
      if (!passFilter(it)) continue;
      if (ST.letter && it.letter !== ST.letter) continue;
      var r = rank(it, qn, qc, toks, single);
      if (r >= 0) { it._r = r; out.push(it); }
    }
    out.sort(function (a, b) {
      if (a._r !== b._r) return a._r - b._r;
      var c = a.kn.localeCompare(b.kn, 'ar');
      return c || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
    RES = out; SHOWN = 0;
    var bits = [];
    if (raw) bits.push('<b>' + RES.length + '</b> نتيجة لـ«' + esc(raw) + '»');
    else bits.push('<b>' + RES.length + '</b> اسم');
    if (ST.letter) bits.push('حرف «' + esc(ST.letter) + '»');
    if (ST.f !== 'all') bits.push('من ' + ({ b: 'الكتاب', s: 'السنكسار', both: 'المصدرين' })[ST.f]);
    meta.innerHTML = bits.join(' · ');
    panel.querySelector('#ssrFilters').innerHTML = filterBar();
    paint();
    syncTop();
  }

  /* ---------- قديس اليوم + عن الفهرس + الحروف ---------- */
  function todayCoptic() {
    try {
      var C = window.Copt, d = new Date();
      var c = C && C.gregorianToCoptic(d.getFullYear(), d.getMonth() + 1, d.getDate());
      return c || null;
    } catch (e) { return null; }
  }
  function buildTop() {
    if (!top) return;
    var c = todayCoptic(), today = [];
    if (c) {
      today = ALL.filter(function (x) { return x.src === 's'; }).filter(function (x) {
        var s = (SYN.items || []).filter(function (y) { return 's:' + (y.i == null ? '' : y.i) === x.id; })[0];
        return s && s.d && s.d.month === c.m && s.d.day === c.d;
      });
    }
    var todayHtml = '';
    if (today.length) {
      todayHtml = '<section class="all-today" aria-labelledby="allTodayT">'
        + '<h2 id="allTodayT">قديس اليوم</h2>'
        + '<p class="all-d">' + (c ? c.d + ' ' + (window.Copt ? window.Copt.MONTHS[c.m - 1] : '') + ' ' + c.y : esc(today[0].meta.split(' · ')[0] || '')) + '</p>'
        + '<ul>' + today.slice(0, 5).map(function (x) {
          return '<li><a href="' + esc(x.href) + '">' + esc(x.n) + '</a></li>';
        }).join('') + '</ul>'
        + (today.length > 5 ? '<p class="all-more">و' + (today.length - 5) + ' غيرهم في سنكسار اليوم</p>' : '')
        + '</section>';
    }
    var cc = counts();
    var letters = {};
    ALL.forEach(function (x) { letters[x.letter] = (letters[x.letter] || 0) + 1; });
    var alpha = '<details class="all-alpha" id="allAlpha"><summary>الحروف الأبجدية'
      + '<span class="all-sum">' + (Object.keys(letters).length) + ' حرفًا</span></summary>'
      + '<div class="all-letters">' + LETTERS.filter(function (l) { return letters[l]; }).map(function (l) {
        return '<button type="button" class="all-lb" data-l="' + l + '" aria-pressed="false">' + l + '<b>' + letters[l] + '</b></button>';
      }).join('') + '</div>'
      + '<button type="button" class="all-clear" id="allClear">مسح الكل</button></details>';
    var about = '<details class="all-about" id="allAbout"><summary>عن الفهرس<span class="all-sum">الأرقام والمصادر</span></summary>'
      + '<div class="all-stats">'
      + '<span class="all-pill">' + cc.b + ' شخصية من الكتاب المقدس</span>'
      + '<span class="all-pill">' + cc.s + ' ذكرى في السنكسار</span>'
      + '<span class="all-pill">' + cc.both + ' اسمًا في المصدرين</span>'
      + '<span class="all-pill">' + ((BC && BC.meta && BC.meta.books_n) || 73) + ' سفرًا</span>'
      + '</div>'
      + '<p>سيرة كل شخصية بمراجعها: معنى الاسم، القصة، الأحداث، والدرس. والسنكسار بتذكاراته وشهوره. '
      + 'الصفوف بتظهر في مصدرها، والصف اللي صاحبه مذكور في المصدرين متعلّم «في السنكسار» — والربط ده '
      + 'بين شخص وشخص بعينه، مش بين أسماء متشابهة.</p>'
      + '<p class="all-credit">كل الشخصيات — إشراف <b>القس تاوضروس ويصا</b></p>'
      + '</details>';
    /* M7 · ٢٤ ديسمبر ٢٠٢٦: عنوان الصفحة. الرئيسية ما كانش فيها h1 خالص (الـh1 كان في
       صفحة السنة وهيرو السيرة بس). عنوان مخفي بصريًا عشان ما يتغيرش شكل الشاشة. */
    top.innerHTML = '<h1 class="all-h1">كل الشخصيات</h1>' + todayHtml + about + alpha;
    /* على الشاشات الواسعة الشريط بيفضل مفتوح (البريف: الشريط الكامل ظاهر لما يوسع) */
    try {
      if (window.matchMedia('(min-width:1024px)').matches) {
        ['allAlpha', 'allAbout'].forEach(function (id) { var d = top.querySelector('#' + id); if (d) d.open = true; });
      }
    } catch (e) { }
    var clr = top.querySelector('#allClear');
    if (clr) clr.addEventListener('click', function () {
      ST = { q: '', f: 'all', letter: '' }; inp.value = ''; syncClr();
      Array.prototype.forEach.call(top.querySelectorAll('.all-lb'), function (b) { b.setAttribute('aria-pressed', 'false'); });
      close(); syncTop();
    });
    Array.prototype.forEach.call(top.querySelectorAll('.all-lb'), function (b) {
      b.addEventListener('click', function () {
        var l = b.getAttribute('data-l');
        ST.letter = (ST.letter === l) ? '' : l;
        Array.prototype.forEach.call(top.querySelectorAll('.all-lb'), function (x) {
          x.setAttribute('aria-pressed', x === b && ST.letter ? 'true' : 'false');
        });
        run();
      });
    });
  }
  function syncTop() {
    document.body.classList.toggle('all-searching', active);
    document.body.classList.toggle('all-home', isHome());
  }
  function isHome() {
    var h = location.hash || '';
    return !h || h === '#/' || h === '#/b/' || h === '#/b' || h === '#/s/' || h === '#/s';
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
    syncTop();
  }
  function close() {
    if (!active) { syncTop(); return; }
    active = false;
    panel.classList.remove('on');
    sections(false);
    syncTop();
  }
  function syncClr() { if (clr) clr.classList.toggle('on', !!inp.value); }

  function saveRet() {
    try { sessionStorage.setItem(K_RET, JSON.stringify({ q: inp.value, f: ST.f, letter: ST.letter })); } catch (e) { }
  }
  function restoreRet() {
    var r = null;
    try { r = JSON.parse(sessionStorage.getItem(K_RET) || 'null'); } catch (e) { }
    if (!r) return false;
    try { sessionStorage.removeItem(K_RET); } catch (e) { }
    if (!r.q && !r.letter) return false;
    inp.value = r.q || ''; ST.f = r.f || 'all'; ST.letter = r.letter || '';
    syncClr(); run();
    try { inp.focus({ preventScroll: true }); } catch (e) { }
    return true;
  }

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
    top = document.getElementById('allTop');
    if (!bar || !inp || !panel) return;
    clr = document.getElementById('ssrClr');
    meta = document.getElementById('ssrMeta');
    grid = document.getElementById('ssrGrid');
    more = document.getElementById('ssrMore');
    emptyEl = document.getElementById('ssrEmpty');
    if (!panel.querySelector('#ssrFilters')) {
      var fdiv = document.createElement('div');
      fdiv.id = 'ssrFilters';
      panel.insertBefore(fdiv, panel.firstChild);
    }

    inp.addEventListener('input', function () {
      syncClr();
      clearTimeout(TM);
      TM = setTimeout(run, 90);
    });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { close(); inp.blur(); }
      else if (e.key === 'Enter') { clearTimeout(TM); run(); }
    });
    clr.addEventListener('click', function () {
      inp.value = ''; ST.q = ''; ST.letter = '';
      Array.prototype.forEach.call(document.querySelectorAll('.all-lb'), function (b) { b.setAttribute('aria-pressed', 'false'); });
      close(); syncClr(); syncTop(); inp.focus();
    });
    more.addEventListener('click', function () { paint(true); });
    panel.addEventListener('click', function (e) {
      var fb = e.target && e.target.closest ? e.target.closest('.ssr-fb') : null;
      if (fb) {
        ST.f = fb.getAttribute('data-f');
        run();
        return;
      }
      var a = e.target && e.target.closest ? e.target.closest('.ssr-r') : null;
      if (a) saveRet();
    });
    window.addEventListener('hashchange', function () {
      if (isHome()) { if (!restoreRet()) { close(); syncTop(); } }
      else { close(); syncTop(); }
    });

    fit();
    if (window.ResizeObserver) {
      var bb = document.getElementById('saintsbar');
      if (bb) { try { new ResizeObserver(fit).observe(bb); } catch (e) { } }
    }
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 250); });
    setTimeout(fit, 400); setTimeout(fit, 1500);

    load().then(function () { buildTop(); syncTop(); if (isHome()) restoreRet(); });
    syncTop();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
