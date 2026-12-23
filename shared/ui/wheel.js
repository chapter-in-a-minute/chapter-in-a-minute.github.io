/* wheel.js — بكرة الأرقام المشتركة لكل تطبيقات بيت أبويا (٢٣ ديسمبر ٢٠٢٦، طلب أبونا)
   بكرة تكبير: ٥٠ → ٢٠٠ خطوة ١ · بكرة تباعد: ١٫٠ → ٢٫٠ خطوة ٠٫١
   ٣ صفوف باينة، اللي في النص هو المختار، واللي فوقه وتحته باهتين.
   الاستخدام:
     box.innerHTML = BAWWhl.html('fs', 100) + BAWWhl.html('lh', 1.9);
     BAWWhl.init(box, function(kind, value){ ... احفظ القيمة ... });
   الملف ده لون-مستقل: بياخد لون النص من الحاوية (currentColor). */
(function () {
  var SPEC = {
    fs: { min: 50, max: 200, step: 1, suffix: '%', label: 'حجم الخط' },
    lh: { min: 1, max: 2, step: 0.1, suffix: '', label: 'التباعد' }
  };
  function fmt(kind, v) { return SPEC[kind].step < 1 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)); }

  function html(kind, value) {
    var sp = SPEC[kind];
    if (!sp) return '';
    var cur = Number(value);
    if (!isFinite(cur)) cur = kind === 'fs' ? 100 : 1.9;
    cur = Math.min(sp.max, Math.max(sp.min, cur));
    var h = '<div class="whl" data-whl="' + kind + '" tabindex="0" role="spinbutton" aria-label="' + sp.label +
      '" aria-valuemin="' + sp.min + '" aria-valuemax="' + sp.max + '" aria-valuenow="' + fmt(kind, cur) + '"><div class="whl-in">';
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
        var cur = Number(box.getAttribute('aria-valuenow'));
        if (!isFinite(cur)) cur = sp.min;
        var idx0 = Math.max(0, Math.min(items.length - 1, Math.round((cur - sp.min) / sp.step)));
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
        var tmr = null;
        box.addEventListener('scroll', function () {
          if (tmr) clearTimeout(tmr);
          tmr = setTimeout(function () {
            var i = Math.max(0, Math.min(items.length - 1, Math.round(box.scrollTop / H)));
            mark(i);
            var val = Math.round((sp.min + i * sp.step) * (sp.step < 1 ? 10 : 1)) / (sp.step < 1 ? 10 : 1);
            box.setAttribute('aria-valuenow', fmt(kind, val));
            if (typeof onChange === 'function') onChange(kind, val);
          }, 110);
        }, { passive: true });
      })(all[w]);
    }
  }
  window.BAWWhl = { html: html, init: init };
})();
