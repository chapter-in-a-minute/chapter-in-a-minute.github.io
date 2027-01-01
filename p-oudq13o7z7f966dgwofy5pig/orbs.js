/* ===== افهم النفسية — «المزيد» أزرار دائرية (٢٧ ديسمبر ٢٠٢٦) =====
   قرار أبونا: الستارة بنفس النموذج — دواير: حجم الخط · تباعد الأسطر · الوضع. مفيش أي إضافة.
   كل دايرة بتكتب نفس مفاتيح التطبيق (psy.z · psy.lh · psy.theme) ونفس المتغيّرات (--z · --lh · data-theme).
   الرقم المعروض = القيمة الحقيقية: ١٠٠٪ يعني --z = 1 (والشريط القديم كان بيعرض ١٤٠٪ لنفس القيمة).
   مفيش لمس لأي نص ولا تخطيط: الشريط بس هو اللي بيتغيّر. */
(function () {
  'use strict';
  if (window.__psoLoaded) return;
  window.__psoLoaded = 1;

  var KZ = 'psy.z', KLH = 'psy.lh', ROW = 44, VER = 'pso-1';
  var WHL = {
    fs: { min: 50, max: 200, step: 1, dec: 0, suf: '%', lb: 'حجم الخط' },
    lh: { min: 1, max: 2.5, step: 0.05, dec: 2, suf: '', lb: 'تباعد الأسطر' }
  };

  function get(k, d) { try { var v = localStorage.getItem(k); return (v == null || v === '') ? d : v; } catch (e) { return d; } }
  function zPct() {
    var z = parseFloat(get(KZ, '1'));
    if (!isFinite(z) || z <= 0) z = 1;
    return Math.max(50, Math.min(200, Math.round(z * 100)));
  }
  function lhVal() {
    var v = parseFloat(get(KLH, '1.85'));
    if (!isFinite(v) || v <= 0) v = 1.85;
    return Math.max(1, Math.min(2.5, Math.round(v * 100) / 100));
  }
  function setZ(pct) {
    var z = Math.round(pct) / 100;
    document.documentElement.style.setProperty('--z', String(z));
    try { localStorage.setItem(KZ, String(z)); } catch (e) { }
  }
  function setLH(v) {
    var x = Math.round(Number(v) * 100) / 100;
    document.documentElement.style.setProperty('--lh', String(x));
    try { localStorage.setItem(KLH, String(x)); } catch (e) { }
  }

  function rnd(v, sp) { var d = sp.dec || 0; var m = Math.pow(10, d); return Math.round(v * m) / m; }
  function src(sel) { return document.querySelector(sel); }
  function hide(el) { if (el && el.style.display !== 'none') el.style.setProperty('display', 'none', 'important'); }

  /* الدوبلكيت: البكرتين وزرار الوضع اتنقلوا للستارة → يتشالوا من مكانهم القديم */
  function dedupe() {
    var cells = document.querySelectorAll('.cu-cell');
    for (var i = 0; i < cells.length; i++) {
      if (cells[i].querySelector('#bawTools') || cells[i].querySelector('.bawwhlrow') || cells[i].querySelector('[data-act=theme]')) hide(cells[i]);
    }
    hide(src('#bawTools'));
    hide(src('.bawwhlrow'));
    /* زرار الوضع نفسه كمان — مش بس الخلية (صفحات الأقسام مفيهاش خلايا كيرتن) */
    hide(src('.hd-top [data-act=theme]'));
    /* وحاويته كمان عشان ما يفضلش مربع فاضي في الشريط */
    var se = src('.hd-top .side.end');
    if (se && se.querySelector('[data-act=theme]')) hide(se);
  }
  function css() {
    var s = document.getElementById('pso-css');
    if (s && s.getAttribute('data-v') === VER) return;
    if (!s) { s = document.createElement('style'); s.id = 'pso-css'; (document.head || document.documentElement).appendChild(s); }
    s.textContent = [
      '.pso-fab{position:fixed;z-index:60;bottom:calc(160px + env(safe-area-inset-bottom,0px));inset-inline-end:12px;display:flex;flex-direction:column;align-items:flex-end;gap:9px}',
      '.pso-orbs{display:flex;flex-direction:row;align-items:flex-start;gap:10px;padding:9px 10px;border-radius:20px;background:#fffdf8;border:1px solid var(--gold,#C9A356);box-shadow:0 10px 24px -12px rgba(74,50,24,.45)}',
      '.pso-orbs[hidden]{display:none!important}',
      'html[data-theme=dark] .pso-orbs,html[data-theme=night] .pso-orbs{background:#241d17}',
      '.pso-c{display:flex;flex-direction:column;align-items:center;gap:3px;padding:0;margin:0;min-width:44px;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.pso-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:#672035;background:#fffdf8;border:1.5px solid var(--gold,#C9A356)}',
      'html[data-theme=dark] .pso-orb,html[data-theme=night] .pso-orb{color:#f2e8d4;background:#241d17;border-color:#C9A356}',
      '.pso-c:active .pso-orb{transform:scale(.94)}',
      '.pso-lb{font-size:10px;font-weight:700;line-height:1;color:#672035;white-space:nowrap}',
      'html[data-theme=dark] .pso-lb,html[data-theme=night] .pso-lb{color:#f2e8d4}',
      '.pso-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:22px;line-height:1;color:#f7efe1;background:#672035;border:1.5px solid #C9A356;box-shadow:0 8px 20px -8px rgba(0,0,0,.55)}',
      '.pso-fab.open .pso-f{transform:rotate(45deg)}',
      '.pso-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:rgba(24,15,8,.42);-webkit-tap-highlight-color:transparent;z-index:59}',
      '.pso-scrim[hidden]{display:none!important}',
      '.pso-pop{position:fixed;z-index:80;width:96px;padding:6px 0;border-radius:18px;background:#fffdf8;border:1px solid var(--gold,#C9A356);box-shadow:0 12px 28px -10px rgba(0,0,0,.45);overflow:hidden}',
      'html[data-theme=dark] .pso-pop,html[data-theme=night] .pso-pop{background:#241d17}',
      '.pso-whl{height:' + (ROW * 3) + 'px;overflow-y:auto;overflow-x:hidden;scroll-snap-type:y mandatory;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
      '.pso-whl::-webkit-scrollbar{display:none}',
      '.pso-whl-in{padding:' + ROW + 'px 0}',
      '.pso-whl-in > span{display:block;height:' + ROW + 'px;line-height:' + ROW + 'px;text-align:center;scroll-snap-align:center;font-family:inherit;font-size:16px;font-weight:700;color:#8a7a63;opacity:.55;cursor:pointer}',
      '.pso-whl-in > span.on{color:#672035;opacity:1;font-size:19px}',
      'html[data-theme=dark] .pso-whl-in > span,html[data-theme=night] .pso-whl-in > span{color:#b3a693}',
      'html[data-theme=dark] .pso-whl-in > span.on,html[data-theme=night] .pso-whl-in > span.on{color:#f2e8d4}',
      '@media (max-width:360px){.pso-orbs{gap:7px;padding:8px 8px}.pso-lb{font-size:9px}}',
      /* ٢٧ ديسمبر ٢٠٢٦: على ٣٢٠px عناوين الأقسام كانت تطلع بره الكارت لما التكبير يزيد (١٤٠٪ → ٥ كروت). */
      /* خط أصغر على ٣٢٠ بس + لف الحركة، من غير أي قصّ لأي عنوان. */
      '@media (max-width:360px){.card .card-top{font-size:13px!important;line-height:1.3!important;overflow-wrap:anywhere!important;max-width:100%!important}}',
    ].join('');
    s.setAttribute('data-v', VER);
  }

  var CMDS = [
    { k: 'fs', lb: 'حجم الخط', ic: 'أ' },
    { k: 'lh', lb: 'تباعد الأسطر', ic: '☰' },
    { k: 'theme', lb: 'الوضع', ic: '☾' }
  ];

  var fab, orbs, scrim, pop = null;

  function build() {
    if (fab && fab.isConnected) return;
    css();
    scrim = document.createElement('button');
    scrim.className = 'pso-scrim'; scrim.hidden = true; scrim.setAttribute('aria-label', 'إغلاق');
    scrim.addEventListener('click', close);

    fab = document.createElement('div');
    fab.className = 'pso-fab';
    orbs = document.createElement('div');
    orbs.className = 'pso-orbs';
    orbs.hidden = true;

    var f = document.createElement('button');
    f.className = 'pso-f';
    f.setAttribute('aria-label', 'المزيد');
    f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/></svg>';
    f.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (orbs.hidden) open(); else close();
    });

    fab.appendChild(orbs);
    fab.appendChild(f);
    document.body.appendChild(scrim);
    document.body.appendChild(fab);
    render();
  }

  function render() {
    if (!orbs) return;
    var wasHidden = orbs.hidden;
    orbs.innerHTML = '';
    CMDS.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'pso-c';
      b.setAttribute('aria-label', c.lb);
      b.innerHTML = '<span class="pso-orb">' + c.ic + '</span><span class="pso-lb">' + c.lb + '</span>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); run(c.k, b); });
      orbs.appendChild(b);
    });
    orbs.hidden = wasHidden;
  }

  function run(k, btn) {
    if (k === 'fs' || k === 'lh') { togglePop(k, btn); return; }
    closePop();
    if (k === 'theme') { var t = src('[data-act=theme]'); if (t) t.click(); }
    setTimeout(function () { dedupe(); render(); }, 60);
  }

  function togglePop(kind, btn) {
    if (pop && pop.getAttribute('data-k') === kind) { closePop(); return; }
    closePop();
    var sp = WHL[kind];
    var v = (kind === 'fs') ? zPct() : lhVal();
    pop = document.createElement('div');
    pop.className = 'pso-pop';
    pop.setAttribute('data-k', kind);
    var h = '';
    for (var x = sp.min; x <= sp.max + 1e-9; x += sp.step) {
      var vv = rnd(x, sp);
      h += '<span data-v="' + vv + '">' + vv + sp.suf + '</span>';
    }
    pop.innerHTML = '<div class="pso-whl" tabindex="0" role="spinbutton" aria-label="' + sp.lb + '" aria-valuemin="' + sp.min + '" aria-valuemax="' + sp.max + '" aria-valuenow="' + v + '"><div class="pso-whl-in">' + h + '</div></div>';
    document.body.appendChild(pop);

    var w = pop.querySelector('.pso-whl');
    var rows = w.querySelectorAll('.pso-whl-in > span');
    var idxOf = function (val) { return Math.max(0, Math.min(rows.length - 1, Math.round((val - sp.min) / sp.step))); };
    var paint = function (i) { for (var j = 0; j < rows.length; j++) rows[j].classList.toggle('on', j === i); };
    var i0 = idxOf(v);
    paint(i0);
    w.scrollTop = i0 * ROW;

    var tmr = null, last = v;
    function commit(i, val) {
      if (val !== last) { last = val; if (kind === 'fs') setZ(val); else setLH(val); }
      w.setAttribute('aria-valuenow', String(val));
      paint(i);
    }
    w.addEventListener('scroll', function () {
      if (tmr) clearTimeout(tmr);
      tmr = setTimeout(function () {
        var i = Math.max(0, Math.min(rows.length - 1, Math.round(w.scrollTop / ROW)));
        commit(i, rnd(sp.min + i * sp.step, sp));
      }, 110);
    }, { passive: true });

    /* اللمس على الصف يطبّق فعلًا */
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

  /* الزر العائم ما يقعدش فوق أي شريط تنقّل سفلي */
  function place() {
    if (!fab) return;
    var b = 0, nav = src('nav.br-tools') || src('.br-tools') || src('nav.pt-nav');
    if (nav) {
      var r = nav.getBoundingClientRect();
      if (r.height > 20 && r.bottom >= innerHeight - 12) b = Math.round(innerHeight - r.top) + 10;
    }
    fab.style.bottom = 'calc(160px + env(safe-area-inset-bottom,0px))';
  }

  function open() { orbs.hidden = false; scrim.hidden = false; fab.classList.add('open'); var f = fab.querySelector('.pso-f'); if (f) f.setAttribute('aria-expanded', 'true'); render(); }
  function close() { orbs.hidden = true; scrim.hidden = true; fab.classList.remove('open'); var f = fab.querySelector('.pso-f'); if (f) f.setAttribute('aria-expanded', 'false'); closePop(); }

  function boot() { build(); dedupe(); render(); place(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  try { new MutationObserver(function () { dedupe(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
  setInterval(function () { build(); dedupe(); place(); if (orbs && !orbs.hidden) render(); }, 800);
  window.addEventListener('resize', function () { setTimeout(place, 120); });
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.pso-fab', PANEL = '.pso-orbs';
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
