/* الدفاعيات — تطبيق شبهات وردود على بناء البصخة */
(function () {
  'use strict';
  var VIEW = document.getElementById('view');
  var CHAP = 'https://chapter-in-a-minute.github.io/chapter/#/b/';
  var K_SET = 'dfa.settings', K_MARK = 'dfa.marks';
  var AXES = null, BOOKS = null, AX = {}, BKC = {}, SEARCH = null, VERSES = null;
  var OPEN_AXIS = null, OPEN_BOOK = null;

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function settings() { return load(K_SET, { night: false, fs: 100 }); }
  function applySettings() {
    var s = settings();
    /* ١٧ ديسمبر ٢٠٢٦: لو ما فيش اختيار متخزّن، نقرا إعداد النظام */
    try{if(JSON.parse(localStorage.getItem('dfa.settings')||'{}').night==null) s.night=!!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches);}catch(e){}
    document.documentElement.setAttribute('data-theme', s.night ? 'night' : 'day');
    document.documentElement.style.setProperty('--fs', s.fs + '%');
  }
  function setSettings(s) { save(K_SET, s); applySettings(); }
  function marks() { return load(K_MARK, {}); }
  function isMarked(id) { return !!marks()[id]; }
  function toggleMark(id) { var m = marks(); if (m[id]) delete m[id]; else m[id] = 1; save(K_MARK, m); }

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function loadCore() {
    if (AXES) return Promise.resolve();
    return Promise.all([getJSON('data/axes.json'), getJSON('data/books.json')]).then(function (r) {
      AXES = r[0].axes;
      BOOKS = r[1];
      BOOKS.forEach(function (b) { BKC[b.id] = b; });
      AXES.forEach(function (a) { AX[a.id] = a; });
    });
  }
  function axisData(id) {
    if (AX[id]._items) return Promise.resolve(AX[id]._items);
    return getJSON('data/axis/' + id + '.json').then(function (j) { AX[id]._items = j.items; return j.items; });
  }
  function bookData(bid) {
    if (BKC[bid]._items) return Promise.resolve(BKC[bid]);
    return getJSON('data/b/' + bid + '.json').then(function (j) { BKC[bid]._items = j.items; BKC[bid]._chapters = j.chapters; return BKC[bid]; });
  }

  /* ---------- chrome ---------- */
  var I_SUN = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg>';
  var I_MOON = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/></svg>';
  var I_BACK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';

  function curtain(sub) {
    var s = settings();
    return '<div class="df-toprow">' +
      '<a class="df-bk" href="/" aria-label="رجوع إلى بيت أبويا">' + I_BACK + '</a>' +
      '<div class="df-tools">' +
      '<button class="tbtn df-tb" type="button" data-act="fsm" aria-label="تصغير الخط">A−</button>' +
      '<button class="tbtn df-tb" type="button" data-act="fsp" aria-label="تكبير الخط">A+</button>' +
      '<button class="tbtn df-tb" type="button" data-act="night" aria-label="الوضع الليلي">' + (document.documentElement.getAttribute('data-theme')==='night' ? I_SUN : I_MOON) + '</button>' +
      '</div></div>' +
      '<header class="top df-top">' +
      '<img class="df-flaticon" src="icons/icon-192-flat.png" alt="" width="84" height="84">' +
      '<h1>الدفاعيات</h1>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') +
      '</header>';
  }
  function appbar(title, sub, backHref, extra) {
    return '<div class="appbar df-bar">' +
      '<a class="bk" href="' + (backHref || '#/') + '" aria-label="رجوع">›</a>' +
      '<div class="tt"><b>' + esc(title) + '</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>' +
      (extra || '') +
      '</div>';
  }
  function toolsRow() {
    var s = settings();
    return '<div class="df-tools df-tools-in">' +
      '<button class="tbtn df-tb" type="button" data-act="fsm" aria-label="تصغير الخط">A−</button>' +
      '<button class="tbtn df-tb" type="button" data-act="fsp" aria-label="تكبير الخط">A+</button>' +
      '<button class="tbtn df-tb" type="button" data-act="night" aria-label="الوضع الليلي">' + (document.documentElement.getAttribute('data-theme')==='night' ? I_SUN : I_MOON) + '</button>' +
      '</div>';
  }

  /* ---------- home ---------- */
  function homeView() {
    var h = curtain('شبهات وردود على اعتراضات الإيمان المسيحي والكتاب المقدس');
    h += '<p class="df-lead">4692 شبهة على الإصحاحات · 407 في المحاور — من مدخل «آيات»</p>';
    h += '<div class="df-axes" id="dfaxes">';
    AXES.forEach(function (a) {
      var badge = a.n > 0 ? '<span class="df-axn">' + a.n + '</span>'
        : '<span class="df-axn df-axn-soon">قيد الكتابة</span>';
      h += '<button class="df-ax' + (OPEN_AXIS === a.id ? ' on' : '') + '" type="button" data-axis="' + a.id + '">' +
        badge +
        '<span class="df-axt">' + esc(a.title) + '</span></button>';
    });
    h += '<button class="df-ax df-ax-v" type="button" data-verse="1">' +
      '<span class="df-axn">' + BOOKS.length + ' سفر</span><span class="df-axt">الآيات بحسب الأسفار</span></button>';
    h += '</div>';
    h += '<div id="dfpanel" class="df-panel"' + (OPEN_AXIS ? '' : ' hidden') + '></div>';
    h += '<div class="df-foot">تحت إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span></div>';
    VIEW.innerHTML = h;
    bindChrome();
    var axesEl = document.getElementById('dfaxes');
    axesEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-axis]');
      if (b) {
        var id = +b.getAttribute('data-axis');
        OPEN_AXIS = (OPEN_AXIS === id) ? null : id;
        OPEN_BOOK = null;
        homeView();
        if (OPEN_AXIS) openAxisPanel();
        return;
      }
      var v = e.target.closest('[data-verse]');
      if (v) location.hash = '#/v';
    });
    if (OPEN_AXIS) openAxisPanel();
  }

  function openAxisPanel() {
    var panel = document.getElementById('dfpanel');
    if (!panel) return;
    panel.hidden = false;
    panel.innerHTML = '<div class="df-load">جارٍ التحميل…</div>';
    axisData(OPEN_AXIS).then(function (items) {
      if (!items.length) {
        panel.innerHTML = '<div class="df-box">بنود هذا المحور قيد الكتابة. البنود التفسيرية الموجودة في الإصحاحات موصولة من مدخل «آيات».</div>';
        return;
      }
      var ax = AX[OPEN_AXIS] || {};
      var h = '<div class="df-panel-h"><span>' + esc(ax.title || '') + '</span> · <span>' + items.length + ' بندًا</span></div>';
      if (items.some(function (it) { return it.new; })) h += '<div class="df-newline">★ البنود المعلَّمة «جديد» أُضيفت في مراجعة 17 ديسمبر 2026</div>';
      h += '<div class="df-btn-grid">';
      items.forEach(function (it) {
        h += '<a class="df-bbtn" href="#/i/' + it.b + '/' + it.id + '">' +
          '<span class="df-bbtn-t">' + esc(it.t) + (it.new ? '<span class="df-new">جديد</span>' : '') + '</span>' +
          '<span class="df-bbtn-m">' + esc(it.bn) + (it.c ? ' · الإصحاح ' + it.c : '') + '</span></a>';
      });
      h += '</div>';
      panel.innerHTML = h;
    }).catch(function () {
      panel.innerHTML = '<div class="df-box">تعذّر تحميل البنود. تأكد من الاتصال في أول فتح.</div>';
    });
  }

  /* ---------- item ---------- */
  function itemView(bid, id) {
    VIEW.innerHTML = appbar('البند', '', '#/', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    bookData(bid).then(function (b) {
      var it = b._items[id];
      if (!it) throw new Error('missing');
      var ref = b.name + (it.chapter ? ' · الإصحاح ' + it.chapter : '');
      var h = appbar(it.title, ref, '#/', '<button class="tbtn df-tb df-mk' + (isMarked(id) ? ' on' : '') + '" type="button" data-mark="' + esc(id) + '" aria-label="علامة">★</button>');
      h += '<article class="df-art">';
      if (it.new) h += '<div class="df-newline">★ بند جديد — أُضيف في مراجعة 17 ديسمبر 2026</div>';
      if (it.who) h += '<div class="df-who">مَن يثيرها: ' + esc(it.who) + '</div>';
      if (it.objection) {
        h += '<div class="df-obj"><div class="df-lbl">الشبهة</div><p>' + esc(it.objection) + '</p></div>';
      }
      if ((it.reply || []).length) {
        h += '<div class="df-sec"><div class="df-lbl">الرد</div>';
        it.reply.forEach(function (p) { h += '<p>' + esc(p) + '</p>'; });
        h += '</div>';
      }
      if ((it.verses || []).length) {
        h += '<div class="df-sec"><div class="df-lbl">الآيات</div><div class="df-vs">';
        it.verses.forEach(function (v) {
          var ref2 = v.ref || '';
          h += '<div class="df-v"><span class="df-vref">' + esc(ref2) + '</span><span class="df-vt">' + esc(v.text || '') + '</span>' +
            (v.note ? '<span class="df-vn">' + esc(v.note) + '</span>' : '') + '</div>';
        });
        h += '</div>';
        if (it.chapter) {
          h += '<a class="df-open" target="_blank" rel="noopener" href="' + CHAP + bid + '/' + it.chapter + '">افتح الإصحاح في «إصحاح × دقيقة»</a>';
        }
        h += '</div>';
      }
      if (it.quote) {
        h += '<div class="df-sec"><div class="df-lbl">اقتباس مسند</div>' +
          '<blockquote class="df-fq"><p>' + esc(it.quote) + '</p></blockquote></div>';
      }
      if ((it.srcs || []).length) {
        h += '<div class="df-sec"><div class="df-lbl">المصادر</div><div class="df-srcs">';
        it.srcs.forEach(function (s) {
          h += '<a class="df-src" target="_blank" rel="noopener" href="' + esc(s.url || '#') + '">' +
            '<span class="df-src-n">' + esc(s.name || '') + '</span>' +
            (s.type ? '<span class="df-src-t">' + esc(s.type) + '</span>' : '') + '</a>';
        });
        h += '</div></div>';
      }
      if (it.note) h += '<div class="df-note">ملاحظة التحرير: ' + esc(it.note) + '</div>';
      if ((it.fathers || []).length) {
        var fgroups = [['fathers', 'من الآباء'], ['coptic', 'من كتّاب كنيستنا'], ['other', 'من كنائس أخرى — للاستئناس']];
        fgroups.forEach(function (g) {
          var sel = it.fathers.filter(function (f) { return (f.tier || 'fathers') === g[0]; });
          if (!sel.length) return;
          h += '<div class="df-sec"><div class="df-lbl">' + g[1] + '</div>';
          sel.forEach(function (f) {
            h += '<blockquote class="df-fq' + (g[0] === 'other' ? ' df-fq-other' : '') + '"><p>' + esc(f.q || f.quote || '') + '</p><cite>' + esc(f.who || '') + (f.ref ? ' — ' + esc(f.ref) : '') + '</cite>'
              + (f.note ? '<p class="df-fnote">' + esc(f.note) + '</p>' : '')
              + (f.url ? '<a class="df-fsrc" target="_blank" rel="noopener" href="' + esc(f.url) + '">النص في مصدره</a>' : (f.ref ? '<p class="df-fnote">مرجع كامل — النص غير منشور على الإنترنت</p>' : ''))
              + '</blockquote>';
          });
          h += '</div>';
        });
      }
      if ((it.refs || []).length) {
        h += '<div class="df-sec df-refsec"><div class="df-lbl">مصدر للاستزادة</div><ul class="df-refs">';
        it.refs.forEach(function (r) { h += '<li>' + esc(r) + '</li>'; });
        h += '</ul></div>';
      }
      if (it.source && (it.source.quotes || []).length) {
        h += '<div class="df-sec"><div class="df-lbl">المصدر</div>' +
          '<p class="df-src-h">' + esc(it.source.author) + '، «' + esc(it.source.title) + '»، ' + esc(it.source.date) + ':</p>';
        it.source.quotes.forEach(function (q) { h += '<blockquote class="df-fq df-src-q"><p>' + esc(q) + '</p></blockquote>'; });
        h += '</div>';
      }
      if (it.doctrine) h += '<div class="df-box">هذا بند عقيدة، وليس شبهة.</div>';
      h += '<div class="df-cross">العقيدة الموجبة الكاملة في تطبيق «بدع وهرطقات» ← قسم العقيدة.</div>';
      h += '</article>';
      VIEW.innerHTML = h;
      bindChrome();
      var mk = VIEW.querySelector('[data-mark]');
      if (mk) mk.onclick = function () { toggleMark(id); mk.classList.toggle('on'); };
    }).catch(function () {
      VIEW.innerHTML = appbar('البند', '', '#/', '') + '<div class="df-box">تعذّر تحميل البند.</div>';
      bindChrome();
    });
  }

  /* ---------- verse index ---------- */
  function verseBooksView() {
    var h = appbar('آيات', 'بحسب أسفار الكتاب المقدس', '#/', toolsRow());
    h += '<div class="df-books">';
    BOOKS.forEach(function (b) {
      h += '<a class="df-book" href="#/v/' + b.id + '"><span class="df-bn">' + esc(b.name) + '</span><span class="df-bc">' + b.ap_chapters.length + ' إصحاحًا</span></a>';
    });
    h += '</div>';
    VIEW.innerHTML = h;
    bindChrome();
  }
  function verseChaptersView(bid) {
    var b = BKC[bid];
    if (!b) { location.hash = '#/v'; return; }
    VIEW.innerHTML = appbar(b.name, 'اختر الإصحاح', '#/v', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    Promise.all([bookData(bid), VERSES ? Promise.resolve(VERSES) : getJSON('data/verses.json')]).then(function (r) {
      VERSES = r[1];
      var map = VERSES[bid] || {};
      var have = {};
      b.ap_chapters.forEach(function (c) { have[String(c)] = 1; });
      var all = [], seen = {};
      (b.chapters || b.ap_chapters).forEach(function (c) {
        var k = String(c);
        if (seen[k]) return;
        seen[k] = 1; all.push(k);
      });
      var h = appbar(b.name, 'اختر الإصحاح', '#/v', toolsRow()) + '<div class="df-chs">';
      all.forEach(function (c) {
        if (!have[c]) {
          h += '<span class="df-ch df-ch-off"><b>' + c + '</b><span>قيد الإعداد</span></span>';
          return;
        }
        var n = (map[c] || []).length;
        h += '<a class="df-ch" href="#/v/' + bid + '/' + c + '"><b>' + c + '</b><span>' + n + '</span></a>';
      });
      h += '</div>';
      var missing = all.filter(function (c) { return !have[c]; });
      if (missing.length) {
        h += '<div class="df-box df-miss">' + missing.length + ' إصحاحًا من هذا السفر لسه بنودها قيد الإعداد: ' + missing.join(' · ') + '</div>';
      }
      VIEW.innerHTML = h;
      bindChrome();
    }).catch(function () {
      VIEW.innerHTML = appbar(b.name, '', '#/v', '') + '<div class="df-box">تعذّر التحميل.</div>';
      bindChrome();
    });
  }
  function verseChapterView(bid, ch) {
    var b = BKC[bid];
    if (!b) { location.hash = '#/v'; return; }
    VIEW.innerHTML = appbar(b.name, 'الإصحاح ' + ch, '#/v/' + bid, toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    Promise.all([bookData(bid), VERSES ? Promise.resolve(VERSES) : getJSON('data/verses.json')]).then(function (r) {
      VERSES = r[1];
      var ids = (VERSES[bid] || {})[ch] || [];
      var h = appbar(b.name, 'الإصحاح ' + ch, '#/v/' + bid, toolsRow());
      var chE = (b._chapters || []).filter(function (c) { return String(c.n) === String(ch); })[0];
      if (chE && chE.notice) h += '<div class="df-box">' + esc(chE.notice) + '</div>';
      h += '<div class="df-chap"><div class="df-btn-grid">';
      ids.forEach(function (id) {
        var it = b._items[id];
        if (!it) return;
        h += '<a class="df-bbtn' + (it.doctrine ? ' df-bbtn-doc' : '') + '" href="#/i/' + bid + '/' + id + '">' +
          '<span class="df-bbtn-t">' + esc(it.title) + (it.doctrine ? '<span class="df-bbtn-k">درس</span>' : '') + '</span></a>';
      });
      if (!ids.length) h += '<div class="df-box">لا بنود مسجّلة في هذا الإصحاح.</div>';
      h += '</div></div>';
      h += '<a class="df-open" target="_blank" rel="noopener" href="' + CHAP + bid + '/' + ch + '">افتح الإصحاح في «إصحاح × دقيقة»</a>';
      VIEW.innerHTML = h;
      bindChrome();
    }).catch(function () {
      VIEW.innerHTML = appbar(b.name, '', '#/v', '') + '<div class="df-box">تعذّر التحميل.</div>';
      bindChrome();
    });
  }

  /* ---------- chrome binding ---------- */
  function bindChrome() {
    VIEW.querySelectorAll('[data-act]').forEach(function (b) {
      b.onclick = function () {
        var s = settings(), a = b.getAttribute('data-act');
        if (a === 'night') { /* ١٧ ديسمبر ٢٠٢٦: العكس من الوضع المعروض */ s.night = document.documentElement.getAttribute('data-theme')!=='night'; setSettings(s); redraw(); }
        else if (a === 'fsp') { s.fs = Math.min(160, (s.fs || 100) + 8); setSettings(s); }
        else if (a === 'fsm') { s.fs = Math.max(80, (s.fs || 100) - 8); setSettings(s); }
      };
    });
  }
  var lastRoute = '';
  function redraw() { route(); }

  /* ---------- router ---------- */
  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var p = h.split('/').filter(Boolean);
    lastRoute = h;
    loadCore().then(function () {
      if (!p.length) { OPEN_AXIS = null; homeView(); return; }
      if (p[0] === 'a' && p[1]) { OPEN_AXIS = +p[1]; OPEN_BOOK = null; homeView(); var pn = document.getElementById('dfpanel'); if (pn && pn.scrollIntoView) pn.scrollIntoView({ block: 'start' }); return; }
      if (p[0] === 'i' && p[1] && p[2]) { itemView(p[1], p[2]); return; }
      if (p[0] === 'v') {
        if (p.length === 1) verseBooksView();
        else if (p.length === 2) verseChaptersView(p[1]);
        else verseChapterView(p[1], p[2]);
        return;
      }
      homeView();
    }).catch(function () {
      VIEW.innerHTML = '<div class="df-box">تعذّر تحميل التطبيق. تأكد من الاتصال في أول فتح.</div>';
    });
  }
  window.addEventListener('hashchange', function () { window.scrollTo(0, 0); route(); });
  applySettings();

  /* ١٧ ديسمبر ٢٠٢٦: لو المستخدم غيّر وضع النظام والتطبيق مفتوح، نعيد التطبيق فورًا
     (applySettings بيقرا إعداد النظام لو مفيش اختيار متخزّن). */
  try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',function(){applySettings();});}catch(e){}
  route();
})();

/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر) */
(function () {
  var SEL = '.df-vt';
  function mark() {
    var els = document.querySelectorAll(SEL), i, j, el, r, rects, tops, n, t;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      if (el.classList.contains('p-none')) continue;
      if (el.hasAttribute('data-vlong')) el.removeAttribute('data-vlong');
      r = document.createRange(); r.selectNodeContents(el);
      rects = r.getClientRects(); tops = {}; n = 0;
      for (j = 0; j < rects.length; j++) {
        if (rects[j].height > 0) { t = Math.round(rects[j].top); if (!tops[t]) { tops[t] = 1; n++; } }
      }
      if (n > 3) el.setAttribute('data-vlong', '');
    }
  }
  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(mark, 80); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
  window.addEventListener('resize', later);
  window.addEventListener('hashchange', later);
  document.addEventListener('click', later, true);
  try { new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();
