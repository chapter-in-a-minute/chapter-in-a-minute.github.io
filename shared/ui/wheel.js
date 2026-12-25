/* wheel.js — بكرة الأرقام المشتركة لكل تطبيقات بيت أبويا (٢٣ ديسمبر ٢٠٢٦، طلب أبونا)
   بكرة تكبير: ٥٠ → ٢٠٠ خطوة ١ · بكرة تباعد: ١٫٠ → ٢٫٠ خطوة ٠٫١
   ٣ صفوف باينة، اللي في النص هو المختار، واللي فوقه وتحته باهتين.
   الاستخدام:
     box.innerHTML = BAWWhl.html('fs', 100) + BAWWhl.html('lh', 1.9);
     BAWWhl.init(box, function(kind, value){ ... احفظ القيمة ... });
   الملف ده لون-مستقل: بياخد لون النص من الحاوية (currentColor).

   ٢٥ ديسمبر ٢٠٢٦ — إصلاح تزامن البكرة (بند «بكرة» عند أبونا):
   البكرة كانت بتقف على أول عنصر في القايمة (٥٠٪ / ٠٫٨) بدل القيمة الحالية،
   لأن معالج السكرول كان بيقرا scrollTop=٠ وقت التخطيط (قبل ما البكرة تتستّى)
   وبيكتب aria-valuenow = أول قيمة وبيعلّم أول شريحة «on».
   الحل: البكرة ما تقبلش أي سكرول غير بعد ما تتستّى فعلاً (ready)، وبتتجاهل
   السكرول اللي إحنا عملناه بنفسنا (prog)، وبتقرا شرائحها من جديد كل مرة
   (التطبيقات بتعيد بناء المحتوى). */
