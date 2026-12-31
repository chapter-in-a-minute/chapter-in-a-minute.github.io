/* curtain-wheels-off.js — ٣١ ديسمبر ٢٠٢٦
   بند أبونا: «التكبير والتباعد يتشالوا من الستارة العلوية ويدخلوا جوّه زر المزيد».
   السكربت ده بيخفّي بكرات التكبير/التباعد من الستارة **بشرط** إن التطبيق عنده
   لوحة «مزيد» فيها تحكم فعلي (دواير). لو اللوحة مفيهاش التحكم، مفيش أي إخفاء —
   عشان ما نضيّعش على أبونا التكبير. الإخفاء على العنصر نفسه وعلى خانته لو فضيت.
   الاستخدام: <script src="/shared/ui/curtain-wheels-off.js?v=cwo1-20261231-1115"
              data-panel=".kt-orbs" data-need="2" defer></script> */
(function () {
  'use strict';
  var self = document.currentScript;
  var panelSel = (self && self.getAttribute('data-panel')) || '[class$="-orbs"]';
  var need = parseInt((self && self.getAttribute('data-need')) || '2', 10);
  var mode = (self && self.getAttribute('data-mode')) || 'hide';   /* hide | remove */

  function css() {
    if (document.getElementById('cwo-css')) return;
    var s = document.createElement('style'); s.id = 'cwo-css';
    s.textContent = '[data-cwo-off]{display:none!important}';
    (document.head || document.documentElement).appendChild(s);
  }

  function hide() {
    css();
    var panel = document.querySelector(panelSel);
    if (!panel) return false;
    var cells = panel.children;
    if (!cells || cells.length < need) return false;      /* مفيش تحكم في اللوحة = منلمسش الستارة */
    var wh = document.querySelectorAll('header .whl, .cu-row .whl, [data-cu] .whl, .bawwhlrow .whl');
    var did = false;
    for (var i = 0; i < wh.length; i++) {
      var w = wh[i];
      if (panel.contains(w)) continue;
      if (mode === 'remove') {
        /* التطبيقات اللي بتعيد بناء الشريط وقواعدها بـ!important بمحدّدات ID:
           الإخفاء مش بيثبت، فبنشيل العنصر نفسه من الصفحة وبنعيد كل ١٫٥ ثانية. */
        var box = w.closest ? (w.closest('.bargrid-whl') || w.closest('.bawwhlrow') || w.closest('.bawwhlpair') || w) : w;
        if (box && box.parentNode) box.parentNode.removeChild(box);
        did = true;
        continue;
      }
      w.setAttribute('data-cwo-off', '');   /* سمة + قاعدة CSS — بتفضل حتى لو التطبيق صفّر style */
      /* بنشيل الخانة بس لو مفيش جوّاها حاجة ظاهرة تانية — عشان ما نشيلش أدوات مش بتاعتنا */
      var cell = w.parentElement;
      while (cell && cell !== document.body && !panel.contains(cell)) {
        var other = false;
        for (var k = 0; k < cell.children.length; k++) {
          var ch = cell.children[k];
          if (ch === w) continue;
          var cs = getComputedStyle(ch);
          if (cs.display !== 'none' && ch.getBoundingClientRect().width > 0) { other = true; break; }
        }
        if (other) break;
        if (cell.classList.contains('cu-cell') || cell.classList.contains('bawwhlrow') || cell.classList.contains('bawwhlpair')) {
          cell.setAttribute('data-cwo-off', '');
        }
        cell = cell.parentElement;
      }
      did = true;
    }
    return did;
  }
  function start() {
    var n = 0, iv = setInterval(function () { if (hide() || ++n > 40) clearInterval(iv); }, 250);
    hide();
    setInterval(hide, 1500);   /* الستارة بتعيد رسم نفسها في بعض التطبيقات */
    window.addEventListener('resize', function () { setTimeout(hide, 120); }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
