/* كل القديسين — السنة الكاملة */
(function () {
  'use strict';
  var MN = ['توت','بابة','هاتور','كيهك','طوبة','أمشير','برمهات','برمودة','بشنس','بؤونة','أبيب','مسرى','نسئ'];
  var IMG = {'c014.jpg':'7-c014.jpg','c028.jpg':'8-c028.jpg','c033.jpg':'9-c033.jpg','c052.jpg':'10-c052.jpg','c057.jpg':'11-c057.jpg','c061.jpg':'12-c061.jpg','c071.jpg':'13-c071.jpg','c074.jpg':'14-c074.jpg','c322.jpg':'15-c322.jpg'};
  var LETTERS = ['ا','ب','ت','ث','ج','ح','خ','د','ذ','ر','ز','س','ش','ص','ض','ط','ظ','ع','غ','ف','ق','ك','ل','م','ن','ه','و','ي'];
  var PAGE = 60, ZOOM = [0.85, 1, 1.15, 1.3, 1.5];
  var D = { chars: [], syn: [], cards: [], charById: {}, synById: {}, parts: {}, months: {} };
  var state = { q: '', type: 'all', t: 'all', g: 'all', hd: 'all', m: 'all', sort: 'alpha', letter: '', open: false, shown: 0 };
  var root = document.documentElement, app = document.getElementById('app'), tok = 0, io = null, secObs = null;

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  var DIA = /[\u064B-\u065F\u0670\u0640]/g;
  function norm(s) {
    s = String(s || '').replace(DIA, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/[ةه]/g, 'ه').replace(/[ؤئ]/g, 'ء');
    s = s.replace(/[^\u0600-\u06FF\w\s]/g, ' ').replace(/[\d_]/g, ' ').replace(/\s+/g, ' ').trim();
    return s;
  }
  function initials(n) {
    var s = String(n || '').replace(DIA, '').replace(/[^\u0621-\u064A\s]/g, ' ').trim();
    var m = s.match(/[\u0621-\u064A]/g) || [];
    if (m.length > 2 && m[0] === '\u0627' && m[1] === '\u0644') m = m.slice(2);
    return m.slice(0, 2).join('') || (s.trim()[0] || '؟');
  }
  function dayLabel(d) { var p = String(d || '').split('-'); var m = parseInt(p[0], 10), dd = parseInt(p[1], 10); return dd + ' ' + (MN[m - 1] || ''); }
  function dayNum(d) { return parseInt(String(d).split('-')[1], 10); }
  function monNum(d) { return parseInt(String(d).split('-')[0], 10); }
  function jget(url) {
    jget.c = jget.c || {};
    if (!jget.c[url]) jget.c[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    return jget.c[url];
  }
  function getPart(p) { if (D.parts[p]) return Promise.resolve(D.parts[p]); return jget('d-c' + p + '.json').then(function (a) { D.parts[p] = a; return a; }); }
  function getMonth(m) { if (D.months[m]) return Promise.resolve(D.months[m]); return jget('d-m' + m + '.json').then(function (a) { D.months[m] = a; return a; }); }

  function getZoom() { var v = parseFloat(localStorage.getItem('saints-z')); return isFinite(v) ? v : 1; }
  function setZoom(v) { localStorage.setItem('saints-z', String(v)); root.style.setProperty('--z', v); }
  function getTheme() { return localStorage.getItem('saints-t') || ((window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'); }
  var ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></svg>';
  var ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 14.8A8.8 8.8 0 0 1 9.2 3.4 8.9 8.9 0 1 0 20.6 14.8z"/></svg>';
  function setTheme(t, save) { if (save) localStorage.setItem('saints-t', t); root.setAttribute('data-theme', t); var b = document.getElementById('thm'); if (b) { b.innerHTML = t === 'dark' ? ICON_MOON : ICON_SUN; b.setAttribute('aria-label', 'تغيير الوضع'); } }
  try { var _mq = window.matchMedia('(prefers-color-scheme: dark)');
    var _onSys = function (e) { if (!localStorage.getItem('saints-t')) setTheme(e.matches ? 'dark' : 'light'); };
    if (_mq.addEventListener) _mq.addEventListener('change', _onSys); else if (_mq.addListener) _mq.addListener(_onSys); } catch (e) {}

  /* ---------- data -> cards ---------- */
  function build() {
    var cards = [];
    D.chars.forEach(function (c) {
      D.charById[c.id] = c;
      var days = (c.days || []).slice();
      cards.push({
        key: c.id, kind: 'c', route: '#/c/' + c.id, name: c.name, aliases: c.a || [], g: c.g, t: c.t,
        era: c.e || '', days: days, img: c.img ? (c.id + '.jpg') : '', hasBible: true, hasSyn: days.length > 0, p: c.p || 1,
        search: [c.name].concat(c.a || [], [c.e || ''])
      });
    });
    D.syn.forEach(function (e) {
      D.synById[e.id] = e;
      if (e.c) return;
      cards.push({
        key: e.id, kind: 's', route: '#/s/' + e.id, name: e.n, aliases: [], g: '', t: '', era: '',
        days: [e.d], img: '', hasBible: false, hasSyn: true, k: e.k, sub: e.s || '',
        search: [e.n, e.s || '', e.k || '']
      });
    });
    cards.forEach(function (c) { c.norm = norm(c.search.join(' ')); c.letter = norm(c.name)[0] || '#'; });
    D.cards = cards;
  }

  /* ---------- filtering ---------- */
  function listCards() {
    var q = norm(state.q), out = [];
    for (var i = 0; i < D.cards.length; i++) {
      var c = D.cards[i];
      if (state.type === 'bible' && !c.hasBible) continue;
      if (state.type === 'syn' && !c.hasSyn) continue;
      if (state.type === 'both' && !(c.hasBible && c.hasSyn)) continue;
      if (state.t !== 'all' && c.t !== state.t) continue;
      if (state.g !== 'all' && c.g !== state.g) continue;
      if (state.hd === 'yes' && !c.days.length) continue;
      if (state.hd === 'no' && c.days.length) continue;
      if (state.m !== 'all' && !c.days.some(function (d) { return monNum(d) === +state.m; })) continue;
      if (state.letter && c.letter !== state.letter) continue;
      if (q && c.norm.indexOf(q) < 0) continue;
      out.push(c);
    }
    if (state.sort === 'time') {
      out.sort(function (a, b) {
        var da = a.days.length ? monNum(a.days[0]) * 100 + dayNum(a.days[0]) : 9999;
        var db = b.days.length ? monNum(b.days[0]) * 100 + dayNum(b.days[0]) : 9999;
        if (da !== db) return da - db;
        return String(a.name).localeCompare(String(b.name), 'ar');
      });
    } else {
      out.sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
    }
    return out;
  }
  function hasActiveFilters() {
    return !!(state.q || state.type !== 'all' || state.t !== 'all' || state.g !== 'all' || state.hd !== 'all' || state.m !== 'all' || state.letter);
  }
  function extraCount() {
    var n = 0;
    if (state.t !== 'all') n++; if (state.g !== 'all') n++; if (state.sort !== 'alpha') n++;
    if (state.hd !== 'all') n++; if (state.m !== 'all') n++;
    return n ? n : '';
  }

  /* ---------- card html ---------- */
  function cardHtml(c) {
    var tags = '';
    if (c.hasBible) tags += '<span class="tag b">الكتاب</span>';
    if (c.hasSyn) tags += '<span class="tag s">السنكسار</span>';
    if (c.k) tags += '<span class="tag">' + esc(c.k) + '</span>';
    if (c.days.length) tags += '<span class="tag d">' + esc(dayLabel(c.days[0])) + (c.days.length > 1 ? ' +' + (c.days.length - 1) : '') + '</span>';
    var av = c.img ? '<span class="av"><img src="' + esc(IMG[c.img] || c.img) + '" alt="" loading="lazy"></span>' : '<span class="av">' + esc(initials(c.name)) + '</span>';
    return '<a class="card' + (c.hasBible ? '' : ' syn') + '" href="' + c.route + '">' + av +
      '<span class="nm">' + esc(c.name) + '</span>' +
      (c.era || c.sub ? '<span class="sub">' + esc(c.era || c.sub) + '</span>' : '') +
      '<span class="tags">' + tags + '</span></a>';
  }
  function fcardHtml(c) {
    var d = c.days.map(dayLabel).join(' · ');
    return '<a class="fcard" href="' + c.route + '">' +
      '<span class="fav">' + (c.img ? '<img src="' + esc(IMG[c.img] || c.img) + '" alt="" loading="lazy">' : esc(initials(c.name))) + '</span>' +
      '<span class="fbody"><span class="fnm">' + esc(c.name) + '</span>' +
      (d ? '<span class="fday">' + esc(d) + '</span>' : '') +
      (c.era ? '<span class="fsub">' + esc(c.era) + '</span>' : '') +
      '<span class="ftags"><span class="tag b">الكتاب</span><span class="tag s">السنكسار</span></span></span></a>';
  }

  /* ---------- index ---------- */
  function seg(k, v, label) { return '<button class="chip" type="button" data-seg="' + k + '" data-v="' + v + '" aria-pressed="' + (state[k] === v ? 'true' : 'false') + '">' + label + '</button>'; }
  function fseg(k, v, label) { return '<button class="fchip" type="button" data-seg="' + k + '" data-v="' + v + '" aria-pressed="' + (state[k] === v ? 'true' : 'false') + '">' + label + '</button>'; }
  function zoomBtns() {
    return '';
  }
  function topHtml(withSearch, fallback) {
    var previous = history.state && history.state.saintsFrom;
    var back = previous || fallback || '';
    var h = '<header class="top"><div class="wrap"><div class="row">' +
      (back ? '<a class="saints-back" href="' + esc(back) + '" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>رجوع</span></a>' : '<span class="backslot" aria-hidden="true"></span>') +
      '<span class="logo">كل الشخصيات</span><button class="tbtn" id="thm" type="button"></button></div>' +
      '<div class="tools">' + zoomBtns() + '</div>';
    if (withSearch) {
      h += '<div class="search' + (state.q ? ' has' : '') + '">' +
        '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>' +
        '<input id="q" type="search" inputmode="search" placeholder="ابحث باسم القديس أو الاسم البديل" value="' + esc(state.q) + '" aria-label="بحث">' +
        '<button class="clr" id="clr" type="button" aria-label="مسح البحث">×</button></div>';
    }
    /* ٢٥ ديسمبر ٢٠٢٦: بكرة واحدة بس — اللي في الشريط (#bawWheelRow). البكرة التانية اللي كانت بتترسم جوه المحتوى اتشالت */
    return h + '</div></header>';
  }
  function railHtml() {
    var counts = {};
    D.cards.forEach(function (c) { counts[c.letter] = (counts[c.letter] || 0) + 1; });
    var h = '<div class="rail" role="group" aria-label="حرف البداية">';
    h += '<button class="railb" type="button" data-letter="" aria-pressed="' + (!state.letter ? 'true' : 'false') + '" aria-label="كل الحروف ' + D.cards.length + '">كل الحروف<small>' + D.cards.length + '</small></button>';
    LETTERS.forEach(function (L) {
      if (!counts[L]) return; /* حرف بدون أي نتيجة ما يظهرش في الشريط */
      h += '<button class="railb" type="button" data-letter="' + L + '" aria-pressed="' + (state.letter === L ? 'true' : 'false') + '">' + L + '<small>' + counts[L] + '</small></button>';
    });
    return h + '</div>';
  }
  function monthChips() {
    var h = '<div class="frow"><span class="lbl">الشهر</span>' + fseg('m', 'all', 'الكل');
    for (var i = 1; i <= 13; i++) h += fseg('m', String(i), MN[i - 1]);
    return h + '</div>';
  }

  function viewIndex() {
    var bibleN = D.cards.filter(function (c) { return c.hasBible; }).length;
    var bothN = D.cards.filter(function (c) { return c.hasBible && c.hasSyn; }).length;
    var h = topHtml(true, '/'); /* الفهرس: زرار رجوع لبيت أبويا (جذر الموقع) */
    h += '<section class="hero"><div class="wrap"><p class="kick">السنة الكاملة</p><div class="h1y">كل الشخصيات</div>' +
      '<p>449 شخصية من الكتاب المقدس و860 ذكرى من السنكسار القبطي في فهرس واحد. التاريخ جوه الكارت، والفهرس أبجدي.</p>' +
      '<div class="stats"><span class="pill">' + D.cards.length + ' كارت</span><span class="pill">' + bibleN + ' من الكتاب</span>' +
      '<span class="pill">' + D.syn.length + ' ذكرى</span><span class="pill">366 يوم</span></div></div></section>';
    h += '<div class="wrap">';
    h += '<div class="filters" role="group" aria-label="نوع المصدر">' +
      seg('type', 'all', 'الكل') + seg('type', 'bible', 'كتاب') + seg('type', 'syn', 'سنكسار') + seg('type', 'both', 'فيه المصدرين') +
      '<button class="chip toggle" id="fopen" type="button" aria-expanded="' + (state.open ? 'true' : 'false') + '">فلاتر<span class="cnt">' + extraCount() + '</span></button></div>';
    h += '<div class="fpanel' + (state.open ? ' open' : '') + '" id="fpanel">' +
      '<div class="frow"><span class="lbl">العهد</span>' + fseg('t', 'all', 'الكل') + fseg('t', 'ot', 'قديم') + fseg('t', 'nt', 'جديد') + '</div>' +
      '<div class="frow"><span class="lbl">الجنس</span>' + fseg('g', 'all', 'الكل') + fseg('g', 'm', 'رجال') + fseg('g', 'f', 'نساء') + '</div>' +
      '<div class="frow"><span class="lbl">التاريخ</span>' + fseg('hd', 'all', 'الكل') + fseg('hd', 'yes', 'له تاريخ') + fseg('hd', 'no', 'بدون تاريخ') + '</div>' +
      monthChips() +
      '<div class="frow"><span class="lbl">الترتيب</span>' + fseg('sort', 'alpha', 'أبجدي') + fseg('sort', 'time', 'زمني') + '</div>' +
      '<div class="frow"><span class="lbl">تصفح</span><a class="fchip" href="#/months" style="text-decoration:none;display:inline-flex;align-items:center">شهور السنة ←</a></div>' +
      '</div>';
    h += railHtml();
    h += '<div id="feat"></div>';
    h += '<p class="count" id="count" role="status" aria-live="polite"></p><div class="grid" id="grid"></div><button class="more" id="more" type="button">المزيد</button>';
    h += '<footer class="f">السنة الكاملة · المحتوى من تطبيق شخصيات الكتاب المقدس ومن سنكسار طبعة المجمع المقدس 2012</footer>';
    h += '</div>';
    return h;
  }

  function paintFeatured() {
    var box = document.getElementById('feat');
    if (!box) return;
    if (hasActiveFilters()) { box.innerHTML = ''; return; }
    var both = D.cards.filter(function (c) { return c.hasBible && c.hasSyn; })
      .sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); }).slice(0, 9);
    if (!both.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="fstrip"><div class="fh"><h2>سيرة كاملة</h2><p>عندهم الكتاب والسنكسار — ' + D.cards.filter(function (c) { return c.hasBible && c.hasSyn; }).length + ' شخصية</p></div>' +
      '<div class="fgrid">' + both.map(fcardHtml).join('') + '</div></div>';
  }

  function paintList(reset) {
    var grid = document.getElementById('grid');
    if (!grid) return;
    var list = listCards();
    if (reset) { grid.innerHTML = ''; state.shown = 0; }
    var slice = list.slice(state.shown, state.shown + PAGE);
    grid.insertAdjacentHTML('beforeend', slice.map(cardHtml).join(''));
    state.shown += slice.length;
    var cnt = document.getElementById('count');
    if (cnt) cnt.textContent = list.length + ' نتيجة' + (state.q ? ' لـ«' + state.q + '»' : '');
    var more = document.getElementById('more');
    if (more) more.style.display = state.shown < list.length ? 'block' : 'none';
    var e = document.getElementById('empty');
    if (list.length === 0 && !e) {
      grid.insertAdjacentHTML('beforeend', '<div class="empty" id="empty">مفيش نتيجة بالفلتر ده. جرّب كلمة تانية أو ارجع لـ«الكل».</div>');
    } else if (list.length && e) { e.remove(); }
    paintFeatured();
  }

  /* ---------- month index ---------- */
  function viewMonths() {
    var h = topHtml(false, '#/') + '<div class="wrap">';
    h += '<section class="sec"><h2>شهور السنة القبطية</h2><p class="note">المدخل الثانوي: تتصفح بالشهر واليوم، أو تدور بالاسم من الفهرس الأبجدي.</p><div class="dl">';
    for (var i = 1; i <= 13; i++) {
      var n = D.syn.filter(function (e) { return monNum(e.d) === i; }).length;
      h += '<a class="dlrow" href="#/m/' + i + '"><span class="n">' + MN[i - 1] + '</span><span class="k">' + n + ' ذكرى</span></a>';
    }
    h += '</div></section></div>';
    return h;
  }

  function viewMonth(m) {
    var h = topHtml(false, '#/months') + '<div class="wrap">';
    h += '<section class="sec"><h2>' + (MN[m - 1] || '') + '</h2><p class="note">كل ذكرى الشهر بالترتيب اليومي. اللي عنده سيرة في الكتاب مكتوب جنبه «سيرة كاملة».</p><div id="mbody">' + skelBody(6) + '</div></section></div>';
    app.innerHTML = h; after();
    var my = tok;
    getMonth(m).then(function (arr) {
      if (my !== tok) return;
      var by = {};
      arr.forEach(function (e) { (by[e.dd] = by[e.dd] || []).push(e); });
      var days = Object.keys(by).map(Number).sort(function (a, b) { return a - b; });
      var out = '';
      days.forEach(function (dd) {
        out += '<div class="daygroup"><div class="dayh"><b>' + dd + ' ' + MN[m - 1] + '</b><span>' + by[dd].length + ' ذكرى</span></div><div class="dl">';
        by[dd].forEach(function (e) {
          var lk = e.char || (D.synById[e.id] && D.synById[e.id].c) || '';
          var target = lk ? '#/c/' + lk + '/syn' : '#/s/' + e.id;
          out += '<a class="dlrow" href="' + target + '"><span class="n">' + esc(e.name || e.title) + '</span>' +
            (lk ? '<span class="lnk">سيرة كاملة</span>' : '') + '<span class="k">' + esc(e.kind) + '</span></a>';
        });
        out += '</div></div>';
      });
      var b = document.getElementById('mbody');
      if (b) b.innerHTML = out || '<div class="empty">مفيش مداخل في الشهر ده.</div>';
    }).catch(function () { var b = document.getElementById('mbody'); if (b) b.innerHTML = '<div class="empty">تعذّر تحميل الشهر.</div>'; });
  }

  /* ---------- detail ---------- */
  function skelBody(lines) {
    var w = [92, 100, 96, 88, 100, 94, 72, 46], h = '';
    for (var i = 0; i < (lines || 8); i++) h += '<span class="skl" style="width:' + w[i % w.length] + '%"></span>';
    return '<div class="skelcard" aria-hidden="true"><span class="sklh"></span>' + h + '</div>';
  }
  function detailShell(heroHtml, tabsHtml) {
    return topHtml(false, '#/') + '<div class="wrap">' + heroHtml + (tabsHtml || '') + '<div class="secnav" id="secnav"></div><div id="body">' + skelBody(8) + '</div></div>';
  }
  function synBlock(e, full, linked) {
    var h = '<article class="synitem"><div class="synhead"><span class="daybadge">' + esc(dayLabel(e.d)) + '</span><span class="tag">' + esc(e.k) + '</span>' +
      (linked ? '<span class="tag b">ربط مؤكد بالتاريخ</span>' : '') + '<span class="ttl">' + esc(e.n || e.title) + '</span></div>';
    var ps = (full && full.paras) || [];
    ps.forEach(function (p) { h += '<p class="p">' + esc(p) + '</p>'; });
    if (!ps.length && full) h += '<p class="p">لا يوجد نص لهذه الذكرى في طبعة المجمع المقدس.</p>';
    h += '<p class="src">المصدر: سنكسار طبعة المجمع المقدس (اللجنة الطقسية، 2012)</p>';
    if (linked && e.id) h += '<p class="src"><a href="#/s/' + esc(e.id) + '">فتح صفحة الذكرى ←</a></p>';
    h += '</article>';
    return h;
  }
  function bibleBody(c) {
    var h = '';
    if (c.facts && c.facts.length) {
      h += '<section class="sec"><h2>التعريف</h2><div class="box"><dl class="kv">';
      c.facts.forEach(function (f) { h += '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; });
      h += '</dl></div></section>';
    }
    if (c.paras && c.paras.length) {
      h += '<section class="sec"><h2>القصة</h2><div class="box">' + c.paras.map(function (p) { return '<p class="p">' + esc(p) + '</p>'; }).join('') + '</div></section>';
    }
    if (c.parts && c.parts.length) {
      h += '<section class="sec"><h2>القصة مع التأمل</h2><p class="note">النص، وبعده قول آبائي أو تفسيري.</p><div class="box wv">';
      c.parts.forEach(function (grp) { grp.forEach(function (o) { h += '<p class="p' + (o.k === 'r' ? ' r' : '') + '">' + esc(o.t) + '</p>'; }); });
      h += '</div></section>';
    }
    if (c.events && c.events.length) {
      h += '<section class="sec"><h2>الرحلة</h2><p class="note">مراحل حياة القديس بالترتيب.</p><div class="box"><ol class="jr">' +
        c.events.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ol></div></section>';
    }
    if (c.kin && c.kin.length) {
      h += '<section class="sec"><h2>القرابة</h2><div class="box kinlist">' +
        c.kin.map(function (k) { return '<div class="kinrow"><b>' + esc(k.rel) + '</b><span>' + esc(k.name) + '</span> <small>' + esc(k.ref) + '</small></div>'; }).join('') + '</div></section>';
    }
    if (c.related && c.related.length) {
      var rel = c.related.map(function (id) { var x = D.charById[id]; return x ? '<a class="kinrow" style="text-decoration:none;color:inherit" href="#/c/' + id + '"><b>·</b><span>' + esc(x.name) + '</span></a>' : ''; }).join('');
      if (rel) h += '<section class="sec"><h2>شخصيات مرتبطة</h2><div class="box kinlist">' + rel + '</div></section>';
    }
    if (c.lesson) h += '<section class="sec"><h2>الدرس</h2><div class="lesson">' + esc(c.lesson) + '</div></section>';
    return h;
  }
  function viewChar(id, tab) {
    var c = D.charById[id];
    if (!c) { app.innerHTML = topHtml(false, '#/') + '<div class="empty">مفيش شخص بالرقم ده.</div>'; after(); return; }
    var hasSyn = (c.days || []).length > 0;
    if (!hasSyn) tab = 'bible';
    var hero = '<div class="ch-hero"><span class="pic">' + (c.img ? '<img src="' + esc(IMG[c.id + '.jpg'] || '') + '" alt="">' : esc(initials(c.name))) + '</span>' +
      '<div><h1>' + esc(c.name) + '</h1><div class="meta"><b>' + (c.t === 'nt' ? 'العهد الجديد' : 'العهد القديم') + '</b> · ' + esc(c.e || '') + '</div>' +
      (hasSyn ? '<div class="meta" style="margin-top:4px">في السنكسار: <b>' + c.days.map(dayLabel).join(' · ') + '</b></div>' : '') + '</div></div>';
    var tabs = '';
    if (hasSyn) {
      tabs = '<div class="tabs" role="tablist">' +
        '<button class="tab" role="tab" data-tab="bible" aria-selected="' + (tab === 'bible' ? 'true' : 'false') + '"><span class="dot"></span>في الكتاب المقدس</button>' +
        '<button class="tab" role="tab" data-tab="syn" aria-selected="' + (tab === 'syn' ? 'true' : 'false') + '"><span class="dot"></span>في السنكسار (' + c.days.length + ')</span></button></div>';
    }
    app.innerHTML = detailShell(hero, tabs); after();
    var my = tok;
    if (tab === 'syn') {
      var jobs = c.days.map(function (d) {
        var hits = D.syn.filter(function (e) { return (e.c === c.id || (e.cs && e.cs.indexOf(c.id) >= 0)) && e.d === d; });
        if (!hits.length) return Promise.resolve([]);
        return getMonth(monNum(d)).then(function (arr) {
          var by = {}; arr.forEach(function (x) { by[x.id] = x; });
          return hits.map(function (h) { var f = by[h.id] || {}; return { id: h.id, d: h.d, k: h.k, n: h.n, title: h.n, paras: f.paras || [] }; });
        }).catch(function () { return hits; });
      });
      Promise.all(jobs).then(function (groups) {
        if (my !== tok) return;
        var out = '<section class="sec"><h2>في السنكسار</h2><p class="note">ذكرى القديس بالنص كما في طبعة المجمع المقدس.</p>';
        var any = false;
        groups.forEach(function (g) { g.forEach(function (e) { any = true; out += synBlock(e, e, true); }); });
        if (!any) out += '<div class="empty">مفيش نص سنكسار مربوط بالشخص ده.</div>';
        out += '</section>';
        var b = document.getElementById('body'); if (b) b.innerHTML = out;
      });
    } else {
      getPart(c.p || 1).then(function (arr) {
        if (my !== tok) return;
        var full = null;
        for (var i = 0; i < arr.length; i++) if (arr[i].id === c.id) { full = arr[i]; break; }
        var b = document.getElementById('body');
        if (!b) return;
        b.innerHTML = full ? bibleBody(full) : '<div class="empty">تعذّر تحميل السيرة.</div>';
      }).catch(function () { var b = document.getElementById('body'); if (b) b.innerHTML = '<div class="empty">تعذّر تحميل السيرة.</div>'; });
    }
  }
  function viewEntry(id) {
    var e = D.synById[id];
    if (!e) { app.innerHTML = topHtml(false, '#/') + '<div class="empty">مفيش ذكرى بالرقم ده.</div>'; after(); return; }
    var hero = '<div class="ch-hero syn"><span class="pic">' + esc(initials(e.n)) + '</span><div><h1>' + esc(e.n) + '</h1>' +
      '<div class="meta"><b>' + esc(e.k) + '</b> · ' + esc(dayLabel(e.d)) + '</div></div></div>';
    app.innerHTML = detailShell(hero); after();
    var my = tok;
    getMonth(monNum(e.d)).then(function (arr) {
      if (my !== tok) return;
      var full = null;
      for (var i = 0; i < arr.length; i++) if (arr[i].id === e.id) { full = arr[i]; break; }
      var b = document.getElementById('body');
      if (!b) return;
      b.innerHTML = '<section class="sec"><h2>في السنكسار</h2>' + synBlock(e, full, false) + '</section>' + (e.c ? '' :
        '<section class="sec"><h2>ملاحظة</h2><div class="box"><p class="p">الذكرى دي مش مربوطة بشخصية في الكتاب المقدس. لو اتأكد الربط بعد المراجعة، هتظهر جوه كارت الشخصية بدل ما تكون كارت لوحدها.</p></div></section>');
    }).catch(function () { var b = document.getElementById('body'); if (b) b.innerHTML = '<div class="empty">تعذّر تحميل النص.</div>'; });
  }

  /* ---------- #/today: قديس النهارده ---------- */
  /* بيحوّل تاريخ الجهاز لتاريخ قبطي (0-coptic.js) ويفتح ذكرى السنكسار المطابقة.
     لو اليوم مش موجود في البيانات أو التاريخ خارج المدى → يرجّع للصفحة الرئيسية، مش شاشة فاضية. */
  var todayTries = 0;
  function todayRoute() {
    try {
      var n = new Date();
      var c = (window.Copt && Copt.gregorianToCoptic) ? Copt.gregorianToCoptic(n.getFullYear(), n.getMonth() + 1, n.getDate()) : null;
      if (c) {
        var pre = 'm' + c.m + '_' + c.d + '_';
        var list = D.syn || [];
        for (var i = 0; i < list.length; i++) {
          if (String(list[i].id || '').indexOf(pre) === 0) { location.replace('#/s/' + list[i].id); return; }
        }
        if (!list.length && todayTries++ < 40) { setTimeout(route, 250); return; }   /* البيانات لسه بتتحمّل */
      }
    } catch (e) { }
    location.replace('#/');
  }

  /* ---------- router ---------- */
  /* ٢٥ ديسمبر: الفلتر يفضل بعد reload (كان بيضيع) */
  var FK = 'saints-filter-v1';
  function persistFilter() {
    try {
      localStorage.setItem(FK, JSON.stringify({ q: state.q, type: state.type, t: state.t, g: state.g, hd: state.hd, m: state.m, sort: state.sort, letter: state.letter }));
    } catch (e) { }
  }
  function route() {
    tok++;
    persistFilter();
    var hash = location.hash || '#/';
    var p = hash.replace(/^#\/?/, '').split('/');
    document.documentElement.classList.toggle('st-home', !p[0]);
    state.shown = 0;
    if (p[0] === 'today') { todayRoute(); }
    else if (p[0] === 'c' && p[1]) { viewChar(p[1], p[2] === 'syn' ? 'syn' : 'bible'); }
    else if (p[0] === 's' && p[1]) { viewEntry(p[1]); }
    else if (p[0] === 'm' && p[1]) { viewMonth(parseInt(p[1], 10)); }
    else if (p[0] === 'months') { app.innerHTML = viewMonths(); after(); }
    else { app.innerHTML = viewIndex(); after(); paintList(true); }
    window.scrollTo(0, 0);
    setTheme(getTheme());
  }

  /* فهرس أقسام السيرة: زرار بيفتح عناوين الأقسام وينط عليها، وكل قسم بيرجع لفوق */
  function buildSecNav() {
    var nav = document.getElementById('secnav');
    if (!nav) return;
    var secs = [].slice.call(document.querySelectorAll('#body > .sec')).filter(function (s) { return s.querySelector('h2'); });
    if (secs.length < 3) { nav.innerHTML = ''; return; }
    var h = '<button class="chip secbtn" id="secbtn" type="button" aria-expanded="false" aria-controls="secpanel">أقسام السيرة<span class="cnt">' + secs.length + '</button><div class="secpanel" id="secpanel">';
    secs.forEach(function (s, i) {
      s.id = 'sec' + i;
      h += '<button class="fchip seclink" type="button" data-sec="sec' + i + '">' + esc(s.querySelector('h2').textContent) + '</button>';
    });
    nav.innerHTML = h + '</div>';
    var btn = document.getElementById('secbtn'), panel = document.getElementById('secpanel');
    if (!btn || !panel) return;
    btn.addEventListener('click', function () {
      var open = panel.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    panel.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== panel && !t.getAttribute('data-sec')) t = t.parentNode;
      if (!t || t === panel) return;
      var el = document.getElementById(t.getAttribute('data-sec'));
      panel.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    secs.forEach(function (s) {
      if (s.querySelector('.upbtn')) return;
      var u = document.createElement('button');
      u.className = 'upbtn'; u.type = 'button'; u.textContent = 'فوق ↑';
      u.setAttribute('aria-label', 'رجوع لفوق');
      u.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
      s.appendChild(u);
    });
  }

  function after() {
    setTheme(getTheme());
    var bd = document.getElementById('body');
    /* مراقب واحد بس لفهرس الأقسام: كل تنقّل جديد يقفل اللي قبله بدل ما يتراكم */
    if (secObs) { try { secObs.disconnect(); } catch (e) {} secObs = null; }
    if (bd && 'MutationObserver' in window) { secObs = new MutationObserver(function () { buildSecNav(); }); secObs.observe(bd, { childList: true }); }
    buildSecNav();
    var q = document.getElementById('q');
    if (q) {
      var tmr = null;
      q.addEventListener('input', function () {
        state.q = q.value; persistFilter();
        var s = document.querySelector('.search'); if (s) s.classList.toggle('has', !!state.q);
        clearTimeout(tmr); tmr = setTimeout(function () { paintList(true); }, 140);
      });
      var clr = document.getElementById('clr');
      if (clr) clr.addEventListener('click', function () { state.q = ''; q.value = ''; document.querySelector('.search').classList.remove('has'); paintList(true); q.focus(); });
    }
    document.querySelectorAll('[data-seg]').forEach(function (b) {
      b.addEventListener('click', function () { state[b.getAttribute('data-seg')] = b.getAttribute('data-v'); route(); });
    });
    document.querySelectorAll('[data-letter]').forEach(function (b) {
      b.addEventListener('click', function () { state.letter = b.getAttribute('data-letter'); route(); });
    });
    var fo = document.getElementById('fopen');
    if (fo) fo.addEventListener('click', function () { state.open = !state.open; route(); });
    var more = document.getElementById('more');
    if (more) more.addEventListener('click', function () { paintList(false); });
    document.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-tab'); var m = (location.hash || '').match(/^#\/c\/([^/]+)/);
        if (m) {
          history.replaceState(history.state, '', '#/c/' + m[1] + (t === 'syn' ? '/syn' : ''));
          route();
        }
      });
    });
    document.querySelectorAll('[data-z]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = +b.getAttribute('data-z'); var cur = getZoom(); var i = ZOOM.indexOf(cur); if (i < 0) i = 1;
        if (d === 0) setZoom(1); else setZoom(ZOOM[Math.max(0, Math.min(ZOOM.length - 1, i + d))]);
        var zp = document.getElementById('zp');
        if (zp) zp.textContent = Math.round(getZoom() * 100) + '%';
      });
    });
    var t = document.getElementById('thm');
    if (t) t.addEventListener('click', function () { setTheme(getTheme() === 'dark' ? 'light' : 'dark', true); });
    if (io) { io.disconnect(); io = null; }
    var sent = document.getElementById('more');
    if (sent && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) paintList(false); }); }, { rootMargin: '600px' });
      io.observe(sent);
    }
  }

  /* ---------- boot ---------- */
  (function () {
    var P = new URLSearchParams(location.search);
    if (P.get('t')) localStorage.setItem('saints-t', P.get('t'));
    if (P.get('z')) localStorage.setItem('saints-z', P.get('z'));
    if (P.get('f') === '1') state.open = true;
    ['q', 'type', 'g', 'hd', 'sort', 'letter'].forEach(function (k) { if (P.get(k)) state[k] = P.get(k); });
    if (P.get('tt')) state.t = P.get('tt');
    if (P.get('m')) state.m = P.get('m');
    /* مفيش بارامترات في الرابط؟ نرجّع آخر فلتر محفوظ */
    var hasUrl = ['q', 'type', 'g', 'hd', 'sort', 'letter', 'tt', 'm'].some(function (k) { return P.get(k); });
    if (!hasUrl) {
      try {
        var saved = JSON.parse(localStorage.getItem(FK) || 'null');
        if (saved) ['q', 'type', 't', 'g', 'hd', 'm', 'sort', 'letter'].forEach(function (k) {
          if (saved[k] != null && saved[k] !== '') state[k] = saved[k];
        });
      } catch (e) { }
    }
  })();
  setTheme(getTheme());
  root.style.setProperty('--z', getZoom());
  Promise.all([jget('d-chars.json'), jget('d-syn.json')]).then(function (res) {
    D.chars = res[0]; D.syn = res[1];
    build();
    route();
  }).catch(function () { app.innerHTML = '<div class="empty">تعذّر تحميل البيانات. جرّب تحديث الصفحة.</div>'; });
  app.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = e.target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href');
    if (link.classList.contains('saints-back')) {
      if (history.state && history.state.saintsFrom === href) {
        e.preventDefault();
        history.back();
      }
      return;
    }
    var current = location.hash || '#/';
    if (href.indexOf('#/') !== 0 || href === current) return;
    e.preventDefault();
    history.pushState({ saintsFrom: current }, '', href);
    route();
  });
  window.addEventListener('hashchange', route);
/* أبونا ٢٤ ديسمبر ٢٠٢٦: البكرة بدل أزرار + و− (بكرة مشتركة shared/ui/wheel.js) */
(function(){ if(!window.BAWWhl) return; var t=null;
  function run(){ if(t) return; t=setTimeout(function(){ t=null; BAWWhl.init(document, function(k,v){ setZoom(Math.max(0.36,Math.min(1.45, Math.round(v)/140))); var zp=document.getElementById('zp'); if(zp) zp.textContent = Math.round(getZoom()*100)+'%'; }); }, 60); }
  try{ new MutationObserver(run).observe(document.body,{childList:true,subtree:true}); }catch(e){}
  run();
})();
})();