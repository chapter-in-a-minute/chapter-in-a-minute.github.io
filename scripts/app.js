/* سكربتات — تطبيق سكريبتات حلقات الكتاب المقدس (٢٩ ديسمبر ٢٠٢٦)
   نفس بيت أبويا: عهدان → أسفار → مقدمة السفر → الإصحاحات → سكريبت الحلقة. */
(function () {
  'use strict';

  var AR = '٠١٢٣٤٥٦٧٨٩';
  function en(s) {
    return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return String(AR.indexOf(c)); });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  /* النطاقات الزمنية والأرقام اللاتينية داخل نص عربي بتتقلب — نعزلها باتجاه مستقل */
  function ltr(s) { return '<bdi dir="ltr">' + en(s) + '</bdi>'; }

  /* ── التفضيلات ── */
  var PREF = { theme: 'light', fs: 100, lh: 1.55 };
  try {
    var saved = JSON.parse(localStorage.getItem('scripts:prefs') || '{}');
    if (saved && typeof saved === 'object') {
      if (saved.theme === 'dark' || saved.theme === 'light') PREF.theme = saved.theme;
      if (isFinite(saved.fs)) PREF.fs = Math.min(200, Math.max(50, Number(saved.fs)));
      if (isFinite(saved.lh)) PREF.lh = Math.min(2, Math.max(1, Number(saved.lh)));
    }
  } catch (e) {}

  function savePref() {
    try { localStorage.setItem('scripts:prefs', JSON.stringify(PREF)); } catch (e) {}
  }
  function applyPref() {
    var d = document.documentElement;
    d.setAttribute('data-theme', PREF.theme);
    d.style.setProperty('--zoom', String(PREF.fs / 100));
    d.style.setProperty('--lh', String(PREF.lh));
    var t = $('#theme');
    if (t) {
      t.innerHTML = PREF.theme === 'dark'
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/></svg>';
      t.setAttribute('aria-label', PREF.theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي');
    }
  }

  /* ── البيانات ── */
  var CACHE = {};
  function load(path) {
    if (window.__SCRIPTS_DATA && window.__SCRIPTS_DATA[path]) return Promise.resolve(window.__SCRIPTS_DATA[path]);
    if (CACHE[path]) return CACHE[path];
    CACHE[path] = fetch(path).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + path);
      return r.json();
    });
    return CACHE[path];
  }

  var BOOKS = null, BY_ID = {};
  function books() {
    if (BOOKS) return Promise.resolve(BOOKS);
    return load('data/books.json').then(function (d) {
      BOOKS = d;
      d.books.forEach(function (b) { BY_ID[b.id] = b; });
      return d;
    });
  }

  /* ── الستارة ── */
  function setCurtain(title, sub) {
    var t = $('#ctitle');
    t.innerHTML = esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '');
    document.title = title + ' — سكربتات';
  }

  /* ── الراوتر ── */
  var app = $('#app');
  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '').replace(/\/+$/, '');
    var parts = h.split('/').filter(Boolean);
    var back = $('#back');
    if (back) back.style.display = parts.length ? '' : 'none';
    app.innerHTML = '<div class="card"><p style="margin:0;color:var(--ink2)">لحظة…</p></div>';
    if (!parts.length) return renderHome();
    if (parts[0] === 'b' && parts[1]) {
      if (parts[2]) return renderChapter(parts[1], parseInt(parts[2], 10));
      return renderBook(parts[1]);
    }
    return renderHome();
  }

  function go(hash) {
    if (location.hash === hash) { route(); return; }
    try { history.pushState({ scr: 's' }, '', hash); } catch (e) { location.hash = hash; return; }
    window.scrollTo(0, 0);
    route();
  }

  /* الرجوع جوّه التطبيق بس: مفيش خروج لبيت أبويا ولا لأي تطبيق تاني */
  function backTarget() {
    var p = curParts();
    if (p.length >= 3) return '#/b/' + p[1];   /* الإصحاح → السفر */
    if (p.length === 2) return '#/';           /* السفر → الرئيسية */
    return '';                                  /* الرئيسية: مفيش رجوع */
  }

  /* فخّ التاريخ: بنسيب دايمًا مدخل زيادة جوّه التطبيق، فأي ضغطة رجوع في المتصفح
     على الرئيسية تفضل جوّه ومبتخرجش برّه. */
  function armGuard() {
    try { history.pushState({ scr: 'g' }, '', location.href); } catch (e) {}
  }

  /* ── الرئيسية ── */
  var openTest = 'OT';
  function renderHome() {
    setCurtain('سكربتات', 'سكريبتات حلقات الكتاب المقدس');
    books().then(function (d) {
      var ready = d.totalReady || 0, total = d.totalChapters;
      var ot = d.books.filter(function (b) { return b.test === 'OT'; });
      var nt = d.books.filter(function (b) { return b.test === 'NT'; });
      var pct = Math.round(ready / total * 1000) / 10;
      app.innerHTML =
        '<section class="card prog">' +
          '<div class="row"><span>الجاهز الآن</span><b>' + en(ready) + ' إصحاحًا جاهزًا</b></div>' +
          '<div class="bar"><i style="width:' + Math.max(pct, 1.2) + '%"></i></div>' +
          '<div class="row"><span>من ' + en(total) + ' إصحاحًا في الكتاب كله</span><span>' + readyBooks(d) + '</span></div>' +
        '</section>' +
        '<p class="lead">الكتاب المقدس كله: عهدان، ' + en(d.books.length) + ' سفرًا، إصحاحًا إصحاحًا. ' +
          'كل إصحاح سكريبت حلقة جاهز للقراءة أثناء التسجيل.</p>' +
        '<div class="divider"><i></i><b>اختر العهد</b><i></i></div>' +
        '<div class="grid g2">' +
          '<button class="btn big" data-test="OT" aria-selected="' + (openTest === 'OT') + '">' +
            'العهد القديم<span class="sub">' + en(ot.length) + ' سفرًا</span></button>' +
          '<button class="btn big" data-test="NT" aria-selected="' + (openTest === 'NT') + '">' +
            'العهد الجديد<span class="sub">' + en(nt.length) + ' سفرًا</span></button>' +
        '</div>' +
        '<div id="bgrid"></div>' +
        '<details class="acc" style="margin-top:16px"><summary><span>عن التطبيق</span><span class="x">▾</span></summary>' +
          '<div class="body"><p style="font-size:14px;line-height:1.9;margin:8px 0">' +
          'تم تصميم وتطوير هذا التطبيق تحت إشراف <b style="color:var(--teal)">القس تاوضروس ربيع ويصا</b> ' +
          'وهدفه مساعدة الكاهن والخادم في خدمتهم.</p>' +
          '<p style="font-size:13px;line-height:1.9;color:var(--ink2);margin:6px 0">' +
          'نص الآيات: الكتاب المقدس بترجمة فان دايك. أقوال الآباء: تفسير سفر التكوين للقمص تادرس يعقوب ملطي، ' +
          'منقولة بمراجعها. السكريبتات تُكتب حلقة حلقة، وسفر سفر.</p></div></details>';
      paintBooks(openTest);
    }).catch(fail);
  }

  function readyBooks(d) {
    var names = d.books.filter(function (b) { return b.ready; })
      .map(function (b) { return b.short; });
    return names.length ? 'الجاهز: ' + names.join(' · ') : 'والباقي قيد الإعداد';
  }

  function paintBooks(test) {
    var box = $('#bgrid');
    if (!box || !BOOKS) return;
    var list = BOOKS.books.filter(function (b) { return b.test === test; });
    var rows = list.map(function (b) {
      return '<button class="btn' + (b.ready ? '' : ' pend') + '" data-go="#/b/' + b.id + '">' +
        '<span class="nm">' + esc(b.short) + '</span>' +
        '<span class="sub' + (b.ready ? ' ready' : '') + '">' + (b.ready ? 'سكريبت جاهز' : 'قيد الإعداد') + '</span>' +
        '<span class="badge">' + en(b.chapters) + ' إصحاحًا</span></button>';
    }).join('');
    box.innerHTML =
      '<div class="divider"><i></i><b>' + (test === 'OT' ? 'أسفار العهد القديم' : 'أسفار العهد الجديد') + '</b><i></i></div>' +
      '<div class="grid g3">' + rows + '</div>';
  }

  /* ── صفحة السفر ── */
  var bookTab = 'intro';
  function renderBook(id) {
    books().then(function () {
      var b = BY_ID[id];
      if (!b) { fail(new Error('book')); return; }
      setCurtain(b.name, b.test === 'OT' ? 'العهد القديم' : 'العهد الجديد');
      bookTab = b.hasIntro ? 'intro' : 'chaps';
      var head =
        '<h1 class="pt">' + esc(b.name) + '</h1>' +
        '<div class="hero"><div class="m">' +
          '<span class="chip">' + en(b.chapters) + ' إصحاحًا</span>' +
          '<span class="chip">' + (b.test === 'OT' ? 'العهد القديم' : 'العهد الجديد') + '</span>' +
          '<span class="chip gold">' + (b.ready ? 'سكريبتات جاهزة' : 'قيد الإعداد') + '</span>' +
        '</div></div>' +
        '<div class="tabs">' +
          '<button class="btn" data-btab="intro" aria-selected="' + (bookTab === 'intro') + '">مقدمة السفر</button>' +
          '<button class="btn" data-btab="chaps" aria-selected="' + (bookTab === 'chaps') + '">الإصحاحات</button>' +
        '</div>' +
        '<div id="btab"></div>';
      app.innerHTML = head;
      paintBookTab(b);
    }).catch(fail);
  }

  function paintBookTab(b) {
    var box = $('#btab');
    if (!box) return;
    if (bookTab === 'chaps') { paintChapters(b); return; }
    if (!b.ready) {
      box.innerHTML = pendingBlock('مقدمة ' + b.name, 'المقدمة تُكتب مع سكريبتات السفر. ' +
        'تكوين جاهز الآن، والباقي بييجي سفر سفر مع كل حلقة تخلص.');
      return;
    }
    load('data/intro-' + b.id + '.json').then(function (d) {
      var html = '<div class="intro">';
      d.groups.forEach(function (g) {
        html += '<h2 class="gh">' + esc(g.title) + '</h2>';
        g.sections.forEach(function (s) {
          html += '<details class="acc" open><summary><span>' + esc(s.title) + '</span>' +
            '<span class="x">▾</span></summary><div class="body">' + s.html + '</div></details>';
        });
      });
      html += '</div>';
      box.innerHTML = html;
    }).catch(function () {
      box.innerHTML = pendingBlock('مقدمة ' + b.short + ' قيد الإعداد',
        'مقدمة السفر تُكتب مع سكريبتاته. الإصحاحات الجاهزة تحت زر «الإصحاحات».');
    });
  }

  function paintChapters(b) {
    var box = $('#btab');
    if (!box) return;
    var cells = [];
    var rc = b.readyChapters || {};
    for (var n = 1; n <= b.chapters; n++) {
      var ready = !!rc[String(n)];
      cells.push('<button class="btn' + (ready ? '' : ' pend') + '" data-go="#/b/' + b.id + '/' + n + '">' +
        '<span class="nm" style="font-size:17px">' + en(n) + '</span>' +
        '<span class="sub' + (ready ? ' ready' : '') + '">' + (ready ? en(rc[String(n)]) : 'قيد الإعداد') + '</span></button>');
    }
    var g = b.chapters > 50 ? 'grid g4' : 'grid g3';
    var note = b.ready ? '' :
      '<div class="card slim" style="display:flex;gap:9px;align-items:flex-start">' +
      '<span style="color:var(--gold);font-size:16px;line-height:1.5">✎</span>' +
      '<span style="font-size:13.5px;line-height:1.85;color:var(--ink2)">' +
      'مقدمة ' + esc(b.short) + ' وسكريبتاته قيد الإعداد. السكريبتات بتنزل سفر سفر مع كل حلقة تخلص.</span></div>';
    box.innerHTML = note + '<div class="divider"><i></i><b>إصحاحات ' + esc(b.short) + '</b><i></i></div>' +
      '<div class="' + g + '">' + cells.join('') + '</div>';
  }

  function pendingBlock(title, desc) {
    return '<div class="card pending">' +
      '<div class="ic"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" ' +
      'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/></svg></div>' +
      '<p class="t">' + esc(title) + '</p><p class="d">' + esc(desc) + '</p></div>';
  }

  /* ── صفحة السكريبت ── */
  var chapterTab = 'script';
  function renderChapter(id, n) {
    books().then(function () {
      var b = BY_ID[id];
      if (!b || !n) { fail(new Error('book')); return; }
      setCurtain(b.short + ' ' + en(n), 'سكريبت الحلقة');
      var rc = b.readyChapters || {};
      var ready = !!rc[String(n)];
      if (!ready) {
        app.innerHTML = '<h1 class="pt">' + esc(b.short) + ' ' + en(n) + '</h1>' +
          pendingBlock('الإصحاح ' + en(n) + ' قيد الإعداد',
            'السكريبتات بتنزل سفر سفر مع كل حلقة. تكوين 1 جاهز الآن للتسجيل.') +
          navRow(b, n);
        return;
      }
      load('data/scripts/' + b.id + '-' + n + '.json').then(function (s) {
        var html = '<div class="hero"><p class="t">«' + esc(s.title) + '»</p>' +
          '<div class="m">' +
            '<span class="chip">' + esc(s.bookName) + ' ' + en(s.chapter) + '</span>' +
            (s.alt ? '<span class="chip">الكنسي ' + en(s.alt) + '</span>' : '') +
            '<span class="chip">' + en(s.duration) + '</span>' +
            '<span class="chip">' + en(axesN(s)) + ' محاور</span>' +
            '<span class="chip">نص ' + esc(s.translation) + '</span>' +
          '</div></div>' +
          '<div class="tabs">' +
            '<button class="btn" data-ctab="script" aria-selected="' + (chapterTab === 'script') + '">السكريبت</button>' +
            '<button class="btn" data-ctab="fathers" aria-selected="' + (chapterTab === 'fathers') + '">أقوال الآباء</button>' +
          '</div><div id="ctab"></div>';
        app.innerHTML = html;
        paintChapterTab(s, b, n);
      }).catch(fail);
    }).catch(fail);
  }

  function paintChapterTab(s, b, n) {
    var box = $('#ctab');
    if (!box) return;
    if (chapterTab === 'fathers') {
      var out = s.fathers.length
        ? '<p class="lead">' + en(s.fathers.length) + ' قولًا من الآباء، بمراجعها، في ترتيب الحلقة.</p>'
        : '<p class="lead">لا توجد اقتباسات آباء داخل سكربت هذا الإصحاح.</p>';
      s.fathers.forEach(function (f, i) {
        out += '<div class="fq"><p class="ft">«' + esc(en(f.text)) + '»</p>' +
          '<p class="fr">' + en(f.ref) + '</p>' +
          '<p class="fa">' + en(f.section) + ' · ' + ltr(f.time) + '</p></div>';
      });
      out += navRow(b, n);
      box.innerHTML = out;
      return;
    }

    var axes = s.axes.map(function (a) {
      return '<p style="margin:6px 0;font-size:14.5px;line-height:1.8"><b style="color:var(--teal)">' +
        en(a.n) + '.</b> ' + en(a.text) + '</p>';
    }).join('');
    var legend = s.legend.map(function (l) {
      return '<p style="margin:6px 0;font-size:14px;line-height:1.8"><b style="color:var(--gold)">' +
        en(l.mark) + '</b> — ' + en(l.desc) + '</p>';
    }).join('');

    var body = '';
    s.sections.forEach(function (sec) {
      body += '<section class="sec"><div class="sec-h"><span class="nm">' + en(sec.title) + '</span>' +
        (sec.time ? '<span class="tm">' + ltr(sec.time) + '</span>' : '') + '</div>' +
        '<div class="sec-rule"></div><div class="read">';
      var open = false;
      sec.blocks.forEach(function (blk) {
        if (blk.t === 'vline' && !open) { body += '<div class="reading">'; open = true; }
        else if (blk.t !== 'vline' && open) { body += '</div>'; open = false; }
        body += blockHTML(blk);
      });
      if (open) body += '</div>';
      body += '</div></section>';
    });

    var axesCard = s.axes.length ?
      '<details class="acc" open><summary><span>محاور الحلقة (' + en(s.axes.length) + ')</span><span class="x">▾</span></summary>' +
        '<div class="body">' + axes + '</div></details>' : '';
    box.innerHTML = axesCard +
      '<details class="acc"><summary><span>العلامات داخل السكريبت</span><span class="x">▾</span></summary>' +
        '<div class="body">' + legend + '</div></details>' +
      body + navRow(b, n);
  }

  function axesN(s) { return s.axesCount || (s.axes ? s.axes.length : 0); }

  function blockHTML(blk) {
    if (blk.t === 'p') return '<p>' + en(esc(blk.text)) + '</p>';
    if (blk.t === 'lead') {
      if (!blk.text) return '<p class="leadonly"><span class="lead-in">' + en(esc(blk.lead)) + '</span></p>';
      return '<p><span class="lead-in">' + en(esc(blk.lead)) + '</span> ' + en(esc(blk.text)) + '</p>';
    }
    if (blk.t === 'vline') {
      return '<p class="vl"><span class="vn">' + en(blk.n) + '</span>' + en(esc(blk.text)) + '</p>';
    }
    if (blk.t === 'pause') {
      return '<div class="pause"><span class="ic"><i></i><i></i></span>' +
        '<span class="lb">توقف</span><span class="ln"></span></div>';
    }
    if (blk.t === 'card') {
      return '<div class="cardblk"><span class="k">بطاقة على الشاشة</span>' +
        '<span class="v">' + en(esc(blk.text)) + '</span></div>';
    }
    if (blk.t === 'verse') {
      var vn = '';
      var m = String(blk.ref || '').match(/[:：]\s*([0-9٠-٩]+)/);
      if (m) vn = '<span class="num">' + en(m[1]) + '</span>';
      return '<div class="verse">' + vn +
        (blk.screen ? '<span class="screenchip">آية على الشاشة</span>' : '') +
        '<p class="vt">«' + en(esc(blk.text)) + '»</p>' +
        (blk.ref ? '<span class="vr">' + en(esc(blk.ref)) + '</span>' : '') + '</div>';
    }
    if (blk.t === 'quote' || blk.t === 'comment') {
      var isC = blk.t === 'comment';
      return '<div class="quote' + (isC ? ' comment' : '') + '">' +
        (isC || blk.screen ? '<span class="screenchip">' + (isC ? 'تعليق المفسّر' : 'اقتباس على الشاشة') + '</span>' : '') +
        '<p class="qt">«' + en(esc(blk.text)) + '»</p>' +
        (blk.ref ? '<p class="qr">— ' + en(esc(blk.ref)) + '</p>' : '') + '</div>';
    }
    return '';
  }

  function navRow(b, n) {
    var prev = n > 1 ? '#/b/' + b.id + '/' + (n - 1) : '';
    var next = n < b.chapters ? '#/b/' + b.id + '/' + (n + 1) : '';
    return '<div class="navrow">' +
      (prev ? '<button class="btn" data-go="' + prev + '">السابق</button>' : '<button class="btn pend" disabled>السابق</button>') +
      '<button class="btn" data-go="#/b/' + b.id + '">الإصحاحات</button>' +
      (next ? '<button class="btn" data-go="' + next + '">التالي</button>' : '<button class="btn pend" disabled>التالي</button>') +
      '</div>';
  }

  function fail(err) {
    app.innerHTML = '<div class="card"><p style="margin:0;color:var(--teal);font-weight:700">' +
      'تعذّر تحميل المحتوى.</p><p style="margin:6px 0 0;color:var(--ink2);font-size:14px">' +
      'اتأكد إن التطبيق نزّل ملفاته، وجرّب تفتحه تاني.</p></div>';
    if (window.console && console.warn) console.warn('scripts:', err && err.message ? err.message : err);
  }

  /* ── الأحداث ── */
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-go],[data-test],[data-btab],[data-ctab]');
    if (!t) return;
    if (t.hasAttribute('data-go')) { ev.preventDefault(); go(t.getAttribute('data-go')); return; }
    if (t.hasAttribute('data-test')) {
      openTest = t.getAttribute('data-test');
      var all = document.querySelectorAll('[data-test]');
      for (var i = 0; i < all.length; i++) {
        all[i].setAttribute('aria-selected', all[i] === t ? 'true' : 'false');
      }
      paintBooks(openTest);
      return;
    }
    if (t.hasAttribute('data-btab')) {
      bookTab = t.getAttribute('data-btab');
      var bs = document.querySelectorAll('[data-btab]');
      for (var j = 0; j < bs.length; j++) bs[j].setAttribute('aria-selected', bs[j] === t ? 'true' : 'false');
      books().then(function () { paintBookTab(BY_ID[curBook()]); });
      return;
    }
    if (t.hasAttribute('data-ctab')) {
      chapterTab = t.getAttribute('data-ctab');
      var cs = document.querySelectorAll('[data-ctab]');
      for (var k = 0; k < cs.length; k++) cs[k].setAttribute('aria-selected', cs[k] === t ? 'true' : 'false');
      var p = curParts();
      if (p[2]) {
        load('data/scripts/' + p[1] + '-' + p[2] + '.json').then(function (s) {
          paintChapterTab(s, BY_ID[p[1]], parseInt(p[2], 10));
        }).catch(fail);
      }
      return;
    }
  });

  function curParts() {
    return (location.hash || '').replace(/^#\/?/, '').split('/').filter(Boolean);
  }
  function curBook() { return curParts()[1]; }

  $('#theme').addEventListener('click', function () {
    PREF.theme = PREF.theme === 'dark' ? 'light' : 'dark';
    applyPref(); savePref();
  });

  $('#back').addEventListener('click', function () {
    var t = backTarget();
    if (t) go(t);
  });

  /* ── البكرات (تكبير · تباعد) ── */
  function initWheels() {
    var box = $('#wheelbox');
    if (!box || !window.BAWWhl) return;
    box.innerHTML =
      '<div class="grp"><span class="lb">الحجم</span>' + BAWWhl.html('fs', PREF.fs) + '</div>' +
      '<div class="grp"><span class="lb">التباعد</span>' + BAWWhl.html('lh', PREF.lh) + '</div>';
    BAWWhl.init(box, function (kind, val) {
      if (kind === 'fs') PREF.fs = Number(val) || 100;
      if (kind === 'lh') PREF.lh = Number(val) || 1.55;
      applyPref(); savePref();
    });
  }

  window.addEventListener('hashchange', function () {
    window.scrollTo(0, 0);
    route();
  });

  window.addEventListener('popstate', function () {
    var st = history.state;
    if (!st || st.scr === 'base') armGuard();   /* على وشك الخروج — نفضل جوّه */
    route();
  });

  try { history.replaceState({ scr: 'base' }, '', location.href); } catch (e) {}
  armGuard();

  applyPref();
  initWheels();
  route();
})();
