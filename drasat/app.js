(function () {
  'use strict';
  var DATA = window.DRASAT;
  var K_SET = 'drasat.v1.settings', K_DONE = 'drasat.v1.done', K_NOTES = 'drasat.v1.notes';

  /* ١٨ ديسمبر ٢٠٢٦: بعد reload التحديث، نرجّع موضع القراءة.
     بنستنى لحد ما المحتوى يترسم ويطوّل الصفحة (المحتوى بييجي من ملفات أجزاء). */
  (function () {
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { }
    var raw = null;
    try { raw = sessionStorage.getItem('drasat:swu.pos'); if (raw != null) sessionStorage.removeItem('drasat:swu.pos'); } catch (e) { }
    var y = parseFloat(raw);
    if (!(y > 0)) return;
    var t0 = Date.now(), stable = 0, last = -1;
    function step() {
      var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (max >= y - 2) {
        if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
        if (Math.abs(window.scrollY - last) <= 2) stable++; else stable = 0;
        last = window.scrollY;
        if (stable >= 3 && Math.abs(window.scrollY - y) <= 2) return;
      }
      if (Date.now() - t0 > 2600) { if (max >= y - 2) window.scrollTo(0, y); return; }
      requestAnimationFrame(step);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { requestAnimationFrame(step); }, { once: true });
    else requestAnimationFrame(step);
  })();

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; }
  }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function idOf(s, sec) { return s.id + '/' + sec.id; }
  function studyById(id) { for (var i = 0; i < DATA.studies.length; i++) if (DATA.studies[i].id === id) return DATA.studies[i]; return null; }
  function secById(s, id) { for (var i = 0; i < s.sections.length; i++) if (s.sections[i].id === id) return s.sections[i]; return null; }
  /* ---------------- lazy content ---------------- */
  var SEC = {}, CHUNKS = {}, LOADING = {}, prefetched = false;
  function chunksOf(s) { return (DATA.chunks && DATA.chunks[s.id]) || []; }
  function chunkFor(s, secId) {
    var cs = chunksOf(s);
    for (var i = 0; i < cs.length; i++) if (cs[i].secIds.indexOf(secId) > -1) return cs[i];
    return null;
  }
  function loadChunk(s, ch) {
    if (CHUNKS[ch.id]) return Promise.resolve();
    if (LOADING[ch.id]) return LOADING[ch.id];
    LOADING[ch.id] = fetch('content/' + s.id + '/' + ch.file, { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { (j.sections || []).forEach(function (x) { SEC[x.id] = x; }); CHUNKS[ch.id] = 1; delete LOADING[ch.id]; })
      .catch(function (e) { delete LOADING[ch.id]; throw e; });
    return LOADING[ch.id];
  }
  function ensureSection(s, secId) { var ch = chunkFor(s, secId); return ch ? loadChunk(s, ch) : Promise.reject(new Error('no chunk')); }
  function ensureStudy(s) { return Promise.all(chunksOf(s).map(function (ch) { return loadChunk(s, ch); })); }
  function allLoaded(s) { var cs = chunksOf(s); for (var i = 0; i < cs.length; i++) if (!CHUNKS[cs[i].id]) return false; return true; }
  var IDX = {}, IDX_LOADING = {};
  function normQ(t) {
    return String(t || '').replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '')
      .replace(/[«»"“”‹›()\[\]{}.,؛:!؟?\-–—\/\\|]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function decodePost(str) {
    var out = [], prev = 0;
    if (!str) return out;
    str.split('.').forEach(function (x) { var d = parseInt(x, 36) || 0; prev += d; out.push(prev); });
    return out;
  }
  function loadIndex(s) {
    if (IDX[s.id]) return Promise.resolve(IDX[s.id]);
    if (IDX_LOADING[s.id]) return IDX_LOADING[s.id];
    IDX_LOADING[s.id] = fetch('search/' + s.id + '.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { IDX[s.id] = j; delete IDX_LOADING[s.id]; return j; })
      .catch(function (e) { delete IDX_LOADING[s.id]; throw e; });
    return IDX_LOADING[s.id];
  }

  function loadingHTML(msg) {
    return '<div class="wrap"><div class="empty" style="padding:42px 12px;text-align:center">' + esc(msg || 'بنجهّز القسم…') + '</div></div>';
  }
  function prefetchAll() {
    var list = [];
    DATA.studies.forEach(function (s) { chunksOf(s).forEach(function (ch) { list.push([s, ch]); }); });
    var i = 0;
    (function next() {
      if (i >= list.length) return;
      var it = list[i++];
      var url = 'content/' + it[0].id + '/' + it[1].file;
      fetch(url, { cache: 'force-cache' }).catch(function () { }).then(function () { setTimeout(next, 1200); });
    })();
  }

  function fmtDate(ts) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(ts));
    } catch (e) { return new Date(ts).toLocaleString(); }
  }

  function pl(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    var m = n % 100;
    if (m >= 3 && m <= 10) return n + ' ' + few;
    return n + ' ' + many;
  }

  /* ---------------- settings ---------------- */
  var BASE = window.innerWidth >= 820 ? 25 : 23;
  var st = load(K_SET, null) || {};
  if (typeof st.fs !== 'number' || !isFinite(st.fs)) st.fs = BASE;
  if (typeof st.lh !== 'number' || !isFinite(st.lh)) st.lh = 1.7;
  if (typeof st.night !== 'boolean') st.night = false;
  function applySettings() {
    document.documentElement.style.setProperty('--fs', st.fs + 'px');
    /* v7 بياخد التكبير من --fsn ومن localStorage['v7.fs'] — النسبة المئوية مش البكسل،
       من غير السطرين دول A+ بيحرّك اللافتة بس ونص القراءة بيفضل زي ما هو */
    var fsPct = Math.round(st.fs / BASE * 100);
    document.documentElement.style.setProperty('--fsn', String(fsPct));
    try { localStorage.setItem('v7.fs', String(fsPct)); } catch (e) { }
    document.documentElement.style.setProperty('--lh', String(st.lh));
    /* ١٧ ديسمبر ٢٠٢٦: لو ما فيش اختيار متخزّن، نقرا إعداد النظام */
    try{if(JSON.parse(localStorage.getItem('drasat.v1.settings')||'{}').night==null) st.night=!!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches);}catch(e){}
    document.documentElement.setAttribute('data-theme', st.night ? 'night' : 'day');
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', st.night ? '#151210' : '#f6efe0');
    var nb = document.getElementById('btnNight');             // الأيقونة بتشاور على الوضع اللي هتنتقل له
    if (nb) nb.textContent = st.night ? '☀' : '☾';
    var p = document.getElementById('fsPct');
    if (p) p.textContent = Math.round(st.fs / BASE * 100) + '%';
  }
  function setFs(v) { st.fs = Math.max(16, Math.min(34, v)); save(K_SET, st); applySettings(); }
  function setLh(v) { st.lh = Math.max(1.35, Math.min(2.3, Math.round(v * 100) / 100)); save(K_SET, st); applySettings(); }

  /* ---------------- storage ---------------- */
  var DONE = load(K_DONE, {}) || {};
  var NOTES = load(K_NOTES, {}) || {};
  function isDone(k) { return !!DONE[k]; }
  function setDone(k, on) { if (on) DONE[k] = Date.now(); else delete DONE[k]; save(K_DONE, DONE); }
  function notesOf(k) { return NOTES[k] || []; }
  function addNote(k, part, text) {
    var n = { id: 'n' + Date.now() + Math.floor(Math.random() * 1000), ts: Date.now(), part: part || '', text: text };
    if (!NOTES[k]) NOTES[k] = [];
    NOTES[k].unshift(n); save(K_NOTES, NOTES); return n;
  }
  function delNote(k, id) {
    if (!NOTES[k]) return;
    NOTES[k] = NOTES[k].filter(function (n) { return n.id !== id; });
    if (!NOTES[k].length) delete NOTES[k];
    save(K_NOTES, NOTES);
  }
  function studyStats(s) {
    var done = 0, notes = 0;
    s.sections.forEach(function (sec) {
      var k = idOf(s, sec);
      if (isDone(k)) done++;
      notes += notesOf(k).length;
    });
    return { done: done, notes: notes, total: s.sections.length };
  }

  /* ---------------- router ---------------- */
  var view = document.getElementById('view');
  var pushed = 0;
  function curHash() { return location.hash.replace(/^#/, ''); }
  function nav(route, replace) {
    if (curHash() === route) { render(); return; }
    if (replace) location.replace('#' + route);
    else { pushed++; location.hash = route; }
  }
  function back() {
    if (pushed > 0) { pushed--; history.back(); }
    else if (!curHash() || curHash() === '/') { location.href = '/'; }   /* في الرئيسية: رجوع لبيت أبويا */
    else nav('/', true);
  }
  window.addEventListener('hashchange', render);

  function setHeader(kicker, title) {
    var k = document.getElementById('barKicker'), t = document.getElementById('barTitle');
    if (k) k.textContent = kicker;
    if (t) t.textContent = title;
  }

  /* ---------------- blocks ---------------- */
  var QUOTE = { q: 1, qe: 1, cite: 1, src: 1 };
  var QINNER = { q: 1, qe: 1, cite: 1, src: 1, url: 1, v: 1 };
  function wrap2(t, per) {
    t = String(t || '');
    if (t.length <= per) return [t];
    var mid = Math.floor(t.length / 2), best = -1;
    for (var i = 0; i < t.length; i++) if (t.charAt(i) === ' ') { if (best < 0 || Math.abs(i - mid) < Math.abs(best - mid)) best = i; }
    if (best < 0) return [t];
    return [t.slice(0, best), t.slice(best + 1)];
  }
  /* Ranges (١-٣) keep the accepted LTR look. Chapter:verse refs (مت ١٤: ٣٠) must stay
     plain so the chapter sits on the right, first in Arabic reading order. */
  var RX_RANGE = /([\u0660-\u0669\u06F0-\u06F9\d]+)([ \u00a0]*[\-\u2013\u2014][ \u00a0]*)([\u0660-\u0669\u06F0-\u06F9\d]+)/g;
  var RX_REF = /([\u0660-\u0669\u06F0-\u06F9\d]+)([ \u00a0]*:[ \u00a0]*)([\u0660-\u0669\u06F0-\u06F9\d]+)/g;
  function bidiTxt(x) {
    return esc(x)
      .replace(RX_REF, function (m, a, b, c) {
        return '<span class="rfx"><span class="rn">' + a + '</span>' + b + '<span class="rn">' + c + '</span></span>';
      })
      .replace(RX_RANGE, function (m, a, b, c) { return '<span class="rng">' + a + b + c + '</span>'; });
  }
  /* ---------------- tables: build, fit, cell panel, full screen ----------------
     Same build and behaviour as the tables in «الجزء الرابع»: a framed card with
     its own bar, the table scrolls inside that frame (never the page), the head
     stays put in full screen, and every text cell opens a panel holding the whole
     cell, so a narrow column can never hide a word. */
  function tableHTML(head, rows) {
    var cols = head.length, i, j;
    for (i = 0; i < rows.length; i++) if (rows[i].length > cols) cols = rows[i].length;
    var h = '<colgroup>';
    for (j = 0; j < cols; j++) h += '<col>';
    h += '</colgroup><thead><tr>';
    for (j = 0; j < cols; j++) h += '<th>' + esc(head[j] || '') + '</th>';
    h += '</tr></thead><tbody>';
    for (i = 0; i < rows.length; i++) {
      h += '<tr>';
      for (j = 0; j < rows[i].length; j++) {
        var cell = rows[i][j] || '';
        if (j === 0) { h += '<th scope="row">' + bidiTxt(cell) + '</th>'; continue; }
        h += '<td tabindex="0" role="button" data-c="' + esc(head[j] || '') +
          '" data-r="' + esc(rows[i][0] || '') + '">' + bidiTxt(cell) + '</td>';
      }
      h += '</tr>';
    }
    return h + '</tbody>';
  }
  function tblHTML(b) {
    var head = b[2] || [], rows = b[3] || [];
    var cap = (b[1] && String(b[1]).trim()) ? esc(b[1]) : 'الجدول';
    return '<div class="tblwrap">' +
      '<div class="tblbar"><span class="tblfs-ttl">' + cap + '</span>' +
      '<button class="tblfs" type="button" aria-label="عرض الجدول على الشاشة">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>' +
      '<span>عرض على الشاشة</span></button></div>' +
      '<div class="tblscroll"><table class="tbl">' + tableHTML(head, rows) + '</table></div></div>';
  }
  var _mc = null;
  function measW(txt, font) {
    if (!_mc) _mc = document.createElement('canvas').getContext('2d');
    _mc.font = font;
    return _mc.measureText(txt).width;
  }
  /* Column widths: each column's floor is its longest word + padding (so no word
     is ever split), and the space left over is shared by how much text each
     column holds. Row height then follows the tallest cell on its own. */
  function fitTables() {
    var v = document.getElementById('view');
    if (!v) return;
    var wraps = v.querySelectorAll('.tblwrap');
    for (var k = 0; k < wraps.length; k++) {
      var wrap = wraps[k], tbl = wrap.querySelector('table.tbl');
      if (!tbl) continue;
      var cw = (wrap.querySelector('.tblscroll') || wrap).clientWidth - 2;
      if (!cw || cw < 60) continue;
      var trs = tbl.querySelectorAll('tr');
      if (!trs.length) continue;
      var cols = 0, i, j;
      for (i = 0; i < trs.length; i++) if (trs[i].children.length > cols) cols = trs[i].children.length;
      var colsEl = tbl.querySelectorAll('colgroup col');
      if (colsEl.length !== cols) continue;
      var bodyCell = tbl.querySelector('tbody td') || trs[0].children[0];
      var cs = window.getComputedStyle(bodyCell);
      var font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      var pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 2;
      var vol = [], flo = [];
      for (j = 0; j < cols; j++) { vol[j] = 0; flo[j] = 34; }
      for (i = 0; i < trs.length; i++) {
        var cells = trs[i].children;
        for (j = 0; j < cells.length; j++) {
          var txt = (cells[j].textContent || '').replace(/\s+/g, ' ').trim();
          if (!txt) continue;
          vol[j] += Math.pow(Math.max(6, txt.length), 0.75);
          var ws = txt.split(' '), mw = 0, ww;
          for (var q = 0; q < ws.length; q++) {
            ww = measW(ws[q], font);
            if (ww > mw) mw = ww;
          }
          if (mw + pad > flo[j]) flo[j] = Math.min(mw + pad, cw * (cols === 2 ? 0.4 : 0.3));
        }
      }
      var sv = 0, sf = 0;
      for (j = 0; j < cols; j++) { sv += vol[j]; sf += flo[j]; }
      if (!sv) continue;
      var px = [];
      /* if the columns cannot be squeezed without cutting words, let the table
         scroll sideways inside its frame instead of clipping the text */
      if (sf > cw * 1.15) tbl.style.minWidth = Math.ceil(sf) + 'px';
      else tbl.style.minWidth = '';
      if (sf >= cw) {
        for (j = 0; j < cols; j++) px[j] = flo[j] / sf * cw;
      } else {
        var rem = cw - sf;
        for (j = 0; j < cols; j++) px[j] = flo[j] + rem * (vol[j] / sv);
      }
      /* on 3+ column tables no text column may swallow the others */
      if (cols >= 3) {
        var capPx = cw * 0.4;
        for (var pass = 0; pass < 3; pass++) {
          var over = 0, under = 0;
          for (j = 0; j < cols; j++) {
            if (px[j] > capPx + 0.5) { over += px[j] - capPx; px[j] = capPx; }
            else under += px[j];
          }
          if (over < 0.5 || under <= 0) break;
          for (j = 0; j < cols; j++) if (px[j] <= capPx + 0.5) px[j] += over * (px[j] / under);
        }
      }
      /* columns that both carry a lot of text get the same width */
      var maxVol = 0;
      for (j = 0; j < cols; j++) if (vol[j] > maxVol) maxVol = vol[j];
      var heavy = [], q2;
      for (j = 0; j < cols; j++) if (maxVol > 0 && vol[j] >= maxVol * 0.55) heavy.push(j);
      if (heavy.length >= 2) {
        var hs = 0, ok = 1;
        for (q2 = 0; q2 < heavy.length; q2++) hs += px[heavy[q2]];
        var each = hs / heavy.length;
        for (q2 = 0; q2 < heavy.length; q2++) if (each < flo[heavy[q2]] - 0.5) ok = 0;
        if (ok) for (q2 = 0; q2 < heavy.length; q2++) px[heavy[q2]] = each;
      }
      var tot2 = 0;
      for (j = 0; j < cols; j++) tot2 += px[j];
      if (tot2 > 0) for (j = 0; j < cols; j++) px[j] = px[j] * cw / tot2;
      for (j = 0; j < cols; j++) colsEl[j].style.width = (px[j] / cw * 100).toFixed(2) + '%';
    }
    if (document.fonts && document.fonts.ready && !fitTables._w) {
      fitTables._w = 1;
      document.fonts.ready.then(function () { fitTables(); });
    }
  }

  /* ---------------- tables: cell panel + full screen ---------------- */
  var SHEET = null;
  function sheet() {
    if (SHEET) return SHEET;
    SHEET = document.createElement('div');
    SHEET.className = 'cellov';
    SHEET.hidden = true;
    SHEET.innerHTML = '<div class="cellcard" role="dialog" aria-modal="true">' +
      '<div class="celltop"><span class="cellcol"></span><span class="cellrow"></span></div>' +
      '<div class="cellbody"></div>' +
      '<div class="cellfoot"><button class="cellclose" type="button">إغلاق</button></div></div>';
    SHEET.addEventListener('click', function (e) {
      if (e.target === SHEET || (e.target.closest && e.target.closest('.cellclose'))) closeSheet();
    });
    document.body.appendChild(SHEET);
    return SHEET;
  }
  function closeSheet() {
    if (!SHEET || SHEET.hidden) return;
    SHEET.hidden = true;
    document.body.classList.remove('cell-open');
  }
  function openCell(td) {
    var s = sheet();
    s.querySelector('.cellcol').textContent = td.getAttribute('data-c') || '';
    s.querySelector('.cellrow').textContent = td.getAttribute('data-r') || '';
    var bd = s.querySelector('.cellbody');
    bd.innerHTML = td.innerHTML;
    s.hidden = false;
    bd.scrollTop = 0;
    bd.classList.remove('scroll');
    if (bd.scrollHeight > bd.clientHeight + 8) bd.classList.add('scroll');
    document.body.classList.add('cell-open');
    s.querySelector('.cellclose').focus();
  }
  function closeFs() {
    var f = document.querySelector('.tblwrap.fs');
    if (!f) return;
    f.classList.remove('fs');
    var b = f.querySelector('.tblfs');
    if (b) b.querySelector('span').textContent = 'عرض على الشاشة';
    document.body.classList.remove('tblfs-open');
    window.scrollTo(0, f.getBoundingClientRect().top + window.pageYOffset - 120);
    fitTables();
  }
  function wireTables() {
    var v = document.getElementById('view');
    if (!v || v._tblWired) return;
    v._tblWired = 1;
    v.addEventListener('click', function (e) {
      var fsb = e.target.closest ? e.target.closest('.tblfs') : null;
      if (fsb) {
        var w = fsb.closest('.tblwrap'), on = w.classList.contains('fs');
        if (on) { closeFs(); return; }
        w.classList.add('fs');
        fsb.querySelector('span').textContent = 'إغلاق';
        document.body.classList.add('tblfs-open');
        fitTables();
        return;
      }
      var td = e.target.closest ? e.target.closest('.tbl td[data-c]') : null;
      if (td) { openCell(td); return; }
    });
    v.addEventListener('keydown', function (e) {
      var td = e.target.closest ? e.target.closest('.tbl td[data-c]') : null;
      if (!td) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCell(td); }
    });
    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (SHEET && !SHEET.hidden) { closeSheet(); return; }
      closeFs();
    });
    window.addEventListener('hashchange', function () {
      closeSheet();
      var f = document.querySelector('.tblwrap.fs');
      if (f) { f.classList.remove('fs'); document.body.classList.remove('tblfs-open'); }
    });
    window.addEventListener('resize', function () { fitTables(); });
    window.addEventListener('orientationchange', function () { setTimeout(fitTables, 240); });
  }

  function blockHTML(b, firstAdded) {
    var t = b[0], add = (t === 'table' || t === 'mind' || t === 'ul') ? (b[b.length - 1] === 1) : (b.length === 3 && b[2] === 1);
    var h = '';
    if (add && firstAdded) h += '<span class="addtag">إضافة</span>';
    switch (t) {
      case 'p': h += '<p>' + bidiTxt(b[1]) + '</p>'; break;
      case 'li': h += '<div class="li"><i>◆</i><span>' + bidiTxt(b[1]) + '</span></div>'; break;
      case 'h4': h += '<h3 class="b-h4">' + bidiTxt(b[1]) + '</h3>'; break;
      case 'kv': h += '<div class="kv"><div class="kv-k">' + bidiTxt(b[1]) + '</div><div class="kv-x">' + bidiTxt(b[2]) + '</div></div>'; break;
      case 'note': h += '<div class="note"><div class="note-k">' + bidiTxt(b[1]) + '</div><div>' + bidiTxt(b[2]) + '</div></div>'; break;
      case 'key': h += '<div class="keyverse"><span>الآية المفتاحية</span>' + bidiTxt(b[1]) + '</div>'; break;
      case 'url': h += '<a class="srclink" href="' + esc(b[1]) + '" target="_blank" rel="noopener noreferrer">' + esc((b.length === 3 && b[2] !== 1) ? b[2] : 'المصدر') + '</a>'; break;
      case 'ltr': h += '<p class="ltr" dir="ltr">' + esc(b[1]) + '</p>'; break;
      case 'label': h += '<div class="blabel">' + esc(b[1]) + '</div>'; break;
      case 'table': h += tblHTML(b); break;
      case 'ul':
        h += '<div class="tcap">' + esc(b[1]) + '</div><ul class="plainlist">' +
          (b[2] || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
        break;
      case 'mind': {
        var mt = b[1], mn = b[2] || [];
        var e = esc;
        // ---- mobile: trunk on the right, branches off it ----
        var mw = 340, mPad = 10, mRH = 46, mCH = 42, mGap = 12, mRow = 54;
        var mH = mPad + mRH + mGap + mn.length * mRow + mPad;
        var spine = mw - 14;
        var m = '<svg class="mind mind-m" viewBox="0 0 ' + mw + ' ' + mH + '" role="img" aria-label="' + e(mt) + '">';
        m += '<rect x="' + mPad + '" y="' + mPad + '" width="' + (mw - 2 * mPad) + '" height="' + mRH + '" rx="10" class="m-root"/>';
        m += '<text x="' + (mw / 2) + '" y="' + (mPad + mRH / 2 + 6) + '" text-anchor="middle" class="m-roottx">' + e(mt) + '</text>';
        var mTop = mPad + mRH, mLast = mTop;
        mn.forEach(function (n, i) {
          var y = mTop + mGap + i * mRow, cy = y + mCH / 2;
          m += '<path d="M' + spine + ',' + mTop + ' V' + cy + ' H' + (mw - mPad - 26) + '" class="m-link"/>';
          var ml = wrap2(n, 30), mx = mPad + (mw - 2 * mPad - 26) / 2;
          m += '<rect x="' + mPad + '" y="' + y + '" width="' + (mw - 2 * mPad - 26) + '" height="' + mCH + '" rx="9" class="m-node"/>';
          m += '<text x="' + mx + '" y="' + (cy + (ml.length > 1 ? -4 : 6)) + '" text-anchor="middle" class="m-tx">' + e(ml[0]) + (ml[1] ? '<tspan x="' + mx + '" dy="17">' + e(ml[1]) + '</tspan>' : '') + '</text>';
          mLast = cy;
        });
        m += '<line x1="' + spine + '" y1="' + mTop + '" x2="' + spine + '" y2="' + mLast + '" class="m-link"/>';
        m += '</svg>';
        // ---- desktop: centre with two columns ----
        var dw = 720, dRH = 64, dCH = 44, dRow = 70, dCW = 214;
        var half = Math.ceil(mn.length / 2);
        var dH = Math.max(300, half * dRow + 60), dcy = dH / 2;
        var cx1 = dw / 2 - 110, cx2 = dw / 2 + 110;
        var d = '<svg class="mind mind-d" viewBox="0 0 ' + dw + ' ' + dH + '" role="img" aria-label="' + e(mt) + '">';
        var rows = [];
        for (var r = 0; r < half; r++) rows.push(dcy + (r - (half - 1) / 2) * dRow);
        mn.forEach(function (n, i) {
          var right = i < half, k = right ? i : i - half;
          var y = rows[k], x = right ? (dw - 10 - dCW) : 10;
          var x0 = right ? cx2 : cx1, x1 = right ? x : (x + dCW);
          var c1 = x0 + (right ? 14 : -14), c2 = x1 + (right ? -14 : 14);
          d += '<path d="M' + x0 + ',' + dcy + ' C' + c1 + ',' + dcy + ' ' + c2 + ',' + y + ' ' + x1 + ',' + y + '" class="m-link"/>';
          d += '<rect x="' + x + '" y="' + (y - dCH / 2) + '" width="' + dCW + '" height="' + dCH + '" rx="9" class="m-node"/>';
          var dl = wrap2(n, 28), dx = x + dCW / 2;
          d += '<text x="' + dx + '" y="' + (y + (dl.length > 1 ? -4 : 6)) + '" text-anchor="middle" class="m-tx">' + e(dl[0]) + (dl[1] ? '<tspan x="' + dx + '" dy="17">' + e(dl[1]) + '</tspan>' : '') + '</text>';
        });
        d += '<rect x="' + cx1 + '" y="' + (dcy - dRH / 2) + '" width="' + (cx2 - cx1) + '" height="' + dRH + '" rx="12" class="m-root"/>';
        d += '<text x="' + (dw / 2) + '" y="' + (dcy + 7) + '" text-anchor="middle" class="m-roottx">' + e(mt) + '</text>';
        d += '</svg>';
        h += '<div class="mindwrap">' + m + d + '</div>';
        break;
      }
      default: h += '<p>' + esc(b[1]) + '</p>';
    }
    if (add) h = '<div class="add">' + h + '</div>';
    return h;
  }

  /* آخر قوس في سطر المصدر (الموضع: ٢ بط ٣: ٣-٤) مايتقسمش على سطرين */
  function citeHTML(x) {
    return esc(x).replace(/\s*\(([^()]*)\)\s*$/, function (m, inner) { return ' <span class="cnw">(' + inner + ')</span>'; });
  }
  function blocksHTML(list) {
    var out = '', i = 0, prevAdd = false;
    while (i < list.length) {
      var b = list[i], t = b[0];
      if (t === 'label' && out) out += '<div class="qsep" aria-hidden="true">❖</div>';
      if (t === 'ref') {
        out += '<div class="vblock"><div class="vref">' + bidiTxt(b[1]) + '</div>';
        if (list[i + 1] && list[i + 1][0] === 'v') { out += '<p class="verse">' + esc(list[i + 1][1]) + '</p>'; i++; }
        out += '</div>'; i++; prevAdd = false; continue;
      }
      if (QUOTE[t] || (t === 'v' && !(i > 0 && list[i - 1][0] === 'ref'))) {
        var qadd = (b.length === 3 && b[2] === 1);
        out += '<figure class="quote' + (qadd ? ' add' : '') + '">';
        if (qadd && !prevAdd) out += '<span class="addtag">إضافة</span>';
        var guard = i;
        while (i < list.length && QINNER[list[i][0]]) {
          var q = list[i], qt = q[0];
          if (qt === 'q' || qt === 'v') out += '<div class="q-ar">' + esc(q[1]) + '</div>';
          else if (qt === 'qe') out += '<div class="q-en">' + esc(q[1]) + '</div>';
          else if (qt === 'cite') out += '<div class="cite">' + citeHTML(q[1]) + '</div>';
          else if (qt === 'url') out += '<a class="qsrc" href="' + esc(q[1]) + '" target="_blank" rel="noopener noreferrer">' + esc((q.length === 3 && q[2] !== 1) ? q[2] : 'المصدر') + '</a>';
          else out += '<div class="qsrc">' + esc(q[1]) + '</div>';
          i++;
        }
        if (i === guard) { out += '<div class="q-ar">' + esc(b[1] || '') + '</div>'; i++; }
        out += '</figure>'; prevAdd = qadd; continue;
      }
      if (t === 'v') { out += '<div class="vblock"><p class="verse">' + esc(b[1]) + '</p></div>'; i++; prevAdd = false; continue; }
      var add = (t === 'table' || t === 'mind' || t === 'ul') ? (b[b.length - 1] === 1) : (b.length === 3 && b[2] === 1);
      out += blockHTML(b, add && !prevAdd);
      prevAdd = add; i++;
    }
    return out;
  }

  /* ---------------- views ---------------- */
  function coverHTML() {
    var h = '<section class="cover">' +
      '<div class="plate"><div class="frame">' +
      '<div class="kick">مكتبة الدراسات</div>' +
      '<h1>الدراسات</h1>' +
      '<div class="sub">دراسات آبائية وكتابية، تُقرأ وتُراجع قسمًا قسمًا</div>' +
      '<div class="orn"><i></i><b>❖</b><i></i></div>' +
      '<div class="author"><small>إعداد</small><strong><span class="credit-name">' + esc(DATA.meta.author) + '</span></strong></div>' +
      '</div></div><div class="slist">';
    DATA.studies.forEach(function (s, i) {
      var stt = studyStats(s), pct = Math.round(stt.done / stt.total * 100);
      h += '<a class="studycard" href="#/s/' + s.id + '">' +
        '<span class="num">' + (i + 1) + '</span>' +
        '<div class="sbody"><div class="st">' + esc(s.title) + '</div>' +
        '<div class="ss">' + esc(s.sub) + '</div>' +
        '<div class="smeta">' +
        '<span>' + pl(stt.total, 'قسم واحد', 'قسمان', 'أقسام', 'قسمًا') + '</span>' +
        (stt.done ? '<span class="chip done">' + stt.done + ' خلصوا</span>' : '<span class="chip">لم يبدأ</span>') +
        (stt.notes ? '<span class="chip notes">' + pl(stt.notes, 'ملاحظة واحدة', 'ملاحظتان', 'ملاحظات', 'ملاحظة') + '</span>' : '') +
        '</div><div class="pbar"><i style="width:' + pct + '%"></i></div></div></a>';
    });
    (DATA.pending || []).forEach(function (s) {
      h += '<div class="studycard pending">' +
        '<span class="num">' + s.n + '</span>' +
        '<div class="sbody"><div class="st">' + esc(s.title) + '</div>' +
        '<div class="ss">' + esc(s.sub) + '</div>' +
        '<div class="smeta"><span class="chip">قيد الإضافة</span></div></div></div>';
    });
    h += '</div>';
    h += '<div class="btnrow" style="display:flex;gap:9px">' +
      '<a class="btn wide" href="#/notes">ملاحظاتي</a>' +
      '<a class="btn wide" href="#/s/' + DATA.studies[0].id + '/search">بحث</a>' +
      '</div>';
    h += '</section>';
    return h;
  }

  function studyHTML(s) {
    var stt = studyStats(s), pct = Math.round(stt.done / stt.total * 100);
    var h = '<div class="wrap"><div class="h2line"><h2>' + esc(s.title) + '</h2><span>' + pl(stt.total, 'قسم واحد', 'قسمان', 'أقسام', 'قسمًا') + '</span></div>' +
      '<div class="progressline"><span>' + stt.done + '/' + stt.total + ' خلصوا</span><span class="bar"><i style="width:' + pct + '%"></i></span>' +
      (stt.notes ? '<span>' + stt.notes + ' ملاحظات</span>' : '') + '</div>' +
      '<div class="slist">';
    s.sections.forEach(function (sec, i) {
      var k = idOf(s, sec), nn = notesOf(k).length, dn = isDone(k);
      h += '<a class="scard' + (dn ? ' sdone' : '') + '" href="#/s/' + s.id + '/' + sec.id + '">' +
        '<span class="medal">' + (i + 1) + '</span>' +
        '<span class="body"><span class="stitle">' + esc(sec.title) + '</span>' +
        '<span class="smeta">' + pl(sec.nsubs || 0, 'جزء واحد', 'جزءان', 'أجزاء', 'جزءًا') +
        (sec.ep ? ' · ' + esc(sec.ep) : '') +
        (nn ? ' · ' + pl(nn, 'ملاحظة واحدة', 'ملاحظتان', 'ملاحظات', 'ملاحظة') : '') + '</span></span>' +
        '<span class="tick">' + (dn ? '✓' : '') + '</span></a>';
    });
    h += '</div>' +
      '<div style="display:flex;gap:9px;margin-top:16px;flex-wrap:wrap">' +
      '<a class="btn wide" href="#/s/' + s.id + '/search">بحث في الدراسة</a>' +
      '<button class="btn wide" id="btnExport">تصدير</button>' +
      '</div></div>';
    return h;
  }

  function sectionHTML(s, sec, si) {
    var k = idOf(s, sec), prev = si > 0 ? s.sections[si - 1] : null, next = si < s.sections.length - 1 ? s.sections[si + 1] : null;
    var h = '<article class="reader">' +
      '<div class="crumb">القسم ' + (si + 1) + ' من ' + s.sections.length + '</div>' +
      '<h1 class="sechead">' + esc(sec.title) + '</h1><div class="rule"></div>' +
      (sec.key ? '<div class="keyverse"><span>الآية المفتاحية</span>' + esc(sec.key) + '</div>' : '');
    if (sec.blocks.length) h += '<div class="lead">' + blocksHTML(sec.blocks) + '</div>';
    if (sec.subs.length > 2) {
      h += '<details class="secnav"><summary>محتويات القسم (' + sec.subs.length + ')</summary><div class="secnav-list">' +
        sec.subs.map(function (sb) { return '<a data-jump="' + sb.id + '">' + esc(sb.title) + '</a>'; }).join('') +
        '</div></details>';
    }
    h += '<div id="content">';
    sec.subs.forEach(function (sb) {
      h += '<section class="sub" id="' + sb.id + '"><h2>' + esc(sb.title) + '</h2>' + blocksHTML(sb.blocks) + '</section>';
    });
    h += '</div>';
    h += '<div class="markdone"><button class="donebtn' + (isDone(k) ? ' on' : '') + '" id="btnDone">' +
      (isDone(k) ? '✓ خلصنا من القسم ده' : 'علّم القسم: خلصنا') + '</button></div>';
    h += discussionHTML(s, sec, k);
    h += '<nav class="endnav">' +
      (prev ? '<a class="btn" href="#/s/' + s.id + '/' + prev.id + '">→ السابق<small>' + esc(prev.title) + '</small></a>' : '') +
      (next ? '<a class="btn primary" href="#/s/' + s.id + '/' + next.id + '">التالي ←<small>' + esc(next.title) + '</small></a>' : '') +
      '</nav></article>';
    return h;
  }

  function notesListHTML(k) {
    var arr = notesOf(k);
    if (!arr.length) return '<div class="empty">مفيش ملاحظات على القسم ده لسه.</div>';
    return arr.map(function (n) {
      return '<div class="noteitem" data-nid="' + esc(n.id) + '">' +
        '<div class="nh"><span>' + esc(fmtDate(n.ts)) + '</span>' +
        (n.part ? '<span class="part">' + esc(n.part) + '</span>' : '') +
        '<button class="xbtn" data-del="' + esc(n.id) + '" aria-label="حذف">✕</button></div>' +
        '<div class="nt">' + esc(n.text) + '</div></div>';
    }).join('');
  }

  function dlgPartValue() {
    var b = document.querySelector('#dlgPart .pchip.on');
    return b ? (b.getAttribute('data-v') || '') : '';
  }

  function discussionHTML(s, sec, k) {
    var opts = ['<button class="btn pchip on" type="button" data-v="" aria-pressed="true">القسم كله</button>'].concat(sec.subs.map(function (sb) {
      return '<button class="btn pchip" type="button" data-v="' + esc(sb.title) + '" aria-pressed="false">' + esc(sb.title) + '</button>';
    })).join('');
    return '<section class="dlg" id="dlg">' +
      '<div class="dlg-head"><h3>مربع الحوار</h3><span class="cnt">' + notesOf(k).length + ' ملاحظة</span></div>' +
      '<p class="dlg-hint">اكتب هنا تعديلك أو إضافتك على القسم ده، وحدد الجزء لو عايز. أنا بنفّذ الملاحظة وأحدّث نص الدراسة في نفس المكان، فمفيش نسخة بتتوه.</p>' +
      '<div class="partpick" id="dlgPart" role="group" aria-label="على أي جزء؟">' + opts + '</div>' +
      '<textarea id="dlgText" placeholder="مثال: عايز هنا آية إضافية من ١ بط ٢: ٢٥، أو الشرح ده يتوسّع..."></textarea>' +
      '<div class="dlg-actions"><button class="btn primary wide" id="dlgSave">حفظ الملاحظة</button></div>' +
      '<div class="dlg-actions"><button class="btn" id="dlgShare">ابعت الملاحظة</button>' +
      '<button class="btn" id="dlgCopy">نسخ</button></div>' +
      '<div class="notelist" id="dlgList">' + notesListHTML(k) + '</div></section>';
  }

  function notesHTML() {
    var h = '<div class="wrap"><div class="h2line"><h2>ملاحظاتي</h2><span id="notesTotal"></span></div>';
    var total = 0, any = false;
    DATA.studies.forEach(function (s) {
      var secs = s.sections.filter(function (sec) { return notesOf(idOf(s, sec)).length || isDone(idOf(s, sec)); });
      if (!secs.length) return;
      any = true;
      h += '<div class="ngroup"><h3>' + esc(s.title) + '</h3>';
      secs.forEach(function (sec) {
        var k = idOf(s, sec), arr = notesOf(k);
        total += arr.length;
        h += '<div class="gh">' + esc(sec.title) + (isDone(k) ? ' · ✓ خلصنا' : '') + '</div>' + notesListHTML(k);
      });
      h += '</div>';
    });
    if (!any) h += '<div class="empty">مفيش ملاحظات ولا أقسام معلّمة لسه.</div>';
    h += '<div style="display:flex;gap:9px;margin-top:14px;flex-wrap:wrap">' +
      '<button class="btn primary wide" id="btnCopyAll">نسخ كل الملاحظات</button>' +
      '<button class="btn wide" id="btnDlAll">تنزيل ملف الملاحظات</button></div></div>';
    return h;
  }

  function searchHTML(s) {
    return '<div class="wrap"><div class="h2line"><h2>بحث</h2><span>' + esc(s.title) + '</span></div>' +
      '<div class="searchbox"><input id="q" type="search" placeholder="اكتب كلمة أو آية أو اسم أب..." autocomplete="off"></div>' +
      '<div class="sres" id="sres"><div class="empty">اكتب كلمة للبحث في كل أقسام الدراسة.</div></div></div>';
  }

  function plainBlocks(list) {
    return list.map(function (b) {
      if (b[0] === 'table') return (b[3] || []).map(function (r) { return r.join(' '); }).join(' ');
      return b[2] && typeof b[2] === 'string' ? b[1] + ' ' + b[2] : b[1];
    }).join(' ');
  }

  function doSearch(s, q) {
    var box = document.getElementById('sres');
    if (!box) return;
    var raw = String(q || '').trim();
    if (raw.length < 2) { box.innerHTML = '<div class="empty">اكتب حرفين على الأقل.</div>'; return; }
    var idx = IDX[s.id];
    if (!idx) { box.innerHTML = '<div class="empty">بنجهّز الفهرس…</div>'; return; }
    var tokens = normQ(raw).split(' ').filter(Boolean);
    if (!tokens.length) { box.innerHTML = '<div class="empty">اكتب حرفين على الأقل.</div>'; return; }
    var words = Object.keys(idx.w), acc = null;
    tokens.forEach(function (tk) {
      var hit = {};
      for (var i = 0; i < words.length; i++) {
        if (words[i].indexOf(tk) > -1) {
          var ps = decodePost(idx.w[words[i]]);
          for (var j = 0; j < ps.length; j++) hit[ps[j]] = 1;
        }
      }
      if (acc === null) acc = hit;
      else { var o = {}; for (var k in acc) if (hit[k]) o[k] = 1; acc = o; }
    });
    var keys = Object.keys(acc || {}).map(Number).sort(function (a, b) { return a - b; });
    if (!keys.length) { box.innerHTML = '<div class="empty">مفيش نتيجة للكلمة دي.</div>'; return; }
    var out = '<div class="empty" style="margin-bottom:8px">' + keys.length + ' نتيجة</div>';
    keys.forEach(function (n) {
      var meta = s.sections[n];
      if (!meta) return;
      out += '<a href="#/s/' + s.id + '/' + meta.id + '"><div class="rt">' + (n + 1) + '. ' + esc(meta.title) + '</div></a>';
    });
    box.innerHTML = out;
  }

  function exportText(studyId) {
    var lines = ['ملاحظاتي — تطبيق الدراسات', '===================='];
    DATA.studies.forEach(function (s) {
      if (studyId && s.id !== studyId) return;
      var head = false;
      s.sections.forEach(function (sec, i) {
        var k = idOf(s, sec), arr = notesOf(k), dn = isDone(k);
        if (!arr.length && !dn) return;
        if (!head) { lines.push('', 'الدراسة: ' + s.title); head = true; }
        lines.push('', 'القسم ' + (i + 1) + ': ' + sec.title + (dn ? '  [خلصنا]' : ''));
        arr.forEach(function (n) {
          lines.push('• [' + fmtDate(n.ts) + ']' + (n.part ? ' (' + n.part + ')' : '') + ' ' + n.text);
        });
      });
    });
    if (lines.length === 2) lines.push('', 'مفيش ملاحظات لسه.');
    return lines.join('\n');
  }

  var NOTE_ENDPOINT = 'https://api.web3forms.com/submit';
  var NOTE_KEY = '29711425-8feb-4ba4-9866-99aaa12fe7e3';
  function sendNote(payload) {
    if (!window.fetch) return Promise.resolve(false);
    payload.access_key = NOTE_KEY;
    return fetch(NOTE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        return !!(r.ok && j && j.success === true);
      });
    }).catch(function () { return false; });
  }

  function toast(msg) {
    var t = document.getElementById('dtoast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'dtoast'; t.className = 'toast'; t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    requestAnimationFrame(function () { t.classList.add('on'); });
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  function copyText(txt, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(okMsg || 'تم النسخ'); }
      catch (e) { toast('النسخ مش متاح، جرّب التنزيل'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast(okMsg || 'تم النسخ'); }, fallback);
    } else fallback();
  }

  function download(txt, name) {
    var blob = new Blob(['\ufeff' + txt], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); document.body.removeChild(a); }, 800);
    toast('تم تنزيل الملف');
  }

  function sheetHTML() {
    return '<div class="sheet" id="sheet"><div class="panel">' +
      '<h3>تصدير</h3><p>الملاحظات محفوظة على <b>الجهاز ده بس</b>، ومش بتوصلني لوحدها. انسخها أو نزّلها وابعتها، وأنا أنفّذها وأحدّث النص.</p>' +
      '<button class="btn primary" id="shCopy">نسخ كل الملاحظات</button>' +
      '<button class="btn" id="shDl">تنزيل ملف الملاحظات (نص)</button>' +
      '<button class="btn" id="shPrint">طباعة الدراسة / PDF</button>' +
      '<button class="btn close" id="shClose">إغلاق</button></div></div>';
  }

  function printHTML(s) {
    var h = '<div class="printdoc"><h1>' + esc(s.title) + '</h1>' +
      '<div class="tcap">' + esc(s.sub) + ' — <span class="credit-name">' + esc(DATA.meta.author) + '</span></div>';
    s.sections.forEach(function (meta, i) {
      var sec = SEC[meta.id] || meta;
      h += '<section class="psec"><h2 class="sechead">' + (i + 1) + '. ' + esc(sec.title) + '</h2><div class="rule"></div>';
      if ((sec.blocks || []).length) h += blocksHTML(sec.blocks);
      (sec.subs || []).forEach(function (sb) {
        h += '<section class="sub"><h2>' + esc(sb.title) + '</h2>' + blocksHTML(sb.blocks) + '</section>';
      });
      h += '</section>';
    });
    h += '<div style="display:flex;gap:9px;margin-top:18px" class="endnav">' +
      '<button class="btn primary wide" id="btnPrintNow">اطبع</button></div></div>';
    return h;
  }

  function render() {
    var h = curHash().replace(/^\//, ''), parts = h ? h.split('/') : [];
    document.documentElement.classList.toggle('dr-home', !parts.length || !parts[0]);
    var html = '', kicker = 'الدراسات', title = 'الدراسات';
    if (!parts.length || !parts[0]) {
      html = coverHTML();
    } else if (parts[0] === 'notes') {
      html = notesHTML(); kicker = 'الدراسات'; title = 'ملاحظاتي';
    } else if (parts[0] === 's') {
      var s = studyById(parts[1]);
      if (!s) { nav('/', true); return; }
      kicker = s.title;
      var need = null;
      if (!parts[2]) { html = studyHTML(s); title = 'الفهرس'; }
      else if (parts[2] === 'search') {
        title = 'بحث';
        if (IDX[s.id]) html = searchHTML(s);
        else { html = loadingHTML('بنجهّز فهرس البحث…'); need = loadIndex(s); }
      }
      else if (parts[2] === 'print') {
        title = 'طباعة';
        if (allLoaded(s)) html = printHTML(s);
        else { html = loadingHTML('بنجهّز الطباعة…'); need = ensureStudy(s); }
      }
      else {
        var si = -1;
        for (var i = 0; i < s.sections.length; i++) if (s.sections[i].id === parts[2]) { si = i; break; }
        if (si < 0) { nav('/s/' + s.id, true); return; }
        var full = SEC[s.sections[si].id];
        if (full) html = sectionHTML(s, full, si);
        else { html = loadingHTML(); need = ensureSection(s, s.sections[si].id); }
        title = s.sections[si].title;
        kicker = s.title + ' · ' + (si + 1) + ' من ' + s.sections.length;
      }
      if (need) {
        view.innerHTML = html; setHeader(kicker, title);
        need.then(function () { render(); }).catch(function () {
          view.innerHTML = loadingHTML('مش قادر أحمّل القسم دلوقتي. اتأكد من النت وجرّب تاني.');
        });
        return;
      }
    } else { nav('/', true); return; }
    view.innerHTML = html;
    setHeader(kicker, title);
    window.scrollTo(0, 0);
    wire(parts);
    try { wireTables(); fitTables(); } catch (e) { }
    if (!prefetched) {
      prefetched = true;
      /* تحميل باقي الأجزاء في الخلفية بعد ما الصفحة تهدى، وببطء، ومن غير ما نزعّج
         مستخدمًا على نت ضعيف أو موفّر بيانات. */
      try {
        var cn = navigator.connection || {};
        if (!cn.saveData && !/^(slow-2g|2g|3g)$/.test(cn.effectiveType || '')) {
          setTimeout(function () { prefetchAll(); }, 8000);
        }
      } catch (e) { }
    }
  }

  function wire(parts) {
    var s = parts[0] === 's' ? studyById(parts[1]) : null;

    var bd = document.getElementById('btnDone');
    if (bd && s) {
      bd.addEventListener('click', function () {
        var k = idOf(s, secById(s, parts[2]));
        var on = !isDone(k);
        setDone(k, on);
        bd.classList.toggle('on', on);
        bd.textContent = on ? '✓ خلصنا من القسم ده' : 'علّم القسم: خلصنا';
        toast(on ? 'اتعلّم: خلصنا' : 'اتشالت العلامة');
      });
    }

    var pick = document.getElementById('dlgPart');
    if (pick) {
      pick.addEventListener('click', function (e) {
        var b = e.target.closest('.pchip'); if (!b || !pick.contains(b)) return;
        [].forEach.call(pick.querySelectorAll('.pchip'), function (x) {
          var on = (x === b); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    }
    var sv = document.getElementById('dlgSave');
    if (sv && s) {
      var key = idOf(s, secById(s, parts[2]));
      sv.addEventListener('click', function () {
        var ta = document.getElementById('dlgText');
        var txt = (ta.value || '').trim();
        if (!txt) { toast('اكتب الملاحظة الأول'); ta.focus(); return; }
        addNote(key, dlgPartValue(), txt);
        ta.value = '';
        var list = document.getElementById('dlgList');
        if (list) list.innerHTML = notesListHTML(key);
        var cnt = document.querySelector('.dlg-head .cnt');
        if (cnt) cnt.textContent = notesOf(key).length + ' ملاحظة';
        toast('اتحفظت الملاحظة');
      });
    }

    var sh = document.getElementById('dlgShare');
    if (sh && s) {
      var secS = secById(s, parts[2]);
      var keyS = idOf(s, secS);
      sh.addEventListener('click', function () {
        var ta = document.getElementById('dlgText');
        var txt = (ta.value || '').trim();
        if (!txt) { toast('اكتب الملاحظة الأول'); ta.focus(); return; }
        var part = dlgPartValue();
        /* تتحفظ محليًا الأول — لو الإرسال فشل ما تضيعش */
        addNote(keyS, part, txt);
        var list = document.getElementById('dlgList');
        if (list) list.innerHTML = notesListHTML(keyS);
        var cnt = document.querySelector('.dlg-head .cnt');
        if (cnt) cnt.textContent = notesOf(keyS).length + ' ملاحظة';
        ta.value = '';
        var old = sh.textContent;
        sh.disabled = true; sh.textContent = 'بيتبعت…';
        sendNote({
          subject: 'ملاحظة: ' + secS.title + ' — ' + s.title,
          from_name: 'تطبيق الدراسات',
          'الدراسة': s.title,
          'القسم': secS.title,
          'الجزء': part || 'القسم كله',
          'الملاحظة': txt,
          'الوقت': fmtDate(Date.now())
        }).then(function (ok) {
          sh.disabled = false; sh.textContent = old;
          toast(ok ? 'الملاحظة اتبعتت' : 'مبعتتش — جرّب تاني');
          if (!ok) { ta.value = txt; }
        });
      });
    }

    var cp = document.getElementById('dlgCopy');
    if (cp) cp.addEventListener('click', function () {
      var ta = document.getElementById('dlgText');
      if (!(ta.value || '').trim()) { toast('مفيش نص للنسخ'); return; }
      copyText(ta.value);
    });

    var list = document.getElementById('dlgList');
    if (list && s) {
      var key2 = idOf(s, secById(s, parts[2]));
      list.addEventListener('click', function (e) {
        var b = e.target.closest('[data-del]');
        if (!b) return;
        delNote(key2, b.getAttribute('data-del'));
        list.innerHTML = notesListHTML(key2);
        var cnt = document.querySelector('.dlg-head .cnt');
        if (cnt) cnt.textContent = notesOf(key2).length + ' ملاحظة';
      });
    }

    var ex = document.getElementById('btnExport');
    if (ex && s) ex.addEventListener('click', function () { openSheet(s.id); });

    Array.prototype.forEach.call(document.querySelectorAll('[data-jump]'), function (a) {
      a.addEventListener('click', function () {
        var el = document.getElementById(a.getAttribute('data-jump'));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    var q = document.getElementById('q');
    if (q && s) {
      q.addEventListener('input', function () { doSearch(s, q.value); });
      setTimeout(function () { try { q.focus(); } catch (e) { } }, 80);
    }

    var cAll = document.getElementById('btnCopyAll');
    if (cAll) cAll.addEventListener('click', function () { copyText(exportText(), 'اتنسخت كل الملاحظات'); });
    var dAll = document.getElementById('btnDlAll');
    if (dAll) dAll.addEventListener('click', function () { download(exportText(), 'ملاحظات-الدراسات.txt'); });

    var pn = document.getElementById('btnPrintNow');
    if (pn) {
      pn.addEventListener('click', function () { window.print(); });
      setTimeout(function () { try { window.print(); } catch (e) { } }, 400);
    }
  }

  function openIndexSheet(s, curId) {
    var old = document.getElementById('sheet');
    if (old) old.parentNode.removeChild(old);
    var list = '<a href="#/"><span class="n">⌂</span><span class="t">كل الدراسات</span></a>' + s.sections.map(function (sec, i) {
      var dn = isDone(idOf(s, sec));
      return '<a href="#/s/' + s.id + '/' + sec.id + '"' + (sec.id === curId ? ' class="cur"' : '') + '>' +
        '<span class="n">' + (i + 1) + '</span><span class="t">' + esc(sec.title) + '</span>' +
        (dn ? '<span class="k">✓</span>' : '') + '</a>';
    }).join('');
    var d = document.createElement('div');
    d.innerHTML = '<div class="sheet" id="sheet"><div class="panel">' +
      '<h3>أقسام الدراسة</h3><p>' + esc(s.title) + '</p>' +
      '<div class="plist">' + list + '</div>' +
      '<button class="btn close" id="shClose">إغلاق</button></div></div>';
    var el = d.firstChild;
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('on'); });
    function close() { el.classList.remove('on'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 200); }
    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    document.getElementById('shClose').addEventListener('click', close);
    Array.prototype.forEach.call(el.querySelectorAll('.plist a'), function (a) { a.addEventListener('click', close); });
  }

  function openSheet(studyId) {
    var old = document.getElementById('sheet');
    if (old) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.innerHTML = sheetHTML();
    var el = d.firstChild;
    document.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('on'); });
    function close() { el.classList.remove('on'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 200); }
    el.addEventListener('click', function (e) { if (e.target === el) close(); });
    document.getElementById('shClose').addEventListener('click', close);
    document.getElementById('shCopy').addEventListener('click', function () { copyText(exportText(studyId), 'اتنسخت كل الملاحظات'); });
    document.getElementById('shDl').addEventListener('click', function () { download(exportText(studyId), 'ملاحظات-الدراسات.txt'); });
    document.getElementById('shPrint').addEventListener('click', function () { close(); nav('/s/' + studyId + '/print'); });
  }

  /* ---------------- appbar ---------------- */
  document.getElementById('btnBack').addEventListener('click', back);
  document.getElementById('btnIndex').addEventListener('click', function () {
    var h = curHash(), m = h.match(/^\/s\/([^/]+)(?:\/(.+))?$/);
    if (!m) { nav('/'); return; }
    var s = studyById(m[1]);
    if (!s) { nav('/'); return; }
    var seg = m[2] || '';
    if (seg && seg !== 'search' && seg !== 'print') { openIndexSheet(s, seg); return; }
    nav('/');
  });
  document.getElementById('btnNotes').addEventListener('click', function () { nav('/notes'); });
  document.getElementById('fsPlus').addEventListener('click', function () { setFs(st.fs + 1); });
  document.getElementById('fsMinus').addEventListener('click', function () { setFs(st.fs - 1); });
  document.getElementById('fsPct').addEventListener('click', function () { setFs(BASE); });
  document.getElementById('lhPlus').addEventListener('click', function () { setLh(st.lh + 0.07); });
  document.getElementById('lhMinus').addEventListener('click', function () { setLh(st.lh - 0.07); });
  document.getElementById('btnNight').addEventListener('click', function () { /* ١٧ ديسمبر ٢٠٢٦: العكس من المعروض */ st.night = document.documentElement.getAttribute('data-theme')!=='night'; save(K_SET, st); applySettings(); });
  document.getElementById('btnTop').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  window.addEventListener('scroll', function () {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? Math.min(1, h.scrollTop / max) : 0;
    var el = document.getElementById('barProgress');
    if (el) el.style.width = (p * 100) + '%';
    /* ١٨ ديسمبر ٢٠٢٦: زر «أعلى الصفحة» العائم بيظهر بعد ٢٤٠px عشان ما يغطّيش نص */
    var bt = document.getElementById('btnTop');
    if (bt) bt.classList.toggle('on', h.scrollTop > 240);
  }, { passive: true });

  applySettings();

  /* ١٧ ديسمبر ٢٠٢٦: لو المستخدم غيّر وضع النظام والتطبيق مفتوح، نعيد التطبيق فورًا
     (applySettings بيقرا إعداد النظام لو مفيش اختيار متخزّن). */
  try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',function(){applySettings();});}catch(e){}
  render();

  if ('serviceWorker' in navigator) {
    /* ١٨ ديسمبر ٢٠٢٦: التحديث بيتطبّق مع أول لمسة، مش لوحده.
       النسخة الجديدة بتاخد التحكم فورًا (skipWaiting + claim)، لكن الصفحة المفتوحة
       بتفضل على الملفات القديمة. فبنستنى أول لمسة ضغط (مش سحب ولا تمرير)،
       وبعدين reload مع الحفاظ على موضع القراءة. مفيش لمسة = مفيش reload. */
    var K_UPD = 'drasat:swu.at', K_POS = 'drasat:swu.pos';
    var ctlSeen = !!navigator.serviceWorker.controller;
    var updReady = false, reloading = false;

    function arm() {
      if (reloading || updReady) return;
      var last = 0;
      try { last = +(sessionStorage.getItem(K_UPD) || 0); } catch (e) { }
      if (Date.now() - last < 5000) return;    /* حرس ضد حلقة reload */
      updReady = true;
    }

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      /* أول claim بعد التثبيت الأول مش تحديث — منعملش reload عشانه */
      if (ctlSeen) arm(); else ctlSeen = true;
    });

    /* لمسة الضغط بس: السحب/التمرير مابيولّدش click أصلًا، فمفيش حاجة زيادة لازمة. */
    document.addEventListener('click', function () {
      if (!updReady || reloading) return;
      reloading = true;
      var y = window.scrollY || 0, h = location.hash;
      setTimeout(function () {
        try {
          /* لو اللمسة غيّرت القسم، منرجّعش الموضع القديم — القسم الجديد يبدأ من فوق */
          sessionStorage.setItem(K_POS, String(location.hash === h ? y : 0));
          sessionStorage.setItem(K_UPD, String(Date.now()));
        } catch (e) { }
        location.reload();
      }, 180);
    }, true);

    window.addEventListener('load', function () {
      /* ٢١ ديسمبر ٢٠٢٦: updateViaCache:'none' — ملف التحكّم مايتخدش من كاش HTTP */
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        if (reg.waiting) arm();
        reg.addEventListener('updatefound', function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener('statechange', function () {
            if (w.state === 'installed' && ctlSeen) arm();
          });
        });
      }).catch(function () { });
    });
  }
})();

/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر ٢٠٢٦) */
(function () {
  var SEL = '.verse';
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

