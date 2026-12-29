/* ===== محرك الطباعة — نفس محرك «عظات المناسبات» بالحرف (OCPRINT) =====
   بيرسم العظة على ورق حقيقي: صفحة بمقاس A4 أو A5، هوامش ثابتة، والقطع بين
   العناصر بس (كل عنصر كامل ما يتقسمش على صفحتين). نفس الصفحة بتتفتح من دايرة
   «طباعة» اللي جوّه زر «المزيد» في التطبيق (print.html).
   اللي بيتطبع: اسم القسم · عنوان العظة · «عظة ن من م» · الهدف · الاتجاه ·
   العناصر بآياتها وشروحها · التدريب · الخاتمة. مفيش أي حاجة تانية. */
(function (w) {
  'use strict';

  var DIM = { A6: { w: 105, h: 148 }, A5: { w: 148, h: 210 }, A4: { w: 210, h: 297 }, Letter: { w: 215.9, h: 279.4 } };
  /* fs = حجم النص، tfs = العنوان، m = الهامش (مم) */
  /* ٢٩ ديسمبر ٢٠٢٦ (طلب أبونا): هوامش ١ سم من كل ناحية على كل المقاسات،
     ومقاسين زيادة زي كاتامارس: A6 و Letter. */
  var GEOM = { A6: { fs: 6.9, tfs: 11, m: 5 }, A5: { fs: 8.9, tfs: 13.5, m: 5 }, A4: { fs: 10.6, tfs: 16.5, m: 5 }, Letter: { fs: 10.6, tfs: 16.5, m: 5 } };
  var ORDER = ['A6', 'A5', 'A4', 'Letter'];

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
      var sub = el('div', 'op-sub', (doc.countLabel || 'عظة ') + (doc.idx + 1) + ' من ' + doc.count);
      h.appendChild(sub);
    }
    return h;
  }

  /* ── التوزيع (٢٨ ديسمبر ٢٠٢٦): قياس واحد + ترتيب بالحساب ──
     النسخة الأولى كانت بتعيد توزيع كل البلوكات من الأول في كل محاولة تصغير (لحد ١٢ مرة)،
     وكل بلوك كان بياخد reflow لوحده — بطيء على الموبايل. دلوقتي: نحط البلوكات مرة واحدة
     في صفحة قياس، نقيس ارتفاع كل بلوك في لفة قراءة واحدة، نوزّع بالحساب، ولو الصفحة
     الأخيرة شبه فاضية نصغّر خطوة ونعيد القياس (٣ خطوات كتير). */
  function render(root, doc, paper) {
    if (!root || !doc) return null;
    paper = DIM[paper] ? paper : 'A4';
    var g = GEOM[paper], d = DIM[paper];
    var GAP = 4, COLS = 2;
    root.dataset.paper = paper;
    root.style.setProperty('--pw', d.w + 'mm');
    root.style.setProperty('--ph', d.h + 'mm');
    root.style.setProperty('--pm', g.m + 'mm');
    root.style.setProperty('--pfs', g.fs + 'pt');
    root.style.setProperty('--ptfs', g.tfs + 'pt');
    root.style.setProperty('--pgap', GAP + 'mm');
    root.innerHTML = '';

    var blocks = buildBlocks(doc), head = headNode(doc);
    var colW = (d.w - 2 * g.m - GAP) / COLS;        /* عرض العمود بالمليمتر */
    var avail = (d.h - 2 * g.m - 2) * 96 / 25.4;   /* ارتفاع العمود بالبكسل (−٢مم أمان) */

    /* صفحة قياس: جسمها بعرض عمود واحد، فالارتفاعات حقيقية بعد العمودين */
    var mPage = el('div', 'op-page');
    var mBody = el('div', 'op-body');
    mBody.style.width = colW + 'mm';
    mBody.style.height = 'auto';
    mPage.appendChild(mBody);
    root.appendChild(mPage);
    mBody.appendChild(head);
    for (var i = 0; i < blocks.length; i++) mBody.appendChild(blocks[i]);
    root.style.setProperty('--pz', '1');

    function mh(n) {
      var cs = getComputedStyle(n);
      return (n.offsetHeight || 0) + (parseFloat(cs.marginBottom) || 0);
    }
    var headH = mh(head), hs = blocks.map(mh);

    /* التوزيع: نملأ عمود لحد آخر ارتفاع، وبعدها العمود اللي بعده */
    function packCols() {
      var cols = [], cur = [], used = headH;
      for (var k = 0; k < hs.length; k++) {
        /* الصفحة الأولى أقصر بقيمة العنوان — العمودين الاتنين على نفس الصفحة */
        var cap = avail - (cols.length < 2 ? headH : 0);
        if (cur.length && used + hs[k] > cap + 0.5) { cols.push(cur); cur = []; used = 0; }
        cur.push(k);
        used += hs[k];
      }
      if (cur.length) cols.push(cur);
      return cols;
    }
    var cols = packCols();
    /* أكتر من صفحتين (٤ أعمدة) أو بلوك أطول من عمود: نصغّر لحد ما يظبط (أرضية ٧٠٪) */
    var guard = 0;
    while (guard++ < 8 && (cols.length > 4 || hs.some(function (h) { return h > avail - 1; }))) {
      var f2 = parseFloat(root.style.getPropertyValue('--pfs')) || g.fs;
      if (f2 <= g.fs * 0.70) break;
      var t2 = parseFloat(root.style.getPropertyValue('--ptfs')) || g.tfs;
      root.style.setProperty('--pfs', (f2 - 0.35).toFixed(2) + 'pt');
      root.style.setProperty('--ptfs', (t2 - 0.40).toFixed(2) + 'pt');
      headH = mh(head); hs = blocks.map(mh); cols = packCols();
    }

    /* موازنة: ننقل أول عنصر من العمود التاني للأول لو فيه مكان — الصفحة تطلع متوازنة */
    for (var b2 = 0; b2 + 1 < cols.length; b2 += 2) {
      var capA = avail - (b2 === 0 ? headH : 0);
      var usedA = (b2 === 0 ? headH : 0) + cols[b2].reduce(function (a, bi) { return a + hs[bi]; }, 0);
      while (cols[b2 + 1].length > 1) {
        var nx = cols[b2 + 1][0];
        if (usedA + hs[nx] > capA + 0.5) break;
        cols[b2].push(cols[b2 + 1].shift()); usedA += hs[nx];
      }
    }

    /* التركيب النهائي: صفحة = عمودين، والعنوان فوقهم بالعرض الكامل */
    root.innerHTML = '';
    var pages = [];
    for (var c = 0; c < cols.length; c += COLS) {
      var pg = el('div', 'op-page');
      var bd = el('div', 'op-body');
      if (c === 0) bd.appendChild(head);
      var wrap = el('div', 'op-cols');
      for (var j = c; j < Math.min(c + COLS, cols.length); j++) {
        var col = el('div', 'op-col');
        cols[j].forEach(function (bi) { col.appendChild(blocks[bi]); });
        wrap.appendChild(col);
      }
      bd.appendChild(wrap);
      pg.appendChild(bd);
      root.appendChild(pg);
      pages.push(pg);
    }
    if (pages.length > 1) {
      pages.forEach(function (pg, idx) { pg.appendChild(el('div', 'op-foot', (idx + 1) + ' / ' + pages.length)); });
    }
    root.dataset.pages = String(pages.length);
    return pages.length;
  }

  w.OCPRINT = { DIM: DIM, GEOM: GEOM, ORDER: ORDER, pageCss: pageCss, render: render };
})(window);
