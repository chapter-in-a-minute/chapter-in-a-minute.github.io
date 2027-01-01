/* fab-clearance.js — keeps floating buttons from covering content.
   Reads layout only: adds bottom padding to the real scroller so the last
   card can clear the floating control. Never moves, resizes or restyles
   the button itself. defer-loaded; runs after DOM and after curtain scripts. */
(function () {
  'use strict';
  if (window.__fabClearance) return;
  window.__fabClearance = 1;
  var GAP = 24;          /* breathing room under the content */
  var BAND = 0.45;       /* floaters must sit below 45% of the viewport */
  var SEL = '[class*="fab"],[class*="orb"],[class*="totop"],[class*="zoom"],[class*="zbtn"]';
  var SKIP = /orbs?$|-orbs$|foldwrap|toast|rdsheet|pgbar|scrim|overlay|sheet|modal/i;

  function visible(e) {
    var cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    if (cs.position !== 'fixed' && cs.position !== 'sticky') {
      /* only fixed controls can float over content */
      var p = e.parentElement, hop = 0;
      while (p && hop++ < 4) {
        var ps = getComputedStyle(p);
        if (ps.position === 'fixed') return true;
        p = p.parentElement;
      }
      return false;
    }
    return true;
  }

  function floaters() {
    var out = [], vh = window.innerHeight, vw = window.innerWidth;
    var all = document.querySelectorAll(SEL);
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (SKIP.test(e.className || '')) continue;
      if (!visible(e)) continue;
      var r = e.getBoundingClientRect();
      if (r.width < 28 || r.height < 28) continue;
      if (r.width > vw * 0.8 || r.height > 260) continue;
      if (r.top < vh * BAND) continue;
      if (r.bottom > vh + 4) continue;
      out.push(r);
    }
    return out;
  }

  function scrollers() {
    var out = [], se = document.scrollingElement || document.documentElement;
    out.push(se, document.body);
    var cand = document.querySelectorAll('div,main,section,article,ul,ol');
    var n = Math.min(cand.length, 2500);
    for (var i = 0; i < n; i++) {
      var e = cand[i];
      if (e.scrollHeight > e.clientHeight + 8 && e.clientHeight > 120) {
        var oy = getComputedStyle(e).overflowY;
        if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') out.push(e);
      }
    }
    return out;
  }

  function bar() {
    var b = 0, vh = window.innerHeight;
    var all = document.querySelectorAll('[class*="bar"],[class*="nav"],[class*="tabbar"]');
    for (var i = 0; i < all.length && i < 400; i++) {
      var cs = getComputedStyle(all[i]);
      if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
      var r = all[i].getBoundingClientRect();
      if (r.height < 24 || r.height > 120) continue;
      if (r.bottom < vh - 4 && r.top > 4) continue;
      if (r.top > vh - 4) { if (r.height > b) b = r.height; }
    }
    return b;
  }

  function apply() {
    var f = floaters();
    var pad = 0;
    if (f.length) {
      var minTop = 1e9;
      for (var i = 0; i < f.length; i++) if (f[i].top < minTop) minTop = f[i].top;
      pad = Math.max(0, Math.round((window.innerHeight - minTop) + GAP + bar()));
    }
    var list = scrollers();
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      if (!el) continue;
      /* ١ يناير ٢٠٢٧: بنكتب بس لو الرقم اتغيّر — الكتابة المتكررة بنفس القيمة بتعمل إبطال ستايل
         وإعادة تخطيط للصفحة كلها (وده اللي كان بيزق الفوتر والزر بعد التحميل). */
      if (pad > 0) { if (el.style.getPropertyValue('padding-bottom') !== pad + 'px') el.style.setProperty('padding-bottom', pad + 'px', 'important'); }
      else if (el.style.getPropertyValue('padding-bottom')) el.style.removeProperty('padding-bottom');
    }
    window.__fabPad = pad;
    return pad;
  }

  function run() { try { apply(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  window.addEventListener('load', run);
  window.addEventListener('resize', run);
  window.addEventListener('orientationchange', run);
  setTimeout(run, 600);
  setTimeout(run, 1600);
  setInterval(run, 2000);
})();
