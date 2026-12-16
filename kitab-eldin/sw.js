/* service worker — أوفلاين كامل. الشبكة أولًا للصفحة، والكاش لما الشبكة تغيب. */
var V = 'kd-20261216-1890';
var CORE = [
  './', './index.html',
  './assets/app.css', './assets/app.js', './assets/tfig.js', './assets/data.js',
  './assets/verse-map.js', './assets/theme-boot.js', './assets/questions.js', './assets/questions-ui.js',
  './manifest.webmanifest',
  './fonts/scheherazade.woff2', './fonts/aref-ruqaa.woff2',
  './sfx/turn12.mp3', './sfx/turn12.ogg', './sfx/turn12.webm',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-180.png', './icons/icon-maskable-512.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(V).then(function(c){ return c.addAll(CORE); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== V; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url = new URL(req.url);
  if(url.origin !== self.location.origin) return;

  if(req.mode === 'navigate'){
    e.respondWith(
      fetch(req).then(function(r){
        var cp = r.clone();
        caches.open(V).then(function(c){ c.put('./index.html', cp); });
        return r;
      }).catch(function(){
        return caches.match('./index.html').then(function(hit){ return hit || caches.match('./'); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(r){
        if(r && r.ok){
          var cp = r.clone();
          caches.open(V).then(function(c){ c.put(req, cp); });
        }
        return r;
      });
    })
  );
});
