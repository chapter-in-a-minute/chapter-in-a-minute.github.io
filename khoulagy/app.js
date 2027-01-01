(function () {
  'use strict';

/* ثوابت التقليب — أي تعديل جاي في سطر واحد (أبونا ١٤ ديسمبر ٢٠٢٦):
   المدة ١٢٠٠ms · الصوت ٥٥٪ من صوت الجهاز */
const FLIP_DURATION = 690;
const FLIP_VOLUME = 0.55;
try { document.documentElement.style.setProperty('--fold', FLIP_DURATION + 'ms'); } catch (e) { }

  /* مفاتيح التخزين خاصة بالخولاجي (khoulagy.*) — تطبيق جديد على نفس الأصل،
     فمش بيرث إعدادات تطبيق تاني ولا بيلمس مفاتيحه. */
  var K_SET = 'khoulagy.settings', K_RESUME = 'khoulagy.resume1', K_MARKS = 'khoulagy.marks';
  /* تباعد السطور: تلات مستويات — القيمة بتتطبق على النص فعلاً عن طريق --lh */
  var LH_LEVELS = [{ v: 1.62, n: 'ضيق' }, { v: 1.88, n: 'عادي' }, { v: 2.25, n: 'واسع' }];
  function lhOf(s) { var k = (s && s.lh != null) ? s.lh : 1; return LH_LEVELS[k] || LH_LEVELS[1]; }
  var view = document.getElementById('view');
  var IDX = null, SEARCH = null;
  var pendingItem = null, pendingHour = null, pendingOpenStage = null;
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
    document.documentElement.style.setProperty('--lh', String((s.lhv && isFinite(s.lhv)) ? s.lhv : lhOf(s).v));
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
    var titles = (IDX.sections || []).length > 1 ? (IDX.sections || []).map(function (x) { return x.title; }).join(' · ') : '';
    return '<div class="appbar">' +
      '<a class="bk" href="/" aria-label="رجوع إلى بيت أبويا">›</a>' +
      '<div class="tt"><b>الخولاجي</b>' + (titles ? '<i>' + esc(titles) + '</i>' : '') + '</div>' +
      toolButtons(null) +
      '</div>';
  }
  /* التوجيه الطقسي ظاهر دايمًا افتراضيًا (زي الكتاب المطبوع)، والزرار بيخفيه */
  function applyRub(on) {
    document.documentElement.classList.toggle('rub-off', !on);
  }
  /* ٢٣ ديسمبر ٢٠٢٦ — «وضع الخدّام»: حبة تختار صاحب الكلام، والباقي يهدى مكانه.
     الشكل بس — مفيش حرف واحد بيتغيّر أو بيتشال من نص الصلاة. */
  function applyRoleFocus(f) {
    if (f) document.documentElement.setAttribute('data-rf', f);
    else document.documentElement.removeAttribute('data-rf');
  }
  function applyCols(mode) {
    document.documentElement.classList.toggle('c2stack', mode === 'one');
  }
  function legendHTML() {
    var f = settings().rf || '';
    var one = function (cls, role, label) {
      var on = f === role;
      return '<button type="button" class="lg ' + cls + (on ? ' on' : '') + '" data-role="' + role +
        '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>';
    };
    return '<div class="legend" id="rlegend" role="group" aria-label="وضع الخدّام">' +
      one('pr', 'pr', 'الكاهن') + one('dk', 'dk', 'الشماس') + one('pp', 'pp', 'الشعب') +
      one('ru', 'rub', 'توجيه طقسي') + '</div>';
  }

  function toolButtons(marked, skipNight) {
    var s = settings();
    return '<div class="tools">' +
      '<button class="tbtn rubt' + (settings().rub === false ? '' : ' on') + '" type="button" data-act="rub" aria-label="إظهار/إخفاء التوجيه الطقسي" aria-pressed="' + (settings().rub === false ? 'false' : 'true') + '">◇</button>' +
      (skipNight ? '' : '<button class="tbtn hthm' + (s.night ? ' on' : '') + '" type="button" data-act="night" aria-label="تغيير الوضع">' + I_SUN + I_MOON + '</button>') +
      (marked != null ? '<button class="tbtn' + (marked ? ' on' : '') + '" data-act="mark" aria-label="علامة">★</button>' : '') +
      '</div>';
  }

  /* ---------------- الستارة العلوية: نفس «بدع وهرطقات» بالحرف ---------------- */
  var I_BKAR = '<svg class="bkar" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';
  var I_SUN = '<svg class="i-sun" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"></circle><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"></path></svg>';
  var I_SRCH = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>';
  var I_MOON = '<svg class="i-moon" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"></path></svg>';

  function curtain(title, sub, backHref, withZoom) {
    /* ١٨ ديسمبر ٢٠٢٦ — الستارة على بناء «عظات يومية»: أيقونة ٦٤ فوق، الاسم، الوصف،
       رجوع في طرف والوضع الليلي في الطرف التاني. مفيش صف أدوات زيادة جوه الستارة. */
    return '<header class="top bargrid" data-appbar>' +
      '<span class="bargrid-whl bawwhlrow" id="bawWheelRow" role="group" aria-label="ضبط الكتابة"></span>' +
      (backHref ? '<a class="bk" href="' + backHref + '" aria-label="رجوع">' + I_BKAR + 'رجوع</a>' : '') +
      '<img src="icons/icon-192.png" alt="" width="26" height="26">' +
      '<h1 style="font-family:TasbehDisplay,TasbehAmiri,serif">' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</h1>' +
      '<button class="tbtn hthm" type="button" style="border-radius:50%!important" data-act="night" aria-label="تغيير الوضع">' + I_SUN + I_MOON + '</button>' +
      '</header>';
  }

  /* ---------------- الشكل الخارجي: حبات وكروت ولوحة تفتح على نفس الصفحة ---------------- */
  var ROLES = null;          /* data/roles.json — مين بيتكلم في كل قطعة */
  var OPEN_PART = null;      /* قسم مفتوح عند الدخول من لينك قديم */

  /* ---------- زر رجوع الموبايل (٢٥ ديسمبر ٢٠٢٦، نفس حل إصحاح بالحرف) ----------
     كل فتحة جوه التطبيق (قسم/مرحلة/بحث) بتضيف history entry، وpopstate بيقفل اللي مفتوح
     بدل ما يخرج من الموقع. الزرار الداخلي «رجوع» ما اتغيرش، ومفيش أي لمس لكود العجلة. */
  var __views = [];
  function viewOpen(close) {
    try { history.pushState({ khView: 1 }, ''); } catch (e) { return; }
    if (typeof close === 'function') __views.push(close);
  }
  addEventListener('popstate', function () {
    var close = __views.pop();
    if (close) { try { close(); } catch (e) { } }
  });

  /* ---------- البكرة (أبونا ٢٤ ديسمبر ٢٠٢٦) ---------- */
  var __wheelNode = null, __wsync = false, __wuser = false;
  try {
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (t) {
      document.addEventListener(t, function (e) {
        if (e.target && e.target.closest && e.target.closest('.whl')) __wuser = true;
      }, { passive: true, capture: true });
    });
  } catch (e) { }
  function fsNow() { return Math.round(settings().fs || 100); }
  function lhNow() { var s = settings(); return (s.lhv && isFinite(s.lhv)) ? Number(s.lhv) : lhOf(s).v; }
  function mountWheel() {
    var row = document.getElementById('bawWheelRow');
    if (!row || !window.BAWWhl) return;
    if (!__wheelNode) {
      __wheelNode = document.createElement('div');
      __wheelNode.className = 'bawwhlpair';
      /* ٢٥ ديسمبر ٢٠٢٦: البكرة بقت تعرض النسبة الحقيقية — ١٠٠٪ = الحجم الافتراضي (كانت ×١٫٤ فتظهر ١٤٠٪). */
      __wheelNode.innerHTML = BAWWhl.html('fs', fsNow()) + BAWWhl.html('lh', Math.round(lhNow() * 100) / 100);
      window.__tw = (window.__tw || 0) + 1;
      try {
        BAWWhl.init(__wheelNode, function (k, v) {
          if (__wsync || !__wuser) return;
          var s = settings();
          if (k === 'fs') { s.fs = Math.round(v); }
          else { s.lhv = Math.round(v * 100) / 100; }
          setSettings(s);
        });
      } catch (e) { window.__terr = e.message; }
    }
    row.appendChild(__wheelNode);
    syncWheel();
    afterLayout();
  }
  function syncWheel() {
    if (!__wheelNode || __wsync) return;
    __wsync = true;
    try {
      putW('fs', fsNow());
      putW('lh', Math.round(lhNow() * 100) / 100);
    } finally { __wsync = false; }
  }
  function putW(kind, real) {
    var b = __wheelNode.querySelector('.whl[data-whl="' + kind + '"]');
    if (!b) return;
    var inner = b.querySelector('.whl-in');
    if (!inner || !inner.children.length) return;
    var H = inner.children[0].offsetHeight;
    if (!H) return;
    /* ٢٧ ديسمبر ٢٠٢٦: المقياس بقى نفس مقياس wheel.js (١٫٠–٢٫٢ خطوة ٠٫٠٥).
       كان ÷١٫٤ ومدى ٠٫٨ وخطوة ٠٫١، فقيمة 1.60 كانت بتوقف على صف 1.15. */
    var shown = kind === 'lh' ? real : Math.round(real);
    var min = kind === 'lh' ? 1.0 : 50, step = kind === 'lh' ? 0.05 : 1;
    var idx = Math.max(0, Math.min(inner.children.length - 1, Math.round((shown - min) / step)));
    b.setAttribute('aria-valuenow', String(real));
    if (Math.abs(b.scrollTop - idx * H) > 1) b.scrollTop = idx * H;
  }
  /* ٢٧ ديسمبر ٢٠٢٦ (أبونا: «الضغطة على صف مش بتغيّر القيمة») — اللمسة على صف في البكرة
     بتحدد القيمة وتطبّقها فورًا، زي السحب بالظبط. السكرول ما اتغيّرش ولا اتمس. */
  document.addEventListener('click', function (e) {
    /* ٢٧ ديسمبر ٢٠٢٦ (قرار أبونا (أ)): اللمس على بكرة الشريط بيفتح النافذة المنبثقة
       بتاعة نفس النوع، والنافذة هي اللي بتطبّق (٣ صفوف × ٤٤px). */
    var sp = e.target && e.target.closest ? e.target.closest('.whl-in > span') : null;
    if (!sp) return;
    var b = sp.closest('.whl');
    if (!b) return;
    var kind = b.getAttribute('data-whl');
    if (!kind) return;
    e.preventDefault(); e.stopPropagation();
    /* ٢٧ ديسمبر ٢٠٢٦ (إصلاح): الدالة معرّفة جوّه باني الفاب، فبنناديها عبر الجسر
       بدل ما نناديها بالاسم هنا (كانت بترمي ReferenceError واللمسة مبتعملش حاجة). */
    if (window.__khBar && window.__khBar.open) window.__khBar.open(kind, b);
  });
  /* ٢٧ ديسمبر ٢٠٢٦ — أي لمسة برّه النافذة المنبثقة تقفلها (زي أي نافذة تانية). */
  document.addEventListener('click', function (e) {
    var B = window.__khBar;
    if (!B || !B.isOpen || !B.isOpen()) return;
    if (e.target && e.target.closest && e.target.closest('.kh-barpop')) return;
    if (e.target && e.target.closest && e.target.closest('.whl')) return;
    B.close();
  }, true);
  /* ٢٧ ديسمبر ٢٠٢٦ (إصلاح ٢): بكرة الشريط كانت بتفضل على أول صف (٥٠٪) بعد التحميل رغم إن
     القيمة المحفوظة ١٣٠ — وقت البناء ارتفاع الصف لسه صفر فـputW بيخرج. بنعيد تثبيت الموضع
     لحد ما تستقر (٤٠ محاولة × ١٥٠ms)، وبنسكت فورًا أول ما المستخدم يلمس البكرة. */
  (function () {
    var n = 0, iv = setInterval(function () {
      n++;
      if (n > 40 || !__wheelNode || __wuser) { clearInterval(iv); return; }
      syncWheel();
    }, 150);
  })();
  /* ٢٥ ديسمبر ٢٠٢٦ — الرقم المعروض بيتكتب من القيمة المحفوظة، مش من الصف اللي العجلة واقفة عليه.
     العجلة بتترسم قبل ما الـlayout يستقر (الخطوط، والستارة بترجّع scrollTop لصفر عند ~٠٫٩–٢٫٤ ث)،
     فالرقم كان بيقع على ٥٠٪. بنستّى بعد الـlayout (fonts.ready + rAF) ونكتب الرقم من fsNow()
     ونعيد الموضع. مفيش setInterval، والمراقب على عقدة العجلة نفسها بس، وبيوقف أول ما المستخدم يلمس. */
  function stampFs() {
    if (__wuser || !__wheelNode) return;
    var b = __wheelNode.querySelector('.whl[data-whl="fs"]');
    if (!b) return;
    var v = String(fsNow());
    var items = b.querySelectorAll('.whl-in span');
    for (var i = 0; i < items.length; i++) {
      var on = items[i].getAttribute('data-v') === v;
      if (on !== items[i].classList.contains('on')) items[i].classList.toggle('on', on);
    }
    if (b.getAttribute('aria-valuenow') !== v) b.setAttribute('aria-valuenow', v);
  }
  var __wq = false;
  function placeWheels() {
    if (__wuser || !__wheelNode) return;
    try { syncWheel(); } catch (e) { }
    stampFs();
  }
  function placeSoon() {
    if (__wq) return;
    __wq = true;
    try {
      requestAnimationFrame(function () { __wq = false; placeWheels(); });
    } catch (e) { __wq = false; placeWheels(); }
  }
  function afterLayout() {
    placeSoon();
    try {
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(placeSoon).catch(function () { });
      }
    } catch (e) { }
    setTimeout(placeSoon, 0);
    setTimeout(placeSoon, 300);
    setTimeout(placeSoon, 900);
    setTimeout(placeSoon, 1500);
    setTimeout(placeSoon, 2500);
    try {
      if (!__wheelNode.__wmo) {
        __wheelNode.__wmo = 1;
        new MutationObserver(placeSoon).observe(__wheelNode, {
          attributes: true, attributeFilter: ['style', 'class'], childList: true, subtree: true
        });
      }
    } catch (e) { }
  }

  function zoomRow() {
    var s = settings();
    /* أبونا ٢٤ ديسمبر ٢٠٢٦: بكرة الحجم والتباعد بدل A−/A+ */
    return '<div class="zoomrow"><button type="button" data-act="search" aria-label="بحث">بحث</button></div>';
  }

  function chipsOf(agg, withRubric) {
    if (!agg) return '';
    var out = '';
    var st = ' style="border-radius:999px!important"';
    if (agg.pr) out += '<span class="chip pr"' + st + '>الكاهن</span>';
    if (agg.dk) out += '<span class="chip dk"' + st + '>الشماس</span>';
    if (agg.pp) out += '<span class="chip pp"' + st + '>الشعب</span>';
    if (withRubric && agg.rb) out += '<span class="chip rl"' + st + '>توجيه</span>';
    return out ? '<span class="chips">' + out + '</span>' : '';
  }
  function chipsFor(id, withRubric) { return chipsOf(ROLES && ROLES[id], withRubric); }

  function groupRoles(g) {
    var agg = { pr: 0, dk: 0, pp: 0, rb: 0 };
    (g.items || []).forEach(function (it) {
      var r = ROLES && ROLES[it.id];
      if (!r) return;
      agg.pr += r.pr || 0; agg.dk += r.dk || 0; agg.pp += r.pp || 0; agg.rb += r.rb || 0;
    });
    return agg;
  }

  function stageCards(p) {
    var h = '<div class="tiles">';
    (p.groups || []).forEach(function (g, gi) {
      var n = (g.items || []).length;
      if (!n) return;
      h += '<div class="rd" data-g="' + gi + '">' +
        '<button type="button" class="rdb" data-stage="' + gi + '" aria-expanded="false">' +
        '<span class="r1"><span class="k">' + esc(g.title) + '</span>' +
        '<span class="n">' + n + ' صفحة</span></span>' +
        chipsOf(groupRoles(g)) +
        '</button></div>';
    });
    return h + '</div>';
  }

  function piecesPanel(p, gi, secId) {
    var g = (p.groups || [])[gi];
    if (!g) return '';
    var off = 0;
    (p.groups || []).forEach(function (gg, k) { if (k < gi) off += (gg.items || []).length; });
    var h = '<div class="rdpanel">';
    (g.items || []).forEach(function (it, k) {
      h += '<a class="prow" href="#/r/' + secId + '/' + p.id + '/' + (off + k) + '">' +
        '<span class="pn" style="border-radius:999px!important">' + (k + 1) + '</span>' +
        '<span class="pbody"><span class="pt">' + esc(it.title) + '</span>' +
        chipsFor(it.id) + '</span>' +
        '<span class="pc">‹</span></a>';
    });
    return h + '</div>';
  }

  function pillSection(sec, p, open) {
    var groups = (p.groups || []).filter(function (g) { return (g.items || []).length; });
    var single = groups.length === 1;
    var body;
    if (single) {
      body = piecesPanel(p, (p.groups || []).indexOf(groups[0]), sec.id);
    } else {
      body = stageCards(p) + '<div class="slot"></div>';
    }
    return '<section class="sec' + (open ? ' open' : '') + '" data-part="' + p.id + '">' +
      '<button class="sech" type="button" data-pill aria-expanded="' + (open ? 'true' : 'false') + '">' +
      '<span class="sh">' + esc(p.title) + '</span><span class="chev">▾</span></button>' +
      '<div class="secb">' + body + '</div></section>';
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
  function arDigits(x) { return String(x); } /* أرقام إنجليزية (قرار أبونا) */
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
    var cols = parts.length === 8 ? 4 : (parts.length === 10 ? 5 : (parts.length === 4 ? 2 : 3));
    var h = '<div class="doors c' + cols + '">';
    parts.forEach(function (p, i) {
      var href = '#/p/' + sec.id + '/' + p.id;
      var sub = '';
      if (p.ready) {
        var cnt = 0;
        (p.groups || []).forEach(function (g) { cnt += (g.items || []).length; });
        if (cnt) sub = '<span>' + arDigits(arCount(cnt, ['صفحة', 'صفحتين', 'صفحات', 'صفحة'])) + '</span>';
      }
      h += '<a class="door g" href="' + href + '" title="' + escQ(p.title) + '">' +
        '<span class="dn">' + (i + 1) + '</span>' +
        '<span class="dt"><b>' + esc(p.title) + '</b>' + sub + '</span></a>';
    });
    return h + '</div>';
  }

  function singleHome(sec) {
    var h = curtain('الخولاجي', sec.sub || '', '/', false);
    h += zoomRow();
    h += '<div class="searchwrap" id="searchwrap" hidden>' +
      '<div class="sbox" id="sbox">' +
      '<svg class="sic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>' +
      '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في الخولاجي" aria-label="بحث">' +
      '<button class="sclr" type="button" id="sclr" aria-label="مسح البحث">×</button></div>' +
      '<div id="sres"></div></div>';
    h += '<div class="pills">';
    (sec.parts || []).forEach(function (p, i) {
      h += pillSection(sec, p, i === 0 || p.id === OPEN_PART);
    });
    h += '</div>';
    var mk = marks(), keys = Object.keys(mk);
    if (keys.length) {
      h += '<div class="rdpanel"><div class="prow"><span class="pt">المفضلة</span><span class="pc">★</span></div>';
      keys.sort(function (a, b) { return mk[b].at - mk[a].at; }).slice(0, 8).forEach(function (k) {
        var p = k.split('/'), f = p.slice(0, -1).join('/'), id = p[p.length - 1];
        var href = I2P[f + '/' + id] ? itemHref(f, id) : '#/';
        h += '<a class="prow" href="' + href + '"><span class="pt">' + esc(mk[k].t) + '</span><span class="pc">‹</span></a>';
      });
      h += '</div>';
    }
    h += '<footer class="foot">' + esc(sec.title) + ' — النصوص من المصدر المعتمد<br>' +
      'إشراف <span class="credit-name">القس تاوضروس ويصا</span> · <a href="#/about">عن التطبيق</a></footer>';
    return h;
  }



  function sectionView(secId) {
    /* القسم بقى جوه صفحة واحدة: الحبة بتتفتح والمحتوى تحتها على نفس الصفحة */
    var sec = sectionOf(secId);
    if (!sec) return '<div class="empty">القسم غير موجود. <a href="#/">ارجع للبيت</a></div>';
    OPEN_PART = secId;
    return singleHome(sec);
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
      var st = localStorage.getItem('khoulagy.fold');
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
        try { localStorage.setItem('khoulagy.fold', 'flat'); } catch (e) { }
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

  function secBar(title, n, body) {
    return '<section class="bd-sec"><button class="bd-sech" type="button" data-bdsec aria-expanded="true">' +
      '<span class="bd-sh">' + escT(title) + '</span>' +
      (n ? '<span class="bd-sc">' + arCount(n, ['فقرة', 'فقرتين', 'فقرات', 'فقرة']) + '</span>' : '') +
      '<span class="bd-chev">▾</span></button>' +
      '<div class="bd-secb">' + body + '</div></section>';
  }
  function parasHTML(blocks) {
    var h = '';
    (blocks || []).forEach(function (p) { h += richPara(p); });
    return h;
  }

  /* ---------------- تفريق الصلاة عن التوجيه الطقسي، والكاهن/الشماس/الشعب ----------------
     القاعدة (١٨ ديسمبر ٢٠٢٦): النص نفسه ما بيتغيّرش حرف واحد. بنقسّمه لبلوكات
     حسب صاحبه، وبنغيّر الشكل بس:
       • سطر بيبدأ بـ«الكاهن:» أو «الشماس:» أو «الشعب:» (بعد نقطة أو في أول السطر)
         → بلوك ليه لون وصاحب معلن.
       • جملة بتبدأ بفعل حركة (ثم/وبعد/يقف/يأخذ/يرشم…) أو برقم بند → توجيه طقسي.
       • الباقي → كلمات صلاة بالنص المقدّس زي ما هو.
     نفس القواعد في tools/khoulagy-roles.py اللي بيبني data/roles.json. */
  var RROLE = /(^|[.:؛!؟]\n?\s*)(الكاهن|الشعب|الشماس)\s*(\([^)]{1,12}\))?\s*:/g;
  var RRUB = /^(?:ثم|وبعد|وعندما|وعند|وحين|وبعدما|وعقب|وأثناء|وقبل|وأخير|وبعدها|وهنا|ثمَّ|ويقف|ويأخذ|ويضع|ويرفع|ويقدم|ويغسل|ويلبس|ويجعل|ويرشم|ويصعد|وينزل|ويقول|ويقرأ|ويبدأ|وينتهي|ويعطي|ويحمل|ويلف|ويبل|ويختار|ويذكر|ويصلي|ويخرج|ويدخل|ويغطي|وينشف|ويدور|ويسجد|ويقبل|ويحل|ويفرش|ويجلس|ويقوم|وينحني|ويشير|ويأمر|ويتلو|ويتقدم|ويتجه|ويواجه|ويبارك|ويصرف|ويصافح|ويسلم|ويرد|ويجيب|ويتكلم|وينطق|ويستمر|ويكمل|ويتمم|ويعود|ويبتدئ|ويرتل|وينشد|يقف|يأخذ|يضع|يرفع|يقدم|يغسل|يلبس|يجعل|يرشم|يصعد|ينزل|يقول|يقرأ|يبدأ|ينتهي|يعطي|يحمل|يلف|يبل|يختار|يذكر|يصلي|يخرج|يدخل|يغطي|ينشف|يدور|يسجد|يقبل|يحل|يفرش|يجلس|يقوم|ينحني|يشير|يأمر|يتلو|يتقدم|يتجه|يواجه|يبارك|يصرف|يصافح|يسلم|يرد|يجيب|يتكلم|ينطق|يستمر|يكمل|يتمم|يعود|يبتدئ|يرتل|ينشد|يمسح|يفتح|يغلق|يسكب|يصب|ينفخ|يرش|يشم|يمد|يبسط|يطوي|يتوجه|الكاهن\s|الشماس\s|الشعب\s|الخديم\s|الشمامسة\s|الكهنة\s)/;

  function sentencesOf(t) {
    var out = [], cur = '', i = 0;
    while (i < t.length) {
      var ch = t.charAt(i); cur += ch;
      if (ch === '.' || ch === '؟' || ch === '!') {
        var j = i + 1;
        while (j < t.length && t.charAt(j) === ' ') j++;
        if (j < t.length) { out.push(cur); cur = ''; i = j; continue; }
      }
      i++;
    }
    if (cur.trim()) out.push(cur);
    return out;
  }

  /* «وعندما سقط بغواية العدو…» / «وأخيراً مات ودُفن في القبر…»: دي تكملة صلاة،
     مش توجيه. الفعل الماضي بعد أداة الوصل = كلام صلاة. */
  var RWEAK = /^(?:وبعد|وعندما|وعند|وحين|وبعدما|وعقب|وأثناء|وقبل|وأخير|وبعدها|وهنا|ثم)/;
  /* كلمات مخاطبة الله (صعودك · موتك · قيامتك…): بعد أداة وصل = صلاة مش توجيه.
     اتفحصت على كل التطبيق: بتلقط جملة واحدة بس، ومفيش توجيه طقسي حقيقي فيها. */
  var RGOD = /^[وف]?(صعودك|مجيئك|موتك|قيامتك|صليبك|دمك|جسدك|لاهوتك|إلهك|الهك|ابنك|روحك|كلمتك|مجدك|ملكوتك|نعمتك|مراحمك|آلامك|الامك|محبتك|قدوسك|اسمك|وجهك|عرشك|ملكك|سلطانك|حكمتك|قوتك|عظمتك)/;
  var RPAST = /^[وف]?(سقط|سقطت|كان|كانت|أراد|اراد|جعل|جعلت|أخذ|اخذ|صار|صارت|قال|قالت|خلق|خلقت|أحب|احب|بذل|وهب|أعطى|اعطى|صنع|فعل|بدأ|بدأت|انتهى|تم|تمت|مات|قام|قامت|دخل|خرج|صعد|نزل|تعبت|سعيت|أدبت|ادبت|حولت|جبلت|وضعت|نهيتني|أكلت|اكلت|تركت|تكاسلت|اختطفت|غلبت|صرت)/;
  function isRubricSentence(s) {
    var x = String(s).replace(/^[\s+٭\-–—•*]+/, '');
    if (/^\d+\s*[-.)]\s/.test(x)) return true;
    if (!RRUB.test(x)) return false;
    var w = (x.split(/\s+/)[0] || '').replace(/[،.:؛]+$/, '');
    if (/(نا|ني)$/.test(w)) return false;   /* ويجعلنا / ويعطينا: صلاة مش توجيه */
    if (RWEAK.test(x)) {
      var w2 = (x.split(/\s+/)[1] || '').replace(/[،.:؛]+$/, '');
      if (RPAST.test(w2)) return false;     /* تكملة صلاة بفعل ماضي */
      if (RGOD.test(w2)) return false;      /* «وعند صعودك إلي السموات…»: مخاطبة الله = صلاة */
    }
    return true;
  }

  /* ---------------- عمودان متجاوران: العربي والقبطي ----------------
     النماذج اللي بنمشي عليها (كتب الخولاجي المطبوعة اللي في التقرير):
       • خولاجي ١٩٠٢ (القمص عبد المسيح صليب): عمودان — القبطي في عمود والعربي جنبه.
       • خولاجي إيبارشية روما ٢٠٠٧ (قبطي/إيطالي/عربي): العربي في عمود والقبطي جنبه،
         والتوجيه الطقسي بعرض الصفحة، و«+ الكاهن / + الشماس / + الشعب» في أول كل كلام.
     النص ما بيتغيّرش حرف واحد: بنقسّمه على عموده بس. القبطي في الداتا مكتوب
     بالحروف العربية (زي ما الكنيسة بتطبعه)، فبنعرفه من كلماته. */
  function normAr(s) {
    return String(s == null ? '' : s).replace(/[أإآٱ]/g, 'ا').replace(/[ىئ]/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ة/g, 'ه');
  }
  var COPT_W = {}, AR_W = {};
  (function () {
    var cw = 'انتي ني بي ام ان ات اف انجي امموس امموف خين شا تيرو تيرف افنوتي شويس اخرستوس ايسوس ' +
      'ابنيفما اثؤواب ماريا كيري ليسون اكسيون ايفخاريس انو ايمون طو سو مي طاس كارذياس ابروس طون ' +
      'كيريون ايكاثي ميني اناسثيتي ايس اناطولاس اقليبساتي انثوك غار ايراتو كوتي شيروفيم سيرافيم ' +
      'هيمنوس كارورو ايجو اومون ناهراف انجيلوس ارشي اكسوسيا اثرونوس ميت جوم نيفين فاي ايتاك ثاميو ' +
      'ابتيرف هي اتاف نيم هيجين هيتين ابشويس امبين انتاف انتوس افا ابريسفيا ثيؤطوطوس اري اهموت ' +
      'نان امبي ايفول نين نوفي افكي ذياكون اتزماروؤت شورب مارتيروس اثلوفوروس باشويس ابؤرو ' +
      'جيئورجيوس افامينا فايات اسطوس ايئوناس نيئثنوس ازمو مارو اسباتير اجيوس ايفلوجيطوس كيريوس ' +
      'اوثيئوس بيف مونوجينيس انشيري ثيسيا اقرام ايساك ياكوب اوطايو بان اترياس هيريني ايجين ' +
      'اممفاتس كاثوليكي افران اونوتي اوأوت بانطوكرارطور افماتي اشتي ايبيرتون تيميون ذورون توطون ' +
      'ثيسيون فيرون اويريوس ميطابانطون ابنيقماتو كي طاطو ايخومين تيسومين توكيريو اليطوس غارخين ' +
      'اوميثمي فيئتشوب خاجوؤو ابنيه اوي اورو اينيه اتتشوسي جوشت نيئتثيقيوت فيئيتاف اتبفي ابكاهي ' +
      'افيوم نيئتي انخيتو افيوت بيننوتي سوتير طف ناق ايروؤونيم انسيناق ايروؤو ان هيمسي اناسثيتي ' +
      'فيئتو غاربي اتؤ بيك اثميه امقال نابي تنه ايقئير اتك ايقجو خومين اثنيه جي خا جوف امبي سيو ' +
      'انتيه هان اطو اوي شوبي امنتيه انوك اوشت اممون بيكجوك ساركس تونف اكئواب اكؤواب افتشي ' +
      'ايممون ارتين ايم مويت تشي بالين مارين اجياتيس سوما ' +
      'انتيف اقا نيف تيك لاوس اهري اونخ اون يوت ايرون ايجون امموك هوب تيهو ابوسطولوس اريه بينيوت ابنيقما اككليسيا هينا تيس انتيك ابشيري ناك ايف بانطوكراطور نيمان اواو ميثمي طفه كانين جين امبيك ايت اواوشت رومبي افميقيي نيشتي اجيو انتين تينو كوزموس ابسيشي نوتي ايني ايخون نيماك نام انسيو هون افريتي انون يوتي اواي بينسوتير ابوونوف افميفيي اينو ازماروووت بطريارشيس بيكران ماثيتيس سوتي ايتو اجياس تيرين انخيتف طايو اجيا ابوسطوليكي ازمارووت اويب بنيوت ارفس جاجي افيير ايهووو اثفي ايك انريف هيغومينوس شمت نيب اوهي جيج اسطوي ايبورانيون اوو ريف انيوت اشاي اوميت افمو ابيسكوبون ايبرتيس سيم اممانوييل اويك ايقيكساستي ابريسقيتيروس طقه كاربوس بانطون موي شوب ايوس ميش ااي اوناس انجيه اووم سوتيم اغاثون اثرين ميس جوك هووو تانخو نيك روس انجيليستيس انتاك اوواي ابونخ ابتشويس اريتين ناف استافروس افيي اورانوس بننوتي بولييوس اورثوذكسون اوجاي مين اوون موه ايرينيس اسطومين سيتي فيييطاف ايتخين امباي نييثوواب توبوس انتيفتي ابهو اششين اتشني باقلي مكاري دوميتيوس شينوتي افتي ايتان ايجووو افيكساستي اورك اهثيف كاتا اونون جيه اوويب طوفه هوبوس اكساستي اكتي خارون اتهيب نوفري ساهني هوف تيرس نيماف اثريف نوب اارون اكليروس ماركوس ثوووتي جوري اتشوب اننين اووش ايبير نوف خابي شوووشي ناشويس بيفران اوبي فوك اتهي افناهتي ران ابيت ليوس خيل خولف ثييوطوكوس باتريارشيس اونوف اتجيك يسجين امميت اوش اموني نووو هانيي انشو انخيتس افجو ايثرين ثيوطوكوس ثييو كييون جيم الولي اممين اهفييوي نيفييوي شمشي اقتي نوقي نييثناتشي اتشي ابيسكوبوس اورثوذكسوس اورثوذوكسون ابريسقيتيرون ذياكونون موناستيريون باسون خورون كاطانوشي كاطاكسين انتو فاني اثقي انجويلي اينانيف كاطاتيك ااير نيييطاق طوطون كامي مان ايطاق امطون انطوني ماكسيموس بافلي تشيسي امبيف ميستيريون اغابي ناول بريسفيا كيتو';
    cw.split(/\s+/).forEach(function (w) { if (w) COPT_W[normAr(w)] = 1; });
    var aw = 'من في الي علي ان الذي التي ما لا هو هي ثم قد كان يقول الشعب الكاهن الشماس الرب الله يا ' +
      'كل بعد قبل عند مع هذا هذه ذلك لكن لم لن وهو وهي به له منها فيه وكان يكون عن بين كما وقد ' +
      'اذا حتي ايضا الذين هؤلاء امام حول داخل خارج واحد واحده الاب الابن الروح القدس انت انا نحن ' +
      'هم كله كلها جميع ايام يوم ساعه وقت حين عندما شئت اراد اردت';
    aw.split(/\s+/).forEach(function (w) { if (w) AR_W[normAr(w)] = 1; });
  })();
  /* كلمة قبطية = ١ · كلمة عربية = -١ · محايدة = ٠ */
  function langOfWord(w) {
    /* قاعدة (١٨ ديسمبر ٢٠٢٦): الكلمة تبقى قبطي بس لو فيها حرف قبطي أونيكود،
       وممنوع أي كلمة بحروف عربية تطلع في العمود القبطي. */
    var s = String(w == null ? '' : w);
    if (/[\u0600-\u06FF]/.test(s)) return -1;
    if (/[\u2C80-\u2CFF\u03E2-\u03EF]/.test(s)) return 1;
    return 0;
  }
  /* الجملة الواحدة بتبقى فيها قبطي وعربي مع بعض: بنقسّمها لمقاطع لغة */
  var AR_STRONG = /(^|\s)(الذي|التي|الذين|اللهم|أن نقول|إن|أن|هذا|هذه)(\s|$)/;
  function langRuns(text) {
    /* جملة فيها كلمة عربية صريحة تبقى عربي، حتى لو فيها كلمة قبطية مكتوبة بحروف عربية */
    if (AR_STRONG.test(String(text || ''))) return [{ v: -1, t: String(text) }];
    var raw = String(text == null ? '' : text).split(/\s+/), toks = [], votes = [], i;
    for (i = 0; i < raw.length; i++) { if (raw[i]) { toks.push(raw[i]); votes.push(langOfWord(raw[i])); } }
    if (!toks.length) return [];
    var lab = votes.slice(), last = 0;
    for (i = 0; i < lab.length; i++) { if (lab[i]) last = lab[i]; else lab[i] = last; }
    var nxt = 0;
    for (i = lab.length - 1; i >= 0; i--) { if (votes[i]) nxt = votes[i]; else if (!lab[i]) lab[i] = nxt; }
    var runs = [], cur = null;
    for (i = 0; i < toks.length; i++) {
      var v = lab[i] || -1;
      if (!cur || cur.v !== v) { cur = { v: v, t: toks[i] }; runs.push(cur); }
      else cur.t += ' ' + toks[i];
    }
    return runs;
  }
  var RROLE_HEAD = /^(الكاهن|الشماس|الشعب)\s*(\([^)]{1,12}\))?\s*:\s*/;
  /* جملة فيها توجيه عملي وبعده كلام الصلاة في نفس السطر
     («… يرتل الشعب لحن البركة: نسجد لآب النور…» · «يقول الشماس: إبروس إفئكساستي…»):
     بنفصلها لقطعتين — التوجيه شريط طقسي، والباقي كلام صلاة — والنص نفسه ما بيتغيّرش حرف. */
  var RACT_SPLIT = /^(.{0,220}?(?:يرتل|يقرأ|يقول|يبدأ|يقدم|يأخذ)\s+(?:الكاهن|الشماس|الشعب|الشمامسة|الكهنة|الخديم)[^:]{0,60}):\s*(.+)$/;
  /* حالة تانية: التوجيه فيه نص صلاة كامل جواه («يقول الكاهن: "أنت يا سيدي…"»).
     بنطلع نص الصلاة من صندوق التوجيه — بس لما تكون الحالة واضحة:
     التوجيه ينتهي بصيغة قول + الصلاة تبدأ بقوس/تنصيص + مفيش أفعال حركة بعدها. */
  var PRAY_MARK = /(نسجد لك|نطلب منك|نشكرك|نعظمك|لك القوة|السلام لك|يا رب ارحم|كيري|أبانا الذي|فلنشكر|إليك نرفع|أعظمك يا رب|بارك يا رب|آمين|وإجعلنا|واجعلنا|أنت يا سيدي|يا رب المعرفة|نشكرك أيها)/;
  var SAY_END = /(يقول|قائل[ًا]?|يقولون|سرً[ا]|سرا)\s*(?:الشعب|الكاهن|الشماس|الخديم)?\s*[:：]?\s*$/;
  function splitPrayerInRubric(s) {
    var t = String(s), m;
    var col = t.match(/^(.{15,}?(?:يقول|قائل[ًا]?|يقولون)\s*[:：])\s*(.{100,})$/);
    if (col && PRAY_MARK.test(col[2])) return [{ k: 'rub', t: col[1] }, { k: 'pray', t: col[2] }];
    var re = /[«"(]/g;
    while ((m = re.exec(t))) {
      var head = t.slice(0, m.index), rest = t.slice(m.index);
      if (rest.length < 100 || !SAY_END.test(head)) continue;
      if (!PRAY_MARK.test(rest.slice(0, 120))) continue;
      /* لو التوجيه بيكمّل بعد الصلاة («ثم يصافح…»)، بنرجع نص الصلاة وبعده التوجيه تاني */
      var cut = rest.search(/(?:^|\s)ثم\s+(?:ي|ت)[\u0621-\u064A]{2,}/);
      if (cut > 20) return [{ k: 'rub', t: head }, { k: 'pray', t: rest.slice(0, cut) }, { k: 'rub', t: rest.slice(cut) }];
      return [{ k: 'rub', t: head }, { k: 'pray', t: rest }];
    }
    return null;
  }
  function splitAction(s) {
    var m = String(s).match(RACT_SPLIT);
    if (!m) return null;
    if (m[2].trim().length < 25) return null;
    /* قوس مفتوح من غير قفل = إحنا جوه توضيح، مش نقطة فصل */
    var op = (m[1].match(/\(/g) || []).length, cl = (m[1].match(/\)/g) || []).length;
    if (op !== cl) return null;
    return [{ k: 'rub', t: m[1] + ':' }, { k: 'pray', t: m[2] }];
  }
  /* الصفحة بتبقى سلسلة وحدات: توجيه طقسي · عربي · قبطي — كل وحدة عارفة صاحبها */
  /* حواشي المحرّر واسم الموقع مش صلاة: التطبيق ده بيقرأ منه كاهن أو شماس في القداس.
     بنشيل «الحواشي والمراجع…» واللي بعدها، وإحالات «انظر أيضًا»، وأي سطر فيه اسم الموقع.
     ده مش نص صلاة، فشيله مش مساس بالصلوات. */
  var NOTE_HEAD = /(الحواشي والمراجع|الحواشي|حواشي)/;
  var SITE_NAME = /(موقع\s+الأنبا\s+تكلا|تكلاهيمانوت|الأنبا\s+تكلا)/;
  var XREF = /^\s*[\*•\-–]?\s*انظر\s*(أيضًا|ايضا)/;
  /* بلوك حواشي محرّر: مش صلاة، وبيتشال من الصفحة بالكامل */
  function isNoteBlock(b) {
    var t = String(b == null ? '' : b).trim();
    if (!t) return false;
    if (SITE_NAME.test(t)) return true;
    if (/^[\(\*]?\s*\(\d+\)/.test(t)) return true;
    if (XREF.test(t)) return true;
    if (/^(ربما|لم يتم مراجعة|ملاحظة|هوامش|الحواشي)/.test(t)) return true;
    if (/^يقول الأب .{0,90}عن هذه (القسمة|الصلاة|القداس)/.test(t)) return true;
    if (/الطبعة (الأولى|الثانية|الثالثة)|ص\.\s*\d/.test(t)) return true;
    if (/^.{0,40}\(\d\)\s/.test(t) && t.length > 60 && !/^(الكاهن|الشماس|الشعب)/.test(t)) return true;
    return false;
  }
  function flowUnits(blocks, copBlocks, trMark) {
    var units = [];
    (blocks || []).forEach(function (p, pi) {
      var raw = String(p == null ? '' : p);
      if (isNoteBlock(raw)) return;
      var h = raw.search(NOTE_HEAD);
      if (h >= 0) {
        raw = raw.slice(0, h).replace(/[\s.،:؛\-]+$/, '');
        if (!raw.trim()) return;
      }
      if (trMark && trMark[pi]) { units.push({ k: 'trbox', p: trMark[pi] - 1 }); return; }
      roleSegs(raw).forEach(function (seg) {
        var txt = seg.text, role = seg.role;
        if (role) txt = txt.replace(RROLE_HEAD, '');
        sentencesOf(txt).forEach(function (s) {
          var sp = splitAction(s) || (isRubricSentence(s) ? splitPrayerInRubric(s) : null);
          if (sp) {
            sp.forEach(function (u) {
              if (u.k === 'rub') { units.push({ k: 'rub', t: u.t }); return; }
              langRuns(u.t).forEach(function (r) {
                units.push({ k: r.v === 1 ? 'cop' : 'ar', t: r.t, role: role });
              });
            });
            return;
          }
          /* التوجيه الطقسي بيتفصل عن نص الصلاة حتى لو جوه بلوك كاهن/شماس/شعب */
          if (isRubricSentence(s)) { units.push({ k: 'rub', t: s }); return; }
          langRuns(s).forEach(function (r) {
            units.push({ k: r.v === 1 ? 'cop' : 'ar', t: r.t, role: role });
          });
        });
      });
      /* النص القبطي بالقلم القبطي: فقرة مقابل فقرة، من غير أي تغيير في العربي */
      if (copBlocks && copBlocks[pi] && String(copBlocks[pi]).trim()) {
        units.push({ k: 'copScript', t: String(copBlocks[pi]) });
      }
      if (copBlocks && copBlocks.length) units.push({ k: 'brk' });
    });
    return units;
  }
  function roleClsOf(w) { return w === 'الكاهن' ? 'pr' : (w === 'الشماس' ? 'dk' : 'pp'); }
  /* العنوان المكرر في أول فقرة (زي «7- لحن يا كل حكماء…») بيتشال من العرض بس،
     والنص الليتورجي نفسه ما بيتغيّرش ولا كلمة. */
  function stripLeadNum(blocks, title) {
    var b = (blocks || []).slice();
    if (!b.length) return b;
    var s0 = String(b[0]);
    var m = s0.match(/^\s*\d{1,3}\s*[-.)]\s*/);
    if (!m) return b;
    var rest = s0.slice(m[0].length);
    var nz = function (x) { return normAr(String(x)).replace(/[^\u0621-\u064A0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); };
    var rw = nz(rest).split(' ').filter(function (x) { return x; });
    var tw = nz(title).split(' ').filter(function (x) { return x; });
    var k = 0;
    while (k < tw.length && k < rw.length && tw[k] === rw[k]) k++;
    if (k >= 2 && k >= Math.ceil(tw.length * 0.6)) {
      var raw = rest.split(/\s+/), got = 0, i = 0;
      while (i < raw.length && got < k) { if (nz(raw[i])) got++; i++; }
      rest = raw.slice(i).join(' ');
    }
    if (!rest.trim()) return b.slice(1);
    b[0] = rest.replace(/^\s+/, '');
    return b;
  }
  var COPMODE = (function () { try { var v = localStorage.getItem('khoulagy.copmode'); return v === 'arabic' ? 'arabic' : 'script'; } catch (e) { return 'script'; } })();
  function colsHTML(blocks, title, copBlocks, tr) {
    var units = flowUnits(stripLeadNum(blocks, title), copBlocks, tr && tr.mark);
    var h = '', row = { ar: [], cop: [], copScript: [] }, hasCop = false, hasScript = false, hasArCop = false, two = false, boxDone = {};
    var pend = { role: null, parts: [] };
    function flushSpeech() {
      if (!pend.parts.length) {
        if (pend.role) row.ar.push(roleBlock(pend.role, pend.role + ':'));
        pend = { role: null, parts: [] }; return;
      }
      var txt = pend.parts.join(' ');
      row.ar.push(pend.role ? roleBlock(pend.role, pend.role + ': ' + txt) : '<p>' + renderPara(txt) + '</p>');
      pend = { role: null, parts: [] };
    }
    function flush() {
      if (!row.ar.length && !row.cop.length && !row.copScript.length) { row = { ar: [], cop: [], copScript: [] }; return; }
      var ar = row.ar.length ? '<div class="c2col c2ar">' + row.ar.join('') + '</div>' : '';
      var cp = '';
      if (row.cop.length || row.copScript.length) {
        var sc = row.copScript && row.copScript.length ? row.copScript.join(' ') : '';
        /* القلم القبطي بيتكتب زي ما هو: من غير تقسيم لمقاطع ولا تحويل،
           عشان الحركات (النجم/الكسرة) ما تتقطعش عن حروفها */
        var scriptMode = (COPMODE === 'script' && sc) || !row.cop.length;
        var body = scriptMode ? sc : row.cop.join(' ');
        cp = '<div class="c2col c2cp' + (scriptMode ? ' cop' : '') + '"><p' + (scriptMode ? ' lang="cop" dir="ltr"' : '') + '>'
           + (scriptMode ? esc(body) : renderPara(body)) + '</p></div>';
      }
      if (ar && cp) two = true;
      h += '<div class="c2' + ((ar && cp) ? '' : ' one') + '">' + ar + cp + '</div>';
      row = { ar: [], cop: [], copScript: [] };
    }
    units.forEach(function (u) {
      if (u.k === 'rub') {
        flushSpeech(); flush();
        h += '<p class="rub">' + renderPara(u.t) + '</p>';
        return;
      }
      if (u.k === 'cop') { flushSpeech(); row.cop.push(u.t); hasCop = true; hasArCop = true; return; }
      if (u.k === 'brk') { flushSpeech(); flush(); return; }
      if (u.k === 'copScript') {
        flushSpeech(); row.copScript.push(u.t); hasScript = true; hasCop = true; flush(); return;
      }
      if (u.k === 'trbox') {
        /* كل صندوق بيقف مكان أول بلوك من مجموعته، وبيلمّ بلوكات مجموعته مرة واحدة */
        flushSpeech(); flush();
        var tpn = (tr && tr.plans) ? tr.plans[u.p] : null;
        if (tpn && !boxDone[u.p]) { h += trBoxHTML(tpn.blocks, tpn.label); boxDone[u.p] = true; }
        return;
      }
      if (pend.role !== u.role) { flushSpeech(); pend.role = u.role; }
      pend.parts.push(u.t);
    });
    flushSpeech(); flush();
    if (hasCop && two) {
      /* الزرار بيظهر بس لو فيه فعلاً نسخة تانية يعرضها العمود (قبطي بحروف عربية) */
      var tg = (hasScript && hasArCop)
        ? '<span class="c2tg"><button type="button" data-copmode="script" class="' + (COPMODE === 'script' ? 'on' : '') + '">قبطي</button>' +
          '<button type="button" data-copmode="arabic" class="' + (COPMODE !== 'script' ? 'on' : '') + '">عربي</button></span>'
        : 'القبطي';
      h = '<div class="c2cap"><span>العربي</span><span>' + tg + '</span></div>' + h;
    }
    if (tr && tr.plans) tr.plans.forEach(function (p, pi) {
      if (!boxDone[pi] && p.blocks && p.blocks.length) { h += trBoxHTML(p.blocks, p.label); boxDone[pi] = true; }
    });
    return h;
  }

  function roleSegs(raw) {
    var marks = [], re = new RegExp(RROLE.source, 'g'), m;
    while ((m = re.exec(raw))) marks.push({ at: m.index + m[1].length, who: m[2] });
    if (!marks.length) return [{ role: null, text: raw }];
    var out = [], last = 0;
    for (var i = 0; i < marks.length; i++) {
      if (marks[i].at > last) out.push({ role: null, text: raw.slice(last, marks[i].at) });
      var end = (i + 1 < marks.length) ? marks[i + 1].at : raw.length;
      out.push({ role: marks[i].who, text: raw.slice(marks[i].at, end) });
      last = end;
    }
    return out;
  }

  function plainRich(text) {
    var out = '', buf = '', cls = null;
    var flush = function () {
      if (buf.trim()) out += (cls === 'rub') ? '<p class="rub">' + buf + '</p>' : '<p>' + buf + '</p>';
      buf = ''; cls = null;
    };
    sentencesOf(text).forEach(function (s) {
      var c = isRubricSentence(s) ? 'rub' : 'pray';
      if (cls && c !== cls) flush();
      cls = c; buf += renderPara(s);
    });
    flush();
    return out;
  }

  function roleBlock(who, text) {
    var cls = (who === 'الكاهن') ? 'pr' : (who === 'الشماس' ? 'dk' : 'pp');
    var i = text.indexOf(':');
    var label = (i >= 0) ? text.slice(0, i + 1) : text;
    var body = (i >= 0) ? text.slice(i + 1) : '';
    return '<div class="rl rl-' + cls + '"><p><span class="rt">' + renderPara(label) + '</span>' + renderPara(body) + '</p></div>';
  }

  function richPara(raw) {
    var h = '';
    roleSegs(raw).forEach(function (s) {
      if (s.role) h += roleBlock(s.role, s.text);
      else h += plainRich(s.text);
    });
    return h;
  }

  function renderBlocks(title, blocks, src, ctxTitle) {
    var h = '';
    if (title) h += secBar(title, (blocks || []).length, colsHTML(blocks, title));
    else h += '<div class="bd-plain">' + colsHTML(blocks, title) + '</div>';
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
    if ((RD.parts || []).length > 1) {
      h += '<div class="rdpartrow">';
      (RD.parts || []).forEach(function (p, k) {
        h += '<button type="button" class="rdpart' + (k === RD.pi ? ' on' : '') + '" data-rd="part" data-pi="' + k + '">' + esc(p.title) + '</button>';
      });
      h += '</div>';
    }
    box.innerHTML = h;
    /* تاب بار بتاب واحد مش بيبدّل حاجة — يتشال بدل ما يبان مستطيل فاضي */
    try { box.parentElement.style.display = h ? '' : 'none'; } catch (e) { }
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
    /* R1 (الموجة الرابعة): سطح القراءة المشترك. الرسم القديم محفوظ بـ?reader=old */
    if (khOld() || !window.BAReader) {
      var h = bar(p.title, p.sub || '', '#/p/' + secId + '/' + partId, toolButtons(null));
      h += '<div class="rdtop"><div class="rdparts" id="rdparts"></div></div>';
      if (!(idx || 0) && p.note) h += '<div class="rdnote">' + esc(p.note) + '</div>';
      h += '<div class="reading" id="reading"><div class="loading">بنجهّز الصفحة…</div></div>';
      h += '<div class="rdtools"><button class="rdidx" type="button" data-rd="toc">الفهرس</button>' +
        '<button class="rdidx" type="button" data-rd="find">بحث في الصفحة</button>' +
        '<button class="rdidx" type="button" data-rd="share">مشاركة</button>' +
        '<button class="rdidx' + (settings().cols === 'one' ? '' : ' on') + '" type="button" data-rd="cols">' + (settings().cols === 'one' ? 'عمود واحد' : 'عمودان') + '</button>' +
        '<button class="rdidx' + (settings().snd ? ' on' : '') + '" type="button" data-rd="snd">' + (settings().snd ? 'الصوت: مفتوح' : 'الصوت: مسكوت') + '</button></div>';
      h += '<div class="rdfind" id="rdfind" hidden><input id="rdfq" type="search" placeholder="دوّر في الصفحة دي…" aria-label="بحث في الصفحة"><button type="button" class="rdidx" data-rd="findgo">دوّر</button><span id="rdfn"></span></div>';
      h += '<div class="rdsheet" id="rdsheet" hidden><div class="rdsheet-in"><div class="rdsheet-h"><b>الفهرس</b><button class="inl-x" type="button" data-rd="toc">إغلاق</button></div><div id="rdtoc"></div></div></div>';
      h += '<div class="pager rdpager"><button class="rdbtn" type="button" data-rd="prev">‹ السابق</button><button class="rdbtn" type="button" data-rd="next">التالي ›</button></div>';
      pendingReader = { sec: secId, part: partId, idx: idx || 0 };
      return h;
    }
    pendingReader = { sec: secId, part: partId, idx: idx || 0 };
    return '<div id="brHost" class="brhost"></div>';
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
    h += '<div class="legend"><span class="lg pr" style="border-radius:999px!important">الكاهن</span><span class="lg dk" style="border-radius:999px!important">الشماس</span>' +
      '<span class="lg pp" style="border-radius:999px!important">الشعب</span><span class="lg ru" style="border-radius:999px!important">توجيه طقسي</span></div>';
    var parts = RD.parts || [{ title: '', from: 0, to: RD.pages.length - 1 }];
    parts.forEach(function (pt) {
      h += '<div class="rdtoc-sub">' + esc(pt.title) + ' <span>' + (pt.to - pt.from + 1) + '</span></div>';
      for (var i = pt.from; i <= pt.to; i++) {
        var pg = RD.pages[i];
        h += '<a class="tocrow' + (i === RD.i ? ' on' : '') + '" href="#/r/' + RD.sec + '/' + RD.part + '/' + i + '">' +
          '<span class="tn">' + (i - pt.from + 1) + '</span>' +
          '<span class="tt">' + esc(pg.t) + '</span>' +
          (pg.id ? chipsFor(pg.id, true) : '') + '</a>';
      }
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
    /* رأس صفحة الكتاب: اسم القداس والمرحلة يمين، ورقم الصفحة شمال، وسطر رفيع تحته */
    return '<div class="pghead"><b>' + escT(RD.partTitle || '') + '</b>' +
      (sub ? '<i>' + escT(sub) + '</i>' : '') +
      '<span class="pgno">' + esc(pos) + '</span></div>' + legendHTML();
  }

  /* «اللي جاي» تحت الصفحة: اسم القطعة اللي بعدها ومين بيتكلم فيها —
     عشان الكاهن واقف بيخدم، وأي لفّة زيادة معناها إنه ضاع. */
  function pageFoot(pg, i) {
    if (!RD) return '';
    var part = (RD.parts || [])[RD.pi] || { from: 0, to: RD.pages.length - 1 };
    if (i >= part.to || !RD.pages[i + 1]) {
      return '<div class="pgfoot end"><span class="nxl">آخر «' + escT(part.title || RD.partTitle || '') + '»</span></div>';
    }
    var nx = RD.pages[i + 1];
    var chips = (nx.id && ROLES && ROLES[nx.id]) ? chipsOf(ROLES[nx.id], true) : '';
    return '<div class="pgfoot"><button type="button" class="nxbtn" data-rd="next">' +
      '<span class="nxl">اللي جاي</span><span class="nxt">' + escT(nx.t) + '</span>' + chips + '</button></div>';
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
      /* R4: الرأس المكرر (اسم القداس + رقم الصفحة) اتشال من المقال — سطح القراءة بيعرضهم
         في سطر التوجيه. مفتاح الأدوار (الكاهن/الشماس/الشعب) بيفضل زي ما هو. */
      var headHTML = document.getElementById('brHost') ? legendHTML() : pageHead(pg, i);
      box.innerHTML = headHTML + html + pageFoot(pg, i);
      /* مفتاح الأدوار بيتحط تحت عنوان القطعة، مش فوقه: العنوان الأول زي الكتاب */
      var lg0 = box.querySelector('.legend'), bar0 = box.querySelector('.bd-sech');
      if (lg0 && bar0 && bar0.parentNode) bar0.parentNode.insertBefore(lg0, bar0.nextSibling);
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
    }).catch(function () { errBox(box, 'النص ما اتحمّلش.', function () { showPage(RD ? RD.i : 0); }); });
  }

  /* ---------- R1: تركيب سطح القراءة المشترك في الخولاجي ---------- */
  var BR = null;
  function khOld() { try { return /[?&]reader=old/.test(location.search); } catch (e) { return false; } }
  function plainHeads() {
    var box = document.getElementById('reading');
    if (!box || !document.getElementById('brHost')) return;
    var host = document.querySelector('[data-reader]');
    var dark = host && host.getAttribute('data-theme') === 'dark';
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

  /* R4: فشل تحميل الصفحة — رسالة + زرار «جرّب تاني» بدل ما المستخدم يقفل ويفتح التطبيق */
  function errBox(box, msg, retry) {
    if (!box) return;
    box.innerHTML = '<div class="empty">' + msg +
      '<div style="margin-top:10px"><button class="br-btn" type="button" id="brretry" ' +
      'style="min-height:44px;padding:0 16px;border-radius:12px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer">جرّب تاني</button></div></div>';
    var b = box.querySelector('#brretry');
    if (b) b.onclick = function () { b.disabled = true; b.textContent = 'بيجرّب…'; retry(); };
  }
  function mountBR(spec) {
    var host = document.getElementById('brHost');
    if (!host || !window.BAReader || khOld()) return false;
    var art = document.createElement('div');
    art.className = 'reading';
    art.id = 'reading';
    var st0 = settings();
    BR = window.BAReader.mount({
      root: host,
      appId: 'khoulagy',
      title: 'الخولاجي',
      back: { href: '#/', label: 'رجوع إلى الخولاجي' },
      section: { id: spec.sec, title: 'الخولاجي' },
      position: { index: 0, total: 0, label: '' },
      index: { href: '#/', items: [] },
      prev: { disabled: true },
      next: { disabled: true },
      actions: {
        search: true, share: true,
        sound: { on: !!st0.snd, onToggle: function () { var s2 = settings(); s2.snd = !s2.snd; setSettings(s2); } }
      },
      initial: { font: st0.fs || 100, spacing: lhNow(), theme: st0.night ? 'dark' : 'light' },
      apply: {
        font: function (pct) { var s2 = settings(); s2.fs = pct; setSettings(s2); },
        spacing: function (v) { var s2 = settings(); s2.lhv = v; setSettings(s2); },
        theme: function (m) {
          var s2 = settings();
          s2.night = (m === 'dark') || (m === 'auto' && sysDark());
          setSettings(s2);
        }
      },
      more: [{ label: 'عمود واحد / عمودان', onClick: function () { toggleCols(); } }],
      article: art,
      onPrev: function () { readerGo(-1); },
      onNext: function () { readerGo(1); }
    });
    return true;
  }
  function toggleCols() {
    var s2 = settings();
    s2.cols = (s2.cols === 'one') ? 'two' : 'one';
    setSettings(s2);
    applyCols(s2.cols);
    if (RD) showPage(RD.i);
  }
  function brSync() {
    if (!BR || !RD) return;
    var part = (RD.parts || [])[RD.pi] || { from: 0, to: RD.pages.length - 1 };
    var items = [];
    (RD.parts || []).forEach(function (pt) {
      for (var i = pt.from; i <= pt.to; i++) {
        items.push({
          title: (RD.pages[i] && RD.pages[i].t) || ('صفحة ' + (i + 1)),
          href: '#/r/' + RD.sec + '/' + RD.part + '/' + i,
          current: i === RD.i,
          group: pt.title || ''
        });
      }
    });
    BR.update({
      title: RD.partTitle || 'الخولاجي',
      section: { id: RD.sec, title: (RD.parts[RD.pi] || {}).title || RD.partTitle || 'الخولاجي' },
      position: { index: RD.i, total: RD.pages.length, label: (RD.i - part.from + 1) + ' من ' + (part.to - part.from + 1) },
      index: { href: '#/p/' + RD.sec + '/' + RD.part, title: 'فهرس ' + (RD.partTitle || ''), items: items },
      prev: { disabled: RD.i <= part.from, href: '#/r/' + RD.sec + '/' + RD.part + '/' + Math.max(part.from, RD.i - 1), label: 'السابق' },
      next: { disabled: RD.i >= part.to, href: '#/r/' + RD.sec + '/' + RD.part + '/' + Math.min(part.to, RD.i + 1), label: 'التالي' },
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
      /* مراحل القداس بتبقى تبويبات القارئ زي ساعات الأجبية (كل مجموعة = مرحلة) */
      if (p && p.kind !== 'hour') {
        var gr = [], gfrom = 0;
        (p.groups || []).forEach(function (g) {
          var cnt = (g.items || []).length;
          if (cnt) { gr.push({ title: g.title, from: gfrom, to: gfrom + cnt - 1 }); gfrom += cnt; }
        });
        if (gr.length) {
          RD.partsBySvc = [gr];
          RD.svcs = [{ title: '', from: 0, to: pages.length - 1 }];
          RD.parts = gr; RD.svc = 0; RD.pi = partIndexOf(RD.i);
        }
      }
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
    var t = (document.querySelector('.appbar .tt b') || {}).textContent || 'الخولاجي';
    var url = location.href;
    if (navigator.share) {
      navigator.share({ title: t, text: t + ' — الخولاجي', url: url }).catch(function () {});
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
    if (!hour) {
      var np = (RD.parts || [])[RD.pi + (d > 0 ? 1 : -1)];
      if (np) { readerJump(np.from); return; }
      turnSound(); captureOut(d > 0);
      location.hash = '#/p/' + RD.sec + '/' + RD.part;
      return;
    }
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
        ? '<span class="cop" lang="cop" dir="ltr">' + esc(seg) + '</span>'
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
  /* ---- «تنسيق مختلف»: نفس الصلاة مكتوبة بالحروف العربية ----
     المصدر (St-Takla) بيحط النطق في قسم منفصل، والـbuild بيعلّم البلوكات اللي
     جاية منه: s.trSet = لستة فهارس (أو s.trAt = فهرس أول بلوك، حالة قديمة).
     البلوكات دي بتتلم في صندوق مقفول في مكانها، بترتيبها. النص ما بيتغيّرش ولا كلمة. */
  function trPlan(sec) {
    var b = (sec && sec.b) || [], n = b.length, plans = [], i, k;
    function add(set, label) {
      var idx = [], seen = {}, j;
      if (Object.prototype.toString.call(set) === '[object Array]') {
        for (j = 0; j < set.length; j++) {
          k = set[j];
          if (typeof k === 'number' && k >= 0 && k < n && k === Math.floor(k) && !seen[k]) { seen[k] = 1; idx.push(k); }
        }
        idx.sort(function (x, y) { return x - y; });
      }
      if (!idx.length) return;
      plans.push({ idx: idx, blocks: idx.map(function (q) { return b[q]; }), label: label || '' });
    }
    add(sec && sec.trSet, (sec && typeof sec.trLabel === 'string' && sec.trLabel.trim()) ? sec.trLabel.trim() : '');
    add(sec && sec.dupSet, (sec && typeof sec.dupLabel === 'string' && sec.dupLabel.trim()) ? sec.dupLabel.trim() : 'نسخة أخرى من نفس الصلاة');
    if (!plans.length) {
      var at = sec && sec.trAt;
      if (typeof at === 'number' && at > 0 && at < n) {
        var idx2 = [];
        for (i = at; i < n; i++) idx2.push(i);
        plans.push({ idx: idx2, blocks: idx2.map(function (q) { return b[q]; }), label: '' });
      }
    }
    if (!plans.length) return null;
    var mark = {}, total = 0;
    plans.forEach(function (p, pi) {
      total += p.idx.length;
      for (i = 0; i < p.idx.length; i++) mark[p.idx[i]] = pi + 1;
    });
    return { plans: plans, mark: mark, n: total };
  }
  function trBoxHTML(blocks, label) {
    if (!blocks || !blocks.length) return '';
    var ttl = (typeof label === 'string' && label.trim()) ? label.trim() : 'النطق العربي';
    var sub = (ttl === 'النطق العربي') ? 'نفس الصلاة بالحروف العربية — اضغط لعرضها' : 'نسخة أخرى من نفس النص — اضغط لعرضها';
    return '<details class="trbox"><summary><b>' + escT(ttl) + '</b>' +
      '<span>' + sub + '</span></summary>' +
      '<div class="trbody">' + blocks.map(function (p) { return '<p>' + renderPara(p) + '</p>'; }).join('') +
      '</div></details>';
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
      var tp = trPlan(s);
      var nShow = (s.b || []).length - (tp ? tp.n : 0);
      if (t) h += secBar(t, nShow, colsHTML(s.b, t, s.cop, tp));
      else h += '<div class="bd-plain">' + colsHTML(s.b, null, s.cop, tp) + '</div>';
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

  /* صفحة القداس: مراحله أزرار، وكل مرحلة بتفتح القارئ من أول صفحة فيها */
  function partView(secId, partId) {
    var sec = sectionOf(secId), p = partOf(secId, partId);
    if (!sec || !p) return '<div class="empty">القسم غير موجود. <a href="#/">ارجع للبيت</a></div>';
    OPEN_PART = secId;
    var h = singleHome(sec);
    pendingOpenStage = partId;
    return h;
  }


  function aboutView() {
    var h = bar('عن التطبيق', '', '#/', '');
    h += '<div class="reading">';
    h += '<h2>إيه اللي جوه الخولاجي</h2>' +
      '<p>الثلاث قداسات اللي بتصليها الكنيسة القبطية الأرثوذكسية: القداس الباسيلي، والقداس الغريغوري، والقداس الكيرلسي (قداس مار مرقس)، وصلوات القسم.</p>' +
      '<p>كل قداس مقسّم على مراحله: تقديم الحمل، وقداس الموعوظين، والأنافورا، والقسمة، والتناول، والختام. تفتح المرحلة وتقرأ صفحاتها واحدة ورا التانية.</p>';
    h += '<h2>الوضع الحالي</h2>' +
      '<p>القداس الباسيلي: ٦٩ قسمًا من الألحان والقراءات والصلوات منقولة من المصدر المعتمد على ترتيبه، بالإضافة إلى قانون الإيمان وأربع صلوات من كتاب القداسات الثلاثة للقس يعقوب ناديان — وكل صلاة مكتوب مصدرها وصفحتها في آخرها.</p>' +
      '<p>الغريغوري: ٣٥ بندًا و٣٥٧ فقرة. الكيرلسي: ٤١ بندًا و٦٥٧ فقرة. صلوات القسم: ٤٧ بندًا و٤٠٤ فقرات. كلهم منقولين من كتاب القداسات الثلاثة للقس يعقوب ناديان، وكل صلاة مكتوب مصدرها وصفحتها في آخرها.</p>' +
      '<p>مفيش أي نص طقسي اتكتب من عندنا ولا اتترجم من الإنجليزي.</p>';
    h += '<h2>القراءة</h2>' +
      '<p>الخط بيتكبر ويصغر من الشريط العلوي، والوضع الليلي بيتبع الجهاز لحد ما تختار بنفسك، وتباعد السطور بيتغير من تحت الصفحة. الصفحة بتتقلب بالضغط على يمين الشاشة أو شمالها.</p>';
    h += '<h2>بدون إنترنت</h2>' +
      '<p>كل حاجة بتتحفظ على جهازك بعد أول فتح، وتقدمك في القراءة محفوظ تلقائيًا.</p></div>';
    return h;
  }


  /* تبديل قبطي/عربي: يحفظ الاختيار ويعيد رسم الصفحة الحالية من غير ما يغيّر مكان القارئ */
  document.addEventListener('click', function (e) {
    var tb = e.target.closest ? e.target.closest('[data-copmode]') : null;
    if (!tb) return;
    e.preventDefault();
    var m = tb.getAttribute('data-copmode') === 'arabic' ? 'arabic' : 'script';
    if (m === COPMODE) return;
    COPMODE = m;
    try { localStorage.setItem('khoulagy.copmode', m); } catch (err) {}
    var y = window.scrollY;
    route();
    window.scrollTo(0, y);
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
    else if (parts[0] === 's') {
      /* لينك قديم لقسم اتشال: يرجّع للبيت بدل صفحة فاضية */
      if (!sectionOf(parts[1])) { location.replace('#/'); return; }
      h = sectionView(parts[1]);
    }
    else if (parts[0] === 'p') {
      if (!sectionOf(parts[1])) { location.replace('#/'); return; }
      h = partView(parts[1], parts[2]);
    }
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
    mountWheel();
    var hb = view.querySelector('.hback');
    if (hb) document.getElementById('app').appendChild(hb);
    if (!pendingReader && OUT && !document.getElementById('reading')) playGhost();
    if (pendingReader) { var pr = pendingReader; pendingReader = null; readerBoot(pr); }
    if (pendingItem) { var pi = pendingItem; pendingItem = null; loadItem(pi.file, pi.id, pi.sec, pi.part); }
    if (pendingHour) { var ph = pendingHour; pendingHour = null; loadItem(ph.file, ph.id, ph.sec, ph.part); }
    afterRender(parts);
  }

  function syncBarH() {
    var ab = document.querySelector('header.top') || document.querySelector('.appbar');
    var hh = (ab && ab.offsetHeight) ? ab.offsetHeight : 0;
    document.documentElement.style.setProperty('--barh', hh + 'px');
  }


  function afterRender(parts) {
    syncBarH();
    if (pendingOpenStage) {
      var want = pendingOpenStage; pendingOpenStage = null;
      var secW = document.querySelector('.sec[data-part="' + want + '"]');
      if (secW) {
        secW.classList.add('open');
        var b0 = secW.querySelector('[data-stage="0"]');
        if (b0) b0.click();
        setTimeout(function () { secW.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60);
      }
    }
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
        if (t && t.closest && t.closest('a,button,input,textarea,select,.appbar,.rdtop,.rdpager,.rdtools,.rdfind,.rdsheet,summary,.trbox,footer')) return;
        var sel = window.getSelection && window.getSelection();
        if (sel && String(sel).length > 1) return;
        var x = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : tzx;
        if (x < window.innerWidth / 2) readerGo(1); else readerGo(-1);
      }, { passive: true });
    }
    if (parts[0] === 'r' && !document.body.dataset.rdclick) {
      document.body.dataset.rdclick = '1';
      var lastTouch = 0;
      document.addEventListener('touchend', function () { lastTouch = Date.now(); }, { passive: true });
      document.addEventListener('click', function (e) {
        if (!/^#\/r\//.test(location.hash)) return;
        if (Date.now() - lastTouch < 800) return;
        if (e.pointerType === 'touch') return;
        if (e.button) return;
        var t = e.target;
        if (t && t.closest && t.closest('a,button,input,textarea,select,label,.appbar,.rdtop,.rdpager,.rdtools,.rdfind,.rdsheet,.chip,.pn,summary,.trbox,footer')) return;
        var sel = window.getSelection && window.getSelection();
        if (sel && String(sel).length > 1) return;
        readerGo(e.clientX < window.innerWidth / 2 ? 1 : -1);
      });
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
      errBox(box, 'النص ما اتحمّلش.', function () { if (RD) showPage(RD.i); });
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
    var rg = e.target.closest ? e.target.closest('[data-role]') : null;
    if (rg) {
      e.preventDefault();
      var rv = rg.getAttribute('data-role');
      var s3 = settings();
      s3.rf = (s3.rf === rv) ? null : rv;     /* نفس الحبة تاني = رجوع للكل */
      setSettings(s3);
      applyRoleFocus(s3.rf);
      var lg = document.querySelectorAll('[data-role]');
      for (var li = 0; li < lg.length; li++) {
        var onl = lg[li].getAttribute('data-role') === s3.rf;
        lg[li].classList.toggle('on', onl);
        lg[li].setAttribute('aria-pressed', onl ? 'true' : 'false');
      }
      return;
    }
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
      } else if (act2 === 'cols') {
        var s4 = settings();
        s4.cols = (s4.cols === 'one') ? 'two' : 'one';
        setSettings(s4);
        applyCols(s4.cols);
        rd.classList.toggle('on', s4.cols === 'two');
        rd.textContent = (s4.cols === 'one') ? 'عمود واحد' : 'عمودان';
        if (RD) showPage(RD.i);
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
    /* حبات الأقسام وكروت المراحل: المحتوى بيفتح على نفس الصفحة */
    var pill = e.target.closest ? e.target.closest('[data-pill]') : null;
    if (pill) {
      var secEl = pill.closest('.sec');
      var openNow = !secEl.classList.contains('open');
      secEl.classList.toggle('open', openNow);
      pill.setAttribute('aria-expanded', openNow ? 'true' : 'false');
      if (openNow) viewOpen(function () {
        secEl.classList.remove('open');
        pill.setAttribute('aria-expanded', 'false');
      });
      return;
    }
    var stg = e.target.closest ? e.target.closest('[data-stage]') : null;
    if (stg) {
      var card = stg.closest('.rd');
      var secEl2 = stg.closest('.sec');
      var slot = secEl2.querySelector('.slot');
      var gi = parseInt(stg.getAttribute('data-stage'), 10) || 0;
      var wasOpen = card.classList.contains('open');
      var all = secEl2.querySelectorAll('.rd.open');
      for (var ci = 0; ci < all.length; ci++) all[ci].classList.remove('open');
      if (slot) slot.innerHTML = '';
      if (!wasOpen) {
        var s0 = (IDX.sections || [])[0];
        var pp = s0 ? partOf(s0.id, secEl2.getAttribute('data-part')) : null;
        if (pp && slot) {
          slot.innerHTML = piecesPanel(pp, gi, s0.id);
          card.classList.add('open');
          stg.setAttribute('aria-expanded', 'true');
          viewOpen(function () {
            card.classList.remove('open');
            stg.setAttribute('aria-expanded', 'false');
            if (slot) slot.innerHTML = '';
          });
        }
      }
      return;
    }
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.getAttribute('data-act');
    var s = settings();
    if (act === 'fsp') { s.fs = Math.min(170, (s.fs || 100) + 10); setSettings(s); }
    else if (act === 'fsm') { s.fs = Math.max(80, (s.fs || 100) - 10); setSettings(s); }
    else if (act === 'fsn') { s.fs = 100; setSettings(s); }
    if (act === 'fsp' || act === 'fsm' || act === 'fsn') {
      var fv0 = document.getElementById('fsv');
      if (fv0) fv0.textContent = Math.round(settings().fs || 100) + '%';
    }
    else if (act === 'search') {
      var sw = document.getElementById('searchwrap');
      if (sw) {
        sw.hidden = !sw.hidden;
        if (!sw.hidden) {
          var qi = document.getElementById('q'); if (qi) qi.focus();
          viewOpen(function () { sw.hidden = true; });
        }
      }
    }
    else if (act === 'night') {
      s.night = !s.night; setSettings(s);   /* اختيار صريح: من هنا بنبطل نتبع النظام */
      var fv = document.getElementById('fsv');
      if (fv) fv.textContent = Math.round(s.fs || 100) + '%';
      var ns = document.querySelectorAll('[data-act="night"]');
      for (var ni = 0; ni < ns.length; ni++) {
        ns[ni].classList.toggle('on', s.night);
        ns[ni].setAttribute('aria-pressed', s.night ? 'true' : 'false');
        if (!ns[ni].classList.contains('hthm')) ns[ni].textContent = s.night ? '☀' : '☾';
      }
    }
    else if (act === 'rub') {
      s.rub = (s.rub === false) ? true : false;
      setSettings(s);
      applyRub(s.rub !== false);
      var rb = document.querySelectorAll('[data-act="rub"]');
      for (var ri = 0; ri < rb.length; ri++) {
        rb[ri].classList.toggle('on', s.rub !== false);
        rb[ri].setAttribute('aria-pressed', s.rub !== false ? 'true' : 'false');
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
    applyRub(s0.rub !== false);
    applyRoleFocus(s0.rf || null);
    applyCols(s0.cols === 'one' ? 'one' : 'two');
    view.innerHTML = '<div class="loading">بنجهّز الخولاجي…</div>';
    Promise.all([
      getJSON('data/index.json'),
      getJSON('data/roles.json').catch(function () { return null; })
    ]).then(function (r) {
      IDX = r[0]; ROLES = r[1]; SEARCH = [];
      buildMaps();
      route();
    }).catch(function () {
      view.innerHTML = '<div class="empty">التطبيق ما قدرش يفتح. افتحه من النت مرة واحدة.</div>';
    });
    window.addEventListener('hashchange', route);
  }

  boot();
})();

/* ==== kh-orbs: الفاب العائم + دواير «المزيد» + بكرات الحجم والتباعد (الخولاجي) ==== */


/* ══════════════════════════════════════════════════════════════════════════════
   ٢٧ ديسمبر ٢٠٢٦ (توجيه أبونا): زر «المزيد» العائم + ستارة الدواير صف واحد
   + بكرة حجم الخط والتباعد (خطوة ٥٪ و٠٫١) — نفس شكل تأملات وإصحاح بالحرف.
   الخولاجي بيحفظ إعداداته في مفتاح واحد JSON: khoulagy.settings {fs, lh, lhv, night, snd}
   فبنتعامل مع نفس المفتاح بالحرف: fs نسبة مئوية، وlhv تباعد رقمي.
   مفيش أي لمس للبار العلوي ولا للنصوص.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  if (window.__khOrbs) return;
  window.__khOrbs = 1;

  /* إعدادات الخولاجي: مفتاح واحد JSON — نفس المفاتيح اللي التطبيق بيقراها */
  var K_SET = 'khoulagy.settings';
  var PMIN = 80, PMAX = 170, PSTEP = 5, LMIN = 1, LMAX = 2.2, LSTEP = 0.1;
  var LH_LEVELS = [1.62, 1.88, 2.25];      /* نفس LH_LEVELS في app.js */
  function rd() {
    try { var s = JSON.parse(localStorage.getItem(K_SET)); return (s && typeof s === 'object') ? s : {}; }
    catch (e) { return {}; }
  }
  function wr(s) { try { localStorage.setItem(K_SET, JSON.stringify(s)); } catch (e) { } }
  function syncPct() {
    var e = document.getElementById('fsv');
    if (e) e.textContent = Math.round(getP()) + '%';
  }
  /* بار التطبيق فيه بكرة مشتركة (BAWWhl) — نحرّكها لنفس الرقم بدل ما تفضل على القديم */
  function syncBar(pct, lh) {
    var ws = document.querySelectorAll('.whl');
    for (var i = 0; i < ws.length; i++) {
      if (fab && fab.contains(ws[i])) continue;
      var kind = ws[i].getAttribute('data-whl');
      if (kind === 'fs') ws[i].setAttribute('aria-valuenow', String(Math.round(pct)));
      else if (kind === 'lh') ws[i].setAttribute('aria-valuenow', String(Math.round(lh * 10) / 10));
    }
    try { if (window.BAWWhl && BAWWhl.realign) BAWWhl.realign(document); } catch (e) { }
  }
  function indexHref() { return '#/'; }
  function indexHref() { try { return (INDEX || 'index.html'); } catch (e) { return 'index.html'; } }
  var SVG = function (d) {
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var IC = {
    fs: '<path d="M4 19 9.5 5h1.6L16.6 19"/><path d="M6.3 14.4h8"/>',
    lh: '<path d="M9 5.5h12M9 12h12M9 18.5h12"/><path d="M4 7v10"/><path d="M1.8 9 4 6.8 6.2 9"/><path d="M1.8 15 4 17.2 6.2 15"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/>',
    up: '<path d="M12 19V5"/><path d="M5.5 11.5 12 5l6.5 6.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M15.8 15.8 20.5 20.5"/>',
    index: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    snd: '<path d="M4 9.5h3.2L12 6v12L7.2 14.5H4z"/><path d="M15.6 9.4a3.6 3.6 0 0 1 0 5.2"/><path d="M18 7a7 7 0 0 1 0 10"/>',
    share: '<circle cx="17" cy="6" r="2.6"/><circle cx="6.5" cy="12" r="2.6"/><circle cx="17" cy="18" r="2.6"/><path d="M8.8 10.8 14.7 7.3"/><path d="M8.8 13.2 14.7 16.7"/>',
    eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    cols: '<rect x="3.5" y="4.5" width="7" height="15" rx="1.6"/><rect x="13.5" y="4.5" width="7" height="15" rx="1.6"/>'
  };

  /* ── القيم ── */
  function getP() {
    var p = +rd().fs;
    if (!isFinite(p) || !p) p = 100;
    return Math.max(PMIN, Math.min(PMAX, Math.round(p)));
  }
  function setP(p) {
    p = Math.max(PMIN, Math.min(PMAX, Math.round(p)));
    var s = rd(); s.fs = p; wr(s);
    document.documentElement.style.setProperty('--fs', String(p));
    syncPct(); syncBar(p, getL()); paintPop();
  }
  function getL() {
    var s = rd(), v;
    if (s.lhv != null && isFinite(+s.lhv)) v = +s.lhv;
    else { var i = (s.lh != null) ? +s.lh : 1; v = LH_LEVELS[i] || LH_LEVELS[1]; }
    return Math.max(LMIN, Math.min(LMAX, Math.round(v * 10) / 10));
  }
  function setL(v) {
    v = Math.round(Math.max(LMIN, Math.min(LMAX, v)) * 10) / 10;
    var s = rd(); s.lhv = v; wr(s);
    pushLh(v);
    syncBar(getP(), v); paintPop();
  }
  /* v7.css بيعرّف --lh من --v7-lh بـ!important على html/body/#app، فلو كتبنا --lh بس
     القيمة بتتغلب. بنكتب الاتنين — وكده زرار التطبيق القديم كمان بيشتغل (المزامنة تحت). */
  function pushLh(v) {
    var d = document.documentElement;
    d.style.setProperty('--lh', String(v));
    d.style.setProperty('--v7-lh', String(v));
  }
  /* زرار التطبيق القديم بيكتب settings.lhv وبس — بنلقط التغيير ونمرّره لـ--v7-lh */
  function mirrorLh() {
    var v = getL();
    var cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--v7-lh'));
    if (!isFinite(cur) || Math.abs(cur - v) > 0.001) pushLh(v);
  }

  /* ── البكرة ── */
  var SPEC = { fs: { min: PMIN, max: PMAX, step: PSTEP, suf: '%' }, lh: { min: LMIN, max: LMAX, step: LSTEP, suf: '' } };
  function num(kind, v) { return kind === 'lh' ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)); }
  function idxOf(kind, v) {
    var sp = SPEC[kind], n = Math.round((sp.max - sp.min) / sp.step);
    var i = Math.round((Number(v) - sp.min) / sp.step);
    return Math.max(0, Math.min(n, isFinite(i) ? i : 0));
  }
  function at(kind, i) {
    var sp = SPEC[kind];
    return kind === 'lh' ? Math.round((sp.min + i * sp.step) * 10) / 10 : sp.min + i * sp.step;
  }
  function wheelHTML(kind, val) {
    var sp = SPEC[kind], h = '';
    for (var i = 0; sp.min + i * sp.step <= sp.max + 1e-9; i++) {
      var v = at(kind, i);
      h += '<span data-v="' + v + '">' + num(kind, v) + sp.suf + '</span>';
    }
    return '<div class="kt-whl" data-whl="' + kind + '" role="spinbutton" tabindex="0"' +
      ' aria-valuemin="' + sp.min + '" aria-valuemax="' + sp.max + '" aria-valuenow="' + at(kind, idxOf(kind, val)) + '"' +
      ' aria-label="' + (kind === 'fs' ? 'حجم الخط' : 'التباعد') + '" style="visibility:hidden">' +
      '<div class="kt-whl-in">' + h + '</div></div>';
  }
  function wheelSet(w, val) {
    if (!w || !w.isConnected) return;
    var kind = w.getAttribute('data-whl'), sp = SPEC[kind], rows = w.querySelectorAll('.kt-whl-in > span');
    if (!sp || !rows.length) return;
    var n = Number(val);
    if (!isFinite(n)) return;
    if (n < sp.min - 1e-9 || n > sp.max + 1e-9) return;
    var i = idxOf(kind, n);
    w.__i = i;
    w.setAttribute('aria-valuenow', String(at(kind, i)));
    for (var k = 0; k < rows.length; k++) rows[k].classList.toggle('on', k === i);
    w.__prog = (w.__prog || 0) + 1;
    w.scrollTop = i * rows[0].offsetHeight;
    w.__prog--;
    w.__userTs = -1e9;
    w.style.visibility = 'visible';
  }
  function wheelWire(w, onChange) {
    if (!w || w.__wired) return;
    w.__wired = 1;
    var kind = w.getAttribute('data-whl');
    var rows = function () { return w.querySelectorAll('.kt-whl-in > span'); };
    var rowH = function () { var a = rows(); return a.length ? a[0].offsetHeight : 0; };
    var startSt = null, startIdx = -1, lastSt = null, lastUser = null, tmr = null;
    w.__userTs = -1e9;
    ['pointerdown', 'touchstart', 'mousedown', 'wheel', 'keydown'].forEach(function (ev) {
      try {
        w.addEventListener(ev, function () {
          w.__userTs = performance.now();
          startSt = w.scrollTop;
          startIdx = (w.__i != null) ? w.__i : idxOf(kind, w.getAttribute('aria-valuenow'));
          lastSt = w.scrollTop; lastUser = w.scrollTop;
        }, { passive: true });
      } catch (e) { }
    });
    w.addEventListener('scroll', function () {
      if (w.__prog > 0) return;
      if (startSt === null) { wheelSet(w, w.getAttribute('aria-valuenow')); return; }
      if (w.__userTs < 0 || performance.now() - w.__userTs > 2000) {
        startSt = null; startIdx = -1; lastSt = null; lastUser = null;
        wheelSet(w, w.getAttribute('aria-valuenow'));
        return;
      }
      w.__userTs = performance.now();
      var h = rowH();
      if (h && lastSt !== null && Math.abs(w.scrollTop - lastSt) > 5 * h) { startSt = w.scrollTop; lastUser = w.scrollTop; }
      else lastUser = w.scrollTop;
      lastSt = w.scrollTop;
      if (tmr) clearTimeout(tmr);
      tmr = setTimeout(function () {
        var h2 = rowH(), a = rows();
        if (!h2 || !a.length) return;
        var cur = (lastUser !== null) ? lastUser : w.scrollTop;
        var i = (startSt !== null && startIdx >= 0) ? startIdx + Math.round((cur - startSt) / h2) : Math.round(cur / h2);
        i = Math.max(0, Math.min(a.length - 1, i));
        startSt = null; startIdx = -1; lastUser = null;
        var v = at(kind, i);
        wheelSet(w, v);
        onChange(kind, v);
      }, 110);
    }, { passive: true });
    /* ٢٧ ديسمبر ٢٠٢٦ (أبونا: «الضغطة على صف مش بتغيّر القيمة») — اللمسة على صف في نافذة العجلة
       تحدد القيمة وتطبّقها وتقفل النافذة، زي السحب بالظبط. السكرول ما اتغيّرش. */
    w.addEventListener('click', function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('.kt-whl-in > span') : null;
      if (!el || !w.contains(el)) return;
      var v = Number(el.getAttribute('data-v'));
      if (!isFinite(v)) return;
      ev.preventDefault(); ev.stopPropagation();
      wheelSet(w, v);
      if (typeof onChange === 'function') onChange(kind, v);
      try { closeBarPop(); } catch (e) { }
      try { closePop(); } catch (e) { }
    });
    wheelSet(w, w.getAttribute('aria-valuenow'));
    requestAnimationFrame(function () { wheelSet(w, w.getAttribute('aria-valuenow')); });
    setTimeout(function () { wheelSet(w, w.getAttribute('aria-valuenow')); }, 250);
  }

  /* ── CSS ── */
  function ensureCSS() {
    var s = document.getElementById('kt-orbs-css');
    if (s && s.getAttribute('data-v') === '4') return;
    if (!s) { s = document.createElement('style'); s.id = 'kt-orbs-css'; (document.head || document.documentElement).appendChild(s); }
    var CARD = 'var(--card,#FFFDF7)', GOLD = 'var(--gold,#C8A24A)', ACC = 'var(--acc,#6E1A24)', BG = 'var(--bg,#FFFDF7)';
    s.textContent = [
      '.kt-fab{position:fixed;z-index:60;left:12px;bottom:calc(160px + env(safe-area-inset-bottom,0px));width:52px;height:52px}',
      '.kt-fab[hidden]{display:none!important}',
      '.kt-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-family:inherit;font-size:23px;line-height:1;color:#f7efe1;background:#6E1A24;border:1px solid #C8A24A;box-shadow:0 12px 26px -14px rgba(110,26,36,.6),0 2px 6px rgba(110,26,36,.07);transition:transform .22s ease;-webkit-tap-highlight-color:transparent}',
      '.kt-fab.open .kt-f{transform:rotate(45deg)}',
      '.kt-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:rgba(24,15,8,.42);-webkit-tap-highlight-color:transparent}',
      '.kt-scrim[hidden]{display:none!important}',
      '.kt-orbs{position:absolute;left:0;bottom:60px;display:flex;flex-direction:column;align-items:center;gap:9px;padding:9px 8px 14px;border-radius:20px;background:#FFFDF8;border:1px solid ' + GOLD + ';box-shadow:0 14px 34px -18px rgba(110,26,36,.5);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}',
      '.kt-row{display:flex;flex-direction:row;align-items:flex-start;justify-content:center;gap:9px;margin:0;padding:0}',
      '.kt-ln{display:block}',
      '.kt-row[hidden]{display:none!important}',
      '.kt-orbs[hidden]{display:none!important}',
      '.kt-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;margin:0;width:auto;min-width:0;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.kt-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:' + ACC + ';background:' + BG + ';border:1px solid ' + GOLD + ';box-shadow:0 6px 14px -12px rgba(110,26,36,.7);-webkit-tap-highlight-color:transparent}',
      '.kt-orb svg{width:21px;height:21px;display:block}',
      '.kt-c:active .kt-orb{transform:scale(.94)}',
      '.kt-lb{font-size:10px;font-weight:700;line-height:1.3;color:' + ACC + ';white-space:normal;text-align:center;overflow-wrap:break-word;max-width:100%;overflow:visible;text-shadow:0 0 3px ' + CARD + ',0 0 4px ' + CARD + '}',
      '.kt-pop{position:absolute;left:0;bottom:148px;z-index:5;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:7px 8px;min-width:120px;border-radius:18px;background:#FFFDF8;border:1px solid rgba(200,162,74,.62);box-shadow:0 12px 28px -16px rgba(110,26,36,.65)}',
      '.kt-whl{width:80px;min-width:80px;max-width:80px;height:132px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;border:0;background:transparent;box-shadow:none;color:' + ACC + ';border-radius:14px}',
      '.kt-whl::-webkit-scrollbar{display:none}',
      '.kt-whl .kt-whl-in{display:block;padding:44px 0}',
      '.kt-whl .kt-whl-in > span{display:flex;align-items:center;justify-content:center;height:44px;line-height:44px;font-size:13.5px;font-weight:700;color:inherit;opacity:.6;transition:opacity .12s ease,transform .12s ease}',
      '.kt-whl .kt-whl-in > span.on{opacity:1;transform:scale(1.12)}',
      '@media (max-height:430px){.kt-lb{display:none}.kt-orbs{gap:5px 8px;padding:7px 7px}}',
      /* ٢٧ ديسمبر ٢٠٢٦: على الشاشات الضيقة الصف كله يدخل — دواير أصغر ومسافات أقل، مفيش قصّ */
      '@media (max-width:380px){.kt-orbs{gap:7px;padding:7px 6px 12px}.kt-row{gap:6px}.kt-row2{gap:8px}.kt-orb{width:40px;height:40px}.kt-orb svg{width:19px;height:19px}.kt-lb{font-size:9px}}',
      '@media (max-width:344px){.kt-orbs{gap:6px;padding:6px 5px 11px}.kt-row{gap:5px}.kt-row2{gap:8px}.kt-orb{width:38px;height:38px}.kt-orb svg{width:18px;height:18px}.kt-lb{font-size:8.5px}}',
      /* إلغاء التكرار (توجيه أبونا ٢٧ ديسمبر): المدخل الوحيد بقى دواير المزيد */
      'button[data-act=night],button[data-act=search],a.br-idx,.br-tools a.br-btn,.br-tools button.br-btn[aria-haspopup=menu]{display:none!important}',
      '.kt-empty{display:none!important}',
      /* البار السفلي بعد شيل الفهرس والمزيد: السابق/التالي في النص */
      '.br-tools{justify-content:center!important;gap:14px!important}',
      '.br-tools .br-btn{flex:0 0 auto!important}'
    ].join('');
    s.setAttribute('data-v', '5');
  }

  /* ── الواجهة ── */
  var fab, scrim, panel, pop, popKind = null, row1, row2, CELLS = {};
  function build() {
    ensureCSS();
    if (fab) return;
    fab = document.createElement('div');
    fab.className = 'kt-fab';
    scrim = document.createElement('button');
    scrim.className = 'kt-scrim'; scrim.type = 'button'; scrim.hidden = true; scrim.setAttribute('aria-label', 'إغلاق');
    panel = document.createElement('div');
    panel.className = 'kt-orbs'; panel.hidden = true;
    var f = document.createElement('button');
    f.className = 'kt-f'; f.type = 'button'; f.setAttribute('aria-label', 'المزيد'); f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '···';
    f.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); toggle(); });
    row1 = document.createElement('div'); row1.className = 'kt-row';
    row2 = document.createElement('div'); row2.className = 'kt-row kt-row2';
    CELLS = {};
    row1.appendChild(cell('night', 'الوضع', IC.moon));
    row1.appendChild(cell('fs', 'حجم الخط', IC.fs));
    row1.appendChild(cell('lh', 'التباعد', IC.lh));
    row1.appendChild(cell('search', 'بحث', IC.search));
    row1.appendChild(cell('index', 'الفهرس', IC.index));
    row1.appendChild(cell('up', 'لفوق', IC.up));
    row2.appendChild(cell('find', 'الصفحة', IC.search));
    row2.appendChild(cell('snd', 'الصوت', IC.snd));
    row2.appendChild(cell('share', 'مشاركة', IC.share));
    row2.appendChild(cell('mode', 'قراءة', IC.eye));
    row2.appendChild(cell('cols', 'الأعمدة', IC.cols));
    panel.appendChild(row1);
    panel.appendChild(row2);
    fab.appendChild(panel);
    fab.appendChild(f);
    document.body.appendChild(scrim);
    document.body.appendChild(fab);
    scrim.addEventListener('click', function (ev) { ev.preventDefault(); closeAll(); });
    window.addEventListener('resize', place, { passive: true });
    window.addEventListener('scroll', function () { if (!fab) return; if (place._t) return; place._t = setTimeout(function () { place._t = 0; place(); }, 120); }, { passive: true });
    place();
    setTimeout(place, 400); setTimeout(place, 1200);
  }
  function cell(k, lb, ic) {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'kt-c'; c.setAttribute('data-kt', k);
    CELLS[k] = c;
    /* '|' = كسر سطر مقصود في الليبل (زي «عمود واحد|عمودان») عشان الكلمة ما تتكسرش غلط */
    var lbHtml = String(lb).split('|').map(function (t) { return '<span class="kt-ln">' + t + '</span>'; }).join('');
    c.innerHTML = '<span class="kt-orb">' + SVG(ic) + '</span><span class="kt-lb" aria-hidden="true">' + lbHtml + '</span>';
    c.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (k === 'fs' || k === 'lh') { togglePop(k, c); return; }
      closeAll();
      if (k === 'night') {
        var th = document.querySelector('[data-act="night"]');
        if (th) { th.click(); setTimeout(syncPct, 60); }
        else readerTheme();
      }
      else if (k === 'up') toTop();
      else if (k === 'search') { var sb = document.querySelector('[data-act="search"]'); if (sb) sb.click(); }
      else if (k === 'index') goIndex();
      else if (k === 'find') readerRow('search');
      else if (k === 'snd') readerRow('sound');
      else if (k === 'share') readerRow('share');
      else if (k === 'mode') readerRow('reading');
      else if (k === 'cols') readerRow('x0');
    });
    return c;
  }
  /* الوظايف اللي في «المزيد» القديم بتتنفّذ من نفس صفوفه بالظبط: بنفتح القائمة المخفية،
     بنضغط الصف، وهي بتقفل نفسها — كله في نفس اللحظة، فمافيش أي وميض على الشاشة.
     كده مافيش نسخة تانية من الكود ولا مفتاح جديد، والمفتاح والقيمة الافتراضية زي ما هم. */
  /* الفهرس: نفس رابط التطبيق (صفحة فهرس القسم أو فهرس التطبيق) — مفيش مسار مخترع */
  function goIndex() {
    var a = document.querySelector('a.br-idx') || document.querySelector('.br-tools a.br-btn') || document.querySelector('.br-idx');
    if (a && a.getAttribute('href')) { a.click(); return true; }
    location.hash = indexHref();
    return false;
  }
  /* «لفوق»: التطبيق بيسكرول جوه حاوية مش النافذة — بنرجّع كل حاوية فيها سكرول لفوق */
  function toTop() {
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    var all = document.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.scrollTop > 0) { try { el.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e2) { el.scrollTop = 0; } }
    }
  }
  /* صفحة القراءة مالهاش زر وضع في البار — الوضع بيتغيّر من ورقة إعدادات القارئ
     نفسها (نفس المفتاح: khoulagy.settings.night). بنفتحها، بنضغط عكس الحالي، بنقفلها. */
  function readerTheme() {
    var host = document.querySelector('.brhost');
    var setb = document.querySelector('.br-set');
    if (!host || !setb) return false;
    var cur = host.getAttribute('data-theme') || 'light';
    var want = (cur === 'dark') ? 'light' : 'dark';
    setb.click();
    var chip = document.querySelector('.br-chip[data-theme="' + want + '"]');
    if (chip) chip.click();
    var sc = document.querySelector('.br-scrim');
    if (sc) sc.click();
    return !!chip;
  }
  function readerRow(key) {
    var more = document.querySelector('.br-btn[aria-haspopup="menu"]');
    if (!more) return false;
    var wasHidden = more.hidden;
    more.click();
    var b = document.querySelector('.br-sheet[role="menu"] button[data-m="' + key + '"]');
    if (!b) { try { more.click(); } catch (e) { } return false; }
    b.click();
    more.hidden = wasHidden;
    return true;
  }
  /* كل دايرة بتظهر بس لما وظيفتها موجودة في الصفحة اللي إحنا فيها — مفيش دايرة ميتة.
     الصف التاني كله بتاع صفحة القراءة. و«بحث» بتاع الصفحة الرئيسية مابيظهرش في القراءة
     (عشان مايبقاش فيه دايرتين بيعملوا نفس الحاجة: «بحث» و«بحث في الصفحة»). */
  function syncView() {
    if (!row2) return;
    var inReader = !!document.querySelector('.br-btn[aria-haspopup="menu"]');
    row2.hidden = !inReader;
    if (CELLS.search) CELLS.search.hidden = !document.querySelector('[data-act="search"]');
  }
  /* إلغاء التكرار: نفس الكنترول مايبقاش ظاهر في مكانين. بنخفيه في مكانه بـinline
     !important (أقوى من أي قاعدة) والـnode بيفضل في مكانه — فدوال التطبيق والقارئ
     المشترك تفضل شغالة زي ما هي، ومافيش نسخة قديمة معلّقة في مكان تاني. */
  function hideDups() {
    /* البار السفلي بعد شيل الفهرس والمزيد: السابق/التالي في النص.
       البار في القارئ المشترك display:grid بأربع خانات — لو شيلنا اتنين فضلت خانتين
       فاضيين على جنب. فبنخليه خانتين بس بنفس المسافة، فالشكل يفضل متوسّط ومظبوط.
       لازم inline !important لأن reader.js بيكتب ستايله inline. */
    var bt = document.querySelector('.br-tools');
    if (bt) {
      bt.style.setProperty('grid-template-columns', '1fr 1fr', 'important');
      bt.style.setProperty('gap', '8px', 'important');
      var bk = bt.children;
      for (var bi = 0; bi < bk.length; bi++) {
        bk[bi].style.setProperty('margin-left', '0', 'important');
        bk[bi].style.setProperty('margin-right', '0', 'important');
        bk[bi].style.setProperty('margin-inline-start', '0', 'important');
        bk[bi].style.setProperty('margin-inline-end', '0', 'important');
      }
    }
    var sel = ['[data-act="night"]', '[data-act="search"]', 'a.br-idx', '.br-tools a.br-btn', '.br-tools button.br-btn[aria-haspopup="menu"]'];
    for (var i = 0; i < sel.length; i++) {
      var ns = document.querySelectorAll(sel[i]);
      for (var j = 0; j < ns.length; j++) {
        var n = ns[j];
        if (n.style.getPropertyValue('display') !== 'none') n.style.setProperty('display', 'none', 'important');
        var cell = n.closest ? n.closest('.cu-cell') : null;
        if (cell && cell.style.getPropertyValue('display') !== 'none') cell.style.setProperty('display', 'none', 'important');
      }
    }
  }
  /* لو شيلنا كنترول وفضل أبوه فاضي، الأب يتشال كمان عشان مايبقاش في فراغ */
  function collapseEmpty() {
    var rows = document.querySelectorAll('.zoomrow');
    for (var i = 0; i < rows.length; i++) {
      var kids = rows[i].children, live = 0;
      for (var j = 0; j < kids.length; j++) {
        var k = kids[j];
        if (k.classList && k.classList.contains('kt-empty')) continue;
        if (getComputedStyle(k).display === 'none') continue;
        live++;
      }
      rows[i].classList.toggle('kt-empty', live === 0);
    }
  }
  /* ٢٨ ديسمبر ٢٠٢٦ (توجيه أبونا): اللوحة والبوب يتثبّتوا جوّه الشاشة على الحدود الأربعة،
     وتفتح جنب الزرار اللي فتحها — مش في ركن ثابت. */
  function clampIn(el) {
    if (!el || !fab) return;
    try {
      /* ٢٨ ديسمبر ٢٠٢٦ (عيب مقيس على ٣٢٠): كان بيقرا el.style.bottom (فاضي = ٠) بدل
         القيمة المحسوبة (٦٠px)، فأي تعديل كان بينزّل اللوحة ٧٠px على زر «المزيد» —
         و«لفوق» بقى تحت الزر. وكمان مفيش أي حرس ضد التراكب مع الزر. */
      var W = window.innerWidth;
      var cs = getComputedStyle(el);
      var left = parseFloat(cs.left) || 0, bottom = parseFloat(cs.bottom) || 0;
      var r = el.getBoundingClientRect();
      var dx = 0;
      if (r.left < 8) dx = 8 - r.left;
      if (r.right + dx > W - 8) dx = (W - 8) - r.right;
      if (dx) { left += dx; el.style.left = left + 'px'; }
      /* (أ) فوق زر «المزيد» بمسافة ٨px على الأقل — الزر بيلفّ ٤٥° فحدّه فوق أعلى من صندوقه */
      r = el.getBoundingClientRect();
      var fb = (fab.querySelector('.kt-f') || fab).getBoundingClientRect();
      var over = r.bottom - (fb.top - 8);
      if (over > 0) { bottom += over; el.style.bottom = bottom + 'px'; r = el.getBoundingClientRect(); }
      /* (ب) ما تطلعش بره أعلى الشاشة */
      if (r.top < 8) { bottom -= (8 - r.top); el.style.bottom = bottom + 'px'; }
    } catch (e) { }
  }
  function place() {
    if (!fab) return;
    /* الفاب فوق زرار «أعلى» اللي في الركن — مسافة ثابتة ١٢px من حدّه العلوي،
       فالزرارين ما يتلامسوش على أي مقاس، و«أعلى» مكانه ما بيتغيّرش. */
    /* الخولاجي ماعندهوش زرار ثابت في الركن الشمال تحت (زر .top-btn بتاعه على اليمين
       لأن الصفحة RTL و`inset-inline-start` معناها يمين) — فالفاب بيقعد ١٨px من تحت
       + المنطقة الآمنة، و`left:12px` صريح في الـCSS مش inset-inline. */
    var safe = 0;
    try {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;bottom:0;height:env(safe-area-inset-bottom,0px);width:0;pointer-events:none';
      document.body.appendChild(probe);
      safe = probe.getBoundingClientRect().height || 0;
      document.body.removeChild(probe);
    } catch (e) { }
    var bottom = 18 + safe;
    /* شريط القراءة اللي تحت (السابق/الفهرس/التالي/المزيد) — الفاب بيقعد فوقه
       وهو ظاهر، عشان ما يغطّيش زرار «المزيد» بتاع التطبيق. */
    var bar = document.querySelector('.br-tools');
    if (bar) {
      var br = bar.getBoundingClientRect();
      if (br.height && br.top < window.innerHeight && br.bottom > window.innerHeight - 160) {
        bottom = Math.max(bottom, Math.round(window.innerHeight - br.top + 12 + safe));
      }
    }
    fab.style.bottom = 'calc(160px + env(safe-area-inset-bottom,0px))';
    fitLabels();
    clampIn(panel);
  }
  /* الليبل بكلمته الكاملة: لو أعرض من الدايرة بنصغّر الخط بدل ما نقصّ الكلمة،
     وبنضمن إنه ما يلمسش حد الدايرة ولا حد الستارة. */
  function fitLabels() {
    var cells = panel ? panel.querySelectorAll('.kt-c') : [];
    for (var i = 0; i < cells.length; i++) {
      var orb = cells[i].querySelector('.kt-orb');
      var lb = cells[i].querySelector('.kt-lb');
      if (!orb || !lb || !lb.offsetParent) continue;
      lb.style.fontSize = '';
      var max = Math.round(orb.getBoundingClientRect().width);
      lb.style.maxWidth = max + 'px';
      var size = parseFloat(getComputedStyle(lb).fontSize) || 10;
      var guard = 0;
      while (lb.scrollWidth > max + 1 && size > 6.5 && guard++ < 20) {
        size = Math.round((size - 0.25) * 100) / 100;
        lb.style.fontSize = size + 'px';
      }
    }
  }
  function toggle() {
    if (!panel.hidden) { closeAll(); return; }
    ensureCSS();
    syncView(); hideDups(); collapseEmpty();
    panel.hidden = false; scrim.hidden = false;
    fab.classList.add('open');
    var f = fab.querySelector('.kt-f');
    if (f) f.setAttribute('aria-expanded', 'true');
    place();
  }
  function closeAll() {
    if (!fab) return;
    if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
    pop = null; popKind = null;
    panel.hidden = true; scrim.hidden = true;
    fab.classList.remove('open');
    var f = fab.querySelector('.kt-f');
    if (f) f.setAttribute('aria-expanded', 'false');
  }
  function togglePop(kind, cellEl) {
    if (pop && popKind === kind) { closePop(); return; }
    closePop();
    popKind = kind;
    pop = document.createElement('div');
    pop.className = 'kt-pop';
    pop.setAttribute('data-kind', kind);
    pop.innerHTML = '<div class="kt-whl-host"></div>';
    fab.appendChild(pop);
    paintPop();
    placePop(cellEl);
  }
  function closePop() {
    if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
    pop = null; popKind = null;
  }
  function paintPop() {
    if (!pop) return;
    var box = pop.querySelector('.kt-whl-host');
    if (!box) return;
    var kind = popKind, val = kind === 'fs' ? getP() : getL();
    var w0 = box.querySelector('.kt-whl');
    if (box.getAttribute('data-wk') === kind && w0 && w0.getAttribute('data-whl') === kind) { wheelSet(w0, val); return; }
    box.setAttribute('data-wk', kind);
    box.innerHTML = wheelHTML(kind, val);
    wheelWire(box.querySelector('.kt-whl'), function (k, v) {
      if (k === 'fs') setP(v); else setL(v);
    });
  }
  /* ٢٧ ديسمبر ٢٠٢٦ (قرار أبونا (أ)): بكرة الشريط بقت تفتح نافذة منبثقة ٣ صفوف × ٤٤px
     فوق الخانة نفسها، زي occasions وkapsulat. الشريط نفسه ما اتغيّرش. */
  var barPop = null, barPopKind = null;
  function closeBarPop() {
    if (barPop && barPop.parentNode) barPop.parentNode.removeChild(barPop);
    barPop = null; barPopKind = null;
  }
  function openBarPop(kind, anchorW) {
    if (!anchorW || !window.BAWWhl) return;
    if (barPop && barPopKind === kind) { closeBarPop(); return; }
    closeBarPop();
    barPopKind = kind;
    /* ٢٧ ديسمبر ٢٠٢٦ (إصلاح ٢): fsNow/lhNow معرّفين في سكوب تاني مش سكوب باني الفاب،
       فبنقرأ القيمة من البكرة اللي اتلمست نفسها (aria-valuenow) — نفس مقياس البكرة. */
    var val = Number(anchorW.getAttribute('aria-valuenow'));
    if (!isFinite(val) || val <= 0) {
      try {
        var st0 = JSON.parse(localStorage.getItem('khoulagy.settings') || '{}');
        val = (kind === 'fs') ? (Math.round(Number(st0.fs)) || 100) : (Number(st0.lhv) || 1.6);
      } catch (e) {
        val = (kind === 'fs') ? 100 : 1.6;
      }
    }
    barPop = document.createElement('div');
    barPop.className = 'kt-pop kh-barpop';
    barPop.setAttribute('data-kind', kind);
    barPop.innerHTML = '<div class="kt-whl-host">' + wheelHTML(kind, val) + '</div>';
    document.body.appendChild(barPop);
    wheelWire(barPop.querySelector('.kt-whl'), function (k, v) {
      if (k === 'fs') { var s = settings(); s.fs = Math.round(v); setSettings(s); }
      else { var s2 = settings(); s2.lhv = Math.round(v * 100) / 100; setSettings(s2); }
    });
    var ar = anchorW.getBoundingClientRect(), pr = barPop.getBoundingClientRect();
    var left = Math.max(8, Math.min(window.innerWidth - pr.width - 8, ar.left + ar.width / 2 - pr.width / 2));
    var top = ar.top - pr.height - 10;
    if (top < 8) top = ar.bottom + 10;
    barPop.style.position = 'fixed';
    barPop.style.left = left + 'px';
    barPop.style.top = top + 'px';
    barPop.style.bottom = 'auto';
    barPop.style.zIndex = '9999';
  }
  /* ٢٧ ديسمبر ٢٠٢٦ (إصلاح): جسر للـlistener اللي فوق — بيفتح نافذة بكرة الشريط. */
  window.__khBar = {
    open: openBarPop,
    close: closeBarPop,
    isOpen: function () { return !!barPop; }
  };
  function placePop(cellEl) {
    /* البوب جوّه الفاب (position:fixed) → الإحداثيات بالنسبة للفاب نفسه.
       بيقعد فوق الستارة، والستارة فوق الفاب — فمفيش أي حساب للشاشة ولا للـRTL. */
    if (!pop) return;
    var ph = panel ? panel.offsetHeight : 77;
    pop.style.left = '0px';
    pop.style.bottom = Math.round(60 + ph + 8) + 'px';
    pop.style.top = 'auto';
    clampIn(pop);
  }

  function start() {
    build();
    mirrorLh();
    setInterval(mirrorLh, 600);
    /* الستارة بتتبني بعد كل رسم للصفحة (التطبيق بيعيد رسم الأقسام) — الفاب نفسه ثابت */
    setInterval(function () { if (!document.querySelector('.kt-fab')) { fab = null; build(); } try { hideDups(); collapseEmpty(); } catch (e) { } }, 1500);
    window.addEventListener('hashchange', function () { setTimeout(function () { try { hideDups(); collapseEmpty(); syncView(); } catch (e) { } }, 120); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.kt-fab', PANEL = '.kt-orbs';
  function barH() {
    var H = window.innerHeight, best = 0;
    var els = document.querySelectorAll('body *');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.nodeType !== 1 || (e.matches && e.matches(SEL))) continue;
      var cn = '' + (e.className && e.className.baseVal === undefined ? e.className : '');
      if (/-orbs|-pop$|-scrim|ch-orbs|ch-pop|ch-scrim/.test(cn)) continue;
      var cs; try { cs = getComputedStyle(e); } catch (er) { continue; }
      if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      var r = e.getBoundingClientRect();
      if (r.height < 18 || r.width < window.innerWidth * 0.6) continue;
      if (r.bottom < H - 6) continue;
      var t = Math.round(H - r.top);
      if (t > best) best = t;
    }
    return best;
  }
  function place() {
    var f = document.querySelector(SEL); if (!f) return;
    var b = barH(); window.__fabB = b;
    f.style.setProperty('bottom', (b ? b + 10 : 10) + 'px', 'important');
    f.style.setProperty('left', '10px', 'important');
    var p = document.querySelector(PANEL);
    if (p) p.style.setProperty('bottom', (b + 72) + 'px', 'important');
  }
  function boot() { place(); setInterval(place, 600); addEventListener('resize', function () { setTimeout(place, 120); }, { passive: true }); addEventListener('scroll', place, { passive: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
