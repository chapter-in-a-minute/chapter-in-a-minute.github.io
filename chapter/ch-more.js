/* إصحاح × دقيقة — «مزيد» في صفحة السفر
   ٢٨ ديسمبر ٢٠٢٦ (قرار أبونا ١٠:٠٧ م): التلات مجموعات كلها (١٣ عنصر) تتجمّع في زر «مزيد»:
   التكبير · التباعد (بكرات شغالة بنفس السلوك) · البحث · القمر · تابات السفر الأربعة ·
   أزرار أقسام المقدمة الخمسة. الأصل بيتشال من مكانه، والدايرة بتنادي الأصل — مفيش منطق مكرر.
   الشريط العلوي بعد كده: رجوع · اللوجو · اسم السفر · «مزيد». */
(function () {
  'use strict';
  if (window.__chMore) return;
  window.__chMore = 1;

  var CSS_ID = 'ch-more-css', FAB = null, PANEL = null, SCRIM = null, WROW = null, GRID = null;
  var open = false, moT = 0, moved = false;

  function ensureCSS() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style');
    s.id = CSS_ID;
    s.textContent = [
      '.ch-fab{position:fixed;z-index:9999;left:12px;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:52px;height:52px}',
      '.ch-fab[hidden]{display:none!important}',
      '.ch-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font:700 22px/1 system-ui;color:#f7efe1;background:#6E1A24;border:1px solid #C8A24A;box-shadow:0 10px 24px -12px rgba(110,26,36,.65);-webkit-tap-highlight-color:transparent;cursor:pointer}',
      '.ch-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:rgba(0,0,0,.18);z-index:9998;-webkit-tap-highlight-color:transparent}',
      '.ch-scrim[hidden]{display:none!important}',
      '.ch-orbs{position:fixed;z-index:10000;max-width:calc(100vw - 24px);background:#fffdf7;border:1px solid #e0d3b6;border-radius:18px;padding:10px 12px 12px;box-shadow:0 18px 40px -18px rgba(60,40,10,.45);direction:rtl;max-height:calc(100vh - 96px);overflow:auto}',
      '.ch-orbs[hidden]{display:none!important}',
      '.ch-wrow{display:flex;align-items:center;justify-content:center;gap:8px;padding:2px 0 8px;border-bottom:1px solid #efe3c9;margin-bottom:10px}',
      '.ch-wrow .barwhl{position:static!important;inset:auto!important;transform:none!important;display:flex!important;gap:10px!important;align-items:center;height:52px;min-height:52px}',
      '.ch-wrow .barwhl .whl{position:relative;height:44px!important;min-height:44px!important;overflow-y:auto;overflow-x:hidden;font-size:14px!important}',
      /* لون البكرات كان أبيض للشريط العنابي — جوّه اللوحة الفاتحة بقى ماروني */
      '.ch-wrow .barwhl, .ch-wrow .barwhl span{color:#6E1A24!important}',
      '.ch-grid{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-start}',
      '.ch-c{flex:1 1 auto;max-width:100%;background:none;border:0;padding:0;cursor:pointer;font-family:inherit}',
      '.ch-orb{min-width:76px;max-width:100%;min-height:44px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:#fffdf7;border:1px solid #c9a24a;color:#6E1A24;font:700 13px/1.25 "BCX Amiri",system-ui,sans-serif;text-align:center;padding:6px 10px;box-sizing:border-box;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;word-break:break-word;hyphens:auto}',
      '.ch-c.on .ch-orb{background:#6E1A24;color:#fbf3e6;border-color:#6E1A24}',
      '.ch-lb{display:none}',
      'html[data-theme="dark"] .ch-orbs{background:#221b16;border-color:#4a3d2c}',
      'html[data-theme="dark"] .ch-orb{background:#2e251c;border-color:#8a6c2c;color:#f0d9a8}',
      'html[data-theme="dark"] .ch-lb{color:#e2c890}',
      'html[data-theme="dark"] .ch-wrow{border-color:#4a3d2c}'
    ].join('');
    document.head.appendChild(s);
  }

  /* العناصر: ٢ بكرات (بتتنقل زي ما هي) + ١١ دايرة (بتنادي الأصل) */
  function circleSpecs() {
    var out = [];
    var tb = document.getElementById('tb');
    if (tb) out.push({ el: tb, label: 'الوضع', kind: 'tool', hide: tb });
    var sr = document.getElementById('pSrch');
    if (sr) out.push({ el: sr, label: 'البحث', kind: 'tool', hide: sr });
    /* ٢٨ ديسمبر ٢٠٢٦ (قرار أبونا ١٠:٣٦ م): «الإصحاحات» و«مقدمة» بقوا مربعين في الصفحة،
       فمش داخلين في «مزيد» (ولا قسم «المقدمة» لأنه نفس المحتوى) — صفر تكرار. */
    var HIDE_TABS = { ch: 1, overview: 1 };
    var tabs = document.querySelectorAll('.booktabs [data-btab]');
    for (var i = 0; i < tabs.length; i++) {
      if (HIDE_TABS[tabs[i].getAttribute('data-btab')]) continue;
      out.push({ el: tabs[i], label: (tabs[i].textContent || '').trim(), kind: 'tab', on: tabs[i].classList.contains('on'), row: tabs[i].closest('.booktabs') });
    }
    var chips = document.querySelectorAll('.toc .chip[data-jump]');
    for (var j = 0; j < chips.length; j++) {
      if ((chips[j].textContent || '').trim() === 'المقدمة') continue;   /* نفس محتوى مربع «مقدمة السفر» */
      out.push({ el: chips[j], label: (chips[j].textContent || '').trim(), kind: 'sec', row: chips[j].closest('.toc') });
    }
    return out;
  }

  function ensureShell() {
    ensureCSS();
    if (FAB) return;
    FAB = document.createElement('div'); FAB.className = 'ch-fab';
    var f = document.createElement('button'); f.type = 'button'; f.className = 'ch-f';
    f.setAttribute('aria-label', 'مزيد'); f.innerHTML = '···';
    f.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(); });
    FAB.appendChild(f);
    SCRIM = document.createElement('button'); SCRIM.className = 'ch-scrim'; SCRIM.type = 'button';
    SCRIM.setAttribute('aria-label', 'إغلاق'); SCRIM.hidden = true;
    SCRIM.addEventListener('click', function (e) { e.preventDefault(); close(); });
    PANEL = document.createElement('div'); PANEL.className = 'ch-orbs'; PANEL.hidden = true;
    WROW = document.createElement('div'); WROW.className = 'ch-wrow';
    GRID = document.createElement('div'); GRID.className = 'ch-grid';
    PANEL.appendChild(WROW); PANEL.appendChild(GRID);
    document.body.appendChild(SCRIM); document.body.appendChild(PANEL); document.body.appendChild(FAB);
  }

  function moveWheels() {
    /* ٢٨ ديسمبر ٢٠٢٦ (عيب مقيس في النشر: ٤ بكرات في الصفحة): التطبيق بيعيد بناء الشريط
       وبينشئ بكرات جديدة، فكانت القديمة تفضل في اللوحة والقيم تختلف (1.00/50% مقابل
       1.60/100%). دلوقتي: عنصر واحد بس — بنشيل أي بكرات قديمة في اللوحة، وبننقل اللي
       في الشريط حاليًا (نفس العنصر بالحالة الحقيقية). */
    /* البكرات بتتعمل في أكتر من حاوية حسب الحالة: .cu-row أو header .wrap —
       بندوّر عليها في المكانين، وأول عنصر موجود هو اللي بيتنقل (عنصر واحد بس في الصفحة). */
    var w = document.querySelector('.cu-row .barwhl') || document.querySelector('header .barwhl') || document.querySelector('.top .barwhl') || document.querySelector('.barwhl');
    if (!w) return;
    var olds = [].slice.call(WROW.querySelectorAll('.barwhl'));
    for (var i = 0; i < olds.length; i++) {
      if (olds[i] !== w && olds[i].parentNode) olds[i].parentNode.removeChild(olds[i]);
    }
    if (WROW.contains(w)) return;
    var cell = w.closest('.cu-cell') || w.closest('.wrap');
    WROW.appendChild(w);                      /* نفس العنصر — البكرات بتفضل شغالة زي ما هي */
    if (cell && !cell.children.length) cell.style.setProperty('display', 'none', 'important');
  }

  function render() {
    var specs = circleSpecs();
    if (!specs.length) { if (FAB) FAB.hidden = true; return; }
    ensureShell();
    FAB.hidden = false;
    moveWheels();
    fitFab();
    GRID.innerHTML = '';
    for (var i = 0; i < specs.length; i++) {
      (function (sp) {
        var c = document.createElement('button');
        c.type = 'button'; c.className = 'ch-c' + (sp.on ? ' on' : '');
        var o = document.createElement('span'); o.className = 'ch-orb';
        o.textContent = (sp.label || '');   /* النص كامل — مفيش قص */
        var lb = document.createElement('span'); lb.className = 'ch-lb';
        lb.textContent = sp.kind === 'tab' ? 'تاب' : (sp.kind === 'sec' ? 'قسم' : '');
        c.appendChild(o); if (lb.textContent) c.appendChild(lb);
        c.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          close();
          try { sp.el.click(); } catch (err) { }
        });
        GRID.appendChild(c);
        if (sp.row) sp.row.style.setProperty('display', 'none', 'important');
        if (sp.hide) {
          sp.hide.style.setProperty('display', 'none', 'important');
          var cell = sp.hide.closest('.cu-cell');
          if (cell) cell.style.setProperty('display', 'none', 'important');
        }
      })(specs[i]);
    }
    /* أي خلية في الشريط فضيت بعد النقل بتتشال من التخطيط */
    var cells = document.querySelectorAll('.cu-row > .cu-cell');
    for (var ci = 0; ci < cells.length; ci++) {
      var kids = cells[ci].children, live = 0;
      for (var kj = 0; kj < kids.length; kj++) {
        var st = getComputedStyle(kids[kj]);
        if (st.display !== 'none' && kids[kj].getBoundingClientRect().width > 0) live++;
      }
      if (!kids.length || live === 0) cells[ci].style.setProperty('display', 'none', 'important');
    }
  }

  function fitFab() {
    if (!FAB) return;
    var ob = document.getElementById('offlinebar');
    var extra = 0;
    if (ob) {
      var cs = getComputedStyle(ob), r = ob.getBoundingClientRect();
      if (cs.display !== 'none' && r.height > 0 && r.top > window.innerHeight * 0.6) extra = Math.round(r.height);
    }
    FAB.style.bottom = 'calc(' + (16 + extra) + 'px + env(safe-area-inset-bottom,0px))';
  }

  /* ٢٨ ديسمبر ٢٠٢٦ (طلب أبونا: «أو فراغات بلا داعي تلغى» + توسيط):
     كارت «مقدمة السفر» كان بعرض الصفحة كلها والنص كله على اليمين. بنقيس أعرض نص
     جوّاه (Range على النص نفسه) وبنخلي عرض الكارت على قد المحتوى + ١٠px حشو، ومتوسّط. */
  function fitIntro() {
    var o = document.getElementById('opc');
    if (!o) return;
    var leaves = o.querySelectorAll('.pck, .pcn, .pcgo');
    if (!leaves.length) return;
    o.style.setProperty('width', 'auto', 'important');
    var mx = 0;
    for (var i = 0; i < leaves.length; i++) {
      try {
        var r = document.createRange();
        r.selectNodeContents(leaves[i]);
        var w = r.getBoundingClientRect().width;
        if (w > mx) mx = w;
      } catch (e) { }
    }
    if (!mx) return;
    var host = o.parentElement ? o.parentElement.clientWidth : window.innerWidth;
    var target = Math.min(host, Math.ceil(mx) + 20);
    o.style.setProperty('width', target + 'px', 'important');
    o.style.setProperty('max-width', '100%', 'important');
    o.style.setProperty('padding-left', '10px', 'important');
    o.style.setProperty('padding-right', '10px', 'important');
    o.style.setProperty('margin-left', 'auto', 'important');
    o.style.setProperty('margin-right', 'auto', 'important');
    o.style.setProperty('justify-content', 'center', 'important');
    o.style.setProperty('text-align', 'center', 'important');
  }

  function place() {
    if (!PANEL || PANEL.hidden) return;
    var W = window.innerWidth;
    var r = FAB.getBoundingClientRect();
    var pw = PANEL.offsetWidth, ph = PANEL.offsetHeight;
    var left = Math.round(r.left);
    if (left + pw > W - 8) left = Math.max(8, W - 8 - pw);
    if (left < 8) left = 8;
    var top = Math.round(r.top - 8 - ph);
    if (top < 8) top = 8;
    PANEL.style.left = left + 'px'; PANEL.style.top = top + 'px';
    PANEL.style.width = Math.min(pw, W - 16) + 'px';
  }

  function toggle() { if (open) close(); else openPanel(); }
  function openPanel() { render(); PANEL.hidden = false; SCRIM.hidden = false; open = true; place(); }
  function close() { if (PANEL) PANEL.hidden = true; if (SCRIM) SCRIM.hidden = true; open = false; }

  /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا: «الزيادة على الشمال شيله»): زر «مزيد» الشمال مالوش
     لازمة في صفحة الإصحاح — أدوات الإصحاح كلها (الفهرس · حجم الخط · التباعد · البحث ·
     الوضع من الهيدر · لفوق) في الزر اليمين أو في الهيدر. الزر بيفضل في صفحة السفر بس،
     واللي بيتشال هو العنصر نفسه من الصفحة (مش إخفاء CSS) عشان ما يتكررش بعد إعادة الرسم. */
  function isChapterPage() { return /^#\/b\/[^\/]+\/[^\/]+/.test(location.hash || ''); }
  function dropShell() {
    if (open) close();
    try { if (FAB && FAB.parentNode) FAB.parentNode.removeChild(FAB); } catch (e) { }
    try { if (PANEL && PANEL.parentNode) PANEL.parentNode.removeChild(PANEL); } catch (e) { }
    try { if (SCRIM && SCRIM.parentNode) SCRIM.parentNode.removeChild(SCRIM); } catch (e) { }
    FAB = PANEL = SCRIM = WROW = GRID = null;
  }
  function refresh() {
    try {
      if (isChapterPage()) { dropShell(); return; }
      ensureShell(); render(); fitIntro(); if (open) place();
    } catch (e) { }
  }
  function start() {
    var n = 0, iv = setInterval(function () { refresh(); if (++n > 40) clearInterval(iv); }, 400);
    refresh();
    try {
      var mo = new MutationObserver(function () { clearTimeout(moT); moT = setTimeout(refresh, 120); });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    window.addEventListener('resize', function () { setTimeout(refresh, 100); }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
