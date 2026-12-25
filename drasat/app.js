(function () {
  'use strict';

/* ثوابت التقليب — أي تعديل جاي في سطر واحد (أبونا ١٤ ديسمبر ٢٠٢٦):
   المدة ١٢٠٠ms · الصوت ٥٥٪ من صوت الجهاز */
const FLIP_DURATION = 690;
const FLIP_VOLUME = 0.55;
try { document.documentElement.style.setProperty('--fold', FLIP_DURATION + 'ms'); } catch (e) { }

  var BOOK = window.BOOK || { meta: {}, parts: [], __id: null };
  var D = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  var K_SET = 'khalas.v1.settings', K_READ = 'khalas.v1.read', K_POS = 'khalas.v1.pos';
  /* 21 Dec 2026: notes carried over from the drasat app (same storage keys) */
  var K_NOTES = 'drasat.v1.notes';
  var NOTES = load(K_NOTES, {}) || {};
  function notesOf(k) { return NOTES[k] || []; }
  function addNote(k, txt) { if (!NOTES[k]) NOTES[k] = []; NOTES[k].unshift({ id: 'n' + Date.now() + Math.floor(Math.random() * 999), txt: txt, ts: Date.now() }); save(K_NOTES, NOTES); }
  function delNote(k, id) { if (!NOTES[k]) return; NOTES[k] = NOTES[k].filter(function (n) { return n.id !== id; }); if (!NOTES[k].length) delete NOTES[k]; save(K_NOTES, NOTES); }
  function notesBoxHTML(k) {
    var arr = notesOf(k);
    var h = '<div class="notesbox" id="notesBox"><div class="nb-h">ملاحظاتي على القسم</div>';
    h += '<textarea id="noteIn" rows="2" placeholder="اكتب ملاحظتك هنا…"></textarea>';
    h += '<button class="btn" id="noteAdd" type="button">أضف ملاحظة</button>';
    h += '<div id="noteList">';
    if (!arr.length) h += '<div class="nb-empty">مفيش ملاحظات على القسم ده لسه.</div>';
    arr.forEach(function (n) {
      var dt = new Date(n.ts);
      h += '<div class="noteitem"><div class="nh"><span>' + ar(dt.getDate()) + '/' + ar(dt.getMonth() + 1) + '/' + ar(dt.getFullYear()) + '</span>' +
        '<button class="xbtn" data-del="' + n.id + '" type="button" aria-label="حذف">✕</button></div>' +
        '<div class="nx">' + esc(n.txt) + '</div></div>';
    });
    return h + '</div></div>';
  }
  var TOTAL = 0;

  function ar(n) { return String(n); } /* أرقام إنجليزية (قرار أبونا) */
  function cnt(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    var m = n % 100;
    if (m >= 3 && m <= 10) return ar(n) + ' ' + few;
    return ar(n) + ' ' + many;
  }
  function secCount(n) { return cnt(n, 'قسم واحد', 'قسمان', 'أقسام', 'قسمًا'); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; }
    catch (e) { return def; }
  }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  /* ---------------- settings ---------------- */
  var BASE = window.innerWidth >= 820 ? 25 : 23;
  var st = load(K_SET, null);
  /* ١٧ ديسمبر ٢٠٢٦: تفضيل خط متخزّن بدون مفتاح night — نتبع إعداد النظام */
  if (st && typeof st.night!=='boolean') st.night = !!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches);
  if (!st) {
    /* ١٧ ديسمبر ٢٠٢٦: أول تشغيل = إعداد النظام (ليلي/نهاري) بدل النهاري دايمًا */
    st = { fs: BASE, lh: 1.7, night: !!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches), snd: true };
    /* ١٧ ديسمبر ٢٠٢٦: ما بنحفظش القيمة المستنتجة من النظام، عشان لو النظام اتغيّر
       والتطبيق مفتوح تفضل مستنتجة، ولو المستخدم اختار بنفسه بيتحفظ في مكان تاني. */
  }
  if (typeof st.fs !== 'number' || !isFinite(st.fs)) st.fs = BASE;
  if (typeof st.snd !== 'boolean') st.snd = true;
  function applySettings() {
    document.documentElement.style.setProperty('--fs', st.fs + 'px');
    /* v7 بياخد التكبير من --fsn ومن localStorage['v7.fs'] — النسبة مش البكسل */
    var fsPct = Math.round(st.fs / BASE * 100);
    document.documentElement.style.setProperty('--fsn', String(fsPct));
    try { localStorage.setItem('v7.fs', String(fsPct)); } catch (e) { }
    document.documentElement.style.setProperty('--lh', String(st.lh));
    try{if(JSON.parse(localStorage.getItem(K_SET)||'{}').night==null) st.night = !!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches);}catch(e){} /* ١٧ ديسمبر ٢٠٢٦: اتباع النظام لو مفيش اختيار متخزّن */
    document.documentElement.setAttribute('data-theme', st.night ? 'night' : 'day');
    document.documentElement.setAttribute('data-snd', st.snd ? '1' : '0');
    var sb = document.getElementById('btnSnd');
    if (sb) sb.setAttribute('aria-pressed', st.snd ? 'true' : 'false');
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', st.night ? '#151210' : '#f6efe0');
    var mb = document.querySelector('#btnNight .mico');       // الأيقونة بتشاور على الوضع اللي هتنتقل له: نهاري قمر، ليلي شمس
    if (mb) mb.textContent = st.night ? '☀' : '☾';
    var pct = document.getElementById('fsPct');
    if (pct) pct.textContent = Math.round(st.fs / BASE * 100) + '%';
    if (typeof fitTables === 'function') fitTables();
  }
  function setFs(v) { st.fs = Math.max(17, Math.min(38, v)); save(K_SET, st); applySettings(); }
  function setLh(v) { st.lh = Math.max(1.32, Math.min(2.2, Math.round(v * 100) / 100)); save(K_SET, st); applySettings(); }

  /* ---------------- صوت تقليب الورق ---------------- */
  var sfxEl = null, sfxLast = 0;
  function sfxGet() {
    if (!sfxEl) sfxEl = document.getElementById('sfxTurn');
    return sfxEl;
  }
  function turnSound() {
    if (window.SFX_TURN !== true) return;   /* مفتاح صوت التقليب — shared/sfx-flag.js */
    if (!st.snd) return;
    var a = sfxGet();
    if (!a) return;
    var now = Date.now();
    if (now - sfxLast < 170) return;          /* صوت واحد في المرة */
    sfxLast = now;
    try { a.pause(); a.currentTime = 0; } catch (e) { }
    a.volume = FLIP_VOLUME;                            /* صوت التقليب — الرقم في FLIP_VOLUME فوق */
    var p = a.play();
    if (p && p.catch) p.catch(function () { });   /* iOS بيمنع قبل أول لمسة: نسكت وخلاص */
  }
  function openSound() {
    if (!st.snd) return;
    var a = sfxGet();
    if (!a) return;
    if (a.readyState >= 3) { turnSound(); return; }
    var once = function () { a.removeEventListener('canplaythrough', once); turnSound(); };
    a.addEventListener('canplaythrough', once);
  }

  /* ---------------- read state ---------------- */
  var read = load(K_READ, {});
  function isRead(id) { return !!read[id]; }
  function setRead(id, on) {
    if (on) read[id] = 1; else delete read[id];
    save(K_READ, read);
  }
  function partDone(p) {
    var n = 0;
    for (var i = 0; i < p.sections.length; i++) if (isRead(p.sections[i].id)) n++;
    return n;
  }
  function totalDone() {
    var n = 0;
    BOOK.parts.forEach(function (p) { n += partDone(p); });
    return n;
  }

  /* ---------------- helpers ---------------- */
  function partById(id) {
    for (var i = 0; i < BOOK.parts.length; i++) if (BOOK.parts[i].id === id) return BOOK.parts[i];
    return null;
  }
  function secById(p, id) {
    for (var i = 0; i < p.sections.length; i++) if (p.sections[i].id === id) return { s: p.sections[i], i: i };
    return null;
  }
  function boldify(s) {
    var out = '', open = false, buf = '';
    function flush() { if (buf) { out += esc(buf); buf = ''; } }
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c === '\u0001') { flush(); if (!open) { out += '<strong>'; open = true; } }
      else if (c === '\u0002') { flush(); if (open) { out += '</strong>'; open = false; } }
      else if (c === '\u0003') { flush(); out += '<span class="vi">'; }
      else if (c === '\u0004') { flush(); out += '</span>'; }
      else buf += c;
    }
    flush();
    if (open) out += '</strong>';
    return out;
  }

  /* ---------------- normalisation for search ---------------- */
  var DIA = /[\u064B-\u0652\u0653-\u0655\u0670\u06D6-\u06ED\u0640]/;
  function canon(ch) {
    switch (ch) {
      case 'أ': case 'إ': case 'آ': case 'ٱ': return 'ا';
      case 'ى': case 'ئ': return 'ي';
      case 'ؤ': return 'و';
      case 'ة': return 'ه';
      case 'ک': return 'ك';
      case 'ی': return 'ي';
      default: return ch.toLowerCase();
    }
  }
  function normMap(s) {
    var out = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (DIA.test(c) || c === '\u0001' || c === '\u0002' || c === '\u0003' || c === '\u0004') continue;
      out += canon(c); map.push(i);
    }
    return { s: out, map: map };
  }

  /* ---------------- blocks -> html ---------------- */
  /* Every cell that carries text (all but the row-label column) becomes a
     button that opens its own panel. The text itself is never altered. */
  function cleanCell(x) {
    /* 21 Dec 2026: source cells sometimes carry a leading bullet - never render it */
    return String(x == null ? '' : x).replace(/^[\s\u2022\u00b7\u2219\u22c5\u25cf]+/, '').trim();
  }
  function tableHTML(rows) {
    var cols = 0, i, j;
    rows = rows.map(function (r) {
      var a = r.map(cleanCell);
      while (a.length && a[a.length - 1] === '') a.pop();
      return a;
    });
    for (i = 0; i < rows.length; i++) if (rows[i].length > cols) cols = rows[i].length;
    for (i = 0; i < rows.length; i++) while (rows[i].length < cols) rows[i].push('');
    var h = '<colgroup>';
    for (j = 0; j < cols; j++) h += '<col>';
    h += '</colgroup><thead><tr>';
    for (j = 0; j < rows[0].length; j++) h += '<th>' + esc(rows[0][j]) + '</th>';
    h += '</tr></thead><tbody>';
    for (i = 1; i < rows.length; i++) {
      h += '<tr>';
      for (j = 0; j < rows[i].length; j++) {
        var cell = rows[i][j] || '';
        if (j === 0) { h += '<th scope="row">' + boldify(cell) + '</th>'; continue; }
        h += '<td tabindex="0" role="button" data-c="' + esc(rows[0][j] || '') +
          '" data-r="' + esc(rows[i][0] || '') + '">' + boldify(cell) + '</td>';
      }
      h += '</tr>';
    }
    return h + '</tbody>';
  }
  function tblHTML(rows, i, cap) {
    return '<div class="tblwrap" data-i="' + i + '">' +
      '<div class="tblbar"><span class="tblfs-ttl">' + esc(cap || 'الجدول') + '</span>' +
      '<button class="tblfs" type="button" aria-label="عرض الجدول على الشاشة">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>' +
      '<span>عرض على الشاشة</span></button></div>' +
      '<div class="tblscroll"><table class="tbl">' + tableHTML(rows) + '</table></div></div>';
  }
  /* ---------------- lineage plate ----------------
     The book prints this tree as four lines of space-aligned text, and those
     four lines are stored verbatim in data.js (block "tree", field "raw"):
        1) حنة + يواقيم        مريم العذراء
        2) مريم الأخرى + كلوبا (يعقوب +يهوذا +سمعان +يوسي)
        3) ماتان +مريم  صوفيا  اليصابات +زكريا الكاهن  (يوحنا المعمدان)
        4) مريم   سالومة +زبدي  (يعقوب +يوحنا)
     Every name, every couple and every child-list below comes from those four
     lines, in that order. Nothing is added, dropped or re-linked.
       kids  = the children the source writes between brackets  -> solid line
       adj   = one name the source puts right after the couple on the same
               line, exactly like it prints the bracketed ones -> dashed line
       alone = a name the source leaves on its own             -> no line
  */
  var KIN = {
    pair: ['ماتان', 'مريم'],
    kids: [
      { single: 'مريم', kids: [
        { pair: ['سالومة', 'زبدي'], kids: ['يعقوب', 'يوحنا'] }
      ] },
      { pair: ['حنة', 'يواقيم'], hero: true, kids: [
        { single: 'مريم العذراء' },
        { pair: ['مريم الأخرى', 'كلوبا'], dashed: true, kids: ['يعقوب', 'يهوذا', 'سمعان', 'يوسي'] }
      ] },
      { single: 'صوفيا', kids: [
        { pair: ['اليصابات', 'زكريا الكاهن'], kids: ['يوحنا المعمدان'] }
      ] }
    ]
  };
  function kinHTML(tr) {
    function nm(t, cls) {
      return '<span class="kname' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>';
    }
    function head(n) {
      var dash = n.dashed ? ' dash' : '';
      if (n.pair) {
        return '<div class="kcoup' + dash + '">' + nm(n.pair[0]) +
          '<i class="kplus">+</i>' + nm(n.pair[1]) + '</div>';
      }
      return '<div class="kcoup one' + dash + '">' + nm(n.single) + '</div>';
    }
    function kids(n) {
      if (!n.kids || !n.kids.length) return '';
      var leaf = [], subs = [], out = '';
      n.kids.forEach(function (k) { if (typeof k === 'string') leaf.push(k); else subs.push(k); });
      subs.forEach(function (k) {
        out += '<div class="ktkid' + (k.dashed ? ' dash' : '') + (k.hero ? ' hero' : '') + '">' +
          '<div class="ktnode">' + head(k) + kids(k) + '</div></div>';
      });
      if (leaf.length) {
        out += '<div class="ktkid leaf"><div class="kgroup">' +
          leaf.map(function (t) { return nm(t, 'kleaf'); }).join('') + '</div></div>';
      }
      return '<div class="ktkids"><span class="ktspine"></span>' + out + '</div>';
    }
    var s = '<div class="kin ktree"><div class="ktroot">' + head(KIN) + '</div>' +
      '<div class="ksis">' + KIN.kids.map(function (k) {
        return '<div class="kscard' + (k.hero ? ' hero' : '') + '">' +
          head(k) + '<span class="kscap">بنت ماتان ومريم</span>' + kids(k) + '</div>';
      }).join('') + '</div></div>';
    /* the explanatory card: everything that is not names and lines lives here */
    var foot = '<div class="kfoot"><span class="kfmark">توضيح</span><ul>' +
      '<li>الرسم كله مبني على سطر واحد في السنكسار (11 هاتور): «وكان لماثان هذا ثلاث بنات: الأولى مريم باسم والدتها وهي أم سالومي القابلة، والثانية صوفية أم أليصابات والدة القديس يوحنا المعمدان، والثالثة هي هذه القديسة حنة زوجة الصديق يواقيم... بذلك تكون السيدة البتول وسالومي وأليصابات بنات خالات» (سيرة القديسة حنة — السنكسار 11 هاتور، نقلاً عن قاموس آباء الكنيسة للقمص تادرس يعقوب ملطي).</li>' +
      '<li>الخط المتقطع وحده: «مريم الأخرى» بنت حنة وأخت العذراء، «أخت أمه مريم زوجة كلوبا» (يو 19: 25)، وقال القديس جيروم إن إخوة الرب أولاد مريم زوجة كلوبا أخت العذراء (تفسير مر 6 — القمص تادرس يعقوب). هذا فهم الكنيسة القبطية، وليس نصًا في القسم.</li>' +
      '<li>«يوسى وسمعان ويهوذا... أُطلق عليهم إخوة الرب لأنهم أولاد خالته» (مت 13: 55)، (مر 6: 3).</li>' +
      '<li>يعقوب بن كلوبا هو «يعقوب الصغير» (مر 15: 40)، تمييزًا له عن يعقوب الكبير بن زبدي.</li>' +
      '<li>قول إن حنة تزوجت ثلاثة (يواقيم وكلوبا وسالومة) تقليد غربي متأخر، لا يذكره السنكسار ولا المصادر القبطية؛ والسنكسار يذكر زواجها بيواقيم وحده. لذلك لم يُرسم.</li>' +
      '</ul><span class="kfnote">من نص القسم ومعه إضافات بمراجعها — ليس من الرسم نفسه</span></div>';
    return '<div class="plate"><div class="plate-in">' + s + '</div>' +
      '<button class="rawtoggle" type="button">النص الأصلي</button>' +
      '<pre class="rawpre" dir="rtl" hidden>' +
      tr.raw.map(function (l) { return esc(l); }).join('\n') + '</pre>' +
      '</div>' + foot;
  }
  function fitKin() {
    var trees = view.querySelectorAll('.kin.ktree');
    for (var t = 0; t < trees.length; t++) {
      var lists = trees[t].querySelectorAll('.ktkids');
      for (var i = 0; i < lists.length; i++) {
        var L = lists[i], sp = L.firstElementChild;
        if (!sp || !sp.classList.contains('ktspine')) continue;
        var kids = L.children, last = null;
        for (var j = kids.length - 1; j >= 0; j--) {
          if (kids[j].classList.contains('ktkid')) { last = kids[j]; break; }
        }
        if (!last) { sp.style.height = '0px'; continue; }
        var box = last.querySelector('.kcoup') || last;
        var lr = L.getBoundingClientRect(), br = box.getBoundingClientRect();
        sp.style.height = Math.max(0, Math.round(br.top - lr.top + br.height / 2 + 7)) + 'px';
      }
    }
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { try { fitKin(); } catch (e) { } });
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
      var cw = wrap.clientWidth - 2;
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
      /* on 3+ column tables no text column may swallow the others: keep each at
         most 40% and give the surplus to the columns that still have room */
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
      /* columns that both carry a lot of text get the same width, so the two
         long verse columns read alike instead of one squeezing the other */
      var maxVol = 0;
      for (j = 0; j < cols; j++) if (vol[j] > maxVol) maxVol = vol[j];
      var heavy = [], q2, q3;
      for (j = 0; j < cols; j++) if (maxVol > 0 && vol[j] >= maxVol * 0.55) heavy.push(j);
      if (heavy.length >= 2) {
        var hs = 0, ok = 1;
        for (q2 = 0; q2 < heavy.length; q2++) hs += px[heavy[q2]];
        var each = hs / heavy.length;
        for (q2 = 0; q2 < heavy.length; q2++) if (each < flo[heavy[q2]] - 0.5) ok = 0;
        if (ok) for (q2 = 0; q2 < heavy.length; q2++) px[heavy[q2]] = each;
      }
      /* 21 Dec 2026: numeric columns get one equal width; the text column takes the rest */
      var isNum = [], numIdx = [], txtIdx = [];
      for (j = 0; j < cols; j++) {
        var nc = 0, tt = 0;
        for (i = 1; i < trs.length; i++) {
          var cc = trs[i].children[j];
          if (!cc) continue;
          var tx = (cc.textContent || '').trim();
          if (!tx) continue;
          tt++;
          if (/^[\d\u0660-\u0669\s\-\u2013\u2014.:+\/%\u066b]+$/.test(tx) && tx.length <= 14) nc++;
        }
        /* 80% of the non-empty cells are numeric -> treat the column as numeric */
        isNum[j] = tt > 0 && (nc / tt) >= 0.8;
      }
      for (j = 0; j < cols; j++) (isNum[j] ? numIdx : txtIdx).push(j);
      if (numIdx.length && txtIdx.length) {
        var nw = Math.max(46, Math.min(cw * 0.24, 78));
        if (nw * numIdx.length > cw * 0.62) nw = Math.max(38, (cw * 0.62) / numIdx.length);
        for (j = 0; j < numIdx.length; j++) px[numIdx[j]] = nw;
        var rest = Math.max(0, cw - nw * numIdx.length);
        var tsum = 0;
        for (j = 0; j < txtIdx.length; j++) tsum += (px[txtIdx[j]] || 1);
        for (j = 0; j < txtIdx.length; j++) px[txtIdx[j]] = rest * ((px[txtIdx[j]] || 1) / tsum);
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

  var NUMRE = /^\s*[\(\u0660-\u0669\d]{1,3}[\)\-–.]|^\s*[\u0660-\u0669\d]{1,2}[\-–.]/;
  function plainOf(x) {
    return String(x).replace(/[\u0001-\u0004\u00ad]/g, '').replace(/[\u064B-\u0652\u0670]/g, '');
  }
  /* ---------------- topics sections: accordion cards ---------------- */
  /* which block starts each topic. Every entry is a block that already exists in
     the document and already reads like a heading (h3, "(أ)" line, or the short
     lead line); nothing here is written by hand, it only marks boundaries. */
  var TOPIC_START = {
    p1s8: [0, 27], p2s8: [0, 14, 33], p3s8: [3, 17, 25],
    p4s8: [0, 18], p5s8: [0, 7, 12], p6s8: [0, 1, 4, 5]
  };
  function isTopics(sec) { return !!(sec && sec.id && TOPIC_START[sec.id]); }
  function cleanTxt(s) { return String(s).replace(/[\u0001-\u0004]/g, '').replace(/\s+/g, ' ').trim(); }
  /* a verse glued inside a paragraph becomes a block of its own again. The words
     and their order are untouched: the \u0003..\u0004 markers are read as the
     boundary, and a '+' left over in front of one verse is dropped. */
  function expandInline(b) {
    if (!b || typeof b[1] !== 'string' || b[0] === 'table' || b[0] === 'tree') return [b];
    var rest = b[1], out = [];
    while (true) {
      var a = rest.indexOf('\u0003');
      if (a < 0) { if (rest.trim()) out.push([b[0], rest]); break; }
      var z = rest.indexOf('\u0004', a);
      if (z < 0) z = rest.length;
      var before = rest.slice(0, a), verse = rest.slice(a + 1, z).replace(/^\s*\+\s*/, '');
      if (before.trim()) out.push([b[0], before]);
      if (verse.trim()) out.push(['v', verse]);
      rest = rest.slice(z + 1);
    }
    return out.length ? out : [b];
  }
  /* a short numbered line such as "1- الثبات في الوصية الإلهية" is a sub-heading
     in the book's own layout, not a sentence. It only gets a style of its own;
     its words are not touched. */
  function isStep(x) {
    var t = plainOf(String(x)).replace(/\s+/g, ' ').trim();
    return t.length > 0 && t.length <= 34 &&
      /^[\u0660-\u0669\d]{1,2}\s*[-\u2013.]\s*\S/.test(t);
  }
  function blockItemHTML(b, i) {
    var t = b[0], x = b[1], html = '';
    if (t !== 'table' && t !== 'tree') html = boldify(x);
    if (t === 'table') return tblHTML(x, i, b[2] || '');
    if (t === 'tree') return '<div class="treewrap" data-i="' + i + '">' + kinHTML(x) + '</div>';
    if (t === 'v') return '<div class="v" data-i="' + i + '">' + html + '</div>';
    if (t === 'li') return '<div class="li" data-i="' + i + '"><span>' + html + '</span></div>';
    if (t === 'pre') return '<pre class="pre" data-i="' + i + '">' + html + '</pre>';
    if (t === 'p' && isStep(x)) return '<p class="p kstep" data-i="' + i + '">' + html + '</p>';
    return '<p class="p" data-i="' + i + '">' + html + '</p>';
  }
  function renderTopics(sec) {
    var starts = TOPIC_START[sec.id], out = '', i, j;
    for (i = 0; i < starts[0]; i++) {
      expandInline(sec.blocks[i]).forEach(function (nb) { out += blockItemHTML(nb, i); });
    }
    out += '<div class="topicsec">';
    for (i = 0; i < starts.length; i++) {
      var from = starts[i], to = (i + 1 < starts.length) ? starts[i + 1] : sec.blocks.length;
      var title = cleanTxt(sec.blocks[from][1]), body = '';
      for (j = from + 1; j < to; j++) {
        expandInline(sec.blocks[j]).forEach(function (nb) { body += blockItemHTML(nb, j); });
      }
      out += '<div class="tcard' + (i === 0 ? ' open' : '') + '">' +
        '<button class="tchead" type="button" aria-expanded="' + (i === 0 ? 'true' : 'false') + '">' +
        '<span class="tcnum">' + ar(i + 1) + '</span>' +
        '<span class="tctitle">' + esc(title) + '</span>' +
        '<svg class="tcch" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
        '</button><div class="tcbody">' + body + '</div></div>';
    }
    return out + '</div>';
  }
  function renderBlocks(sec) {
    if (isTopics(sec)) return renderTopics(sec);
    var deco = /خصائص|سمات|صفات/.test(sec.title || '');
    var out = [], open = false, buf = [];
    function flushCards() {
      if (buf.length >= 2) out.push('<div class="cards">' + buf.join('') + '</div>');
      else if (buf.length) out.push(buf.join(''));
      buf = [];
    }
    function closeGrp() { flushCards(); if (open) { out.push('</div></section>'); open = false; } }
    sec.blocks.forEach(function (b, i) {
      var t = b[0], x = b[1], html = '';
      if (t !== 'table' && t !== 'tree') html = boldify(x);
      if (t === 'h2' || t === 'h3') {
        closeGrp();
        out.push('<section class="grp"><' + t + ' class="' + t + ' h2tog" id="b' + i + '" data-i="' + i + '">' +
          html + '</' + t + '><div class="gbody">');
        open = true;
        return;
      }
      var item;
      if (t === 'table') item = tblHTML(x, i, b[2] || '');
      else if (t === 'tree') item = '<div class="treewrap" data-i="' + i + '">' + kinHTML(x) + '</div>';
      else if (t === 'v') item = '<div class="v" data-i="' + i + '">' + html + '</div>';
      else if (t === 'li') item = '<div class="li" data-i="' + i + '"><span>' + html + '</span></div>';
      else if (t === 'pre') item = '<pre class="pre" data-i="' + i + '">' + html + '</pre>';
      else if (t === 'p' && isStep(x)) item = '<p class="p kstep" data-i="' + i + '">' + html + '</p>';
      else item = '<p class="p" data-i="' + i + '">' + html + '</p>';

      if (deco && (t === 'li' || t === 'p')) {
        var plain = plainOf(x).trim();
        if (t === 'li' && plain.length <= 34) {
          flushCards();
          out.push('<div class="li tag" data-i="' + i + '"><span>' + html + '</span></div>');
          return;
        }
        var num = '', body = String(x);
        var m1 = body.match(/^\s*\(([\u0660-\u0669\d]{1,2})\)\s*/);
        var m2 = body.match(/^\s*([\u0660-\u0669\d]{1,2})\s*[\-\u2013.]\s*/);
        if (m1) { num = m1[1]; body = body.slice(m1[0].length); }
        else if (m2) { num = m2[1]; body = body.slice(m2[0].length); }
        if (plain.length <= (num ? 150 : 80)) {
          buf.push('<p class="p" data-i="' + i + '">' +
            (num ? '<b class="cnum">' + esc(num) + '</b>' : '') + boldify(body) + '</p>');
          return;
        }
      }
      flushCards();
      out.push(item);
    });
    closeGrp();
    return out.join('');
  }

  /* ---------------- routing ---------------- */
  var view = document.getElementById('view');
  var barTitle = document.getElementById('barTitle');
  var barKicker = document.getElementById('barKicker');
  var btnBack = document.getElementById('btnBack');
  var btnIndex = document.getElementById('btnIndex');
  var barProgress = document.getElementById('barProgress');
  var hist = [], pushed = [], navIntent = null;

  function curHash() {
    var h = location.hash.replace(/^#/, '');
    return h || '/';
  }
  function parse(h) {
    var q = {}, qi = h.indexOf('?');
    if (qi >= 0) {
      h.slice(qi + 1).split('&').forEach(function (kv) {
        if (!kv) return;
        var p = kv.split('=');
        q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
      });
      h = h.slice(0, qi);
    }
    var seg = h.split('/').filter(Boolean);
    var r = { q: q, raw: h };
    if (!seg.length) r.v = 'cover';
    else if (seg[0] === 's' && seg[1]) {
      r.v = 'study'; r.study = seg[1];
      if (seg[2] === 'p' && seg[3]) { r.v = 'part'; r.pid = seg[3]; }
      if (seg[2] === 'p' && seg[3] && seg[4] === 's' && seg[5]) { r.v = 'section'; r.pid = seg[3]; r.sid = seg[5]; }
    }
    else if (seg[0] === 'index') r.v = 'index';
    else if (seg[0] === 'search') r.v = 'search';
    else if (seg[0] === 'p' && seg[1]) {
      r.v = 'part'; r.pid = seg[1];
      if (seg[2] === 's' && seg[3]) { r.v = 'section'; r.sid = seg[3]; }
    } else r.v = 'cover';
    return r;
  }
  function nav(route, replace) {
    var h = '#' + route;
    if (curHash() === route) { render(); return; }
    navIntent = replace ? 'replace' : 'push';
    if (replace) location.replace(h);
    else location.hash = h;
  }
  function onHash() {
    var r = curHash();
    if (hist.length && hist[hist.length - 1] === r) { render(); return; }
    if (hist.length > 1 && hist[hist.length - 2] === r) {
      hist.pop(); pushed.pop(); navIntent = null; render(); return;
    }
    hist.push(r); pushed.push(navIntent !== 'replace'); navIntent = null;
    render();
  }
  function parentRoute(rt) {
    var sid = rt.study || (window.BOOK && window.BOOK.__id) || '';
    if (rt.v === 'part') return '/s/' + sid;
    if (rt.v === 'section') return '/s/' + sid + '/p/' + rt.pid;
    if (rt.v === 'index' || rt.v === 'search') return '/';
    return null;
  }

  /* ---------------- header ---------------- */
  function setHeader(kicker, title, backRoute) {
    barKicker.textContent = kicker;
    barTitle.textContent = title;
    var to = backRoute || '/';
    btnBack.disabled = false; btnBack.dataset.to = to;
    btnBack.style.visibility = 'visible';
    if (btnIndex) btnIndex.style.visibility = (parse(curHash()).v === 'index') ? 'hidden' : 'visible';
  }
  if (btnIndex) btnIndex.addEventListener('click', function () { nav('/index'); });
  btnBack.addEventListener('click', function () {
    var to = btnBack.dataset.to;
    if (!to) return;
    if (pushed.length && pushed[pushed.length - 1]) history.back();
    else nav(to, true);
  });

  /* ---------------- views ---------------- */
  function coverHTML() {
    var done = totalDone();
    var pos = load(K_POS, null);
    var resumeTxt = 'ابدأ القراءة', resumeSub = 'من أول قسم';
    var resumeRoute = '/p/' + BOOK.parts[0].id + '/s/' + BOOK.parts[0].sections[0].id;
    if (pos && pos.pid) {
      var p = partById(pos.pid);
      if (p) {
        var sc = secById(p, pos.sid);
        if (sc) {
          resumeTxt = 'متابعة القراءة';
          resumeSub = p.title + ' — ' + sc.s.title;
          resumeRoute = '/p/' + p.id + '/s/' + sc.s.id;
        }
      }
    }
    return '' +
      '<section class="cover">' +
        '<div class="plate"><div class="frame">' +
          '<h1>' + esc(BOOK.meta.title) + '</h1>' +
          '<div class="sub">' + esc(BOOK.meta.sub) + '</div>' +
          '<div class="orn"><i></i><b>❖</b><i></i></div>' +
          '<div class="author"><small>ساهم في إعدادها</small><strong><span class="credit-name">' + esc(BOOK.meta.author) + '</span></strong></div>' +
        '</div></div>' +
        '<div class="cta">' +
          '<a class="btn primary" href="#' + resumeRoute + '"><span class="stack">' + resumeTxt +
            '<small>' + esc(resumeSub) + '</small></span></a>' +
          '<div class="btnrow">' +
            '<a class="btn" href="#/index">الفهرس</a>' +
            '<a class="btn" href="#/search">بحث في الدراسة</a>' +
          '</div>' +
        '</div>' +
        '<div class="stats">' + (done ? 'قرأت ' + ar(done) + ' من ' + ar(TOTAL) + ' قسمًا' : secCount(TOTAL) + ' في ' + ar(BOOK.parts.length) + ' محورًا وملحقًا') + '</div>' +
      '</section>';
  }

  function indexHTML() {
    var html = '<div class="wrap"><div class="h2line"><h2>الفهرس</h2><span>' +
      ar(BOOK.parts.length) + ' محورًا وملحقًا · ' + secCount(TOTAL) + '</span></div><div class="plist">';
    BOOK.parts.forEach(function (p, i) {
      var done = partDone(p), n = p.sections.length;
      var pct = Math.round(done / n * 100);
      html += '<a class="pcard" href="#/s/' + (BOOK.__id||'') + '/p/' + p.id + '">' +
        '<span class="medal">' + ar(i + 1) + '</span>' +
        '<span><span class="ptitle">' + esc(p.title) + '</span>' +
        '<span class="pmeta">' + secCount(n) + ' · ' + (done ? 'قرأت ' + ar(done) : 'لم تبدأ') + '</span>' +
        '<span class="pbar"><i style="width:' + pct + '%"></i></span></span>' +
        '</a>';
    });
    return html + '</div></div>';
  }

  function partHTML(p) {
    var idx = BOOK.parts.indexOf(p);
    var done = partDone(p), n = p.sections.length;
    var firstUnread = null;
    for (var i = 0; i < p.sections.length; i++) { if (!isRead(p.sections[i].id)) { firstUnread = p.sections[i]; break; } }
    var target = firstUnread || p.sections[0];
    var label = done === 0 ? 'ابدأ من أول قسم' : (done === n ? 'أعد القراءة من البداية' : 'أكمل من أول قسم غير مقروء');
    var html = '<div class="wrap">' +
      '<div class="h2line"><h2>' + esc(p.title) + '</h2><span>' + secCount(n) + (done ? ' · قرأت ' + ar(done) : '') + '</span></div>' +
      '<div class="chiprow"><a class="chip" href="#/s/' + (BOOK.__id||'') + '/p/' + p.id + '/s/' + target.id + '">' + label + ' ←</a></div>' +
      '<div class="slist">';
    p.sections.forEach(function (s, i) {
      var rd = isRead(s.id);
      var h3n = 0;
      s.blocks.forEach(function (b) { if (b[0] === 'h3') h3n++; });
      html += '<a class="scard' + (rd ? ' sread' : '') + '" href="#/s/' + (BOOK.__id||'') + '/p/' + p.id + '/s/' + s.id + '">' +
        '<span class="snum">' + ar(i + 1) + '</span>' +
        '<span><span class="stitle">' + esc(s.title) + '</span>' +
        (h3n ? '<span class="smeta">' + (h3n === 1 ? 'عنوان فرعي' : h3n === 2 ? 'عنوانان فرعيان' : ar(h3n) + ' عناوين فرعية') + '</span>' : '') + '</span>' +
        '<span class="tick">' + (rd ? '✓' : '') + '</span></a>';
    });
    return html + '</div></div>';
  }

  function secNav(sec) {
    var heads = [];
    sec.blocks.forEach(function (b, i) {
      if (b[0] === 'h2' || b[0] === 'h3') heads.push([i, plainOf(b[1] || '').trim()]);
    });
    if (heads.length < 3) return '';
    var open = heads.length <= 6 ? ' open' : '';
    return '<details class="secnav"' + open + '><summary>محتويات القسم (' + ar(heads.length) + ')</summary>' +
      '<div class="secnav-list">' +
      heads.map(function (h) {
        return '<a class="jump" data-i="' + h[0] + '">' + esc(h[1]) + '</a>';
      }).join('') + '</div></details>';
  }
  function sectionHTML(p, sec, si) {
    var prev = si > 0 ? p.sections[si - 1] : null;
    var next = si < p.sections.length - 1 ? p.sections[si + 1] : null;
    var prevRoute = prev ? '/p/' + p.id + '/s/' + prev.id : null;
    var nextRoute, nextLabel = 'التالي', nextSub = '';
    if (next) { nextRoute = '/p/' + p.id + '/s/' + next.id; nextSub = next.title; }
    else {
      var np = BOOK.parts[BOOK.parts.indexOf(p) + 1];
      if (np) { nextRoute = '/p/' + np.id + '/s/' + np.sections[0].id; nextLabel = 'السفر التالي'; nextSub = np.title; }
    }
    var html = '<article class="reader" id="reader">' +
      '<div class="crumb">' + esc(p.title) + ' · القسم ' + ar(si + 1) + ' من ' + ar(p.sections.length) + '</div>' +
      '<h1 class="sechead">' + esc(sec.title) + '</h1>' +
      '<div class="rule"></div>' + secNav(sec) +
      '<div id="content">' + renderBlocks(sec) + '</div>' +
      '<div class="markdone"><button id="markBtn" class="' + (isRead(sec.id) ? 'on' : '') + '">' +
        (isRead(sec.id) ? '✓ تمت قراءة هذا القسم' : 'تحديد كمقروء') + '</button></div>' +
      '<nav class="endnav">' +
        (prevRoute ? '<a class="btn" href="#' + prevRoute + '">→ السابق<small>' + esc(prev.title) + '</small></a>' : '') +
        (nextRoute ? '<a class="btn primary" href="#' + nextRoute + '">' + nextLabel + ' ←<small>' + esc(nextSub) + '</small></a>' : '') +
      '</nav></article>';
    return html;
  }

  /* ---------------- search ---------------- */
  var SIDX = null;
  function blockText(b) {
    if (b[0] === 'table') return b[1].map(function (r) { return r.join(' '); }).join(' ');
    if (b[0] === 'tree') {
      var out = [];
      b[1].branches.forEach(function (br) {
        br.stages.forEach(function (st) { out.push(st.names.join(' ')); });
      });
      return out.join(' ') + ' ' + b[1].raw.join(' ');
    }
    return b[1];
  }
  function tidy(s) { return String(s).replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim(); }
  function buildIndex() {
    if (SIDX) return SIDX;
    SIDX = [];
    BOOK.parts.forEach(function (p, pi) {
      p.sections.forEach(function (s, si) {
        s.blocks.forEach(function (b, bi) {
          var txt = tidy(blockText(b));
          var nm = normMap(txt);
          SIDX.push({ pi: pi, si: si, bi: bi, txt: txt, n: nm.s, map: nm.map });
        });
      });
    });
    return SIDX;
  }
  /* a two-line excerpt around the match, widened with the neighbouring blocks
     so short blocks (sub-headings, list marks) still show real text */
  function snippetFor(e, qn) {
    var bl = BOOK.parts[e.pi].sections[e.si].blocks;
    var ctx = '', mainStart = 0, mainEnd = 0, cutA = false, cutB = false;
    if (e.bi > 0) {
      var pv = tidy(blockText(bl[e.bi - 1]));
      if (pv.length > 45) {
        var pc = pv.slice(pv.length - 45), ps = pc.indexOf(' ');
        pv = ps > -1 ? pc.slice(ps + 1) : pc;
        cutA = true;
      }
      ctx += pv + ' ';
    }
    mainStart = ctx.length;
    ctx += e.txt;
    mainEnd = ctx.length;
    if (e.bi < bl.length - 1) {
      var nx = tidy(blockText(bl[e.bi + 1]));
      if (nx.length > 120) {
        var nc = nx.slice(0, 120), ns = nc.lastIndexOf(' ');
        nx = ns > -1 ? nc.slice(0, ns) : nc;
        cutB = true;
      }
      ctx += ' ' + nx;
    }
    var nm = normMap(ctx), at = -1, from = 0, k;
    while ((k = nm.s.indexOf(qn, from)) >= 0) {
      if (at < 0) at = k;
      var raw = nm.map[k];
      if (raw >= mainStart && raw < mainEnd) { at = k; break; }
      from = k + 1;
    }
    if (at < 0) return esc(ctx.slice(0, 140));
    var oi = nm.map[at];
    var oend = nm.map[Math.min(at + qn.length - 1, nm.map.length - 1)] + 1;
    var a = Math.max(0, oi - 55), b = Math.min(ctx.length, oend + 150);
    if (a > 0) { var sp = ctx.indexOf(' ', a); if (sp > -1 && sp < oi) a = sp + 1; }
    if (b < ctx.length) { var sp2 = ctx.lastIndexOf(' ', b); if (sp2 > oend) b = sp2; }
    var lead = a > 0 || cutA, trail = b < ctx.length || cutB;
    return (lead ? '…' : '') + esc(ctx.slice(a, oi)) + '<mark>' + esc(ctx.slice(oi, oend)) + '</mark>' +
      esc(ctx.slice(oend, b)) + (trail ? '…' : '');
  }
  function searchHTML(q) {
    var out = '<div class="searchwrap"><div class="searchbar">' +
      '<input id="q" type="search" inputmode="search" autocomplete="off" placeholder="ابحث في الدراسة..." value="' + esc(q || '') + '"></div>';
    if (!q) {
      return out + '<div class="reshint">اكتب كلمة أو عبارة، والبحث يشمل كل أقسام الدراسة.</div></div>';
    }
    var qn = normMap(q).s;
    if (!qn) return out + '<div class="reshint">اكتب كلمة أو عبارة.</div></div>';
    var idx = buildIndex(), hits = [], count = 0, lastKey = '';
    for (var i = 0; i < idx.length && hits.length < 60; i++) {
      if (idx[i].n.indexOf(qn) < 0) continue;
      count++;
      var p = BOOK.parts[idx[i].pi], s = p.sections[idx[i].si];
      var key = p.id + '/' + s.id, head = '';
      if (key !== lastKey) {
        head = '<span class="rmeta">' + esc(p.title) + ' · ' + esc(s.title) + '</span>';
        lastKey = key;
      }
      hits.push('<a class="res ' + (head ? 'grp' : 'cont') + '" href="#/p/' + p.id + '/s/' + s.id +
        '?b=' + idx[i].bi + '&q=' + encodeURIComponent(q) + '">' +
        head + '<span class="rsnip">' + snippetFor(idx[i], qn) + '</span></a>');
    }
    out += '<div class="reshint">' + (hits.length ? ar(count) + ' نتيجة' + (count > hits.length ? ' (تظهر أول ' + ar(hits.length) + ')' : '') : 'لا نتائج لـ «' + esc(q) + '»') + '</div>';
    if (hits.length) out += '<div class="reslist">' + hits.join('') + '</div>';
    return out + '</div>';
  }
  function markFirstIn(root, qn) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var node, nodes = [];
    while ((node = walker.nextNode())) nodes.push(node);
    for (var i = 0; i < nodes.length; i++) {
      var t = nodes[i].nodeValue;
      var nm = normMap(t);
      var m = nm.s.indexOf(qn);
      if (m < 0) continue;
      var s0 = nm.map[m];
      var s1 = nm.map[Math.min(m + qn.length - 1, nm.map.length - 1)] + 1;
      try {
        var r = document.createRange();
        r.setStart(nodes[i], s0); r.setEnd(nodes[i], s1);
        var mk = document.createElement('mark');
        r.surroundContents(mk);
      } catch (e) { }
      return true;
    }
    return false;
  }

  /* ---------------- حركة التقليب بين الشاشات (v47) ---------------- */
  var OUTV = null, OUTR = null, LASTH = null, LASTRANK = 0;
  function reducedMotion() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  /* ---- وضع التقليب: curl (حافة مدوّرة) أو flat (طيّة مستوية) ---- */
  var FOLD_MODE = (function () {
    try {
      var m = location.search.match(/[?&]fold=(curl|flat)/);
      if (m) return m[1];
      var st = localStorage.getItem('khalas.fold');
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
        try { localStorage.setItem('khalas.fold', 'flat'); } catch (e) { }
      }
    });
  }
  function routeRank(rt) {
    if (rt.v === 'cover') return 0;
    if (rt.v === 'index' || rt.v === 'search') return 1000;
    if (rt.v === 'part') return 2000;
    if (rt.v === 'section') {
      var a = kbAll(), k = -1;
      for (var i = 0; i < a.length; i++) if (a[i].p.id === rt.pid && a[i].s.id === rt.sid) { k = i; break; }
      return 3000 + (k < 0 ? 0 : k);
    }
    return 0;
  }
  /* ورقة التقليب = الصفحة المعروضة كلها (قرار أبونا ١٧ ديسمبر ٢٠٢٦):
     عرض الشاشة كله، من تحت الهيدر الثابت لآخر الشاشة — مفيش شرايط
     ثابتة على الجنب ولا تحت. نفس الحساب في التطبيقات اللي بتقلب. */
  /* قرار أبونا: الورقة بتقلب من تحت الهيدر (false) ولا من أول بكسل (true) — سطر واحد */
  var PT_FULL_PAGE = true;
  function pageFrame() {
    var top = 0, bottom = window.innerHeight;
    var hd = document.getElementById('appbar');
    if (!PT_FULL_PAGE && hd) {
      var cs = getComputedStyle(hd);
      if (cs.position === 'fixed' || cs.position === 'sticky') {
        var hb = hd.getBoundingClientRect().bottom;
        if (hb > 0 && hb < bottom) top = Math.round(hb);
      }
    }
    return { top: top, left: 0, w: window.innerWidth, h: Math.max(160, bottom - top) };
  }
  /* بناخد صورة من الشاشة اللي بتخرج قبل ما نغيّرها */
  function captureView() {
    /* الورقة بقت صورة الشاشة كلها — المحرك في /shared/pageturn.js (١٧ ديسمبر ٢٠٢٦) */
    if (window.PageTurn) window.PageTurn.capture();
}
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
    /* المحتوى بيفضل في مكانه بالظبط جوه الورقة، والورقة نفسها بتاخد الشاشة كلها */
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

  function settleView(fwd) {
    /* التقليب كله في /shared/pageturn.js: لفة ٠→١٨٠° على صورة الشاشة كلها */
    OUTV = null; OUTR = null;
    if (window.PageTurn) window.PageTurn.play(fwd ? 1 : -1);
}

  /* ---------------- render ---------------- */
  var currentSec = null, io = null;
  /* ---- طبقة الدراسات: كل دراسة تتحمّل لوحدها (data2/<id>.js) ---- */
  var STUDIES = null, STUDIES_P = null;
  function loadStudies() {
    if (STUDIES_P) return STUDIES_P;
    STUDIES_P = fetch('data2/studies.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
      .then(function (j) { STUDIES = j; return j; });
    return STUDIES_P;
  }
  function loadStudy(id) {
    if (window.BOOK && window.BOOK.__id === id) return Promise.resolve(window.BOOK);
    if (LOADING_STUDY[id]) return LOADING_STUDY[id];
    LOADING_STUDY[id] = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = 'data2/' + id + '.js';
      sc.onload = function () {
        var st = window.STUDY;
        if (!st) return rej(new Error('no study'));
        st.__id = id; st.meta = st.meta || { title: st.title, series: 'الدراسات', sub: st.sub || '' };
        window.BOOK = st; BOOK = st; res(st);
      };
      sc.onerror = function () { rej(new Error('load fail')); };
      document.head.appendChild(sc);
    });
    return LOADING_STUDY[id];
  }
  var LOADING_STUDY = {};
  function studiesHTML() {
    var h = '<div class="wrap"><div class="h2line"><h2>الدراسات</h2><span>' +
      ar(STUDIES.length) + ' دراسة</span></div><div class="plist">';
    STUDIES.forEach(function (st, i) {
      h += '<a class="pcard" href="#/s/' + st.id + '"><span class="medal">' + ar(i + 1) + '</span>' +
        '<span><span class="ptitle">' + esc(st.title) + '</span>' +
        '<span class="pmeta">' + ar(st.parts) + ' محورًا · ' + ar(st.sections) + ' قسمًا</span></span></a>';
    });
    return h + '</div></div>';
  }
  function wireNotes(k) {
    var box = document.getElementById('notesBox');
    if (!box) return;
    var ta = document.getElementById('noteIn');
    var add = document.getElementById('noteAdd');
    if (add) add.addEventListener('click', function () {
      var v = (ta && ta.value || '').trim();
      if (!v) { if (ta) ta.focus(); return; }
      addNote(k, v);
      var list = document.getElementById('noteList');
      if (list) { var tmp = document.createElement('div'); tmp.innerHTML = notesBoxHTML(k); var nb = tmp.querySelector('#noteList'); if (nb) list.innerHTML = nb.innerHTML; wireNotes(k); }
      if (ta) ta.value = '';
    });
    box.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-del]') : null;
      if (!b) return;
      delNote(k, b.getAttribute('data-del'));
      var list = document.getElementById('noteList');
      if (list) { var tmp = document.createElement('div'); tmp.innerHTML = notesBoxHTML(k); var nb = tmp.querySelector('#noteList'); if (nb) list.innerHTML = nb.innerHTML; wireNotes(k); }
    });
  }
  function render() {
    var rt = parse(curHash());
    if (rt.study && (!window.BOOK || window.BOOK.__id !== rt.study)) {
      view.innerHTML = '<div class="wrap vload"><p>جارٍ تحميل الدراسة…</p></div>';
      loadStudy(rt.study).then(function () { render(); }).catch(function () {
        view.innerHTML = '<div class="wrap"><p>مش قادر أحمّل الدراسة.</p></div>';
      });
      return;
    }
    if (!STUDIES && (rt.v === 'cover' || rt.v === 'study')) {
      view.innerHTML = '<div class="wrap vload"><p>جارٍ التحميل…</p></div>';
      loadStudies().then(function () { render(); });
      return;
    }
    if (rt.v === 'cover' && STUDIES) {
      setHeader('الدراسات', 'الفهرس', null);
      view.innerHTML = studiesHTML();
      window.scrollTo(0, 0);
      return;
    }
    if (rt.v === 'study') {
      setHeader(BOOK.meta.title, 'المحاور', '/');
      view.innerHTML = indexHTML();
      window.scrollTo(0, 0);
      return;
    }
    var hNow = curHash(), rk = routeRank(rt), fwd = true;
    if (LASTH && LASTH !== hNow) { fwd = rk >= LASTRANK; captureView(); }
    LASTH = hNow; LASTRANK = rk;
    if (io) { io.disconnect(); io = null; }
    currentSec = null;

    if (rt.v === 'cover') {
      setHeader(BOOK.meta.series, BOOK.meta.title, null);
      view.innerHTML = coverHTML();
      window.scrollTo(0, 0);
    } else if (rt.v === 'index') {
      setHeader(BOOK.meta.title, 'الفهرس', '/');
      view.innerHTML = indexHTML();
      window.scrollTo(0, 0);
    } else if (rt.v === 'search') {
      setHeader(BOOK.meta.title, 'بحث', '/');
      view.innerHTML = searchHTML(rt.q.q || '');
      var inp = document.getElementById('q');
      if (inp) {
        inp.addEventListener('input', function () {
          var v = inp.value;
          clearTimeout(inp._t);
          inp._t = setTimeout(function () {
            history.replaceState(null, '', '#/search' + (v ? '?q=' + encodeURIComponent(v) : ''));
            hist[hist.length - 1] = curHash();
            var pos = inp.selectionStart;
            var r2 = parse(curHash());
            var scrollY = window.scrollY;
            view.innerHTML = searchHTML(r2.q.q || '');
            var i2 = document.getElementById('q');
            if (i2) { i2.value = v; i2.focus(); try { i2.setSelectionRange(pos, pos); } catch (e) { } }
            window.scrollTo(0, scrollY);
          }, 220);
        });
        if (!inp.value) inp.focus();
      }
    } else if (rt.v === 'part') {
      var p = partById(rt.pid);
      if (!p) { nav('/index', true); return; }
      setHeader(BOOK.meta.title, p.title, '/index');
      view.innerHTML = partHTML(p);
      window.scrollTo(0, 0);
    } else if (rt.v === 'section') {
      var pp = partById(rt.pid);
      if (!pp) { nav('/index', true); return; }
      var sc = secById(pp, rt.sid);
      if (!sc) { nav('/p/' + pp.id, true); return; }
      setHeader(pp.title, sc.s.title, '/s/' + (rt.study || '') + '/p/' + pp.id);
      view.innerHTML = sectionHTML(pp, sc.s, sc.i) + '<div class="wrap">' + notesBoxHTML(pp.id + '/' + sc.s.id) + '</div>';
      wireNotes(pp.id + '/' + sc.s.id);
      fitKin();
      fitTables();
      currentSec = sc.s;
      save(K_POS, { pid: pp.id, sid: sc.s.id, at: Date.now() });
      if (rt.q.b != null) {
        var bi = parseInt(rt.q.b, 10);
        var el = view.querySelector('[data-i="' + bi + '"]');
        if (el) {
          /* land on the match with its heading fully below the sticky header */
          var place = function () {
            var appbar = document.getElementById('appbar');
            var hh = appbar ? appbar.offsetHeight : 0;
            var vh = window.innerHeight || 800;
            var anchor = el, prev = el.previousElementSibling, hops = 0;
            while (prev && hops < 3) {
              if (prev.tagName === 'H3') { anchor = prev; break; }
              prev = prev.previousElementSibling; hops++;
            }
            var sy = window.scrollY || 0;
            var aTop = anchor.getBoundingClientRect().top + sy;
            var eTop = el.getBoundingClientRect().top + sy;
            var target = (anchor !== el && eTop - aTop <= vh * 0.7)
              ? aTop - hh - 14
              : eTop - Math.max(hh + 14, vh * 0.30);
            window.scrollTo(0, Math.max(0, target));
            /* never leave a block sliced by the sticky header */
            var content = document.getElementById('content');
            if (!content) return;
            var kids = content.children;
            for (var pass = 0; pass < 2; pass++) {
              var first = null;
              for (var i = 0; i < kids.length; i++) {
                var r = kids[i].getBoundingClientRect();
                if (r.bottom > hh + 2) { first = kids[i]; break; }
              }
              if (!first) break;
              var fr = first.getBoundingClientRect();
              if (fr.top >= hh - 1) break;
              var before = window.scrollY || 0;
              window.scrollTo(0, Math.max(0, before - (hh - fr.top + 6)));
              var mk = content.querySelector('mark');
              if (mk) {
                var mr = mk.getBoundingClientRect();
                if (mr.top < hh + 4 || mr.bottom > vh) { window.scrollTo(0, before); break; }
              }
            }
          };
          place();
          if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
          el.classList.add('flash');
          if (rt.q.q) markFirstIn(el, normMap(rt.q.q).s);
        } else window.scrollTo(0, 0);
      } else window.scrollTo(0, 0);
      setupSection(pp, sc.s, sc.i);
    }
    updateProgress();
    settleView(fwd);
  }

  function setupSection(p, s, si) {
    var btn = document.getElementById('markBtn');
    if (btn) {
      btn.addEventListener('click', function () {
        var on = !isRead(s.id);
        setRead(s.id, on);
        btn.className = on ? 'on' : '';
        btn.textContent = on ? '✓ تمت قراءة هذا القسم' : 'تحديد كمقروء';
      });
    }
    var sent = document.createElement('div');
    sent.style.height = '1px';
    view.appendChild(sent);
    var scrolled = false;
    var onScroll = function () { if (window.scrollY > 60) { scrolled = true; } };
    window.addEventListener('scroll', onScroll, { passive: true });
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (ents) {
        ents.forEach(function (e) {
          if (e.isIntersecting && scrolled && !isRead(s.id)) {
            setRead(s.id, true);
            if (btn) { btn.className = 'on'; btn.textContent = '✓ تمت قراءة هذا القسم'; }
            updateProgress();
          }
        });
      }, { threshold: 0.4 });
      io.observe(sent);
    }
  }

  function updateProgress() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.scrollY || doc.scrollTop || 0;
    barProgress.style.width = (max > 6 ? Math.min(100, Math.max(0, y / max * 100)) : 0) + '%';
    var t = document.getElementById('btnTop');
    if (t) t.style.opacity = y > 320 ? '1' : '.4';
  }

  /* ---------------- tools ---------------- */
  document.getElementById('fsPlus').addEventListener('click', function () { setFs(st.fs + 1); });
  document.getElementById('fsMinus').addEventListener('click', function () { setFs(st.fs - 1); });
  document.getElementById('fsPct').addEventListener('click', function () { setFs(BASE); });
  document.getElementById('lhPlus').addEventListener('click', function () { setLh(st.lh + 0.12); });
  document.getElementById('lhMinus').addEventListener('click', function () { setLh(st.lh - 0.12); });
  document.getElementById('btnNight').addEventListener('click', function () {
    st.night = document.documentElement.getAttribute('data-theme')!=='night'; /* ١٧ ديسمبر ٢٠٢٦: العكس من المعروض */ save(K_SET, st); applySettings();
  });
  document.getElementById('btnSnd').addEventListener('click', function () {
    st.snd = !st.snd; save(K_SET, st); applySettings();
    if (st.snd) { sfxLast = 0; turnSound(); }
  });
  /* صوت خفيف عند أزرار التنقّل بس */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#btnSnd')) return;
    if (t.closest('a[href^="#"], #btnBack, #btnIndex, #btnSearch')) turnSound();
  }, true);
  document.getElementById('btnSearch').addEventListener('click', function () { nav('/search'); });
  document.getElementById('btnTop').addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  view.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.rawtoggle') : null;
    if (!b) return;
    var pre = b.parentNode.querySelector('.rawpre');
    if (!pre) return;
    pre.hidden = !pre.hidden;
    b.textContent = pre.hidden ? 'النص الأصلي' : 'إخفاء النص الأصلي';
  });

  /* tap a heading to fold its group, tap a verse to mark it */
  view.addEventListener('click', function (e) {
    var j = e.target.closest ? e.target.closest('.jump') : null;
    if (j) {
      var tg = view.querySelector('#b' + j.getAttribute('data-i'));
      if (tg) {
        var gg = tg.closest('.grp');
        if (gg && gg.classList.contains('closed')) gg.classList.remove('closed');
        var yy = tg.getBoundingClientRect().top + window.pageYOffset - 150;
        window.scrollTo({ top: yy < 0 ? 0 : yy, behavior: 'smooth' });
      }
      return;
    }
    var tc = e.target.closest ? e.target.closest('.tchead') : null;
    if (tc) {
      var card = tc.parentNode, wrap = card.parentNode, was = card.classList.contains('open');
      Array.prototype.forEach.call(wrap.children, function (c) { c.classList.remove('open'); });
      if (!was) card.classList.add('open');
      Array.prototype.forEach.call(wrap.children, function (c) {
        var hh = c.querySelector('.tchead');
        if (hh) hh.setAttribute('aria-expanded', c.classList.contains('open') ? 'true' : 'false');
      });
      return;
    }
    var h = e.target.closest ? e.target.closest('.h2tog') : null;
    if (h) {
      var g = h.parentNode;
      if (g && g.classList.contains('grp')) g.classList.toggle('closed');
      return;
    }
    var v = e.target.closest ? e.target.closest('.v, .vi') : null;
    if (!v) return;
    var on = v.classList.contains('vsel');
    var sel = view.querySelectorAll('.vsel');
    for (var i = 0; i < sel.length; i++) sel[i].classList.remove('vsel');
    if (!on) v.classList.add('vsel');
  });

  /* ---------------- lineage: tap a name to hold its line ---------------- */
  view.addEventListener('click', function (e) {
    var kin = view.querySelector('.kin');
    if (!kin) return;
    var b = e.target.closest ? e.target.closest('.kname') : null;
    if (!b) {
      if (!e.target.closest || !e.target.closest('.kin')) {
        Array.prototype.forEach.call(kin.querySelectorAll('.on'), function (x) { x.classList.remove('on'); });
        kin.classList.remove('focus');
      }
      return;
    }
    var l = b.getAttribute('data-l'), was = b.classList.contains('on');
    Array.prototype.forEach.call(kin.querySelectorAll('.on'), function (x) { x.classList.remove('on'); });
    kin.classList.remove('focus');
    if (was) return;
    b.classList.add('on');
    kin.classList.add('focus');
    var ln = kin.querySelector('.kline[data-l="' + l + '"]');
    if (ln) ln.classList.add('on');
  });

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
    window.scrollTo({ top: f.getBoundingClientRect().top + window.pageYOffset - 120 });
    fitTables();
  }
  view.addEventListener('click', function (e) {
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
  view.addEventListener('keydown', function (e) {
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

  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  window.addEventListener('resize', function () { fitTables(); });
  window.addEventListener('hashchange', onHash);

  /* ---------------- keyboard / presenter remote ---------------- */
  function kbAll() {
    var out = [];
    BOOK.parts.forEach(function (p) {
      p.sections.forEach(function (s) { out.push({ p: p, s: s }); });
    });
    return out;
  }
  function kbFirst() {
    var a = kbAll();
    return a.length ? '/p/' + a[0].p.id + '/s/' + a[0].s.id : null;
  }
  function kbLast() {
    var a = kbAll();
    if (!a.length) return null;
    var z = a[a.length - 1];
    return '/p/' + z.p.id + '/s/' + z.s.id;
  }
  function kbStep(dir) {
    var rt = parse(curHash());
    if (rt.v === 'section') {
      var p = partById(rt.pid), si = -1;
      if (!p) return null;
      p.sections.forEach(function (s, i) { if (s.id === rt.sid) si = i; });
      if (si < 0) return null;
      if (dir > 0) {
        if (si < p.sections.length - 1) return '/p/' + p.id + '/s/' + p.sections[si + 1].id;
        var np = BOOK.parts[BOOK.parts.indexOf(p) + 1];
        return np ? '/p/' + np.id + '/s/' + np.sections[0].id : null;
      }
      if (si > 0) return '/p/' + p.id + '/s/' + p.sections[si - 1].id;
      return '/p/' + p.id;
    }
    if (rt.v === 'part') {
      var pp = partById(rt.pid);
      if (!pp) return null;
      return dir > 0 ? '/p/' + pp.id + '/s/' + pp.sections[0].id : '/index';
    }
    if (rt.v === 'cover') return dir > 0 ? kbFirst() : null;
    if (rt.v === 'index') return dir > 0 ? kbFirst() : '/';
    return null;
  }
  function kbTyping(el) {
    if (!el) return false;
    var t = (el.tagName || '').toLowerCase();
    return t === 'input' || t === 'textarea' || t === 'select' || el.isContentEditable === true;
  }
  function kbSpaceBlocked(el) {
    if (!el) return false;
    var t = (el.tagName || '').toLowerCase();
    return t === 'button' || t === 'input' || t === 'textarea' || t === 'select' || el.isContentEditable === true;
  }
  function kbAtTop() { return (window.scrollY || 0) <= 2; }
  function kbAtBottom() {
    var d = document.documentElement;
    return (window.scrollY || 0) + window.innerHeight >= d.scrollHeight - 4;
  }
  function kbJump(route, toBottom) {
    if (!route) return;
    nav(route);
    if (toBottom) setTimeout(function () { window.scrollTo(0, document.documentElement.scrollHeight); }, 90);
    else window.scrollTo(0, 0);
  }
  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (kbTyping(e.target)) return;
    var k = e.key || e.keyIdentifier || '';
    if (k === 'Esc') k = 'Escape';
    if (k === 'Spacebar') k = ' ';

    if (k === 'Escape') { e.preventDefault(); kbJump('/index'); return; }
    if (k === 'Home') { e.preventDefault(); kbJump('/', false); return; }
    if (k === 'End') { e.preventDefault(); kbJump(kbLast(), true); return; }

    var dir = 0;
    if (k === 'ArrowRight' || k === 'Right' || k === 'PageDown' || k === ' ' || k === 'Space') dir = 1;
    else if (k === 'ArrowLeft' || k === 'Left' || k === 'PageUp') dir = -1;
    if (!dir) return;
    if (k === ' ' && kbSpaceBlocked(e.target)) return;

    e.preventDefault();
    var vh = Math.max(120, window.innerHeight - 88);
    if (dir > 0) {
      if (!kbAtBottom()) { window.scrollBy(0, vh); return; }
      var nr = kbStep(1);
      if (nr) kbJump(nr, false);
      return;
    }
    if (!kbAtTop()) { window.scrollBy(0, -vh); return; }
    var pr = kbStep(-1);
    if (pr) kbJump(pr, false);
  }, true);

  /* ══════════════════════════════════════════════════════════════════
     ضغط على جنب الشاشة للتقليب (قرار أبونا ١٧ ديسمبر ٢٠٢٦)
     شمال الشاشة = الصفحة الجاية · يمينها = الصفحة اللي فاتت — الترتيب العربي
     (القراءة من اليمين للشمال). عرض المنطقة ٢٢٪ من عرض الشاشة، وبارتفاع
     المحتوى الظاهر. مش بتشتغل على زرار أو لينك أو حقل إدخال أو تحديد نص،
     ولا على سحب/تمرير، ولا على الهيدر/الفوتر الثابتين، ولا وفيه مودال مفتوح.
     ══════════════════════════════════════════════════════════════════ */
  function edgeTurn(opt) {
    var EDGE = 0.22, MOVED = 12, LONG = 600, GAP = 380;
    var down = null, last = 0;
    var SKIP = 'a,button,input,select,textarea,summary,label,[role="button"],[contenteditable="true"],' +
      '.btn,.vref,.vbox,.verse,.tfig,.choice,.choices,.reveal,.ansbox,.pbtn,.scard,.qitem,.tocn,' +
      '.rdpart,.rdidx,.rdbtn,.appbar,.bar,.foot,footer,header,.sheet,.sov,.dw,.datewheel,.modal,.updpill,.totop,.foldwrap';
    function inside(el, x, y) {
      var fr = pageFrame();
      if (y < fr.top - 2 || y > fr.top + fr.h + 2) return false;
      if (el && el.closest && el.closest(SKIP)) return false;
      return true;
    }
    function blocked() {
      try {
        if (opt.blocked && opt.blocked()) return true;
        var o = document.querySelector('[role="dialog"],.sheet:not([hidden]),.modal,.sov:not([hidden]),.dw,.datewheel');
        if (o) {
          var cs = getComputedStyle(o), r = o.getBoundingClientRect();
          if (r.width > 40 && r.height > 40 && cs.visibility !== 'hidden' && cs.opacity !== '0' && cs.display !== 'none') return true;
        }
      } catch (e) { }
      return false;
    }
    document.addEventListener('pointerdown', function (e) {
      if (e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) { down = null; return; }
      down = { x: e.clientX, y: e.clientY, t: Date.now(), el: e.target };
    }, true);
    document.addEventListener('pointercancel', function () { down = null; }, true);
    document.addEventListener('pointerup', function (e) {
      var d = down; down = null;
      if (!d) return;
      if (Date.now() - d.t > LONG) return;                                   /* ضغطة طويلة = تحديد نص */
      if (Math.abs(e.clientX - d.x) > MOVED || Math.abs(e.clientY - d.y) > MOVED) return;  /* سحب = تمرير */
      if (blocked() || !inside(d.el, d.x, d.y)) return;
      try { var s = window.getSelection(); if (s && String(s).length > 1) return; } catch (err) { }
      var w = window.innerWidth;
      if (!w) return;
      var dir = 0;
      if (d.x < w * EDGE) dir = 1;
      else if (d.x > w * (1 - EDGE)) dir = -1;
      if (!dir) return;
      var now = Date.now();
      if (now - last < GAP) return;
      last = now;
      /* بعد ما الضغطة نفسها تخلص، عشان ما تنقلش الصفحة تحت الإيد */
      setTimeout(function () {
        if (opt.go(dir)) { try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) { } }
      }, 0);
    }, true);
  }

  /* ---------------- boot ---------------- */
  BOOK.parts.forEach(function (p) { TOTAL += p.sections.length; });
  applySettings();

  /* ١٧ ديسمبر ٢٠٢٦: لو المستخدم غيّر وضع النظام والتطبيق مفتوح، نعيد التطبيق فورًا
     (applySettings بيقرا إعداد النظام لو مفيش اختيار متخزّن). */
  try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',function(){applySettings();});}catch(e){}
  var h0 = curHash();
  if (!location.hash) history.replaceState(null, '', '#/');
  hist.push(h0); pushed.push(false);
  render();
  updateProgress();
  /* جنب الشاشة بيقلّب لنفس الصفحة اللي بيوصلها الكيبورد والشريط */
  edgeTurn({
    blocked: function () { return !!(SHEET && !SHEET.hidden); },
    go: function (dir) { var r = kbStep(dir); if (!r) return false; kbJump(r, false); return true; }
  });

  /* تحديث تلقائي: تحديث عند كل تحميل + تفعيل فوري + reload مرة واحدة بس */
  if ('serviceWorker' in navigator) {
    var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
    var GUARD = 'khalas-sw-reloaded';
    function doReload() {
      if (!hadSW || reloaded) return;
      try { if (sessionStorage.getItem(GUARD)) return; sessionStorage.setItem(GUARD, '1'); } catch (e) { }
      reloaded = true;
      location.reload();
    }
    navigator.serviceWorker.addEventListener('controllerchange', doReload);
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function (reg) {
        /* متعملش update() فورًا بعد register: في أول زيارة الـSW لسه مش مثبّت، فبترمي
           "Failed to update a ServiceWorker ... Not found" وبتسقط الـregistration كلها.
           بنستنى ready (يعني اتثبّت واشتغل) وبعدها نتحقق من التحديث. */
        navigator.serviceWorker.ready.then(function () {
          setTimeout(function () { try { reg.update().catch(function(){}); } catch (e) { } }, 5000);
        }).catch(function () { });
        if (reg.waiting && navigator.serviceWorker.controller) { try { reg.waiting.postMessage('skip'); } catch (e) { } doReload(); }
        reg.addEventListener('updatefound', function () {
          var nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', function () {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) { try { nw.postMessage('skip'); } catch (e) { } doReload(); }
          });
        });
        document.addEventListener('visibilitychange', function () { if (!document.hidden) { try { reg.update().catch(function(){}); } catch (e) { } } });
        setInterval(function () { try { reg.update().catch(function(){}); } catch (e) { } }, 1800000);
        var n = 0, iv = setInterval(function () { n++; try { if (reg.waiting) { reg.waiting.postMessage('skip'); doReload(); } } catch (e) { } if (n > 15) clearInterval(iv); }, 1000);
      }).catch(function () { });
    });
  }

  /* صوت فتح التطبيق: بنجرّبه مرة واحدة. لو iOS منعه (قبل أول لمسة) بنسكت، وأول ضغطة بتشغّله */
  if (document.readyState === 'complete') setTimeout(openSound, 120);
  else window.addEventListener('load', function () { setTimeout(openSound, 120); });
})();
/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر ٢٠٢٦) */
(function () {
  var SEL = '.v';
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

