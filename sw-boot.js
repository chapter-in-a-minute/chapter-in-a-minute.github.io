/* ١٩ ديسمبر ٢٠٢٦ (قرار المالك): كل بيلد جديد يوصل لوحده من غير أي خطوة يدوية.
   ١) تسجيل الـSW بمسار فيه بصمة البيلد (sw.js?v=<app-build>) — المتصفح يعتبره سكربت جديد
      ويثبّته فورًا، بدل ما يستنى max-age=600 اللي GitHub Pages بيحطه على sw.js.
   ٢) updateViaCache:'none' — سكربت الـSW نفسه ما يتجابش من كاش الـHTTP.
   ٣) reg.update() عند التحميل وعند الرجوع للتطبيق وكل ٥ دقايق.
   ٤) مفيش أي إعادة تحميل من عندنا — الاستقرار أهم (قرار المالك ١٩ ديسمبر ٢٠٢٦ ١٢:٢٠).
   الملف ده مشترك بين كل التطبيقات: كل تطبيق بيحمّله من /sw-boot.js. */
(function () {
  try {
    if (!('serviceWorker' in navigator)) return;
    var m = document.querySelector('meta[name="app-build"]');
    var v = m ? (m.getAttribute('content') || '') : '';
    var url = 'sw.js' + (v ? ('?v=' + encodeURIComponent(v)) : '');
    navigator.serviceWorker.register(url, { updateViaCache: 'none' }).then(function (r) {
      function upd() { try { if (r && r.update) r.update().catch(function () { }); } catch (e) { } }
      upd();
      addEventListener('load', upd);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) upd(); });
      setInterval(upd, 5 * 60 * 1000);
    }).catch(function () { });
  } catch (e) { }
})();
