/* ١٩ ديسمبر ٢٠٢٦ (قرار المالك): كل بيلد جديد يوصل لوحده من غير أي خطوة يدوية.
   ١) تسجيل الـSW بمسار فيه بصمة البيلد (sw.js?v=<app-build>) — المتصفح يعتبره سكربت جديد
      ويثبّته فورًا، بدل ما يستنى max-age=600 اللي GitHub Pages بيحطه على sw.js.
   ٢) updateViaCache:'none' — سكربت الـSW نفسه ما يتجابش من كاش الـHTTP.
   ٣) reg.update() عند التحميل وعند الرجوع للتطبيق وكل ٥ دقايق.
   ٤) إعادة تحميل مرة واحدة بعد controllerchange (بحاجز جلسة عشان ما يتكررش).
   الملف ده مشترك بين كل التطبيقات: كل تطبيق بيحمّله من /sw-boot.js. */
(function () {
  try {
    if (!('serviceWorker' in navigator)) return;
    var m = document.querySelector('meta[name="app-build"]');
    var v = m ? (m.getAttribute('content') || '') : '';
    var url = 'sw.js' + (v ? ('?v=' + encodeURIComponent(v)) : '');
    var had = !!navigator.serviceWorker.controller, once = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had || once) return;
      once = true;
      try { if (sessionStorage.getItem('sw-boot-reloaded') === v) return; sessionStorage.setItem('sw-boot-reloaded', v); } catch (e) { }
      setTimeout(function () { try { location.reload(); } catch (e) { } }, 500);
    });
    navigator.serviceWorker.register(url, { updateViaCache: 'none' }).then(function (r) {
      function upd() { try { if (r && r.update) r.update().catch(function () { }); } catch (e) { } }
      upd();
      addEventListener('load', upd);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) upd(); });
      setInterval(upd, 5 * 60 * 1000);
    }).catch(function () { });
  } catch (e) { }
})();
