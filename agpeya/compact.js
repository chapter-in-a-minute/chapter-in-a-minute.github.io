/* compact.js — إزالة تكرار سطر المصدر (أمر أبونا ٢١ ديسمبر ٢٠٢٦): يظهر مرة واحدة */
(function () {
  'use strict';
  function fix() {
    var boxes = document.querySelectorAll('.srcbox');
    for (var i = 0; i < boxes.length; i++) {
      var b = boxes[i];
      var span = b.querySelector('span'), link = b.querySelector('.srclink');
      if (!span || span.__chFixed) continue;
      span.__chFixed = 1;
      var t = (span.textContent || '').replace(/\s+/g, ' ').trim();
      /* «المصدر — » في أول السطر تكرار لعلامة «المصدر» نفسها */
      var t2 = t.replace(/^المصدر\s*[—–-]\s*/, '');
      if (t2 !== t) span.textContent = t2;
      var lt = link ? (link.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (lt && t2 === lt) span.style.display = 'none';
    }
  }
  var t = null;
  function sched() { clearTimeout(t); t = setTimeout(fix, 50); }
  document.addEventListener('DOMContentLoaded', sched);
  addEventListener('load', sched);
  addEventListener('hashchange', sched);
  try { new MutationObserver(sched).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
  setInterval(fix, 900);
})();
