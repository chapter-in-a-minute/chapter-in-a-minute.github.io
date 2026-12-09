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

/* personality-patterns section: opens INSIDE the app as a full-screen layer.
   No bundle changes, no page navigation, no reload. */
(function () {
  var MARK = 'data-anmat';
  var BASE = '/psychopathy/patterns/';
  var CSS = BASE + 'patterns-app.css';
  var JS = BASE + 'patterns-app.js';
  var ICON = '<span class="icon"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.2"></circle><path d="M5.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M4 4.5 6.2 6.7M20 4.5 17.8 6.7"></path></svg></span>';

  var layer = null, cssDone = false, jsDone = false, cbQueue = [], pushed = false;
  var FS = [70,75,80,85,90,95,100,105,110,115,120,125,130], FSD = 6, LH = [1.6, 1.85, 2.1], LHD = 1;
  var FS_BASE = 19; /* 100% = 19px */

  function pref(k, d) { try { var v = parseInt(localStorage.getItem(k), 10); return isNaN(v) ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function ensure(cb) {
    if (cssDone && jsDone && window.AnmatApp) { cb(); return; }
    cbQueue.push(cb);
    if (!cssDone) {
      var l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = CSS;
      l.onload = function () { cssDone = true; flush(); };
      l.onerror = function () { cssDone = true; flush(); };
      document.head.appendChild(l);
    }
    if (!jsDone) {
      var s = document.createElement('script');
      s.src = JS;
      s.onload = function () { jsDone = true; flush(); };
      s.onerror = function () { jsDone = true; flush(); };
      document.head.appendChild(s);
    }
  }
  function flush() {
    if (!(cssDone && jsDone && window.AnmatApp)) return;
    var q = cbQueue; cbQueue = [];
    q.forEach(function (f) { try { f(); } catch (e) {} });
  }

  function applyType() {
    if (!layer) return;
    layer.style.setProperty('--anm-fs', (FS_BASE * FS[FSD] / 100).toFixed(2) + 'px');
    var zl = layer.querySelector('.zb .zv'); if (zl) zl.textContent = FS[FSD].toLocaleString('ar-EG') + '\u066a';
    layer.style.setProperty('--anm-lh', LH[LHD]);
  }

  function build() {
    var d = document.createElement('div');
    d.id = 'anmat-layer';
    d.dir = 'rtl';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', 'أنماط الشخصية');
    d.innerHTML =
      '<header class="top anm-top">' +
        '<button type="button" class="tbtn anm-back" aria-label="رجوع إلى الأقسام">→</button>' +
        '<span class="brand">أنماط الشخصية</span>' +
        '<div class="zb" role="group" aria-label="حجم الخط">' +
          '<button type="button" class="tbtn" data-fs="-1" aria-label="تصغير الخط">أ−</button>' +
          '<button type="button" class="tbtn zv" data-fs="0" aria-label="إعادة الحجم الأصلي">١٠٠٪</button>' +
          '<button type="button" class="tbtn" data-fs="1" aria-label="تكبير الخط">أ+</button>' +
        '</div>' +
        '<div class="zb" role="group" aria-label="تباعد الأسطر">' +
          '<button type="button" class="tbtn" data-lh="-1" aria-label="تقليل تباعد الأسطر">ت−</button>' +
          '<button type="button" class="tbtn" data-lh="1" aria-label="زيادة تباعد الأسطر">ت+</button>' +
        '</div>' +
      '</header>' +
      '<div class="anm-main" id="anmat-main"></div>' +
      '<button type="button" class="anm-up" aria-label="أعلى">↑</button>';
    return d;
  }

  function open(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (layer) return;
    FSD = Math.min(FS.length - 1, Math.max(0, pref('anm.fs', 6)));
    LHD = Math.min(LH.length - 1, Math.max(0, pref('anm.lh', 1)));
    layer = build();
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
    applyType();

    var main = layer.querySelector('#anmat-main');
    var up = layer.querySelector('.anm-up');
    main.addEventListener('scroll', function () {
      up.classList.toggle('on', main.scrollTop > 600);
    }, { passive: true });
    up.onclick = function () { main.scrollTo({ top: 0, behavior: 'smooth' }); };

    layer.querySelector('.anm-back').onclick = function () { close(false); };
    layer.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-fs],[data-lh]') : null;
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      if (b.hasAttribute('data-fs')) {
        var v = parseInt(b.getAttribute('data-fs'), 10);
        FSD = v === 0 ? 6 : Math.min(FS.length - 1, Math.max(0, FSD + v));
        save('anm.fs', FSD);
      } else {
        LHD = Math.min(LH.length - 1, Math.max(0, LHD + parseInt(b.getAttribute('data-lh'), 10)));
        save('anm.lh', LHD);
      }
      applyType();
    }, true);

    try { history.pushState({ anmatOpen: 1 }, ''); pushed = true; } catch (e) {}

    ensure(function () {
      if (!layer) return;
      window.AnmatApp.reset();
      window.AnmatApp.mount(layer.querySelector('#anmat-main'));
    });
    // start loading the assets early so the second open is instant
    ensure(function () {});
  }

  function teardown() {
    if (!layer) return;
    layer.remove();
    layer = null;
    document.body.style.overflow = '';
  }

  function close(fromPop) {
    if (!layer) return;
    teardown();
    if (!fromPop && pushed) { pushed = false; try { history.back(); } catch (e) {} }
    else { pushed = false; }
  }

  addEventListener('popstate', function () { if (layer) { pushed = false; close(true); } });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && layer) close(false); });

  function inject() {
    var a = document.querySelector('[' + MARK + ']');
    if (!a) {
      var grid = document.querySelector('.grid');
      if (!grid) return;
      a = document.createElement('a');
      a.className = 'card ready';
      a.href = BASE;
      a.setAttribute(MARK, '1');
      a.innerHTML = ICON +
        '<span class="card-title">أنماط الشخصية</span>' +
        '<span class="card-desc">اثنا عشر نمطًا، والأمزجة الأربعة، وطرق التعامل، واختبار سريع.</span>' +
        '<span class="pill open">افتح القسم</span>';
      grid.insertBefore(a, grid.firstChild);
    }
    if (!a.__anmBound) {
      a.__anmBound = 1;
      a.addEventListener('click', open);
    }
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

/* ===== ترويسة النموذج الموحّد (اعرف) ===== */
(function () {
  var HOME = '/' + (location.pathname.split('/')[1] || '') + '/';
  function syncLabel() {
    var bk = document.querySelector('.tplhead .bk');
    if (!bk) return;
    var bl = bk.querySelector('.bl');
    var atRoot = (location.hash === '' || location.hash === '#' || location.hash === '#/');
    /* الرجوع ظاهر دايمًا: جوّه التطبيق بيرجّع للصفحة الرئيسية، وفي الجذر بيرجّع للمدخل */
    if (bl) bl.style.display = '';
    bk.style.cursor = 'pointer';
    bk.style.pointerEvents = 'auto';
    bk.removeAttribute('aria-hidden');
    if (bk.tagName === 'A') bk.setAttribute('href', atRoot ? '/' : '#/');
  }
  addEventListener('hashchange', syncLabel);
  document.addEventListener('click', function (e) {
    var bk = e.target && e.target.closest ? e.target.closest('.tplhead .bk') : null;
    if (!bk) return;
    if (location.hash && location.hash !== '#' && location.hash !== '#/') location.hash = '#/';
  });
  function build() {
    syncLabel();
    var h = document.querySelector('header.top');
    if (!h || h.getAttribute('data-tpl') === '1') return;
    h.setAttribute('data-tpl', '1');
    var hub = h.querySelector('a.hub'); if (hub) hub.style.display = 'none';
    var brand = h.querySelector('.brand');
    if (brand) brand.classList.add('tpltitle');
    if (brand && brand.textContent.trim()) h.setAttribute('data-chip', brand.textContent.trim());
    var wrap = document.createElement('div');
    wrap.className = 'tplhead';
    wrap.innerHTML = '<a class="bk" href="/" aria-label="رجوع"><img src="/psychopathy/apple-touch-icon.png" width="84" height="84" alt=""><span class="bl">رجوع</span></a>';
    h.insertBefore(wrap, h.firstChild);
    if (brand && !h.querySelector('.tplsub')) {
      var p = document.createElement('p');
      p.className = 'tplsub';
      p.textContent = 'علم النفس والاضطرابات والسلوك بلغة واضحة';
      brand.parentNode.insertBefore(p, brand.nextSibling);
    }
    var thm = h.querySelector('.thm'); if (thm) thm.classList.add('tplmoon');
  }
  build();
  syncLabel();
  document.addEventListener('DOMContentLoaded', build);
  setTimeout(build, 400); setTimeout(build, 1600);
  new MutationObserver(build).observe(document.documentElement, { childList: true, subtree: true });
})();

/* ===== حماية: مفيش أي رابط يطلّع المستخدم برة التطبيق ===== */
(function () {
  function off(h) {
    if (!h || h.charAt(0) === '#') return false;
    var u; try { u = new URL(h, location.href); } catch (e) { return false; }
    if (u.pathname.indexOf('/privacy') === 0) return false;      /* صفحة الخصوصية مستثناة */
    if (u.origin !== location.origin) return true;
    if (u.pathname === '/' || u.pathname === '/index.html') return true;
    return u.pathname.indexOf('/psychopathy/') !== 0;
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    /* زر الرجوع مستثنى: في الجذر بيرجّع للمدخل (/) وجوّه التطبيق بيرجّع للصفحة الرئيسية (#/) */
    var isBack = a.classList && (a.classList.contains('bk') || a.classList.contains('appbar-back'));
    var hh = a.getAttribute('href') || '';
    if (isBack && (hh === '/' || hh.charAt(0) === '#')) return;
    if (off(hh)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
