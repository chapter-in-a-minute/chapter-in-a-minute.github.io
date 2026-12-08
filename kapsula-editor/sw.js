'use strict';
/* PATCH52 الكاش: GitHub Pages مش بيسمح برؤوس Cache-Control مخصّصة، فالملفات الثابتة
   بقت بأسماء فيها hash والـservice worker بيخدّمها cache-first من غير أي revalidation.
   الـhtml بيفضل network-first بـmax-age قصير من السيرفر (600 ثانية). */
const BUILD = '0131f8a47b';
const SHELL = 'kapsula-editor-shell-' + BUILD;
const IMMC = 'kapsula-editor-imm-' + BUILD;
const IMMUTABLE = [
  'fonts/amiri-400.c35e08d6.woff2',
  'fonts/amiri-700.eab4a738.woff2',
  'fonts/aref-ruqaa.616342d1.woff2',
  'fonts/noto-kufi-black.b5a03333.woff2',
  'photos/abouna.29b9593d.webp',
  'favicon-32.5395fd35.png',
  '6-app-icon-192.png',
  '5-app-icon-512.png',
  '7-app-icon-180.png',
  'manifest.webmanifest'
];
const scopeURL = function(p){ return new URL(p, self.registration.scope).href; };
const IMMSET = {};
IMMUTABLE.forEach(function(p){ IMMSET[scopeURL(p)] = 1; });
self.addEventListener('install', function(){ self.skipWaiting(); });
function warm(){
  return caches.open(IMMC).then(function(c){
    return Promise.all(IMMUTABLE.map(function(p){
      if (p.indexOf('aref-ruqaa') >= 0) return 0; /* خط القول الآبائي بيتحمّل عند الحاجة بس */
      var u = scopeURL(p);
      return c.match(u).then(function(hit){
        if(hit) return 0;
        return fetch(u,{credentials:'same-origin'}).then(function(r){ if(r && r.ok) return c.put(u,r); }).catch(function(){});
      }).catch(function(){});
    }));
  });
}
self.addEventListener('message', function(e){
  if(e.data === 'skip') return self.skipWaiting();
  if(e.data && e.data.type === 'warm') e.waitUntil(warm());
});
self.addEventListener('activate', function(e){
  e.waitUntil((async function(){
    for (const k of await caches.keys()) {
      if ((k.indexOf('kapsula-editor-shell-') === 0 || k.indexOf('kapsula-editor-imm-') === 0) && k !== SHELL && k !== IMMC) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', function(e){
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function(r){
      if (r && r.ok) caches.open(SHELL).then(function(c){ c.put('index.html', r.clone()); });
      return r;
    }).catch(function(){
      return caches.open(SHELL).then(function(c){ return c.match('index.html').then(function(h){ return h || c.match('./'); }); });
    }));
    return;
  }
  if (IMMSET[url.href]) {
    e.respondWith(caches.open(IMMC).then(function(c){
      return c.match(url.href).then(function(hit){
        return hit || fetch(req).then(function(n){ if (n && n.ok && n.type === 'basic') c.put(url.href, n.clone()); return n; });
      });
    }));
    return;
  }
  e.respondWith(caches.open(SHELL).then(function(c){
    return c.match(req,{ignoreSearch:true}).then(function(r){
      return r || fetch(req).then(function(n){ if (n && n.ok && n.type === 'basic') c.put(req, n.clone()); return n; });
    });
  }));
});
