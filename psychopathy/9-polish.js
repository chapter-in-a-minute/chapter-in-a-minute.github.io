/* polish pass: reading progress + table-of-contents highlight. Reads the DOM only. */
(function () {
  var bar = document.createElement('div');
  bar.id = 'px-prog';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var links = [];
  function spy() {
    var toc = document.querySelector('.toc');
    links = toc ? [].slice.call(toc.querySelectorAll('a')) : [];
  }
  function tick() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ')';
    if (!links.length) spy();
    if (!links.length) return;
    var cur = null;
    for (var i = 0; i < links.length; i++) {
      var id = (links[i].getAttribute('href') || '').replace('#', '');
      var el = id && document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= 120) cur = links[i];
    }
    for (var j = 0; j < links.length; j++) links[j].classList.toggle('cur', links[j] === cur);
  }
  var q = false;
  addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(function () { q = false; tick(); }); } }, { passive: true });
  addEventListener('resize', tick, { passive: true });
  setInterval(tick, 1200);
  tick();
})();

/* line spacing: 6 steps, default (step 4) leaves the original look untouched */
(function () {
  var S = [1.4, 1.55, 1.7, 1.9, 2.15, 2.4], D = 3, K = 'psy.lh', t;
  var i = D;
  try { var v = parseInt(localStorage.getItem(K), 10); if (v >= 0 && v < S.length) i = v; } catch (e) {}
  function apply() {
    var r = document.documentElement;
    if (i === D) r.removeAttribute('data-lh'); else { r.setAttribute('data-lh', i); r.style.setProperty('--lhv', S[i]); }
  }
  apply();
  window.pxLh = function (d) {
    i = Math.min(S.length - 1, Math.max(0, i + (d || 1))); apply();
    try { localStorage.setItem(K, i); } catch (e) {}
    var n = document.getElementById('px-toast');
    if (!n) { n = document.createElement('div'); n.id = 'px-toast'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
    n.textContent = 'تباعد الأسطر: ' + (i + 1).toLocaleString('ar-EG') + ' من ' + S.length.toLocaleString('ar-EG') + (i === D ? ' (الأصلي)' : '');
    n.className = 'on'; clearTimeout(t); t = setTimeout(function () { n.className = ''; }, 1400);
  };
})();

/* manual dark / light toggle (default follows the device) */
window.pxTheme = function () {
  var r = document.documentElement, cur = r.getAttribute('data-theme');
  var dark = cur ? cur === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  var nx = dark ? 'light' : 'dark'; r.setAttribute('data-theme', nx);
  try { localStorage.setItem('psy.theme', nx); } catch (e) {}
  var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = nx === 'dark' ? '#0b4f49' : '#0f766e';
};

/* زر «أعلى» للصفحات الطويلة — يظهر بعد التمرير ويرجع لأول الصفحة */
(function () {
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'totop'; b.id = 'toTop';
  b.setAttribute('aria-label', 'العودة إلى أعلى الصفحة');
  b.innerHTML = '<span class="tarr" aria-hidden="true">\u2191</span><span class="ttl">\u0623\u0639\u0644\u0649</span>';
  b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  function upd() { b.classList.toggle('on', (window.scrollY || window.pageYOffset || 0) > 480); }
  function mount() { if (!document.body.contains(b)) document.body.appendChild(b); upd(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  addEventListener('scroll', upd, { passive: true });
})();
