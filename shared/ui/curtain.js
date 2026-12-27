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

  /* التقليص بينفّذ بأنماط مضمّنة !important عشان تتغلّب على أي قاعدة عالية التخصيص في التطبيقات */
  var MINP = [["height","44px"],["min-height","0"],["max-height","44px"],
              ["padding-top","0"],["padding-bottom","0"],["overflow","hidden"],["align-items","center"]];

  var HIDDEN = [];   /* عناصر خفيناها بالستايل المضمّن، بنرجّعها بالظبط */

  function clearMin() {
    if (!bar) return;
    /* ٢٥ ديسمبر ٢٠٢٦ — الستارة الموحّدة (data-cu) بتملك ارتفاعها من CSS،
       فأي مسح للأنماط المضمّنة عليها بيرجّع التذبذب (٨٨ ↔ ٤٣ ↔ ١٧). */
    if (bar.hasAttribute("data-cu")) return;
    for (var i = 0; i < MINP.length; i++) bar.style.removeProperty(MINP[i][0]);
    for (var j = 0; j < HIDDEN.length; j++) HIDDEN[j].el.style.removeProperty(HIDDEN[j].prop);
    HIDDEN = [];
  }

  /* إخفاء بلوك الشعار الكبير والسطر الصغير بأنماط مضمّنة — بيتغلّب على أي CSS خاص بالتطبيق */
  function hide(el) {
    if (!el) return;
    HIDDEN.push({ el: el, prop: "display" });
    el.style.setProperty("display", "none", "important");
  }

  /* مفيش قصّ بالارتفاع: بنشيل الصفوف التانية والأزرار بتصغر، والشريط بياخد ارتفاعه الطبيعي.
     كده مفيش زرار ولا عنوان بيتقصّ، والحد ١٦٪ بيتقاس على الناتج. */
  function applyMin() {
    if (!bar) return;
    clearMin();
    if (bar.hasAttribute("data-curtain-has-keep")) return;
    hide(bar.querySelector(":scope > .bar"));
    var sm = bar.querySelectorAll("small");
    for (var i = 0; i < sm.length; i++) if (!sm[i].hasAttribute("data-curtain-keep")) hide(sm[i]);
  }

  function setMin(on) {
    if (on) { applyMin(); r.setAttribute("data-curtain-min", "1"); }
    else { clearMin(); r.removeAttribute("data-curtain-min"); }
  }

  function canScroll() {
    var el = document.scrollingElement || r;
    return el.scrollHeight > window.innerHeight + 40;
  }

  function init() {
    mark();
    if (us) return;
    setMin(!!(canScroll() && bar));
  }

  window.__curtainSet = setMin;   /* للقياس والإثبات */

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
    if (d > 6 && y > 16) { us = 1; mark(); setMin(true); }
    else if (d < -6) { us = 1; setMin(false); }
  }, { passive: true, capture: true });
})();
