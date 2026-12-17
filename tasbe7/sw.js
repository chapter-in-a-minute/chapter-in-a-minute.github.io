/* ═══════════════════════════════════════════════════════════════════
   kill switch — /tasbe7/ اتنقل لـ/agpeya/ (١٧ ديسمبر ٢٠٢٦)
   الجهاز المثبّت القديم بيفتح من كاش «tasbe7-» أول، فصفحة التحويل في
   index.html مش هتتشاف أصلًا. المتصفح بيسحب sw.js من الشبكة دايمًا،
   فده المسار الوحيد اللي بيوصّل الجهاز القديم للتطبيق الجديد:
     ١) بيمسح كاشات «tasbe7-» بس (كاشات أي تطبيق تاني على نفس الأصل ممنوعة).
     ٢) بيسيطر على الصفحات المفتوحة ويعيد تحميلها، فتخرج من الكاش القديم.
     ٣) بيلغي تسجيل نفسه — مفيش عامل للتطبيق ده تاني.
   ومفيش fetch handler: كل طلب بيروح للشبكة على طول، ومفيش صفحة قديمة بترجع من الكاش.
   ═══════════════════════════════════════════════════════════════════ */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    /* (١) كاشات التطبيق القديم بس */
    try {
      var keys = await caches.keys();
      await Promise.all(keys.filter(function (k) { return k.indexOf('tasbe7-') === 0; }).map(function (k) { return caches.delete(k); }));
    } catch (e) { }
    /* (٢) السيطرة على الصفحات المفتوحة وإعادة تحميلها */
    try { await self.clients.claim(); } catch (e) { }
    try {
      var pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      pages.forEach(function (c) { try { c.navigate(c.url); } catch (e) { } });
    } catch (e) { }
    /* (٣) إلغاء التسجيل */
    try { await self.registration.unregister(); } catch (e) { }
  })());
});
