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
  var IDX = null, SEARCH = null, ITEM = null, ITEM_ID = null;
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
  function settings() {
    var s = load(K_SET, null) || {};
    if (s.night == null) s.night = false;
    if (!s.fs) s.fs = 100;
    if (s.lh == null) s.lh = 1;
    return s;
  }
  function lhOf(s) { var k = (s && s.lh != null) ? s.lh : 1; return LH_LEVELS[k] || LH_LEVELS[1]; }
  function setSettings(s) { save(K_SET, s); applySettings(s); }
  function applySettings(s) {
    document.documentElement.setAttribute('data-theme', s.night ? 'night' : 'day');
    document.documentElement.style.setProperty('--fs', String(s.fs || 100));
    document.documentElement.style.setProperty('--lh', String(lhOf(s).v));
  }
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
    return (IDX.items || []).filter(function (x) { return x.branch === bid; })
      .sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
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
      '<button class="tbtn hthm" type="button" data-act="night" aria-label="الوضع الليلي">' + I_SUN + I_MOON + '</button>' +
      '<img src="icons/icon-192.png" alt="" width="84" height="84">' +
      '<h1>بدع وهرطقات</h1>' +
      '<p>العقيدة والبدع والهرطقات والرد الأرثوذكسي</p><span class="rule"></span>' +
      '</header>' +
      '<div class="homebar htools">' +
      '<button class="tbtn" data-act="fsm" aria-label="تصغير الخط">A−</button>' +
      '<button class="tbtn" data-act="fsp" aria-label="تكبير الخط">A+</button>' +
      '</div>';
  }

  /* ---------------- home ---------------- */
  var OPENB = null, LASTITEM = null;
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
      topicsOf(bid).forEach(function (t, i) {
        var n = (IDX.items || []).filter(function (x) { return x.topic === t.id; }).length;
        h += btnHtml('#/t/' + t.id, i + 1, t.title, n + (n === 1 ? ' عنصر' : ' عناصر'), t.id);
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

  function homeView() {
    var h = bar('بدع وهرطقات', '', '/');
    h += '<div class="sbox" id="sbox">' +
      '<svg class="sic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>' +
      '<input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في العقيدة والبدع والهرطقات" aria-label="بحث">' +
      '<button class="sclr" type="button" id="sclr" aria-label="مسح البحث">×</button></div>';
    h += '<div id="sres"></div>';
    h += '<div class="bd-tabs" id="btabs">';
    (IDX.branches || []).forEach(function (b) {
      var n = b.mode === 'topical' ? topicsOf(b.id).length : countItems(b.id);
      h += '<button class="bd-tab" type="button" data-b="' + b.id + '" aria-expanded="false">' +
        '<span>' + esc(b.title) + '</span>' +
        '<small>' + n + (b.mode === 'topical' ? ' أبواب' : ' عناصر') + '</small></button>';
    });
    h += '</div>';
    h += '<div class="bd-bpanel" id="bpanel" hidden></div>';
    h += '<footer class="foot">بدع وهرطقات — إشراف <span>القس تاوضروس ربيع ويصا</span><br>' +
      'الآيات بنص فان دايك · شواهد الآباء بمراجعها ومصادرها · التطبيق يعمل بدون إنترنت</footer>';
    return h;
  }

  function bindTabs() {
    var tabs = document.getElementById('btabs'), panel = document.getElementById('bpanel');
    if (!tabs || !panel) return;
    [].forEach.call(tabs.querySelectorAll('.bd-tab'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-b');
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

  function branchView(bid) {
    var b = branchOf(bid);
    if (!b) return '<div class="empty">الفرع غير موجود.</div>';
    var h = bar(b.title, b.sub || '', '#/');
    h += searchBox('ابحث في ' + b.title);
    if (b.mode === 'topical') {
      var tp = topicsOf(bid);
      h += '<p class="sec-h">أبواب ' + esc(b.title) + '</p>';
      h += '<div class="bd-home">';
      tp.forEach(function (t, i) {
        var n = (IDX.items || []).filter(function (x) { return x.topic === t.id; }).length;
        h += '<a class="bcard" href="#/t/' + t.id + '">' +
          '<span class="bg-badge">' + (i + 1) + '</span>' +
          '<span class="bg-tx"><b>' + esc(t.title) + '</b><span>' + esc(t.desc || '') + '</span>' +
          '<span class="bg-n">' + n + (n === 1 ? ' عنصر' : ' عناصر') + '</span></span>' +
          '<span class="bg-go">›</span></a>';
      });
      h += '</div>';
    } else {
      var list = itemsOf(bid);
      h += '<p class="sec-h">الفهرس الزمني — من عصر الرسل</p>';
      var cur = null;
      h += '<div class="bd-list">';
      list.forEach(function (it, i) {
        var g = it.group || '';
        if (g !== cur) {
          if (cur !== null) h += '</div>';
          h += '</div><div class="bd-era-h">' + esc(g) + '</div><div class="bd-list">';
          cur = g;
        }
        h += '<a class="bd-row" href="#/h/' + it.id + '">' +
          '<span class="n">' + (i + 1) + '</span>' +
          '<span class="tx"><b>' + esc(it.short || it.title) + '</b><span>' + esc(it.era || '') + '</span></span>' +
          '<span class="go">›</span></a>';
      });
      h += '</div>';
      h += '<div class="snote" style="margin-top:16px"><b>كل عنصر صفحة كاملة</b><span>التعريف، والتاريخ ومين قاله، والرد الأرثوذكسي، وآيات فان دايك، وشواهد الآباء بمراجعها، والمجامع، وتأمل والهدف والعظة.</span></div>';
    }
    h += '<footer class="foot"><a href="#/">الشاشة الأولى</a></footer>';
    return h;
  }

  /* ---------------- topic page (العقيدة) ---------------- */
  function topicView(tid) {
    var t = topicOf(tid);
    if (!t) return '<div class="empty">الباب غير موجود.</div>';
    var b = branchOf(t.branch) || {};
    var list = (IDX.items || []).filter(function (x) { return x.topic === tid; })
      .sort(function (a, b2) { return (a.order || 0) - (b2.order || 0); });
    var h = bar(t.title, b.title || '', '#/b/' + t.branch);
    if (t.desc) h += '<div class="bd-head"><p class="bd-lead" style="border:0;padding:0;margin:0">' + esc(t.desc) + '</p></div>';
    h += '<p class="sec-h">عناصر الباب</p>';
    h += '<div class="bd-list">';
    list.forEach(function (it, i) {
      h += '<a class="bd-row" href="#/h/' + it.id + '">' +
        '<span class="n">' + (i + 1) + '</span>' +
        '<span class="tx"><b>' + esc(it.short || it.title) + '</b><span>' + esc(it.era || '') + '</span></span>' +
        '<span class="go">›</span></a>';
    });
    h += '</div>';
    h += '<footer class="foot"><a href="#/b/' + t.branch + '">أبواب ' + esc(b.title || '') + '</a></footer>';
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
        '<span class="bd-sc">' + n + (n === 1 ? ' عنصر' : ' عناصر') + '</span>' +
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

  function noteHtml(d) {
    return '<div class="bd-note"><b>عن المحتوى</b>' +
      '<p>الآيات بنص ترجمة فان دايك بأرقامها. وشواهد الآباء منقولة بالنص من الطبعة المنشورة، وتحتها اسم الأب والعمل والموضع ورابط المصدر، ومعاها النص الأصلي اللي اترجم عنه.</p>' +
      '<p>' + esc(d.sourceNote || 'كل نص في التطبيق منسوب لصاحبه. اللي مش متأكدين منه مكتوب صريح إنه غير متحقق، أو مش موجود خالص.') + '</p>' +
      '<p>العنصر ده محفوظ على جهازك ويفتح بدون إنترنت.</p></div>';
  }

  function navHtml(d) {
    var list = itemsOf(d.branch);
    var pos = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === d.id) pos = i;
    var prev = pos > 0 ? list[pos - 1] : null;
    var next = pos > -1 && pos < list.length - 1 ? list[pos + 1] : null;
    var h = '<div class="bd-nav">';
    h += prev ? '<a href="#/h/' + prev.id + '"><span>السابق</span><b>' + esc(prev.short || prev.title) + '</b></a>' : '<a class="dis"><span>السابق</span><b>—</b></a>';
    h += next ? '<a href="#/h/' + next.id + '"><span>التالي</span><b>' + esc(next.short || next.title) + '</b></a>' : '<a class="dis"><span>التالي</span><b>—</b></a>';
    return h + '</div>';
  }

  function itemView(id) {
    var it = itemOf(id);
    var b = it ? branchOf(it.branch) : null;
    var h = bar(it ? (it.short || it.title) : '…', b ? b.title : '', it ? '#/b/' + it.branch : '#/');
    h += '<div class="bd" id="bd"><div class="loading">بنجهّز العنصر…</div></div>';
    ITEM_ID = id;
    return h;
  }

  function paintItem(d) {
    var box = document.getElementById('bd');
    if (!box) return;
    box.innerHTML = '<h2 class="bd-title">' + esc(d.title) + '</h2>' + itemHead(d) + sectionsHtml(d) + capsHtml(d) + noteHtml(d) + navHtml(d);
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
    if (act === 'fsm') { s.fs = Math.max(80, (s.fs || 100) - 10); setSettings(s); }
    else if (act === 'fsp') { s.fs = Math.min(160, (s.fs || 100) + 10); setSettings(s); }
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
    if (!hits.length) { box.innerHTML = '<p class="empty">مفيش نتيجة للبحث ده.</p>'; return; }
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
    q.addEventListener('input', function () { runSearch(q.value); });
    if (clr) clr.addEventListener('click', function () { q.value = ''; runSearch(''); q.focus(); });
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
    var parts = hash.split('/').filter(Boolean);
    var h = '';
    ITEM = null;
    window.scrollTo(0, 0);
    if (!parts.length) { h = homeView(); }
    else if (parts[0] === 'b') { h = branchView(parts[1]); }
    else if (parts[0] === 't') { h = topicView(parts[1]); }
    else if (parts[0] === 'h') { h = itemView(parts[1]); }
    else { h = homeView(); }
    view.innerHTML = h;
    ensureTop();
    bindSearch();
    bindTabs();
    if (parts[0] === 'h') {
      getJSON('data/items/' + parts[1] + '.json').then(function (d) {
        ITEM = d; paintItem(d);
      }).catch(function () {
        var box = document.getElementById('bd');
        if (box) box.innerHTML = '<div class="empty">تعذّر تحميل العنصر. جرّب تفتحه تاني.</div>';
      });
    }
  }
  window.__bida3Rerender = function () { try { route(); } catch (e) { } };
  window.addEventListener('hashchange', route);

  /* ---------------- boot ---------------- */
  applySettings(settings());
  getJSON('data/index.json').then(function (j) {
    IDX = j;
    return getJSON('data/search.json').catch(function () { return []; });
  }).then(function (s) {
    SEARCH = s || [];
    route();
  }).catch(function () {
    view.innerHTML = '<div class="empty">تعذّر تحميل فهرس التطبيق. تأكد من الاتصال بالإنترنت أول مرة.</div>';
  });
})();
