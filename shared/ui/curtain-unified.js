/* ══════════════════════════════════════════════════════════════════════════
   curtain-unified.js — الستارة العلوية الموحّدة (بند ٦)
   شريط واحد في كل تطبيق: نفس اللون، نفس الارتفاع، نفس توزيع الأزرار.
   من اليمين: الرجوع · العنوان · الوضع · البحث · تباعد الأسطر ثم حجم الخط · المزيد
   مش بينشئ أزرار ولا بيغيّر نص — بيعيد ترتيب الموجود بس، وبيحطّه في خلايا
   يملكها هو، عشان أي ترتيب inline جوه التطبيق ما يقلبش التوزيع تاني.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var VER = 'cu1-20261225';
  var PER = { '/agpeya/': '.appbar', '/kapsulat/': 'header.top', '/saints/': '#saintsbar',
    '/occasions/': 'header.top', '/khoulagy/': 'header.bargrid', '/apps/': 'header.top',
    '/part4/': 'header#appbar', '/drasat/': 'header#appbar', '/khalas/': 'header#appbar',
    '/bida3/': '.bd-cur', '/defa3iyat/': '.df-toprow',
    '/riyada10/': '#curtain', '/tarbeya/': 'header.bar', '/p-oudq13o7z7f966dgwofy5pig/': 'header.hd',
    '/': 'header.aerf-hdr' };
  var SEQ = ['back', 'logo', 'title', 'theme', 'search', 'menu', 'wheels'];
  var H = 'var(--cu-h,56px)';
  var BG = 'var(--cu-bg,#672035)';
  var FG = 'var(--cu-fg,#FBF3E6)';
  var LINE = 'var(--cu-line,rgba(251,243,230,.22))';
  var BTNL = 'var(--cu-btn-line,rgba(251,243,230,.30))';
  var GOLD = 'var(--cu-gold,#C9A356)';
  var GAP = innerWidth <= 420 ? '4px' : 'var(--cu-gap,6px)';
  var R = 'var(--cu-r,12px)';

  function S(el, prop, val) {
    if (!el || !el.style) return;
    try { el.style.setProperty(prop, val, 'important'); } catch (e) {}
  }
  function textOf(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }

  function pickCurtain() {
    var p = location.pathname;
    for (var k in PER) {
      if (p.indexOf(k) === 0) { var e0 = document.querySelector(PER[k]); if (e0) return e0; }
    }
    var sels = ['header[data-appbar]', 'header.top', 'header', '.appbar', '[data-appbar]'];
    for (var i = 0; i < sels.length; i++) {
      var e = document.querySelector(sels[i]);
      if (!e) continue;
      if (e.classList && e.classList.contains('appbar-chip')) continue;
      if (e.getBoundingClientRect().width >= 240) return e;
    }
    return null;
  }
  function insideAny(el, list) {
    for (var i = 0; i < list.length; i++) { if (list[i] && list[i] !== el && list[i].contains(el)) return true; }
    return false;
  }

  function styleCurtain(c) {
    S(c, 'position', 'sticky'); S(c, 'top', '0'); S(c, 'z-index', '60');
    S(c, 'display', 'flex'); S(c, 'flex-direction', 'row'); S(c, 'flex-wrap', 'nowrap');
    S(c, 'align-items', 'center'); S(c, 'justify-content', 'flex-start');
    S(c, 'direction', 'rtl'); S(c, 'gap', GAP);
    S(c, 'box-sizing', 'border-box'); S(c, 'margin', '0');
    S(c, 'height', 'calc(' + H + ' + env(safe-area-inset-top,0px))');
    S(c, 'min-height', 'calc(' + H + ' + env(safe-area-inset-top,0px))');
    S(c, 'max-height', 'calc(' + H + ' + env(safe-area-inset-top,0px))');
    var padx = innerWidth <= 420 ? 8 : 12;
    S(c, 'padding', 'env(safe-area-inset-top,0px) ' + padx + 'px 0');
    S(c, 'background-color', BG); S(c, 'background-image', 'none');
    S(c, 'color', FG);
    S(c, 'border', '0'); S(c, 'border-bottom', '1px solid ' + LINE); S(c, 'border-radius', '0');
    S(c, 'box-shadow', '0 2px 10px -8px rgba(0,0,0,.55)');
    S(c, 'overflow', 'visible');
    S(c, 'transition', 'transform .24s cubic-bezier(.2,.7,.3,1)');
    bleed(c);
  }
  function bleed(c) {
    var vw = document.documentElement.clientWidth || innerWidth;
    var r = c.getBoundingClientRect();
    var left = Math.round(r.left), right = Math.round(vw - r.right);
    if (left > 0 || right > 0) {
      S(c, 'width', (Math.round(r.width) + left + right) + 'px');
      S(c, 'max-width', 'none');
      S(c, 'margin-left', (-left) + 'px');
      S(c, 'margin-right', (-right) + 'px');
    }
  }
  function styleRow(r) {
    S(r, 'position', 'absolute');
    S(r, 'top', 'env(safe-area-inset-top,0px)'); S(r, 'right', '0'); S(r, 'bottom', '0'); S(r, 'left', '0');
    S(r, 'padding', '0 ' + (innerWidth <= 420 ? 8 : 12) + 'px');
    S(r, 'box-sizing', 'border-box');
    S(r, 'display', 'flex'); S(r, 'flex-direction', 'row'); S(r, 'flex-wrap', 'nowrap');
    S(r, 'align-items', 'center'); S(r, 'justify-content', 'flex-start');
    S(r, 'direction', 'rtl'); S(r, 'gap', GAP);
    S(r, 'flex', '1 1 auto'); S(r, 'width', '100%'); S(r, 'max-width', '100%'); S(r, 'height', '100%');
    S(r, 'padding', '0'); S(r, 'margin', '0'); S(r, 'box-sizing', 'border-box');
    S(r, 'background', 'transparent'); S(r, 'border', '0'); S(r, 'box-shadow', 'none');
    S(r, 'overflow', 'visible');
  }
  function styleCell(cell, role) {
    S(cell, 'display', 'flex'); S(cell, 'align-items', 'center'); S(cell, 'justify-content', 'center');
    S(cell, 'flex', role === 'title' ? '1 1 0px' : '0 0 auto');
    S(cell, 'min-width', role === 'title' ? '0' : 'auto');
    S(cell, 'height', '100%'); S(cell, 'padding', '0'); S(cell, 'margin', '0');
    S(cell, 'background', 'transparent'); S(cell, 'border', '0'); S(cell, 'box-shadow', 'none');
    S(cell, 'overflow', 'visible');
  }
  function flat(el) {
    S(el, 'position', 'static'); S(el, 'inset', 'auto'); S(el, 'transform', 'none');
    S(el, 'float', 'none'); S(el, 'align-self', 'center');
  }
  function styleTitle(t) {
    flat(t);
    S(t, 'flex', '1 1 0px'); S(t, 'min-width', '0'); S(t, 'max-width', '100%');
    S(t, 'overflow', 'hidden'); S(t, 'text-overflow', 'ellipsis'); S(t, 'white-space', 'nowrap');
    S(t, 'font-size', '15px'); S(t, 'font-weight', '700'); S(t, 'line-height', '1.25');
    S(t, 'color', FG); S(t, 'text-align', 'start'); S(t, 'margin', '0'); S(t, 'padding', '0 2px');
    S(t, 'display', 'block'); S(t, 'background', 'transparent'); S(t, 'border', '0');
    S(t, '-webkit-text-fill-color', 'currentColor');
    var subs = t.querySelectorAll('small,p');
    for (var i = 0; i < subs.length; i++) S(subs[i], 'display', 'none');
    var inner = t.querySelectorAll('h1,span,b,strong,em');
    for (var n = 0; n < inner.length; n++) {
      S(inner[n], 'white-space', 'nowrap'); S(inner[n], 'display', 'inline');
      S(inner[n], 'font-size', 'inherit'); S(inner[n], 'font-weight', 'inherit');
      S(inner[n], 'color', 'inherit'); S(inner[n], 'margin', '0'); S(inner[n], 'padding', '0');
      S(inner[n], 'line-height', '1.25'); S(inner[n], '-webkit-text-fill-color', 'currentColor');
    }
  }
  function styleBtn(b, isBack) {
    flat(b);
    S(b, 'flex', '0 0 auto'); S(b, 'box-sizing', 'border-box');
    S(b, 'min-height', '44px'); S(b, 'height', '44px');
    if (isBack) { S(b, 'width', 'auto'); S(b, 'min-width', '44px'); S(b, 'padding', '0 10px'); S(b, 'font-size', '12.5px'); }
    else { S(b, 'width', '44px'); S(b, 'min-width', '44px'); S(b, 'padding', '0'); S(b, 'font-size', '13px'); }
    S(b, 'margin', '0'); S(b, 'display', 'inline-flex'); S(b, 'align-items', 'center'); S(b, 'justify-content', 'center');
    S(b, 'gap', '2px'); S(b, 'border', '1px solid ' + (isBack ? GOLD : BTNL));
    S(b, 'border-radius', R); S(b, 'background-color', 'transparent'); S(b, 'background-image', 'none');
    S(b, 'color', FG); S(b, '-webkit-text-fill-color', 'currentColor');
    S(b, 'font-weight', isBack ? '700' : '600'); S(b, 'line-height', '1');
    S(b, 'box-shadow', 'none'); S(b, 'text-decoration', 'none'); S(b, 'cursor', 'pointer');
    var svgs = b.querySelectorAll('svg');
    for (var vi = 0; vi < svgs.length; vi++) { S(svgs[vi], 'width', '20px'); S(svgs[vi], 'height', '20px'); }
  }
  function styleLogo(l) {
    flat(l);
    S(l, 'flex', '0 0 auto'); S(l, 'width', '24px'); S(l, 'height', '24px'); S(l, 'min-width', '24px');
    S(l, 'border-radius', '50%'); S(l, 'object-fit', 'cover'); S(l, 'border', '1px solid ' + BTNL);
    S(l, 'box-shadow', 'none'); S(l, 'background', 'transparent'); S(l, 'padding', '0'); S(l, 'margin', '0');
    S(l, 'display', 'block');
  }
  function styleWheels(w) {
    flat(w);
    S(w, 'flex', '0 0 auto'); S(w, 'height', '44px'); S(w, 'min-height', '44px');
    S(w, 'display', 'flex'); S(w, 'align-items', 'center'); S(w, 'justify-content', 'center');
    S(w, 'gap', '2px'); S(w, 'padding', '0'); S(w, 'margin', '0');
    S(w, 'background', 'transparent'); S(w, 'border', '0'); S(w, 'box-shadow', 'none');
    S(w, 'color', FG);
    var ws = w.querySelectorAll('.whl');
    for (var i = 0; i < ws.length; i++) { S(ws[i], 'color', FG); S(ws[i], 'background', 'transparent'); }
  }

  function apply() {
    var c = pickCurtain();
    if (!c || !document.body.contains(c)) return;

    var roles = [];
    function add(role, el) {
      if (!el || !c.contains(el)) return;
      for (var i = 0; i < roles.length; i++) { if (roles[i].el === el) return; }
      roles.push({ role: role, el: el });
    }

    add('back', c.querySelector('a[aria-label*="رجوع"][href],a.bk[href],a.bkhub[href],a[data-back][href],a.appbar-back[href],a[aria-label*="رجوع"],button.bkhub,button.bk,button.appbar-back,button[aria-label*="رجوع"]'));
    add('theme', c.querySelector('button[aria-label*="الوضع"],.thm,[data-theme-toggle],[data-aerf-theme]'));
    add('search', c.querySelector('button[aria-label*="بحث"],a[aria-label*="بحث"],button.p-srch,input[type="search"]'));
    add('menu', c.querySelector('button[aria-label*="المزيد"],.mnu'));
    var groups = c.querySelectorAll('[role="group"]');
    for (var g = 0; g < groups.length; g++) {
      if (groups[g].querySelector('[role="spinbutton"]')) { add('wheels', groups[g]); break; }
    }
    var TITLESEL = ['#saintsTitle', '.hd', '.ttlwrap', '.ktb-t', '.tt', 'h1', '.htxt', '.bd-cur-t', '.df-cur', '.sp', '.ed-ttl', '.brand', '.titles'];
    for (var t = 0; t < TITLESEL.length; t++) {
      var el = c.querySelector(TITLESEL[t]);
      if (!el || !textOf(el)) continue;
      if (insideAny(el, roles.map(function (r) { return r.el; }))) continue;
      if (el.closest('a,button')) continue;
      add('title', el); break;
    }
    var imgs = c.querySelectorAll('img');
    for (var m = 0; m < imgs.length; m++) {
      if (insideAny(imgs[m], roles.map(function (r) { return r.el; }))) continue;
      add('logo', imgs[m]); break;
    }
    if (!roles.length) return;
    /* ما نلمسش أي عنصر مش ستارة حقيقية: لازم يكون فوق خالص وفيه رجوع أو عنوان */
    var rr0 = c.getBoundingClientRect();
    var pinned = false;
    for (var pk in PER) { if (location.pathname.indexOf(pk) === 0) pinned = true; }
    if (rr0.top > 12 && !pinned) return;
    if (!roles.some(function (r) { return r.role === 'back' || r.role === 'title'; })) return;

    if (!roles.some(function (r) { return r.role === 'logo'; })) {
      var ph = document.createElement('span');
      ph.className = 'cu-logo-ph';
      ph.setAttribute('aria-hidden', 'true');
      c.appendChild(ph);
      add('logo', ph);
    }

    c.setAttribute('data-cu', '');
    styleCurtain(c);

    /* الصف اللي بنملكه */
    var cuRow = c.querySelector(':scope > .cu-row');
    if (!cuRow) { cuRow = document.createElement('div'); cuRow.className = 'cu-row'; c.appendChild(cuRow); }
    cuRow.setAttribute('data-cu-row', '');
    styleRow(cuRow);

    /* كل دور في خليّة خاصة بيه — أي order جوه التطبيق ما بيأثرش */
    for (var si = 0; si < SEQ.length; si++) {
      for (var ri = 0; ri < roles.length; ri++) {
        if (roles[ri].role !== SEQ[si]) continue;
        var node = roles[ri].el, role = roles[ri].role;
        var cell = node.parentNode;
        if (!cell || !cell.classList || !cell.classList.contains('cu-cell')) {
          cell = document.createElement('div');
          cell.className = 'cu-cell';
          if (node.parentNode) node.parentNode.insertBefore(cell, node);
          cell.appendChild(node);
        }
        cell.setAttribute('data-cu-cell', role);
        var olds = cuRow.querySelectorAll('.cu-cell[data-cu-cell="' + role + '"]');
        for (var oi = 0; oi < olds.length; oi++) { if (olds[oi] !== cell) { if (olds[oi].parentNode) olds[oi].parentNode.removeChild(olds[oi]); } }
        cuRow.appendChild(cell);
        styleCell(cell, role);
        node.setAttribute('data-cu-role', role);
        if (role === 'back') styleBtn(node, true);
        else if (role === 'theme' || role === 'search' || role === 'menu') {
          styleBtn(node, false);
          if (role === 'search' && innerWidth <= 360) S(node, 'display', 'none');
        }
        else if (role === 'title') styleTitle(node);
        else if (role === 'logo') styleLogo(node);
        else if (role === 'wheels') styleWheels(node);
      }
    }

    var cells = cuRow.children;
    for (var k = 0; k < cells.length; k++) {
      cells[k].style.setProperty('order', String(k + 1), 'important');
    }

    /* أي غلاف قديم فضل فاضي بعد النقل: يتشال من الحساب البصري */
    var allEl = c.querySelectorAll('*');
    for (var ai = 0; ai < allEl.length; ai++) {
      var e2 = allEl[ai];
      if (e2.classList && (e2.classList.contains('cu-cell') || e2.classList.contains('cu-row'))) continue;
      if (e2.contains(cuRow)) continue;
      if (e2.closest && e2.closest('.cu-cell')) continue;
      if (textOf(e2)) continue;
      if (e2.querySelector('img,svg,[data-cu-role],input,[role="spinbutton"]')) continue;
      S(e2, 'display', 'none');
    }

    /* أغلفة قديمة فاضية: تتشال من الحساب البصري */
    for (var xi = 0; xi < c.children.length; xi++) {
      var ch = c.children[xi];
      if (ch === cuRow) continue;
      if (ch.contains(cuRow)) { S(ch, 'display', 'contents'); continue; }
      if (!textOf(ch) && !ch.querySelector('button,a[href],img,input')) S(ch, 'display', 'none');
    }

    document.documentElement.setAttribute('data-curtain-unified', VER);
  }

  var timer = null;
  function later() { if (timer) clearTimeout(timer); timer = setTimeout(function () { timer = null; apply(); }, 140); }

  function boot() {
    apply();
    var n = 0, iv = setInterval(function () { n++; apply(); if (n > 12) clearInterval(iv); }, 900);
    try {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          if (muts[i].type === 'childList' && muts[i].addedNodes.length) { later(); return; }
        }
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
    addEventListener('resize', later);
    addEventListener('hashchange', later);
    addEventListener('popstate', later);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
