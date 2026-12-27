/* ═══════════════════════════════════════════════════════════════════
   polish.js — تفاصيل السلوك لتطبيق إصحاح X دقيقة (١٤ ديسمبر ٢٠٢٦)

   مفيش هنا أي ميزة جديدة ولا أي تغيير في المحتوى. اللي بيعمله:
   ١) دخول ناعم لكل شاشة، ولمسة واحدة بترجّع الشاشة لفوق.
   ٢) يقفل أي شيت مفتوح (آية / ضبط الكتابة) أول ما تتغيّر الشاشة —
      كان بيفضل مفتوح فوق الشاشة الجديدة.
   ٣) أرقام الواجهة كلها إنجليزية (كان فيه عدّادات عربية وإنجليزية مع بعض).
   ٤) حالات فاضية محترمة: بحث فاضي، بحث مفيش له نتائج، ومفيش مفضلة.
   بيشتغل لوحده: لو أي جزء فشل، الباقي بيكمّل.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__pChapter) return;
  window.__pChapter = 1;

  var doc = document;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || doc).querySelectorAll(s)); };
  var AR = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
  var reduce = false;
  try { reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }

  /* ---------- أرقام الواجهة إنجليزية ---------- */
  var NUM_SEL = '#app .cap,#app .card .dt,#app .bcard .bc,#app .pcn,#app .prv,#app .tc,#app .ptn,' +
    '#app .numref,#app .prow2 b,#app .pt .badge,#app #sst,#app .ptbar .ptn,#app .pcard .pcn,#app .chchip';
  function latinDigits(el) {
    if (!el || el.children.length) return;
    var t = el.textContent || '';
    if (!t) return;
    var has = false;
    for (var i = 0; i < t.length; i++) { if (AR.indexOf(t.charAt(i)) >= 0) { has = true; break; } }
    if (!has) return;
    el.textContent = t.replace(/[\u0660-\u0669]/g, function (c) { return String(AR.indexOf(c)); });
  }
  function fixNumbers(root) {
    try { latinizeDigits(root || doc); } catch (e) { }
    NUM_SEL.split(',').forEach(function (sel) {
      try { $$(sel, root || doc).forEach(latinDigits); } catch (e) { }
    });
  }

  /* ---------- كل الأرقام إنجليزي (قرار أبونا ١٩ ديسمبر ٢٠٢٦ ٢:٢٧ م) ----------
     أي رقم عربي-هندي في نص ظاهر بيتحوّل لاتيني: المفرد، والمدى «١-٢»، والقوايم «٣، ٥، ١٣».
     استثناءات: الاقتباسات الآبائية ونص الآية والترجمة الإنجليزية — ما تتلمسش.
     التحويل في اتجاه واحد (عربي→لاتيني) فمفيش إعادة رسم متكررة. */
  var ARD = '٠١٢٣٤٥٦٧٨٩';
  var SKIP = '.fqq,.sq,.squote,.kfv,.v,.kjvt,.apq,.aporig,.anc,[dir="ltr"],[lang="en"],pre,code';
  function toLatin(node) {
    var t = node.nodeValue || '';
    var n = t.replace(/[٠-٩]/g, function (d) { return String(ARD.indexOf(d)); });
    if (n !== t) node.nodeValue = n;
  }
  function latinizeDigits(root) {
    var host = root || doc;
    if (!host.querySelectorAll) return;
    var walker = doc.createTreeWalker(host, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !/[٠-٩]/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var list = [], x;
    while ((x = walker.nextNode())) list.push(x);
    for (var i = 0; i < list.length; i++) toLatin(list[i]);
  }
  /* ---------- قفل الشيتات عند تغيير الشاشة ---------- */
  function closeSheets() {
    $$('.shw.open').forEach(function (w) { w.classList.remove('open'); });
    $$('.pshw.open').forEach(function (w) { w.classList.remove('open'); });
    $$('.zsh.open').forEach(function (w) { w.classList.remove('open'); });
    try { doc.documentElement.style.overflow = ''; doc.body.style.overflow = ''; } catch (e) { }
  }

  /* ---------- توست صغير ---------- */
  var toastEl = null, toastT = 0;
  function toast(msg) {
    if (!toastEl) {
      toastEl = doc.createElement('div');
      toastEl.className = 'p-toast';
      toastEl.setAttribute('role', 'status');
      doc.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }

  /* ---------- اقتراحات البحث ---------- */
  var SUGG = ['رحمة', 'سلام', 'محبة', 'إيمان', 'خلاص', 'رجاء'];
  function chips(words, onPick) {
    var box = doc.createElement('div');
    box.className = 'p-chips';
    words.forEach(function (w) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'p-chip';
      b.textContent = w;
      b.addEventListener('click', function () { onPick(w); });
      box.appendChild(b);
    });
    return box;
  }
  function emptyState(icon, title, body) {
    var d = doc.createElement('div');
    d.className = 'p-empty';
    d.innerHTML = '<span class="p-ei" aria-hidden="true">' + icon + '</span>' +
      '<p class="p-et"></p><p class="p-eb"></p>';
    $('.p-et', d).textContent = title;
    $('.p-eb', d).textContent = body;
    return d;
  }

  /* شاشة البحث الفاضية: اقتراحات جاهزة بدل فراغ */
  function decorateSearchEmpty() {
    var sq = $('#sq');
    if (!sq) return;
    var host = sq.parentNode;
    if (host.querySelector('.p-sugg')) return;
    var hint = host.querySelector('.cap');
    var wrap = doc.createElement('div');
    wrap.className = 'p-sugg p-wrapped';
    var h = doc.createElement('p');
    h.className = 'p-sh';
    h.textContent = 'جرّب كلمة من دول';
    wrap.appendChild(h);
    wrap.appendChild(chips(SUGG, function (w) {
      sq.value = w;
      try { location.hash = '#/s/' + encodeURIComponent(w); } catch (e) { }
    }));
    if (hint && hint.parentNode) hint.parentNode.insertBefore(wrap, hint.nextSibling);
    else host.appendChild(wrap);
  }

  /* نتيجة البحث: «لا نتائج» بقت حالة مصمّمة، ومعاها اقتراحات */
  function decorateNoResults() {
    var st = $('#sst');
    if (!st || st.dataset.pDone) return;
    if ((st.textContent || '').indexOf('لا نتائج') < 0) return;
    st.dataset.pDone = '1';
    var res = $('#sres');
    var q = '';
    try { q = decodeURIComponent((location.hash.match(/^#\/s\/(.*)$/) || [])[1] || ''); } catch (e) { }
    var box = emptyState('⌕', 'مفيش نتائج لـ «' + q + '»', 'جرّب كلمة أقصر، أو كلمة من غير «ال» التعريف. البحث بيدوّر في الآيات والنقاط في كل الأسفار.');
    box.appendChild(chips(SUGG, function (w) {
      try { location.hash = '#/s/' + encodeURIComponent(w); } catch (e) { }
    }));
    st.style.display = 'none';   /* الكارت بيقول الرسالة، مش محتاجين سطر مكرر */
    if (res && res.parentNode) res.parentNode.insertBefore(box, res);
    else st.parentNode.appendChild(box);
  }

  /* المفضلة الفاضية: بدل ما الزرار يودّيه لشبكة الأسفار من غير سبب */
  doc.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-act="fav"]') : null;
    if (!b) return;
    if ($('#favsec')) return;
    ev.preventDefault();
    ev.stopPropagation();
    toast('لسه مفيش إصحاحات في المفضلة — افتح أي إصحاح واضغط ★');
  }, true);

  /* ---------- بعد كل رسم شاشة ---------- */
  /* ملاحظة (١٤ ديسمبر ٢٠٢٦): المراقب القديم كان بيتمسّك بعقد #sst و#sres وقت التحميل،
     وشاشة البحث بتتبني بعد كده بـ innerHTML، فالمراقب كان بيفضل معلّق في عقدة ميتة
     وحالة «لا نتائج» ما كانتش بتظهر. الحل: مراقب واحد على #app نفسه (subtree + نص)،
     فبيشوف أي تغيير في أي شاشة مهما كان طريق الوصول: كتابة من الشاشة، لينك مباشر،
     أو رجوع/تقدّم في المتصفح. */
  var raf = 0;
  function refresh() {
    try { ensureSearchBtn(); } catch (e) { }
    try { fixNumbers(doc); } catch (e) { }
    /* شريط الغلاف اتشال بقرار أبونا (١٤ ديسمبر ٢٠٢٦): الصفحة تبدأ باختيار الإصحاح والشبكة */
    try { markQuotes(doc); } catch (e) { }
    try { decorateSearchEmpty(); } catch (e) { }
    try { decorateNoResults(); } catch (e) { }
  }
  function schedule() {
    if (raf) return;
    raf = (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(function () {
      raf = 0;
      refresh();
    });
  }
  function enter() {
    var main = $('#app main');
    if (!main || reduce) return;
    main.classList.remove('p-enter');
    void main.offsetWidth;
    main.classList.add('p-enter');
    setTimeout(function () { try { main.classList.remove('p-enter'); } catch (e) { } }, 900);
  }

  var lastHash = location.hash;
  function routeChanged() {
    if (location.hash === lastHash) return;
    lastHash = location.hash;
    closeSheets();                 /* أي شيت مفتوح يتقفل مع الانتقال */
    enter();
    schedule();
    setTimeout(schedule, 150);
    setTimeout(schedule, 700);
  }

  function watch() {
    var app = doc.getElementById('app');
    if (!app) return setTimeout(watch, 120);
    new MutationObserver(function (muts) {
      var shellChanged = false;
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList' && m.target === app) shellChanged = true;
      }
      if (shellChanged) enter();
      schedule();
    }).observe(app, { childList: true, subtree: true, characterData: true });
    schedule();
  }


  /* ---------- بحث في شيت من تحت + أيقونة في الهيدر ---------- */
  var S = { w: null, q: null, st: null, res: null, tok: 0 };
  function escHTML(t) {
    return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function searchSheet() {
    if (S.w) return S.w;
    var w = doc.createElement('div');
    w.className = 'pshw';
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-modal', 'true');
    w.setAttribute('aria-label', 'بحث في الكتاب المقدس');
    w.innerHTML =
      '<div class="pshb"></div>' +
      '<div class="psh">' +
        '<div class="psh-h"><span class="psh-t">بحث في الكتاب المقدس</span>' +
        '<button class="psh-x" type="button" aria-label="إغلاق">✕</button></div>' +
        '<div class="psh-b">' +
          '<input class="psh-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="ابحث في الآيات والنقاط في كل الأسفار" aria-label="بحث">' +
          '<div class="psh-c"></div>' +
          '<p class="psh-st">اكتب كلمتين على الأقل.</p>' +
          '<div class="psh-r"></div>' +
        '</div>' +
      '</div>';
    doc.body.appendChild(w);
    S.w = w;
    S.q = $('.psh-q', w);
    S.st = $('.psh-st', w);
    S.res = $('.psh-r', w);
    S.panel = $('.psh', w);
    $('.pshb', w).addEventListener('click', closeSearch);
    $('.psh-x', w).addEventListener('click', closeSearch);
    $('.psh-c', w).appendChild(chips(SUGG, function (word) {
      S.q.value = word;
      runSearch(word);
    }));
    S.q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); runSearch(S.q.value); }
    });
    S.q.addEventListener('input', function () {
      if (!norm(S.q.value).trim()) {
        if (S.panel) S.panel.classList.remove('nores');
        S.res.innerHTML = '';
        S.st.textContent = 'اكتب كلمتين على الأقل.';
      }
    });
    S.res.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('.psh-row')) closeSearch();
    });
    return w;
  }
  function openSearch() {
    searchSheet();
    S.w.classList.add('open');
    try { doc.documentElement.style.overflow = 'hidden'; } catch (e) { }
    setTimeout(function () { try { S.q.focus(); } catch (e) { } }, 80);
  }
  function closeSearch() {
    if (!S.w) return;
    S.w.classList.remove('open');
    try { doc.documentElement.style.overflow = ''; } catch (e) { }
  }

  function runSearch(qRaw) {
    var q = String(qRaw || '').trim();
    var k = '';
    try { k = norm(q).trim(); } catch (e) { k = q; }
    S.res.innerHTML = '';
    if (k.length < 2) { S.st.textContent = 'اكتب كلمتين على الأقل.'; return; }
    if (typeof BOOKS === 'undefined' || !BOOKS.length || typeof getBook !== 'function') {
      closeSearch();
      location.hash = '#/s/' + encodeURIComponent(q);
      return;
    }
    var tok = ++S.tok, out = [], i = 0;
    if (S.panel) S.panel.classList.remove('nores');
    S.st.textContent = 'بيدوّر…';
    (function step() {
      if (tok !== S.tok) return;
      if (i >= BOOKS.length || out.length >= 20) return finish();
      var b = BOOKS[i++];
      S.st.textContent = 'بيدوّر في ' + b.name + '…';
      getBook(b).then(function (data) {
        if (tok !== S.tok) return;
        for (var j = 0; j < data.length && out.length < 20; j++) {
          var c = data[j];
          var pt = c.pts && c.pts.find(function (p) { return norm(p.t).indexOf(k) >= 0; });
          var v = pt ? null : (c.v || []).find(function (x) { return norm(x.t).indexOf(k) >= 0; });
          if (pt || v) {
            var body = String(pt ? pt.t : v.t).replace(/<[^>]*>/g, '');
            out.push('<a class="psh-row" href="#/b/' + b.id + '/' + (c.k != null ? c.k : c.n) + '">' +
              '<span class="psh-b2"><b class="psh-ref">' + escHTML(b.name) + ' ' + c.n + '</b>' +
              '<i class="psh-k">' + (pt ? 'نقطة' : 'آية ' + v.n) + '</i></span>' +
              '<span class="psh-tx">' + escHTML(body.slice(0, 160)) + (body.length > 160 ? '…' : '') + '</span></a>');
          }
        }
        S.res.innerHTML = out.join('');
        step();
      }).catch(function () { if (tok === S.tok) step(); });
    })();
    function finish() {
      if (tok !== S.tok) return;
      if (!out.length) {
        /* الكارت نفسه بيحمل الرسالة والاقتراحات — فبنخبّي صف الشرائح وسطر الحالة
           عشان المعلومة ما تتكررش ٣ مرات في نفس الشاشة (ملاحظة الناشر، ١٤ ديسمبر) */
        if (S.panel) S.panel.classList.add('nores');
        var box = emptyState('⌕', 'مفيش نتائج لـ «' + q + '»',
          'جرّب كلمة أقصر، أو كلمة من غير «ال» التعريف. البحث بيدوّر في الآيات والنقاط في كل الأسفار.');
        box.appendChild(chips(SUGG, function (word) { S.q.value = word; runSearch(word); }));
        S.res.appendChild(box);
      } else {
        S.st.textContent = out.length >= 20 ? 'أول 20 نتيجة' : out.length + ' نتيجة';
      }
    }
  }

  /* ---------- غلاف الإصحاح: لوحة كاملة بعرض الشاشة ---------- */
  var P_ORN = "url(\"data:image/svg+xml;utf8," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'>" +
    "<g fill='none' stroke='#a5811f' stroke-width='1'>" +
    "<path d='M32 8v16M24 16h16'/>" +
    "<path d='M32 40v16M24 48h16'/>" +
    "<path d='M8 32h16M16 24v16'/>" +
    "<path d='M40 32h16M48 24v16'/>" +
    "<rect x='24' y='24' width='16' height='16' transform='rotate(45 32 32)'/>" +
    "<path d='M0 0l8 8M64 0l-8 8M0 64l8-8M64 64l-8-8'/>" +
    "</g></svg>") + "\")";

  function chapterHero() {
    var main = $('#app main');
    if (!main || main.querySelector('.p-hero')) return;
    var h2 = main.querySelector('h2.ch-title');
    if (!h2) return;
    var pcn = main.querySelector('.pcard .pcn');
    var pcnTxt = pcn ? pcn.textContent.replace(/\s+/g, ' ').trim() : '';
    var mm = pcnTxt.match(/([0-9\u0660-\u0669]+)\s*من\s*([0-9\u0660-\u0669]+)/);
    var bookEl = $('#app header.top .ttlwrap h1');
    var book = bookEl ? bookEl.textContent.trim() : '';
    var cur = mm ? mm[1] : '', tot = mm ? mm[2] : '';
    var title = h2.textContent.trim();

    var el = doc.createElement('section');
    el.className = 'p-hero';
    el.setAttribute('aria-label', book + (cur ? ' — الإصحاح ' + cur : ''));
    el.innerHTML =
      '<span class="p-h-orn-l" aria-hidden="true"></span>' +
      '<span class="p-h-halo" aria-hidden="true"></span>' +
      '<span class="p-h-k">' + escHTML(book) + '</span>' +
      '<span class="p-h-n">' + escHTML(cur) + '</span>' +
      '<span class="p-h-of">' + (tot ? 'من ' + escHTML(tot) + ' إصحاحًا' : 'الإصحاح ' + escHTML(cur)) + '</span>' +
      '<span class="p-h-t">' + escHTML(title) + '</span>' +
      '<span class="p-h-prog" aria-hidden="true"><i></i></span>';
    var orn = el.querySelector('.p-h-orn-l');
    if (orn) orn.style.backgroundImage = P_ORN;

    var anchorEl = main.querySelector('.pcard.chpc') || main.firstElementChild;
    if (anchorEl && anchorEl.parentNode === main) main.insertBefore(el, anchorEl);
    else h2.parentNode.insertBefore(el, h2);
    h2.classList.add('p-h2-hidden');
    var appEl = doc.getElementById('app');
    if (appEl) appEl.classList.add('p-hero-page');

    var bar = el.querySelector('.p-h-prog i');
    var onScroll = function () {
      var y = window.scrollY || doc.documentElement.scrollTop || 0;
      el.classList.toggle('p-hero-min', y > 44);
      var max = Math.max(1, (doc.documentElement.scrollHeight || 1) - (window.innerHeight || 1));
      if (bar) bar.style.width = (Math.min(1, Math.max(0, y / max)) * 100).toFixed(1) + '%';
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- النقاط: تلوين الاقتباس لوحده (لون من الأربعة) ---------- */
  /* النقطة بتبدأ غالبًا باقتباس بين «...» وبعده الشرح. بنلفّ الاقتباس في span
     عشان ياخد لون النبيتي لوحده، والشرح يفضل بالحبر. مش بنلمس أي عنصر جوه
     النص (مراجع الآيات أزرار .ref) — النص بس. */
  function markQuotes(root) {
    var box = (root || doc).querySelector ? (root || doc).querySelector('#ptbox') : null;
    if (!box) return;
    var ps = box.querySelectorAll('.pt .ptx');
    for (var i = 0; i < ps.length; i++) {
      var el = ps[i];
      if (el.querySelector('.p-q')) continue;
      var nodes = el.childNodes;
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j];
        if (n.nodeType !== 3) continue;
        var t = n.nodeValue || '';
        var a = t.indexOf('«'), b = t.indexOf('»', a + 1);
        if (a < 0 || b < 0) continue;
        try {
          var range = doc.createRange();
          range.setStart(n, a);
          range.setEnd(n, b + 1);
          var span = doc.createElement('span');
          span.className = 'p-q';
          span.appendChild(range.extractContents());
          range.insertNode(span);
        } catch (e) { }
        break;
      }
    }
  }

  /* أيقونة البحث في الستارة — نفس مقاس وشكل أيقونات الهيدر */
  function ensureSearchBtn() {
    var wrap = $('#app header.top .wrap');
    if (!wrap || $('#pSrch', wrap)) return;
    var b = doc.createElement('button');
    b.className = 'tbtn p-srch';
    b.id = 'pSrch';
    b.type = 'button';
    b.setAttribute('aria-label', 'بحث في الكتاب المقدس');
    b.title = 'بحث في الكتاب المقدس';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/><path d="m16.1 16.1 4.2 4.2"/></svg>';
    b.addEventListener('click', openSearch);
    var zsb = $('#zsb', wrap);
    if (zsb && zsb.parentNode) zsb.parentNode.insertBefore(b, zsb.nextSibling);
    else wrap.appendChild(b);
  }

  addEventListener('hashchange', routeChanged);
  addEventListener('popstate', function () { closeSheets(); routeChanged(); schedule(); });

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { watch(); enter(); });
  else { watch(); enter(); }
  setTimeout(schedule, 900);
  setTimeout(schedule, 2500);      /* شبكة أمان لو البحث خلّص متأخر */
})();

