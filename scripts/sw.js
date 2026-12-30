/* سكربتات — عمل أوفلاين كامل بعد أول فتحة */
var V = 'scripts-20261230-1445';
var ASSETS = [
  './', 'index.html', 'app.css', 'app.js', 'wheel.css', 'wheel.js', 'manifest.webmanifest',
  'data/scripts/psa-55.json',
  'data/scripts/psa-56.json',
  'data/scripts/psa-57.json',
  'data/scripts/psa-58.json',
  'data/scripts/psa-59.json',
  'data/scripts/psa-60.json',
  'data/scripts/lev-1.json',
  'data/scripts/lev-2.json',
  'data/scripts/lev-3.json',
  'data/scripts/lev-4.json',
  'data/scripts/lev-5.json',
  'data/scripts/lev-6.json',
  'data/scripts/lev-7.json',
  'data/scripts/lev-8.json',
  'data/scripts/lev-9.json',
  'data/scripts/lev-10.json',
  'data/scripts/lev-11.json',
  'data/scripts/lev-12.json',
  'data/scripts/lev-13.json',
  'data/scripts/lev-14.json',
  'data/scripts/lev-15.json',
  'data/scripts/lev-16.json',
  'data/scripts/lev-17.json',
  'data/scripts/lev-18.json',
  'data/scripts/lev-19.json',
  'data/scripts/lev-20.json',
  'data/scripts/lev-21.json',
  'data/scripts/lev-22.json',
  'data/scripts/lev-23.json',
  'data/scripts/lev-24.json',
  'data/scripts/lev-25.json',
  'data/scripts/lev-26.json',
  'data/scripts/lev-27.json',
  'data/scripts/psa-61.json',
  'data/scripts/psa-62.json',
  'data/scripts/psa-63.json',
  'data/scripts/psa-64.json',
  'data/scripts/psa-65.json',
  'data/scripts/psa-66.json',
  'data/scripts/psa-67.json',
  'data/scripts/psa-68.json',
  'data/scripts/psa-69.json',
  'data/scripts/psa-70.json',
  'data/scripts/psa-71.json',
  'data/scripts/psa-72.json',
  'data/scripts/psa-73.json',
  'data/scripts/psa-74.json',
  'data/scripts/psa-75.json',
  'data/scripts/psa-76.json',
  'data/scripts/psa-77.json',
  'data/scripts/psa-78.json',
  'data/scripts/psa-79.json',
  'data/scripts/psa-80.json',
  'data/scripts/psa-81.json',
  'data/scripts/psa-82.json',
  'data/scripts/psa-83.json',
  'data/scripts/psa-84.json',
  'data/scripts/psa-85.json',
  'data/scripts/psa-86.json',
  'data/scripts/psa-87.json',
  'data/scripts/psa-88.json',
  'data/scripts/psa-89.json',
  'data/scripts/psa-90.json',
  'data/scripts/psa-91.json',
  'data/scripts/psa-92.json',
  'data/scripts/psa-93.json',
  'data/scripts/psa-94.json',
  'data/scripts/psa-95.json',
  'data/scripts/psa-96.json',
  'data/scripts/psa-97.json',
  'data/scripts/psa-98.json',
  'data/scripts/psa-99.json',
  'data/scripts/psa-100.json',
  'data/scripts/psa-101.json',
  'data/scripts/psa-102.json',
  'data/scripts/psa-103.json',
  'data/scripts/psa-104.json',
  'data/scripts/psa-105.json',
  'data/scripts/psa-106.json',
  'data/scripts/psa-107.json',
  'data/scripts/psa-108.json',
  'data/scripts/psa-109.json',
  'data/scripts/psa-110.json',
  'data/scripts/psa-111.json',
  'data/scripts/psa-112.json',
  'data/scripts/psa-113.json',
  'data/scripts/psa-114.json',
  'data/scripts/psa-115.json',
  'data/scripts/psa-116.json',
  'data/scripts/psa-117.json',
  'data/scripts/psa-118.json',
  'data/scripts/psa-119.json',
  'data/scripts/psa-120.json',
  'data/scripts/psa-121.json',
  'data/scripts/psa-122.json',
  'data/scripts/psa-123.json',
  'data/scripts/psa-124.json',
  'data/scripts/psa-125.json',
  'data/scripts/psa-126.json',
  'data/scripts/psa-127.json',
  'data/scripts/psa-128.json',
  'data/scripts/psa-129.json',
  'data/scripts/psa-130.json',
  'data/scripts/psa-131.json',
  'data/scripts/psa-132.json',
  'data/scripts/psa-133.json',
  'data/scripts/psa-134.json',
  'data/scripts/psa-135.json',
  'data/scripts/psa-136.json',
  'data/scripts/psa-137.json',
  'data/scripts/psa-138.json',
  'data/scripts/psa-139.json',
  'data/scripts/psa-140.json',
  'data/scripts/psa-141.json',
  'data/scripts/psa-142.json',
  'data/scripts/psa-143.json',
  'data/scripts/psa-144.json',
  'data/scripts/psa-145.json',
  'data/scripts/psa-146.json',
  'data/scripts/psa-147.json',
  'data/scripts/psa-148.json',
  'data/scripts/psa-149.json',
  'data/scripts/psa-150.json',
  'data/scripts/psa-151.json',
  'data/books.json', 'data/intro-gen.json', 'data/intro-lev.json', 'data/scripts/gen-1.json',
  'fonts/cairo-arabic-700.woff2', 'fonts/cairo-latin-700.woff2',
  'fonts/arefruqaa-arabic-700.woff2', 'fonts/arefruqaa-latin-700.woff2', 'fonts/naskh.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-48.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) {
    return Promise.all(ASSETS.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(V).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      if (req.mode === 'navigate') return caches.match('index.html');
      return new Response('', { status: 504, statusText: 'offline' });
    });
  }));
});
