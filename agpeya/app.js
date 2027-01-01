(function () {
  'use strict';

/* ثوابت التقليب — أي تعديل جاي في سطر واحد (أبونا ١٤ ديسمبر ٢٠٢٦):
   المدة ١٢٠٠ms · الصوت ٥٥٪ من صوت الجهاز */
const FLIP_DURATION = 690;
const FLIP_VOLUME = 0.55;
try { document.documentElement.style.setProperty('--fold', FLIP_DURATION + 'ms'); } catch (e) { }

  /* مفاتيح التخزين باسم tasbe7 عن قصد (١٧ ديسمبر ٢٠٢٦): التطبيق اتنقل من /tasbe7/ لـ/agpeya/
     ونفس الأصل، فالمفاتيح دي لسه فيها إعداداته وعلاماته وموضع قراءته. تتقرا زي ما هي. */
  var K_SET = 'tasbe7.settings', K_RESUME = 'tasbe7.resume2', K_MARKS = 'tasbe7.marks';
  /* تباعد السطور: تلات مستويات — القيمة بتتطبق على النص فعلاً عن طريق --lh */
  var LH_LEVELS = [{ v: 1.62, n: 'ضيق' }, { v: 1.88, n: 'عادي' }, { v: 2.25, n: 'واسع' }];
  function lhOf(s) {
    /* ٢٣ ديسمبر ٢٠٢٦: التباعد بقى بكرة متصلة ١٫٠ → ٢٫٠ (خطوة ٠٫١). القيمة بتتحفظ في s.lhv.
       الإعدادات القديمة (s.lh = 0/1/2 فهرس) بتتقرا زي ما هي عشان محدش يفقد إعداده. */
    if (s && s.lhv != null) { var v = Number(s.lhv); if (v >= 1 && v <= 2) return { v: v, n: v.toFixed(1) }; }
    var k = (s && s.lh != null) ? s.lh : 1; return LH_LEVELS[k] || LH_LEVELS[1];
  }
  var view = document.getElementById('view');
  var IDX = null, SEARCH = null;
  var pendingItem = null, pendingHour = null;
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
    /* v7 بياخد التكبير من --fsn ومن localStorage['v7.fs'] — من غير السطرين دول
       A+ بيحرّك اللافتة والحاوية بس، ونص القراءة نفسه بيفضل زي ما هو */
    document.documentElement.style.setProperty('--fsn', String(s.fs || 100));
    try { localStorage.setItem('v7.fs', String(s.fs || 100)); } catch (e) { }
    document.documentElement.style.setProperty('--lh', String(lhOf(s).v));
    /* ٢١ ديسمبر ٢٠٢٦: v7.css بيعرّف ‎--lh: var(--v7-lh)!important‎ — فكتابة ‎--lh‎ لوحدها كانت بتضيع،
       وزر «التباعد» كان بيغيّر نصه بس والنص ما بيتحركش. بنكتب ‎--v7-lh‎ كمان (المتغيّر الحقيقي). */
    document.documentElement.style.setProperty('--v7-lh', String(lhOf(s).v));
    /* لافتة النسبة في شريط الأدوات تتحدّث فورًا مع كل تغيير */
    var pct = (s.fs || 100) + '%';
    document.querySelectorAll('.zval').forEach(function (e) { if (e.textContent !== pct) e.textContent = pct; });
  }
  /* تغيّر وضع النظام وأثناء الاستخدام: بنتبع النظام لو المستخدم ما اختارش بنفسه */
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      if (nightChosen()) return;
      var s = settings(); s.night = !!e.matches; applySettings(s);
      try { requestAnimationFrame(syncWheels); } catch (e2) { }
      setTimeout(syncWheels, 60);
      setTimeout(syncWheels, 400);
      setTimeout(syncWheels, 1100);
      var ns = document.querySelectorAll('[data-act="night"]');
      for (var i = 0; i < ns.length; i++) {
        ns[i].classList.toggle('on', s.night);
        ns[i].setAttribute('aria-pressed', s.night ? 'true' : 'false');
        if (!ns[i].classList.contains('hthm') && !ns[i].querySelector('svg')) ns[i].textContent = s.night ? '☀' : '☾';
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
  function bar(title, sub, backHref, tools, cls) {
    return '<div class="appbar' + (cls ? ' ' + cls : '') + '">' +
      wheelBox() +
      '<a class="bk" href="' + backHref + '" aria-label="رجوع"><span class="bkw">رجوع</span><span class="arr" aria-hidden="true">›</span></a>' +
      '<div class="tt"><b>' + esc(title) + '</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>' +
      (tools || '') +
      '<div class="prog"><i id="progbar"></i></div>' +
      '</div>';
  }
  /* شريط علوي واحد لكل الشاشات — نفس عيلة كاتامرس والجزء الرابع */
  function homeBar() {
    var titles = (IDX.sections || []).length > 1 ? (IDX.sections || []).map(function (x) { return x.title; }).join(' · ') : '';
    return '<div class="appbar">' +
      wheelBox() +
      '<a class="bk" href="/" aria-label="رجوع إلى بيت أبويا"><span class="bkw">رجوع</span><span class="arr" aria-hidden="true">›</span></a>' +
      '<div class="tt"><b>الأجبية</b>' + (titles ? '<i>' + esc(titles) + '</i>' : '') + '</div>' +
      toolButtons(null) +
      '</div>';
  }
  /* شريط صفحة القسم: نفس شريط البيت بالحرف، والرجوع لبيت التطبيق.
     قبل كده كانت الصفحة بتستخدم curtain() فالعنوان والأيقونة كانوا بيتشالوا
     وزر الرجوع كان عايم فوق التابات (٢٦ ديسمبر ٢٠٢٦). */
  function appSecBar(title) {
    return '<div class="appbar">' +
      '<a class="bk" href="#/" aria-label="رجوع إلى بيت التطبيق"><span class="bkw">رجوع</span><span class="arr" aria-hidden="true">›</span></a>' +
      '<div class="tt"><b>' + esc(title) + '</b></div>' +
      toolButtons(null) +
      '</div>';
  }
  /* بكرة أرقام: صفوف قريبة، من غير صناديق — نفس فكرة بكرة التاريخ المتفق عليها */
  /* ٢٥ ديسمبر ٢٠٢٦: العجلتين كانوا role=spinbutton من غير اسم متاح (axe: aria-input-field-name).
     ضفنا اسم لكل بكرة + وحدتها، عشان قارئ الشاشة يقول «حجم الخط ١٠٠٪» مش «بكرة». */
  var WHL_LABEL = { fs: 'حجم الخط', lh: 'تباعد الأسطر' };
  var WHL_UNIT = { fs: '٪', lh: '' };
  function wheelHTML(kind, min, max, step, val, suffix) {
    var h = '<div class="whl" data-whl="' + kind + '" tabindex="0" role="spinbutton"' +
      ' aria-label="' + (WHL_LABEL[kind] || 'ضبط') + '"' +
      ' aria-valuetext="' + val + (WHL_UNIT[kind] || '') + '"' +
      ' aria-valuemin="' + min + '" aria-valuemax="' + max + '" aria-valuenow="' + val + '"><div class="whl-in">';
    for (var v = min; v <= max + 1e-9; v += step) {
      var num = step < 1 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v));
      h += '<span data-v="' + num + '">' + num + (suffix || '') + '</span>';
    }
    return h + '</div></div>';
  }
  /* أبونا ٢٤ ديسمبر: البكرة بقت في البار (أقصى اليمين) مش في سطر الأدوات */
  function wheelBox(s) {
    s = s || settings();
    var lhv2 = lhOf(s).v;
    return '<div class="bawwhlrow" id="bawWheelRow" role="group" aria-label="ضبط الكتابة">' +
      wheelHTML('fs', 50, 200, 1, (s.fs || 100), '%') +
      wheelHTML('lh', 1, 2, 0.1, Math.round(lhv2 * 10) / 10, '') +
      '</div>';
  }
  function toolButtons(marked, skipNight) {
    var s = settings();
    var lhv = lhOf(s).v;
    return '<div class="tools">' +
      /* ٢٦ ديسمبر ٢٠٢٦ — الحرف النصي «☾/☀» كان بيتشكّل بخط عربي فبيطلع شبه نجمة.
         بقى أيقونة SVG واحدة بس (قمر في النهاري، شمس في الليلي). */
      (skipNight ? '' : '<button class="tbtn thm" data-act="night" aria-label="تغيير الوضع" aria-pressed="' + (s.night ? 'true' : 'false') + '">' + I_SUN + I_MOON + '</button>') +
      (marked != null ? '<button class="tbtn' + (marked ? ' on' : '') + '" data-act="mark" aria-label="علامة">★</button>' : '') +
      '</div>';
  }

  /* ---------------- الستارة العلوية: نفس «بدع وهرطقات» بالحرف ---------------- */
  var I_BKAR = '<svg class="bkar" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';
  var I_SUN = '<svg class="i-sun" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"></circle><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"></path></svg>';
  var I_MOON = '<svg class="i-moon" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"></path></svg>';

  function curtain(title, sub, backHref, withZoom) {
    /* طلب أبونا ١٤ ديسمبر: التكبير/التصغير جوّه الشريط العلوي تحت الستارة — مفيش صف فاضي لوحده */
    /* أبونا ٢٣ ديسمبر ٢٠٢٦: أزرار التكبير (A+/A−/النسبة) اتشالت من كل مكان في الأجبية —
       التكبير بقى بكرة في شريط القارئ. الستارة هنا مالهاش أزرار تكبير خلاص. */
    var zoom = '';
    return '<a class="bk hback" href="' + (backHref || '#/') + '" aria-label="رجوع">' + I_BKAR + 'رجوع</a>' +
      '<header class="top">' +
      '<button class="tbtn hthm" type="button" data-act="night" aria-label="تغيير الوضع">' + I_SUN + I_MOON + '</button>' +
      zoom +
      '<img src="icons/icon-192.png" alt="" width="84" height="84">' +
      '<h1>' + esc(title) + '</h1>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') +
      '</header>';
  }

  /* ---------------- views ---------------- */
  function homeView() { return singleHome(IDX.sections[0]); }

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
    if (r && r.tot && sectionOf(r.sec)) {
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
    'صلاة نصف الليل': 'نصف الليل', 'صلاة الستار': 'الستار'
  };
  function shortName(t) {
    t = String(t || '');
    if (SHORT[t]) return SHORT[t];
    var x = t.replace(/^صلاة\s+/, '');
    return x.length > 12 ? x.slice(0, 11) + '…' : x;
  }
  function escQ(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function doorsHTML(sec) {
    var parts = sec.parts || [];
    var cols = parts.length === 8 ? 4 : (parts.length === 10 ? 5 : 3);
    var h = '<div class="doors c' + cols + '">';
    parts.forEach(function (p) {
      var href = '#/r/' + sec.id + '/' + p.id + '/0';
      /* ٢٩ ديسمبر ٢٠٢٦ — أبونا: «الغى الارقام من هذة التابات ويكون مثلاً:
         صلاة باكر / صلاة الساعة الثالثة / صلاة نصف الليل». الكارت بقى الاسم
         الكامل بس، متوسّط في وسط الكارت، ومفيش دايرة رقم ولا فراغ مكانها. */
      h += '<a class="door g" href="' + href + '" title="' + escQ(p.title) + '">' +
        '<span class="dt"><b>' + esc(p.title) + '</b></span></a>';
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
    h += '<p class="sec-h">الساعات</p>';
    h += doorsHTML(sec);
    var mk = marks(), keys = Object.keys(mk);
    if (keys.length) {
      h += '<p class="sec-h" style="margin-top:20px">المفضلة</p>';
      keys.sort(function (a, b) { return mk[b].at - mk[a].at; }).slice(0, 12).forEach(function (k) {
        var p = k.split('/'), f = p.slice(0, -1).join('/'), id = p[p.length - 1];
        h += '<a class="row" href="' + (I2P[f + '/' + id] ? itemHref(f, id) : '#/') + '"><span class="star">★</span><span class="tx"><b>' + esc(mk[k].t) + '</b></span></a>';
      });
    }
    h += '<footer class="foot">' + esc(sec.title) + ' — إشراف <span class="credit-name">القس تاوضروس ويصا</span><br>' +
      'النصوص من كتب الكنيسة القبطية الأرثوذكسية (المصدر) · <a href="#/about">عن التطبيق</a></footer>';
    return h;
  }


  function sectionView(secId) {
    var sec = sectionOf(secId);
    if (!sec) return '<div class="empty">القسم غير موجود. <a href="#/">ارجع للبيت</a></div>';
    var n = (sec.parts || []).length;
    var unit = 'ساعات';
    var lbl = 'الساعات';
    var h = appSecBar(sec.title);
    h += '<div class="bd-head"><div class="bd-dates">' +
      '<div class="bd-dt"><b>' + n + ' ' + unit + '</b><span>في ' + esc(sec.title) + '</span></div>' +
      '<div class="bd-dt"><b>بدون إنترنت</b><span>كل المحتوى على جهازك</span></div>' +
      '</div></div>';
    h += '<p class="sec-h">' + lbl + '</p>';
    h += doorsHTML(sec);
    h += '<div class="bd-note"><b>كل المحتوى محفوظ على جهازك</b><p>الأجبية تعمل بدون إنترنت، وتقدمك محفوظ تلقائيًا.</p></div>';
    h += '<footer class="foot"><a href="#/">بيت التطبيق</a></footer>';
    return h;
  }

  /* ---------------- reader: صفحة لكل صلاة ---------------- */
  var RD = null, pendingReader = null;
  var OUT = null;   /* صورة الصفحة اللي بتخرج، عشان التقليب يبان صفحتين مش اهتزاز */
  var OUT_DIR = 1;  /* اتجاه التقليبة الأخيرة: ١ = الجاي، -١ = اللي فات */
  function captureOut(fwd) {
    /* الورقة بقت صورة الشاشة كلها — المحرك في /shared/pageturn.js (١٧ ديسمبر ٢٠٢٦) */
    OUT = null;
    var box = document.getElementById('reading');
    if (box && box.querySelector('.loading')) return;
    OUT_DIR = fwd ? 1 : -1;
    if (window.PageTurn) { window.PageTurn.capture(); OUT = { fwd: !!fwd }; }
}
  /* ورقة التقليب = الصفحة المعروضة كلها (قرار أبونا ١٧ ديسمبر ٢٠٢٦):
     عرض الشاشة كله، من تحت الشريط الثابت لآخر الشاشة — مفيش شرايط
     ثابتة على الجنب ولا تحت. نفس الحساب في التطبيقات اللي بتقلب. */
  /* قرار أبونا: الورقة بتقلب من تحت الهيدر (false) ولا من أول بكسل (true) — سطر واحد */
  var PT_FULL_PAGE = true;
  function pageFrame() {
    var top = 0, bottom = window.innerHeight;
    var hd = document.querySelector('.appbar');
    if (!PT_FULL_PAGE && hd) {
      var cs = getComputedStyle(hd);
      if (cs.position === 'fixed' || cs.position === 'sticky') {
        var hb = hd.getBoundingClientRect().bottom;
        if (hb > 0 && hb < bottom) top = Math.round(hb);
      }
    }
    return { top: top, left: 0, w: window.innerWidth, h: Math.max(160, bottom - top) };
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
    var fr = pageFrame();
    var wrap = document.createElement('div');
    wrap.className = 'foldwrap ' + (DIR ? 'outF' : 'outB') + (lite ? ' lite' : '');
    wrap.style.zIndex = '9000';
    var sheet = document.createElement('div');
    sheet.className = 'turnsheet';
    wrap.style.top = fr.top + 'px';
    wrap.style.height = fr.h + 'px';
    sheet.style.top = '0';
    sheet.style.left = '0';
    sheet.style.width = fr.w + 'px';
    sheet.style.height = fr.h + 'px';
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
    node.style.top = (gh.top - fr.top) + 'px';
    node.style.left = gh.left + 'px';
    node.style.width = gh.w + 'px';
    node.style.height = gh.h + 'px';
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
    OUT = null;
    if (window.PageTurn) window.PageTurn.play(OUT_DIR);
}

  /* ---- سطر النسبة: الأب · العمل · الموضع · الشاهد · المصدر المنشور ---- */
  var AR_BOOKS = ['أر','مز','يو','مت','لو','مر','أع','رو','١كو','٢كو','كو','غل','أف','في','١تس','٢تس','١تي','٢تي','عب','يع','١بط','٢بط','١يو','٢يو','٣يو','يه','رؤ','دا','إش','أي','أم','جا','نش','صف','حج','زك','مل','حز','يون','ملا','١صم','٢صم','١مل','٢مل','عد','تث','خر','لا','يش','قض','را','عز','نح','أس','ها','عو','مي','حب','سي','بار','طو','١مك','٢مك','أش','حك','هو','يوئ','بط','تك','مرا','أشع','أشعيا','أشعياء','إرميا','أرميا','مزمور','مزامير','يوحنا','لوقا','متى','مرقس','أعمال','خروج','سيراخ','زكريا','أمثال','تكوين','عاموس','أيوب','هوشع','حكمة','حبقوق','مراثي','تثنية','عدد','لاويين','يشوع','قضاة','صموئيل','ملوك','أخبار','عزرا','نحميا','أستير','جامعة','نشيد','حزقيال','دانيال','يوئيل','عوبديا','يونان','ميخا','ناحوم','صفنيا','حجي','ملاخي','رومية','كورنثوس','غلاطية','أفسس','فيلبي','كولوسي','تسالونيكي','تيموثاوس','تيطس','فليمون','عبرانيين','يعقوب','بطرس','يهوذا','رؤيا'];
  function srcAuthor(title) {
    var m = String(title || '').match(/عظة\s+(?:لأبينا\s+القديس\s+|لأبينا\s+|للقديس\s+|ل)([^:]+?)\s+(?:في|بعد)\s/);
    if (!m) return '';
    var a = m[1].replace(/\s+/g, ' ').trim().replace(/شنوده/g, 'شنودة').replace(/فم الذهب/g, 'ذهبي الفم');
    if (/شنودة/.test(a) && !/رئيس المتوحدين/.test(a)) a += ' رئيس المتوحدين';
    return a;
  }
  var AR_ALIAS = {'يوحنا':'يو','متى':'مت','لوقا':'لو','مرقس':'مر','مزمور':'مز','مزامير':'مز','كولوسي':'كو','أشعياء':'أش','أشعياء':'أش','أشع':'أش','إرميا':'أر','أرميا':'أر','تكوين':'تك','خروج':'خر','أيوب':'أي','أمثال':'أم','حكمة':'حك','سيراخ':'سي','زكريا':'زك','عاموس':'عا','هوشع':'هو','يونان':'يون','حبقوق':'حب','مراثي':'مرا','أعمال':'أع','رومية':'رو','غلاطية':'غل','أفسس':'أف','فيلبي':'في','عبرانيين':'عب','يعقوب':'يع','بطرس':'بط','رؤيا':'رؤ','تثنية':'تث','عدد':'عد','لاويين':'لا','يشوع':'يش','قضاة':'قض','صموئيل':'صم','ملوك':'مل','أخبار':'أخ','عزرا':'عز','نحميا':'نح','أستير':'أس','جامعة':'جا','نشيد':'نش','حزقيال':'حز','دانيال':'دا','يوئيل':'يوئ','عوبديا':'عو','ميخا':'مي','ناحوم':'نا','صفنيا':'صف','حجي':'حج','ملاخي':'ملا','كورنثوس':'كو','تسالونيكي':'تس','تيموثاوس':'تي','تيطس':'تي','فليمون':'في','يهوذا':'يه'};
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

  var SCR = /مزمور|المزامير|إنجيل|البولس|الكاثوليكون|الأبركسيس|القراءة/;
  function secBar(title, n, body) {
    return '<section class="bd-sec"' + (SCR.test(String(title || '')) ? ' data-scr="1"' : '') + '><button class="bd-sech" type="button" data-bdsec aria-expanded="true">' +
      '<span class="bd-sh">' + escT(title) + '</span>' +
      /* أبونا ٢٣ ديسمبر ٢٠٢٦: عدّاد الفقرات (زي «٦ فقرات») اتشال من كل العناوين — العنوان لوحده ومتوسّط */
      '<span class="bd-chev">▾</span></button>' +
      '<div class="bd-secb">' + body + '</div></section>';
  }
  /* ٢٣ ديسمبر ٢٠٢٦ (أبونا): القبطي بحروفه الأصلية يتحرك بعد الصلاة ويبقى نبيتي.
     العربي ما بيتغيّرش منه حرف. */
  var COP_RUN = /[\u2C80-\u2CFF\u03E2-\u03EF][\u2C80-\u2CFF\u03E2-\u03EF\u0300-\u036F\s\u060C,.;:\-]*/g;
  /* أبونا ٢٤ ديسمبر ٢٠٢٦: في المزامير القبطي («ذوكسا سي فيلانثروبي») بيتقال بعد كل مقطع،
     مش كتلة في آخر القسم. في باقي الأقسام (القطع) القاعدة زي ما هي: القبطي بعد الصلاة. */
  var COP_INLINE = false;
  /* ٣١ ديسمبر ٢٠٢٦ (أبونا): في «القطع» القطعة الفردية نصّها أسود والزوجية نبيتي،
     والختام القبطي بتاع كل قطعة بيتحط في مكانه جوه القطعة نفسها (مش كوم في آخر القسم)،
     والختام العربي بيتشال لأنه ترجمة لنفس الختام القبطي. مفيش تلوين للقطع:
     كل نص الصلاة أسود، وكل عبارة قبطية نبيتي (شوف app.css). */
  var CUT_MODE = false;
  var CUT_END = /(المجد للآب والابن والروح القدس|الآن وكل أوان)/;
  function cutParaHTML(txt, odd) {
    var runs = txt.match(COP_RUN) || [];
    var rest = txt.replace(COP_RUN, '').replace(/\s{2,}/g, ' ').replace(/^[\s،,.:\-]+|[\s،,.:\-]+$/g, '').trim();
    var body = rest, arabicEnd = '';
    var m = rest.match(CUT_END);
    if (m && m.index > 0) { body = rest.slice(0, m.index).trim(); arabicEnd = rest.slice(m.index).trim(); }
    var cops = [];
    runs.forEach(function (r) { var t = r.trim(); if (t) cops.push(t); });
    var html = renderPara(body);
    /* الختام القبطي في مكانه. لو القطعة أصلاً ملهاش ختام قبطي (زي قطعة العذراء في الغروب)
       بنسيب الختام العربي عشان مايتحذفش نص. */
    if (cops.length) {
      cops.forEach(function (t) { html += ' <span class="cop qt-cop" lang="cop" dir="ltr">' + escT(t) + '</span>'; });
    } else if (arabicEnd) {
      html += ' <span class="qt-ar-end">' + renderPara(arabicEnd) + '</span>';
    }
    return '<p class="qt">' + html + '</p>';
  }
  function parasHTML(blocks) {
    var h = '', cop = [];
    if (CUT_MODE) {
      var n = 0;
      (blocks || []).forEach(function (p) {
        var txt = String(p || '').trim();
        if (!txt) return;
        if (/كيري\s*ليسون|كيرياليسون/.test(txt)) { h += '<p class="qt-last">' + renderPara(txt) + '</p>'; return; }
        /* فقرة هي ختام عربي لوحده (زي «المجد للآب والابن والروح القدس).» في صلاة النوم)
           مش قطعة — بتتشال لأن الختام القبطي بتاع القطعة اللي قبلها موجود في مكانه. */
        if (/^(المجد للآب|الآن وكل أوان)/.test(txt) && txt.replace(/[\u2C80-\u2CFF]/g, '').trim().length < 60) return;
        h += cutParaHTML(txt, (n % 2 === 0));
        n++;
      });
      return h;
    }
    (blocks || []).forEach(function (p) {
      var txt = String(p || '');
      if (!/[\u2C80-\u2CFF]/.test(txt)) {
        var cls0 = /^[+٭]/.test(txt) ? ' class="verse"' : '';
        h += '<p' + cls0 + '>' + renderPara(txt) + '</p>';
        return;
      }
      var runs = txt.match(COP_RUN) || [];
      var rest = txt.replace(COP_RUN, '').replace(/\s{2,}/g, ' ').replace(/^[\s،,.:\-]+|[\s،,.:\-]+$/g, '').trim();
      if (rest) { var cls1 = /^[+٭]/.test(rest) ? ' class="verse"' : ''; h += '<p' + cls1 + '>' + renderPara(rest) + '</p>'; }
      if (COP_INLINE) {
        runs.forEach(function (r) { var t = r.trim(); if (t) h += '<p class="cop">' + escT(t) + '</p>'; });
        return;
      }
      runs.forEach(function (r) { var t = r.trim(); if (t) cop.push(t); });
    });
    cop.forEach(function (r) { h += '<p class="cop">' + escT(r) + '</p>'; });
    return h;
  }
  function renderBlocks(title, blocks, src, ctxTitle) {
    COP_INLINE = /مزمور/.test(String(title || '')) || /إنجيل/.test(String(title || '')) || /بدء صلاة/.test(String(title || ''));
    CUT_MODE = isCutPage(title);
    var h = '';
    if (title) h += secBar(title, (blocks || []).length, parasHTML(blocks));
    else h += '<div class="bd-plain">' + parasHTML(blocks) + '</div>';
    CUT_MODE = false;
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
          return { t: cleanPageTitle(s.t || item.title), b: s.b || [], p: s.p || '', s: s.s || 1,
                   src: item.src, file: first.file, id: first.id };
        });
        // «مقدمة كل ساعة» مش صلاة: بنلزقها فوق أول صلاة عشان القارئ يفتح على «أبانا الذي»
        if (pages.length > 1 && /مقدمة/.test(pages[0].t || '')) {
          pages[1] = { t: pages[1].t, b: (pages[0].b || []).concat(pages[1].b || []),
                       p: pages[1].p, s: pages[1].s,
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
    if (window.SFX_TURN !== true) return;   /* مفتاح صوت التقليب — shared/sfx-flag.js */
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

  /* ---- أقسام صفحة الصلاة: خمس تابات متجاورة فوق (٢٩ ديسمبر ٢٠٢٦) ----
     أبونا: «المفروض فيه خمس تابات متجاورة فوق / المقدمة المزامير الانجيل القطع الختام».
     الداتا فيها سبع أقسام (حقل p في data/agpeya.json): مقدمة · قراءات · مزامير ·
     الإنجيل · القطع · الإيمان · الختام. القراءات بتيجي قبل المزامير فبتتقري مع
     المقدمة، والإيمان بييجي بعد القطع فبيتقري مع الختام: خمس تابات بالظبط،
     وترتيب الصفحات ونصوصها الطقسية زي ما هي بالحرف — تجميع عرض بس، مفيش نقل صفحة.
     وخدمات نصف الليل التلاتة جاية من حقل s. لو الداتا القديمة اتحمّلت (مفيش p)
     بترجع نفس الطريقة القديمة، وبتطلع بنفس الخمس تابات. */
  var PART_GROUP = {
    intro: 'intro', read: 'intro',
    psalms: 'psalms',
    gospel: 'gospel',
    cut: 'cut',
    creed: 'close', close: 'close'
  };
  var PART_LABELS = {
    intro: 'المقدمة', psalms: 'المزامير', gospel: 'الإنجيل', cut: 'القطع', close: 'الختام'
  };
  var PART_ORDER = ['intro', 'psalms', 'gospel', 'cut', 'close'];
  function hasPartData(pages, from, to) {
    for (var q = from; q <= to; q++) { if (pages[q] && pages[q].p) return true; }
    return false;
  }
  function isCutPage(t) { return String(t || '').replace(/\s+/g, '') === 'القطع'; }
  function isGospelPage(t) { return /إنجيل/.test(String(t || '')); }
  function isPsalmPage(t) { return /مزمور/.test(String(t || '')); }

  function partsOfRange(pages, from, to) {
    if (hasPartData(pages, from, to)) {
      var dout = [], cur = null, k, key;
      for (k = from; k <= to; k++) {
        key = pages[k].p ? (PART_GROUP[pages[k].p] || 'intro') : (cur ? cur.key : 'intro');
        if (!cur || cur.key !== key) {
          cur = { key: key, title: PART_LABELS[key] || 'الصفحات', from: k, to: k };
          dout.push(cur);
        } else { cur.to = k; }
      }
      return dout;
    }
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
    push(PART_LABELS.intro, from, introEnd);
    push(PART_LABELS.psalms, introEnd + 1, psalmEnd);
    if (firstGospel > -1) push(PART_LABELS.gospel, firstGospel, (firstCut > -1 ? firstCut - 1 : to));
    if (firstCut > -1) push(PART_LABELS.cut, firstCut, lastCut);
    if (lastCut > -1) push(PART_LABELS.close, lastCut + 1, to);
    if (!out.length) out.push({ title: 'الصفحات', from: from, to: to });
    return out;
  }

  function hourServices(pages) {
    var k0, hasS = false;
    for (k0 = 0; k0 < pages.length; k0++) { if (pages[k0].s) { hasS = true; break; } }
    if (hasS) {
      var sout = [], scur = null;
      for (k0 = 0; k0 < pages.length; k0++) {
        var sk = pages[k0].s || 1;
        if (!scur || scur.k !== sk) {
          scur = { k: sk, title: 'الخدمة ' + (sk === 1 ? 'الأولى' : (sk === 2 ? 'الثانية' : 'الثالثة')), from: k0, to: k0 };
          sout.push(scur);
        } else { scur.to = k0; }
      }
      return sout;
    }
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
    /* ٢٩ ديسمبر ٢٠٢٦: في سطح القراءة الجديد (BAReader) التابات بقت شريط ثابت تحت
       الستارة وبكلاسها الخاص (agptab) عشان تاخد مقاسات التطبيق نفسه من غير ما
       تتأثر بقواعد المسار القديم المضغوطة (rdpart). المسار القديم زي ما هو. */
    var inBR = !!(box.closest && box.closest('.br-shell'));
    var rowCls = inBR ? 'agprow' : 'rdpartrow';
    var btnCls = inBR ? 'agptab' : 'rdpart';
    var h = '';
    if (RD.svcs && RD.svcs.length > 1) {
      h += '<div class="' + rowCls + (inBR ? ' agpsvcrow' : ' rdsvcrow') + '">';
      RD.svcs.forEach(function (s, k) {
        h += '<button type="button" class="' + btnCls + (k === RD.svc ? ' on' : '') + '" data-rd="svc" data-svc="' + k + '">' + esc(s.title) + '</button>';
      });
      h += '</div>';
    }
    h += '<div class="' + rowCls + '">';
    (RD.parts || []).forEach(function (p, k) {
      h += '<button type="button" class="' + btnCls + (k === RD.pi ? ' on' : '') + '" data-rd="part" data-pi="' + k + '">' + esc(p.title) + '</button>';
    });
    h += '</div>';
    box.innerHTML = h;
    /* ٢٤ ديسمبر ٢٠٢٦: نعلّم الصفحة إن التاب المفتوح «مزامير» — عشان لون نص الصلاة */
    try {
      var cur = (RD.parts && RD.parts[RD.pi]) ? String(RD.parts[RD.pi].title || '') : '';
      if (/مزامير/.test(cur)) document.documentElement.setAttribute('data-rdpart', 'psalm');
      else document.documentElement.removeAttribute('data-rdpart');
    } catch (e) { }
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
    /* R1 (الموجة الرابعة): سطح القراءة المشترك بيرسم الرأس وسطر التوجيه والأدوات،
       والتطبيق بيسلّمه المقال والملاحة والتخزين. الرسم القديم محفوظ للرجوع بـ?reader=old */
    if (brOld() || !window.BAReader) {
      var ho = bar(p.title, '', '#/', toolButtons(null), 'rdbar');
      ho += '<div class="rdtop"><div class="rdparts" id="rdparts"></div></div>';
      ho += '<div class="reading" id="reading"><div class="loading">بنجهّز الصفحة…</div></div>';
      ho += '<div class="rdtools"><button class="rdidx" type="button" data-rd="toc">الفهرس</button>' +
        '<button class="rdidx" type="button" data-rd="find">بحث في الصفحة</button>' +
        '<button class="rdidx" type="button" data-rd="share">مشاركة</button></div>';
      ho += '<div class="rdfind" id="rdfind" hidden><input id="rdfq" type="search" placeholder="دوّر في الصفحة دي…" aria-label="بحث في الصفحة"><button type="button" class="rdidx" data-rd="findgo">دوّر</button><span id="rdfn"></span></div>';
      ho += '<div class="rdsheet" id="rdsheet" hidden><div class="rdsheet-in"><div class="rdsheet-h"><b>الفهرس</b><button class="inl-x" type="button" data-rd="toc">إغلاق</button></div><div id="rdtoc"></div></div></div>';
      pendingReader = { sec: secId, part: partId, idx: idx || 0 };
      return ho;
    }
    var h = '<div id="brHost" class="brhost"></div>';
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

  /* pageHead اتشالت — قرار أبونا ٢١ ديسمبر ٢٠٢٦: العنوان فوق في الشريط، ورقم الصفحة مش محتاجه */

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
      box.innerHTML = html;   /* قرار أبونا ٢١ ديسمبر ٢٠٢٦: شيل كارت العنوان/رقم الصفحة من شاشة الصلاة */
      box.classList.remove('turn', 'turnb', 'turninR', 'turninL');
      void box.offsetWidth;
      window.scrollTo(0, 0);
      if (gh && !reducedMotion()) {
        box.classList.add(back ? 'turninL' : 'turninR');
        playGhost(gh);
      }
      var st = document.querySelector('[data-act="mark"]');
      if (st) st.classList.toggle('on', isMarked(pg.file, pg.id));
      brSync();
      plainHeads();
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

  /* ---------- R1: تركيب سطح القراءة المشترك ---------- */
  var BR = null;
  function brOld() { try { return /[?&]reader=old/.test(location.search); } catch (e) { return false; } }
  function mountBR(spec) {
    var host = document.getElementById('brHost');
    if (!host || !window.BAReader || brOld()) return false;
    var art = document.createElement('div');
    art.className = 'reading';
    art.id = 'reading';
    var st0 = settings();
    BR = window.BAReader.mount({
      root: host,
      appId: 'agpeya',
      title: 'الأجبية',
      back: { href: '#/', label: 'رجوع إلى الأجبية' },
      section: { id: spec.sec, title: 'الأجبية' },
      position: { index: 0, total: 0, label: '' },
      index: { href: '#/', items: [] },
      prev: { disabled: true },
      next: { disabled: true },
      actions: {
        search: true, share: true,
        sound: { on: !!st0.snd, onToggle: function () { var s2 = settings(); s2.snd = !s2.snd; setSettings(s2); } }
      },
      initial: { font: st0.fs || 100, spacing: lhOf(st0).v, theme: st0.night ? 'dark' : 'light' },
      apply: {
        font: function (pct) { var s2 = settings(); s2.fs = pct; setSettings(s2); },
        spacing: function (v) { var s2 = settings(); s2.lhv = v; setSettings(s2); },
        theme: function (m) {
          var s2 = settings();
          s2.night = (m === 'dark') || (m === 'auto' && sysDark());
          setSettings(s2);
        }
      },
      article: art,
      onPrev: function () { readerGo(-1); },
      onNext: function () { readerGo(1); }
    });
    /* ٢٩ ديسمبر ٢٠٢٦ — تابات الصلاة الخمس تحت الستارة مباشرةً:
       شريط ثابت فوق منطقة القراءة (مش بيسكرول مع النص)، صف واحد دايمًا،
       وكل تاب بيفتح القسم بتاعه. شريط التصفح الداخلي (السابق · التالي · الفهرس)
       في مكانه تحت، جوّه كل قسم زي ما هو. */
    try {
      var shell = host.querySelector('.br-shell');
      if (shell && !document.getElementById('rdparts')) {
        var strip = document.createElement('div');
        strip.className = 'rdparts';
        strip.id = 'rdparts';
        strip.setAttribute('role', 'group');
        strip.setAttribute('aria-label', 'أقسام الصلاة');
        var anchor = shell.querySelector('.br-orient') || shell.querySelector('#br-scroll');
        shell.insertBefore(strip, anchor || null);
      }
    } catch (e) { }
    /* ٢٩ ديسمبر ٢٠٢٦ — شريط الطباعة اتشال من الأجبية بالكامل بقرار أبونا
       «انا ماطلبتش طباعة في الاجبية»: مفيش زر طباعة ولا مقاسات ورق ولا
       مكان محجوز. النص بياخد المساحة اللي كان الشريط واخدها. */
    return true;
  }


  /* R3: عنوان القسم جوه سطح القراءة نص عادي بخط فاصل — بأنماط مضمّنة !important
     عشان تتغلّب على قواعد الذهبي عالية التخصيص في ملفات التطبيق */
  function plainHeads() {
    var box = document.getElementById('reading');
    if (!box || !document.getElementById('brHost')) return;
    var dark = (document.querySelector('[data-reader]') || {}).getAttribute
      ? document.querySelector('[data-reader]').getAttribute('data-theme') === 'dark'
      : false;
    var line = dark ? 'rgba(250,244,233,.2)' : 'rgba(36,28,26,.14)';
    box.querySelectorAll('.bd-sech').forEach(function (el) {
      el.style.setProperty('border', '0', 'important');
      el.style.setProperty('border-bottom', '1px solid ' + line, 'important');
      el.style.setProperty('border-radius', '0', 'important');
      el.style.setProperty('box-shadow', 'none', 'important');
      el.style.setProperty('background', 'none', 'important');
      el.style.setProperty('justify-content', 'flex-start', 'important');
      el.style.setProperty('padding', '10px 0 6px', 'important');
      el.style.setProperty('color', 'inherit', 'important');
      el.querySelectorAll('*').forEach(function (c) {
        c.style.setProperty('box-shadow', 'none', 'important');
        c.style.setProperty('border', '0', 'important');
        c.style.setProperty('background', 'none', 'important');
      });
    });
  }

  function brSync() {
    if (!BR || !RD) return;
    var part = (RD.parts || [])[RD.pi] || { from: 0, to: RD.pages.length - 1 };
    var hourFlow = (RD.sec === 'agpeya');
    var lbl = hourFlow
      ? (RD.i + 1) + ' من ' + RD.pages.length
      : (RD.i - part.from + 1) + ' من ' + (part.to - part.from + 1);
    var items = [];
    (RD.parts || []).forEach(function (pt) {
      for (var i = pt.from; i <= pt.to; i++) {
        items.push({
          title: (RD.pages[i] && RD.pages[i].t) || ('صفحة ' + (i + 1)),
          href: '#/r/' + RD.sec + '/' + RD.part + '/' + i,
          current: i === RD.i,
          group: pt.title || ''    /* مقدمة · مزامير · الإنجيل · القطع · الختام بترتيب المصدر */
        });
      }
    });
    var prevOk = hourFlow ? RD.i > 0 : RD.i > part.from;
    var nextOk = hourFlow ? RD.i < RD.pages.length - 1 : RD.i < part.to;
    BR.update({
      title: RD.partTitle || 'الأجبية',
      section: { id: RD.sec, title: (RD.parts[RD.pi] || {}).title || RD.partTitle || 'الأجبية' },
      position: { index: RD.i, total: RD.pages.length, label: lbl },
      index: { href: '#/s/' + RD.sec, title: 'فهرس ' + (RD.partTitle || ''), items: items },
      prev: { disabled: !prevOk, href: '#/r/' + RD.sec + '/' + RD.part + '/' + Math.max(0, RD.i - 1), label: 'السابق' },
      next: { disabled: !nextOk, href: '#/r/' + RD.sec + '/' + RD.part + '/' + Math.min(RD.pages.length - 1, RD.i + 1), label: 'التالي' },
      actions: { search: true, share: true, sound: { on: !!settings().snd, onToggle: function () { var s2 = settings(); s2.snd = !s2.snd; setSettings(s2); } } }
    });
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
      mountBR(spec);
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
    var t = (document.querySelector('.appbar .tt b') || {}).textContent || 'الأجبية';
    var url = location.href;
    if (navigator.share) {
      navigator.share({ title: t, text: t + ' — الأجبية', url: url }).catch(function () {});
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
      CUT_MODE = isCutPage(t);
      if (t) h += secBar(t, (s.b || []).length, parasHTML(s.b));
      else h += '<div class="bd-plain">' + parasHTML(s.b) + '</div>';
      CUT_MODE = false;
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
    /* أبونا ٢٣ ديسمبر ٢٠٢٦: كارتات «السابق»/«التالي» اتشالت من التطبيق خلاص */
    return h;
  }

  function aboutView() {
    var h = bar('عن التطبيق', '', '#/', '');
    h += '<div class="reading">';
    h += '<h2>إيه اللي جوه الأجبية</h2>' +
      '<p>الصلوات السبع وصلاتا النوم والستار، كل ساعة بنصها الكامل: مقدمة الساعة، الصلاة الربانية، صلاة الشكر، المزمور الخمسون، مزامير الساعة بنصها، الإنجيل، القطع، الثلاث تقديسات، قانون الإيمان، التحليل، والطلبة.</p>' +
      '<p>نصف الليل بخدماته الثلاث، وصلاة الستار بكل مزاميرها.</p>';
    h += '<h2>المنهج</h2>' +
      '<p>«الأجبية» بتتكلم بلسان الكنيسة القبطية الأرثوذكسية المصرية: نصوصها وطقوسها، وحكم آبائها وعلمائها وقديسيها ومدافعيها، من مار مرقس الرسول لحد البابا تواضروس الثاني.</p>' +
      '<p>كل نص في التطبيق منسوب: الأب أو المؤلف، والعمل، والموضع، والشاهد (الفصل والعدد) لو كان قراءة، والمصدر المنشور اللي اتنقل منه. ومفيش نص بلا مصدر.</p>' +
      '<h2>المصادر</h2>' +
      '<p>النصوص: الأجبية — وتحت كل صفحة سطر بالنسبة الكاملة وموضعه ورابطه.</p>' +
      '<h2>ملاحظة</h2>' +
      '<p>لو فيه طبعة تانية أو رواية مختلفة لصلاة معينة، بلّغني وأنا أضيفها كاختيار منفصل من غير ما أدمجها في النص الأصلي.</p>' +
      '<p>التطبيق بيشتغل بدون إنترنت بعد أول فتح.</p></div>';
    return h;
  }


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
    else if (parts[0] === 's') {
      /* لينك قديم لقسم اتشال: يرجّع للبيت بدل صفحة فاضية */
      if (!sectionOf(parts[1])) { location.replace('#/'); return; }
      h = sectionView(parts[1]);
    }
    else if (parts[0] === 'p') { location.replace('#/r/' + parts[1] + '/' + parts[2] + '/0'); return; }
    else if (parts[0] === 'r') {
      if (!sectionOf(parts[1])) { location.replace('#/'); return; }
      h = readerView(parts[1], parts[2], parts[3] === 'end' ? -1 : (parseInt(parts[3], 10) || 0)); }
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
    }
    else if (parts[0] === 'pd') { location.replace('#/'); return; }
    else if (parts[0] === 'about') { h = aboutView(); }
    else { h = '<div class="empty">الصفحة غير موجودة. <a href="#/">ارجع للبيت</a></div>'; }
    var ob = document.querySelector('#app > .hback');
    if (ob) ob.parentNode.removeChild(ob);
    view.innerHTML = h;
    var hb = view.querySelector('.hback');
    if (hb) document.getElementById('app').appendChild(hb);
    if (!pendingReader && OUT && !document.getElementById('reading')) playGhost();
    if (pendingReader) { var pr = pendingReader; pendingReader = null; readerBoot(pr); }
    if (pendingItem) { var pi = pendingItem; pendingItem = null; loadItem(pi.file, pi.id, pi.sec, pi.part); }
    if (pendingHour) { var ph = pendingHour; pendingHour = null; loadItem(ph.file, ph.id, ph.sec, ph.part); }
    initWheels();
    afterRender(parts);
  }

  /* البكرتين: تكبير ٥٠→٢٠٠ (خطوة ١) · تباعد ١٫٠→٢٫٠ (خطوة ٠٫١) — أبونا ٢٣ ديسمبر ٢٠٢٦.
     البكرة بتتسحب باللمس، بتقف على قيمة صحيحة، والقيمة بتتحفظ في نفس إعدادات التطبيق. */
  function initWheels() {
    var all = view.querySelectorAll('.whl');
    for (var w = 0; w < all.length; w++) {
      (function (box) {
        if (box.__wired) return;
        box.__wired = 1;
        var inner = box.querySelector('.whl-in');
        if (!inner) return;
        var items = [].slice.call(inner.children);
        if (!items.length) return;
        var kind = box.getAttribute('data-whl');
        var step = kind === 'fs' ? 1 : 0.1;
        var min = kind === 'fs' ? 50 : 1;
        var H = items[0].offsetHeight || 24;
        var pad = Math.max(0, Math.round((box.clientHeight - H) / 2));
        var s0 = settings();
        var val0 = kind === 'fs' ? (s0.fs || 100) : lhOf(s0).v;
        var idx0 = Math.max(0, Math.min(items.length - 1, Math.round((val0 - min) / step)));
        var mark = function (i) {
          var its = box.querySelectorAll('.whl-in span');
          for (var k = 0; k < its.length; k++) its[k].classList.toggle('on', k === i);
        };
        /* ٢٥ ديسمبر ٢٠٢٦ — خلل تستّي: التستّي كان بيحصل قبل التخطيط، فـscrollTop بيفضل صفر
           ومعالج السكرول كان بيكتب fs=50 (أرضية المدى) في الإعدادات — يعني فتح الرئيسية
           كان بيصغّر خط الأجبية للنص، والبكرة تقرأ ٥٠٪. الحل: نستّى بعد أول frame،
           وما نكتبش أي إعداد قبل ما المستخدم يلمس البكرة بنفسه. */
        var userAct = false, wq = false;
        ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (t) {
          box.addEventListener(t, function () { userAct = true; }, { passive: true });
        });
        /* ٢٥ ديسمبر ٢٠٢٦ — الستارة بتحط overflow:hidden على البكرة بأمر inline تحت ٤٢٠px،
           فـscrollTop ما بيثبتش على صفر والبكرة تبقى مش قابلة للسحب (نفس اللي اتصلّح في
           shared/ui/wheel.js). بنرجّع حق السكرول للبكرة بنفسها. */
        var heal = function () {
          try {
            box.style.setProperty('overflow-y', 'auto', 'important');
            box.style.setProperty('overflow-x', 'hidden', 'important');
          } catch (e) { }
        };
        heal();
        try { window.addEventListener('resize', heal); } catch (e) { }
        var place = function () {
          var its = box.querySelectorAll('.whl-in span');
          var h2 = (its[0] && its[0].offsetHeight) || H;
          /* ٢٦ ديسمبر ٢٠٢٦ — المكان بيتحسب من الإعدادات في كل مرة، مش مرة واحدة عند الرسم:
             تبديل الوضع بيخلّي الستارة تعيد ستايل البكرة (inline width/overflow) فترجّع
             scrollTop لصفر، والتستّي في initWheels بيحصل في أول ٢٫٥ ثانية بعد الرسم بس —
             فبعد تبديل الوضع مفيش حاجة كانت بترجّع المكان، والبكرة تقف على «50%» و«1.0». */
          var sv = settings();
          var vv = (kind === 'fs') ? (sv.fs || 100) : lhOf(sv).v;
          idx0 = Math.max(0, Math.min(items.length - 1, Math.round((vv - min) / step)));
          box.scrollTop = idx0 * h2;
          mark(idx0);
        };
        box.__place = place;
        place();
        var placeIfIdle = function () { if (!userAct) place(); };
        try { requestAnimationFrame(placeIfIdle); } catch (e) { }
        setTimeout(placeIfIdle, 300);
        setTimeout(placeIfIdle, 900);
        /* ٢٥ ديسمبر ٢٠٢٦ — الستارة بتعيد ستايل البكرة بعد ~١٫٥ ثانية (بتضيف width/color inline)
           وبترجّع scrollTop لصفر، فالبكرة تقف على أول قيمة (٥٠٪) وهي المفروض على ١٠٠٪.
           بنراقب البكرة نفسها بس (ستايل/أولاد) ونعيد التستّي مجمّع في rAF، وما بنعملش حاجة
           لو المستخدم لمسها. */
        setTimeout(placeIfIdle, 1500);
        setTimeout(placeIfIdle, 2500);
        try {
          var moW = new MutationObserver(function () {
            if (wq) return;
            wq = true;
            requestAnimationFrame(function () { wq = false; placeIfIdle(); });
          });
          moW.observe(box, { attributes: true, attributeFilter: ['style', 'class'], childList: true, subtree: false });
        } catch (e) { }
        var tmr = null;
        box.addEventListener('scroll', function () {
          if (!userAct) return;
          if (tmr) clearTimeout(tmr);
          tmr = setTimeout(function () {
            var i = Math.max(0, Math.min(items.length - 1, Math.round(box.scrollTop / H)));
            mark(i);
            var st = settings();
            if (kind === 'fs') st.fs = Math.round(min + i * step);
            else st.lhv = Math.round((min + i * step) * 10) / 10;
            setSettings(st);
            var nowVal = (kind === 'fs' ? st.fs : st.lhv);
            box.setAttribute('aria-valuenow', String(nowVal));
            box.setAttribute('aria-valuetext', String(nowVal) + (WHL_UNIT[kind] || ''));
          }, 110);
        }, { passive: true });
        /* ٢٥ ديسمبر ٢٠٢٦: البكرة كانت بتتسحب باللمس بس — من الكيبورد ما كانتش بتتحرك.
           أسهم لفوق/لتحت بخطوة، Home/End للأول والآخر. */
        box.addEventListener('keydown', function (e) {
          var d = 0;
          if (e.key === 'ArrowUp') d = -1;
          else if (e.key === 'ArrowDown') d = 1;
          else if (e.key === 'Home') { box.scrollTop = 0; e.preventDefault(); return; }
          else if (e.key === 'End') { box.scrollTop = (items.length - 1) * H; e.preventDefault(); return; }
          else return;
          e.preventDefault();
          box.scrollTop = Math.max(0, Math.min((items.length - 1) * H, box.scrollTop + d * H));
        });
      })(all[w]);
    }
  }

  /* ٢٦ ديسمبر ٢٠٢٦ — بعد أي تغيير في الوضع: نرجّع البكرتين على قيمتهما المحفوظة */
  function syncWheels() {
    var all = view.querySelectorAll('.whl');
    for (var i = 0; i < all.length; i++) { if (all[i].__place) all[i].__place(); }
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
        var hitHref = (x.n != null) ? '#/r/' + x.s + '/' + x.p + '/' + x.n : itemHref(x.f, x.i, x.s, x.p);
        h += '<a class="hit" href="' + hitHref + '"><b>' + esc(x.t) + '</b><span>' +
          esc((sec ? sec.title : '') + (x.g ? ' · ' + x.g : '')) + (sn ? '<br>' + esc(sn) : '') + '</span></a>';
      });
      h += '</div>';
      box.innerHTML = h;
    });
  }

  /* ---------------- global actions ---------------- */
  document.addEventListener('click', function (e) {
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
    /* ٢٠٢٦-١٢-٢٠: الضغط على النسبة يرجّع الحجم ١٠٠٪ (زي مناسبات/عظات/قديسين) */
    else if (act === 'fsz') { s.fs = 100; setSettings(s); }
    else if (act === 'night') {
      s.night = !s.night; setSettings(s);   /* اختيار صريح: من هنا بنبطل نتبع النظام */
      try { requestAnimationFrame(syncWheels); } catch (e) { }
      setTimeout(syncWheels, 60);
      setTimeout(syncWheels, 400);
      setTimeout(syncWheels, 1100);
      var ns = document.querySelectorAll('[data-act="night"]');
      for (var ni = 0; ni < ns.length; ni++) {
        ns[ni].classList.toggle('on', s.night);
        ns[ni].setAttribute('aria-pressed', s.night ? 'true' : 'false');
        if (!ns[ni].classList.contains('hthm') && !ns[ni].querySelector('svg')) ns[ni].textContent = s.night ? '☀' : '☾';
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
  /* ٢٥ ديسمبر ٢٠٢٦ — هجرة مرة واحدة: كل من فتح الرئيسية قبل إصلاح تستّي البكرة اتكتب عنده
     fs=50 (أرضية المدى) من غير ما يلمسها، يعني خطه كان نص الحجم. بنرجّعه للحجم الافتراضي
     مرة واحدة بس (علامة fsMig) — اللي بعد كده بيتحفظ زي ما هو. */
  function migrateFs() {
    var s = load(K_SET, null);
    if (!s || s.fsMig) return;
    if (Math.round(Number(s.fs)) === 50) s.fs = 100;
    s.fsMig = 1;
    save(K_SET, s);
  }
  function boot() {
    migrateFs();
    var s0 = settings();
    if (/[?&]night/.test(location.search)) { s0.night = true; save(K_SET, s0); }
    var fm = location.search.match(/[?&]fs=(\d+)/);
    if (fm) { s0.fs = Math.max(80, Math.min(170, parseInt(fm[1], 10) || 100)); save(K_SET, s0); }
    applySettings(s0);
    view.innerHTML = '<div class="loading">بنجهّز الأجبية…</div>';
    Promise.all([
      getJSON('data/index.json')
    ]).then(function (r) {
      IDX = r[0]; SEARCH = [];
      buildMaps();
      route();
    }).catch(function () {
      view.innerHTML = '<div class="empty">التطبيق ما قدرش يفتح. افتحه من النت مرة واحدة.</div>';
    });
    window.addEventListener('hashchange', route);
  }

  boot();
})();

/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر ٢٠٢٦) */
(function () {
  var SEL = '.reading .bd-sec[data-scr] p';
  function mark() {
    var els = document.querySelectorAll(SEL), i, j, el, r, rects, tops, n, t;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      
      if (el.hasAttribute('data-vlong')) el.removeAttribute('data-vlong');
      try {
        r = document.createRange(); r.selectNodeContents(el);
        rects = r.getClientRects(); tops = {}; n = 0;
        for (j = 0; j < rects.length; j++) {
          if (rects[j].height > 0 && rects[j].width > 0) { t = Math.round(rects[j].top); if (!tops[t]) { tops[t] = 1; n++; } }
        }
        if (n > 3) el.setAttribute('data-vlong', '');
      } catch (e) {}
    }
  }
  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(mark, 80); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
  window.addEventListener('resize', later);
  window.addEventListener('hashchange', later);
  window.addEventListener('orientationchange', later);
  document.addEventListener('click', later, true);
  try { new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();
