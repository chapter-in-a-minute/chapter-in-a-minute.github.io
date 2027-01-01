/* ===== الأجبية — «المزيد» أزرار دائرية (٢٧ ديسمبر ٢٠٢٦) =====
   قرار أبونا: الزر العائم في كل شاشات الأجبية (الفهرس · الساعات · صفحة الصلاة)،
   والداير: حجم الخط · تباعد الأسطر · الوضع (+ بحث في الفهرس).
   كل دايرة بتكتب نفس مفاتيح التطبيق (tasbe7.settings) ونفس المتغيّرات اللي بيستخدمها
   (--fs · --fsn · v7.fs · --lh · --v7-lh · data-theme) — فالنص هو اللي بيتغيّر فعلًا.
   مفيش لمس لأي نص ولا لتخطيط الصلاة: الشريط بس هو اللي بيتغيّر. */
(function () {
  'use strict';
  if (window.__agmLoaded) return;
  window.__agmLoaded = 1;

  var K = 'tasbe7.settings', ROW = 44, VER = 'agm-1';
  var WHL = { fs: { min: 50, max: 200, step: 1, suf: '%', lb: 'حجم الخط' }, lh: { min: 1, max: 2, step: 0.1, suf: '', lb: 'تباعد الأسطر' } };

  function loadS() { try { var v = JSON.parse(localStorage.getItem(K) || '{}'); return v || {}; } catch (e) { return {}; } }
  function lhv(s) {
    if (s && s.lhv != null) { var v = Number(s.lhv); if (v >= 1 && v <= 2) return v; }
    var LV = [1.62, 1.88, 2.25];
    var k = (s && s.lh != null) ? s.lh : 1;
    return LV[k] || 1.88;
  }
  function fsVal(s) { var v = Number(s && s.fs); return (isFinite(v) && v >= 50 && v <= 200) ? Math.round(v) : 100; }

  /* نفس applySettings بتاع التطبيق بالحرف */
  function applySettings(st) {
    if (!st.fs) st.fs = 100;
    if (st.night == null) st.night = false;
    if (st.snd == null) st.snd = true;
    if (st.lh == null) st.lh = 1;
    try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { }
    var r = document.documentElement, lv = lhv(st);
    r.setAttribute('data-theme', st.night ? 'dark' : 'day');
    r.style.setProperty('--fs', String(st.fs));
    r.style.setProperty('--fsn', String(st.fs));
    try { localStorage.setItem('v7.fs', String(st.fs)); } catch (e) { }
    r.style.setProperty('--lh', String(lv));
    r.style.setProperty('--v7-lh', String(lv));
    var z = document.querySelectorAll('.zval');
    for (var i = 0; i < z.length; i++) z[i].textContent = st.fs + '%';
  }
  function setVal(kind, v) {
    var st = loadS();
    if (kind === 'fs') st.fs = Math.round(v);
    else st.lhv = Math.round(Number(v) * 10) / 10;
    applySettings(st);
  }

  function src(sel) { return document.querySelector(sel); }
  function hide(el) { if (el && el.style.display !== 'none') el.style.setProperty('display', 'none', 'important'); }
  function dedupe() {
    var cells = document.querySelectorAll('.cu-cell');
    for (var i = 0; i < cells.length; i++) {
      if (cells[i].querySelector('.whl') || cells[i].querySelector('.tbtn.thm') || cells[i].querySelector('.thm')) hide(cells[i]);
    }
  }

  function css() {
    var s = document.getElementById('agm-css');
    if (s && s.getAttribute('data-v') === VER) return;
    if (!s) { s = document.createElement('style'); s.id = 'agm-css'; (document.head || document.documentElement).appendChild(s); }
    s.textContent = [
      '.agm-fab{position:fixed;z-index:60;bottom:calc(160px + env(safe-area-inset-bottom,0px));inset-inline-end:12px;display:flex;flex-direction:column;align-items:flex-end;gap:9px}',
      '.agm-orbs{display:flex;flex-direction:row;align-items:flex-start;gap:10px;padding:9px 10px;border-radius:20px;background:#fffdf8;border:1px solid #C9A356;box-shadow:0 10px 24px -12px rgba(74,50,24,.45)}',
      '.agm-orbs[hidden]{display:none!important}',
      'html[data-theme=dark] .agm-orbs,html[data-theme=night] .agm-orbs{background:#241d17}',
      '.agm-c{display:flex;flex-direction:column;align-items:center;gap:3px;padding:0;margin:0;min-width:44px;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.agm-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:#672035;background:#fffdf8;border:1.5px solid #C9A356}',
      'html[data-theme=dark] .agm-orb,html[data-theme=night] .agm-orb{color:#f2e8d4;background:#241d17;border-color:#C9A356}',
      '.agm-c:active .agm-orb{transform:scale(.94)}',
      '.agm-lb{font-size:10px;font-weight:700;line-height:1;color:#672035;white-space:nowrap}',
      'html[data-theme=dark] .agm-lb,html[data-theme=night] .agm-lb{color:#f2e8d4}',
      '.agm-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:22px;line-height:1;color:#f7efe1;background:#672035;border:1.5px solid #C9A356;box-shadow:0 8px 20px -8px rgba(0,0,0,.55);transition:transform .18s ease}',
      '.agm-fab.open .agm-f{transform:rotate(45deg)}',
      '.agm-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:rgba(24,15,8,.42);-webkit-tap-highlight-color:transparent;z-index:59}',
      '.agm-scrim[hidden]{display:none!important}',
      '.agm-pop{position:fixed;z-index:80;width:96px;padding:6px 0;border-radius:18px;background:#fffdf8;border:1px solid #C9A356;box-shadow:0 12px 28px -10px rgba(0,0,0,.45);overflow:hidden}',
      'html[data-theme=dark] .agm-pop,html[data-theme=night] .agm-pop{background:#241d17}',
      '.agm-whl{height:' + (ROW * 3) + 'px;overflow-y:auto;overflow-x:hidden;scroll-snap-type:y mandatory;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
      '.agm-whl::-webkit-scrollbar{display:none}',
      '.agm-whl-in{padding:' + ROW + 'px 0}',
      '.agm-whl-in > span{display:block;height:' + ROW + 'px;line-height:' + ROW + 'px;text-align:center;scroll-snap-align:center;font-family:inherit;font-size:16px;font-weight:700;color:#8a7a63;opacity:.55}',
      '.agm-whl-in > span.on{color:#672035;opacity:1;font-size:19px}',
      'html[data-theme=dark] .agm-whl-in > span,html[data-theme=night] .agm-whl-in > span{color:#b3a693}',
      'html[data-theme=dark] .agm-whl-in > span.on,html[data-theme=night] .agm-whl-in > span.on{color:#f2e8d4}',
      '@media (max-width:360px){.agm-orbs{gap:7px;padding:8px 8px}.agm-lb{font-size:9px}}'
    ].join('');
    s.setAttribute('data-v', VER);
  }

  var CMDS = [
    { k: 'fs', lb: 'حجم الخط', ic: 'أ' },
    { k: 'lh', lb: 'تباعد الأسطر', ic: '↕' },
    { k: 'night', lb: 'الوضع', ic: '☾' },
    { k: 'search', lb: 'بحث', ic: '⌕', need: 'input[type=search],input[placeholder*="ابحث"],.srch input' }
  ];

  var fab, orbs, scrim, pop = null;

  function build() {
    if (fab && fab.isConnected) return;
    css();
    scrim = document.createElement('button');
    scrim.className = 'agm-scrim'; scrim.hidden = true; scrim.setAttribute('aria-label', 'إغلاق');
    scrim.addEventListener('click', close);
    fab = document.createElement('div');
    fab.className = 'agm-fab';
    orbs = document.createElement('div');
    orbs.className = 'agm-orbs';
    orbs.hidden = true;
    var f = document.createElement('button');
    f.className = 'agm-f';
    f.setAttribute('aria-label', 'المزيد');
    f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/></svg>';
    f.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (orbs.hidden) open(); else close(); });
    fab.appendChild(orbs); fab.appendChild(f);
    document.body.appendChild(scrim); document.body.appendChild(fab);
    render();
  }

  function render() {
    if (!orbs) return;
    var wasHidden = orbs.hidden;
    orbs.innerHTML = '';
    CMDS.forEach(function (c) {
      if (c.need) { var ne = src(c.need); if (!ne || ne.getBoundingClientRect().width === 0) return; }  /* لازم يكون ظاهر فعلًا */
      var b = document.createElement('button');
      b.className = 'agm-c';
      b.setAttribute('aria-label', c.lb);
      b.innerHTML = '<span class="agm-orb">' + c.ic + '</span><span class="agm-lb">' + c.lb + '</span>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); run(c.k, b); });
      orbs.appendChild(b);
    });
    orbs.hidden = wasHidden;
  }

  function run(k, btn) {
    if (k === 'fs' || k === 'lh') { togglePop(k, btn); return; }
    closePop();
    if (k === 'night') {
      var st = loadS(); st.night = !st.night; applySettings(st);
      setTimeout(function () { dedupe(); render(); }, 60);
      return;
    }
    if (k === 'search') {
      var inp = src('input[type=search],input[placeholder*="ابحث"],.srch input');
      if (inp) { try { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { } setTimeout(function () { try { inp.focus(); } catch (e) { } }, 260); }
      close();
    }
  }

  function togglePop(kind, btn) {
    if (pop && pop.getAttribute('data-k') === kind) { closePop(); return; }
    closePop();
    var sp = WHL[kind], st = loadS();
    var v = (kind === 'fs') ? fsVal(st) : Math.round(lhv(st) * 10) / 10;
    pop = document.createElement('div');
    pop.className = 'agm-pop';
    pop.setAttribute('data-k', kind);
    var h = '';
    for (var x = sp.min; x <= sp.max + 1e-9; x += sp.step) {
      var vv = Math.round(x * 10) / 10;
      h += '<span data-v="' + vv + '">' + vv + sp.suf + '</span>';
    }
    pop.innerHTML = '<div class="agm-whl" tabindex="0" role="spinbutton" aria-label="' + sp.lb + '" aria-valuemin="' + sp.min + '" aria-valuemax="' + sp.max + '" aria-valuenow="' + v + '"><div class="agm-whl-in">' + h + '</div></div>';
    document.body.appendChild(pop);
    var w = pop.querySelector('.agm-whl');
    var rows = w.querySelectorAll('.agm-whl-in > span');
    var idxOf = function (val) { return Math.max(0, Math.min(rows.length - 1, Math.round((val - sp.min) / sp.step))); };
    var paint = function (i) { for (var j = 0; j < rows.length; j++) rows[j].classList.toggle('on', j === i); };
    var i0 = idxOf(v);
    paint(i0);
    w.scrollTop = i0 * ROW;
    var tmr = null, last = v;
    function commit(i, val) {
      if (val !== last) { last = val; setVal(kind, val); }
      w.setAttribute('aria-valuenow', String(val));
      paint(i);
    }
    w.addEventListener('scroll', function () {
      if (tmr) clearTimeout(tmr);
      tmr = setTimeout(function () {
        var i = Math.max(0, Math.min(rows.length - 1, Math.round(w.scrollTop / ROW)));
        commit(i, Math.round((sp.min + i * sp.step) * 10) / 10);
      }, 110);
    }, { passive: true });
    /* ٢٧ ديسمبر ٢٠٢٦: اللمس على الصف يطبّق فعلًا (كان مستني سكرول بس — زي الدفاعيات). */
    for (var ri = 0; ri < rows.length; ri++) {
      rows[ri].addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var val = parseFloat(this.getAttribute('data-v'));
        if (!isFinite(val)) return;
        if (tmr) { clearTimeout(tmr); tmr = null; }
        var want = idxOf(val) * ROW;
        if (Math.abs(w.scrollTop - want) > 1) w.scrollTop = want;
        commit(idxOf(val), val);
      });
    }
    /* ٢٧ ديسمبر ٢٠٢٦: تثبيت العجلة جوه الشاشة — قياس الأول، وبعدين clamp على الحدود الأربعة، وجنب الزرار */
    ['top:0px','left:0px','right:auto','bottom:auto','inset-inline-start:auto','inset-inline-end:auto','transform:none','visibility:hidden'].forEach(function (d) {
      var i = d.indexOf(':');
      pop.style.setProperty(d.slice(0, i), d.slice(i + 1), 'important');
    });
    var pr = pop.getBoundingClientRect();
    var br = btn.getBoundingClientRect();
    var W = pr.width, H = pr.height, GAP = 10, M = 8;
    var left = br.left + br.width / 2 - W / 2;
    left = Math.max(M, Math.min(innerWidth - W - M, left));
    var top = br.top - H - GAP;                    /* فوق الزرار */
    if (top < M) top = br.bottom + GAP;            /* مفيش مكان فوق → تحت */
    if (top + H > innerHeight - M) top = Math.max(M, innerHeight - H - M);
    pop.style.setProperty('top', Math.round(top) + 'px', 'important');
    pop.style.setProperty('left', Math.round(left) + 'px', 'important');
    pop.style.removeProperty('visibility');
  }
  function closePop() { if (pop && pop.parentNode) pop.parentNode.removeChild(pop); pop = null; }
  /* ٢٧ ديسمبر ٢٠٢٦: الزر العائم كان واقع فوق شريط التنقّل السفلي (السابق/الفهرس/التالي) في صفحة الصلاة.
     بنرفعه فوق الشريط اللي تحت فعلًا، و١٦px لو مفيش شريط. */
  function place() {
    if (!fab) return;
    var b = 0, nav = document.querySelector('nav.br-tools') || document.querySelector('.br-tools');
    if (nav) {
      var r = nav.getBoundingClientRect();
      if (r.height > 20 && r.bottom >= innerHeight - 12) b = Math.round(innerHeight - r.top) + 10;
    }
    fab.style.bottom = 'calc(160px + env(safe-area-inset-bottom,0px))';
  }

  function open() { orbs.hidden = false; scrim.hidden = false; fab.classList.add('open'); var f = fab.querySelector('.agm-f'); if (f) f.setAttribute('aria-expanded', 'true'); render(); }
  function close() { orbs.hidden = true; scrim.hidden = true; fab.classList.remove('open'); var f = fab.querySelector('.agm-f'); if (f) f.setAttribute('aria-expanded', 'false'); closePop(); }

  function boot() { build(); dedupe(); render(); place(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  try { new MutationObserver(function () { dedupe(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
  setInterval(function () { build(); dedupe(); place(); if (orbs && !orbs.hidden) render(); }, 800);
  window.addEventListener('resize', function () { setTimeout(place, 120); });
  window.addEventListener('hashchange', function () { setTimeout(function () { dedupe(); render(); }, 250); });
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.agm-fab', PANEL = '.agm-orbs';
  function barH() {
    var H = window.innerHeight, best = 0;
    var els = document.querySelectorAll('body *');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.nodeType !== 1 || (e.matches && e.matches(SEL))) continue;
      var cn = '' + (e.className && e.className.baseVal === undefined ? e.className : '');
      if (/-orbs|-pop$|-scrim|ch-orbs|ch-pop|ch-scrim/.test(cn)) continue;
      var cs; try { cs = getComputedStyle(e); } catch (er) { continue; }
      if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      var r = e.getBoundingClientRect();
      if (r.height < 18 || r.width < window.innerWidth * 0.6) continue;
      if (r.bottom < H - 6) continue;
      var t = Math.round(H - r.top);
      if (t > best) best = t;
    }
    return best;
  }
  function place() {
    var f = document.querySelector(SEL); if (!f) return;
    var b = barH(); window.__fabB = b;
    f.style.setProperty('bottom', (b ? b + 10 : 10) + 'px', 'important');
    f.style.setProperty('left', '10px', 'important');
    var p = document.querySelector(PANEL);
    if (p) p.style.setProperty('bottom', (b + 72) + 'px', 'important');
  }
  function boot() { place(); setInterval(place, 600); addEventListener('resize', function () { setTimeout(place, 120); }, { passive: true }); addEventListener('scroll', place, { passive: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
