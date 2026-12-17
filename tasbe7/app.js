(function () {
  'use strict';

/* ثوابت التقليب — أي تعديل جاي في سطر واحد (أبونا ١٤ ديسمبر ٢٠٢٦):
   المدة ١٢٠٠ms · الصوت ٥٥٪ من صوت الجهاز */
const FLIP_DURATION = 984;
const FLIP_VOLUME = 0.55;
try { document.documentElement.style.setProperty('--fold', FLIP_DURATION + 'ms'); } catch (e) { }

  var K_SET = 'tasbe7.settings', K_RESUME = 'tasbe7.resume2', K_MARKS = 'tasbe7.marks';
  /* تباعد السطور: تلات مستويات — القيمة بتتطبق على النص فعلاً عن طريق --lh */
  var LH_LEVELS = [{ v: 1.62, n: 'ضيق' }, { v: 1.88, n: 'عادي' }, { v: 2.25, n: 'واسع' }];
  function lhOf(s) { var k = (s && s.lh != null) ? s.lh : 1; return LH_LEVELS[k] || LH_LEVELS[1]; }
  var view = document.getElementById('view');
  var IDX = null, SEARCH = null;
  var pendingItem = null, pendingHour = null, pendingDay = null;
  var FILES = {}, LOADING = {};

  /* ---------------- helpers ---------------- */
  function ea(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  // المراجع الرقمية (4: 1-5) تتلفّ عشان تظهر بترتيبها الصح جوه نص عربي
  var RXR = /([0-9\u0660-\u0669]+(?:\s*[:\-\u2013\u2014\/\u061B\u060C,;]\s*[0-9\u0660-\u0669]+)+)/g;
  function esc(s) {
    return ea(s).replace(RXR, function (m) {
      var parts = m.split(/([؛;])/), out = '';
      for (var i = 0; i < parts.length; i++) {
        var seg = parts[i];
        if (/^[؛;]$/.test(seg)) { out += seg; continue; }
        var t = seg.replace(/^\s+|\s+$/g, '');
        if (!t) { out += seg; continue; }
        out += (/^\s/.test(seg) ? ' ' : '') + '<bdi class="ref" dir="ltr">' + t + '</bdi>' + (/\s$/.test(seg) ? ' ' : '');
      }
      return out;
    });
  }
  /* رقم القراءة قبل المرجع: «6: أي 29: 21-25» تبقى «القراءة 6: أي 29: 21-25» */
  var RDG = null;
  function rdNum(s) {
    if (!RDG) RDG = new RegExp('\\s(\\d{1,2})\\s*:\\s*(?=(?:' + AR_BOOKS.join('|') + ')\\s*\\d)', 'g');
    return String(s == null ? '' : s).replace(RDG, function (m, d, off, whole) {
      var before = whole.slice(Math.max(0, off - 14), off + 1);
      if (/الساعة\s*$/.test(before)) return m;
      return ' القراءة ' + d + ': ';
    });
  }
  /* العنوان: مجموعة المراجع تفضل في سطر واحد لو مش طويلة */
  function escT(s) {
    return esc(rdNum(s)).replace(/(<bdi class="ref" dir="ltr">[^<]*<\/bdi>(?:\s*[؛;،,]\s*<bdi class="ref" dir="ltr">[^<]*<\/bdi>)+)/g, function (m) {
      var txt = m.replace(/<[^>]+>/g, '');
      return txt.length <= 42 ? '<span class="refgrp">' + m + '</span>' : m;
    });
  }
  function load(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; }
  }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function sysDark() { try { return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; } }
  function nightChosen() { var r = load(K_SET, null) || {}; return r.night != null; }
  function settings() {
    var s = load(K_SET, null) || {};
    if (s.night == null) s.night = sysDark();   /* تلقائي: يتبع النظام لحد ما المستخدم يختار */
    if (!s.fs) s.fs = 100;
    if (s.snd == null) s.snd = true;
    if (s.lh == null) s.lh = 1;      /* إعدادات قديمة محفوظة قبل ما الصوت يتولد: يبقى مفتوح */
    return s;
  }
  function setSettings(s) { save(K_SET, s); applySettings(s); }
  function applySettings(s) {
    document.documentElement.setAttribute('data-theme', s.night ? 'dark' : 'day');
    document.documentElement.style.setProperty('--fs', String(s.fs || 100));   /* رقم مش نسبة: عشان calc() يبقى صالح */
    document.documentElement.style.setProperty('--lh', String(lhOf(s).v));
  }
  /* تغيّر وضع النظام وأثناء الاستخدام: بنتبع النظام لو المستخدم ما اختارش بنفسه */
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      if (nightChosen()) return;
      var s = settings(); s.night = !!e.matches; applySettings(s);
      var ns = document.querySelectorAll('[data-act="night"]');
      for (var i = 0; i < ns.length; i++) {
        ns[i].classList.toggle('on', s.night);
        ns[i].setAttribute('aria-pressed', s.night ? 'true' : 'false');
        if (!ns[i].classList.contains('hthm')) ns[i].textContent = s.night ? '☀' : '☾';
      }
    });
  } catch (e) { }
  function dataURL(file) { return 'data/' + String(file).replace(/\.json$/, '') + '.json'; }

  function getJSON(url) {
    if (FILES[url]) return Promise.resolve(FILES[url]);
    if (LOADING[url]) return LOADING[url];
    LOADING[url] = fetch(url, { cache: 'default' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { FILES[url] = j; delete LOADING[url]; return j; })
      .catch(function (e) { delete LOADING[url]; throw e; });
    return LOADING[url];
  }

  function sectionOf(id) {
    if (!IDX) return null;
    for (var i = 0; i < IDX.sections.length; i++) if (IDX.sections[i].id === id) return IDX.sections[i];
    return null;
  }
  function flatItems(sec) {
    var out = [];
    (sec.groups || []).forEach(function (g) {
      (g.items || []).forEach(function (it) { out.push({ it: it, g: g.title }); });
    });
    return out;
  }
  function findItem(secId, itemId) {
    var sec = sectionOf(secId);
    if (!sec) return null;
    var flat = flatItems(sec);
    for (var i = 0; i < flat.length; i++) if (flat[i].it.id === itemId) return { item: flat[i].it, group: flat[i].g, index: i, flat: flat, sec: sec };
    return null;
  }

  /* ---------------- parts ---------------- */
  var I2P = {};
  function buildMaps() {
    I2P = {};
    (IDX.sections || []).forEach(function (s) {
      (s.parts || []).forEach(function (p) {
        (p.groups || []).forEach(function (g) {
          (g.items || []).forEach(function (it) {
            var k = it.file + '/' + it.id;
            if (!I2P[k]) I2P[k] = { sec: s.id, part: p.id };
          });
        });
      });
    });
  }
  function partOf(secId, partId) {
    var sec = sectionOf(secId);
    if (!sec) return null;
    var ps = sec.parts || [];
    for (var i = 0; i < ps.length; i++) if (ps[i].id === partId) return ps[i];
    return null;
  }
  function itemHref(file, id, secId, partId) {
    var m = I2P[file + '/' + id] || {};
    return '#/i/' + (secId || m.sec || String(file).split('/')[0]) + '/' + (partId || m.part || 'x') + '/' + file + '/' + id;
  }

  /* ---------------- marks ---------------- */
  function marks() { return load(K_MARKS, {}); }
  function isMarked(file, id) { return !!marks()[file + '/' + id]; }
  function toggleMark(file, id, title, sec) {
    var m = marks(), k = file + '/' + id;
    if (m[k]) delete m[k]; else m[k] = { t: title, s: sec, at: Date.now() };
    save(K_MARKS, m);
  }

  /* ---------------- resume ---------------- */
  function setResume(file, id, title, sub, sec, part) {
    save(K_RESUME, { f: file, i: id, t: title, s: sub || '', sec: sec || '', p: part || '', at: Date.now() });
  }
  function getResume() { return load(K_RESUME, null); }

  /* ---------------- header bits ---------------- */
  function bar(title, sub, backHref, tools) {
    return '<div class="appbar">' +
      '<a class="bk" href="' + backHref + '" aria-label="رجوع">›</a>' +
      '<div class="tt"><b>' + esc(title) + '</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>' +
      (tools || '') +
      '<div class="prog"><i id="progbar"></i></div>' +
      '</div>';
  }
  /* شريط علوي واحد لكل الشاشات — نفس عيلة كاتامرس والجزء الرابع */
  function homeBar() {
    var titles = (IDX.sections || []).map(function (x) { return x.title; }).join(' · ');
    return '<div class="appbar">' +
      '<a class="bk" href="/" aria-label="رجوع إلى بيت أبويا">›</a>' +
      '<div class="tt"><b>تسبيح</b>' + (titles ? '<i>' + esc(titles) + '</i>' : '') + '</div>' +
      toolButtons(null) +
      '</div>';
  }
  function toolButtons(marked, skipNight) {
    var s = settings();
    return '<div class="tools">' +
      '<button class="tbtn" data-act="fsm" aria-label="تصغير الخط">A−</button>' +
      '<button class="tbtn" data-act="fsp" aria-label="تكبير الخط">A+</button>' +
      (skipNight ? '' : '<button class="tbtn' + (s.night ? ' on' : '') + '" data-act="night" aria-label="الوضع الليلي">' + (s.night ? '☀' : '☾') + '</button>') +
      (marked != null ? '<button class="tbtn' + (marked ? ' on' : '') + '" data-act="mark" aria-label="علامة">★</button>' : '') +
      '</div>';
  }

  /* ---------------- الستارة العلوية: نفس «بدع وهرطقات» بالحرف ---------------- */
  var I_BKAR = '<svg class="bkar" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';
  var I_SUN = '<svg class="i-sun" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"></circle><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"></path></svg>';
  var I_MOON = '<svg class="i-moon" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"></path></svg>';

  function curtain(title, sub, backHref, withZoom) {
    /* طلب أبونا ١٤ ديسمبر: التكبير/التصغير جوّه الشريط العلوي تحت الستارة — مفيش صف فاضي لوحده */
    var zoom = withZoom
      ? '<div class="hzoom">' +
        '<button class="tbtn" type="button" data-act="fsm" aria-label="تصغير الخط">A−</button>' +
        '<button class="tbtn" type="button" data-act="fsp" aria-label="تكبير الخط">A+</button>' +
        '</div>'
      : '';
    return '<a class="bk hback" href="' + (backHref || '#/') + '" aria-label="رجوع">' + I_BKAR + 'رجوع</a>' +
      '<header class="top">' +
      '<button class="tbtn hthm" type="button" data-act="night" aria-label="الوضع الليلي">' + I_SUN + I_MOON + '</button>' +
      zoom +
      '<img src="icons/icon-192.png" alt="" width="84" height="84">' +
      '<h1>' + esc(title) + '</h1>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') +
      '</header>';
  }

  /* أقسام الرئيسية: ٣ تابات في صف واحد، واللي يتفتح بيبان تحتها في نفس الصفحة */
  var OPENB = null;
  function partUnit(sec) {
    var n = (sec.parts || []).length;
    if (sec.id === 'pascha') return n + (n === 2 ? ' يومين' : ' أيام');
    if (sec.id === 'agpeya') return n + (n === 2 ? ' ساعتين' : ' ساعات');
    return n + (n === 2 ? ' قسمين' : ' أقسام');
  }
  /* أيقونة واضحة لكل قسم — طلب أبونا «تفخيم الأيقونات» ١٤ ديسمبر */
  var SEC_ICON = {
    agpeya: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.4V12l3.2 2.1"/></svg>',
    tasbeha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9.6 17.9V6.3l8.2-1.9v11.4"/><circle cx="7.1" cy="18.1" r="2.5"/><circle cx="15.3" cy="15.8" r="2.5"/></svg>',
    pascha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 3.4v17.2M7.3 8.7h9.4"/></svg>'
  };
  function tabsHTML() {
    var h = '<div class="bd-tabs" id="btabs">';
    (IDX.sections || []).forEach(function (sec) {
      var on = OPENB === sec.id;
      h += '<button class="bd-tab' + (on ? ' on' : '') + '" type="button" data-b="' + sec.id + '" aria-expanded="' + (on ? 'true' : 'false') + '">' +
        '<span class="bd-ic">' + (SEC_ICON[sec.id] || SEC_ICON.agpeya) + '</span>' +
        '<span>' + esc(sec.title) + '</span><small>' + partUnit(sec) + '</small></button>';
    });
    return h + '</div><div class="bd-bpanel" id="bpanel"' + (OPENB ? '' : ' hidden') + '></div>';
  }
  function panelName(t) {
    var x = String(t || '').replace(/^صلاة\s+/, '').replace(/^تسبحة\s+/, '');
    return x.length > 20 ? shortName(t) : x;
  }
  function panelHTML(sec) {
    if (!sec) return '';
    var h = '<div class="bd-bgrid">';
    (sec.parts || []).forEach(function (p, i) {
      var href = p.kind === 'pday' ? '#/pd/' + p.id : '#/r/' + sec.id + '/' + p.id + '/0';
      var sub = p.kind === 'pday' ? (p.sub || '') : (p.kind === 'hour' ? '' : ((p.n || 0) + ' صفحة'));
      h += '<a class="bd-btn" href="' + href + '" data-id="' + esc(p.id) + '">' +
        '<span class="bd-num">' + (i + 1) + '</span>' +
        '<span class="bd-bt">' + esc(panelName(p.title)) + '</span>' +
        (sub ? '<small>' + esc(sub) + '</small>' : '') + '</a>';
    });
    return h + '</div>';
  }
  function openTab(id) {
    var tabs = document.getElementById('btabs'), panel = document.getElementById('bpanel');
    if (!tabs || !panel) return;
    OPENB = id || null;
    [].forEach.call(tabs.querySelectorAll('.bd-tab'), function (x) {
      var on = x.getAttribute('data-b') === OPENB;
      x.classList.toggle('on', on);
      x.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    if (OPENB) { panel.innerHTML = panelHTML(sectionOf(OPENB)); panel.hidden = false; }
    else { panel.innerHTML = ''; panel.hidden = true; }
  }
  function bindTabs() {
    var tabs = document.getElementById('btabs');
    if (!tabs) return;
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.bd-tab') : null;
      if (!b) return;
      var id = b.getAttribute('data-b');
      openTab(OPENB === id ? null : id);
    });
    if (OPENB) openTab(OPENB);
  }

  /* ---------------- views ---------------- */
  function homeView() {
    if ((IDX.sections || []).length === 1) return singleHome(IDX.sections[0]);
    var h = curtain('تسبيح', (IDX.sections || []).map(function (x) { return x.title; }).join(' · '), '/', true);
    h += tabsHTML();      /* الأيقونات التلاتة تحت الستارة على طول (طلب أبونا ١٤ ديسمبر) */
    h += dashHTML();
    h += '<div class="sbox" id="sbox">' +
      '<svg class="sic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>' +
      '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في الأجبية والتسبحة والبصخة" aria-label="بحث">' +
      '<button class="sclr" type="button" id="sclr" aria-label="مسح البحث">×</button></div>';
    h += '<div id="sres"></div>';

    var mk = marks(), keys = Object.keys(mk);
    if (keys.length) {
      h += '<p class="sec-h" style="margin-top:20px">المفضلة</p>';
      keys.sort(function (a, b) { return mk[b].at - mk[a].at; }).slice(0, 12).forEach(function (k) {
        var p = k.split('/'), f = p.slice(0, -1).join('/'), id = p[p.length - 1];
        h += '<a class="row" href="' + (I2P[f + '/' + id] ? itemHref(f, id) : '#/') + '"><span class="star">★</span><span class="tx"><b>' + esc(mk[k].t) + '</b></span></a>';
      });
    }

    h += '<footer class="foot">تسبيح — إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span><br>' +
      'النصوص من كتب الكنيسة القبطية الأرثوذكسية (المصدر) · <a href="#/about">عن التطبيق</a></footer>';
    return h;
  }

  function totalPieces() {
    var n = 0;
    (IDX.sections || []).forEach(function (s) {
      (s.parts || []).forEach(function (p) { n += (p.n || 0); });
    });
    return n;
  }

  /* جمع عربي: 1 مفرد · 2 مثنى · 3–10 جمع · 11+ مفرد منصوب */
  function arNoun(n, f) {
    n = Math.abs(Math.round(+n || 0));
    if (n === 1) return f[0];
    if (n === 2) return f[1];
    if (n >= 3 && n <= 10) return f[2];
    return f[3];
  }
  function arCount(n, f) {
    n = Math.abs(Math.round(+n || 0));
    if (n === 2) return f[1];
    return n + ' ' + arNoun(n, f);
  }
  function arAfter(n, f) {
    n = Math.abs(Math.round(+n || 0));
    if (n <= 2) return arNoun(n, f);
    return n + ' ' + arNoun(n, f);
  }
  function statCell(n, f, tail) {
    return '<div class="dstat"><b>' + ((n === 2) ? '' : String(n)) + '</b><span>' + arNoun(n, f) + (tail ? ' ' + tail : '') + '</span></div>';
  }

  function nextHour() {
    var H = [['prime', 'صلاة باكر', 6], ['terce', 'صلاة الساعة الثالثة', 9], ['sext', 'صلاة الساعة السادسة', 12],
             ['none', 'صلاة الساعة التاسعة', 15], ['vespers', 'صلاة الغروب', 18], ['compline', 'صلاة النوم', 21],
             ['veil', 'صلاة الستار', 23], ['midnight', 'صلاة نصف الليل', 0]];
    var d = new Date(), now = d.getHours() + d.getMinutes() / 60;
    for (var i = 0; i < H.length; i++) {
      var h = H[i][2];
      if (h > now) return { id: H[i][0], title: H[i][1], inH: h - now };
    }
    return { id: H[0][0], title: H[0][1], inH: (24 - now) + H[0][2] };
  }

  function dashHTML() {
    var r = getResume();
    var h = '<div class="dash">';
    if (r && r.tot) {
      var pct = Math.max(4, Math.min(100, Math.round(((r.n || 0) + 1) * 100 / r.tot)));
      var rk = (r.t && r.t !== 'بدأ الصلاة') ? r.t : '';
      if (rk) h += '<a class="dash-prog" href="' + (r.sec && r.p && r.n != null ? '#/r/' + r.sec + '/' + r.p + '/' + r.n : itemHref(r.f, r.i, r.sec, r.p)) + '">' +
        '<span class="dp-k">تابع من حيث توقفت</span>' +
        '<span class="dp-t">' + esc(rk) + '</span>' +
        '<span class="dp-s">' + esc(r.s || '') + ' · صفحة ' + ((r.n || 0) + 1) + ' من ' + r.tot + '</span>' +
        '<span class="dp-bar"><i style="width:' + pct + '%"></i></span></a>';
    }
    var nx = nextHour();
    h += '<a class="dash-next" href="#/r/agpeya/' + nx.id + '/0">' +
      '<span class="dn-k">الساعة الجاية</span>' +
      '<span class="dn-t">' + nx.title + '</span>' +
      '<span class="dn-s">' + (nx.inH >= 1 ? ('بعد ' + arAfter(nx.inH, ['ساعة', 'ساعتين', 'ساعات', 'ساعة'])) : 'بعد أقل من ساعة') + '</span>' +
      '<span class="go">›</span></a>';
    h += '</div>';
    return h;
  }

  var SHORT = {
    'صلاة باكر': 'باكر', 'صلاة الساعة الثالثة': 'الثالثة', 'صلاة الساعة السادسة': 'السادسة',
    'صلاة الساعة التاسعة': 'التاسعة', 'صلاة الغروب': 'الغروب', 'صلاة النوم': 'النوم',
    'صلاة نصف الليل': 'نصف الليل', 'صلاة الستار': 'الستار',
    'تسبحة نصف الليل': 'نصف الليل', 'تسبحة عشية': 'عشية', 'تسبحة باكر': 'باكر',
    'الإبصلمودية السنوية': 'السنوية', 'الإبصلمودية الكيهكية': 'الكيهكية',
    'سبت لعازر': 'لعازر', 'أحد الشعانين': 'الشعانين', 'اثنين البصخة': 'الاثنين',
    'ثلاثاء البصخة': 'الثلاثاء', 'أربعاء البصخة': 'الأربعاء', 'خميس العهد': 'خميس العهد',
    'الجمعة العظيمة': 'الجمعة', 'سبت الفرح': 'سبت الفرح', 'عيد القيامة': 'القيامة',
    'مقدمات البصخة والطلبات الثانية': 'المقدمات'
  };
  function shortName(t) {
    t = String(t || '');
    if (SHORT[t]) return SHORT[t];
    if (/^مقدمات/.test(t)) return 'المقدمات';
    var x = t.replace(/^صلاة\s+/, '').replace(/^تسبحة\s+/, '').replace(/^الإبصلمودية\s+/, '').replace(/\s*البصخة$/, '');
    return x.length > 12 ? x.slice(0, 11) + '…' : x;
  }
  function escQ(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function doorsHTML(sec) {
    var parts = sec.parts || [];
    var cols = parts.length === 8 ? 4 : (parts.length === 10 ? 5 : 3);
    var h = '<div class="doors c' + cols + '">';
    parts.forEach(function (p, i) {
      /* البصخة: كل يوم بيفتح صفحته الكاملة (ساعات + قراءات + تأمل + هدف + عظات) */
      var href = p.kind === 'pday' ? '#/pd/' + p.id : '#/r/' + sec.id + '/' + p.id + '/0';
      var sub = p.sub ? '<span>' + esc(p.sub) + '</span>' : '';
      h += '<a class="door g" href="' + href + '" title="' + escQ(p.title) + '">' +
        '<span class="dn">' + (i + 1) + '</span>' +
        '<span class="dt"><b>' + esc(shortName(p.title)) + '</b>' + sub + '</span></a>';
    });
    return h + '</div>';
  }

  function singleHome(sec) {
    var h = homeBar() + '<header class="top">' +
      '<img src="icons/icon-192.png" alt="" width="76" height="76">' +
      '<h1>' + esc(sec.title) + '</h1>' +
      '<p>' + esc(sec.sub || '') + '</p><span class="rule"></span>' +
      '</header>';
    h += dashHTML();
    h += '<div class="sbox" id="sbox">' +
      '<svg class="sic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>' +
      '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في ' + esc(sec.title) + '" aria-label="بحث">' +
      '<button class="sclr" type="button" id="sclr" aria-label="مسح البحث">×</button></div>';
    h += '<div id="sres"></div>';
    h += '<p class="sec-h">' + (sec.id === 'agpeya' ? 'الساعات' : 'الأقسام') + '</p>';
    h += doorsHTML(sec);
    h += '<footer class="foot">' + esc(sec.title) + ' — إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span><br>' +
      'النصوص من كتب الكنيسة القبطية الأرثوذكسية (المصدر) · <a href="#/about">عن التطبيق</a></footer>';
    return h;
  }

  var openSec = null;
  function inlMark() {
    var tiles = document.getElementById('tiles');
    if (!tiles) return;
    [].forEach.call(tiles.querySelectorAll('a.tile'), function (a) {
      var on = a.getAttribute('data-sec') === openSec;
      a.setAttribute('aria-expanded', on ? 'true' : 'false');
      var cv = a.querySelector('.cv');
      if (cv) cv.textContent = on ? '▲' : '▼';
      if (on) a.classList.add('on'); else a.classList.remove('on');
    });
  }
  function inlClose() {
    openSec = null;
    var b = document.getElementById('inlBox');
    if (b) { b.hidden = true; b.innerHTML = ''; }
    inlMark();
  }
  function inlOpen(secId) {
    var sec = sectionOf(secId), b = document.getElementById('inlBox');
    if (!sec || !b) return;
    openSec = secId;
    b.innerHTML = '<div class="inl-head"><span>' + esc(sec.title) + '</span></div>' + doorsHTML(sec);
    b.hidden = false;
    inlMark();
  }

  function sectionView(secId) {
    var sec = sectionOf(secId);
    if (!sec) return '<div class="empty">القسم غير موجود. <a href="#/">ارجع للبيت</a></div>';
    var n = (sec.parts || []).length;
    var unit = sec.id === 'pascha' ? 'أيام' : (sec.id === 'agpeya' ? 'ساعات' : 'أقسام');
    var lbl = sec.id === 'pascha' ? 'أيام الأسبوع' : (sec.id === 'agpeya' ? 'الساعات' : 'الأقسام');
    var h = curtain(sec.title, sec.sub || '', null, true);
    h += '<div class="bd-head"><div class="bd-dates">' +
      '<div class="bd-dt"><b>' + n + ' ' + unit + '</b><span>في ' + esc(sec.title) + '</span></div>' +
      '<div class="bd-dt"><b>بدون إنترنت</b><span>كل المحتوى على جهازك</span></div>' +
      '</div></div>';
    h += '<p class="sec-h">' + lbl + '</p>';
    h += panelHTML(sec);
    h += '<div class="bd-note"><b>كل المحتوى محفوظ على جهازك</b><p>الأجبية والتسبحة والبصخة تعمل بدون إنترنت، وتقدمك محفوظ تلقائيًا.</p></div>';
    h += '<footer class="foot"><a href="#/">بيت التطبيق</a></footer>';
    return h;
  }

  /* ---------------- reader: صفحة لكل صلاة ---------------- */
  var RD = null, pendingReader = null;
  var OUT = null;   /* صورة الصفحة اللي بتخرج، عشان التقليب يبان صفحتين مش اهتزاز */
  function captureOut(fwd) {
    var box = document.getElementById('reading');
    OUT = null;
    if (!box || !box.firstElementChild) return;
    if (box.querySelector('.loading')) return;
    var r = box.getBoundingClientRect();
    var node = box.cloneNode(true);
    node.removeAttribute('id');
    node.className = 'reading rdghost';
    OUT = { node: node, top: r.top, left: r.left, w: r.width,
      h: Math.max(200, Math.min(r.height, window.innerHeight - r.top)), fwd: fwd };
  }
  function reducedMotion() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  /* ---- وضع التقليب: curl (حافة مدوّرة) أو flat (طيّة مستوية) ---- */
  var FOLD_MODE = (function () {
    try {
      var m = location.search.match(/[?&]fold=(curl|flat)/);
      if (m) return m[1];
      var st = localStorage.getItem('tasbe7.fold');
      if (st === 'curl' || st === 'flat') return st;
    } catch (e) { }
    return 'curl';
  })();
  function foldLite() {
    return FOLD_MODE !== 'curl' || document.documentElement.classList.contains('fold-lite');
  }
  /* لو الإطار نزل تحت ~٤٥ في المتوسط على ٣ تقليبات، بنرجع للنسخة المستوية */
  var PF = { n: 0, ms: 0 };
  function samplePerf() {
    if (foldLite()) return;
    var t0 = 0, last = 0, frames = 0;
    requestAnimationFrame(function tick(now) {
      if (!t0) { t0 = now; last = now; frames = 1; requestAnimationFrame(tick); return; }
      frames++; last = now;
      if (now - t0 < 420) { requestAnimationFrame(tick); return; }
      var fps = (frames - 1) / ((last - t0) / 1000);
      if (!fps || !isFinite(fps)) return;
      PF.n++; PF.ms = PF.ms ? (PF.ms * 0.5 + (1000 / fps) * 0.5) : (1000 / fps);
      if (PF.n >= 3 && PF.ms > 22.2) {
        document.documentElement.classList.add('fold-lite');
        try { localStorage.setItem('tasbe7.fold', 'flat'); } catch (e) { }
      }
    });
  }

  /* تشغيل الورقة اللي بتخرج — نفس الحركة في القارئ وفي الرجوع لصفحة الساعات */
  /* لون الورقة: خلفية الصفحة على body مش على الصندوق اللي بيتنسخ */
  function pageBG() {
    var c = '';
    try { c = getComputedStyle(document.body).backgroundColor; } catch (e) { }
    if (!c || /rgba\(0, 0, 0, 0\)|transparent/.test(c)) { try { c = getComputedStyle(document.documentElement).backgroundColor; } catch (e) { } }
    return c || '#f6efe2';
  }

  /* تركيب الورقة: صفحة قديمة على مفصلة واحدة، حرفها الحر بيتقوّس،
     وظلّها بيقع على الصفحة اللي تحتها. */
  function buildLeaf(gh, DIR, lite) {
    var wrap = document.createElement('div');
    wrap.className = 'foldwrap ' + (DIR ? 'outF' : 'outB') + (lite ? ' lite' : '');
    var sheet = document.createElement('div');
    sheet.className = 'turnsheet';
    wrap.style.top = gh.top + 'px';
    wrap.style.height = gh.h + 'px';
    sheet.style.top = '0';
    sheet.style.left = gh.left + 'px';
    sheet.style.width = gh.w + 'px';
    sheet.style.height = gh.h + 'px';
    sheet.style.setProperty('--turn-back', pageBG());
    var shade = document.createElement('i');
    shade.className = 'turnshade';
    var leaf = document.createElement('div');
    leaf.className = 'turnleaf';
    var clip = document.createElement('div');
    clip.className = 'turnclip';
    var page = document.createElement('div');
    page.className = 'turnpage';
    var node = gh.node;
    node.style.position = 'absolute';
    node.style.top = '0';
    node.style.left = '0';
    node.style.width = '100%';
    node.style.height = '100%';
    node.style.margin = '0';
    node.style.overflow = 'hidden';
    node.style.background = pageBG();
    page.appendChild(node);
    clip.appendChild(page);
    leaf.appendChild(clip);
    var bk = document.createElement('div');
    bk.className = 'turnback';
    leaf.appendChild(bk);
    sheet.appendChild(shade);
    sheet.appendChild(leaf);
    wrap.appendChild(sheet);
    return { wrap: wrap, leaf: leaf };
  }

  /* تشغيل الورقة اللي بتخرج — نفس الحركة في القارئ وفي الرجوع لصفحة الساعات */
  function playGhost(ghArg) {
    var gh = ghArg || OUT; OUT = null;
    if (!gh || !gh.node || reducedMotion()) return;
    var made = buildLeaf(gh, gh.fwd, foldLite());
    document.body.appendChild(made.wrap);
    document.documentElement.classList.add('turning');
    samplePerf();
    /* مهلة إزالة الورقة = مدة الحركة الفعلية (من computed style) + ٦٠ms هامش */
    var foldMs = 1044;
    try {
      var ad = getComputedStyle(made.leaf).animationDuration || '';
      var sec = parseFloat(ad);
      if (!isNaN(sec) && sec > 0) foldMs = Math.round(sec * 1000) + 60;
    } catch (e) { }
    setTimeout(function () {
      if (made.wrap.parentNode) made.wrap.parentNode.removeChild(made.wrap);
      document.documentElement.classList.remove('turning');
    }, foldMs);
  }

  /* ---- سطر النسبة: الأب · العمل · الموضع · الشاهد · المصدر المنشور ---- */
  var AR_BOOKS = ['أر','مز','يو','مت','لو','مر','أع','رو','١كو','٢كو','كو','غل','أف','في','١تس','٢تس','١تي','٢تي','عب','يع','١بط','٢بط','١يو','٢يو','٣يو','يه','رؤ','دا','إش','أي','أم','جا','نش','صف','حج','زك','مل','حز','يون','ملا','١صم','٢صم','١مل','٢مل','عد','تث','خر','لا','يش','قض','را','عز','نح','أس','ها','عو','مي','حب','سي','بار','طو','١مك','٢مك','أش','حك','هو','يوئ','بط','تك','مرا','أشع','أشعيا','إشعياء','إرميا','أرميا','مزمور','مزامير','يوحنا','لوقا','متى','مرقس','أعمال','خروج','سيراخ','زكريا','أمثال','تكوين','عاموس','أيوب','هوشع','حكمة','حبقوق','مراثي','تثنية','عدد','لاويين','يشوع','قضاة','صموئيل','ملوك','أخبار','عزرا','نحميا','أستير','جامعة','نشيد','حزقيال','دانيال','يوئيل','عوبديا','يونان','ميخا','ناحوم','صفنيا','حجي','ملاخي','رومية','كورنثوس','غلاطية','أفسس','فيلبي','كولوسي','تسالونيكي','تيموثاوس','تيطس','فليمون','عبرانيين','يعقوب','بطرس','يهوذا','رؤيا'];
  function srcAuthor(title) {
    var m = String(title || '').match(/عظة\s+(?:لأبينا\s+القديس\s+|لأبينا\s+|للقديس\s+|ل)([^:]+?)\s+(?:في|بعد)\s/);
    if (!m) return '';
    var a = m[1].replace(/\s+/g, ' ').trim().replace(/شنوده/g, 'شنودة').replace(/فم الذهب/g, 'ذهبي الفم');
    if (/شنودة/.test(a) && !/رئيس المتوحدين/.test(a)) a += ' رئيس المتوحدين';
    return a;
  }
  var AR_ALIAS = {'يوحنا':'يو','متى':'مت','لوقا':'لو','مرقس':'مر','مزمور':'مز','مزامير':'مز','كولوسي':'كو','إشعياء':'أش','أشعياء':'أش','أشع':'أش','إرميا':'أر','أرميا':'أر','تكوين':'تك','خروج':'خر','أيوب':'أي','أمثال':'أم','حكمة':'حك','سيراخ':'سي','زكريا':'زك','عاموس':'عا','هوشع':'هو','يونان':'يون','حبقوق':'حب','مراثي':'مرا','أعمال':'أع','رومية':'رو','غلاطية':'غل','أفسس':'أف','فيلبي':'في','عبرانيين':'عب','يعقوب':'يع','بطرس':'بط','رؤيا':'رؤ','تثنية':'تث','عدد':'عد','لاويين':'لا','يشوع':'يش','قضاة':'قض','صموئيل':'صم','ملوك':'مل','أخبار':'أخ','عزرا':'عز','نحميا':'نح','أستير':'أس','جامعة':'جا','نشيد':'نش','حزقيال':'حز','دانيال':'دا','يوئيل':'يوئ','عوبديا':'عو','ميخا':'مي','ناحوم':'نا','صفنيا':'صف','حجي':'حج','ملاخي':'ملا','كورنثوس':'كو','تسالونيكي':'تس','تيموثاوس':'تي','تيطس':'تي','فليمون':'في','يهوذا':'يه'};
  function srcWitness(title, blocks) {
    var books = AR_BOOKS.join('|');
    var tail = '(?:\\s*[-–—]\\s*\\d+)?';
    var cont = '(?:\\s*[،,؛;]\\s*(?:(?:' + books + ')\\s*)?\\d+(?:\\s*:\\s*\\d+)?' + tail + ')*';
    var re = new RegExp('(?:^|[^\\u0621-\\u064A])((?:[١٢٣123]\\s*)?(?:' + books + ')\\s*\\d+\\s*:\\s*\\d+' + tail + cont + ')', 'g');
    var out = [], seen = {}, m;
    [String(title || '')].concat(blocks || []).slice(0, 25).forEach(function (p) {
      var s2 = String(p);
      re.lastIndex = 0;
      while ((m = re.exec(s2))) {
        var x = m[1].replace(/[–—]/g, '-').replace(/\s+/g, ' ')
          .replace(/\s*([:،,؛;])\s*/g, '$1 ')
          .replace(/\s*-\s*/g, '-')
          .replace(/([\u0621-\u064A])(\d)/g, '$1 $2')
          .trim();
        var ch = parseInt(String(x).replace(/^[^0-9]*/, ''), 10);
        if (ch > 150) continue;
        var bk = x.replace(/[0-9:؛,،-].*$/, '').replace(/^[١٢٣123]/, '');
        var key = (AR_ALIAS[bk] || bk) + '|' + x.replace(/[^0-9:؛,،-]/g, '');
        if (!seen[key]) { seen[key] = 1; out.push(x); }
      }
    });
    return out.slice(0, 6);
  }
  function srcBox(src, title, blocks) {
    if (!src) return '';
    var a = srcAuthor(title), w = srcWitness(title, blocks);
    var head = (a ? a + ' — ' : '') + (src.t || '');
    if (src.p) head += ' — ' + src.p;
    var h = '<div class="srcbox"><b>المصدر</b><span>' + esc(head) + '</span>';
    if (w.length) {
      var cw = '';
      w.forEach(function (x, k) {
        var chip = '<span class="cw" dir="ltr">' + esc(x) + '</span>';
        cw += (k ? '<span class="cgrp"><span class="csep">·</span>' + chip + '</span>' : '<span class="cgrp">' + chip + '</span>');
      });
      h += '<span class="srcv"><span class="svk">الشاهد</span><span class="cwrap">' + cw + '</span></span>';
    }
    if (src.u) h += '<a class="srclink" dir="ltr" href="' + ea(src.u) + '">' + esc(src.p || src.t || 'المصدر') + '</a>';
    return h + '</div>';
  }

  function secBar(title, n, body) {
    return '<section class="bd-sec"><button class="bd-sech" type="button" data-bdsec aria-expanded="true">' +
      '<span class="bd-sh">' + escT(title) + '</span>' +
      (n ? '<span class="bd-sc">' + arCount(n, ['فقرة', 'فقرتين', 'فقرات', 'فقرة']) + '</span>' : '') +
      '<span class="bd-chev">▾</span></button>' +
      '<div class="bd-secb">' + body + '</div></section>';
  }
  function parasHTML(blocks) {
    var h = '';
    (blocks || []).forEach(function (p) {
      var cls = /^[+٭]/.test(p) ? ' class="verse"' : '';
      h += '<p' + cls + '>' + renderPara(p) + '</p>';
    });
    return h;
  }
  function renderBlocks(title, blocks, src, ctxTitle) {
    var h = '';
    if (title) h += secBar(title, (blocks || []).length, parasHTML(blocks));
    else h += '<div class="bd-plain">' + parasHTML(blocks) + '</div>';
    if (src) h += srcBox(src, ctxTitle || title, blocks);
    return h;
  }

  function cleanPageTitle(t) {
    var x = String(t || '').replace(/^\s*\(\s*\d+\s*\)\s*/, '').trim();
    var m = x.match(/^\(([^()]+)\)$/);
    if (m) x = m[1].trim();
    return x;
  }

  function readerPages(secId, partId, cb) {
    var p = partOf(secId, partId);
    if (!p) return cb([]);
    if (p.kind === 'hour') {
      var first = ((p.groups || [])[0] || { items: [] }).items[0];
      if (!first) return cb([]);
      getJSON(dataURL(first.file)).then(function (j) {
        var item = null;
        (j.items || []).forEach(function (x) { if (x.id === first.id) item = x; });
        if (!item) return cb([]);
        var pages = (item.sections || []).map(function (s) {
          return { t: cleanPageTitle(s.t || item.title), b: s.b || [], src: item.src, file: first.file, id: first.id };
        });
        // «مقدمة كل ساعة» مش صلاة: بنلزقها فوق أول صلاة عشان القارئ يفتح على «أبانا الذي»
        if (pages.length > 1 && /مقدمة/.test(pages[0].t || '')) {
          pages[1] = { t: pages[1].t, b: (pages[0].b || []).concat(pages[1].b || []),
                       src: pages[1].src, file: pages[1].file, id: pages[1].id };
          pages.shift();
        }
        cb(pages);
      }).catch(function () { cb([]); });
      return;
    }
    var flat = [];
    (p.groups || []).forEach(function (g) { (g.items || []).forEach(function (it) { flat.push(it); }); });
    cb(flat.map(function (it) { return { t: cleanPageTitle(it.title), item: it, file: it.file, id: it.id }; }));
  }

  /* ---------------- صوت تقليب الورق: نفس ملف الجزء الرابع ونفس طريقة تشغيله ---------------- */
  var sfxEl = null, sfxLast = 0;
  /* أبونا (١٤ ديسمبر ٢٠٢٦، بعد الاستماع): الصوت يتشغّل بطوله الأصلي كما نزل من المصدر —
     مفيش تمديد ولا قصّ بالـplaybackRate. بنشغّل الملف زي ما هو وبنسيبه يكمل لآخره. */
  /* الفهرس كان جوّه #view، و#view عليها animation/transform فبتكسر position:fixed
     فيطلع الشيت بره الشاشة. بننقله لـbody مرة واحدة. */
  function hoistSheet() {
    try {
      var sh = document.getElementById('rdsheet');
      if (sh && sh.parentNode && sh.parentNode !== document.body) document.body.appendChild(sh);
    } catch (e) { }
  }
  function sfxGet() { if (!sfxEl) sfxEl = document.getElementById('sfxTurn'); return sfxEl; }
  function turnSound() {
    if (!settings().snd) return;
    var a = sfxGet();
    if (!a) return;
    a.volume = FLIP_VOLUME;                           /* صوت التقليب — الرقم في FLIP_VOLUME فوق، من غير أي مساس بباقي الأصوات */
    var now = Date.now();
    if (now - sfxLast < 170) return;          /* صوت واحد في المرة */
    sfxLast = now;
    try { a.pause(); a.currentTime = 0; } catch (e) { }
    var p = a.play();
    if (p && p.catch) p.catch(function () { });   /* iOS بيمنع قبل أول لمسة: نسكت وخلاص */
  }

  /* ---- أقسام صفحة الصلاة: مقدمة · مزامير · الإنجيل · القطع · الختام ---- */
  function isCutPage(t) { return String(t || '').replace(/\s+/g, '') === 'القطع'; }
  function isGospelPage(t) { return /إنجيل/.test(String(t || '')); }
  function isPsalmPage(t) { return /مزمور/.test(String(t || '')); }

  function partsOfRange(pages, from, to) {
    var startAfter = from, i, t;
    for (i = from; i <= to; i++) { if (/^بدء صلاة|^بدء الصلاة/.test(pages[i].t || '')) { startAfter = i; break; } }
    var firstPsalm = -1, firstGospel = -1, firstCut = -1, lastCut = -1;
    for (i = startAfter + 1; i <= to; i++) {
      t = pages[i].t;
      if (firstCut < 0) {
        if (firstPsalm < 0 && isPsalmPage(t)) firstPsalm = i;
        if (firstGospel < 0 && isGospelPage(t)) firstGospel = i;
      }
      if (isCutPage(t)) { if (firstCut < 0) firstCut = i; lastCut = i; }
    }
    var psalmEnd = (firstGospel > -1 ? firstGospel - 1 : (firstCut > -1 ? firstCut - 1 : to));
    var introEnd = (firstPsalm > -1 ? firstPsalm - 1 : psalmEnd);
    var out = [];
    var push = function (title, a, b) { if (a <= b) out.push({ title: title, from: a, to: b }); };
    push('مقدمة', from, introEnd);
    push('مزامير', introEnd + 1, psalmEnd);
    if (firstGospel > -1) push('الإنجيل', firstGospel, (firstCut > -1 ? firstCut - 1 : to));
    if (firstCut > -1) push('القطع', firstCut, lastCut);
    if (lastCut > -1) push('الختام', lastCut + 1, to);
    if (!out.length) out.push({ title: 'الصفحات', from: from, to: to });
    return out;
  }

  function hourServices(pages) {
    var starts = [];
    pages.forEach(function (pg, i) { if (/^بدء صلاة|^بدء الصلاة/.test(pg.t || '')) starts.push(i); });
    if (starts.length < 2) return [{ title: '', from: 0, to: pages.length - 1 }];
    var out = [{ title: 'الخدمة الأولى', from: 0, to: starts[1] - 1 }];
    for (var k = 1; k < starts.length; k++) {
      out.push({ title: 'الخدمة ' + (k === 1 ? 'الثانية' : 'الثالثة'),
                 from: starts[k], to: (k + 1 < starts.length ? starts[k + 1] - 1 : pages.length - 1) });
    }
    return out;
  }

  function partIndexOf(i) {
    if (!RD || !RD.parts) return 0;
    for (var k = 0; k < RD.parts.length; k++) { if (i >= RD.parts[k].from && i <= RD.parts[k].to) return k; }
    return 0;
  }

  function renderParts() {
    var box = document.getElementById('rdparts');
    if (!box || !RD) return;
    var h = '';
    if (RD.svcs && RD.svcs.length > 1) {
      h += '<div class="rdpartrow rdsvcrow">';
      RD.svcs.forEach(function (s, k) {
        h += '<button type="button" class="rdpart' + (k === RD.svc ? ' on' : '') + '" data-rd="svc" data-svc="' + k + '">' + esc(s.title) + '</button>';
      });
      h += '</div>';
    }
    h += '<div class="rdpartrow">';
    (RD.parts || []).forEach(function (p, k) {
      h += '<button type="button" class="rdpart' + (k === RD.pi ? ' on' : '') + '" data-rd="part" data-pi="' + k + '">' + esc(p.title) + '</button>';
    });
    h += '</div>';
    box.innerHTML = h;
  }

  function readerJump(i) {
    if (!RD) return;
    if (i !== RD.i) { turnSound(); captureOut(i > RD.i); }
    var href = '#/r/' + RD.sec + '/' + RD.part + '/' + i;
    if (location.hash === href) { RD.i = i; RD.pi = partIndexOf(i); showPage(i); }
    else location.hash = href;
  }

  function readerView(secId, partId, idx) {
    var sec = sectionOf(secId), p = partOf(secId, partId);
    if (!sec || !p) return '<div class="empty">القسم غير موجود. <a href="#/">ارجع للبيت</a></div>';
    var h = bar(p.title, p.sub || '', '#/', toolButtons(null));
    var navLbl = sec.id === 'agpeya' ? 'الساعات' : (sec.id === 'pascha' ? 'الأيام' : 'الأقسام');
    h += '<div class="rdtop"><div class="rdparts" id="rdparts"></div></div>';
    h += '<div class="reading" id="reading"><div class="loading">بنجهّز الصفحة…</div></div>';
    h += '<div class="rdtools">' +
      '<button class="rdidx" type="button" data-rd="toc">الفهرس</button>' +
      '<button class="rdidx" type="button" data-rd="find">بحث في الصفحة</button>' +
      '<button class="rdidx" type="button" data-rd="share">مشاركة</button>' +
      '<button class="rdidx" type="button" data-rd="lh" id="rdlh">تباعد: ' + lhOf(settings()).n + '</button>' +
      '<button class="rdidx' + (settings().snd ? ' on' : '') + '" type="button" data-rd="snd" id="rdsnd">' + (settings().snd ? 'الصوت: مفتوح' : 'الصوت: مسكوت') + '</button></div>' +
      '<div class="rdfind" id="rdfind" hidden><input id="rdfq" type="search" placeholder="دوّر في الصفحة دي…" aria-label="بحث في الصفحة"><button type="button" class="rdidx" data-rd="findgo">دوّر</button><span id="rdfn"></span></div>';
    h += '<div class="rdsheet" id="rdsheet" hidden><div class="rdsheet-in"><div class="rdsheet-h"><b>الفهرس</b><button class="inl-x" type="button" data-rd="toc">إغلاق</button></div><div id="rdtoc"></div></div></div>';
    h += '<div class="pager rdpager">' +
      '<button class="rdbtn" type="button" data-rd="prev">‹ السابق</button>' +
      '<button class="rdbtn" type="button" data-rd="next">التالي ›</button></div>';
    pendingReader = { sec: secId, part: partId, idx: idx || 0 };
    return h;
  }

  function partsList(sec, curId, lbl) {
    var h = '<div class="rdtoc-h">' + esc(lbl) + ' <span>' + (sec.parts || []).length + '</span></div>';
    h += '<div class="tocgrid">';
    (sec.parts || []).forEach(function (p, i) {
      h += '<a class="tocn' + (p.id === curId ? ' on' : '') + '" href="#/r/' + sec.id + '/' + p.id + '/0" title="' + escQ(p.title) + '">' + (i + 1) + '</a>';
    });
    return h + '</div>';
  }

  function buildToc() {
    var box = document.getElementById('rdtoc');
    if (!box || !RD) return;
    var h = '<div class="rdtoc-h">صفحات «' + esc(RD.partTitle) + '» <span>' + RD.pages.length + '</span></div>';
    var parts = RD.parts || [{ title: '', from: 0, to: RD.pages.length - 1 }];
    parts.forEach(function (pt) {
      h += '<div class="rdtoc-sub">' + esc(pt.title) + ' <span>' + (pt.to - pt.from + 1) + '</span></div>';
      h += '<div class="tocgrid">';
      for (var i = pt.from; i <= pt.to; i++) {
        h += '<a class="tocn' + (i === RD.i ? ' on' : '') + '" href="#/r/' + RD.sec + '/' + RD.part + '/' + i + '" title="' + escQ(RD.pages[i].t) + '">' + (i - pt.from + 1) + '</a>';
      }
      h += '</div>';
    });
    box.innerHTML = h;
  }

  function pageHead(pg, i) {
    if (!RD) return '';
    var part = (RD.parts || [])[RD.pi] || { from: 0, to: RD.pages.length - 1 };
    var pos = RD.sec === 'agpeya'
      ? ((i + 1) + ' من ' + RD.pages.length)
      : ((i - part.from + 1) + ' من ' + (part.to - part.from + 1));
    var sub = (part.title && part.title !== pg.t) ? part.title : '';
    return '<div class="bd-head"><div class="bd-dates">' +
      '<div class="bd-dt"><b>' + escT(RD.partTitle || '') + '</b>' + (sub ? '<span>' + escT(sub) + '</span>' : '') + '</div>' +
      '<div class="bd-dt"><b>' + esc(pos) + '</b><span>الصفحة</span></div>' +
      '</div></div>';
  }

  function showPage(i) {
    if (!RD || !RD.pages.length) return;
    hoistSheet();
    var box = document.getElementById('reading');
    if (!box) return;
    RD.i = i;
    var pg = RD.pages[i];
    var part = (RD.parts || [])[RD.pi] || { from: 0, to: RD.pages.length - 1 };
    var pos = document.getElementById('rdpos');
    if (pos) {
      if (RD.sec === 'agpeya') {
        pos.textContent = (i + 1) + ' من ' + RD.pages.length + (i === RD.pages.length - 1 ? ' — آخر الساعة' : '');
      } else {
        pos.textContent = (i - part.from + 1) + ' من ' + (part.to - part.from + 1) + (i === part.to ? ' — آخر القسم' : '');
      }
    }
    renderParts();
    var tt = document.querySelector('.appbar .tt b'), tti = document.querySelector('.appbar .tt i');
    if (RD.sec === 'agpeya') {
      var pt = (RD.parts || [])[RD.pi] || {};
      if (tt) tt.innerHTML = escT(RD.partTitle || 'الأجبية');
      if (tti) {
        var subT = (pt.title && pg.t && pt.title !== pg.t) ? (pt.title + ' · ' + pg.t) : (pt.title || pg.t || '');
        tti.innerHTML = escT(subT);
      }
    } else if (tt) tt.innerHTML = escT(pg.t);
    var prev = document.querySelector('[data-rd="prev"]'), next = document.querySelector('[data-rd="next"]');
    /* الأجبية: التقليب متواصل جوه الساعة، وآخر صفحة «التالي» بترجع لصفحة الساعات */
    var hourFlow = (RD.sec === 'agpeya');
    if (prev) prev.disabled = !hourFlow && (i <= part.from);
    if (next) {
      next.disabled = !hourFlow && (i >= part.to);
      next.textContent = 'التالي ›';
    }
    save(K_RESUME, { f: pg.file, i: pg.id, t: pg.t, s: RD.partTitle, sec: RD.sec, p: RD.part, n: i, tot: RD.pages.length, at: Date.now() });
    var paint = function (html) {
      var longT = String(pg.t || '').length > 28;
      var gh = OUT; OUT = null;
      var back = gh ? !gh.fwd : (typeof RD._pi === 'number' && i < RD._pi);
      RD._pi = i;
      var old = document.querySelector('.rdghost');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      box.innerHTML = pageHead(pg, i) + html;
      box.classList.remove('turn', 'turnb', 'turninR', 'turninL');
      void box.offsetWidth;
      window.scrollTo(0, 0);
      if (gh && gh.node && !reducedMotion()) {
        box.classList.add(back ? 'turninL' : 'turninR');
        playGhost(gh);
      }
      var st = document.querySelector('[data-act="mark"]');
      if (st) st.classList.toggle('on', isMarked(pg.file, pg.id));
    };
    if (pg.b) {
      paint(renderBlocks(pg.t, pg.b, pg.src, pg.t));
      buildToc();
      return;
    }
    box.innerHTML = '<div class="loading">بنجهّز الصفحة…</div>';
    getJSON(dataURL(pg.file)).then(function (j) {
      var item = null;
      (j.items || []).forEach(function (x) { if (x.id === pg.item.id) item = x; });
      if (!item) throw new Error('missing');
      paint(renderItem(item));
      buildToc();
    }).catch(function () { box.innerHTML = '<div class="empty">النص ما اتحمّلش. جرّب تفتح الصفحة تاني.</div>'; });
  }

  function readerBoot(spec) {
    var p = partOf(spec.sec, spec.part);
    readerPages(spec.sec, spec.part, function (pages) {
      if (!pages.length) {
        var b = document.getElementById('reading');
        if (b) b.innerHTML = '<div class="empty">مفيش صفحات في القسم ده.</div>';
        return;
      }
      var svcs = (spec.part === 'midnight') ? hourServices(pages) : [{ title: '', from: 0, to: pages.length - 1 }];
      var startI = (spec.idx === -1) ? (pages.length - 1) : Math.max(0, Math.min(spec.idx || 0, pages.length - 1));
      RD = { sec: spec.sec, part: spec.part, partTitle: p ? p.title : '', pages: pages,
             i: startI,
             svc: 0, svcs: svcs,
             partsBySvc: svcs.map(function (s) { return partsOfRange(pages, s.from, s.to); }),
             unit: p && p.kind === 'hour' ? 'صلاة في ' + (p.title || '') : 'صفحة' };
      /* الخدمة الصح: نصف الليل ثلاث خدمات، فلازم نعرف إحنا في أنهي واحدة */
      for (var sk = 0; sk < svcs.length; sk++) {
        if (startI >= svcs[sk].from && startI <= svcs[sk].to) { RD.svc = sk; break; }
      }
      RD.parts = RD.partsBySvc[RD.svc] || RD.partsBySvc[0];
      RD.pi = partIndexOf(RD.i);
      showPage(RD.i);
    });
  }

  function clearHl() {
    var box = document.getElementById('reading');
    if (!box) return;
    box.querySelectorAll('mark.hl').forEach(function (m) {
      var t = document.createTextNode(m.textContent);
      m.parentNode.replaceChild(t, m);
    });
    box.normalize();
  }

  function findInPage() {
    var q = (document.getElementById('rdfq') || {}).value || '';
    var out = document.getElementById('rdfn');
    clearHl();
    q = q.trim();
    if (q.length < 2) { if (out) out.textContent = ''; return; }
    var box = document.getElementById('reading');
    if (!box) return;
    var norm = function (t) { return String(t).replace(/[\u064B-\u0652\u0640]/g, ''); };
    var needle = norm(q), n = 0, first = null;
    var walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(function (node) {
      var txt = node.nodeValue || '';
      var hay = norm(txt);
      var i = hay.indexOf(needle);
      if (i < 0) return;
      var frag = document.createDocumentFragment();
      var last = 0;
      while (i > -1) {
        if (i > last) frag.appendChild(document.createTextNode(txt.slice(last, i)));
        var m = document.createElement('mark');
        m.className = 'hl';
        m.textContent = txt.slice(i, i + needle.length);
        frag.appendChild(m);
        if (!first) first = m;
        n++;
        last = i + needle.length;
        i = hay.indexOf(needle, last);
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
    if (out) out.textContent = n ? arCount(n, ['نتيجة', 'نتيجتين', 'نتائج', 'نتيجة']) : 'مفيش';
    if (first && first.scrollIntoView) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function sharePage() {
    var t = (document.querySelector('.appbar .tt b') || {}).textContent || 'تسبيح';
    var url = location.href;
    if (navigator.share) {
      navigator.share({ title: t, text: t + ' — تسبيح', url: url }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () { toast('اتنسخ لينك الصفحة'); }).catch(function () {});
    }
  }

  function toast(msg) {
    var el = document.createElement('div');
    el.className = 'toast show';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.remove('show'); }, 1600);
    setTimeout(function () { el.remove(); }, 2200);
  }

  function readerGo(d) {
    if (!RD) return;
    var part = (RD.parts || [])[RD.pi] || { from: 0, to: RD.pages.length - 1 };
    var i = RD.i + d;
    var hour = (RD.sec === 'agpeya');     /* جوه الساعة: مفيش وقفة بين مقدمة/مزامير/إنجيل/قطع/ختام */
    var lo = hour ? 0 : part.from, hi = hour ? RD.pages.length - 1 : part.to;
    if (i >= lo && i <= hi) { readerJump(i); return; }
    if (!hour) return;
    /* خلصت الساعة (أو إحنا في أولها): نرجع لصفحة الساعات */
    turnSound(); captureOut(d > 0);
    location.hash = '#/s/' + RD.sec;
  }

  /* النص القبطي بيتعزل في بلوك لوحده (dir=ltr) عشان ما يتلخبطش جوّه السطر العربي */
  var RXC = /([\u2C80-\u2CFF\u03E2-\u03EF]+(?:[ \u00A0]+[\u2C80-\u2CFF\u03E2-\u03EF]+)*|[A-Za-z][A-Za-z0-9 ''’\-;:,.\/]*[A-Za-z0-9.;:])/;
  function wrapLatin(raw) {
    var parts = String(raw).split(RXC);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg) continue;
      if (i % 2 === 0) { out += escT(seg); continue; }
      out += /^[\u2C80-\u2CFF\u03E2-\u03EF]/.test(seg)
        ? '<span class="cop" dir="ltr">' + esc(seg) + '</span>'
        : '<span class="lat" dir="ltr">' + esc(seg) + '</span>';
    }
    return out;
  }
  /* القبطي فوق والنطق العربي تحته — زي كتب الكنيسة (قرار أبونا ١٤/١٢) */
  var RCOP = /<span class="cop" dir="ltr">[\s\S]*?<\/span>/g;
  function copticFirst(html) {
    if (html.indexOf('class="cop"') < 0) return html;
    var spans = [], m;
    RCOP.lastIndex = 0;
    while ((m = RCOP.exec(html))) spans.push(m[0]);
    if (!spans.length) return html;
    var rest = html.replace(RCOP, '').replace(/[\s\u00A0]+$/, '');
    return spans.join('') + rest;
  }
  function renderPara(p) {
    var urlRe = /((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s)]+)/i;
    p = p.replace(/\(\s*((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s)]+)\s*\)/gi, ' $1 ');
    if (urlRe.test(p)) {
      var parts = p.split(urlRe);
      var out = '';
      for (var i = 0; i < parts.length; i++) {
        var seg = parts[i];
        if (!seg) continue;
        if (i > 0 && i < parts.length - 1) {
          seg = seg.replace(/[\s(\[]+$/, ' ');
        }
        if (i > 0 && !/^https?:\/\//.test(seg)) {
          seg = seg.replace(/^[)\]]+/, '');
        }
        if (/^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\//i.test(seg)) {
          var href = /^https?:\/\//i.test(seg) ? seg : 'https://' + seg;
          out += '<span class="srcwrap" dir="ltr"><a class="srclink" href="' + ea(href) + '">' + esc(href) + '</a></span>';
        } else {
          out += wrapLatin(seg);
        }
      }
      return copticFirst(out);
    }
    return copticFirst(wrapLatin(p));
  }
  function renderItem(item, meta) {
    var secs = (item.sections || []).slice();
    if (secs.length && secs[0].b && secs[0].b.length && String(secs[0].b[0]).trim() === String(item.title).trim()) {
      secs[0] = { t: secs[0].t, b: secs[0].b.slice(1) };
      if (!secs[0].b.length) secs = secs.slice(1);
    }
    var multi = secs.length > 1;
    var h = '';
    if (multi) h += '<h2 class="bd-title">' + escT(item.title) + '</h2>';
    if (secs.length > 5) {
      h += '<details class="toc"><summary>محتوى الصفحة (' + secs.length + ')</summary><div class="toclist">';
      secs.forEach(function (s, i) {
        if (!s.t) return;
        h += '<a href="#bdsec-' + i + '">' + esc(s.t) + '</a>';
      });
      h += '</div></details>';
    }
    var allB = [];
    secs.forEach(function (s) {
      (s.b || []).forEach(function (p) { allB.push(p); });
      var t = (s.t && s.t !== item.title) ? s.t : (multi ? '' : (s.t || item.title));
      if (t) h += secBar(t, (s.b || []).length, parasHTML(s.b));
      else h += '<div class="bd-plain">' + parasHTML(s.b) + '</div>';
    });
    if (item.src) h += srcBox(item.src, item.title, allB);
    return h;
  }

  function itemView(secId, partId, file, itemId) {
    var p = partOf(secId, partId);
    var backHref = '#/p/' + secId + '/' + partId;
    var flat = [];
    if (p) (p.groups || []).forEach(function (g) { g.items.forEach(function (it) { flat.push(it); }); });
    var pos = -1;
    for (var i = 0; i < flat.length; i++) if (flat[i].id === itemId && flat[i].file === file) pos = i;
    var title = pos >= 0 ? flat[pos].title : '…';
    var marked = isMarked(file, itemId);
    var h = bar(title, p ? p.title : '', backHref, toolButtons(marked));
    if (pos < 0) return h + '<div class="empty">الصفحة غير موجودة.</div>';
    h += '<div class="reading" id="reading"><div class="loading">بنجهّز النص…</div></div>';
    var prev = flat[pos - 1], next = flat[pos + 1];
    h += '<div class="pager">';
    h += prev ? '<a href="' + itemHref(prev.file, prev.id, secId, partId) + '"><span>السابق</span><b>' + esc(prev.title) + '</b></a>'
      : '<a class="dis"><span>السابق</span><b>—</b></a>';
    h += next ? '<a href="' + itemHref(next.file, next.id, secId, partId) + '"><span>التالي</span><b>' + esc(next.title) + '</b></a>'
      : '<a class="dis"><span>التالي</span><b>—</b></a>';
    h += '</div>';
    return h;
  }

  function aboutView() {
    var single = (IDX.sections || []).length === 1;
    var h = bar('عن التطبيق', IDX.sections[0].title, '#/', '');
    h += '<div class="reading">';
    if (single) {
      h += '<h2>إيه اللي جوه الأجبية</h2>' +
        '<p>الصلوات السبع وصلاتا النوم والستار، كل ساعة بنصها الكامل: مقدمة الساعة، الصلاة الربانية، صلاة الشكر، المزمور الخمسون، مزامير الساعة بنصها، الإنجيل، القطع، الثلاث تقديسات، قانون الإيمان، التحليل، والطلبة.</p>' +
        '<p>نصف الليل بخدماته الثلاث، وصلاة الستار بكل مزاميرها.</p>';
    } else {
      h += '<h2>إيه اللي جوه تسبيح</h2>' +
        '<p>الأجبية: الصلوات السبع وصلاتا النوم والستار، كل ساعة بنصها الكامل — مقدمة الساعة، الصلاة الربانية، صلاة الشكر، المزمور الخمسون، مزامير الساعة، الإنجيل، القطع، الثلاث تقديسات، قانون الإيمان، التحليل، والطلبة.</p>' +
        '<p>التسبحة: ترتيب نصف الليل وعشية وباكر، والإبصلمودية السنوية كاملة (الهوسات واللبش، الثيؤطوكيات، الذكصولوجيات، أرباع الناقوس، الإبصاليات)، والإبصلمودية الكيهكية.</p>' +
        '<p>البصخة: أسبوع الآلام كامل من سبت لعازر إلى سبت النور — الساعات وقراءاتها بنصها، والتأمل، وهدف اليوم، والعظات المختارة، وسند كل عنصر. النسخة دي منقولة بالكامل من «عظات يومية» (القطمارس) بنفس إخراجه.</p>';
    }
    h += '<h2>المنهج</h2>' +
      '<p>«تسبيح» بيتكلم بلسان الكنيسة القبطية الأرثوذكسية المصرية: نصوصها وطقوسها، وحكم آبائها وعلمائها وقديسيها ومدافعيها، من مار مرقس الرسول لحد البابا تواضروس الثاني.</p>' +
      '<p>كل نص في التطبيق منسوب: الأب أو المؤلف، والعمل، والموضع، والشاهد (الفصل والعدد) لو كان قراءة، والمصدر المنشور اللي اتنقل منه. ومفيش نص بلا مصدر.</p>' +
      '<h2>المصادر</h2>' +
      '<p>النصوص: المصدر — الأجبية، والإبصلمودية السنوية والكيهكية، ودلال أسبوع الآلام. وتحت كل صفحة سطر بالنسبة كامل وموضعه ورابطه.</p>' +
      '<p>ترتيب التسبحة (عشية، نصف الليل، باكر): كتاب «تسبحة عشية» للقمص تادرس يعقوب ملطي على المصدر هو الأساس، وموقع tasbeha.org — «The Arrangement of the Holy Psalmody» — مراجعة تانية.</p>' +
      '<h2>اللي لسه بلا سند</h2>' +
      '<p>عناصر هدف اليوم في أيام البصخة لسه بلا سند آبائي في المصدر نفسه، وبتظهر «بلا سند» زي ما هي في «عظات يومية».</p>' +
      '<h2>ملاحظة</h2>' +
      '<p>لو فيه طبعة تانية أو رواية مختلفة لصلاة معينة، بلّغني وأنا أضيفها كاختيار منفصل من غير ما أدمجها في النص الأصلي.</p>' +
      '<p>التطبيق بيشتغل بدون إنترنت بعد أول فتح.</p></div>';
    return h;
  }

  /* ---------------- البصخة: أسبوع الآلام كامل من «عظات يومية» ----------------
     النسخة دي منقولة بالكامل من داتا كاتامارس (الساعات وقراءاتها بنصها، والتأمل،
     وهدف اليوم، والعظات المختارة وسند كل عنصر). الشكل نفس كاتامارس: شريط ذهبي،
     كبسولات، ومربعات قراءات. الهوية هوية تسبيح: عمود واحد، تكبير الخط، RTL،
     وأرقام إنجليزية إلا مراجع الآيات. مفيش أي طلب شبكة في مسار القراءة:
     الملفات كلها في data/pascha-week ومحفوظة في الـSW. */
  var PW = null, PW_DAYS = {}, PW_REQ = {};
  var PW_IDS = ['lazarus', 'palm', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function pwIndex() {
    if (PW) return Promise.resolve(PW);
    return getJSON('data/pascha-week/index.json').then(function (j) { PW = j; return PW; });
  }
  function pwDay(id) {
    if (PW_DAYS[id]) return Promise.resolve(PW_DAYS[id]);
    if (PW_REQ[id]) return PW_REQ[id];
    PW_REQ[id] = getJSON('data/pascha-week/' + id + '.json')
      .then(function (j) { PW_DAYS[id] = j; delete PW_REQ[id]; return j; })
      .catch(function (e) { delete PW_REQ[id]; throw e; });
    return PW_REQ[id];
  }
  function arN(n, f) { return arCount(n, f); }
  var PW_DAY = ['قراءة', 'قراءتين', 'قراءات', 'قراءة'];
  var PW_MED = ['نقطة تأمل', 'نقطتي تأمل', 'نقاط تأمل', 'نقطة تأمل'];
  var PW_EL = ['عنصر', 'عنصرين', 'عناصر', 'عنصرًا'];
  var PW_SER = ['عظة', 'عظتين', 'عظات', 'عظة'];

  function pdayHead(d) {
    var c = String(d.coptic || '').split(' ');
    var g = String(d.gregorian || '').split(' ');
    var copticDay = c.slice(0, 2).join(' '), copticYear = c.slice(2).join(' ');
    var gregDay = g.slice(0, 2).join(' '), gregYear = g.slice(2).join(' ');
    var tags = '<span class="p-pill">' + esc(d.weekday || '') + '</span>';
    tags += '<span class="p-pill">' + (d.inWeek ? 'أسبوع الآلام' : 'سبت لعازر — خارج الأسبوع') + '</span>';
    if (d.inWeek) tags += '<span class="p-pill">اليوم ' + (d.order - 1) + ' من 7</span>';
    var n = d.counts || {};
    var sum = [];
    sum.push(arN(n.hours || 0, ['ساعة', 'ساعتين', 'ساعات', 'ساعة']));
    sum.push(arN(n.readings || 0, PW_DAY));
    sum.push(arN(n.withMed || 0, PW_MED));
    sum.push(arN(n.goalElements || 0, PW_EL) + ' في هدف اليوم');
    sum.push(arN(n.sermons || 0, PW_SER));
    return '<div class="p-head">' +
      '<div class="p-dates">' +
      '<div class="p-dt"><b>' + esc(copticDay) + '</b><span>' + esc(copticYear) + ' ق</span></div>' +
      '<div class="p-dt"><b>' + esc(gregDay) + '</b><span>' + esc(gregYear) + ' م</span></div>' +
      '</div>' +
      '<div class="p-tags">' + tags + '</div>' +
      '<p class="p-sum">' + esc(sum.join(' · ')) + '</p>' +
      '</div>';
  }

  function pdayTile(d, hi, ri, r) {
    var refs = r.passages.map(function (p) { return '<span>' + esc(p.refText) + '</span>'; }).join('');
    return '<button class="p-rd" type="button" data-p="rd" data-h="' + hi + '" data-i="' + ri + '">' +
      '<span class="p-k">' + esc(r.label) + '</span>' +
      '<span class="p-refs">' + refs + '</span></button>';
  }

  function pdayHours(d) {
    var h = '';
    (d.hours || []).forEach(function (hr, hi) {
      var tiles = (hr.readings || []).map(function (r, ri) { return pdayTile(d, hi, ri, r); }).join('');
      var n2 = (hr.readings || []).length;
      h += '<section class="p-sec">' +
        '<button class="p-sech" type="button" data-p="sec" aria-expanded="true">' +
        '<span class="p-sh">' + esc(hr.name) + '</span>' +
        '<span class="p-sc">' + esc(arN((hr.readings || []).length, PW_DAY)) + '</span>' +
        '<span class="p-chev">▾</span></button>' +
        '<div class="p-secb"><div class="p-tiles' + (n2 <= 2 ? ' p-t2' : '') + '">' + tiles + '</div>' +
        '<div class="p-panel" hidden></div></div></section>';
    });
    return h;
  }

  function pdayReadingHtml(r) {
    var h = '<div class="p-phead"><b>' + esc(r.label) + '</b><span>' + esc(r.ref) + '</span>' +
      '<button class="p-x" type="button" data-p="close" aria-label="إغلاق">✕</button></div>';
    if (r.intro) h += '<p class="p-intro">' + esc(r.intro) + '</p>';
    (r.passages || []).forEach(function (p) {
      h += '<div class="p-ps"><div class="p-ref">' + esc(p.refText) + '</div>';
      if (!p.verses || !p.verses.length) {
        h += '<p class="p-none">النص غير متوفر حاليًا لهذه القراءة.</p>';
      } else {
        p.verses.forEach(function (v) {
          if (v.brk) h += '<div class="p-ref">الإصحاح ' + v.ch + '</div>';
          h += '<p><sup>' + v.v + '</sup>' + esc(v.t) + '</p>';
        });
      }
      h += '</div>';
    });
    if (r.outro) h += '<p class="p-outro">' + esc(r.outro) + '</p>';
    return h;
  }

  function pdayMed(d) {
    var rows = '', n = 0;
    (d.hours || []).forEach(function (hr) {
      var inner = '';
      (hr.readings || []).forEach(function (r) {
        if (!r.med || !r.med.length) return;
        n++;
        inner += '<div class="p-refl"><div class="p-rh"><b>' + esc(r.label) + '</b><span>' + esc(r.ref) + '</span></div>' +
          r.med.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>';
      });
      if (inner) rows += '<h4 class="p-rsec">' + esc(hr.name) + '</h4>' + inner;
    });
    if (!n) return null;
    return { b: '<button class="p-btn" type="button" data-p="cap" data-cap="med" aria-expanded="false">' +
      '<span class="p-sh">تأمل</span><span class="p-sc">' + esc(arN(n, PW_MED)) + '</span><span class="p-chev">▾</span></button>',
      x: '<div class="p-box" data-box="med">' + rows + '</div>' };
  }

  function pdayGoal(d) {
    var g = d.goal;
    if (!g) return null;
    var els = (g.elements || []).map(function (e) {
      var ok = e.support && e.support.type === 'father';
      var badge = ok ? '<span class="p-gb ok">سند آبائي</span>' : '<span class="p-gb no">بلا سند</span>';
      var work = ok ? String(e.support.work || '').trim() : '';
      var src = ok ? String(e.support.source || '').trim() : '';
      var host = src ? src.replace(/^https?:\/\/([^\/]+).*$/, '$1') : '';
      var q = ok ? '<div class="p-gq" hidden><p class="p-gqt">«' + esc(e.support.quote) + '»</p>' +
        '<p class="p-gfa">' + esc(e.support.father) + (work ? ' · ' + esc(work) : '') +
        (e.support.range ? ' · ' + esc(e.support.range) : '') + '</p>' +
        (src ? '<p class="p-gsrc">المصدر: <a href="' + ea(src) + '" target="_blank" rel="noopener noreferrer">' + esc(host) + '</a></p>' : '') +
        '</div>' : '';
      var tog = ok ? '<button class="p-gtog" type="button" data-p="gq" aria-expanded="false">الاقتباس</button>' : '';
      return '<li class="p-gel' + (ok ? '' : ' nq') + '">' +
        '<div class="p-gehead"><span class="p-gslot">' + esc(e.slot) + '</span>' +
        '<span class="p-gref">' + esc(e.ref) + '</span>' + badge + tog + '</div>' +
        '<p class="p-getext">' + esc(e.text) + '</p>' + q + '</li>';
    }).join('');
    var n = (g.elements || []).length;
    var hb = '<button class="p-btn" type="button" data-p="cap" data-cap="goal" aria-expanded="false">' +
      '<span class="p-sh">الهدف</span><span class="p-sc">' + esc(arN(n, PW_EL)) + '</span><span class="p-chev">▾</span></button>';
    var h = '<div class="p-box" data-box="goal">';
    if (g.month && g.monthText) h += '<p class="p-month">هدف شهر ' + esc(g.month) + ': ' + esc(g.monthText) + '</p>';
    h += '<p class="p-goal">' + esc(g.text) + '</p>' +
      (g.direction ? '<p class="p-dir">' + esc(g.direction) + '</p>' : '') +
      '<ul class="p-glist">' + els + '</ul></div>';
    return { b: hb, x: h };
  }

  function pdaySerm(d) {
    var ss = d.sermons || [];
    if (!ss.length) return null;
    var cards = ss.map(function (s, i) {
      return '<button class="p-selcard" type="button" data-p="serm" data-i="' + i + '">' +
        '<span class="p-sn">' + (i + 1) + '</span><span class="p-st">' + esc(s.t) + '</span></button>';
    }).join('');
    return { b: '<button class="p-btn" type="button" data-p="cap" data-cap="serm" aria-expanded="false">' +
      '<span class="p-sh">العظة</span><span class="p-sc">' + esc(arN(ss.length, PW_SER)) + '</span><span class="p-chev">▾</span></button>',
      x: '<div class="p-box" data-box="serm"><p class="p-line">' + esc(arN(ss.length, PW_SER)) + ' مختارة من قراءات اليوم، كل عظة تفتح عناصرها</p>' +
      '<div class="p-selgrid">' + cards + '</div><div class="p-sermpanel" hidden></div></div>' };
  }

  function pdaySermHtml(s) {
    var body = (s.items || []).map(function (it) {
      var q = it.q ? '<div class="p-sq"><p class="p-sqt">«' + esc(it.q) + '»</p>' + (it.fa ? '<p class="p-sfa">' + esc(it.fa) + '</p>' : '') + '</div>' : '';
      return '<article class="p-sel">' +
        '<div class="p-selhead"><p class="p-selk">' + esc(it.slot || '') + '</p>' +
        (it.ref ? '<p class="p-sref">' + esc(it.ref) + '</p>' : '') + '</div>' +
        (it.gl ? '<p class="p-sgl">' + esc(it.gl) + '</p>' : '') +
        (it.verse ? '<p class="p-sv">' + esc(it.verse) + '</p>' : '') +
        (it.x ? '<p class="p-sx">' + esc(it.x) + '</p>' : '') + q + '</article>';
    }).join('');
    return '<div class="p-shead"><button class="p-x" type="button" data-p="sclose" aria-label="إغلاق">✕</button></div>' +
      '<h3 class="p-sermt">' + esc(s.t || '') + '</h3>' + (s.m ? '<p class="p-sermm">' + esc(s.m) + '</p>' : '') +
      '<div class="p-sels">' + body + '</div>';
  }

  function pdayNav(d, idx) {
    var days = (PW && PW.days) || [];
    var pos = -1;
    for (var i = 0; i < days.length; i++) if (days[i].id === d.id) pos = i;
    var prev = pos > 0 ? days[pos - 1] : null;
    var next = pos > -1 && pos < days.length - 1 ? days[pos + 1] : null;
    var h = '<div class="p-daynav">';
    h += prev ? '<a href="#/pd/' + prev.id + '"><span>اليوم السابق</span><b>' + esc(prev.title) + '</b></a>' : '<a class="dis"><span>اليوم السابق</span><b>—</b></a>';
    h += next ? '<a href="#/pd/' + next.id + '"><span>اليوم التالي</span><b>' + esc(next.title) + '</b></a>' : '<a class="dis"><span>اليوم التالي</span><b>—</b></a>';
    return h + '</div>';
  }

  function paintDay(d) {
    var box = document.getElementById('pday');
    if (!box) return;
    var tri = [pdayMed(d), pdayGoal(d), pdaySerm(d)].filter(Boolean);
    var trio = tri.length
      ? '<div class="p-trio">' + tri.map(function (t) { return t.b; }).join('') + '</div>' +
        tri.map(function (t) { return t.x; }).join('')
      : '';
    box.innerHTML = pdayHead(d) + pdayHours(d) + trio + pdayNav(d);
    box.dataset.id = d.id;
    var tt = document.querySelector('.appbar .tt b'), tti = document.querySelector('.appbar .tt i');
    if (tt) tt.textContent = d.title;
    if (tti) tti.textContent = d.coptic + ' · ' + d.gregorian;
    window.scrollTo(0, 0);
  }

  function paschaDayView(dayId) {
    var h = bar('البصخة', 'أسبوع الآلام', '#/s/pascha', toolButtons(null));
    h += '<div class="pday" id="pday"><div class="loading">بنجهّز اليوم…</div></div>';
    pendingDay = dayId;
    return h;
  }

  function pdayOpen(hi, ri) {
    var box = document.getElementById('pday');
    if (!box) return;
    var d = PW_DAYS[box.dataset.id];
    if (!d) return;
    var sec = box.querySelectorAll('.p-sec')[hi];
    if (!sec) return;
    var panel = sec.querySelector('.p-panel');
    var r = (d.hours[hi].readings || [])[ri];
    if (!r || !panel) return;
    var cur = sec.querySelector('.p-rd.on');
    if (cur === sec.querySelectorAll('.p-rd')[ri] && !panel.hidden) { pdayClose(sec); return; }
    if (cur) cur.classList.remove('on');
    var tile = sec.querySelectorAll('.p-rd')[ri];
    if (tile) tile.classList.add('on');
    panel.innerHTML = pdayReadingHtml(r);
    panel.hidden = false;
  }
  function pdayClose(sec) {
    if (!sec) return;
    var panel = sec.querySelector('.p-panel');
    if (panel) { panel.hidden = true; panel.innerHTML = ''; }
    var on = sec.querySelector('.p-rd.on');
    if (on) on.classList.remove('on');
  }

  function pdaySermOpen(i) {
    var box = document.getElementById('pday');
    if (!box) return;
    var d = PW_DAYS[box.dataset.id];
    if (!d) return;
    var panel = box.querySelector('.p-sermpanel');
    var s = (d.sermons || [])[i];
    if (!panel || !s) return;
    var cur = box.querySelector('.p-selcard.on');
    if (cur) cur.classList.remove('on');
    var card = box.querySelectorAll('.p-selcard')[i];
    if (card) card.classList.add('on');
    panel.innerHTML = pdaySermHtml(s);
    panel.hidden = false;
    if (panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* تفاعل صفحة البصخة: أقسام الساعات، مربعات القراءات، الكبسولات، الاقتباس، العظات */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var x = t.closest ? t.closest('#pday [data-p]') : null;
    if (!x) return;
    var act = x.getAttribute('data-p');
    var box = document.getElementById('pday');
    if (act === 'sec') {
      var sec = x.closest('.p-sec');
      var open = x.getAttribute('aria-expanded') !== 'true';
      x.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (sec) sec.classList.toggle('closed', !open);
    } else if (act === 'rd') {
      e.preventDefault();
      pdayOpen(+x.getAttribute('data-h'), +x.getAttribute('data-i'));
    } else if (act === 'close') {
      e.preventDefault();
      pdayClose(x.closest('.p-sec'));
    } else if (act === 'cap') {
      var cap = x.getAttribute('data-cap');
      var b = box.querySelector('.p-box[data-box="' + cap + '"]');
      var on = x.getAttribute('aria-expanded') !== 'true';
      x.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (b) b.classList.toggle('open', on);
    } else if (act === 'gq') {
      var gel = x.closest('.p-gel'), q = gel && gel.querySelector('.p-gq');
      if (!q) return;
      var op = q.hidden;
      q.hidden = !op;
      x.setAttribute('aria-expanded', op ? 'true' : 'false');
      x.textContent = op ? 'إخفاء' : 'الاقتباس';
    } else if (act === 'serm') {
      pdaySermOpen(+x.getAttribute('data-i'));
    } else if (act === 'sclose') {
      var pn = box.querySelector('.p-sermpanel');
      if (pn) { pn.hidden = true; pn.innerHTML = ''; }
      var c = box.querySelector('.p-selcard.on');
      if (c) c.classList.remove('on');
    }
  });

  /* شريط القسم في القارئ: يتفتح ويتقفل زي صفحة العنصر في «بدع وهرطقات» */
  document.addEventListener('click', function (e) {
    var x = e.target.closest ? e.target.closest('#reading [data-bdsec]') : null;
    if (!x) return;
    var sec = x.closest('.bd-sec');
    var open = x.getAttribute('aria-expanded') !== 'true';
    x.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (sec) sec.classList.toggle('closed', !open);
  });

  /* إعادة رسم ناعمة من غير reload — بتتنادى من سكربت التحديث */
  window.__tasbe7Rerender = function () { try { route(); } catch (e) { } };

  /* ---------------- router ---------------- */
  function route() {
    var hash = location.hash.replace(/^#/, '');
    var parts = hash.split('/').filter(Boolean);
    var h = '';
    document.documentElement.classList.toggle('readpage', parts[0] === 'r');
    window.scrollTo(0, 0);
    if (!parts.length) { h = homeView(); }
    else if (parts[0] === 's') { h = sectionView(parts[1]); }
    else if (parts[0] === 'p') { location.replace('#/r/' + parts[1] + '/' + parts[2] + '/0'); return; }
    else if (parts[0] === 'r' && parts[1] === 'pascha') {
      /* الروابط القديمة بتاعة البصخة (وقبلها «تابع من حيث توقفت») تودّي لصفحة اليوم الجديدة */
      location.replace(PW_IDS.indexOf(parts[2]) > -1 ? '#/pd/' + parts[2] : '#/s/pascha'); return;
    }
    else if (parts[0] === 'r') { h = readerView(parts[1], parts[2], parts[3] === 'end' ? -1 : (parseInt(parts[3], 10) || 0)); }
    else if (parts[0] === 'i') {
      var itemId = parts[parts.length - 1];
      var file = parts.slice(3, -1).join('/');
      var p0 = partOf(parts[1], parts[2]);
      var idx0 = 0;
      if (p0 && p0.kind !== 'hour') {
        var fl = [];
        (p0.groups || []).forEach(function (g) { (g.items || []).forEach(function (x) { fl.push(x); }); });
        for (var q = 0; q < fl.length; q++) if (fl[q].id === itemId && fl[q].file === file) { idx0 = q; break; }
      }
      location.replace('#/r/' + parts[1] + '/' + parts[2] + '/' + idx0);
      return;
    } else if (parts[0] === 'pd') { h = paschaDayView(parts[1]); }
    else if (parts[0] === 'about') { h = aboutView(); }
    else { h = '<div class="empty">الصفحة غير موجودة. <a href="#/">ارجع للبيت</a></div>'; }
    var ob = document.querySelector('#app > .hback');
    if (ob) ob.parentNode.removeChild(ob);
    view.innerHTML = h;
    var hb = view.querySelector('.hback');
    if (hb) document.getElementById('app').appendChild(hb);
    if (!parts.length) bindTabs();
    if (!pendingReader && OUT && !document.getElementById('reading')) playGhost();
    if (pendingReader) { var pr = pendingReader; pendingReader = null; readerBoot(pr); }
    if (pendingItem) { var pi = pendingItem; pendingItem = null; loadItem(pi.file, pi.id, pi.sec, pi.part); }
    if (pendingHour) { var ph = pendingHour; pendingHour = null; loadItem(ph.file, ph.id, ph.sec, ph.part); }
    if (pendingDay) {
      var pdd = pendingDay; pendingDay = null;
      /* اليوم والفهرس مع بعض: أزرار «اليوم السابق/التالي» بتتظبط من فهرس الأسبوع */
      Promise.all([pwDay(pdd), pwIndex()]).then(function (r) { paintDay(r[0]); }).catch(function () {
        var b0 = document.getElementById('pday');
        if (b0) b0.innerHTML = '<div class="empty">اليوم ما اتحمّلش. جرّب تفتحه تاني، ولو المشكلة فضلت افتح التطبيق من النت مرة واحدة.</div>';
      });
    }
    afterRender(parts);
  }

  function syncBarH() {
    var ab = document.querySelector('.appbar');
    var hh = (ab && ab.offsetHeight) ? ab.offsetHeight : 0;
    document.documentElement.style.setProperty('--barh', hh + 'px');
  }

  function afterRender(parts) {
    syncBarH();
    if (!document.body.dataset.barh) {
      document.body.dataset.barh = '1';
      window.addEventListener('resize', syncBarH);
      window.addEventListener('orientationchange', function () { setTimeout(syncBarH, 180); });
    }
    var rdBox = document.getElementById('reading');
    if (parts[0] === 'r' && rdBox && !rdBox.dataset.sw) {
      rdBox.dataset.sw = '1';
      var sx = null, sy = null;
      rdBox.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) return;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      }, { passive: true });
      rdBox.addEventListener('touchend', function (e) {
        if (sx == null) return;
        var dx = e.changedTouches[0].clientX - sx;
        var dy = e.changedTouches[0].clientY - sy;
        sx = null; sy = null;
        if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < 0) readerGo(1); else readerGo(-1);
      }, { passive: true });
    }
    if (parts[0] === 'r' && !document.body.dataset.tapz) {
      document.body.dataset.tapz = '1';
      var tzx = 0, tzy = 0, tzt = 0, tzmoved = false;
      document.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) { tzmoved = true; return; }
        tzx = e.touches[0].clientX; tzy = e.touches[0].clientY; tzt = Date.now(); tzmoved = false;
      }, { passive: true });
      document.addEventListener('touchmove', function (e) {
        if (e.touches.length !== 1) { tzmoved = true; return; }
        if (Math.abs(e.touches[0].clientX - tzx) > 12 || Math.abs(e.touches[0].clientY - tzy) > 12) tzmoved = true;
      }, { passive: true });
      document.addEventListener('touchend', function (e) {
        if (tzmoved) return;
        if (!/^#\/r\//.test(location.hash)) return;
        if (Date.now() - tzt > 700) return;
        var t = e.target;
        if (t && t.closest && t.closest('a,button,input,textarea,select,.appbar,.rdtop,.rdpager,.rdtools,.rdfind,.rdsheet,footer')) return;
        var sel = window.getSelection && window.getSelection();
        if (sel && String(sel).length > 1) return;
        var x = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : tzx;
        if (x < window.innerWidth / 2) readerGo(1); else readerGo(-1);
      }, { passive: true });
    }
    if (parts[0] === 'r' && !document.body.dataset.rdkeys) {
      document.body.dataset.rdkeys = '1';
      document.addEventListener('keydown', function (e) {
        if (!/^#\/r\//.test(location.hash)) return;
        if (e.key === 'ArrowLeft') readerGo(1);
        else if (e.key === 'ArrowRight') readerGo(-1);
      });
    }
    var q = document.getElementById('q');
    if (q) {
      var sb = document.getElementById('sbox');
      var clr = document.getElementById('sclr');
      q.addEventListener('input', function () {
        if (sb) sb.classList.toggle('has', !!q.value);
        doSearch(q.value);
      });
      if (clr) clr.addEventListener('click', function () {
        q.value = ''; if (sb) sb.classList.remove('has'); doSearch(''); q.focus();
      });
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = document.querySelector('#sres .hit'); if (a) location.hash = a.getAttribute('href').slice(1); } });
    }
    var pb = document.getElementById('progbar');
    if (pb) {
      var upd = function () {
        var d = document.documentElement;
        var max = d.scrollHeight - window.innerHeight;
        pb.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + '%';
      };
      window.addEventListener('scroll', upd, { passive: true });
      upd();
    }
  }

  /* ---------------- item loading ---------------- */
  function loadItem(file, itemId, secId0, partId0) {
    var box = document.getElementById('reading');
    if (!box) return;
    getJSON(dataURL(file)).then(function (j) {
      var item = null;
      if (j.items) { for (var i = 0; i < j.items.length; i++) if (j.items[i].id === itemId) item = j.items[i]; }
      else if (j.id === itemId || !j.id) item = j;
      if (!item) throw new Error('missing');
      box.innerHTML = renderItem(item);
      var secId = secId0 || file.split('/')[0];
      var sec = sectionOf(secId);
      setResume(file, itemId, item.title, sec ? sec.title : '', secId, partId0 || '');
      var t = document.querySelector('.appbar .tt b');
      if (t && item.title) t.textContent = item.title;
      var st = document.querySelector('[data-act="mark"]');
      if (st) st.classList.toggle('on', isMarked(file, itemId));
      window.scrollTo(0, 0);
    }).catch(function () {
      box.innerHTML = '<div class="empty">النص ما اتحمّلش. جرّب تفتح الصفحة تاني بعد شوية.</div>';
    });
  }

  /* ---------------- search ---------------- */
  function norm(s) {
    return String(s || '').replace(/[\u064B-\u0652\u0640\u200e\u200f\u061f\u060c]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0600-\u06FF0-9a-zA-Z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var SEARCH_LOADING = null;
  function ensureSearch() {
    if (SEARCH && SEARCH.length) return Promise.resolve(SEARCH);
    if (SEARCH_LOADING) return SEARCH_LOADING;
    SEARCH_LOADING = getJSON('data/search.json').then(function (j) { SEARCH = j || []; SEARCH_LOADING = null; return SEARCH; })
      .catch(function () { SEARCH_LOADING = null; return []; });
    return SEARCH_LOADING;
  }
  function snippet(x, t) {
    var i = x.indexOf(t);
    if (i < 0) return '';
    var a = Math.max(0, i - 40), b = Math.min(x.length, i + t.length + 70);
    return (a > 0 ? '…' : '') + x.slice(a, b) + (b < x.length ? '…' : '');
  }
  function doSearch(q) {
    var box = document.getElementById('sres');
    if (!box) return;
    var t = norm(q);
    if (!t || t.length < 2) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="empty">بيدوّر…</div>';
    ensureSearch().then(function (list) {
      var out = [], i;
      for (i = 0; i < list.length && out.length < 60; i++) {
        var x = list[i];
        if (norm(x.t).indexOf(t) > -1 || (x.x && x.x.indexOf(t) > -1)) out.push(x);
      }
      if (!out.length) { box.innerHTML = '<div class="empty">مفيش نتائج.</div>'; return; }
      var h = '<div class="sres">';
      out.forEach(function (x) {
        var sec = sectionOf(x.s);
        var sn = snippet(x.x || '', t);
        var hitHref = x.pd ? '#/pd/' + x.pd : ((x.n != null) ? '#/r/' + x.s + '/' + x.p + '/' + x.n : itemHref(x.f, x.i, x.s, x.p));
        h += '<a class="hit" href="' + hitHref + '"><b>' + esc(x.t) + '</b><span>' +
          esc((sec ? sec.title : '') + (x.g ? ' · ' + x.g : '')) + (sn ? '<br>' + esc(sn) : '') + '</span></a>';
      });
      h += '</div>';
      box.innerHTML = h;
    });
  }

  /* ---------------- global actions ---------------- */
  document.addEventListener('click', function (e) {
    var x = e.target.closest ? e.target.closest('[data-inl="close"]') : null;
    if (x) { e.preventDefault(); inlClose(); return; }
    var rd = e.target.closest ? e.target.closest('[data-rd]') : null;
    if (rd) {
      e.preventDefault();
      var act2 = rd.getAttribute('data-rd');
      if (act2 === 'prev') readerGo(-1);
      else if (act2 === 'next') readerGo(1);
      else if (act2 === 'part') {
        var pk = parseInt(rd.getAttribute('data-pi'), 10) || 0;
        var pp = (RD && RD.parts) ? RD.parts[pk] : null;
        if (pp) readerJump(pp.from);
      } else if (act2 === 'svc') {
        var sk = parseInt(rd.getAttribute('data-svc'), 10) || 0;
        if (RD && RD.partsBySvc && RD.partsBySvc[sk]) {
          RD.svc = sk;
          RD.parts = RD.partsBySvc[sk];
          RD.pi = 0;
          readerJump(RD.parts[0].from);
        }
      }
      else if (act2 === 'toc') {
        var sh = document.getElementById('rdsheet');
        if (sh) { sh.hidden = !sh.hidden; rd.classList.toggle('on', !sh.hidden); }
      } else if (act2 === 'mode') {
        var on = document.body.classList.toggle('readmode');
        rd.classList.toggle('on', on);
        rd.textContent = on ? 'خروج من وضع القراءة' : 'وضع القراءة';
        syncBarH();
        if (RD) showPage(RD.i);
        window.scrollTo(0, 0);
      } else if (act2 === 'find') {
        var fd = document.getElementById('rdfind');
        if (fd) { fd.hidden = !fd.hidden; if (!fd.hidden) { var fq = document.getElementById('rdfq'); if (fq) fq.focus(); } }
      } else if (act2 === 'findgo') { findInPage(); }
      else if (act2 === 'share') { sharePage(); }
      else if (act2 === 'lh') {
        var sl = settings();
        sl.lh = ((sl.lh == null ? 1 : sl.lh) + 1) % LH_LEVELS.length;
        setSettings(sl);
        rd.textContent = 'تباعد: ' + lhOf(sl).n;
      }
      else if (act2 === 'snd') {
        var st2 = settings();
        st2.snd = !st2.snd;
        setSettings(st2);
        rd.classList.toggle('on', !!st2.snd);
        rd.textContent = st2.snd ? 'الصوت: مفتوح' : 'الصوت: مسكوت';
        if (st2.snd) { sfxLast = 0; turnSound(); }
      }
      return;
    }
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.getAttribute('data-act');
    var s = settings();
    if (act === 'fsp') { s.fs = Math.min(170, (s.fs || 100) + 10); setSettings(s); }
    else if (act === 'fsm') { s.fs = Math.max(80, (s.fs || 100) - 10); setSettings(s); }
    else if (act === 'night') {
      s.night = !s.night; setSettings(s);   /* اختيار صريح: من هنا بنبطل نتبع النظام */
      var ns = document.querySelectorAll('[data-act="night"]');
      for (var ni = 0; ni < ns.length; ni++) {
        ns[ni].classList.toggle('on', s.night);
        ns[ni].setAttribute('aria-pressed', s.night ? 'true' : 'false');
        if (!ns[ni].classList.contains('hthm')) ns[ni].textContent = s.night ? '☀' : '☾';
      }
    }
    else if (act === 'mark') {
      var parts = location.hash.replace(/^#/, '').split('/').filter(Boolean);
      if (parts[0] === 'i') {
        var id = parts[parts.length - 1], file = parts.slice(1, -1).join('/');
        var t = document.querySelector('.appbar .tt b');
        var sec = sectionOf(file.split('/')[0]);
        toggleMark(file, id, t ? t.textContent : '', sec ? sec.title : '');
        b.classList.toggle('on', isMarked(file, id));
      }
    }
  });

  /* ---------------- boot ---------------- */
  function boot() {
    var s0 = settings();
    if (/[?&]night/.test(location.search)) { s0.night = true; save(K_SET, s0); }
    var fm = location.search.match(/[?&]fs=(\d+)/);
    if (fm) { s0.fs = Math.max(80, Math.min(170, parseInt(fm[1], 10) || 100)); save(K_SET, s0); }
    applySettings(s0);
    view.innerHTML = '<div class="loading">بنجهّز تسبيح…</div>';
    Promise.all([
      getJSON('data/index.json')
    ]).then(function (r) {
      IDX = r[0]; SEARCH = [];
      buildMaps();
      var om = location.search.match(/[?&]open=([a-z0-9]+)/i);
      if (om && sectionOf(om[1])) { openSec = om[1]; OPENB = om[1]; }
      route();
    }).catch(function () {
      view.innerHTML = '<div class="empty">التطبيق ما قدرش يفتح. افتحه من النت مرة واحدة.</div>';
    });
    window.addEventListener('hashchange', route);
  }

  boot();
})();

/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر) */
(function () {
  var SEL = '.p-ps p, .p-refl p';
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
