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
      '<div class="band"></div></div></div>';
  }

  function realign(root) {
    (root || document).querySelectorAll('.wh').forEach(function (w) {
      var it = [].slice.call(w.querySelectorAll('.whi'));
      var i = it.findIndex(function (b) { return b.getAttribute('aria-selected') === 'true'; });
      if (i >= 0) w.scrollTo({ top: i * rowH(it[0]), behavior: 'auto' });
    });
  }

  function mount(root, onChange) {
    (root || document).querySelectorAll('.wh').forEach(function (w) {
      var items = [].slice.call(w.querySelectorAll('.whi'));
      if (!items.length) return;
      var step = function () { return rowH(items[0]); };
      var at = Math.max(0, items.findIndex(function (b) { return b.getAttribute('aria-selected') === 'true'; }));
      var mark = function (i) { items.forEach(function (b, k) { b.setAttribute('aria-selected', k === i); }); at = i; };
      var goTo = function (i, smooth) { w.scrollTo({ top: i * step(), behavior: smooth ? 'smooth' : 'auto' }); };
      requestAnimationFrame(function () { goTo(at, false); mark(at); });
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

  window.DateWheel = { markup: markup, mount: mount, realign: realign, rowH: rowH };
})();
