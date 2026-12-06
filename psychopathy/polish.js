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

/* personality-patterns section: adds one card into the app grid (link to the standalone section) */
(function () {
  var HREF = '/psychopathy/patterns/', MARK = 'data-anmat';
  var ICON = '<span class="icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.2"></circle><path d="M5.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M4 4.5 6.2 6.7M20 4.5 17.8 6.7"></path></svg></span>';
  function inject() {
    if (document.querySelector('[' + MARK + ']')) return;
    var grid = document.querySelector('.grid');
    if (!grid) return;
    var a = document.createElement('a');
    a.className = 'card ready';
    a.href = HREF;
    a.setAttribute(MARK, '1');
    a.innerHTML = ICON +
      '<span class="card-title">أنماط الشخصية</span>' +
      '<span class="card-desc">اثنا عشر نمطًا، والأمزجة الأربعة، وطرق التعامل، واختبار سريع.</span>' +
      '<span class="pill open">افتح القسم</span>';
    grid.insertBefore(a, grid.firstChild);
  }
  var t = null;
  try {
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(inject, 120); })
      .observe(document.body, { childList: true, subtree: true });
  } catch (e) {}
  addEventListener('hashchange', function () { setTimeout(inject, 150); });
  addEventListener('load', inject);
  setTimeout(inject, 500);
})();
