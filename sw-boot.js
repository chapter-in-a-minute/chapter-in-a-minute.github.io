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
    /* ٢٦ ديسمبر ٢٠٢٦ (وقوع): مسار الـSW كان بيتغيّر مع كل بيلد (?v=)، والتطبيقات نفسها
       بتسجّل sw.js من غير ?v= — فالـURL كان بيتبدّل كل فتحة، المتصفح يثبّت عامل جديد،
       والـclients.claim يبعت controllerchange، وupdate-pill يعيد تحميل الصفحة.
       البصمة مش محتاجة: updateViaCache:'none' بيتخطى كاش الـHTTP لسكربت الـSW،
       وreg.update() بتتنادى عند التحميل والرجوع وكل ٥ دقايق. مسار واحد ثابت = تثبيت واحد. */
    var url = 'sw.js';
    /* ١٩ ديسمبر ٢٠٢٦ (قرار المالك ١٢:٢٠): مفيش تسجيل بمسار تاني — التسجيل المزدوج كان بيعمل
       تثبيت متكرر للـSW (المسار العادي + المسار اللي فيه ?v=) وده كان بيحمّل القشرة كل فتحة.
       دلوقتي: لو فيه تسجيل موجود بنعمل update بس، ولو مفيش بنسجّل مرة واحدة. */
    function upd(r) {
      try { if (r && r.update) r.update().catch(function () { }); } catch (e) { }
    }
    function wire(r) {
      upd(r);
      addEventListener('load', function () { upd(r); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) upd(r); });
      setInterval(function () { upd(r); }, 5 * 60 * 1000);
    }
    /* ٢١ ديسمبر ٢٠٢٦ (٧:٢٨ م): السبب الجذري لأعطال «أزرار وتابات مش شغالة».
       getRegistration() المجرّدة بترجّع أي تسجيل بيغطي الصفحة — ولو الروت (scope /) كان
       مغطّيها، كنا بنعمل update() عليه وننسى نسجّل sw.js بتاع التطبيق، فيفضل المستخدم
       على كاش الروت ونسخة قديمة من التطبيق. دلوقتي: بنقبل بس التسجيل اللي scope بتاعه
       هو مجلد التطبيق نفسه، وإلا بنسجّل sw.js بتاعه. */
    /* ٢٢ ديسمبر ٢٠٢٦: على مسار الجذر مفيش تسجيل لعامل — البيت مايسجّلش. */
  if (location.pathname.replace(/index\.html$/, '') === '/') return;
  var scopeUrl = new URL('./', location.href).href;
    function own() {
      return navigator.serviceWorker.getRegistration(scopeUrl).then(function (reg) {
        return (reg && reg.scope === scopeUrl) ? reg : null;
      });
    }
    own().then(function (reg) {
      if (reg) { wire(reg); return; }
      return navigator.serviceWorker.register(url, { scope: './', updateViaCache: 'none' })
        .then(wire).catch(function () { });
    }).catch(function () {
      navigator.serviceWorker.register(url, { scope: './', updateViaCache: 'none' }).then(wire).catch(function () { });
    });
  } catch (e) { }
})();
