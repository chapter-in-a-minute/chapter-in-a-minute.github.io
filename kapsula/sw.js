'use strict';
/* إيقاف ذاتي لعامل /kapsula/ القديم.
   التطبيق ده بقى صفحة تحويل على /kapsula-editor/، فمش محتاج عامل خدمة خالص.
   العامل ده بيمسح كاشه هو بس (kapsula-shell-*) وبيشيل تسجيل نفسه، وما بيلمسش
   أي كاش أو تسجيل تابع لأي تطبيق تاني على نفس الأصل.
   skipWaiting هنا مقصود: الغرض كله إن العامل القديم يمشي، مش إنه يحدّث نفسه. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try {
      for (const k of await caches.keys()) if (k.indexOf('kapsula-shell-') === 0) await caches.delete(k);
    } catch (e) { }
    try { await self.registration.unregister(); } catch (e) { }
  })());
});
