/* wheel.js — بكرة الأرقام المشتركة لكل تطبيقات بيت أبويا (٢٣ ديسمبر ٢٠٢٦، طلب أبونا)
   بكرة تكبير: ٥٠ → ٢٠٠ خطوة ١ · بكرة تباعد: ١٫٠ → ٢٫٠ خطوة ٠٫١
   ٣ صفوف باينة، اللي في النص هو المختار، واللي فوقه وتحته باهتين.
   الاستخدام:
     box.innerHTML = BAWWhl.html('fs', 100) + BAWWhl.html('lh', 1.9);
     BAWWhl.init(box, function(kind, value){ ... احفظ القيمة ... });
   الملف ده لون-مستقل: بياخد لون النص من الحاوية (currentColor). */
(function () {
  /* المعايرة (أبونا ٢٣ ديسمبر ٢٠٢٦): الحجم اللي كان بيتعرض ١٤٠٪ بقى ١٠٠٪،
     والتباعد اللي كان ١٫٤ بقى ١٫٠٠. يعني المعروض = الحقيقي ÷ 1.4.
     البكرة بتعرض أرقام المعايرة، والتطبيق بياخد القيمة الحقيقية. */
  var BASE = 1.4;
  var SPEC = {
    fs: { min: 50, max: 200, step: 1, suffix: '%', label: 'حجم الخط' },
    lh: { min: 0.8, max: 2.0, step: 0.1, suffix: '', label: 'التباعد' }
  };
  function fmt(kind, v) { return SPEC[kind].step < 1 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)); }
  function toReal(kind, shown) { return kind === 'lh' ? Math.round(shown * BASE * 100) / 100 : Math.round(shown * BASE); }
  function toShown(kind, real) { return kind === 'lh' ? Math.round((real / BASE) * 10) / 10 : Math.round(real / BASE); }

  function html(kind, value) {
    var sp = SPEC[kind];
    if (!sp) return '';
    var real = Number(value);
    if (!isFinite(real)) real = kind === 'fs' ? 140 : 1.4;   /* القيمة الحقيقية الافتراضية = ١٠٠٪ / ١٫٠ */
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
        var inner = box.querySelector('.whl-in');
        if (!inner) return;
        var items = [].slice.call(inner.children);
        if (!items.length) return;
        var kind = box.getAttribute('data-whl');
        var sp = SPEC[kind];
        if (!sp) return;
        var H = items[0].offsetHeight || 24;
        var shown0 = toShown(kind, Number(box.getAttribute('aria-valuenow')));
        if (!isFinite(shown0)) shown0 = sp.min;
        var idx0 = Math.max(0, Math.min(items.length - 1, Math.round((shown0 - sp.min) / sp.step)));
        var mark = function (i) { for (var k = 0; k < items.length; k++) items[k].classList.toggle('on', k === i); };
        var setPos = function () {
          box.scrollTop = idx0 * H;
          if (Math.abs(box.scrollTop - idx0 * H) > 1) {
            /* العنصر لسه مش متخطّط (شيت مقفول مثلًا) — نعيد بعد ما يتخطّط */
            setTimeout(function () { box.scrollTop = idx0 * H; }, 60);
            setTimeout(function () { box.scrollTop = idx0 * H; mark(idx0); }, 320);
          }
        };
        setPos();
        mark(idx0);
        /* ٢٤ ديسمبر ٢٠٢٦ (أبونا): فلاش ٥٠٪ على التحميل البارد — نعيد الضبط بعد أول إطار،
           وبعد تحميل الصفحة كامل، وعند الرجوع من كاش الـback/forward. */
        var reveal = function () { box.style.visibility = 'visible'; };
        /* ٢٤ ديسمبر ٢٠٢٦: البكرة بتتعاد بناؤها أحيانًا بقيمة افتراضية (aria-valuenow ناقص أو ٧٠)،
           فـidx0 المحسوب وقت الـinit بيفضل غلط للأبد. هنا بنعيد قراءة القيمة من العنصر نفسه
           في كل إعادة ضبط، والستارة ما تترفعش غير لما الموضع يستقر فعلًا. */
        var resync = function () {
          var h = items[0].offsetHeight;
          if (!h) return;
          var an = Number(box.getAttribute('aria-valuenow'));
          if (!isFinite(an)) return;                 /* مفيش قيمة → الستارة تفضل مرفوعة لأ */
          var s0 = toShown(kind, an);
          idx0 = Math.max(0, Math.min(items.length - 1, Math.round((s0 - sp.min) / sp.step)));
          var target = idx0 * h;
          box.scrollTop = target;
          /* ما نرفعش الستارة غير لما الموضع يثبت فعلًا — لو الصفوف لسه مش متخطّطة scrollTop بيرجع ٠ */
          if (Math.abs(box.scrollTop - target) > 2) return;
          mark(idx0);
          reveal();
        };
        try { requestAnimationFrame(function () { resync(); requestAnimationFrame(resync); }); } catch (e) { }
        try { window.addEventListener('load', resync, { once: true }); } catch (e) { }
        try { window.addEventListener('pageshow', resync); } catch (e) { }
        try { document.addEventListener('visibilitychange', function () { if (!document.hidden) resync(); }); } catch (e) { }
        setTimeout(resync, 700); setTimeout(resync, 1500);
        setTimeout(resync, 4000);   /* آخر محاولة عادية */
        setTimeout(function () {    /* آخر ملجأ: لو لسه مخفية بعد ٦ ثواني نوريها بأي موضع */
          if (getComputedStyle(box).visibility !== 'visible') {
            var h = items[0].offsetHeight || H || 24;
            box.scrollTop = idx0 * h;
            mark(idx0);
            reveal();
          }
        }, 6000);
        /* ٢٤ ديسمبر ٢٠٢٦: شريط مستخبي وقت التخطيط (زي شريط أدوات عقيدة ورا ⚙)
           — نستنى لحد ما يظهر ونظبط المكان، وإلا البكرة تفضل على أول قيمة */
        (function waitShown(n) {
          if (box.offsetHeight && items[0].offsetHeight) {
            resync();
            if (getComputedStyle(box).visibility === 'visible') return;
          }
          if (n > 30) return;
          setTimeout(function () { waitShown(n + 1); }, 200);
        })(0);
        /* ٢٤ ديسمبر ٢٠٢٦ (أبونا): العيب حاجة واحدة — الستارة بترتفع قبل ما الصف ياخد ارتفاعه.
           ResizeObserver على الصف الأول: الستارة ما تترفعش غير لما الارتفاع يبقى > ٠،
           وبعدها الضبط بالارتفاع المقيس. MutationObserver مش بيمسك دي — دي layout مش attribute. */
        try {
          if (window.ResizeObserver) {
            new ResizeObserver(function () {
              var h = items[0].offsetHeight;
              if (!h) return;
              H = h;
              box.scrollTop = idx0 * H;
              mark(idx0);
              reveal();
            }).observe(items[0]);
          }
        } catch (e) { }
        /* ٢٤ ديسمبر ٢٠٢٦: التطبيق بيعيد بناء محتوى البكرة بعد ما الستارة اتفتحت (innerHTML جديد)،
           فـscrollTop بيرجع ٠ والبوكس بيفضل ظاهر. ResizeObserver مش بيحس باللي مش تغيّر حجم —
           فبنراقب المحتوى نفسه كمان. (resync مش بيغيّر DOM، فمفيش لوب.) */
        try {
          if (window.MutationObserver) {
            new MutationObserver(function () { resync(); }).observe(inner, { childList: true, subtree: true });
          }
        } catch (e) { }
        var tmr = null;
        box.addEventListener('scroll', function () {
          if (tmr) clearTimeout(tmr);
          tmr = setTimeout(function () {
            var i = Math.max(0, Math.min(items.length - 1, Math.round(box.scrollTop / H)));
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
  window.BAWWhl = { html: html, init: init };
})();
