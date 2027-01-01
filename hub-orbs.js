
/* ══════════════════════════════════════════════════════════════════════════════
   ٢٧ ديسمبر ٢٠٢٦ (قرار أبونا عبر التوجيه): زر «المزيد» العائم + ستارة الدواير
   (الوضع · الأقسام · لفوق). «المزيد» كان موجود مرتين في بيت أبويا (زر في الهيدر
   وزر في الشريط السفلي) — الاتنين اتشالوا، والقايمة نفسها (#sheetMore) ما اتلمستش.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  if (window.__hubOrbs) return;
  window.__hubOrbs = 1;

  var SVG = function (d) {
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var IC = {
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    up: '<path d="M12 19V5"/><path d="M5.5 11.5 12 5l6.5 6.5"/>'
  };

  /* ألوان لوحة «مزيد» — ٣١ ديسمبر ٢٠٢٦ (عيب بصري مؤكد على الجذر في الوضع النهاري:
     الخلفية كانت بتطلع سوداء والتسميات سوداء عليها).
     السبب: الكود كان بياخد لون الخلفية من أول ورقة في الصفحة من غير ما يتأكد إن اللون
     يناسب الثيم، فورقة غامقة في النهاري كانت بتلوّن اللوحة سوداء.
     الإصلاح: الثيم هو اللي بيحدد الألوان الأساسية (نهاري/ليلي)، وأي لون مقروء من الصفحة
     بيتقبل بس لو سطوعه متوافق مع الثيم — وإلا بيرجع للافتراضي. */
  function lumOf(rgb) {
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(String(rgb || ''));
    if (!m) return null;
    return 0.299 * (+m[1]) + 0.587 * (+m[2]) + 0.114 * (+m[3]);
  }
  function sheetColors() {
    var dark = /^(dark|night)$/.test(document.documentElement.getAttribute('data-theme') || '');
    var out = dark
      ? { bg: '#171514', fg: '#FAF4E9', bd: 'rgba(250,244,233,.18)' }
      : { bg: '#FFFDF7', fg: '#241C1A', bd: 'rgba(0,0,0,.18)' };
    var s = document.querySelector('#sheetMore .sheet') || document.querySelector('.sheet');
    if (!s) return out;
    var cs = getComputedStyle(s);
    var b = cs.backgroundColor, f = cs.color, d = cs.borderTopColor;
    var lb = lumOf(b), lf = lumOf(f), ld = lumOf(d);
    if (lb !== null && b !== 'rgba(0, 0, 0, 0)') {
      if (dark && lb < 110) out.bg = b;                 /* غامق فعلًا في الليلي */
      else if (!dark && lb > 210) out.bg = b;           /* فاتح فعلًا في النهاري */
    }
    if (lf !== null) {
      if (dark && lf > 140) out.fg = f;
      else if (!dark && lf < 120) out.fg = f;
    }
    if (ld !== null && d !== 'rgba(0, 0, 0, 0)') {
      if (dark && ld > 90) out.bd = d;
      else if (!dark && ld < 200) out.bd = d;
    }
    /* ضمانة أخيرة: لازم في تباين حقيقي بين الخلفية والنص في الوضعين */
    var lbg = lumOf(out.bg), lfg = lumOf(out.fg);
    if (lbg !== null && lfg !== null && Math.abs(lbg - lfg) < 90) {
      out.fg = lbg > 128 ? '#241C1A' : '#FAF4E9';
      if (Math.abs(lbg - lumOf(out.fg)) < 90) { out.bg = '#FFFDF7'; out.fg = '#241C1A'; }
    }
    return out;
  }

  function ensureCSS() {
    var s = document.getElementById('hub-orbs-css');
    if (s && s.getAttribute('data-v') === '3') return;
    if (!s) { s = document.createElement('style'); s.id = 'hub-orbs-css'; (document.head || document.documentElement).appendChild(s); }
    s.textContent = [
      '.h-fab{position:fixed;z-index:70;left:12px;bottom:calc(160px + env(safe-area-inset-bottom,0px));width:52px;height:52px}',
      '.h-fab[hidden]{display:none!important}',
      '.h-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-family:inherit;font-size:23px;line-height:1;color:#f7efe1;background:#6E1A24;border:1px solid #C8A24A;box-shadow:0 12px 26px -14px rgba(0,0,0,.5),0 2px 6px rgba(0,0,0,.08);transition:transform .22s ease;-webkit-tap-highlight-color:transparent}',
      '.h-fab.open .h-f{transform:rotate(45deg)}',
      /* ٢٨ ديسمبر ٢٠٢٦ (عيب مقيس): الـscrim كان z-index ٦٩ — فوق الدواير (الفاب ٦٥) وفوق
     شريط التابات (٤٠)، فكان بيبلع كل ضغطة: elementFromPoint على مركز أي دايرة كان
     بيرجّع h-scrim، والوضع والتابات ميتة والقائمة مفتوحة. بقى ٣٠: فوق محتوى الصفحة
     (اللي بيقفل القائمة بالضغط بره) وتحت التابات (٤٠) وتحت الفاب (٦٥). */
  '.h-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:transparent;-webkit-tap-highlight-color:transparent;z-index:30}',
      '.h-scrim[hidden]{display:none!important}',
      '.h-orbs{position:absolute;left:0;bottom:60px;display:grid;grid-auto-flow:column;grid-template-rows:auto;gap:9px 10px;padding:9px 9px 14px;border-radius:20px;background:var(--hcard,#FFFDF7);color:var(--hink,#241C1A);border:1px solid var(--hline,rgba(0,0,0,.18));box-shadow:0 14px 34px -18px rgba(0,0,0,.5);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}',
      /* ٣١ ديسمبر ٢٠٢٦: ألوان اللوحة بقت تتبع الثيم من CSS مباشرة (كانت بتُحسب بالـJS
         وتطلع سوداء في النهاري). مفيش قيم inline بتحصل بعد كده. */
      '.h-orbs{--hcard:#FFFDF7;--hink:#241C1A;--hline:rgba(0,0,0,.18);--horb:rgba(0,0,0,.055)}',
      'html[data-theme="dark"] .h-orbs,html[data-theme="night"] .h-orbs{--hcard:#171514;--hink:#FAF4E9;--hline:rgba(250,244,233,.18);--horb:rgba(255,255,255,.09)}',
      'html[data-theme="dark"] .h-lb,html[data-theme="night"] .h-lb{color:#FAF4E9;text-shadow:0 0 3px #171514,0 0 4px #171514}',
      'html[data-theme="dark"] .h-orb,html[data-theme="night"] .h-orb{color:#FAF4E9}',
      '.h-orbs[hidden]{display:none!important}',
      /* في بيت أبويا اللوحة بتتعلّق على زر «المزيد» في البار نفسه (مفيش فاب) */
      '.h-orbs.h-orbs-fixed{position:fixed!important;z-index:71}',
      '.h-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;margin:0;width:auto;min-width:0;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.h-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:inherit;background:var(--horb,#F5EFE3);border:1px solid var(--hline,rgba(0,0,0,.18));box-shadow:0 6px 14px -12px rgba(0,0,0,.4);-webkit-tap-highlight-color:transparent}',
      '.h-orb svg{width:21px;height:21px;display:block}',
      '.h-c:active .h-orb{transform:scale(.94)}',
      '.h-lb{font-size:10px;font-weight:700;line-height:1.45;color:inherit;white-space:nowrap;max-width:100%;overflow:visible;text-shadow:0 0 3px var(--hcard,#FFFDF7),0 0 4px var(--hcard,#FFFDF7)}',
      '@media (max-height:430px){.h-lb{display:none}}',
      '@media (max-width:380px){.h-orbs{gap:8px 8px;padding:7px 7px 12px}}',
      '.h-empty{display:none!important}',
      '#h-hold{position:fixed!important;left:-10000px!important;top:0!important;width:160px!important;height:120px!important;opacity:0!important;pointer-events:none!important;overflow:hidden!important;z-index:-1!important;display:block!important}'
    ].join('');
    s.setAttribute('data-v', '3');
  }

  var fab, scrim, panel;
  function cell(k, lb, ic) {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'h-c'; c.setAttribute('data-h', k);
    c.innerHTML = '<span class="h-orb">' + SVG(ic) + '</span><span class="h-lb" aria-hidden="true">' + lb + '</span>';
    c.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (k === 'night') { closeAll(); var th = document.querySelector('.thm'); if (th) th.click(); }
      else if (k === 'sections') {
        closeAll();
        var mb = document.getElementById('menuBtn') || document.getElementById('moreBtn');
        if (mb) mb.click();
      }
      else if (k === 'up') { closeAll(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    return c;
  }
  function build() {
    ensureCSS();
    if (fab) return;
    var moreBtn = document.getElementById('moreBtn');
    fab = document.createElement('div');
    fab.className = 'h-fab';
    scrim = document.createElement('button');
    scrim.className = 'h-scrim'; scrim.type = 'button'; scrim.hidden = true; scrim.setAttribute('aria-label', 'إغلاق');
    panel = document.createElement('div');
    panel.className = 'h-orbs'; panel.hidden = true;
    var f = document.createElement('button');
    f.className = 'h-f'; f.type = 'button'; f.setAttribute('aria-label', 'المزيد'); f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '···';
    f.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); toggle(); });
    panel.appendChild(cell('night', 'الوضع', IC.moon));
    panel.appendChild(cell('sections', 'الأقسام', IC.menu));
    panel.appendChild(cell('up', 'لفوق', IC.up));
    if (moreBtn) {
      /* ٢٨ ديسمبر ٢٠٢٦ (طلب أبونا ٧:٢٠ م): في بيت أبويا زر «المزيد» قاعد في البار السفلي
         بلونه الماروني — مفيش فاب عايم خالص. البار نفسه هو اللي بيفتح اللوحة. */
      fab.style.setProperty('display', 'none', 'important');
      panel.classList.add('h-orbs-fixed');
      document.body.appendChild(panel);
      moreBtn.setAttribute('aria-haspopup', 'true');
      moreBtn.setAttribute('aria-expanded', 'false');
      /* مستمع في مرحلة الالتقاط: بيمنع شيت «المزيد» القديم بتاع الصفحة قبل ما يشتغل،
         عشان يبقى مدخل واحد بس (الدواير) — قاعدة عدم التكرار. */
      if (!window.__hubMoreBound) {
        window.__hubMoreBound = 1;
        document.addEventListener('click', function (ev) {
          var t = ev.target && ev.target.closest ? ev.target.closest('#moreBtn') : null;
          if (!t) return;
          ev.preventDefault(); ev.stopPropagation(); toggle();
        }, true);
      }
    } else {
      fab.appendChild(panel);
      fab.appendChild(f);
      document.body.appendChild(fab);
    }
    document.body.appendChild(scrim);
    scrim.addEventListener('click', function (ev) { ev.preventDefault(); closeAll(); });
    window.addEventListener('resize', place, { passive: true });
    place();
    setTimeout(place, 400); setTimeout(place, 1200);
  }
  function place() {
    if (fab) fitLabels();
    var mb = document.getElementById('moreBtn');
    if (mb && panel && panel.classList.contains('h-orbs-fixed')) {
      var r = mb.getBoundingClientRect();
      if (!r.width) return;
      panel.style.position = 'fixed';
      panel.style.left = Math.round(r.left) + 'px';
      panel.style.bottom = Math.round(window.innerHeight - r.top + 8) + 'px';
      panel.style.top = 'auto';
    }
  }
  function fitLabels() {
    var cells = panel ? panel.querySelectorAll('.h-c') : [];
    for (var i = 0; i < cells.length; i++) {
      var orb = cells[i].querySelector('.h-orb');
      var lb = cells[i].querySelector('.h-lb');
      if (!orb || !lb || !lb.offsetParent) continue;
      lb.style.fontSize = '';
      var max = Math.round(orb.getBoundingClientRect().width) - 3;
      var size = parseFloat(getComputedStyle(lb).fontSize) || 10;
      var guard = 0;
      while (lb.getBoundingClientRect().width > max && size > 6.5 && guard++ < 20) {
        size = Math.round((size - 0.25) * 100) / 100;
        lb.style.fontSize = size + 'px';
      }
    }
  }
  var themeObserver;
  function applyPanelColors() {
    if (!panel) return;
    /* ٣١ ديسمبر ٢٠٢٦: الألوان بقت من CSS حسب data-theme — بنشيل أي قيم inline قديمة
       كانت بتطلع لوحة سوداء بتسميات سوداء في الوضع النهاري. */
    ['--hcard', '--hink', '--hline', '--horb'].forEach(function (k) { panel.style.removeProperty(k); });
  }
  function watchTheme() {
    if (themeObserver || !window.MutationObserver) return;
    themeObserver = new MutationObserver(function () {
      if (panel && !panel.hidden) applyPanelColors();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function toggle() {
    if (!panel.hidden) { closeAll(); return; }
    ensureCSS();
    applyPanelColors();
    watchTheme();
    panel.hidden = false; scrim.hidden = false;
    fab.classList.add('open');
    var f = fab.querySelector('.h-f');
    if (f) f.setAttribute('aria-expanded', 'true');
    var mb = document.getElementById('moreBtn');
    if (mb) mb.setAttribute('aria-expanded', 'true');
    place();
    fitLabels();
  }
  function closeAll() {
    if (!fab) return;
    panel.hidden = true; scrim.hidden = true;
    fab.classList.remove('open');
    var f = fab.querySelector('.h-f');
    if (f) f.setAttribute('aria-expanded', 'false');
    var mb = document.getElementById('moreBtn');
    if (mb) mb.setAttribute('aria-expanded', 'false');
  }

  /* إلغاء التكرار: زر الوضع وزر المزيد (الهيدر) وزر المزيد (التابات) يخرجوا من مكانهم
     ويبقوا عايشين في حاوية مخفية، عشان دوال التطبيق (فتح #sheetMore) تفضل شغالة. */
  var HOLD = null, moT = null;
  function holder() {
    if (HOLD && HOLD.isConnected) return HOLD;
    HOLD = document.getElementById('h-hold');
    if (!HOLD) { HOLD = document.createElement('div'); HOLD.id = 'h-hold'; HOLD.setAttribute('aria-hidden', 'true'); document.body.appendChild(HOLD); }
    return HOLD;
  }
  function park(el) {
    if (!el) return;
    var box = holder();
    if (box.contains(el)) return;
    var cell = el.closest ? el.closest('.cu-cell') : null;
    var target = (cell && cell.parentNode && !box.contains(cell)) ? cell : el;
    if (el.id) {
      var olds = [].slice.call(box.querySelectorAll('[id="' + el.id + '"]'));
      for (var i = 0; i < olds.length; i++) {
        if (olds[i] === el) continue;
        var oc = olds[i].closest ? olds[i].closest('.cu-cell') : null;
        (oc || olds[i]).remove();
      }
    }
    box.appendChild(target);
  }
  function layoutBar() {
    var row = document.querySelector('.cu-row[data-cu-row]');
    if (!row) return;
    if (row.style.getPropertyValue('justify-content') !== 'center') row.style.setProperty('justify-content', 'center', 'important');
    var tc = row.querySelector('.cu-cell[data-cu-cell="title"]');
    if (tc) {
      var T = { flex: '0 1 auto', width: 'auto', 'max-width': 'calc(100% - 60px)' };
      for (var t in T) if (tc.style.getPropertyValue(t) !== T[t]) tc.style.setProperty(t, T[t], 'important');
      var tn = tc.querySelector('[data-cu-role="title"]');
      if (tn) {
        var N = { flex: '0 1 auto', width: 'auto', 'max-width': '100%' };
        for (var n in N) if (tn.style.getPropertyValue(n) !== N[n]) tn.style.setProperty(n, N[n], 'important');
      }
    }
  }
  function hideDups() {
    park(document.querySelector('header.aerf-hdr .thm'));
    park(document.getElementById('menuBtn'));
    /* ٢٨ ديسمبر ٢٠٢٦: زر «المزيد» .tb في البار السفلي هو المدخل الرسمي (طلب أبونا ٧:٢٠ م) — ما بيتشالش. */
    var cells = document.querySelectorAll('.cu-row > .cu-cell');
    for (var ci = 0; ci < cells.length; ci++) {
      var kids = cells[ci].children, live = 0;
      for (var kj = 0; kj < kids.length; kj++) if (getComputedStyle(kids[kj]).display !== 'none') live++;
      if (!kids.length || live === 0) cells[ci].style.setProperty('display', 'none', 'important');
    }
    layoutBar();
  }
  function watch() {
    try {
      var mo = new MutationObserver(function () {
        clearTimeout(moT);
        moT = setTimeout(function () { try { hideDups(); } catch (e) { } }, 60);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    window.addEventListener('resize', function () { setTimeout(function () { try { hideDups(); } catch (e) { } }, 60); }, { passive: true });
  }
  function start() {
    build();
    try { hideDups(); } catch (e) { }
    watch();
    var fast = 0, fi = setInterval(function () { try { hideDups(); } catch (e) { } if (++fast > 20) clearInterval(fi); }, 150);
    setInterval(function () { if (!document.querySelector('.h-fab')) { fab = null; build(); } try { hideDups(); } catch (e) { } }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
