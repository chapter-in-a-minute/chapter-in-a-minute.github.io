/* curtain.js — قرار أبونا ٤: نفس معيار الستارة على كل التطبيقات.
   نزول → data-curtain-min="1" (٤٤px) · طلوع → يرجع.
   لو الصفحة مش بتتحرّك أصلاً، مفيش تقليص (عشان مفيش سطر يتخبى ومايتشافش). */
(function () {
  var r = document.documentElement, us = 0;
  function canScroll() {
    var el = document.scrollingElement || r;
    return el.scrollHeight > window.innerHeight + 40;
  }
  function init() {
    if (us) return;
    if (canScroll()) r.setAttribute("data-curtain-min", "1");
    else r.removeAttribute("data-curtain-min");
  }
  init();
  document.addEventListener("DOMContentLoaded", init);
  window.addEventListener("load", init);
  setTimeout(init, 700);
  setTimeout(init, 1800);
  window.addEventListener("resize", init);
  document.addEventListener("scroll", function (e) {
    var el = (e.target === document || e.target === r) ? (document.scrollingElement || r) : e.target;
    if (!el || typeof el.scrollTop !== "number") return;
    var y = el.scrollTop, prev = el.__curY;
    el.__curY = y;
    if (prev === undefined) return;
    var d = y - prev;
    if (d > 6 && y > 16) { us = 1; r.setAttribute("data-curtain-min", "1"); }
    else if (d < -6) { us = 1; r.removeAttribute("data-curtain-min"); }
  }, { passive: true, capture: true });
})();
