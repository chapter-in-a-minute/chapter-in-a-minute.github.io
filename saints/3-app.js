/* كل القديسين — تجربة كيهك (عرض محلي) */
(function () {
  'use strict';
  var DATA = { chars: null, entries: null };
  var MONTH = { n: 4, name: 'كيهك', year: 1743, from: '10 ديسمبر 2026', to: '8 يناير 2027' };
  var state = { q: '', type: 'all', testament: 'all', gender: 'all', sort: 'alpha', hasdate: 'all', month: 'koiak', open: false };
  var ZOOM = [0.85, 1, 1.15, 1.3, 1.5];
  var root = document.documentElement;
  var app = document.getElementById('app');

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

/* عزل اتجاهي لأي تعبير رقمي جوه نص عربي: يمنع قلب المدى «7: 30-34» في RTL */
function isoNums(t){ return String(t).replace(/[0-9\u0660-\u0669]+(?:\s*[:\uFF1A،,؛;\-–\/]\s*[0-9\u0660-\u0669]+)*\s*[%٪]?/g, function(m){ return '\u2066' + m + '\u2069'; }); }
  var DIA = /[\u064B-\u065F\u0670\u0640]/g;
  function norm(s) {
    s = String(s || '').replace(DIA, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/[ةه]/g, 'ه').replace(/[ؤئ]/g, 'ء');
    s = s.replace(/[^\u0600-\u06FF\w\s]/g, ' ').replace(/[\d_]/g, ' ').replace(/\s+/g, ' ').trim();
    return s;
  }
  function firstLetter(n) { return (String(n || '؟').trim()[0] || '؟'); }
  function n2(x) { return String(x); }   // قرار أبونا (٤:٤٩): أرقام المراجع لاتينية — المحوّل اتلغى

  function getZoom() { var v = parseFloat(localStorage.getItem('saints-z')); return isFinite(v) ? v : 1; }
  function setZoom(v) { localStorage.setItem('saints-z', String(v)); root.style.setProperty('--z', v); }
  function getTheme() { return localStorage.getItem('saints-t') || 'light'; }
  function setTheme(t) { localStorage.setItem('saints-t', t); root.setAttribute('data-theme', t); var b = document.getElementById('thm'); if (b) { b.textContent = t === 'dark' ? '☀' : '☾'; b.setAttribute('aria-label', 'تغيير الوضع'); } }

  /* ---------- build card list ---------- */
  function buildCards() {
    var cards = [];
    DATA.chars.forEach(function (c) {
      cards.push({
        key: c.id, route: '#/c/' + c.id, name: c.name, sub: (c.testament === 'nt' ? 'العهد الجديد' : 'العهد القديم') + (c.books ? ' · ' + c.books : ''),
        img: c.img, g: c.g, testament: c.testament, hasBible: true, hasSyn: c.days.length > 0,
        days: c.days.map(function (d) { return d.day; }), kind: '', search: [c.name].concat(c.aliases || []).join(' ')
      });
    });
    DATA.entries.forEach(function (e) {
      if (e.char) return;
      cards.push({
        key: e.id, route: '#/s/' + e.id, name: e.name, sub: e.sub || e.title.replace(/\.$/, ''),
        img: '', g: e.g, testament: '', hasBible: false, hasSyn: true, days: [e.day], kind: e.kind,
        search: e.name + ' ' + e.title
      });
    });
    return cards;
  }

  function dayNum(d) { return parseInt(d.split('-')[1], 10); }
  function dayLabel(d) { return dayNum(d) + ' ' + MONTH.name; }

  /* ---------- filtering ---------- */
  function visible(cards) {
    var q = norm(state.q);
    return cards.filter(function (c) {
      if (state.type === 'bible' && !c.hasBible) return false;
      if (state.type === 'syn' && !c.hasSyn) return false;
      if (state.testament !== 'all') { if (!c.testament || c.testament !== state.testament) return false; }
      if (state.gender !== 'all') { if (c.g !== state.gender) return false; }
      if (state.hasdate === 'yes' && !c.days.length) return false;
      if (state.hasdate === 'no' && c.days.length) return false;
      if (q) { if (norm(c.search).indexOf(q) < 0 && norm(c.sub).indexOf(q) < 0) return false; }
      return true;
    }).sort(function (a, b) {
      if (state.sort === 'time') {
        var da = Math.min.apply(null, a.days.map(dayNum)), db = Math.min.apply(null, b.days.map(dayNum));
        if (da !== db) return da - db;
      }
      return String(a.name).localeCompare(String(b.name), 'ar');
    });
  }

  /* ---------- views ---------- */
  function cardHtml(c) {
    var tags = '';
    if (c.hasBible) tags += '<span class="tag b">الكتاب المقدس</span>';
    if (c.hasSyn) tags += '<span class="tag s">السنكسار</span>';
    if (c.kind) tags += '<span class="tag">' + esc(c.kind) + '</span>';
    if (c.days.length) tags += '<span class="tag">' + dayLabel(c.days[0]) + (c.days.length > 1 ? ' +' + (c.days.length - 1) : '') + '</span>';
    var av = c.img ? '<span class="av"><img src="' + esc(c.img) + '" alt="" loading="lazy"></span>'
      : '<span class="av">' + esc(firstLetter(c.name)) + '</span>';
    return '<a class="card' + (c.hasBible ? '' : ' syn') + '" href="' + c.route + '">' + av +
      '<span class="nm">' + esc(c.name) + '</span>' + (c.sub ? '<span class="sub">' + esc(c.sub) + '</span>' : '') +
      '<span class="tags">' + tags + '</span></a>';
  }

  function viewIndex() {
    var cards = buildCards();
    var list = visible(cards);
    var bibleN = cards.filter(function (c) { return c.hasBible; }).length;
    var bothN = cards.filter(function (c) { return c.hasBible && c.hasSyn; }).length;
    var h = '';
    h += '<header class="top"><div class="wrap"><div class="row">' +
      '<a class="logo" href="#/">كل القديسين</a><div class="tools">' +
      zoomBtns() + '<button class="tbtn" id="thm" type="button"></button></div></div>' +
      '<div class="search' + (state.q ? ' has' : '') + '">' +
      '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>' +
      '<input id="q" type="search" inputmode="search" placeholder="ابحث باسم القديس أو الاسم البديل" value="' + esc(state.q) + '" aria-label="بحث">' +
      '<button class="clr" id="clr" type="button" aria-label="مسح البحث">×</button></div></div></header>';

    h += '<section class="hero"><div class="wrap"><p class="kick">تجربة شهر</p><h1>' + MONTH.name + ' ' + MONTH.year + '</h1>' +
      '<p>' + MONTH.from + ' إلى ' + MONTH.to + ' · ' + DATA.entries.length + ' ذكرى في السنكسار، منهم ' + bothN + ' عندنا في الكتاب المقدس.</p>' +
      '<div class="stats"><span class="pill">' + cards.length + ' كارت</span><span class="pill">' + bibleN + ' من الكتاب</span>' +
      '<span class="pill">' + DATA.entries.length + ' ذكرى</span></div></div></section>';

    h += '<div class="wrap">';
    h += '<div class="filters" role="group" aria-label="نوع المصدر">' +
      seg('type', 'all', 'الكل') + seg('type', 'bible', 'كتاب') + seg('type', 'syn', 'سنكسار') +
      '<button class="chip toggle" id="fopen" type="button" aria-expanded="' + (state.open ? 'true' : 'false') + '">فلاتر' +
      '<span class="cnt">' + extraCount() + '</span></button></div>';
    h += '<div class="fpanel' + (state.open ? ' open' : '') + '" id="fpanel">' +
      '<div class="frow"><span class="lbl">العهد</span>' + fseg('testament', 'all', 'الكل') + fseg('testament', 'ot', 'قديم') + fseg('testament', 'nt', 'جديد') + '</div>' +
      '<div class="frow"><span class="lbl">الجنس</span>' + fseg('gender', 'all', 'الكل') + fseg('gender', 'm', 'رجال') + fseg('gender', 'f', 'نساء') + '</div>' +
      '<div class="frow"><span class="lbl">الشهر</span><button class="fchip" aria-pressed="true" type="button" data-month="koiak">' + MONTH.name + ' ' + MONTH.year + '</button></div>' +
      '<div class="frow"><span class="lbl">التاريخ</span>' + fseg('hasdate', 'all', 'الكل') + fseg('hasdate', 'yes', 'له تاريخ تذكار') + fseg('hasdate', 'no', 'بدون تاريخ') + '</div>' +
      '<div class="frow"><span class="lbl">الترتيب</span>' + fseg('sort', 'alpha', 'أبجدي') + fseg('sort', 'time', 'زمني') + '</div>' +
      '<p class="note" style="margin:0">فلتر الجنس بيخص الكروت اللي جنسها معروف من الاسم أو من الكتاب؛ الذكرى اللي مش محددة بتظهر في «الكل».</p>' +
      '</div>';
    h += '<p class="count">' + list.length + ' نتيجة' + (state.q ? ' لـ«' + esc(state.q) + '»' : '') + '</p>';
    h += list.length ? '<div class="grid">' + list.map(cardHtml).join('') + '</div>' : '<div class="empty">مفيش نتيجة بالفلتر ده. جرّب كلمة تانية أو ارجع لـ«الكل».</div>';
    h += '<footer class="f">نسخة عرض محلية لتجربة كيهك · المحتوى من تطبيق شخصيات الكتاب ومن سنكسار طبعة المجمع المقدس 2012</footer>';
    h += '</div>';
    return h;
  }
  function extraCount() { var n = 0; if (state.testament !== 'all') n++; if (state.gender !== 'all') n++; if (state.sort !== 'alpha') n++; if (state.hasdate !== 'all') n++; return n ? n : ''; }
  function seg(k, v, label) { return '<button class="chip" type="button" data-seg="' + k + '" data-v="' + v + '" aria-pressed="' + (state[k] === v ? 'true' : 'false') + '">' + label + '</button>'; }
  function fseg(k, v, label) { return '<button class="fchip" type="button" data-seg="' + k + '" data-v="' + v + '" aria-pressed="' + (state[k] === v ? 'true' : 'false') + '">' + label + '</button>'; }
  function zoomBtns() {
    return '<span class="bawwhl" role="group" aria-label="حجم الخط">' + (window.BAWWhl ? BAWWhl.html('fs', Math.round(getZoom() * 140)) : '') + '</span>';
  }

  function findChar(id) { for (var i = 0; i < DATA.chars.length; i++) if (DATA.chars[i].id === id) return DATA.chars[i]; return null; }
  function findEntry(id) { for (var i = 0; i < DATA.entries.length; i++) if (DATA.entries[i].id === id) return DATA.entries[i]; return null; }

  function headHtml(back) {
    return '<header class="top"><div class="wrap"><div class="row">' +
      '<a class="logo" href="#/">كل القديسين</a><div class="tools">' +
      zoomBtns() + '<button class="tbtn" id="thm" type="button"></button></div></div></div></header>';
  }

  function synBlock(e, linked) {
    var h = '<article class="synitem"><div class="synhead"><span class="daybadge">' + dayLabel(e.day) + '</span><span class="tag">' + esc(e.kind) + '</span>' +
      (linked ? '<span class="tag b">ربط مؤكد بالتاريخ</span>' : '') +
      '<span class="ttl">' + esc(e.title) + '</span></div>';
    (e.paras || []).forEach(function (p) { h += '<p class="p">' + esc(p) + '</p>'; });
    h += '<p class="src">المصدر: سنكسار طبعة المجمع المقدس (اللجنة الطقسية، 2012)</p></article>';
    return h;
  }

  function viewChar(id, tab) {
    var c = findChar(id);
    if (!c) return '<div class="wrap"><div class="empty">مفيش قديس بالرقم ده.</div></div>';
    var hasSyn = c.days.length > 0;
    if (!hasSyn) tab = 'bible';
    var h = headHtml(true);
    h += '<div class="wrap">';
    h += '<a class="back" href="#/">← رجوع للفهرس</a>';
    h += '<div class="ch-hero"><span class="pic">' + (c.img ? '<img src="' + esc(c.img) + '" alt="">' : esc(firstLetter(c.name))) + '</span>' +
      '<div><h1>' + esc(c.name) + '</h1><div class="meta"><b>' + (c.testament === 'nt' ? 'العهد الجديد' : 'العهد القديم') + '</b> · ' + isoNums(c.books || '') + '</div>' +
      (hasSyn ? '<div class="meta" style="margin-top:4px">ذكره في السنكسار: <b>' + c.days.map(function (d) { return dayLabel(d.day); }).join(' · ') + '</b></div>' : '') +
      '</div></div>';
    if (hasSyn) {
      h += '<div class="tabs" role="tablist">' +
        '<button class="tab" role="tab" data-tab="bible" aria-selected="' + (tab === 'bible' ? 'true' : 'false') + '"><span class="dot"></span>في الكتاب المقدس</button>' +
        '<button class="tab" role="tab" data-tab="syn" aria-selected="' + (tab === 'syn' ? 'true' : 'false') + '"><span class="dot"></span>في السنكسار (' + c.days.length + ')</button></div>';
    }
    h += (tab === 'syn') ? bibleSynOnly(c) : bibleBody(c);
    h += '</div>';
    return h;
  }

  function bibleSynOnly(c) {
    var h = '<div class="sec"><h2>في السنكسار</h2><p class="note">ذكرى القديس في السنكسار القبطي، بالنص كما في طبعة المجمع المقدس.</p>';
    c.days.forEach(function (e) { h += synBlock(e, true); });
    return h + '</div>';
  }

  function bibleBody(c) {
    var h = '';
    if (c.facts && c.facts.length) {
      h += '<section class="sec"><h2>التعريف</h2><div class="box"><dl class="kv">';
      c.facts.forEach(function (f) { h += '<dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd>'; });
      h += '</dl></div></section>';
    }
    if (c.paras && c.paras.length) {
      h += '<section class="sec"><h2>القصة</h2><div class="box">';
      c.paras.forEach(function (p) { h += '<p class="p">' + esc(p) + '</p>'; });
      h += '</div></section>';
    }
    if (c.parts && c.parts.length) {
      h += '<section class="sec"><h2>القصة مع التأمل</h2><p class="note">النص، وبعده قول آبائي أو تفسيري.</p><div class="box wv">';
      c.parts.forEach(function (grp) {
        grp.forEach(function (o) { h += '<p class="p' + (o.k === 'r' ? ' r' : '') + '">' + esc(o.t) + '</p>'; });
      });
      h += '</div></section>';
    }
    if (c.events && c.events.length) {
      h += '<section class="sec"><h2>الرحلة</h2><p class="note">مراحل حياة القديس بالترتيب.</p><div class="box"><ol class="jr">';
      c.events.forEach(function (e) { h += '<li>' + esc(e) + '</li>'; });
      h += '</ol></div></section>';
    }
    if (c.kin && c.kin.length) {
      h += '<section class="sec"><h2>القرابة</h2><div class="box kinlist">';
      c.kin.forEach(function (k) { h += '<div class="kinrow"><b>' + esc(k.rel) + '</b><span>' + esc(k.name) + '</span> <small>' + esc(k.ref) + '</small></div>'; });
      h += '</div></section>';
    }
    if (c.related && c.related.length) {
      h += '<section class="sec"><h2>شخصيات مرتبطة</h2><div class="box kinlist">' +
        c.related.map(function (r) { return '<div class="kinrow"><b>·</b><span>' + esc(r) + '</span></div>'; }).join('') + '</div></section>';
    }
    if (c.lesson) { h += '<section class="sec"><h2>الدرس</h2><div class="lesson">' + esc(c.lesson) + '</div></section>'; }
    return h;
  }

  function viewEntry(id) {
    var e = findEntry(id);
    if (!e) return '<div class="wrap"><div class="empty">مفيش ذكرى بالرقم ده.</div></div>';
    var h = headHtml(true) + '<div class="wrap"><a class="back" href="#/">← رجوع للفهرس</a>';
    h += '<div class="ch-hero syn"><span class="pic">' + esc(firstLetter(e.name)) + '</span><div><h1>' + esc(e.name) + '</h1>' +
      '<div class="meta"><b>' + esc(e.kind) + '</b> · ' + dayLabel(e.day) + ' ' + MONTH.year + '</div></div></div>';
    h += '<section class="sec"><h2>في السنكسار</h2>' + synBlock(e) + '</section>';
    if (e.sim && e.sim.length) {
      h += '<section class="sec"><h2>اسم متشابه، مش نفس الشخص</h2><div class="box">' +
        e.sim.map(function (x) { return '<p class="p">في الكتاب المقدس شخص اسمه <b>' + esc(x.name) + '</b>، وتذكاره في السنكسار <b>' + esc(x.label) + '</b>، والمدخل ده يوم <b>' + dayLabel(e.day) + '</b>. اليوم مختلف، فالاتنين شخصين مختلفين ومش مدموجين.</p>'; }).join('') +
        '</div></section>';
    }
    h += '<section class="sec"><h2>ملاحظة</h2><div class="box"><p class="p">القديس ده مش من ضمن الـ450 شخصية اللي في تطبيق الكتاب، فالكارت بيظهر بتبويب السنكسار بس. لو أضفنا سيرته الكتابية بعدين، التبويب التاني هيظهر لوحده.</p></div></section>';
    h += '</div>';
    return h;
  }

  /* ---------- router ---------- */
  function route() {
    var hash = location.hash || '#/';
    var parts = hash.replace(/^#\/?/, '').split('/');
    var html;
    if (parts[0] === 'c' && parts[1]) html = viewChar(parts[1], parts[2] === 'syn' ? 'syn' : 'bible');
    else if (parts[0] === 's' && parts[1]) html = viewEntry(parts[1]);
    else if (parts[0] === 'f') { state.open = true; html = viewIndex(); }
    else if (parts[0] === 'q' && parts[1]) { state.q = decodeURIComponent(parts[1]); html = viewIndex(); }
    else html = viewIndex();
    app.innerHTML = html;
    window.scrollTo(0, 0);
    setTheme(getTheme());
    bind();
  }

  function bind() {
    var q = document.getElementById('q');
    if (q) {
      q.addEventListener('input', function () { state.q = q.value; renderList(); });
      var clr = document.getElementById('clr');
      if (clr) clr.addEventListener('click', function () { state.q = ''; q.value = ''; renderList(); q.focus(); });
    }
    document.querySelectorAll('[data-seg]').forEach(function (b) {
      b.addEventListener('click', function () { state[b.getAttribute('data-seg')] = b.getAttribute('data-v'); route(); });
    });
    var fo = document.getElementById('fopen');
    if (fo) fo.addEventListener('click', function () { state.open = !state.open; route(); });
    document.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-tab'); var m = (location.hash || '').match(/^#\/c\/([^/]+)/);
        if (m) location.hash = '#/c/' + m[1] + (t === 'syn' ? '/syn' : '');
      });
    });
    document.querySelectorAll('[data-z]').forEach(function (b) {
      b.addEventListener('click', function () {
        var d = +b.getAttribute('data-z'); var cur = getZoom(); var i = ZOOM.indexOf(cur); if (i < 0) i = 1;
        if (d === 0) setZoom(1); else setZoom(ZOOM[Math.max(0, Math.min(ZOOM.length - 1, i + d))]);
        route();
      });
    });
    var t = document.getElementById('thm');
    if (t) t.addEventListener('click', function () { setTheme(getTheme() === 'dark' ? 'light' : 'dark'); });
  }

  function renderList() {
    /* live search: rebuild only grid + count, keep input focus */
    var cards = buildCards(); var list = visible(cards);
    var grid = document.querySelector('.grid, .empty');
    var cnt = document.querySelector('.count');
    var box = document.querySelector('.wrap');
    var h = list.length ? '<div class="grid">' + list.map(cardHtml).join('') + '</div>' : '<div class="empty">مفيش نتيجة بالفلتر ده. جرّب كلمة تانية أو ارجع لـ«الكل».</div>';
    if (cnt) cnt.textContent = list.length + ' نتيجة' + (state.q ? ' لـ«' + state.q + '»' : '');
    if (grid) grid.outerHTML = h;
    var s = document.querySelector('.search');
    if (s) s.classList.toggle('has', !!state.q);
  }

  /* ---------- boot ---------- */
  (function () {
    var P = new URLSearchParams(location.search);
    if (P.get('t')) localStorage.setItem('saints-t', P.get('t'));
    if (P.get('z')) localStorage.setItem('saints-z', P.get('z'));
    if (P.get('f') === '1') state.open = true;
    if (P.get('q')) state.q = P.get('q');
    if (P.get('type')) state.type = P.get('type');
    if (P.get('g')) state.gender = P.get('g');
    if (P.get('sort')) state.sort = P.get('sort');
    if (P.get('hd')) state.hasdate = P.get('hd');
  })();
  setTheme(getTheme());
  root.style.setProperty('--z', getZoom());
  Promise.all([fetch('chars.json').then(function (r) { return r.json(); }), fetch('koiak.json').then(function (r) { return r.json(); })])
    .then(function (res) { DATA.chars = res[0]; DATA.entries = res[1]; route(); })
    .catch(function () { app.innerHTML = '<div class="empty">تعذّر تحميل البيانات.</div>'; });
  window.addEventListener('hashchange', route);
/* أبونا ٢٤ ديسمبر ٢٠٢٦: البكرة بدل أزرار + و− (بكرة مشتركة shared/ui/wheel.js) */
(function(){ if(!window.BAWWhl) return; var t=null;
  function run(){ if(t) return; t=setTimeout(function(){ t=null; BAWWhl.init(document, function(k,v){ setZoom(Math.max(0.36,Math.min(1.45, Math.round(v)/140))); var zp=document.getElementById('zp'); if(zp) zp.textContent = Math.round(getZoom()*100)+'%'; }); }, 60); }
  try{ new MutationObserver(run).observe(document.body,{childList:true,subtree:true}); }catch(e){}
  run();
})();
})();