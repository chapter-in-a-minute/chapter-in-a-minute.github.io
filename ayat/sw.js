/* آيات — service worker
   الغرض: التطبيق لما يتثبت على الشاشة الرئيسية لازم يفتح ويورّي تصميم حتى لو النت قطع.
   ثلاث كاشات منفصلة:
   - القشرة (index + engine + scenes + manifest): اسمها بيتغير بس لما القشرة تتغير.
   - صور المشاهد (data/s و data/p): كاش ثابت مايتمسحش مع تحديث التطبيق.
   - ملفات التصدير (data/hi): كاش ثابت لوحده.
   الأيقونات وملفات الخطوط بتتخزن أول ما تُطلب، مش في الـprecache. */
const SHELL_CACHE = 'ayat-shell-v36';
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/ayat/",P=["ayat-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){return new URL(r.scope).pathname===B}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}<\/script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
/* مفيش مسح للكاش القديم وفيه صفحة مفتوحة: الصفحة دي لسه بتقرأ ملفاتها منه.
   المسح بيحصل في تفعيل تالي لما مايكونش فيه صفحة مفتوحة. */
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
const IMG_CACHE = 'ayat-img-v1';
const HI_CACHE = 'ayat-hi-v1';
const KEEP = [SHELL_CACHE, IMG_CACHE, HI_CACHE];
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'engine.js',
  'data/scenes.js',
  'data/f/Tajawal700.css',
  'data/f/Cairo400.css',
  '/boot-guard.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(SHELL_CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    clientsOpen().then(open => open ? null : caches.keys()
      // كاشات «آيات» القديمة بس. باقي التطبيقات على نفس الأصل ليها كاشاتها ومحدش يمسحها من هنا.
      .then(ks => Promise.all(ks.filter(k => k.indexOf('ayat-') === 0 && KEEP.indexOf(k) < 0).map(k => caches.delete(k)))))
      .then(() => self.clients.claim())
  );
});

function bucket(url) {
  if (url.pathname.indexOf('/data/hi/') >= 0) return HI_CACHE;
  if (url.pathname.indexOf('/data/s/') >= 0 || url.pathname.indexOf('/data/p/') >= 0) return IMG_CACHE;
  return SHELL_CACHE;
}


/* إصلاح ذاتي للقشرة: iOS بيمسح الكاش من غير ما يمسح الـSW. لو التنقل لقى القشرة ناقصة،
   بنعيد تعبئتها مرة واحدة. العلامة بتتحفظ في كاش منفصل (sw-heal) وبتتشال بعد النجاح،
   فمفيش تكرار في كل تنقل — ولو الكاش اتمسح تاني، العلامة بتكون اتمسحت معاه فيشتغل تاني. */
let healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    const c = await caches.open(SHELL_CACHE);
    const has = (await c.match('index.html', { ignoreSearch: true })) || (await c.match('./', { ignoreSearch: true }));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'ayat-ayat-shell-v36';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    try {
      const c2 = await caches.open(SHELL_CACHE);
      await Promise.all(SHELL.map(u => c2.add(new Request(u, { cache: 'no-cache' })).catch(() => 0)));
    } catch (e) { }
  } catch (e) { } finally { healing = false; }
}

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const name = bucket(url);

  // التنقل: بنجيب من الشبكة، ولو الشبكة اتأخرت أكتر من ١٥٠٠ مللي بنعرض النسخة المخزنة فورًا
  // والنسخة الجديدة بتتخزن في الخلفية عشان الفتحة اللي بعدها تبقى محدّثة. كده الفتحة مش متعلّقة بالشبكة،
  // وفي نفس الوقت أي تحديث بيوصل في أول فتحة لو النت سليم.
  if (req.mode === 'navigate') {
    healShell();
    e.respondWith((async () => {
      const cached = await caches.match('index.html') || await caches.match('./');
      const net = fetch(req).then(res => {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then(c => c.put('index.html', copy)).catch(() => {});
        return res;
      }).catch(() => null);
      if (!cached) return net.then(r => r || offline());
      const winner = await Promise.race([net, new Promise(r => setTimeout(() => r(null), 1500))]);
      return winner || cached;
    })());
    return;
  }

  // باقي الملفات: من الكاش أولًا، ولو مش موجودة نجبها من الشبكة ونخزنها في دلوها
  e.respondWith(
    caches.open(name)
      .then(c => c.match(req).then(hit => {
        if (hit) return hit;
        return fetch(req).then(res => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(name).then(c2 => c2.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => caches.match(req));
      }))
  );
});
