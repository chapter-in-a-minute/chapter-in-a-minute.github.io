/* آيات — service worker
   الغرض: التطبيق لما يتثبت على الشاشة الرئيسية لازم يفتح ويورّي تصميم حتى لو النت قطع.
   ثلاث كاشات منفصلة:
   - القشرة (index + engine + scenes + manifest): اسمها بيتغير بس لما القشرة تتغير.
   - صور المشاهد (data/s و data/p): كاش ثابت مايتمسحش مع تحديث التطبيق.
   - ملفات التصدير (data/hi): كاش ثابت لوحده.
   الأيقونات وملفات الخطوط بتتخزن أول ما تُطلب، مش في الـprecache. */
const SHELL_CACHE = 'ayat-shell-v32';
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
  'data/f/Cairo400.css'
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
    caches.keys()
      // كاشات «آيات» القديمة بس. باقي التطبيقات على نفس الأصل ليها كاشاتها ومحدش يمسحها من هنا.
      .then(ks => Promise.all(ks.filter(k => k.indexOf('ayat-') === 0 && KEEP.indexOf(k) < 0).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function bucket(url) {
  if (url.pathname.indexOf('/data/hi/') >= 0) return HI_CACHE;
  if (url.pathname.indexOf('/data/s/') >= 0 || url.pathname.indexOf('/data/p/') >= 0) return IMG_CACHE;
  return SHELL_CACHE;
}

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
    e.respondWith((async () => {
      const cached = await caches.match('index.html') || await caches.match('./');
      const net = fetch(req).then(res => {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then(c => c.put('index.html', copy)).catch(() => {});
        return res;
      }).catch(() => null);
      if (!cached) return net.then(r => r || Response.error());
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
