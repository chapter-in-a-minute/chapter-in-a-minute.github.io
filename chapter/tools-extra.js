/* chapter/tools-extra.js — زرار «حجم الخط» + تثبيت زرار الترجمة (٢٦ ديسمبر ٢٠٢٦)
   -----------------------------------------------------------------------------
   ١) زرار A± في الشريط السفلي بيفتح شيت الإعدادات (فيه بكرة التكبير).
   ٢) زرار الترجمة #brkjv: نص ثابت «الترجمة»، والحالة باللون (on = ذهبي مليان).
   إصحاح بس · مفيش لمس لأي ملف مشترك · مفيش setInterval ولا مراقب على الشجرة كلها:
   مراقب محدود على .br-tools (childList) + مراقب على aria-label بتاع #brkjv بس. */
(function () {
  'use strict';
  if (!/^\/chapter(\/|$)/.test(location.pathname)) return;

  var ICO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3.5 19 9 6l5.5 13"/><path d="M5.6 14.2h6.8"/><path d="M17.5 10.5v7"/><path d="M14 14h7"/></svg>';

  var kjvWatch = null, toolsWatch = null;

  function addBtn(tools) {
    if (tools.querySelector('.br-fsbtn')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'br-btn br-fsbtn';
    b.setAttribute('aria-label', 'حجم الخط');
    b.innerHTML = ICO + '<span aria-hidden="true">حجم الخط</span>';
    b.addEventListener('click', function () {
      var set = document.querySelector('.br-set');
      if (set) { set.click(); return; }
      var sheet = document.querySelector('.br-sheet');
      if (sheet) { sheet.hidden = false; sheet.style.display = 'block'; }
    });
    var kids = Array.prototype.slice.call(tools.children);
    var more = kids.filter(function (c) { return /المزيد/.test(c.textContent || ''); })[0];
    if (more) tools.insertBefore(b, more); else tools.appendChild(b);
  }

  function fixKjv() {
    var b = document.getElementById('brkjv');
    if (!b) return;
    var on = /إخفاء/.test(b.getAttribute('aria-label') || '');
    var sp = b.querySelector('span');
    if (sp && sp.textContent.trim() !== 'الترجمة') sp.textContent = 'الترجمة';
    if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
    if (kjvWatch !== b) {                       /* مراقب على العنصر نفسه: aria-label بس */
      kjvWatch = b;
      try {
        new MutationObserver(fixKjv).observe(b, { attributes: true, attributeFilter: ['aria-label'] });
      } catch (e) { }
    }
  }

  var obs = null;

  /* مراقب واحد على جذر القارئ (#brHost) — childList بس، وبيتحقق من وجود الزرار
     قبل أي شغل. السكرول مش بيغيّر الـDOM، فمفيش أي تنفيذ أثناء السكرول. */
  function hook() {
    var host = document.getElementById('brHost') || document.body;
    if (obs) { try { obs.disconnect(); } catch (e) { } }
    try {
      obs = new MutationObserver(function () {
        var t = document.querySelector('.br-tools');
        if (!t) return;
        if (!t.querySelector('.br-fsbtn')) addBtn(t);
        fixKjv();
      });
      obs.observe(host, { childList: true, subtree: true });
    } catch (e) { }
  }

  function hideHeaderWheel() {                  /* مرة واحدة عند التحميل */
    var w = document.querySelectorAll('header.top .barwhl');
    for (var i = 0; i < w.length; i++) w[i].style.setProperty('display', 'none', 'important');
  }

  function boot() {
    hideHeaderWheel();
    var tools = document.querySelector('.br-tools');
    if (tools) { addBtn(tools); fixKjv(); }
    hook();
  }

  /* تنقّل بين الإصحاحات بيعيد بناء الشريط — حدث، مش polling */
  window.addEventListener('hashchange', function () {
    var t = document.querySelector('.br-tools');
    if (t) { addBtn(t); fixKjv(); }
    hook();
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
