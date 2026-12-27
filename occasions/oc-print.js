/* ===== محرك طباعة عظة المناسبات (OCPRINT) =====
   بيرسم العظة على ورق حقيقي: صفحة بمقاس A4 أو A5، هوامش ثابتة، والقطع بين
   العناصر بس (كل عنصر كامل ما يتقسمش على صفحتين). نفس الصفحة بتتفتح من دايرة
   «طباعة» اللي جوّه زر «المزيد» في التطبيق (print.html).
   اللي بيتطبع: اسم القسم · عنوان العظة · «عظة ن من م» · الهدف · الاتجاه ·
   العناصر بآياتها وشروحها · التدريب · الخاتمة. مفيش أي حاجة تانية. */
(function (w) {
  'use strict';

  var DIM = { A4: { w: 210, h: 297 }, A5: { w: 148, h: 210 } };
  /* fs = حجم النص، tfs = العنوان، m = الهامش (مم) */
  var GEOM = { A4: { fs: 10.6, tfs: 16.5, m: 14 }, A5: { fs: 8.9, tfs: 13.5, m: 11 } };
  var ORDER = ['A4', 'A5'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pageCss(paper) {
    var d = DIM[paper] || DIM.A4;
    return '@page{size:' + d.w + 'mm ' + d.h + 'mm;margin:0}';
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ── العناصر: كل عنصر قطعة واحدة ما تتقسمش ── */
  function buildBlocks(doc) {
    var out = [];
    var bl = (doc && doc.blocks) || [];
    bl.forEach(function (b) {
      if (!b || typeof b !== 'object') return;
      var wrap = el('div', 'op-blk');
      var head = String(b.s || '').trim();
      var isItem = !!(b.r || b.v);
      if (isItem) wrap.className = 'op-blk op-item';
      if (head) wrap.appendChild(el('h3', 'op-h', head));
      if (isItem && b.r) wrap.appendChild(el('div', 'op-ref', b.r));
      if (b.v) wrap.appendChild(el('p', 'op-v', b.v));
      if (b.x) wrap.appendChild(el('p', 'op-x', b.x));
      if (Array.isArray(b.l)) {
        var ul = el('ul', 'op-l');
        b.l.forEach(function (li) { ul.appendChild(el('li', null, li)); });
        wrap.appendChild(ul);
      }
      if (b.fq) {
        var f = el('p', 'op-fn');
        f.textContent = '«' + b.fq + '»' + (b.fsrc ? ' — ' + b.fsrc : '');
        wrap.appendChild(f);
      }
      if (b.sup) wrap.appendChild(el('p', 'op-fn', b.sup));
      if (wrap.childNodes.length) out.push(wrap);
    });
    return out;
  }

  function headNode(doc) {
    var h = el('div', 'op-head');
    var crumb = el('div', 'op-crumb');
    crumb.textContent = [doc.section, doc.title].filter(Boolean).join(' › ');
    h.appendChild(crumb);
    if (doc.count) {
      var sub = el('div', 'op-sub', 'عظة ' + (doc.idx + 1) + ' من ' + doc.count);
      h.appendChild(sub);
    }
    return h;
  }

  /* ── التوزيع: نضيف عنصر ورا عنصر، وأول ما الصفحة تفيض نفتح واحدة جديدة ── */
  function render(root, doc, paper) {
    if (!root || !doc) return null;
    paper = DIM[paper] ? paper : 'A4';
    var g = GEOM[paper];
    root.dataset.paper = paper;
    root.style.setProperty('--pw', DIM[paper].w + 'mm');
    root.style.setProperty('--ph', DIM[paper].h + 'mm');
    root.style.setProperty('--pm', g.m + 'mm');
    root.style.setProperty('--pfs', g.fs + 'pt');
    root.style.setProperty('--ptfs', g.tfs + 'pt');
    root.innerHTML = '';

    var pages = [];
    function newPage() {
      var pg = el('div', 'op-page');
      var bd = el('div', 'op-body');
      pg.appendChild(bd);
      root.appendChild(pg);
      pages.push({ pg: pg, bd: bd });
      return pages[pages.length - 1];
    }
    var cur = newPage();
    cur.bd.appendChild(headNode(doc));

    var blocks = buildBlocks(doc);
    function over(p) { return p.bd.scrollHeight > p.bd.clientHeight + 1; }
    blocks.forEach(function (b) {
      cur.bd.appendChild(b);
      if (!over(cur)) return;
      if (cur.bd.childNodes.length <= 2) return;      /* عنصر أطول من صفحة: نسيبه زي ما هو */
      cur.bd.removeChild(b);
      cur = newPage();
      cur.bd.appendChild(b);
    });

    /* صفحة أخيرة شبه فاضية (أقل من ٣٠٪): نصغّر شوية لحد ما تتلم */
    if (pages.length > 1) {
      var last = pages[pages.length - 1];
      var used = last.bd.scrollHeight, avail = last.bd.clientHeight;
      var tries = 0;
      while (pages.length > 1 && used < avail * 0.3 && tries++ < 12) {
        var fs = parseFloat(root.style.getPropertyValue('--pfs')) || g.fs;
        var tfs = parseFloat(root.style.getPropertyValue('--ptfs')) || g.tfs;
        if (fs <= g.fs * 0.82) break;
        root.style.setProperty('--pfs', (fs - 0.25).toFixed(2) + 'pt');
        root.style.setProperty('--ptfs', (tfs - 0.3).toFixed(2) + 'pt');
        /* نعيد التوزيع من الأول بالمقاس الجديد */
        var kids = [];
        pages.forEach(function (p) { while (p.bd.firstChild) kids.push(p.bd.removeChild(p.bd.firstChild)); });
        pages.forEach(function (p) { if (p.pg.parentNode) p.pg.parentNode.removeChild(p.pg); });
        pages.length = 0;
        cur = newPage();
        kids.forEach(function (k) {
          cur.bd.appendChild(k);
          if (!over(cur)) return;
          if (cur.bd.childNodes.length <= 2) return;
          cur.bd.removeChild(k);
          cur = newPage();
          cur.bd.appendChild(k);
        });
        last = pages[pages.length - 1];
        used = last.bd.scrollHeight; avail = last.bd.clientHeight;
      }
    }

    /* رقم الصفحة لو أكتر من واحدة */
    if (pages.length > 1) {
      pages.forEach(function (p, i) {
        var ft = el('div', 'op-foot', (i + 1) + ' / ' + pages.length);
        p.pg.appendChild(ft);
      });
    }
    root.dataset.pages = String(pages.length);
    return pages.length;
  }

  w.OCPRINT = { DIM: DIM, GEOM: GEOM, ORDER: ORDER, pageCss: pageCss, render: render };
})(window);
