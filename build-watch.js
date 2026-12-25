/* build-watch.js — يضمن إن أي بيلد جديد يوصل من أول فتحة، مهما كان كاش المتصفح.
   بيقرأ app-build من الصفحة الحالية، ويجيب نفس الصفحة من الشبكة بتخطّي الكاش،
   ولو الرقم مختلف بيعمل reload واحد بس (محمي بـsessionStorage عشان ما يلفّش). */
(function () {
  'use strict';
  if (window.__buildWatch) return;
  window.__buildWatch = 1;
  var KEY = 'bw-seen-';

  function current() {
    var m = document.querySelector('meta[name="app-build"]');
    return m ? (m.getAttribute('content') || '') : '';
  }

  function swUpdate() {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (r) {
          if (r && r.update) r.update().catch(function(){});
        }).catch(function () {});
      }
    } catch (e) {}
  }

  function check() {
    /* أوفلاين: مفيش طلب شبكة خالص — الصفحة اللي في الكاش هي الصح (١٧ ديسمبر ٢٠٢٦) */
    if (navigator.onLine === false) return;
    var now = current();
    if (!now) return;
    var url = location.origin + location.pathname + (location.search || '');
    /* ٢٥ ديسمبر ٢٠٢٦: cache:'no-cache' مش كفاية — الـSW بيرد من الكاش بتاعه.
       الهيدر ده بيخلي الـSW يروح للشبكة الأول (ومعاه بيصلّح نسخة القشرة). */
    fetch(url, { cache: 'no-store', credentials: 'same-origin', headers: { 'X-Build-Check': '1' } }).then(function (r) {
      return r && r.ok ? r.text() : '';
    }).then(function (html) {
      if (!html) return;
      var m = html.match(/<meta[^>]+name=["']app-build["'][^>]*content=["']([^"']+)["']/i);
      if (!m) return;
      var fresh = m[1];
      if (!fresh || fresh === now) return;
      var k = KEY + fresh;
      try {
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, '1');
      } catch (e) {}
      location.reload();
    }).catch(function () {});
  }

  function boot() {
    setTimeout(function () { swUpdate(); check(); }, 1500);
  }

  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) check();
  });
})();
