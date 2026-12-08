var CACHE = 'part4-v27';
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}<\/script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
/* مفيش مسح للكاش القديم وفيه صفحة مفتوحة: الصفحة دي لسه بتقرأ ملفاتها منه.
   المسح بيحصل في تفعيل تالي لما مايكونش فيه صفحة مفتوحة. */
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
var ASSETS = ['./', './index.html', './app.css', './app.js', './appbar.css', './appbar.js', './data.js',
  './manifest.webmanifest', './fonts/scheherazade.woff2', './fonts/aref-ruqaa.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './sfx/turn.webm', './sfx/turn.ogg', './sfx/turn.mp3', '/boot-guard.js'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  /* بنحمّل كل ملف لوحده: لو ملف واحد ناقص على السيرفر، التثبيت مايفشلش كله
     والكاش مايفضلش فاضي (addAll كانت بتفشل كلها لو واحد رجع 404) */
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
    }));
  }));
});

/* لو الصفحة طلبت التفعيل الفوري */
self.addEventListener('message', function (e) { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  /* يمسح كاشات «part4-» القديمة بس. كاشات التطبيقات التانية على نفس الأصل محدش يمسحها من هنا. */
  e.waitUntil(clientsOpen().then(function (open) {
    if (open) return null;
    return caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k.indexOf('part4-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    });
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  var isNav = req.mode === 'navigate';
  var isSW = /(^|\/)sw\.js$/.test(url.pathname);
  var isCode = /(^|\/)(app\.js|app\.css)$/.test(url.pathname);
  /* التنقلات وسكربت الـSW: من الشبكة الأول. والكود (app.js/app.css) كمان من الشبكة
     مع إعادة تحقق، عشان مايحصلش أبدًا إن index.html جديد يشتغل مع app.js قديم من الكاش */
  if (isNav || isSW || isCode) {
    e.respondWith(
      fetch(req, { cache: (isNav || isSW) ? 'no-store' : 'no-cache' }).then(function (res) {
        if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(isNav ? './index.html' : req, cp); }); }
        return res;
      }).catch(function () {
        return caches.match(isNav ? './index.html' : req).then(function (h) { return h || caches.match('./index.html'); }).then(function (h) { return h || offline(); });
      })
    );
    return;
  }
  /* الأصول الثابتة: من الكاش الأول */
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
      return res;
    });
  }));
});