/* ── أسماء الأسفار بالأبيض في كل الشاشات (طلب أبونا — ١٤ ديسمبر) ── */
(function () {
  var NAMES = null, timer = 0;
  function paint() {
    if (!NAMES) return;
    var root = document.getElementById('app') || document.body;
    var els = root.querySelectorAll('span,a,h1,h2,h3,h4,b,strong,div,p,small,li,button,em');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.children.length || el.classList.contains('p-bkn')) continue;
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (t && NAMES[t]) el.classList.add('p-bkn');
    }
  }
  function run() { clearTimeout(timer); timer = setTimeout(paint, 40); }
  (window.loadBooks ? window.loadBooks() : Promise.resolve(null))
    .then(function (d) {
      if (!d) return;
      NAMES = {};
      (d.books || []).forEach(function (b) { NAMES[b.name] = 1; });
      paint();
      var app = document.getElementById('app');
      if (app && window.MutationObserver) new MutationObserver(run).observe(app, { childList: true, subtree: true });
      addEventListener('hashchange', function () { setTimeout(paint, 120); setTimeout(paint, 600); });
      setTimeout(paint, 900); setTimeout(paint, 2400);
    })
    .catch(function () {});
})();

/* ── عدد أعمدة شبكة الإصحاحات: ٤ للسفر الأكبر من ٥٠ إصحاحًا، وإلا ٣ ── */
(function () {
  function cols() {
    var g = document.querySelector('.grid');
    if (!g) return;
    var n = g.querySelectorAll(':scope > .card, :scope > a.card').length;
    if (!n) return;
    var want = n > 50 ? '4' : '3';
    if (g.style.getPropertyValue('--p-cols') !== want) g.style.setProperty('--p-cols', want);
  }
  function run() { setTimeout(cols, 60); setTimeout(cols, 500); }
  addEventListener('hashchange', run);
  setTimeout(run, 1000); setTimeout(run, 2400);
  var app = document.getElementById('app');
  if (app && window.MutationObserver) new MutationObserver(function () { setTimeout(cols, 60); }).observe(app, { childList: true, subtree: true });
})();
