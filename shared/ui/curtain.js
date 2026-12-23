/* curtain.js — قرار أبونا ٤: نفس معيار الستارة على كل التطبيقات اللي ليها شريط لاصق.
   بيحدّد الشريط اللاصق العلوي بنفسه ويعلّمه data-curtain-bar، وبعدها:
   نزول → data-curtain-min="1" (٤٤px) · طلوع → يرجع.
   لو الصفحة مش بتتحرّك أصلاً، مفيش تقليص (عشان مفيش سطر يتخبى ومايتشافش).
   مش بيلمس الألوان ولا الخطوط ولا أي عنصر تاني. */
(function () {
  var r = document.documentElement, us = 0, bar = null;

  function pickBar() {
    var all = document.querySelectorAll("body *"), best = null;
    for (var i = 0; i < all.length; i++) {
      var el = all[i], cs = getComputedStyle(el), rc = el.getBoundingClientRect();
      if (cs.position !== "sticky") continue;
      if (rc.top > 160 || rc.height < 24 || rc.width < 200) continue;
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      if (!best) { best = el; continue; }
      var br = best.getBoundingClientRect();
      if (rc.top < br.top - 2 || (Math.abs(rc.top - br.top) <= 2 && rc.height < br.height)) best = el;
    }
    return best;
  }

  /* قاعدة أبونا: أي سطر فيه «إشراف» أو «القس» أو اسمه مايتخفّاش أبدًا */
  var KEEP = /إشراف|القس|تاوضروس|ربيع|ويصا/;

  function mark() {
    var b = pickBar();
    if (b === bar) return;
    if (bar) bar.removeAttribute("data-curtain-bar");
    bar = b;
    if (!bar) return;
    bar.setAttribute("data-curtain-bar", "");
    var keep = 0, kids = bar.querySelectorAll("*");
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el.children.length) continue;
      var t = (el.textContent || "").trim();
      if (t && KEEP.test(t)) { el.setAttribute("data-curtain-keep", ""); keep = 1; }
    }
    if (keep) bar.setAttribute("data-curtain-has-keep", "");
    else bar.removeAttribute("data-curtain-has-keep");
  }

  function canScroll() {
    var el = document.scrollingElement || r;
    return el.scrollHeight > window.innerHeight + 40;
  }

  function init() {
    mark();
    if (us) return;
    if (canScroll() && bar) r.setAttribute("data-curtain-min", "1");
    else r.removeAttribute("data-curtain-min");
  }

  init();
  document.addEventListener("DOMContentLoaded", init);
  window.addEventListener("load", init);
  setTimeout(init, 700);
  setTimeout(init, 1800);
  setTimeout(init, 3200);
  window.addEventListener("resize", init);

  document.addEventListener("scroll", function (e) {
    var el = (e.target === document || e.target === r) ? (document.scrollingElement || r) : e.target;
    if (!el || typeof el.scrollTop !== "number") return;
    var y = el.scrollTop, prev = el.__curY;
    el.__curY = y;
    if (prev === undefined) return;
    var d = y - prev;
    if (d > 6 && y > 16) { us = 1; mark(); if (bar) r.setAttribute("data-curtain-min", "1"); }
    else if (d < -6) { us = 1; r.removeAttribute("data-curtain-min"); }
  }, { passive: true, capture: true });
})();
