/* آيات — service worker
   الغرض: التطبيق لما يتثبت على الشاشة الرئيسية لازم يفتح ويورّي تصميم حتى لو النت قطع.
   القشرة (index + engine + scenes + الخطوط + الأيقونات) تتخزن أول مرة،
   وملفات المناظر (data/s) وملفات التصدير (data/hi) تتخزن أول ما تُطلب. */
const CACHE = 'ayat-v18';
const SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'engine.js',
  'data/scenes.js',
  'data/fonts.css',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-192.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // التنقل: من الشبكة أولًا حتى يوصل أي تحديث، ولو النت قطع نرجع النسخة المخزنة
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('index.html').then(r => r || caches.match('./')))
    );
    return;
  }

  // باقي الملفات: من الكاش أولًا (أسرع وبيشتغل أوفلاين)، ولو مش موجودة نجبها من الشبكة ونخزنها
  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit);
    })
  );
});
