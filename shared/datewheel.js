/* ══════════════════════════════════════════════════════════════════
   datewheel.js — مكوّن عجلة التاريخ الموحّد لكل تطبيقات الموقع
   الشريك: /shared/datewheel.css
   الاستخدام:
     markup({id,label,values,sel,text})  → HTML عمود واحد
     mount(root, onChange)               → يربط السحب/الضغط/الكيبورد،
                                           وينادي onChange(kind, value)
     realign(root)                       → يرجّع كل عجلة على صفها المختار
   ══════════════════════════════════════════════════════════════════ */
(function () {
  var lastDragEnd = 0;   /* آخر سحب بالماوس: نمنع الكليك اللي بعده */
  'use strict';

  /* ══ التطبيق الحالي (٢٨ ديسمبر ٢٠٢٦) ══════════════════════════════════
     كبسولة الصف المختار بقت بيج من بالِت كل تطبيق، والـCSS بيعرف بالِت مين
     من data-dwapp على <html>. المكوّن واحد والتلات تطبيقات بتقراه، فبنحدد
     التطبيق من المسار هنا مرة واحدة قبل أي رسم. */
  try {
    var _p = location.pathname, _app = '';
    if (/^\/katamares\//.test(_p)) _app = 'katamares';
    else if (/^\/kapsulat\//.test(_p)) _app = 'kapsulat';
    else if (/^\/kapsula-editor\//.test(_p)) _app = 'kapsula-editor';
    if (_app) document.documentElement.setAttribute('data-dwapp', _app);
  } catch (e) {}

  /* PATCH80: scrollTop بوحدة الـlayout، و getBoundingClientRect بوحدة الشاشة.
     لو فيه CSS zoom على أي أب (عجلة صياغة جوّه حاوية zoom:.85) الرقمين بيختلفوا
     (34 ضد 28.89) فكل حساب index × rowH كان بيقصر → العجلة تنط لقدّام وتختار رقم غلط.
     هنا بنقسم على حاصل الـzoom، فالنتيجة بوحدة الـscrollTop. من غير zoom (باقي
     التطبيقات) الحاصل = 1 والرقم بيرجع زي ما هو بالظبط، مفيش أي تغيير في سلوكها. */
  var zoomOf = function (el) {
    var z = 1, n = el;
    while (n && n.nodeType === 1) {
      var zz = parseFloat(getComputedStyle(n).zoom);
      if (zz && zz > 0 && zz !== 1) z *= zz;
      n = n.parentElement;
    }
    return z;
  };
  var rowH = function (el) {
    if (!el) return 34;
    var h = el.getBoundingClientRect().height;
    if (!h) return el.offsetHeight || 34;
    var z = zoomOf(el);
    return z === 1 ? h : h / z;
  };

  function markup(o) {
    var items = o.values.map(function (v) {
      return '<button type="button" class="whi" role="option" data-v="' + v + '" aria-selected="' +
        (v === o.sel) + '" tabindex="-1">' + o.text(v) + '</button>';
    }).join('');
    return '<div class="whf"><span class="whl">' + o.label + '</span>' +
      '<div class="whw"><div class="wh" id="w-' + o.id + '" role="listbox" tabindex="0" aria-label="' + o.label +
      '" data-sel="' + o.sel + '"><div class="whs"></div>' + items + '<div class="whs"></div></div>' +
      '</div></div>';
  }

  /* ══ الكبسولة (٢٨ ديسمبر ٢٠٢٦) ══════════════════════════════════════
     شريط اختيار واحد مدوّر، عنصر واحد لكل حاوية .dw، بيقف على الصف اللي
     في النص وبيعدّي على كل الأعمدة — مش شريط لكل عمود. الجافاسكريبت بيرسمه
     لأن موضعه بيتحسب من ارتفاع الصف، والـCSS بيلوّنه (نهاري/ليلي). */
  function bandOf(dw) {
    var b = dw.querySelector(':scope > .dwband');
    if (!b) {
      b = document.createElement('span');
      b.className = 'dwband';
      b.setAttribute('aria-hidden', 'true');
      dw.appendChild(b);            /* آخر عنصر: عشان قواعد .whf:nth-child تفضل صح */
    }
    return b;
  }

  function paintBand(dw) {
    if (!dw || !dw.classList || !dw.classList.contains('dw')) return;
    var wh = dw.querySelector('.wh');
    var it = wh && wh.querySelector('.whi');
    var b = bandOf(dw);
    if (!wh || !it) { b.style.display = 'none'; return; }
    /* بنقيس بالركت (وحدات الشاشة) ونقسم على الـzoom، لأن top/height هنا بوحدات الـlayout.
       الكبسولة بتقف على الصف اللي في نص نافذة العجلة — مش بتتبع السكرول. */
    var cr = dw.getBoundingClientRect(), wr = wh.getBoundingClientRect(), ir = it.getBoundingClientRect();
    var z = zoomOf(dw) || 1;
    var rowH = ir.height || wr.height / 3;
    var top = (wr.top - cr.top) + Math.max(0, (wr.height - rowH) / 2);
    b.style.display = '';
    b.style.top = Math.round(top / z) + 'px';
    b.style.height = Math.round(rowH / z) + 'px';
  }

  function paintBands(root) {
    var r = root || document;
    if (r.querySelectorAll) {
      var list = r.querySelectorAll('.dw');
      for (var i = 0; i < list.length; i++) paintBand(list[i]);
    }
    if (r.classList && r.classList.contains('dw')) paintBand(r);
    else if (r.closest) { var p = r.closest('.dw'); if (p) paintBand(p); }
  }

  try {
    window.addEventListener('resize', function () { paintBands(document); });
    window.addEventListener('pageshow', function () { paintBands(document); });
  } catch (e) {}

  function realign(root) {
    (root || document).querySelectorAll('.wh').forEach(function (w) {
      var it = [].slice.call(w.querySelectorAll('.whi'));
      var i = it.findIndex(function (b) { return b.getAttribute('aria-selected') === 'true'; });
      if (i >= 0) w.scrollTo({ top: i * rowH(it[0]), behavior: 'auto' });
    });
    paintBands(root || document);
  }

  function mount(root, onChange) {
    (root || document).querySelectorAll('.wh').forEach(function (w) {
      var items = [].slice.call(w.querySelectorAll('.whi'));
      if (!items.length) return;
      var step = function () { return rowH(items[0]); };
      var at = Math.max(0, items.findIndex(function (b) { return b.getAttribute('aria-selected') === 'true'; }));
      var mark = function (i) { items.forEach(function (b, k) { b.setAttribute('aria-selected', k === i); }); at = i; paintBand(w.closest('.dw')); };
      var goTo = function (i, smooth) { w.scrollTo({ top: i * step(), behavior: smooth ? 'smooth' : 'auto' }); };
      requestAnimationFrame(function () { goTo(at, false); mark(at); });
      setTimeout(function () { paintBand(w.closest('.dw')); }, 120);
      var t = 0, user = false;
      ['touchstart', 'wheel', 'pointerdown', 'mousedown'].forEach(function (ev) {
        w.addEventListener(ev, function () { user = true; if (ev === 'touchstart') w.dataset.touch = '1'; }, { passive: true });
      });
      var rel = function () { w.dataset.touch = ''; };
      w.addEventListener('touchend', rel, { passive: true });
      w.addEventListener('touchcancel', rel, { passive: true });
      w.addEventListener('scroll', function () {
        clearTimeout(t);
        t = setTimeout(function fire() {
          if (!w.isConnected) return;   /* العجلة اتبدلت بعد إعادة الرسم: السكرول ده قديم */
          if (w.dataset.touch === '1') { t = setTimeout(fire, 120); return; }
          if (!user) return;
          user = false;
          var i = Math.max(0, Math.min(items.length - 1, Math.round(w.scrollTop / step())));
          if (i !== at) { mark(i); onChange(w.id.slice(2), +items[i].dataset.v); }
        }, 160);
      }, { passive: true });
      /* سحب بالماوس: المتصفح مش بيعمل سكرول للعنصر بالسحب، فبنعمله بإيدينا */
      var drag = null;
      w.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch' || !e.isPrimary || e.button !== 0) return;
        drag = { y: e.clientY, top: w.scrollTop, id: e.pointerId, moved: false };
      });
      w.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved) {
          if (Math.abs(e.clientY - drag.y) <= 4) return;
          drag.moved = true;
          w.style.scrollSnapType = 'none';
          try { w.setPointerCapture(e.pointerId); } catch (x) {}
        }
        w.scrollTop = drag.top - (e.clientY - drag.y);
      });
      var endDrag = function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var moved = drag.moved;
        drag = null;
        if (!moved) return;
        lastDragEnd = Date.now();
        clearTimeout(t); t = 0; user = false;
        w.style.scrollSnapType = '';
        var i = Math.max(0, Math.min(items.length - 1, Math.round(w.scrollTop / step())));
        if (i !== at) { mark(i); onChange(w.id.slice(2), +items[i].dataset.v); }
        else { goTo(at, true); }
      };
      w.addEventListener('pointerup', endDrag);
      w.addEventListener('pointercancel', endDrag);
      w.addEventListener('pointerleave', function (e) {
        if (drag && !drag.moved && e.pointerId === drag.id) drag = null;
      });
      w.addEventListener('click', function (e) {
        if (Date.now() - lastDragEnd < 450) return;
        var b = e.target.closest('.whi'); if (!b) return;
        var i = items.indexOf(b); mark(i); goTo(i, true); onChange(w.id.slice(2), +b.dataset.v);
      });
      w.addEventListener('keydown', function (e) {
        var k = e.key, i = at;
        if (k === 'ArrowDown') i = Math.min(items.length - 1, at + 1);
        else if (k === 'ArrowUp') i = Math.max(0, at - 1);
        else if (k === 'PageDown') i = Math.min(items.length - 1, at + 5);
        else if (k === 'PageUp') i = Math.max(0, at - 5);
        else if (k === 'Home') i = 0;
        else if (k === 'End') i = items.length - 1;
        else return;
        e.preventDefault(); mark(i); goTo(i, true); onChange(w.id.slice(2), +items[i].dataset.v);
      });
    });
  }

  /* بعد ما تتستّى الخطوط والأعمدة، الكبسولة بتتقاس تاني — أول قياس ممكن يكون قبل
     ما الـwebfont يحمّل فتتغيّر أطوال الصفوف */
  function mountAll(root, onChange) {
    mount(root, onChange);
    paintBands(root || document);
    requestAnimationFrame(function () { paintBands(root || document); });
    setTimeout(function () { paintBands(root || document); }, 350);
  }

  window.DateWheel = { markup: markup, mount: mountAll, realign: realign, rowH: rowH, paint: paintBands };
})();
