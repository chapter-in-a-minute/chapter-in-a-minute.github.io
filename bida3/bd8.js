/* ===== بدع وهرطقات — v8: الستارة العلوية الموحّدة (٢١ ديسمبر ٢٠٢٦)
   الستارة في الدفاعيات صف واحد: رجوع · العنوان · أدوات (تكبير/ليل).
   هنا بنلمّ اللي موجود في الصفحة الرئيسية (زر الرجوع + زر الليل + شريط التكبير) في صف واحد
   فوق الكارت، من غير ما نغيّر أي محتوى أو نضيف أي زر جديد. */
(function () {
  'use strict';
  var DEFAULT_TITLE = 'بدع وهرطقات';

  function build() {
    var view = document.getElementById('view');
    if (!view) return;
    if (view.querySelector('.bd-cur')) return;
    var hdr = view.querySelector('header.top');
    if (!hdr) return;

    var back = view.querySelector('a.bk.hback');
    var moon = hdr.querySelector('.hthm');
    var tools = view.querySelector('.homebar.htools');
    var h1 = hdr.querySelector('h1');

    var cur = document.createElement('div');
    cur.className = 'bd-cur';
    cur.setAttribute('role', 'banner');

    /* ٢٤ ديسمبر ٢٠٢٦: من اليمين — بكرة · رجوع · لوجو · عنوان · وضع */
    var whl = view.querySelector('.bargrid-whl');
    if (whl) cur.appendChild(whl);
    if (back) cur.appendChild(back);
    var logo = hdr.querySelector('img.bargrid-logo');
    if (logo) cur.appendChild(logo);

    var t = document.createElement('span');
    t.className = 'bd-cur-t';
    t.textContent = (h1 && h1.textContent ? h1.textContent : DEFAULT_TITLE).trim() || DEFAULT_TITLE;
    cur.appendChild(t);

    if (moon) cur.appendChild(moon);
    if (tools) cur.appendChild(tools);

    view.insertBefore(cur, view.firstChild);
  }

  function boot() { try { build(); } catch (e) { } }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.addEventListener('hashchange', function () { setTimeout(boot, 140); });
  setTimeout(boot, 400);
  setTimeout(boot, 1400);

  try {
    var host = document.getElementById('app') || document.body;
    new MutationObserver(function () { boot(); }).observe(host, { childList: true, subtree: true });
  } catch (e) { }
})();
