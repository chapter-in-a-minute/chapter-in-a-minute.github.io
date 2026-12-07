(function () {
  'use strict';

  var BOOK = window.BOOK;
  var D = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  var K_SET = 'part4.v1.settings', K_READ = 'part4.v1.read', K_POS = 'part4.v1.pos';
  var TOTAL = 0;

  function ar(n) { return String(n).replace(/\d/g, function (d) { return D[+d]; }); }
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
  if (!st) {
    st = { fs: BASE, lh: 1.7, night: false };
    save(K_SET, st);
  }
  if (typeof st.fs !== 'number' || !isFinite(st.fs)) st.fs = BASE;
  function applySettings() {
    document.documentElement.style.setProperty('--fs', st.fs + 'px');
    document.documentElement.style.setProperty('--lh', String(st.lh));
    document.documentElement.setAttribute('data-theme', st.night ? 'night' : 'day');
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', st.night ? '#151210' : '#f6efe0');
    var pct = document.getElementById('fsPct');
    if (pct) pct.textContent = ar(Math.round(st.fs / BASE * 100)) + '٪';
  }
  function setFs(v) { st.fs = Math.max(17, Math.min(38, v)); save(K_SET, st); applySettings(); }
  function setLh(v) { st.lh = Math.max(1.32, Math.min(2.2, Math.round(v * 100) / 100)); save(K_SET, st); applySettings(); }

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
      if (DIA.test(c)) continue;
      out += canon(c); map.push(i);
    }
    return { s: out, map: map };
  }

  /* ---------------- blocks -> html ---------------- */
  function tableHTML(rows) {
    var h = '<thead><tr>';
    for (var i = 0; i < rows[0].length; i++) h += '<th>' + esc(rows[0][i]) + '</th>';
    h += '</tr></thead><tbody>';
    for (var r = 1; r < rows.length; r++) {
      h += '<tr>';
      for (var c = 0; c < rows[r].length; c++) h += '<td>' + boldify(rows[r][c]) + '</td>';
      h += '</tr>';
    }
    return h + '</tbody>';
  }
  function kinHTML(tr) {
    function node(x, y, h, fs, txt, grp, cls) {
      return '<g class="knode' + (cls ? ' ' + cls : '') + '" data-g="' + grp + '" transform="translate(' + x + ',' + y + ')">' +
        '<rect x="-80" y="' + (-h / 2) + '" width="160" height="' + h + '" rx="' + Math.min(20, h / 2) + '"/>' +
        '<text font-size="' + fs + '">' + esc(txt) + '</text></g>';
    }
    function lab(x, y, txt, fs, cls) {
      return '<text class="klab' + (cls ? ' ' + cls : '') + '" x="' + x + '" y="' + y + '" font-size="' + fs + '">' + esc(txt) + '</text>';
    }
    function line(x1, y1, x2, y2, cls) {
      return '<line class="' + cls + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>';
    }
    function dia(x, y) {
      return '<path class="kdia" d="M' + x + ' ' + (y - 8) + 'L' + (x + 8) + ' ' + y + 'L' + x + ' ' + (y + 8) + 'L' + (x - 8) + ' ' + y + 'Z"/>';
    }

    var s = '<svg class="kin" viewBox="0 0 720 940" role="img" aria-label="daerat al-qaraba">';
    s += '<ellipse class="kring" cx="360" cy="470" rx="165" ry="300"/>';

    /* spokes from the centre */
    s += line(360, 431, 250, 116, 'kspoke tr');
    s += line(360, 431, 470, 116, 'kspoke tr');
    s += line(270, 470, 176, 276, 'kspoke');
    s += line(450, 470, 560, 276, 'kspoke tr');
    s += line(360, 509, 283, 764, 'kspoke tr');
    s += lab(292, 255, 'أب', 32, 'tr');
    s += lab(428, 255, 'أم', 32, 'tr');
    s += lab(216, 380, 'أخت', 32);
    s += lab(500, 340, 'نسيبة', 32, 'tr');
    s += lab(308, 700, 'نسيبة', 32, 'tr');

    /* centre */
    s += node(360, 470, 78, 36, 'مريم العذراء', 'centre', 'kcentre');

    /* parents */
    s += node(250, 80, 64, 33, 'يواقيم', 'top');
    s += node(470, 80, 64, 33, 'حنة', 'top');
    s += line(298, 80, 422, 80, 'kbond') + dia(360, 80);
    s += lab(360, 34, 'زوجان', 26, 'ksmall');

    /* sister's family */
    s += node(100, 250, 64, 33, 'مريم الأخرى', 'sister');
    s += node(100, 410, 64, 33, 'كلوبا', 'sister');
    s += line(100, 282, 100, 378, 'kbond') + dia(100, 330);
    s += lab(160, 330, 'زوجان', 26, 'ksmall');
    s += line(100, 442, 100, 486, 'kbr');
    s += line(55, 486, 165, 486, 'kbr');
    s += line(55, 486, 55, 498, 'kbr');
    s += line(165, 486, 165, 498, 'kbr');
    s += lab(56, 470, 'أولاد', 28, 'ksmall');
    s += line(165, 554, 165, 570, 'kbr');
    s += line(55, 554, 55, 570, 'kbr');
    s += node(165, 526, 56, 32, 'يعقوب', 'sons');
    s += node(55, 526, 56, 32, 'يهوذا', 'sons');
    s += node(165, 598, 56, 32, 'سمعان', 'sons');
    s += node(55, 598, 56, 32, 'يوسي', 'sons');

    /* Elizabeth's family */
    s += node(620, 250, 64, 33, 'اليصابات', 'eliz');
    s += node(620, 410, 64, 32, 'زكريا الكاهن', 'eliz');
    s += line(620, 282, 620, 378, 'kbond') + dia(620, 330);
    s += lab(680, 330, 'زوجان', 26, 'ksmall');
    s += line(620, 442, 620, 482, 'kbr');
    s += lab(652, 462, 'ابن', 28, 'ksmall');
    s += node(620, 514, 64, 32, 'يوحنا المعمدان', 'eliz');

    /* Salome's family */
    s += node(275, 800, 64, 33, 'سالومة', 'salome');
    s += node(455, 800, 64, 33, 'زبدي', 'salome');
    s += line(327, 800, 403, 800, 'kbond') + dia(365, 800);
    s += lab(365, 752, 'زوجان', 26, 'ksmall');
    s += line(360, 832, 360, 866, 'kbr');
    s += line(300, 866, 430, 866, 'kbr');
    s += line(300, 866, 300, 872, 'kbr');
    s += line(430, 866, 430, 872, 'kbr');
    s += lab(330, 852, 'ابنان', 28, 'ksmall');
    s += node(300, 900, 56, 32, 'يعقوب', 'zsons');
    s += node(430, 900, 56, 32, 'يوحنا', 'zsons');

    s += '</svg>';
    return '<div class="plate"><div class="plate-in">' + s +
      '<div class="kinleg">◇ المتقطّع: من التقليد أو الإنجيل، وليست من نص الكتاب</div>' +
      '</div>' +
      '<button class="rawtoggle" type="button">النص الأصلي</button>' +
      '<pre class="rawpre" dir="rtl" hidden>' +
      tr.raw.map(function (l) { return esc(l); }).join('\n') + '</pre>' +
      '</div>';
  }
  function fitKin() {
    var svg = view.querySelector('.kin');
    if (!svg) return;
    var nodes = svg.querySelectorAll('.knode');
    if (!nodes.length) return;
    var MINW = 90, MAXW = 176, PAD = 34, PADC = 44;
    var need = [], groups = {}, i, g, t;
    for (i = 0; i < nodes.length; i++) {
      g = nodes[i]; t = g.querySelector('text');
      var w = 0;
      try { w = t.getBBox().width; } catch (e) { w = 0; }
      if (!w) return;
      var n = Math.round(w + (g.classList.contains('kcentre') ? PADC : PAD));
      need.push(n);
      var k = g.getAttribute('data-g') || ('_' + i);
      if (!groups[k] || n > groups[k]) groups[k] = n;
    }
    var kk = Object.keys(groups);
    for (i = 0; i < kk.length; i++) {
      groups[kk[i]] = Math.max(MINW, Math.min(MAXW, groups[kk[i]]));
    }
    for (i = 0; i < nodes.length; i++) {
      g = nodes[i];
      var r = g.querySelector('rect');
      var key = g.getAttribute('data-g') || ('_' + i);
      var nw = Math.max(need[i], groups[key]);
      r.setAttribute('width', nw);
      r.setAttribute('x', -nw / 2);
    }
    if (document.fonts && document.fonts.ready && !fitKin._w) {
      fitKin._w = 1;
      document.fonts.ready.then(function () { fitKin(); });
    }
  }

  function renderBlocks(sec) {
    return sec.blocks.map(function (b, i) {
      var t = b[0], x = b[1];
      if (t === 'table') {
        return '<div class="tblwrap" data-i="' + i + '"><table class="tbl">' + tableHTML(x) + '</table></div>';
      }
      if (t === 'tree') {
        return '<div class="treewrap" data-i="' + i + '">' + kinHTML(x) + '</div>';
      }
      var html = boldify(x);
      if (t === 'v') return '<div class="v" data-i="' + i + '">' + html + '</div>';
      if (t === 'li') return '<div class="li" data-i="' + i + '"><span>' + html + '</span></div>';
      if (t === 'h3') return '<h3 class="h3" data-i="' + i + '">' + html + '</h3>';
      if (t === 'pre') return '<pre class="pre" data-i="' + i + '">' + html + '</pre>';
      return '<p class="p" data-i="' + i + '">' + html + '</p>';
    }).join('');
  }

  /* ---------------- routing ---------------- */
  var view = document.getElementById('view');
  var barTitle = document.getElementById('barTitle');
  var barKicker = document.getElementById('barKicker');
  var btnBack = document.getElementById('btnBack');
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
    if (rt.v === 'part') return '/index';
    if (rt.v === 'section') return '/p/' + rt.pid;
    if (rt.v === 'index' || rt.v === 'search') return '/';
    return null;
  }

  /* ---------------- header ---------------- */
  function setHeader(kicker, title, backRoute) {
    barKicker.textContent = kicker;
    barTitle.textContent = title;
    if (backRoute) { btnBack.disabled = false; btnBack.dataset.to = backRoute; }
    else { btnBack.disabled = true; btnBack.dataset.to = ''; }
    btnBack.style.visibility = backRoute ? 'visible' : 'hidden';
  }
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
          '<div class="author"><small>ساهم في إعدادها</small><strong>' + esc(BOOK.meta.author) + '</strong></div>' +
        '</div></div>' +
        '<div class="cta">' +
          '<a class="btn primary" href="#' + resumeRoute + '"><span class="stack">' + resumeTxt +
            '<small>' + esc(resumeSub) + '</small></span></a>' +
          '<div class="btnrow">' +
            '<a class="btn" href="#/index">الفهرس</a>' +
            '<a class="btn" href="#/search">بحث في الكتاب</a>' +
          '</div>' +
        '</div>' +
        '<div class="stats">' + (done ? 'قرأت ' + ar(done) + ' من ' + ar(TOTAL) + ' قسمًا' : secCount(TOTAL) + ' في ' + ar(BOOK.parts.length) + ' رسائل وأسفار') + '</div>' +
      '</section>';
  }

  function indexHTML() {
    var html = '<div class="wrap"><div class="h2line"><h2>الفهرس</h2><span>' +
      ar(BOOK.parts.length) + ' رسائل وأسفار · ' + secCount(TOTAL) + '</span></div><div class="plist">';
    BOOK.parts.forEach(function (p, i) {
      var done = partDone(p), n = p.sections.length;
      var pct = Math.round(done / n * 100);
      html += '<a class="pcard" href="#/p/' + p.id + '">' +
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
      '<div class="chiprow"><a class="chip" href="#/p/' + p.id + '/s/' + target.id + '">' + label + ' ←</a></div>' +
      '<div class="slist">';
    p.sections.forEach(function (s, i) {
      var rd = isRead(s.id);
      var h3n = 0;
      s.blocks.forEach(function (b) { if (b[0] === 'h3') h3n++; });
      html += '<a class="scard' + (rd ? ' sread' : '') + '" href="#/p/' + p.id + '/s/' + s.id + '">' +
        '<span class="snum">' + ar(i + 1) + '</span>' +
        '<span><span class="stitle">' + esc(s.title) + '</span>' +
        (h3n ? '<span class="smeta">' + (h3n === 1 ? 'عنوان فرعي' : h3n === 2 ? 'عنوانان فرعيان' : ar(h3n) + ' عناوين فرعية') + '</span>' : '') + '</span>' +
        '<span class="tick">' + (rd ? '✓' : '') + '</span></a>';
    });
    return html + '</div></div>';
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
      '<div class="rule"></div>' +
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
      '<input id="q" type="search" inputmode="search" autocomplete="off" placeholder="ابحث في الكتاب..." value="' + esc(q || '') + '"></div>';
    if (!q) {
      return out + '<div class="reshint">اكتب كلمة أو عبارة، والبحث يشمل كل أقسام الكتاب.</div></div>';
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

  /* ---------------- render ---------------- */
  var currentSec = null, io = null;
  function render() {
    var rt = parse(curHash());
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
      setHeader(pp.title, sc.s.title, '/p/' + pp.id);
      view.innerHTML = sectionHTML(pp, sc.s, sc.i);
      fitKin();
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
    st.night = !st.night; save(K_SET, st); applySettings();
  });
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

  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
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

  /* ---------------- boot ---------------- */
  BOOK.parts.forEach(function (p) { TOTAL += p.sections.length; });
  applySettings();
  var h0 = curHash();
  if (!location.hash) history.replaceState(null, '', '#/');
  hist.push(h0); pushed.push(false);
  render();
  updateProgress();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { });
    });
  }
})();