(function () {
  /* ٢٥ ديسمبر ٢٠٢٦ (بند «بكرة» عند أبونا): البكرة بتعرض **القيمة الحقيقية**:
     - حجم الخط: النسبة المئوية لحجم النص عن حجمه الافتراضي (١٠٠٪ = الافتراضي، ١٣٠٪ = ١٣٠٪).
     - التباعد: نسبة ارتفاع السطر الحقيقية (line-height ÷ font-size) بخانتين — ١٫٤٠ يبقى «1.40».
     مفيش أي قسمة على ١٫٤ هنا: اللي بيطبّق هو اللي بيتعرض. */
  var SPEC = {
    fs: { min: 50, max: 200, step: 1, suffix: '%', label: 'حجم الخط' },
    lh: { min: 1.0, max: 2.2, step: 0.05, suffix: '', label: 'التباعد' }
  };
  function fmt(kind, v) {
    if (SPEC[kind].step < 0.1) return (Math.round(v * 100) / 100).toFixed(2);
    return SPEC[kind].step < 1 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v));
  }
  function toReal(kind, shown) { return kind === 'lh' ? Math.round(shown * 100) / 100 : Math.round(shown); }
  function toShown(kind, real) { return kind === 'lh' ? Math.round(real * 100) / 100 : Math.round(real); }

  function html(kind, value) {
    var sp = SPEC[kind];
    if (!sp) return '';
    var real = Number(value);
    if (!isFinite(real)) real = kind === 'fs' ? 100 : 1.4;   /* القيمة الحقيقية الافتراضية = ١٠٠٪ / ١٫٠ */
    var cur = Math.min(sp.max, Math.max(sp.min, toShown(kind, real)));
    real = toReal(kind, cur);                                 /* aria-valuenow = القيمة الحقيقية */
    var h = '<div class="whl" data-whl="' + kind + '" tabindex="0" role="spinbutton" aria-label="' + sp.label +
      '" aria-valuemin="' + sp.min + '" aria-valuemax="' + sp.max + '" aria-valuenow="' + real + '" style="visibility:hidden"><div class="whl-in">';
    for (var v = sp.min; v <= sp.max + 1e-9; v += sp.step) {
      var num = fmt(kind, v);
      h += '<span data-v="' + num + '">' + num + sp.suffix + '</span>';
    }
    return h + '</div></div>';
  }

  function init(root, onChange) {
    var scope = root || document;
    var all = scope.querySelectorAll('.whl');
    for (var w = 0; w < all.length; w++) {
      (function (box) {
        if (box.__bawWired) return;
        box.__bawWired = 1;
        /* ٢٥ ديسمبر ٢٠٢٦ — دفاع ذاتي: الستارة كانت بتحط overflow:hidden على البكرة نفسها
           بأمر inline على أي شاشة أصغر من ٤٢٠ بكسل، فالبكرة تترسم وتظهر لكن مش قادرة تتحرك.
           البكرة بترجّع حق السكرول لنفسها دايمًا، فمهما كان اللي بيحطها مش هيموتها. */
        var heal = function () { try { box.style.setProperty("overflow-y", "auto", "important"); box.style.setProperty("overflow-x", "hidden", "important"); } catch (e) { } };
        heal();
        try { window.addEventListener("resize", heal); } catch (e) { }

        var kind = box.getAttribute('data-whl');
        var sp = SPEC[kind];
        if (!sp) return;

        /* الشرائح بتتقرا من جديد كل مرة: التطبيقات بتعيد بناء محتوى البكرة،
           والمراجع القديمة بتفضل لصفوف اتشالت من الشجرة. */
        var items = function () {
          var inner = box.querySelector('.whl-in');
          return inner ? [].slice.call(inner.children) : [];
        };
        var rowH = function () { var a = items(); return a.length ? a[0].offsetHeight : 0; };
        var ready = false;   /* اتستّت على قيمتها الحقيقية مرة واحدة على الأقل */
        var prog = 0;        /* إحنا اللي بنحرّك السكرول دلوقتي — مش المستخدم */

        var mark = function (i) {
          var a = items();
          for (var k = 0; k < a.length; k++) a[k].classList.toggle('on', k === i);
        };
        var idxOfAria = function () {
          var an = Number(box.getAttribute('aria-valuenow'));
          if (!isFinite(an)) return -1;
          var a = items();
          if (!a.length) return -1;
          var s0 = toShown(kind, an);
          return Math.max(0, Math.min(a.length - 1, Math.round((s0 - sp.min) / sp.step)));
        };
        /* ستّ البكرة على قيمتها الحقيقية. بترجّع true لو الموضع ثبت فعلاً. */
        var place = function () {
          var h = rowH();
          if (!h) return false;                 /* لسه مش متخطّطة */
          var i = idxOfAria();
          if (i < 0) return false;              /* مفيش قيمة معروفة */
          var target = i * h;
          prog++;
          box.scrollTop = target;
          var landed = Math.abs(box.scrollTop - target) <= 2;
          prog--;
          if (!landed) return false;
          mark(i);
          box.style.visibility = 'visible';
          ready = true;
          return true;
        };

        /* التطبيق يقدر يرجّع البكرة لقيمة معيّنة بعد ما يطبّقها (مثلًا لو التطبيق
           بيسقّف القيمة على مداه) — المعروض يفضل مطابق للمطبّق. */
        box.__bawSet = function (real) {
          if (real == null || !isFinite(Number(real))) return;
          box.setAttribute('aria-valuenow', String(real));
          place();
        };
        place();
        try { requestAnimationFrame(function () { place(); requestAnimationFrame(place); }); } catch (e) { }
        try { window.addEventListener('load', place, { once: true }); } catch (e) { }
        try { window.addEventListener('pageshow', place); } catch (e) { }
        try { document.addEventListener('visibilitychange', function () { if (!document.hidden) place(); }); } catch (e) { }
        setTimeout(place, 700); setTimeout(place, 1500);
        setTimeout(place, 4000);   /* آخر محاولة عادية */
        setTimeout(function () {    /* آخر ملجأ: لو لسه مخفية بعد ٦ ثواني نوريها بأي موضع */
          if (getComputedStyle(box).visibility !== 'visible') {
            var i = idxOfAria();
            var h = rowH() || 24;
            if (i >= 0) { prog++; box.scrollTop = i * h; prog--; mark(i); }
            box.style.visibility = 'visible';
            ready = true;
          }
        }, 6000);
        /* شريط مستخبي وقت التخطيط (زي شريط أدوات عقيدة ورا ⚙)
           — نستنى لحد ما يظهر ونظبط المكان، وإلا البكرة تفضل على أول قيمة */
        (function waitShown(n) {
          if (box.offsetHeight && rowH()) {
            place();
            if (getComputedStyle(box).visibility === 'visible') return;
          }
          if (n > 30) return;
          setTimeout(function () { waitShown(n + 1); }, 200);
        })(0);
        /* ResizeObserver على الصف الأول: البكرة ما تتستّاش غير لما الصف ياخد ارتفاعه */
        try {
          if (window.ResizeObserver) {
            new ResizeObserver(function () { if (!ready) place(); }).observe(box);
          }
        } catch (e) { }
        /* التطبيق بيعيد بناء محتوى البكرة (innerHTML جديد) — نعيد الستّ عليه */
        try {
          if (window.MutationObserver) {
            new MutationObserver(function () { place(); }).observe(box, { childList: true, subtree: true });
          }
        } catch (e) { }

        /* ══ حركة المستخدم بس هي اللي بتغيّر القيمة ══
           أي سكرول مش جاي من لمسة/عجلة/كيبورد = إعادة تخطيط (التطبيق بيعيد بناء
           الشريط أو بيغيّر مقاس) — بنرجّع البكرة لمكانها بدل ما نكتب أول قيمة. */
        var tmr = null, userTs = -1e9;   /* -1e9: مفيش أي لمسة من المستخدم لسه */
        /* ٢٥ ديسمبر ٢٠٢٦ — القيمة بتتحسب من **مسافة السحب** مش من scrollTop المطلق:
           الشريط بيتصفّر لما التطبيق يعيد بناءه، فقراءة scrollTop لوحده كانت بتقفّش
           على أول القايمة (٥٠٪). بنسجّل مكان وإحداثي القيمة لحظة اللمس، والفرق بينهم
           هو اللي بيتحوّل خطوات. */
        var startSt = null, startIdx = -1, lastSt = null, lastUserSt = null;
        ['pointerdown', 'touchstart', 'mousedown', 'wheel', 'keydown'].forEach(function (ev) {
          try {
            box.addEventListener(ev, function () {
              if (!ready) place();
              userTs = performance.now();
              ready = true;
              /* نقطة البداية: مكان السكرول والقيمة اللي المؤشّر واقف عليها دلوقتي */
              startSt = box.scrollTop;
              startIdx = idxOfAria();
              lastSt = box.scrollTop;
              lastUserSt = box.scrollTop;
            }, { passive: true });
          } catch (e) { }
        });
        box.addEventListener('scroll', function () {
          if (prog > 0) return;     /* ده سكرول إحنا عملناه */
          /* ٢٥ ديسمبر: `ready` ما بقاش بوابة — لمسة المستخدم بتفعّل البكرة فورًا،
             وإلا لو الستّ الأول فشل (ارتفاع صفر أو aria مش مضبوط) البكرة تبقى ميتة خالص. */
          if (userTs < 0 || performance.now() - userTs > 2000) {
            if (ready) place();     /* سكرول مش من المستخدم: رجّع المكان (بس لو اتستّت) */
            return;
          }
          userTs = performance.now();   /* سكرول متتابع من نفس اللمسة — نمدّد النافذة */
          /* ٢٥ ديسمبر ٢٠٢٦: إعادة بناء الشريط بتصفّر السكرول (أو place() بترجّعه) — القفزة
             الكبيرة دي مش سحب من المستخدم. بنعيد أساس القياس عندها بدل ما تتحسب خطوات. */
          var hNow = rowH();
          if (hNow && startSt !== null && lastSt !== null && Math.abs(box.scrollTop - lastSt) > 5 * hNow) {
            /* قفزة كبيرة = إعادة بناء/إرجاع مش سحب: نعيد الأساس ونكمل من المكان الجديد */
            startSt = box.scrollTop;
            lastUserSt = box.scrollTop;
          } else {
            lastUserSt = box.scrollTop;   /* آخر موضع وصل له سحب المستخدم فعلًا */
          }
          lastSt = box.scrollTop;
          if (tmr) clearTimeout(tmr);
          tmr = setTimeout(function () {
            var h = rowH();
            if (!h) return;
            var a = items();
            /* القيمة = قيمة أول اللمسة + عدد الصفوف اللي اتحركناها من مكان البداية.
               لو مفيش لمسة مسجّلة، السلوك القديم بالظبط (من scrollTop المطلق). */
            var i;
            /* آخر موضع سحبه المستخدم — مش box.scrollTop وقت التنفيذ، لأن التطبيق
               ممكن يكون أعاد بناء الشريط وصفّره في اللحظة دي. */
            var cur = (lastUserSt !== null) ? lastUserSt : box.scrollTop;
            if (startSt !== null && startIdx >= 0) {
              i = startIdx + Math.round((cur - startSt) / h);
            } else {
              i = Math.round(cur / h);
            }
            i = Math.max(0, Math.min(a.length - 1, i));
            startSt = null; startIdx = -1; lastUserSt = null;
            mark(i);
            var shown = Math.round((sp.min + i * sp.step) * (sp.step < 1 ? 10 : 1)) / (sp.step < 1 ? 10 : 1);
            var real = toReal(kind, shown);
            box.setAttribute('aria-valuenow', String(real));
            if (typeof onChange === 'function') onChange(kind, real);
          }, 110);
        }, { passive: true });
      })(all[w]);
    }
  }
  window.BAWWhl = { html: html, init: init, realign: function (root) { var a = (root || document).querySelectorAll('.whl'); for (var i = 0; i < a.length; i++) { if (typeof a[i].__bawSet === 'function') a[i].__bawSet(a[i].getAttribute('aria-valuenow')); } } };
})();
