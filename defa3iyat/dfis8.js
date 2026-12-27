/* ===== الدفاعيات — v8: شرائح المحاور تفتح الشبهات تحتها + الحالة النشطة للتابات ===== */
(function () {
  'use strict';
  var PANEL = 'dfx';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- ١) كروت المحاور: الضغط ينزّل الشبهات تحتها ---------- */
  function closePanels() {
    var ps = document.querySelectorAll('.' + PANEL);
    for (var i = 0; i < ps.length; i++) { ps[i].parentNode.removeChild(ps[i]); }
    var on = document.querySelectorAll('.df-ax.on,[data-axis][aria-expanded="true"]');
    for (var j = 0; j < on.length; j++) { on[j].classList.remove('on'); on[j].removeAttribute('aria-expanded'); }
  }

  function build(ax) {
    var box = document.createElement('div');
    box.className = PANEL;
    box.setAttribute('role', 'region');
    var head = document.createElement('div');
    head.className = 'dfx-top';
    var h = document.createElement('span');
    h.className = 'dfx-h';
    h.textContent = ax.title + ' · ' + ax.items.length + ' شبهة';
    head.appendChild(h);
    /* ٢٤ ديسمبر ٢٠٢٦ (D-03): الرجوع من المحور للرئيسية */
    var back = document.createElement('button');
    back.type = 'button';
    back.className = 'dfx-back';
    back.setAttribute('aria-label', 'رجوع إلى الرئيسية');
    back.textContent = '\u203a رجوع';
    back.onclick = function (e) {
      e.preventDefault(); e.stopPropagation();
      closePanels();
      var ax2 = document.querySelector('.df-axes');
      if (ax2 && ax2.scrollIntoView) ax2.scrollIntoView({ block: 'start' });
    };
    head.appendChild(back);
    box.appendChild(head);
    var list = document.createElement('div');
    list.className = 'dfx-l';
    ax.items.forEach(function (it) {
      var a = document.createElement('a');
      a.href = '#/i/' + it.b + '/' + it.id;
      a.innerHTML = '<span class="dfx-m">' + esc(it.bn || '') + ' ' + esc(it.c || '') + '</span><span>' + esc(it.t) + '</span>';
      list.appendChild(a);
    });
    box.appendChild(list);
    return box;
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var card = t.closest('.df-ax');
    if (!card) return;
    var axes = card.closest('.df-axes');
    if (!axes) return;
    var id = card.getAttribute('data-axis');
    if (!id) return;

    e.preventDefault();
    e.stopPropagation();

    var wasOpen = card.getAttribute('aria-expanded') === 'true';
    closePanels();
    if (wasOpen) return;

    card.classList.add('on');
    card.setAttribute('aria-expanded', 'true');
    try { sessionStorage.setItem('dfa.axopen', JSON.stringify({ id: String(id), y: Math.round(window.scrollY || 0) })); } catch (e) { }

    fetch('data/axis/' + id + '.json', { cache: 'force-cache' })
      .then(function (r) { return r.json(); })
      .then(function (ax) {
        if (!ax || !ax.items) return;
        var box = build(ax);
        if (axes.parentNode) axes.parentNode.insertBefore(box, axes.nextSibling);
        try {
          var top = box.getBoundingClientRect().top + window.pageYOffset - 70;
          window.scrollTo({ top: top, behavior: 'smooth' });
        } catch (err) { }
      })
      .catch(function () {
        card.classList.remove('on');
        card.removeAttribute('aria-expanded');
      });
  }, true);

  /* ٢٤ ديسمبر ٢٠٢٦ (D-03): بند اتفتح من محور — بنسجّل أصله وبموضعه،
     عشان زر الرجوع (وزر المتصفح) يرجّعوا للمحور زي ما كان. */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var a = t.closest('.dfx-l a');
    if (!a) return;
    var box = a.closest('.' + PANEL);
    var head = box && box.querySelector('.dfx-h');
    var label = head ? String(head.textContent || '').split(' · ')[0] : 'المحور';
    var open = null;
    try { open = JSON.parse(sessionStorage.getItem('dfa.axopen') || 'null'); } catch (err) { }
    var org = { route: location.hash || '#/', y: Math.round(window.scrollY || 0), label: label,
      axisId: open ? open.id : null, item: a.getAttribute('href') };
    try { sessionStorage.setItem('dfa.from', JSON.stringify(org)); } catch (err) { }
  }, true);

  /* الرجوع لصفحة الرئيسية بعد بند: نفتح نفس المحور تاني ونرجّع الموضع */
  function restoreAxis() {
    var want = null;
    try { want = JSON.parse(sessionStorage.getItem('dfa.axrestore') || 'null'); } catch (e) { }
    if (!want || !want.axisId) return;
    try { sessionStorage.removeItem('dfa.axrestore'); } catch (e) { }
    var card = document.querySelector('.df-ax[data-axis="' + want.axisId + '"]');
    if (!card) return;
    card.click();
    var y = typeof want.y === 'number' ? want.y : 0;
    setTimeout(function () { try { window.scrollTo(0, y); } catch (e) { } }, 260);
  }
  window.addEventListener('hashchange', function () {
    var h = location.hash || '#/';
    if (h === '#/' || h === '' || h === '#') setTimeout(restoreAxis, 120);
  });

  /* ---------- ٢) التاب النشط في فهرس البند ---------- */
  function tabs() { return [].slice.call(document.querySelectorAll('.df-idxb[data-goto]')); }

  function mark() {
    var ts = tabs();
    if (!ts.length) return;
    var secs = ts.map(function (t) { return document.getElementById(t.getAttribute('data-goto')); });
    var idx = 0;
    for (var i = 0; i < secs.length; i++) {
      if (secs[i] && secs[i].getBoundingClientRect().top <= 140) idx = i;
    }
    ts.forEach(function (t, i) {
      var on = i === idx;
      if (on) { t.classList.add('on'); t.setAttribute('aria-current', 'true'); }
      else { t.classList.remove('on'); t.removeAttribute('aria-current'); }
    });
  }

  var tick;
  function later() { clearTimeout(tick); tick = setTimeout(mark, 90); }
  window.addEventListener('scroll', later, { passive: true });
  window.addEventListener('resize', later);
  window.addEventListener('hashchange', function () { closePanels(); later(); });

  /* ---------- ٣) كبسولة «الفهرس» في الشريط: قيم إصحاح (.bkhub) ---------- */
  function capsule() {
    var a = document.querySelector('a.bk.df-idx');
    if (!a) return;
    a.style.setProperty('border', '1px solid rgba(232,201,138,.55)', 'important');
    a.style.setProperty('background', 'rgba(255,255,255,.05)', 'important');
    a.style.setProperty('color', '#E8C98A', 'important');
    var s = a.querySelector('span');
    if (s) { s.style.setProperty('color', '#E8C98A', 'important'); }
  }

  function boot() { capsule(); later(); }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
  setTimeout(boot, 700);
  window.addEventListener('hashchange', function () { setTimeout(boot, 120); });
})();
