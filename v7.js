/* v7 — السلوك المشترك (٢٠ ديسمبر ٢٠٢٦)
   ١) التكبير الرقمي --fsn متزامن مع تكبير التطبيق نفسه (--z).
   ٢) زر العودة لأعلى.
   ٣) تثبيت نص القراءة على مقاس v7 (التطبيقات بتستخدم !important وأسبقيات عالية،
      فالطريقة المضمونة هي ستايل مضمّن بـimportant مع مراقبة إعادة الرسم). */
(function () {
  var d = document.documentElement;
  var FONT = 'calc(var(--v7-fs,22.5px) * var(--fsn,100) / 100)';
  var LH = 'var(--v7-lh,1.45)';
  var VERSE = 'var(--v7-verse,#c62828)';
  var INK = 'var(--v7-ink,#800020)';

  function sync() {
    var z = parseFloat(getComputedStyle(d).getPropertyValue('--z')) || 1;
    d.style.setProperty('--fsn', String(Math.round(z * 100)));
    apply();
  }
  function styleAll(sel, fn) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) fn(els[i]);
  }
  function applyBar() {
    var hd = document.querySelector('header.top');
    if (!hd) return;
    hd.style.setProperty('height', '48px', 'important');
    hd.style.setProperty('min-height', '0', 'important');
    hd.style.setProperty('padding', '3px 0', 'important');
    hd.style.setProperty('overflow', 'hidden', 'important');
    var im = hd.querySelector('.ib img');
    if (im) { im.style.setProperty('width', '26px', 'important'); im.style.setProperty('height', '26px', 'important'); }
    var h1 = hd.querySelector('h1');
    if (h1) { h1.style.setProperty('font-size', '16px', 'important'); h1.style.setProperty('line-height', '1.2', 'important'); }
    var sub = hd.querySelector('.ttlwrap p');
    if (sub) sub.style.setProperty('display', 'none', 'important');
  }
  function apply() {
    applyBar();
    styleAll('#vlist .v', function (e) {
      e.style.setProperty('font-size', FONT, 'important');
      e.style.setProperty('line-height', LH, 'important');
      e.style.setProperty('color', VERSE, 'important');
    });
    styleAll('#vlist .v > b', function (e) {
      e.style.setProperty('color', INK, 'important');
    });
  }
  function boot() {
    sync();
    var root = document.getElementById('app') || document.body;
    try {
      new MutationObserver(function () { apply(); }).observe(root, { childList: true, subtree: true });
    } catch (e) { }
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('[data-z]')) setTimeout(sync, 40);
    }, true);
    var b = document.createElement('button');
    b.id = 'v7top'; b.type = 'button'; b.setAttribute('aria-label', 'عودة لأعلى'); b.textContent = '↑';
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(b);
    window.addEventListener('scroll', function () {
      b.classList.toggle('on', (window.pageYOffset || 0) > 600);
    }, { passive: true });
  }
  if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
