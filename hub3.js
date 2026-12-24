/* hub3.js — بيت أبويا · الهَب والتنقل (المرحلة الثالثة · H1 + H2)
   سطر التاريخ، «النهارده»، «تابع القراءة»، شريط التنقل والصفائح، وروابط «عن التطبيق».
   بيعتمد على اللي موجود فعلاً: entry.js بيرسم #reading (خطة اليوم + آخر موضع قراءة)،
   و/katamares/coptic.js وseasons.js للتاريخ القبطي والمناسبة. مفيش محتوى ديني جديد هنا. */
(function () {
  'use strict';

  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };

  /* ---------- أرقام عربية-هندية للعرض ---------- */
  /* ٢٤ ديسمبر ٢٠٢٦ (قاعدة أبونا): الأرقام إنجليزي في كل حاجة إلا مراجع الآيات.
     كانت الدالة بتحوّل كل رقم لهندي، فسطر التاريخ كان «٢٤ ديسمبر ٢٠٢٦ · ١٥ كيهك ١٤٣٠».
     بقت بترجّع الرقم كما هو — النص العربي والمنظر ما اتغيّرش، الأرقام بس. */
  function ar(n) { return String(n); }

  /* ---------- التاريخ القبطي ----------
     الأساس: Copt.gregorianToCoptic من /katamares/coptic.js (نفس منطق التطبيقات).
     لو الملف مش محمّل (أوفلاين أو الصفحة فتحت قبل السكربت) بنحسب بنفس المعادلة
     بنفس حقبة اليوم ١٠٣٦٠٥، عشان السطر ما يفضلش فاضي أو غلط. */
  var C_MONTHS = ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبه', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'النسيء'];
  var G_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var WEEK = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var EPOCH = 103605;

  function fallbackCoptic(y, m, d) {
    var cum = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    var py = y - 1;
    var gLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    var n = py * 365 + Math.floor(py / 4) - Math.floor(py / 100) + Math.floor(py / 400) + cum[m - 1] + (m > 2 && gLeap ? 1 : 0) + d;
    var cy = Math.floor((4 * (n - EPOCH) + 1463) / 1461);
    var cToDay = function (yy, mm, dd) { return EPOCH - 1 + 365 * (yy - 1) + Math.floor(yy / 4) + 30 * (mm - 1) + dd; };
    var cm = Math.floor((n - cToDay(cy, 1, 1)) / 30) + 1;
    var cd = n - cToDay(cy, cm, 1) + 1;
    return { y: cy, m: cm, d: cd, wd: ((n % 7) + 7) % 7 };
  }

  function copticOf(date) {
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    try {
      if (window.Copt && window.Copt.gregorianToCoptic) {
        var c = window.Copt.gregorianToCoptic(y, m, d);
        if (c) return c;
      }
    } catch (e) { }
    return fallbackCoptic(y, m, d);
  }

  function seasonOf(date) {
    try {
      if (window.Seasons && window.Seasons.season) {
        var list = window.Seasons.season(date.getFullYear(), date.getMonth() + 1, date.getDate());
        if (list && list.length) return list[0].label + (list[0].week ? ' · الأسبوع ' + ar(list[0].week) : '');
      }
    } catch (e) { }
    return '';
  }

  function paintDate() {
    var now = new Date();
    var g = $('#dl-greg'), c = $('#dl-copt'), o = $('#dl-occ');
    if (g) g.textContent = WEEK[now.getDay()] + ' ' + ar(now.getDate()) + ' ' + G_MONTHS[now.getMonth()] + ' ' + ar(now.getFullYear());
    var cp = copticOf(now);
    if (c && cp) c.textContent = ar(cp.d) + ' ' + (C_MONTHS[cp.m - 1] || '') + ' ' + ar(cp.y);
    var label = seasonOf(now);
    /* ٢٤ ديسمبر ٢٠٢٦: «شهر كيهك» كان بيتكرر في سطر تحت «15 كيهك 1743».
       لو المناسبة مجرد اسم الشهر القبطي اللي سطر التاريخ قاله، السطر بيتشال. */
    if (label && cp) {
      var mn = C_MONTHS[cp.m - 1] || '';
      var plain = String(label).replace(/\s*·\s*الأسبوع.*$/, '').replace(/^شهر\s+/, '').trim();
      if (mn && plain === mn) label = '';
    }
    if (o) {
      if (label) { o.textContent = label; o.hidden = false; o.classList.add('dl-occ'); }
      else { o.hidden = true; o.textContent = ''; }
    }
  }

  /* ---------- ساعات الصلاة: نفس مواعيد تطبيق الأجبية ---------- */
  var HOURS = [['midnight', 'صلاة نصف الليل', 0], ['prime', 'صلاة باكر', 6], ['terce', 'صلاة الثالثة', 9],
    ['sext', 'صلاة السادسة', 12], ['none', 'صلاة التاسعة', 15], ['vespers', 'صلاة الغروب', 18],
    ['compline', 'صلاة النوم', 21], ['veil', 'صلاة الستار', 23]];

  function hourNow(d) {
    var n = d.getHours() + d.getMinutes() / 60, pick = HOURS[0];
    for (var i = 0; i < HOURS.length; i++) { if (HOURS[i][2] <= n) pick = HOURS[i]; }
    return pick;
  }

  function paintHour() {
    var el = $('#q-hour'), lab = $('#q-hour-l');
    if (!el || !lab) return;
    var h = hourNow(new Date());
    lab.textContent = h[1];
    el.setAttribute('href', '/agpeya/#/r/agpeya/' + h[0] + '/0');
    el.setAttribute('aria-label', h[1] + '، تفتح في الأجبية');
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* لينك محفوظ فيه تاريخ صريح (?d=YYYY-MM-DD) بيتحفظ زي ما هو — التاريخ بيتحسب من ساعة الجهاز
     لما مفيش تاريخ صريح، ويوم المراجعة نفسه ما بيتثبّتش في الكود. */
  function explicitDate() {
    var m = (location.search || '').match(/[?&]d=(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : '';
  }

  function paintDaily() {
    var now = new Date();
    var tam = $('#t-tam');
    if (tam) tam.setAttribute('href', '/katamares/?d=' + (explicitDate() || (now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()))));
    /* إصحاح اليوم: من كارت الخطة اللي entry.js بيرسمه في #reading (مصدر واحد للحقيقة) */
    var t = $('#reading .today'), chip = $('#q-chap'), chipV = $('#t-chap-v');
    if (t && chip) {
      var href = t.getAttribute('href');
      if (href) {
        chip.setAttribute('href', href);
        var tt = t.querySelector('.tt');
        /* «سفر المكابيين الثاني · الإصحاح 1» كانت بتلفّ تلات سطور في البلاطة الضيقة،
           و«1» يفضل لوحده في سطر. شيل «سفر » بيخليها سطرين نضيفين. */
        if (chipV && tt) chipV.textContent = tt.textContent.replace(/^سفر\s+/, '');
      }
    }
    /* تابع القراءة: بس لو فيه وجهة محفوظة صالحة (entry.js مش بيرسمه غير كده) */
    var b = $('#reading .banner'), res = $('#resume'), rv = $('#resume-v');
    if (b && res && rv) {
      var bh = b.getAttribute('href');
      var bt = b.querySelector('.bt');
      if (bh) {
        res.setAttribute('href', bh);
        rv.textContent = bt ? bt.textContent : 'آخر موضع قراءة';
        res.hidden = false;
      }
    }
  }

  function paintAll() { paintDate(); paintHour(); paintDaily(); }

  /* إعادة الحساب عند الرجوع لتاب معلّق أو عبور حد يوم/ساعة */
  var boundaryTimer = null;
  function scheduleBoundary() {
    clearTimeout(boundaryTimer);
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    /* أقرب حد ساعة كمان، لأن ساعة الصلاة بتتغيّر كل ٣ ساعات */
    var nextHour = new Date(now.getTime() + (60 - now.getMinutes()) * 60000 + 5000);
    var at = Math.min(next.getTime(), nextHour.getTime()) - now.getTime();
    boundaryTimer = setTimeout(function () { paintAll(); scheduleBoundary(); }, Math.max(15000, at));
  }

  paintAll();
  doc.addEventListener('DOMContentLoaded', paintAll);
  window.addEventListener('load', paintAll);
  [300, 1200, 3000, 6000].forEach(function (ms) { setTimeout(paintAll, ms); });
  doc.addEventListener('visibilitychange', function () {
    if (doc.visibilityState === 'visible') { paintAll(); scheduleBoundary(); }
  });
  window.addEventListener('focus', paintAll);
  scheduleBoundary();

  /* ---------- الصفائح: الصلوات والمزيد ---------- */
  var lastFocus = null, openId = null;

  function focusables(el) {
    return $$('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])', el)
      .filter(function (x) { return x.offsetWidth || x.offsetHeight || x.getClientRects().length; });
  }

  function setExpanded(id, on) {
    var btn = id === 'sheetPrayer' ? $('#prayerBtn') : id === 'sheetMore' ? $('#moreBtn') : $('#menuBtn');
    [btn, $('#moreBtn'), $('#prayerBtn'), $('#menuBtn')].forEach(function (b) {
      if (!b) return;
      var owns = (id === 'sheetPrayer' && b.id === 'prayerBtn') || (id === 'sheetMore' && (b.id === 'moreBtn' || b.id === 'menuBtn'));
      if (owns) b.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
  }

  function openSheet(id, opener) {
    var w = doc.getElementById(id);
    if (!w || openId) return;
    openId = id;
    lastFocus = opener || doc.activeElement;
    w.hidden = false;
    doc.documentElement.style.overflow = 'hidden';
    setExpanded(id, true);
    /* بنحافظ على أي حالة موجودة في المدخل (بحث/تركيز/سكرول) بدل ما نمسحها */
    try { history.pushState(Object.assign({}, history.state || {}, { h3sheet: id }), '', location.pathname + location.search); } catch (e) { }
    var f = focusables(w);
    if (f.length) { try { f[0].focus(); } catch (e) { } }
  }

  /* الرجوع بيرجّع التركيز للزرار اللي فتح الصفيحة، سواء اتقفلت بـBack أو بـEsc أو بزرار الإغلاق.
     قبل كده مسار Esc/الإغلاق كان بيعمل history.back() والـpopstate بيلاقي الصفيحة مقفولة فيسيب التركيز على BODY. */
  var pendingFocus = false;
  function restoreFocus() {
    pendingFocus = false;
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { try { lastFocus.focus(); } catch (e2) { } } }
    lastFocus = null;
  }

  function closeSheet(fromPop) {
    if (!openId) { if (pendingFocus) restoreFocus(); return; }
    var w = doc.getElementById(openId);
    if (w) w.hidden = true;
    setExpanded(openId, false);
    openId = null;
    doc.documentElement.style.overflow = '';
    if (!fromPop) {
      var st = history.state;
      if (st && st.h3sheet) { pendingFocus = true; history.back(); return; }
    }
    restoreFocus();
  }

  var prayerBtn = $('#prayerBtn'), moreBtn = $('#moreBtn'), menuBtn = $('#menuBtn');
  if (prayerBtn) prayerBtn.addEventListener('click', function () { openSheet('sheetPrayer', prayerBtn); });
  if (moreBtn) moreBtn.addEventListener('click', function () { openSheet('sheetMore', moreBtn); });
  if (menuBtn) menuBtn.addEventListener('click', function () { openSheet('sheetMore', menuBtn); });

  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var closer = t.closest('[data-close]');
    if (closer) { e.preventDefault(); closeSheet(false); return; }
    var about = t.closest('[data-about]');
    if (about) {
      e.preventDefault();
      if (openId) closeSheet(false);
      var ab = doc.getElementById('aboutBtn');
      if (ab) { ab.click(); }
      var which = about.getAttribute('data-about');
      setTimeout(function () {
        var box = doc.getElementById('about');
        if (!box) return;
        var target = which === 'src' ? box.querySelectorAll('h3')[1] : which === 'sup' ? box.querySelector('.aboutlead') : null;
        if (target) { try { target.setAttribute('tabindex', '-1'); target.focus(); } catch (er) { } try { target.scrollIntoView({ block: 'center' }); } catch (er) { } }
        else { var cl = doc.getElementById('aboutClose'); if (cl) cl.focus(); }
      }, 260);
    }
  });

  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openId) { e.preventDefault(); closeSheet(false); return; }
    if (e.key !== 'Tab' || !openId) return;
    var w = doc.getElementById(openId);
    if (!w) return;
    var f = focusables(w);
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (doc.activeElement === first || !w.contains(doc.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* مالك واحد لـpopstate: الرجوع بيقفل الصفيحة الأول (لأنها هي اللي ملكة مدخل التاريخ) */
  window.addEventListener('popstate', function () {
    if (openId) closeSheet(true);
    else if (pendingFocus) restoreFocus();
  });

  /* ---------- إعلان الانتقال لقارئ (لغير المبصرين) ---------- */
  var live = doc.createElement('p');
  live.id = 'h3live';
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  live.style.cssText = 'position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
  doc.body.appendChild(live);
  window.hubAnnounce = function (msg) {
    if (!live) return;
    live.textContent = '';
    setTimeout(function () { live.textContent = msg; }, 30);
  };
})();
