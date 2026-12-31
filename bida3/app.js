/* ═══════════════════════════════════════════════════════════════════
   «بدع وهرطقات» — محرّك عرض بنفس شغل «البصخة» في «تسبيح»:
   ستارة علوية ثابتة، كروت بتتفتح، صف أزرار (تأمل · الهدف · العظة)،
   بحث، فهرس تفاعلي، RTL كامل، أرقام إنجليزية إلا مراجع الآيات.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var K_SET = 'bida3.settings';
  var LH_LEVELS = [{ v: 1.62, n: 'ضيق' }, { v: 1.88, n: 'عادي' }, { v: 2.25, n: 'واسع' }];
  var view = document.getElementById('view');
  var IDX = null, SEARCH = null, SEARCHP = null, ITEM = null, ITEM_ID = null;
  var FILES = {}, LOADING = {};

  /* ---------------- helpers ---------------- */
  function ea(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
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
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function sysDark() { try { return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; } }
  function nightChosen() { var r = load(K_SET, null) || {}; return r.night != null; }
  function settings() {
    var s = load(K_SET, null) || {};
    if (s.night == null) s.night = sysDark();   /* تلقائي: يتبع النظام لحد ما المستخدم يختار */
    if (!s.fs) s.fs = 100;
    if (s.lh == null) s.lh = 1;
    return s;
  }

  window.__bawApply = function(k,v){ var s=settings(); s.fs=Math.max(50,Math.min(200,Math.round(v/1.4))); setSettings(s); zvalSync(s.fs); };
  function lhOf(s) { var k = (s && s.lh != null) ? s.lh : 1; return LH_LEVELS[k] || LH_LEVELS[1]; }
  function setSettings(s) { save(K_SET, s); applySettings(s); }
  /* لافتة النسبة: تتحدّث في نفس الضغطة */
  function zvalSync(fs) { var p=(fs||100)+'%'; document.querySelectorAll('.zval').forEach(function(e){ if(e.textContent!==p) e.textContent=p; }); }
  function applySettings(s) {
    document.documentElement.setAttribute('data-theme', s.night ? 'night' : 'day');
    document.documentElement.style.setProperty('--fs', String(s.fs || 100));
    /* v7 بياخد التكبير من --fsn ومن localStorage['v7.fs'] — من غير السطرين دول
       A+ بيحرّك اللافتة بس ونص القراءة اللي بيحكمه v7 بيفضل زي ما هو */
    document.documentElement.style.setProperty('--fsn', String(s.fs || 100));
    try { localStorage.setItem('v7.fs', String(s.fs || 100)); } catch (e) { }
    document.documentElement.style.setProperty('--lh', String(lhOf(s).v));
    try { var _p=(s.fs||100)+'%'; document.querySelectorAll('.zval').forEach(function(e){ if(e.textContent!==_p) e.textContent=_p; }); } catch(e){}
  }
  /* تغيّر وضع النظام أثناء الاستخدام: بنتبع النظام لو المستخدم ما اختارش بنفسه */
  try {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
      if (nightChosen()) return;
      var s = settings(); s.night = !!e.matches; applySettings(s);
      document.querySelectorAll('[data-act="night"],[data-theme-toggle]').forEach(function (b) {
        b.classList.toggle('on', s.night); b.setAttribute('aria-pressed', s.night ? 'true' : 'false');
      });
    });
  } catch (e) { }
  function getJSON(url) {
    if (FILES[url]) return Promise.resolve(FILES[url]);
    if (LOADING[url]) return LOADING[url];
    LOADING[url] = fetch(url, { cache: 'default' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { FILES[url] = j; delete LOADING[url]; return j; })
      .catch(function (e) { delete LOADING[url]; throw e; });
    return LOADING[url];
  }
  function branchOf(id) {
    if (!IDX) return null;
    for (var i = 0; i < IDX.branches.length; i++) if (IDX.branches[i].id === id) return IDX.branches[i];
    return null;
  }
  function itemsOf(bid) {
    /* ٣١ ديسمبر ٢٠٢٦ (أمر أبونا): الترتيب زمني — بالسنة الأول وبعدها بحقل order.
       البنود اللي مالها سنة تفضل في الآخر بترتيبها القديم. */
    return (IDX.items || []).filter(function (x) { return x.branch === bid; })
      .sort(function (a, b) {
        var ya = (a.year != null ? a.year : 99999), yb = (b.year != null ? b.year : 99999);
        if (ya !== yb) return ya - yb;
        return (a.order || 0) - (b.order || 0);
      });
  }
  function itemOf(id) {
    var it = (IDX.items || []).filter(function (x) { return x.id === id; });
    return it[0] || null;
  }

  /* ---------------- الستارة العلوية (نفس تسبيح / عظات المناسبات / إصحاح) ---------------- */
  var I_BKAR = '<svg class="bkar" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>';
  var I_SUN = '<svg class="i-sun" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"></circle><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"></path></svg>';
  var I_MOON = '<svg class="i-moon" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"></path></svg>';

  function bar(title, sub, backHref) {
    return '<a class="bk hback" href="' + (backHref || '/') + '" aria-label="رجوع">' + I_BKAR + 'رجوع</a>' +
      '<header class="top">' +
      '<span class="bargrid-whl bawwhlrow" id="bawWheelRow" role="group" aria-label="ضبط الكتابة">' + (window.BAWWhl ? BAWWhl.html('fs', Math.round((settings().fs || 100) * 1.4)) : '') + '</span>' +
      '<button class="tbtn hthm" type="button" data-act="night" aria-label="تغيير الوضع">' + I_SUN + I_MOON + '</button>' +
      '<img class="bargrid-logo" src="icons/icon-192.png" alt="" width="26" height="26">' +
      '<h1>بدع وهرطقات</h1>' +
      '<p>العقيدة والبدع والهرطقات والرد الأرثوذكسي</p><span class="rule"></span>' +
      '</header>';
  }

  /* ---------------- home ---------------- */
  var OPENB = null, LASTITEM = null;
  function saveLast(b, i) { try { sessionStorage.setItem('bdLast', JSON.stringify({ b: b, i: i })); } catch (e) { } }
  function readLast() { try { return JSON.parse(sessionStorage.getItem('bdLast') || 'null'); } catch (e) { return null; } }
  function btnHtml(href, num, title, sub, id) {
    return '<a class="bd-btn' + (LASTITEM === id ? ' on' : '') + '" href="' + href + '" data-id="' + esc(id) + '">' +
      '<span class="bd-num">' + num + '</span>' +
      '<span class="bd-bt">' + esc(title) + '</span>' +
      (sub ? '<small>' + esc(sub) + '</small>' : '') + '</a>';
  }
  function branchPanel(bid) {
    var b = branchOf(bid);
    if (!b) return '';
    var h = '';
    if (b.mode === 'topical') {
      h += '<div class="bd-bgrid">';
      /* ٢١/١٢/٢٠٢٦ (أمر أبونا): الباب اللي عدد بنوده صفر مايتعرضش — العرض بس، مفيش محتوى بيتغيّر.
         الفلترة قبل الترقيم عشان أرقام الأبواب تفضل متسلسلة بلا فراغات. */
      topicsOf(bid).filter(function (t) {
        return (IDX.items || []).some(function (x) { return x.topic === t.id; });
      }).forEach(function (t, i) {
        var n = (IDX.items || []).filter(function (x) { return x.topic === t.id; }).length;
        h += btnHtml('#/t/' + t.id, i + 1, t.title, n + ' ' + pl(n,'عنصر','عنصران','عناصر','عنصرًا'), t.id);
      });
      h += '</div>';
    } else {
      var list = itemsOf(bid), cur = null, open = false;
      list.forEach(function (it, i) {
        var g = it.group || '';
        if (g !== cur) {
          if (open) h += '</div>';
          h += '<div class="bd-era-h">' + esc(g) + '</div><div class="bd-bgrid">';
          cur = g; open = true;
        }
        h += btnHtml('#/h/' + it.id, i + 1, it.short || it.title, it.era || '', it.id);
      });
      if (open) h += '</div>';
    }
    return h;
  }

  var INTRO = null, OPENI = null, GUIDE = null, OPENG = null;
  function md(x) {
    return esc(x).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  }

  var TIERS = { fathers: 'من الآباء', coptic: 'من كتّاب كنيستنا', other: 'من كنائس أخرى — للاستئناس', more: 'للاستزادة' };
  function tierChip(t) {
    var k = t && t.tier ? String(t.tier) : 'fathers';
    if (!TIERS[k]) return '';
    return '<span class="bd-tier bd-tier-' + k + '">' + TIERS[k] + '</span>';
  }
  function quoteCard(t) {
    var h = '<div class="bd-qcard"><div class="bd-qhead"><b>' + esc(t.k) + '</b>' +
      (t.ref ? '<span>' + esc(t.ref) + '</span>' : '') + '</div>';
    h += tierChip(t);
    if (t.quote) h += '<div class="bd-quote"><p>«' + esc(t.quote) + '»</p></div>';
    if (t.father) h += '<p class="bd-attr">' + esc(t.father) + (t.work ? ' · ' + esc(t.work) : '') + (t.range ? ' · ' + esc(t.range) : '') + '</p>';
    if (t.orig) h += '<details class="bd-orig"><summary>النص الأصلي كما نُشر</summary><p>' + esc(t.orig) + '</p></details>';
    if (t.src) h += '<p class="bd-src">المصدر: <a href="' + ea(t.src) + '" target="_blank" rel="noopener noreferrer">' + esc(t.srcName || t.src) + '</a></p>';
    return h + '</div>';
  }
  function introSection(s) {
    var h = '';
    (s.body || []).forEach(function (p) { h += '<p>' + md(p) + '</p>'; });
    if (s.table) {
      h += '<table class="bd-tbl"><thead><tr>';
      s.table[0].forEach(function (c) { h += '<th>' + esc(c) + '</th>'; });
      h += '</tr></thead><tbody>';
      s.table.slice(1).forEach(function (r) {
        h += '<tr>';
        r.forEach(function (c) { h += '<td>' + esc(c) + '</td>'; });
        h += '</tr>';
      });
      h += '</tbody></table>';
    }
    (s.verses || []).forEach(function (v) {
      h += '<div class="bd-v"><span class="vr">' + esc(v.k) + '</span><p>' +
        (v.lines || []).map(function (l) { return '<sup>' + esc(l.n) + '</sup>' + esc(l.t); }).join(' ') + '</p></div>';
    });
    (s.after || []).forEach(function (p) { h += '<p>' + md(p) + '</p>'; });
    (s.quotes || []).forEach(function (t) { h += quoteCard(t); });
    if (s.levels) {
      h += '<div class="bd-levels">';
      s.levels.forEach(function (l) { h += '<div class="bd-lvl"><b>' + esc(l.k) + '</b><span>' + esc(l.d) + '</span></div>'; });
      h += '</div>';
    }
    if (s.refs) {
      h += '<ul class="bd-reflist">';
      s.refs.forEach(function (r) {
        h += '<li><b>' + esc(r.k) + '</b> — ' + esc(r.d) +
          (r.src ? ' <a href="' + ea(r.src) + '" target="_blank" rel="noopener noreferrer">المصدر</a>' : '') + '</li>';
      });
      h += '</ul>';
    }
    return h;
  }
  function introView() {
    if (!INTRO) return '<div class="empty">جارٍ تحميل المقدمة… أعد المحاولة.</div>';
    var h = bar(INTRO.title, INTRO.sub || '', '#/');
    if (INTRO.lead) h += '<div class="bd-head"><p class="bd-lead" style="border:0;padding:0;margin:0">' + esc(INTRO.lead) + '</p></div>';
    h += '<div class="bd-bgrid" id="igrid">';
    (INTRO.sections || []).forEach(function (s, i) {
      h += '<button class="bd-btn" type="button" data-is="' + s.id + '">' +
        '<span class="bd-num">' + (i + 1) + '</span><span class="bd-bt">' + esc(s.k) + '</span></button>';
    });
    h += '</div>';
    h += '<div class="bd-bpanel" id="ipanel" hidden></div>';
    if (INTRO.closing) h += '<div class="bd-quote" style="margin-top:14px"><p>' + md(INTRO.closing) + '</p></div>';
    if (INTRO.note) h += '<p class="bd-small">' + esc(INTRO.note) + '</p>';
    return h;
  }
  function bindIntro() {
    var grid = document.getElementById('igrid'), panel = document.getElementById('ipanel');
    if (!grid || !panel || !INTRO) return;
    [].forEach.call(grid.querySelectorAll('.bd-btn'), function (btn) {
      btn.addEventListener('click', function () {
        var sid = btn.getAttribute('data-is');
        var willOpen = (OPENI !== sid);
        OPENI = willOpen ? sid : null;
        [].forEach.call(grid.querySelectorAll('.bd-btn'), function (x) {
          x.classList.toggle('on', x.getAttribute('data-is') === OPENI);
        });
        if (!OPENI) { panel.innerHTML = ''; panel.hidden = true; return; }
        var sec = (INTRO.sections || []).filter(function (s) { return s.id === OPENI; })[0];
        panel.innerHTML = sec ? '<div class="bd-isec"><h3>' + esc(sec.k) + '</h3>' + introSection(sec) + '</div>' : '';
        panel.hidden = false;
      });
    });
  }

  /* ---------------- guide: التصنيف والمصادر ---------------- */
  function guideEntryHtml(e) {
    var h = '<div class="bd-gcard">';
    h += '<div class="bd-gh"><b>' + esc(e.n + '. ' + e.name) + '</b>' +
      (e.era ? '<span>' + esc(e.era) + '</span>' : '') + '</div>';
    h += '<dl class="bd-gd">';
    if (e.founder) h += '<dt>المؤسس</dt><dd>' + esc(e.founder) + '</dd>';
    if (e.content) h += '<dt>المضمون</dt><dd>' + esc(e.content) + '</dd>';
    if (e.why) h += '<dt>سبب الرفض</dt><dd>' + esc(e.why) + '</dd>';
    if (e.src) h += '<dt>السند</dt><dd class="bd-gsrc">' + esc(e.src) + '</dd>';
    h += '</dl>';
    if (e.item) h += '<a class="bd-glink" href="#/h/' + esc(e.item) + '">الباب الكامل في التطبيق ›</a>';
    return h + '</div>';
  }
  var GSEC = null;
  function gGrid(list, attr, labelKey, subKey) {
    var h = '<div class="bd-bgrid bd-egrid">';
    list.forEach(function (e, i) {
      h += '<button class="bd-btn" type="button" ' + attr + '="' + i + '">' +
        '<span class="bd-num">' + (e.n || (i + 1)) + '</span>' +
        '<span class="bd-bt">' + esc(e[labelKey]) + '</span>' +
        (e[subKey] ? '<small>' + esc(e[subKey]) + '</small>' : '') + '</button>';
    });
    return h + '</div><div class="bd-ebox" id="ebox" hidden></div>';
  }
  function guideSection(s) {
    GSEC = s;
    var h = '';
    (s.body || []).forEach(function (p) { h += '<p>' + md(p) + '</p>'; });
    if (s.intro) h += '<p class="bd-gintro">' + esc(s.intro) + '</p>';
    if (s.warn) h += '<div class="bd-gwarn">' + esc(s.warn) + '</div>';
    if (s.entries) h += gGrid(s.entries, 'data-ei', 'name', 'era');
    if (s.table) {
      h += '<table class="bd-tbl"><thead><tr>';
      s.table[0].forEach(function (c) { h += '<th>' + esc(c) + '</th>'; });
      h += '</tr></thead><tbody>';
      s.table.slice(1).forEach(function (r) {
        h += '<tr>';
        r.forEach(function (c) { h += '<td>' + esc(c) + '</td>'; });
        h += '</tr>';
      });
      h += '</tbody></table>';
    }
    if (s.sources) h += gGrid(s.sources, 'data-si', 'k', '');
    if (s.refs) {
      h += '<ul class="bd-reflist">';
      s.refs.forEach(function (r) {
        h += '<li><b>' + esc(r.k) + '</b> — ' + esc(r.d) +
          (r.src ? ' <a href="' + ea(r.src) + '" target="_blank" rel="noopener noreferrer">المصدر</a>' : '') + '</li>';
      });
      h += '</ul>';
    }
    if (s.notes) h += gGrid(s.notes, 'data-ni', 'h', '');
    if (s.alerts) h += gGrid(s.alerts, 'data-ai', 'h', '');
    return h;
  }
  function gOpen(attr, idx, bodyHtml) {
    var box = document.getElementById('ebox');
    if (!box) return;
    var key = attr + idx;
    if (box.getAttribute('data-open') === key) {
      box.innerHTML = ''; box.hidden = true; box.setAttribute('data-open', '');
      return;
    }
    box.innerHTML = bodyHtml;
    box.hidden = false;
    box.setAttribute('data-open', key);
  }
  function gBindPanel() {
    var box = document.getElementById('gpanel');
    if (!box) return;
    box.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-ei],[data-si],[data-ni],[data-ai]') : null;
      if (!b || !GSEC) return;
      var i, html;
      if (b.hasAttribute('data-ei')) {
        i = +b.getAttribute('data-ei');
        html = guideEntryHtml(GSEC.entries[i]);
        gOpen('e', i, html);
      } else if (b.hasAttribute('data-si')) {
        i = +b.getAttribute('data-si');
        var r = GSEC.sources[i];
        html = '<div class="bd-gcard"><div class="bd-gh"><b>' + esc(r.k) + '</b></div>' +
          '<p>' + esc(r.d) + '</p>' +
          (r.src ? '<a class="bd-glink" href="' + ea(r.src) + '" target="_blank" rel="noopener noreferrer">المصدر المنشور ›</a>' : '') +
          '</div>';
        gOpen('s', i, html);
      } else if (b.hasAttribute('data-ni')) {
        i = +b.getAttribute('data-ni');
        var n = GSEC.notes[i];
        gOpen('n', i, '<div class="bd-gcard"><div class="bd-gh"><b>' + esc(n.h) + '</b></div><p>' + esc(n.p) + '</p></div>');
      } else {
        i = +b.getAttribute('data-ai');
        var a = GSEC.alerts[i];
        gOpen('a', i, '<div class="bd-gcard bd-gcard-warn"><div class="bd-gh"><b>' + esc(a.h) + '</b></div><p>' + esc(a.p) + '</p></div>');
      }
    });
  }
  function guideView() {
    if (!GUIDE) return '<div class="empty">جارٍ تحميل الدليل… أعد المحاولة.</div>';
    var h = bar(GUIDE.title, GUIDE.sub || '', '#/');
    if (GUIDE.lead) h += '<div class="bd-head"><p class="bd-lead" style="border:0;padding:0;margin:0">' + esc(GUIDE.lead) + '</p></div>';
    h += '<div class="bd-bgrid" id="ggrid">';
    (GUIDE.sections || []).forEach(function (s, i) {
      h += '<button class="bd-btn" type="button" data-gs="' + s.id + '">' +
        '<span class="bd-num">' + (i + 1) + '</span><span class="bd-bt">' + esc(s.k) + '</span></button>';
    });
    h += '</div>';
    h += '<div class="bd-bpanel" id="gpanel" hidden></div>';
    return h;
  }
  function bindGuide() {
    var grid = document.getElementById('ggrid'), panel = document.getElementById('gpanel');
    if (!grid || !panel || !GUIDE) return;
    [].forEach.call(grid.querySelectorAll('.bd-btn'), function (btn) {
      btn.addEventListener('click', function () {
        var sid = btn.getAttribute('data-gs');
        OPENG = (OPENG !== sid) ? sid : null;
        [].forEach.call(grid.querySelectorAll('.bd-btn'), function (x) {
          x.classList.toggle('on', x.getAttribute('data-gs') === OPENG);
        });
        if (!OPENG) { panel.innerHTML = ''; panel.hidden = true; return; }
        var sec = (GUIDE.sections || []).filter(function (s) { return s.id === OPENG; })[0];
        panel.innerHTML = sec ? '<div class="bd-isec"><h3>' + esc(sec.k) + '</h3>' + guideSection(sec) + '</div>' : '';
        panel.hidden = false;
        gBindPanel();
      });
    });
  }

  function homeView() {
    var h = bar('بدع وهرطقات', '', '/');
    /* أبونا ٢٤ ديسمبر: البكرة بقت في البار بس — مفيش نسخة تانية بره البار */
    h += '<div class="sbox" id="sbox">' +
      '<svg class="sic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>' +
      '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في العقيدة والبدع والهرطقات" aria-label="بحث">' +
      '<button class="sclr" type="button" id="sclr" aria-label="مسح البحث">×</button></div>';
    h += '<div id="sres"></div>';
    h += '<div class="bd-intros">';
    h += '<a class="bd-intro" href="#/intro"><span class="bd-ib"><b>مقدمة · البدعة والهرطقة والانشقاق</b>' +
      '<small>أساس التصنيف: الفرق بينهما، وكيف نفحص تعليمًا قبل أن نحكم</small></span><span class="bg-go">›</span></a>';
    h += '<a class="bd-intro bd-guidecard" href="#/guide"><span class="bd-ib"><b>دليل البدع والهرطقات</b>' +
      '<small>القائمتين · الحقول الأربعة · التصنيف · المصادر الآبائية · الملاحظات المنهجية</small></span><span class="bg-go">›</span></a>';
    h += '</div>';
    h += '<div class="bd-tabs" id="btabs">';
    (IDX.branches || []).forEach(function (b) {
      /* ٢١/١٢/٢٠٢٦: العدّاد يعكس اللي بيتعرض فعلًا — الأبواب اللي فيها بنود بس */
      var n = b.mode === 'topical' ? topicsOf(b.id).filter(function (t) {
        return (IDX.items || []).some(function (x) { return x.topic === t.id; });
      }).length : countItems(b.id);
      h += '<button class="bd-tab" type="button" data-b="' + b.id + '" aria-expanded="false">' +
        '<span>' + esc(b.title) + '</span>' +
        '<small>' + n + ' ' + (b.mode === 'topical' ? pl(n,'باب','بابان','أبواب','بابًا') : pl(n,'عنصر','عنصران','عناصر','عنصرًا')) + '</small></button>';
    });
    h += '</div>';
    h += '<div class="bd-bpanel" id="bpanel" hidden></div>';
    h += '<footer class="foot">بدع وهرطقات — إشراف <span class="credit-name">القس تاوضروس ويصا</span><br>' +
      'الآيات بنص فان دايك · شواهد الآباء بمراجعها ومصادرها · التطبيق يعمل بدون إنترنت</footer>';
    return h;
  }

  function bindTabs() {
    var tabs = document.getElementById('btabs'), panel = document.getElementById('bpanel');
    if (!tabs || !panel) return;
    [].forEach.call(tabs.querySelectorAll('.bd-tab'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-b');
        if (id === 'aqida' && window.AQTAB) { location.hash = '#/aq'; return; }
        var willOpen = (OPENB !== id);
        OPENB = willOpen ? id : null;
        [].forEach.call(tabs.querySelectorAll('.bd-tab'), function (x) {
          var on = x.getAttribute('data-b') === OPENB;
          x.classList.toggle('on', on);
          x.setAttribute('aria-expanded', on ? 'true' : 'false');
        });
        if (OPENB) { panel.innerHTML = branchPanel(OPENB); panel.hidden = false; }
        else { panel.innerHTML = ''; panel.hidden = true; }
      });
    });
    tabs.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('.bd-btn') : null;
      if (a) LASTITEM = a.getAttribute('data-id');
    });
    if (!OPENB) {
      var L = readLast();
      if (L && branchOf(L.b)) { OPENB = L.b; LASTITEM = L.i || null; }
    }
    if (OPENB) {
      var cur = tabs.querySelector('.bd-tab[data-b="' + OPENB + '"]');
      if (cur) {
        cur.classList.add('on');
        cur.setAttribute('aria-expanded', 'true');
        panel.innerHTML = branchPanel(OPENB);
        panel.hidden = false;
      } else { OPENB = null; }
    }
  }

  /* ---------------- branch index ---------------- */
  function topicOf(id) {
    var t = (IDX.topics || []).filter(function (x) { return x.id === id; });
    return t[0] || null;
  }
  /* صيغة العدد العربية الصحيحة: 1 مفرد · 2 مثنى · 3–10 جمع · 11+ مفرد منصوب */
  function pl(n, one, two, few, many) {
    n = Number(n) || 0;
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return few;
    return many;
  }
  function topicsOf(bid) {
    return (IDX.topics || []).filter(function (x) { return x.branch === bid; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }
  function countItems(bid) {
    return (IDX.items || []).filter(function (x) { return x.branch === bid; }).length;
  }
  function searchBox(ph) {
    return '<div class="sbox" id="sbox">' +
      '<svg class="sic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>' +
      '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="' + ea(ph) + '" aria-label="بحث">' +
      '<button class="sclr" type="button" id="sclr" aria-label="مسح البحث">×</button></div>' +
      '<div id="sres"></div>';
  }

  function topicView(tid) {
    var t = topicOf(tid);
    var list = (IDX.items || []).filter(function (x) { return x.topic === tid; })
      .sort(function (a, b2) { return (a.order || 0) - (b2.order || 0); });
    if (!t) {
      if (!list.length) {
        return '<div class="empty">الباب غير موجود.<br><button class="bd-x" type="button" onclick="location.hash=\'#/\'">ارجع للرئيسية</button></div>';
      }
      t = { id: tid, branch: list[0].branch || 'aqida', title: list[0].short || list[0].title, desc: '' };
    }
    var b = branchOf(t.branch) || {};
    OPENB = t.branch; LASTITEM = t.id; saveLast(t.branch, t.id);
    if (!list.length) {
      /* ٢١/١٢/٢٠٢٦ (أمر أبونا): الباب الفاضي مايتعرضش كصفحة فاضية — رسالة ورجوع للباب الأب */
      return bar(t.title, b.title || '', '#/') +
        '<div class="empty">الباب ده لسه فاضي — محتواه تحت الإعداد.<br>' +
        '<button class="bd-x" type="button" onclick="location.hash=\'#/b/' + (t.branch || 'aqida') + '\'">ارجع لـ' + esc(b.title || 'العقيدة') + '</button></div>';
    }
    var h = bar(t.title, b.title || '', '#/');
    if (t.desc) h += '<div class="bd-head"><p class="bd-lead" style="border:0;padding:0;margin:0">' + esc(t.desc) + '</p></div>';
    h += '<p class="sec-h">عناصر الباب</p>';
    h += '<div class="bd-bgrid">';
    list.forEach(function (it, i) {
      h += btnHtml('#/h/' + it.id, i + 1, it.short || it.title, it.era || '', it.id);
    });
    h += '</div>';
    return h;
  }

  /* ---------------- item page ---------------- */
  function itemHead(d) {
    var bx = d.head && d.head.boxes ? d.head.boxes : [];
    var h = '<div class="bd-head">';
    if (bx.length) {
      h += '<div class="bd-dates">';
      bx.slice(0, 2).forEach(function (x) {
        h += '<div class="bd-dt"><b>' + esc(x.k) + '</b><span>' + esc(x.v) + '</span></div>';
      });
      h += '</div>';
    }
    if (d.tags && d.tags.length) {
      h += '<div class="bd-tags">';
      d.tags.forEach(function (t) { h += '<span class="bd-pill">' + esc(t) + '</span>'; });
      h += '</div>';
    }
    if (d.head && d.head.summary) h += '<p class="bd-sum">' + esc(d.head.summary) + '</p>';
    if (d.lead) h += '<p class="bd-lead">' + esc(d.lead) + '</p>';
    return h + '</div>';
  }

  function tileHtml(si, ti, t) {
    var refs = '';
    if (t.ref) refs = '<span class="bd-refs"><span>' + esc(t.ref) + '</span></span>';
    return '<button class="bd-t" type="button" data-p="t" data-s="' + si + '" data-i="' + ti + '">' +
      '<span class="bd-k">' + esc(t.k) + '</span>' + refs + '</button>';
  }

  function sectionsHtml(d) {
    var h = '';
    (d.sections || []).forEach(function (sec, si) {
      var tiles = (sec.tiles || []).map(function (t, ti) { return tileHtml(si, ti, t); }).join('');
      var n = (sec.tiles || []).length;
      var cls = n === 1 ? ' bd-t1' : (n === 2 ? ' bd-t2' : '');
      h += '<section class="bd-sec">' +
        '<button class="bd-sech" type="button" data-p="sec" aria-expanded="true">' +
        '<span class="bd-sh">' + esc(sec.title) + '</span>' +
        '<span class="bd-sc">' + n + ' ' + pl(n,'عنصر','عنصران','عناصر','عنصرًا') + '</span>' +
        '<span class="bd-chev">▾</span></button>' +
        '<div class="bd-secb"><div class="bd-tiles' + cls + '">' + tiles + '</div>' +
        '<div class="bd-panel" hidden></div></div></section>';
    });
    return h;
  }

  function versesHtml(arr) {
    var h = '';
    (arr || []).forEach(function (v) {
      h += '<div class="bd-v"><span class="vr">' + esc(v.ref) + '</span><p>';
      if (v.lines && v.lines.length) {
        v.lines.forEach(function (l) {
          h += '<sup>' + esc(l.n) + '</sup>' + esc(l.t) + ' ';
        });
      } else {
        h += esc(v.text || '');
      }
      h += '</p></div>';
    });
    return h;
  }

  function panelHtml(t) {
    var h = '<div class="bd-phead"><b>' + esc(t.k) + '</b>' +
      (t.ref ? '<span>' + esc(t.ref) + '</span>' : '') +
      '<button class="bd-x" type="button" data-p="close" aria-label="إغلاق">✕</button></div>';
    (t.body || []).forEach(function (p) {
      if (typeof p === 'string' && p.charAt(0) === '#') h += '<p class="bd-sub">' + esc(p.slice(1).trim()) + '</p>';
      else h += '<p>' + esc(p) + '</p>';
    });
    if (t.verses) h += versesHtml(t.verses);
    if (t.father || t.tier) h += tierChip(t);
    if (t.quote) h += '<div class="bd-quote"><p>«' + esc(t.quote) + '»</p></div>';
    if (t.father) {
      h += '<p class="bd-attr">' + esc(t.father) +
        (t.work ? ' · ' + esc(t.work) : '') +
        (t.range ? ' · ' + esc(t.range) : '') + '</p>';
    }
    if (t.orig) h += '<details class="bd-orig"><summary>النص الأصلي كما نُشر</summary><p>' + esc(t.orig) + '</p></details>';
    if (t.src) h += '<p class="bd-src">المصدر: <a href="' + ea(t.src) + '" target="_blank" rel="noopener noreferrer">' + esc(t.srcName || t.src) + '</a></p>';
    if (t.note) h += '<p class="bd-small">' + esc(t.note) + '</p>';
    return h;
  }

  function capsHtml(d) {
    var med = (d.med || []).length, goal = d.goal ? 1 : 0, ser = d.sermon ? 1 : 0;
    var h = '<div class="bd-row">';
    h += '<button class="bd-rb" type="button" data-p="cap" data-cap="med">تأمل' + (med ? '<small>' + med + ' نقاط</small>' : '') + '</button>';
    h += '<button class="bd-rb" type="button" data-p="cap" data-cap="goal">الهدف' + (goal ? '<small>هدف عملي</small>' : '') + '</button>';
    h += '<button class="bd-rb" type="button" data-p="cap" data-cap="serm">العظة' + (ser ? '<small>عظة قصيرة</small>' : '') + '</button>';
    h += '</div>';
    var m = '';
    (d.med || []).forEach(function (p) {
      m += '<div class="bd-card"><h4>' + esc(p.h) + '</h4>';
      (p.p || []).forEach(function (x) { m += '<p>' + esc(x) + '</p>'; });
      m += '</div>';
    });
    h += '<div class="bd-box" data-box="med">' + m + '</div>';
    var g = '';
    if (d.goal) {
      g += '<div class="bd-card"><p class="bd-goal">' + esc(d.goal.text) + '</p>' +
        (d.goal.direction ? '<p class="bd-dir">' + esc(d.goal.direction) + '</p>' : '') + '</div>';
    }
    h += '<div class="bd-box" data-box="goal">' + g + '</div>';
    var s = '';
    if (d.sermon) {
      s += '<div class="bd-card"><h4>' + esc(d.sermon.title) + '</h4>' +
        (d.sermon.m ? '<p class="bd-line">' + esc(d.sermon.m) + '</p>' : '') + '</div>';
      (d.sermon.items || []).forEach(function (x) {
        s += '<div class="bd-card"><h4>' + esc(x.h) + '</h4>';
        (x.p || []).forEach(function (y) { s += '<p>' + esc(y) + '</p>'; });
        s += '</div>';
      });
    }
    h += '<div class="bd-box" data-box="serm">' + s + '</div>';
    return h;
  }

  function navHtml(d) {
    var list = itemsOf(d.branch);
    var pos = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === d.id) pos = i;
    var prev = pos > 0 ? list[pos - 1] : null;
    var next = pos > -1 && pos < list.length - 1 ? list[pos + 1] : null;
    var h = '<div class="bd-nav">';
    h += prev ? '<a href="' + qp + '#/h/' + prev.id + '"><span>السابق</span><b>' + esc(prev.short || prev.title) + '</b></a>' : '<a class="dis"><span>السابق</span><b>—</b></a>';
    var qp = chapterCtx() ? location.search : '';
    h += next ? '<a href="' + qp + '#/h/' + next.id + '"><span>التالي</span><b>' + esc(next.short || next.title) + '</b></a>' : '<a class="dis"><span>التالي</span><b>—</b></a>';
    return h + '</div>';
  }

  function chapterCtx() {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('from') !== 'chapter') return null;
      var b = q.get('b'), c = q.get('c');
      if (!b || !c) return null;
      return { b: b, c: c, search: location.search };
    } catch (e) { return null; }
  }
  function chapterBackHtml() {
    var ctx = chapterCtx();
    if (!ctx) return '';
    var href = '/chapter/#/b/' + encodeURIComponent(ctx.b) + '/' + encodeURIComponent(ctx.c);
    return '<a class="bd-chback" href="' + ea(href) + '">' +
      '<span class="ic">↩</span><span>رجوع لإصحاح</span>' +
      '<small>الإصحاح ' + esc(String(ctx.c)) + '</small></a>';
  }

  function itemView(id) {
    var it = itemOf(id);
    var b = it ? branchOf(it.branch) : null;
    if (it) { OPENB = it.branch; LASTITEM = it.id; saveLast(it.branch, it.id); }
    var h = bar(it ? (it.short || it.title) : '…', b ? b.title : '', '#/');
    h += chapterBackHtml();
    h += '<div class="bd" id="bd"><div class="loading">جارٍ تجهيز العنصر…</div></div>';
    ITEM_ID = id;
    return h;
  }

  function paintItem(d) {
    var box = document.getElementById('bd');
    if (!box) return;
    /* M5 · ٢٤ ديسمبر ٢٠٢٦: لافتة الموقف (العقيدة / البدع / الهرطقات / اختلافات وطائف)
       فوق العنوان. النص جاي من الفهرس نفسه (branch.title) — مفيش أي نص جديد. */
    var __br = branchOf(d.branch) || {};
    var __pos = __br.title ? '<p class="bd-pos">' + esc(__br.title) + (d.era ? ' <span class="bd-era">' + esc(d.era) + '</span>' : '') + '</p>' : '';
    box.innerHTML = __pos + '<h2 class="bd-title">' + esc(d.title) + '</h2>' + itemHead(d) + sectionsHtml(d) + capsHtml(d) + navHtml(d);
    box.dataset.id = d.id;
    var tt = document.querySelector('.appbar .tt b'), tti = document.querySelector('.appbar .tt i');
    if (tt) tt.textContent = d.short || d.title;
    if (tti) tti.textContent = (branchOf(d.branch) || {}).title || '';
    window.scrollTo(0, 0);
    try {
      var m = location.search.match(/[?&]open=(\d+)\.(\d+)/);
      if (m) setTimeout(function () { openTile(+m[1], +m[2]); }, 60);
    } catch (e) { }
  }

  /* ---------------- item interactions ---------------- */
  function openTile(si, ti) {
    var d = ITEM;
    if (!d) return;
    var sec = document.querySelectorAll('#bd .bd-sec')[si];
    if (!sec) return;
    var panel = sec.querySelector('.bd-panel');
    var t = (d.sections[si].tiles || [])[ti];
    if (!t || !panel) return;
    var cur = sec.querySelector('.bd-t.on');
    var tiles = sec.querySelectorAll('.bd-t');
    if (cur === tiles[ti] && !panel.hidden) { closeTile(sec); return; }
    if (cur) cur.classList.remove('on');
    if (tiles[ti]) tiles[ti].classList.add('on');
    panel.innerHTML = panelHtml(t);
    panel.hidden = false;
  }
  function closeTile(sec) {
    if (!sec) return;
    var panel = sec.querySelector('.bd-panel');
    if (panel) { panel.hidden = true; panel.innerHTML = ''; }
    var on = sec.querySelector('.bd-t.on');
    if (on) on.classList.remove('on');
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    var x = t.closest ? t.closest('#bd [data-p]') : null;
    if (!x) return;
    var act = x.getAttribute('data-p');
    var box = document.getElementById('bd');
    if (act === 'sec') {
      var sec = x.closest('.bd-sec');
      var open = x.getAttribute('aria-expanded') !== 'true';
      x.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (sec) sec.classList.toggle('closed', !open);
    } else if (act === 't') {
      e.preventDefault();
      openTile(+x.getAttribute('data-s'), +x.getAttribute('data-i'));
    } else if (act === 'close') {
      e.preventDefault();
      closeTile(x.closest('.bd-sec'));
    } else if (act === 'cap') {
      var cap = x.getAttribute('data-cap');
      var b = box.querySelector('.bd-box[data-box="' + cap + '"]');
      var on = x.getAttribute('aria-expanded') !== 'true';
      x.setAttribute('aria-expanded', on ? 'true' : 'false');
      x.classList.toggle('on', on);
      if (b) b.classList.toggle('open', on);
      if (on && b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });

  /* ---------------- tool buttons ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.getAttribute('data-act');
    var s = settings();
    if (act === 'fsm') { s.fs = Math.max(80, (s.fs || 100) - 10); setSettings(s); zvalSync(s.fs); }
    /* ٢٠٢٦-١٢-٢٠: الضغط على النسبة يرجّع ١٠٠٪ */
    else if (act === 'fsz') { s.fs = 100; setSettings(s); zvalSync(s.fs); }
    else if (act === 'fsp') { s.fs = Math.min(160, (s.fs || 100) + 10); setSettings(s); zvalSync(s.fs); }
    else if (act === 'night') {
      s.night = !s.night; setSettings(s);
      [].forEach.call(document.querySelectorAll('[data-act="night"]'), function (x) {
        if (!x.querySelector('svg')) x.textContent = s.night ? '☀' : '☾';
        x.classList.toggle('on', s.night);
      });
      var m = document.querySelector('meta[name="theme-color"]');
      if (m) m.setAttribute('content', s.night ? '#171310' : '#f5efe3');
    }
  });

  /* ---------------- search ---------------- */
  function norm(s) {
    return String(s || '').replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }
  function runSearch(q) {
    var box = document.getElementById('sres');
    if (!box) return;
    /* الفهرس لسه بيتحمّل؟ نستناه ونعيد البحث بدل ما نرجّع «لا نتيجة» غلط. */
    if (SEARCH === null && SEARCHP) { SEARCHP.then(function () { runSearch(q); }); return; }
    var s = norm(q).trim();
    if (!s) { box.innerHTML = ''; return; }
    var words = s.split(/\s+/).filter(Boolean);
    var hits = [];
    (SEARCH || []).forEach(function (r) {
      var hay = norm(r.text);
      var ok = true;
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) { ok = false; break; }
      if (ok) hits.push(r);
    });
    if (!hits.length) { box.innerHTML = '<p class="empty">لا نتيجة لهذا البحث.</p>'; return; }
    var h = '<div class="sres">';
    hits.slice(0, 40).forEach(function (r) {
      var b = branchOf(r.branch) || {};
      h += '<a class="hit" href="#/h/' + r.id + '"><b>' + esc(r.title) + '</b>' +
        '<span>' + esc(b.title || '') + ' · ' + esc(r.era || '') + '</span></a>';
    });
    h += '</div>';
    box.innerHTML = h;
  }
  function bindSearch() {
    var q = document.getElementById('q'), clr = document.getElementById('sclr');
    if (!q) return;
    /* ٣١ ديسمبر ٢٠٢٦: زر × المسح كان مخفي دايمًا لأن .sbox.has مكانش بيتضاف.
       دلوقتي بيظهر لما يكون فيه نص وبيرجع يختفي بعد المسح. */
    var sb = q.closest ? q.closest('.sbox') : null;
    var syncClear = function () { if (sb) sb.classList.toggle('has', !!String(q.value || '').trim()); };
    q.addEventListener('input', function () { syncClear(); runSearch(q.value); });
    if (clr) clr.addEventListener('click', function () { q.value = ''; syncClear(); runSearch(''); q.focus(); });
    syncClear();
  }

  /* ---------------- top button ---------------- */
  var topBtn = null;
  function ensureTop() {
    if (topBtn && document.body.contains(topBtn)) return;
    topBtn = document.createElement('button');
    topBtn.className = 'top-btn';
    topBtn.type = 'button';
    topBtn.setAttribute('aria-label', 'الرجوع لأعلى');
    topBtn.textContent = '↑';
    topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(topBtn);
  }
  window.addEventListener('scroll', function () {
    if (!topBtn) return;
    topBtn.classList.toggle('show', (window.pageYOffset || 0) > 600);
  }, { passive: true });

  /* ---------------- router ---------------- */
  function route() {
    var hash = location.hash.replace(/^#/, '');
    /* ١٩ ديسمبر ٢٠٢٦: تاب العقيدة شاشته الخاصة بنفس شكل الدفاعيات */
    if (window.AQTAB && window.AQTAB.take(location.hash)) { ITEM = null; window.scrollTo(0, 0); return; }
    /* D-02: من غير فهرس مفيش رسم — الحالة الظاهرة هي حالة الفشل نفسها */
    if (!IDX) return;
    if (window.AQTAB && window.AQTAB.clear) window.AQTAB.clear();
    var _p = hash.split('/').filter(Boolean);
    if (window.AQTAB && _p[0] === 'h' && _p[1] && IDX) {
      var _it = itemOf(_p[1]);
      if (_it && _it.branch === 'aqida') { location.replace('#/aq/h/' + encodeURIComponent(_p[1])); return; }
    }
    var parts = hash.split('/').filter(Boolean);
    var h = '';
    ITEM = null;
    window.scrollTo(0, 0);
    if (!parts.length) { h = homeView(); }
    else if (parts[0] === 'b') {
      if (branchOf(parts[1])) { OPENB = parts[1]; LASTITEM = null; saveLast(parts[1], null); }
      h = homeView();
      try { history.replaceState(null, '', location.pathname + location.search + '#/'); } catch (e) { }
    }
    else if (parts[0] === 't') {
      var tl = (IDX.items || []).filter(function (x) { return x.topic === parts[1]; });
      if (tl.length === 1) {
        parts = ['h', tl[0].id];
        try { history.replaceState(null, '', location.pathname + location.search + '#/h/' + tl[0].id); } catch (e) { }
        h = itemView(tl[0].id);
      } else { h = topicView(parts[1]); }
    }
    else if (parts[0] === 'intro') { h = introView(); }
    else if (parts[0] === 'guide') { h = guideView(); }
    else if (parts[0] === 'h') { h = itemView(parts[1]); }
    else { h = homeView(); }
    view.innerHTML = h;
    ensureTop();
    bindSearch();
    bindTabs();
    bindIntro();
    bindGuide();
    if (parts[0] === 'h') {
      var wantId = parts[1];
      /* B5: إعادة المحاولة تخصّ الطلب الفاشل وحده، والردود القديمة بعد التنقّل بتترمي */
      var loadItem = function () {
        getJSON('data/items/' + wantId + '.json').then(function (d) {
          if (location.hash.indexOf('/h/' + wantId) === -1) return;
          ITEM = d; paintItem(d);
        }).catch(function () {
          if (location.hash.indexOf('/h/' + wantId) === -1) return;
          /* B5: مسار #/aq/h/... بيرسم في .aqt-art مش #bd */
          var box = document.getElementById('bd') || document.querySelector('.aqt-art') || document.getElementById('view');
          if (!box) return;
          box.innerHTML = '<div class="empty bd-err">'
            + '<p class="bd-err-t">تعذّر تحميل الموضوع</p>'
            + '<div class="bd-err-btns">'
            + '<button type="button" class="bd-retry">إعادة المحاولة</button>'
            + '<a class="bd-err-idx" href="#/">العودة للفهرس</a>'
            + '</div></div>';
          var rb = box.querySelector('.bd-retry');
          if (rb) rb.onclick = function () {
            if (rb.disabled) return;
            rb.disabled = true; rb.textContent = 'جارٍ المحاولة…';
            loadItem();
          };
        });
      };
      loadItem();
    }
  }
  window.__bida3Rerender = function () { try { route(); } catch (e) { } };
  window.addEventListener('hashchange', route);

  /* ---------------- boot ---------------- */
  applySettings(settings());
  /* D-02 (٢٤ ديسمبر ٢٠٢٦): فشل تحميل بيانات التطبيق كان بيسيب الشاشة فاضية من غير
     أي طريق للإعادة غير إعادة تحميل الصفحة. بقى فيه حالة فشل واضحة بالعربي، وزر
     «إعادة المحاولة» بيعيد الطلب نفسه (مش reload)، وبيفضل ظاهر لو فشل تاني. */
  function dataErrBox() {
    /* رأس الصفحة بيفضل ظاهر عشان الشاشة تبان مقصودة مش مكسورة */
    return bar('بدع وهرطقات', '', '/') + '<div class="empty bd-err" role="alert">'
      + '<p class="bd-err-t">تعذّر تحميل البيانات</p>'
      + '<div class="bd-err-btns">'
      + '<button type="button" class="bd-retry">إعادة المحاولة</button>'
      + '</div></div>';
  }
  function wireDataRetry() {
    var rb = view.querySelector('.bd-retry');
    if (!rb) return;
    rb.onclick = function () {
      if (rb.disabled) return;
      rb.disabled = true;
      rb.textContent = 'جارٍ المحاولة…';
      var t = view.querySelector('.bd-err-t');
      if (t) t.textContent = 'جارٍ تحميل البيانات…';
      /* نفضّي الكاش عشان الطلب يروح للسيرفر من جديد — من غير إعادة تحميل الصفحة */
      Object.keys(FILES).forEach(function (k) { delete FILES[k]; });
      bootLoad(true);
    };
  }
  function bootLoad(again) {
    if (!again) view.innerHTML = bar('بدع وهرطقات', '', '/') + '<div class="empty" role="status">جارٍ تحميل البيانات…</div>';
    return getJSON('data/index.json').then(function (j) {
      IDX = j;
      return getJSON('data/intro.json').catch(function () { return null; });
    }).then(function (inr) {
      INTRO = inr;
      return getJSON('data/guide.json').catch(function () { return null; });
    }).then(function (gd) {
      GUIDE = gd;
      /* ٢٠/١٢/٢٠٢٦ (أداء): فهرس البحث (١٤١ ك) مكانش لازم يوقف الرسم الأول — كان بيأخّره ١.٤ ثانية.
         بقى بيتحمّل في الخلفية، وrunSearch بيستناه لو المستخدم سبقه. */
      SEARCHP = getJSON('data/search.json').then(function (s) { SEARCH = s || []; return SEARCH; })
        .catch(function () { SEARCH = []; return SEARCH; });
      route();
      return true;
    }).catch(function () {
      view.innerHTML = dataErrBox();
      wireDataRetry();
      return false;
    });
  }
  bootLoad();
})();

/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر) */
(function () {
  var SEL = '.bd-v p';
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
/* أبونا ٢٤ ديسمبر ٢٠٢٦: البكرة بدل أزرار + و− (بكرة مشتركة shared/ui/wheel.js) */
(function(){ if(!window.BAWWhl) return; var t=null;
  function run(){ if(t) return; t=setTimeout(function(){ t=null; BAWWhl.init(document, function(k,v){ if(window.__bawApply) window.__bawApply(k,v); }); }, 60); }
  try{ new MutationObserver(run).observe(document.body,{childList:true,subtree:true}); }catch(e){}
  run();
})();
})();
