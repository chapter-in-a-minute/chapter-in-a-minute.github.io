/* more-wheels.js — ٣١ ديسمبر ٢٠٢٦
   بند أبونا: «التكبير والتباعد يتشالوا من الستارة العلوية ويدخلوا جوّه زر المزيد».
   التطبيقات اللي لوحة «مزيد» فيها أوامر بس (من غير تحكم) مينفعش يتشال منها البكر
   من غير بديل. السكربت ده بينقل بكرة التطبيق الحقيقية نفسها (نفس العنصر ونفس ربطها)
   من الستارة لكارت «مزيد» في صف صغير بأسماء واضحة — فالتحكم بيفضل شغال، والستارة بتفضى.
   الاستخدام: <script src="/shared/ui/more-wheels.js?v=mw1-20261231-1125"
              data-panel=".ke-orbs" defer></script> */
(function () {
  'use strict';
  var self = document.currentScript;
  var panelSel = (self && self.getAttribute('data-panel')) || '[class$="-orbs"]';
  var ROW = 'mw-row';

  function css() {
    if (document.getElementById('mw-css')) return;
    var s = document.createElement('style'); s.id = 'mw-css';
    s.textContent = [
      '.mw-row{display:flex;align-items:center;justify-content:center;gap:14px;padding-top:8px;margin-top:2px;border-top:1px solid rgba(201,162,74,.45);width:100%;box-sizing:border-box}',
      '.mw-cell{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}',
      '.mw-lb{font:700 10px/1.2 system-ui,sans-serif;color:#6E1A24;white-space:nowrap}',
      'html[data-theme="dark"] .mw-lb,html[data-theme="night"] .mw-lb{color:#f0d9a8}',
      '.mw-row .whl{height:132px!important;width:84px!important;min-width:84px!important;max-width:84px!important;overflow-y:auto!important;overflow-x:hidden!important;border:0!important;background:transparent!important;box-shadow:none!important;border-radius:14px!important;color:#6E1A24!important}',
      'html[data-theme="dark"] .mw-row .whl,html[data-theme="night"] .mw-row .whl{color:#f0d9a8!important}',
      '.mw-row .whl .whl-in{padding:44px 0!important}',
      '.mw-row .whl .whl-in>span{display:flex!important;align-items:center!important;justify-content:center!important;height:44px!important;line-height:44px!important;font-size:13.5px!important;font-weight:700!important;opacity:.6}',
      '.mw-row .whl .whl-in>span.on{opacity:1!important}'
    ].join('');
    document.head.appendChild(s);
  }

  function headerWheels() {
    return [].slice.call(document.querySelectorAll('header .whl, .cu-row .whl, [data-cu] .whl')).filter(function (w) {
      return !w.closest('.' + ROW);
    });
  }

  function tick() {
    var panel = document.querySelector(panelSel);
    if (!panel) return;
    var wh = headerWheels();
    if (!wh.length) return;
    css();
    var row = panel.querySelector('.' + ROW);
    var fresh = wh.some(function (w) { return !row || !row.contains(w); });
    if (row && !fresh) return;
    if (row) row.innerHTML = '';
    if (!row) { row = document.createElement('div'); row.className = ROW; panel.appendChild(row); }
    wh.forEach(function (w) {
      var cell = document.createElement('div'); cell.className = 'mw-cell';
      var lb = document.createElement('span'); lb.className = 'mw-lb';
      lb.textContent = (w.textContent || '').indexOf('%') >= 0 ? 'الحجم' : 'التباعد';
      cell.appendChild(w);            /* نفس العنصر — ربطه وحالته بيفضلوا زي ما هما */
      cell.appendChild(lb);
      row.appendChild(cell);
    });
    /* خانة الستارة اللي فضيت تتشال من التخطيط */
    var cells = document.querySelectorAll('.cu-row > .cu-cell');
    for (var i = 0; i < cells.length; i++) {
      var kids = cells[i].children, live = 0;
      for (var j = 0; j < kids.length; j++) {
        if (getComputedStyle(kids[j]).display !== 'none' && kids[j].getBoundingClientRect().width > 0) live++;
      }
      if (!kids.length || live === 0) cells[i].style.setProperty('display', 'none', 'important');
    }
  }

  function start() {
    var n = 0, iv = setInterval(function () { tick(); if (++n > 40) clearInterval(iv); }, 250);
    tick();
    setInterval(tick, 1500);
    window.addEventListener('resize', function () { setTimeout(tick, 120); }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
