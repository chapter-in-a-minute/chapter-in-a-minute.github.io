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

  /* ── التوزيع (٢٨ ديسمبر ٢٠٢٦): قياس واحد + ترتيب بالحساب ──
     النسخة الأولى كانت بتعيد توزيع كل البلوكات من الأول في كل محاولة تصغير (لحد ١٢ مرة)،
     وكل بلوك كان بياخد reflow لوحده — بطيء على الموبايل. دلوقتي: نحط البلوكات مرة واحدة
     في صفحة قياس، نقيس ارتفاع كل بلوك في لفة قراءة واحدة، نوزّع بالحساب، ولو الصفحة
     الأخيرة شبه فاضية نصغّر خطوة ونعيد القياس (٣ خطوات كتير). */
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

    var blocks = buildBlocks(doc);
    var head = headNode(doc);

    /* صفحة قياس واحدة: نفس عرض الصفحة ونفس المتغيرات، فالمقاسات حقيقية */
    var mPage = el('div', 'op-page');
    var mBody = el('div', 'op-body');
    mPage.appendChild(mBody);
    root.appendChild(mPage);
    mBody.appendChild(head);
    for (var i = 0; i < blocks.length; i++) mBody.appendChild(blocks[i]);

    var avail = mBody.clientHeight;
    /* الارتفاع + الهامش السفلي: getBoundingClientRect ما بيحسبش الهوامش، والهامش
       بيدخل في scrollHeight — من غيرها الصفحة بتطلع أطول من الورقة بـ٥٠px. */
    /* ٢٨ ديسمبر ٢٠٢٦ (عيب مقيس في النشر: الورق طلع صفحة واحدة والمحتوى اتقص):
       القياس بـgetBoundingClientRect جوّه حاوية عليها zoom بيرجّع px مصغّر، فالتوزيع
       بيحسب البلوكات أصغر من حقيقتها. offsetHeight مابيتأثرش بالـzoom، والقياس كله
       بيحصل والـzoom متصفّر — والـzoom بيتحسب بعد التوزيع. */
    root.style.setProperty('--pz', '1');
    function mh(el) {
      var cs = getComputedStyle(el);
      return (el.offsetHeight || 0) + (parseFloat(cs.marginBottom) || 0);
    }
    var headH = mh(head);
    /* لفة قراءة واحدة: كل الارتفاعات مرة واحدة (من غير أي كتابة بينهم = reflow واحد) */
    var hs = blocks.map(mh);

    function pack() {
      var out = [], cur = [], used = headH;
      for (var k = 0; k < hs.length; k++) {
        if (cur.length && used + hs[k] > avail + 0.5) { out.push(cur); cur = []; used = 0; }
        cur.push(k);
        used += hs[k];
      }
      if (cur.length) out.push(cur);
      return out;
    }
    var parts = pack();
    /* عنصر أطول من صفحة كاملة: نصغّر لحد ما يدخل (بحد أقصى ٦ خطوات، وأرضية ٧٢٪) */
    var big = 0;
    while (big < 6 && hs.some(function (h) { return h > avail - 1; })) {
      var f2 = parseFloat(root.style.getPropertyValue('--pfs')) || g.fs;
      if (f2 <= g.fs * 0.72) break;
      var t2 = parseFloat(root.style.getPropertyValue('--ptfs')) || g.tfs;
      root.style.setProperty('--pfs', (f2 - 0.4).toFixed(2) + 'pt');
      root.style.setProperty('--ptfs', (t2 - 0.45).toFixed(2) + 'pt');
      headH = mh(head);
      hs = blocks.map(mh);
      parts = pack();
      big++;
    }
    /* الصفحة الأخيرة أقل من ٣٠٪: نصغّر شوية — ٣ محاولات بس، وكل واحدة قياس واحد */
    var steps = 0;
    while (parts.length > 1 && steps < 3) {
      var lastUsed = 0, li = parts[parts.length - 1];
      for (var q = 0; q < li.length; q++) lastUsed += hs[li[q]];
      if (lastUsed >= avail * 0.3) break;
      var fs = parseFloat(root.style.getPropertyValue('--pfs')) || g.fs;
      var tfs = parseFloat(root.style.getPropertyValue('--ptfs')) || g.tfs;
      if (fs <= g.fs * 0.85) break;
      root.style.setProperty('--pfs', (fs - 0.3).toFixed(2) + 'pt');
      root.style.setProperty('--ptfs', (tfs - 0.35).toFixed(2) + 'pt');
      headH = mh(head);
      hs = blocks.map(mh);
      parts = pack();
      steps++;
    }

    /* التركيب النهائي: نفس الـnodes بتتنقل — مفيش إعادة بناء */
    root.innerHTML = '';
    var pages = parts.map(function (list, idx) {
      var pg = el('div', 'op-page');
      var bd = el('div', 'op-body');
      if (idx === 0) bd.appendChild(head);
      for (var j = 0; j < list.length; j++) bd.appendChild(blocks[list[j]]);
      pg.appendChild(bd);
      root.appendChild(pg);
      return pg;
    });
    if (pages.length > 1) {
      pages.forEach(function (pg, idx) {
        pg.appendChild(el('div', 'op-foot', (idx + 1) + ' / ' + pages.length));
      });
    }
    root.dataset.pages = String(pages.length);
    return pages.length;
  }

  w.OCPRINT = { DIM: DIM, GEOM: GEOM, ORDER: ORDER, pageCss: pageCss, render: render };
})(window);
