/* service worker — أوفلاين كامل. الكاش أولًا للصفحة والملفات، والشبكة لما الكاش يغيب. */
var V = 'td3-20261217-1655';
var PREFIX = 'td3-';
var CORE = [
  './', './index.html',
  './assets/app.css', './assets/app.js', './assets/tfig.js', './assets/data.js', './assets/verse-map.js', './assets/theme-boot.js', './assets/questions.js', './assets/questions-ui.js',
  './manifest.webmanifest',
  './questions-69.html',
  './assets/logo.png',
  './fonts/plex400.woff2', './fonts/plex700.woff2',
  './fonts/amiri700-ar.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-180.png', './icons/icon-maskable-512.png'
];

self.addEventListener('install', function(e){
  /* ملف واحد ناقص مايوقّعش التثبيت كله (١٧ ديسمبر ٢٠٢٦) */
  e.waitUntil(caches.open(V).then(function(c){
    return Promise.all(CORE.map(function(u){ return c.add(new Request(u, {cache:'no-cache'})).catch(function(){}); }));
  }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      /* كاشات التطبيق ده بس (١٧ ديسمبر ٢٠٢٦). قبل كده كان بيمسح كل كاشات الأصل،
         فأول ما يتفتح كان بيمسح كاشات بيت أبويا وباقي التطبيقات وتبقى مافيش أوفلاين. */
      return Promise.all(keys.filter(function(k){ return k !== V && k.indexOf(PREFIX) === 0; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* تخزين آمن (١٧ ديسمبر ٢٠٢٦): clone+put من غير انتظار كان بيسيب ملفات من غير تخزين. */
function remember(key, r){
  if(!r || !r.ok) return Promise.resolve();
  return r.clone().arrayBuffer().then(function(buf){
    var h = new Headers(r.headers);
    h.delete('Content-Encoding'); h.delete('Content-Length'); h.delete('Transfer-Encoding');
    return caches.open(V).then(function(c){ return c.put(key, new Response(buf, {status:200, headers:h})); });
  }).catch(function(){});
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;

  if(req.mode === 'navigate'){
    /* الكاش أولًا (١٧ ديسمبر ٢٠٢٦): التنقّل كان شبكة أولًا فكان بيفشل أوفلاين */
    e.respondWith(
      caches.match(req, {ignoreSearch:true}).then(function(hit){
        if(hit) return hit;
        return fetch(req).then(function(r){ remember(req.url, r); return r; })
          .catch(function(){
            return caches.match('./index.html', {ignoreSearch:true}).then(function(h){ return h || caches.match('./'); })
              .then(function(h){ return h || new Response('', {status:504}); });
          });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, {ignoreSearch:true}).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(r){ remember(req.url, r); return r; })
        .catch(function(){ return new Response('', {status:504}); });
    })
  );
});
