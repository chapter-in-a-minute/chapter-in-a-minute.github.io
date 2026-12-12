(function () {
  'use strict';

  var K_SET = 'tasbe7.settings', K_RESUME = 'tasbe7.resume', K_MARKS = 'tasbe7.marks';
  var view = document.getElementById('view');
  var IDX = null, SEARCH = null;
  var pendingItem = null;
  var FILES = {}, LOADING = {};

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; }
  }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function settings() { return load(K_SET, { night: false, fs: 100 }); }
  function setSettings(s) { save(K_SET, s); applySettings(s); }
  function applySettings(s) {
    document.documentElement.setAttribute('data-theme', s.night ? 'night' : 'day');
    document.documentElement.style.setProperty('--fs', (s.fs || 100) + '%');
  }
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

  /* ---------------- marks ---------------- */
  function marks() { return load(K_MARKS, {}); }
  function isMarked(file, id) { return !!marks()[file + '/' + id]; }
  function toggleMark(file, id, title, sec) {
    var m = marks(), k = file + '/' + id;
    if (m[k]) delete m[k]; else m[k] = { t: title, s: sec, at: Date.now() };
    save(K_MARKS, m);
  }

  /* ---------------- resume ---------------- */
  function setResume(file, id, title, sub) {
    save(K_RESUME, { f: file, i: id, t: title, s: sub || '', at: Date.now() });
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
  function toolButtons(marked) {
    var s = settings();
    return '<div class="tools">' +
      '<button class="tbtn" data-act="fsm" aria-label="تصغير الخط">A−</button>' +
      '<button class="tbtn" data-act="fsp" aria-label="تكبير الخط">A+</button>' +
      '<button class="tbtn' + (s.night ? ' on' : '') + '" data-act="night" aria-label="الوضع الليلي">' + (s.night ? '☀' : '☾') + '</button>' +
      (marked != null ? '<button class="tbtn' + (marked ? ' on' : '') + '" data-act="mark" aria-label="علامة">★</button>' : '') +
      '</div>';
  }

  /* ---------------- views ---------------- */
  function homeView() {
    var h = '<header class="top">' +
      '<a class="ib home" href="/" aria-label="بيت أبويا">بيت أبويا</a>' +
      '<img src="icons/icon-192.png" alt="" width="76" height="76">' +
      '<h1>تسبيح</h1>' +
      '<p>الأجبية · التسبحة · البصخة</p><span class="rule"></span>' +
      '</header>' +
      '<div class="homebar">' + toolButtons(null) + '</div>';

    var r = getResume();
    if (r) {
      h += '<a class="resume" href="#/i/' + r.f + '/' + r.i + '">' +
        '<span class="rk">تابع من حيث توقفت</span>' +
        '<span class="rt">' + esc(r.t) + '</span>' +
        (r.s ? '<span class="rs">' + esc(r.s) + '</span>' : '') + '</a>';
    }

    h += '<div class="sbox"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في الأجبية والتسبحة والبصخة" aria-label="بحث"></div>';
    h += '<div id="sres"></div>';

    h += '<p class="sec-h">الأقسام</p><div class="tiles">';
    var ICON = { agpeya: 'icons/sec-agpeya.png', tasbeha: 'icons/sec-tasbeha.png', pascha: 'icons/sec-pascha.png' };
    IDX.sections.forEach(function (sec) {
      var n = 0, seen = {};
      (sec.groups || []).forEach(function (g) {
        (g.items || []).forEach(function (it) {
          var k = it.file + '/' + it.id;
          if (!seen[k]) { seen[k] = 1; n++; }
        });
      });
      h += '<a class="tile" href="#/s/' + sec.id + '">' +
        '<img src="' + (ICON[sec.id] || 'icons/icon-192.png') + '" alt="" width="56" height="56">' +
        '<span class="nm">' + esc(sec.title) + '</span>' +
        '<span class="cn">' + n + ' صفحة</span></a>';
    });
    h += '</div>';

    h += '<p class="sec-h" style="margin-top:20px">من بيت أبويا</p><div class="hubrow">' +
      '<a class="hcell" href="/chapter/"><img src="/icons/t-chapter.webp" alt=""><span>إصحاح X دقيقة</span></a>' +
      '<a class="hcell" href="/katamares/"><img src="/icons/t-taamolat.webp" alt=""><span>عظات يومية</span></a>' +
      '<a class="hcell" href="/saints/"><img src="/icons/characters.png" alt=""><span>كل القديسين</span></a>' +
      '<a class="hcell" href="/occasions/"><img src="/icons/t-occasions.webp" alt=""><span>عظات مناسبات</span></a>' +
      '<a class="hcell" href="/kapsulat/"><img src="/icons/1-t-kapsula.webp" alt=""><span>كبسولات روحية</span></a>' +
      '</div>';

    var mk = marks(), keys = Object.keys(mk);
    if (keys.length) {
      h += '<p class="sec-h" style="margin-top:20px">المحفوظات</p>';
      keys.sort(function (a, b) { return mk[b].at - mk[a].at; }).slice(0, 12).forEach(function (k) {
        var p = k.split('/'), f = p.slice(0, -1).join('/'), id = p[p.length - 1];
        h += '<a class="row" href="#/i/' + f + '/' + id + '"><span class="star">★</span><span class="tx"><b>' + esc(mk[k].t) + '</b></span></a>';
      });
    }

    h += '<footer class="foot">تسبيح — إشراف <span>القس تاوضروس ربيع ويصا</span><br>' +
      'النصوص من كتب الكنيسة القبطية الأرثوذكسية (موقع الأنبا تكلا هيمانوت) · <a href="#/about">عن التطبيق</a></footer>';
    return h;
  }

  function sectionView(secId) {
    var sec = sectionOf(secId);
    if (!sec) return '<div class="empty">القسم غير موجود.</div>';
    var h = bar(sec.title, sec.sub || '', '#/', toolButtons(null));
    (sec.groups || []).forEach(function (g) {
      if (g.title) h += '<div class="grp">' + esc(g.title) + ' <span class="cnt">' + g.items.length + '</span></div>';
      g.items.forEach(function (it) {
        var mk = isMarked(it.file, it.id);
        h += '<a class="row" href="#/i/' + it.file + '/' + it.id + '">' +
          '<span class="n">' + esc(it.sub || '') + '</span>' +
          '<span class="tx"><b>' + esc(it.title) + '</b></span>' +
          (mk ? '<span class="star">★</span>' : '') + '</a>';
      });
    });
    h += '<footer class="foot"><a href="#/">بيت التطبيق</a></footer>';
    return h;
  }

  function wrapLatin(raw) {
    var parts = String(raw).split(/([A-Za-z][A-Za-z0-9 ''’\-;:,.\/]*[A-Za-z0-9.;:])/);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i];
      if (!seg) continue;
      out += (i % 2 === 1) ? '<span class="lat" dir="ltr">' + esc(seg) + '</span>' : esc(seg);
    }
    return out;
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
          out += '<span class="srcwrap" dir="ltr"><a class="srclink" href="' + esc(href) + '">' + esc(href) + '</a></span>';
        } else {
          out += wrapLatin(seg);
        }
      }
      return out;
    }
    return wrapLatin(p);
  }
  function renderItem(item, meta) {
    var h = '';
    var secs = item.sections || [];
    if (secs.length > 5) {
      h += '<details class="toc"><summary>فهرس الصفحة (' + secs.length + ')</summary><div class="toclist">';
      secs.forEach(function (s, i) {
        if (!s.t) return;
        h += '<a href="#sec-' + i + '">' + esc(s.t) + '</a>';
      });
      h += '</div></details>';
    }
    secs.forEach(function (s, i) {
      if (s.t) h += '<h2 id="sec-' + i + '">' + esc(s.t) + '</h2>';
      (s.b || []).forEach(function (p) {
        var cls = /^[+٭]/.test(p) ? ' class="verse"' : '';
        h += '<p' + cls + '>' + renderPara(p) + '</p>';
      });
    });
    return h;
  }

  function itemView(file, itemId) {
    var secId = file.split('/')[0];
    var found = findItem(secId, itemId);
    var backHref = '#/s/' + secId;
    if (!found) return bar('…', '', backHref, '') + '<div class="empty">الصفحة غير موجودة.</div>';
    var item = found.item;
    var marked = isMarked(file, item.id);
    var h = bar(item.title, '', backHref, toolButtons(marked));
    h += '<div class="reading" id="reading"><div class="loading">بنجهّز النص…</div></div>';
    var prev = found.flat[found.index - 1], next = found.flat[found.index + 1];
    h += '<div class="pager">';
    h += prev ? '<a href="#/i/' + prev.it.file + '/' + prev.it.id + '"><span>السابق</span><b>' + esc(prev.it.title) + '</b></a>'
      : '<a class="dis"><span>السابق</span><b>—</b></a>';
    h += next ? '<a href="#/i/' + next.it.file + '/' + next.it.id + '"><span>التالي</span><b>' + esc(next.it.title) + '</b></a>'
      : '<a class="dis"><span>التالي</span><b>—</b></a>';
    h += '</div>';
    return h;
  }

  function aboutView() {
    var h = bar('عن التطبيق', 'تسبيح', '#/', '');
    h += '<div class="reading"><h2>إيه اللي جوه تسبيح</h2>' +
      '<p>الأجبية كاملة: باكر، الثالثة، السادسة، التاسعة، الغروب، النوم، نصف الليل، الستار — بكل الافتتاحيات والطلبات والمزامير والأناجيل والقطع.</p>' +
      '<p>التسبحة: الإبصلمودية السنوية كاملة (الهوسات واللبش، الثيؤطوكيات، الذكصولوجيات، أرباع الناقوس، الإبصاليات) والإبصلمودية الكيهكية.</p>' +
      '<p>البصخة: دلال أسبوع الآلام كامل من سبت لعازر إلى عيد القيامة — النبوات والعظات والبولس والأناجيل والطروحات.</p>' +
      '<h2>المصادر</h2>' +
      '<p>النصوص: موقع الأنبا تكلا هيمانوت (st-takla.org) — الأجبية، والإبصلمودية السنوية والكيهكية، ودلال أسبوع الآلام.</p>' +
      '<p>ترتيب التسبحة (عشية، نصف الليل، باكر): tasbeha.org — «The Arrangement of the Holy Psalmody»، وكتاب «تسبحة عشية» للقمص تادرس يعقوب على الأنبا تكلا.</p>' +
      '<p>اللي لسه بلا سند: القطع والتحليل الثابتة لكل ساعة من ساعات البصخة، ولم تُضَف.</p>' +
      '<h2>ملاحظة</h2>' +
      '<p>لو فيه طبعة تانية أو رواية مختلفة لصلاة معينة، بلّغني وأنا أضيفها كاختيار منفصل من غير ما أدمجها في النص الأصلي.</p>' +
      '<p>التطبيق بيشتغل بدون إنترنت بعد أول فتح.</p></div>';
    return h;
  }

  /* ---------------- router ---------------- */
  function route() {
    var hash = location.hash.replace(/^#/, '');
    var parts = hash.split('/').filter(Boolean);
    var h = '';
    window.scrollTo(0, 0);
    if (!parts.length) { h = homeView(); }
    else if (parts[0] === 's') { h = sectionView(parts[1]); }
    else if (parts[0] === 'i') {
      var itemId = parts[parts.length - 1];
      var file = parts.slice(1, -1).join('/');
      h = itemView(file, itemId);
      pendingItem = { file: file, id: itemId };
    } else if (parts[0] === 'about') { h = aboutView(); }
    else { h = '<div class="empty">الصفحة غير موجودة. <a href="#/">ارجع للبيت</a></div>'; }
    view.innerHTML = h;
    if (pendingItem) { var pi = pendingItem; pendingItem = null; loadItem(pi.file, pi.id); }
    afterRender(parts);
  }

  function afterRender(parts) {
    var q = document.getElementById('q');
    if (q) {
      q.addEventListener('input', function () { doSearch(q.value); });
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
  function loadItem(file, itemId) {
    var box = document.getElementById('reading');
    if (!box) return;
    getJSON(dataURL(file)).then(function (j) {
      var item = null;
      if (j.items) { for (var i = 0; i < j.items.length; i++) if (j.items[i].id === itemId) item = j.items[i]; }
      else if (j.id === itemId || !j.id) item = j;
      if (!item) throw new Error('missing');
      box.innerHTML = renderItem(item);
      var secId = file.split('/')[0];
      var sec = sectionOf(secId);
      var found = findItem(secId, itemId);
      setResume(file, itemId, item.title, sec ? sec.title : '');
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
        h += '<a class="hit" href="#/i/' + x.f + '/' + x.i + '"><b>' + esc(x.t) + '</b><span>' +
          esc((sec ? sec.title : '') + (x.g ? ' · ' + x.g : '')) + (sn ? '<br>' + esc(sn) : '') + '</span></a>';
      });
      h += '</div>';
      box.innerHTML = h;
    });
  }

  /* ---------------- global actions ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b) return;
    var act = b.getAttribute('data-act');
    var s = settings();
    if (act === 'fsp') { s.fs = Math.min(170, (s.fs || 100) + 10); setSettings(s); }
    else if (act === 'fsm') { s.fs = Math.max(80, (s.fs || 100) - 10); setSettings(s); }
    else if (act === 'night') { s.night = !s.night; setSettings(s); b.classList.toggle('on', s.night); b.textContent = s.night ? '☀' : '☾'; }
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
      route();
    }).catch(function () {
      view.innerHTML = '<div class="empty">التطبيق ما قدرش يفتح. افتحه من النت مرة واحدة.</div>';
    });
    window.addEventListener('hashchange', route);
  }

  boot();
})();
