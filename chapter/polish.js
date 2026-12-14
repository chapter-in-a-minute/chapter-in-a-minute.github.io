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
    if (!el) return;
    var t = el.textContent || '';
    if (!t) return;
    var has = false;
    for (var i = 0; i < t.length; i++) { if (AR.indexOf(t.charAt(i)) >= 0) { has = true; break; } }
    if (!has) return;
    el.textContent = t.replace(/[\u0660-\u0669]/g, function (c) { return String(AR.indexOf(c)); });
  }
  function fixNumbers(root) {
    NUM_SEL.split(',').forEach(function (sel) {
      try { $$(sel, root || doc).forEach(latinDigits); } catch (e) { }
    });
  }

  /* ---------- قفل الشيتات عند تغيير الشاشة ---------- */
  function closeSheets() {
    $$('.shw.open').forEach(function (w) { w.classList.remove('open'); });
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
  var lastHash = location.hash, busy = false;
  function decorate(isRoute) {
    if (busy) return;
    busy = true;
    try {
      var main = $('#app main');
      if (main) {
        main.classList.remove('p-enter', 'p-tab');
        if (!reduce) { void main.offsetWidth; main.classList.add(isRoute ? 'p-enter' : 'p-tab'); }
        setTimeout(function () { try { main.classList.remove('p-enter', 'p-tab'); } catch (e) { } }, 900);
      }
      fixNumbers(doc);
      decorateSearchEmpty();
      decorateNoResults();
    } catch (e) { }
    busy = false;
  }

  /* الشاشة بتتبني بـ innerHTML جوه #app — بنراقب ده بدل ما نلمس app.js */
  function watch() {
    var app = doc.getElementById('app');
    if (!app) return setTimeout(watch, 120);
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { decorate(true); break; }
      }
    });
    mo.observe(app, { childList: true });
    var sres = doc.getElementById('sres');
    if (sres) {
      new MutationObserver(function () { decorateNoResults(); }).observe(sres, { childList: true });
    }
    /* #sst بيتغيّر نصه أثناء البحث — بنراقبه لوحده */
    var st = doc.getElementById('sst');
    if (st) new MutationObserver(function () { decorateNoResults(); }).observe(st, { childList: true, characterData: true, subtree: true });
  }

  addEventListener('hashchange', function () {
    if (location.hash === lastHash) return;
    lastHash = location.hash;
    closeSheets();          /* أي شيت مفتوح يتقفل مع الانتقال */
    setTimeout(function () { decorate(true); }, 30);
    setTimeout(function () { decorate(false); }, 600);
  });
  addEventListener('popstate', closeSheets);

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { watch(); decorate(true); });
  else { watch(); decorate(true); }
  setTimeout(function () { decorate(false); }, 1200);
})();
