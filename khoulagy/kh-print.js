/* ══════════════════════════════════════════════════════════════════════════
   kh-print.js — طباعة صفحة الخولاجي
   ٢٩ ديسمبر ٢٠٢٦ · على طريقة ورقة «عظات المناسبات» (oc-print.js):

   • زرار «طباعة» في سطر التوجيه فوق الصلاة + دايرة «طباعة» جوّه زر «المزيد».
   • الورقة بتتبني من الصفحة اللي على الشاشة بالحرف — مفيش نص جديد ولا ناقص.
   • العمودين: العربي ثلث والقبطي الثلثين (نفس نسبة القراءة).
   • المقاسات: A6 · A5 · A4 · Letter — هوامش ٥ مم من كل ناحية.
   • كل عنصر قطعة واحدة ما تتقسمش على صفحتين.
   ══════════════════════════════════════════════════════════════════════════ */
(function (w) {
  'use strict';

  /* ── مقاسات الورق (مم) ── */
  var DIM = { A6: [105, 148], A5: [148, 210], A4: [210, 297], Letter: [215.9, 279.4] };
  /* fs = متن، tfs = العنوان، m = الهامش (مم) — ٥ مم زي ورقة المناسبات */
  var GEOM = { A6: { fs: 6.6, tfs: 9.6, m: 5 }, A5: { fs: 8.2, tfs: 11.4, m: 5 }, A4: { fs: 10, tfs: 14, m: 5 }, Letter: { fs: 10, tfs: 14, m: 5 } };
  var ORDER = ['A6', 'A5', 'A4', 'Letter'];
  var KEY = 'khoulagy.print1';

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ── تحويل عنصر من صفحة القراءة لبلوك طباعة ── */
  function rolesToParas(root) {
    var rls = root.querySelectorAll('.rl');
    for (var i = 0; i < rls.length; i++) {
      var rl = rls[i];
      var cls = 'p';
      if (rl.classList.contains('rl-pr')) cls = 'p pr';
      else if (rl.classList.contains('rl-dk')) cls = 'p dk';
      else if (rl.classList.contains('rl-pp')) cls = 'p pp';
      var label = rl.querySelector('.rt');
      var lab = label ? label.textContent.trim() : '';
      var body = rl.textContent.replace(lab, '').trim();
      var p = el('p', cls, (lab ? '<b>' + esc(lab) + '</b> ' : '') + esc(body));
      rl.parentNode.replaceChild(p, rl);
    }
  }
  function clean(node) {
    var c = node.cloneNode(true);
    /* صناديق «النطق العربي»: نحتفظ بالنص وبنشيل سطر «اضغط لعرضها» */
    var trs = c.querySelectorAll('details.trbox');
    for (var t = 0; t < trs.length; t++) {
      var det = trs[t], ttl = det.querySelector('summary b'), body = det.querySelector('.trbody');
      var rep = document.createElement('div');
      rep.className = 'kp-tr';
      rep.innerHTML = '<p class="kp-tr-h"><b>' + (ttl ? ttl.textContent.trim() : 'النطق العربي') + '</b></p>' + (body ? body.innerHTML : '');
      det.parentNode.replaceChild(rep, det);
    }
    var junk = c.querySelectorAll('.legend,.chips,.chip,.rt,.nxbtn,.pgfoot,button,summary');
    for (var i = 0; i < junk.length; i++) {
      if (junk[i].classList && junk[i].classList.contains('rt')) continue;
      if (junk[i].parentNode) junk[i].parentNode.removeChild(junk[i]);
    }
    rolesToParas(c);
    var all = c.querySelectorAll('*');
    for (var j = 0; j < all.length; j++) {
      var e = all[j];
      for (var k = e.attributes.length - 1; k >= 0; k--) {
        var n = e.attributes[k].name;
        if (n !== 'class' && n !== 'lang' && n !== 'dir') e.removeAttribute(n);
      }
    }
    return c.innerHTML;
  }

  /* ── تجميع محتوى الصفحة من الشاشة ── */
  function collect() {
    var box = document.querySelector('#reading .bd-secb') || document.querySelector('.bd-secb');
    if (!box) return null;
    var blocks = [];
    for (var i = 0; i < box.children.length; i++) {
      var ch = box.children[i];
      if (ch.classList.contains('rub')) { blocks.push({ k: 'rub', t: ch.textContent.trim() }); continue; }
      if (ch.classList.contains('c2')) {
        var ar = ch.querySelector('.c2ar'), cp = ch.querySelector('.c2cp');
        if (!ar && !cp) continue;
        blocks.push({ k: 'row', ar: ar ? clean(ar) : '', cp: cp ? clean(cp) : '', script: !!(cp && cp.classList.contains('cop')) });
        continue;
      }
      var html = clean(ch);
      if (html.replace(/<[^>]*>/g, '').trim()) blocks.push({ k: 'p', html: html });
    }
    if (!blocks.length) return null;
    var tEl = document.querySelector('.bd-sh');
    var cEl = document.querySelector('.br-sec');
    var nEl = document.querySelector('.br-count');
    var sEl = document.querySelector('.bd-sc');
    var cur = document.querySelector('.br-title');
    var part = cur ? cur.textContent.trim() : (cEl ? cEl.textContent.trim() : '');
    var title = tEl ? tEl.textContent.trim() : 'الخولاجي';
    return {
      crumb: [part, title].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' › '),
      title: title,
      sub: [sEl ? sEl.textContent.trim() : '', nEl ? nEl.textContent.trim() : ''].filter(Boolean).join(' · '),
      blocks: blocks
    };
  }

  function open() {
    var doc = collect();
    if (!doc) { return; }
    try { sessionStorage.setItem(KEY, JSON.stringify(doc)); } catch (e) { }
    location.href = 'print.html';
  }

  /* ── محرّك الورقة ────────────────────────────────────────────────────── */
  function blocksOf(doc) {
    var out = [];
    (doc.blocks || []).forEach(function (b) {
      if (!b) return;
      if (b.k === 'rub') { out.push(el('div', 'kp-blk kp-rub', esc(b.t))); return; }
      if (b.k === 'row') {
        var two = !!(b.ar && b.cp);
        var row = el('div', 'kp-blk kp-row' + (two ? '' : ' solo'));
        if (!two) row.style.gridTemplateColumns = '1fr';
        if (b.ar) row.appendChild(el('div', 'kp-ar', b.ar));
        if (b.cp) row.appendChild(el('div', 'kp-cp' + (b.script ? ' cop' : ''), b.cp));
        out.push(row);
        return;
      }
      out.push(el('div', 'kp-blk kp-p', b.html));
    });
    return out;
  }

  function render(root, doc, paper) {
    if (!root || !doc) return 0;
    paper = DIM[paper] ? paper : 'A4';
    var g = GEOM[paper], d = DIM[paper];
    root.dataset.paper = paper;
    root.style.setProperty('--pw', d[0] + 'mm');
    root.style.setProperty('--ph', d[1] + 'mm');
    root.style.setProperty('--pm', g.m + 'mm');
    root.style.setProperty('--pfs', g.fs + 'pt');
    root.style.setProperty('--ptfs', g.tfs + 'pt');
    /* مقاس الورقة للطابعة نفسها — من غيره المتصفح بيطبع Letter/A4 الافتراضي */
    var pc = document.getElementById('kp-pagecss');
    if (!pc) { pc = document.createElement('style'); pc.id = 'kp-pagecss'; document.head.appendChild(pc); }
    pc.textContent = '@page{size:' + d[0] + 'mm ' + d[1] + 'mm;margin:0}';
    root.innerHTML = '';

    var blocks = blocksOf(doc);
    var head = el('div', 'kp-head',
      '<div class="kp-crumb">' + esc(doc.crumb || '') + '</div>' +
      '<div class="kp-title">' + esc(doc.title || '') + '</div>' +
      (doc.sub ? '<div class="kp-sub">' + esc(doc.sub) + '</div>' : ''));

    /* صفحة قياس: نفس عرض الورقة بالظبط */
    var mp = el('div', 'kp-page'), mb = el('div', 'kp-body');
    mp.appendChild(mb); root.appendChild(mp);
    var avail = mb.clientHeight;
    mb.appendChild(head);
    blocks.forEach(function (b) { mb.appendChild(b); });
    var headH = head.offsetHeight + 2.2 * 3.7795;
    var hs = blocks.map(function (b) { return b.offsetHeight + 2 * 3.7795; });

    /* التوزيع: نملأ صفحة صفحة، والعنوان في الأولى بس */
    var pages = [], cur = [], used = headH;
    for (var i = 0; i < hs.length; i++) {
      if (cur.length && used + hs[i] > avail) { pages.push(cur); cur = []; used = 0; }
      cur.push(i); used += hs[i];
    }
    if (cur.length) pages.push(cur);

    root.innerHTML = '';
    var made = [];
    pages.forEach(function (idx, n) {
      var pg = el('div', 'kp-page'), bd = el('div', 'kp-body');
      if (n === 0) bd.appendChild(head.cloneNode(true));
      idx.forEach(function (bi) { bd.appendChild(blocks[bi]); });
      pg.appendChild(bd);
      root.appendChild(pg);
      made.push(pg);
    });
    if (made.length > 1) {
      made.forEach(function (pg, n) { pg.appendChild(el('div', 'kp-foot', (n + 1) + ' / ' + made.length)); });
    }
    root.dataset.pages = String(made.length);
    return made.length;
  }

  w.KHPRINT = { DIM: DIM, GEOM: GEOM, ORDER: ORDER, render: render, open: open, collect: collect };

  /* ══ الجزء اللي جوّه التطبيق: زرار الطباعة في سطر التوجيه + دايرة في «المزيد» ══ */
  var ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7" rx="1.6"/><path d="M7 16h10v4H7z"/></svg>';
  function css() {
    if (document.getElementById('kh-print-css')) return;
    var s = document.createElement('style');
    s.id = 'kh-print-css';
    s.textContent = [
      '.kp-pbtn{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:0 14px;margin-inline-start:auto;',
      'background:#fff;border:2px solid #B08D3F;border-radius:999px;color:#6D2230;',
      'font:800 13.5px/1 "OccAmiri",system-ui,sans-serif;box-shadow:0 1px 2px rgba(20,40,50,.05);cursor:pointer}',
      '.kp-pbtn svg{width:17px;height:17px}',
      '.kp-pbtn:active{transform:scale(.96)}',
      'html[data-theme="dark"] .kp-pbtn,html[data-theme="night"] .kp-pbtn{background:#241D17;border-color:#D9B36A;color:#E8C98A}',
      '.br-orient{display:flex;align-items:center;gap:8px}',
      '.br-orient .kp-pbtn{margin-inline-start:auto}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }
  function inject() {
    css();
    var row = document.querySelector('.br-orient');
    if (row && !row.querySelector('.kp-pbtn')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'kp-pbtn'; b.innerHTML = ICON + '<span>طباعة</span>';
      b.setAttribute('aria-label', 'طباعة الصفحة');
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); open(); });
      row.appendChild(b);
    }
    var orbs = document.querySelector('.kt-orbs .kt-row2') || document.querySelector('.kt-orbs .kt-row');
    if (orbs && !orbs.querySelector('[data-kt="print"]')) {
      var c = document.createElement('button');
      c.type = 'button'; c.className = 'kt-c'; c.setAttribute('data-kt', 'print');
      c.innerHTML = '<span class="kt-orb">' + ICON + '</span><span class="kt-lb" aria-hidden="true">طباعة</span>';
      c.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); open(); });
      orbs.appendChild(c);
    }
  }
  function boot() {
    inject();
    var host = document.getElementById('view') || document.body;
    try {
      new MutationObserver(function () { inject(); }).observe(host, { childList: true, subtree: true });
    } catch (e) { }
    [300, 900, 2000].forEach(function (t) { setTimeout(inject, t); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
