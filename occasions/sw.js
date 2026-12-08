'use strict';
const BUILD = 'occappbar-20261208e';
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/occasions/",P=["occ-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){return new URL(r.scope).pathname===B}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}<\/script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
/* مفيش مسح للكاش القديم وفيه صفحة مفتوحة: الصفحة دي لسه بتقرأ ملفاتها منه.
   المسح بيحصل في تفعيل تالي لما مايكونش فيه صفحة مفتوحة. */
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
const SHELL = 'occ-shell-' + BUILD;
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'appbar.css', 'appbar.js', 'manifest.webmanifest', 'data/occ-lite.json', 'data/occ-sermons.json', 'data/occ-body-shabab.json', 'icons/icon-192-v5.png', 'icons/icon-512-v5.png', 'icons/maskable-512-v5.png', 'icons/apple-touch-icon-v5.png', 'icons/icon-48-v5.png', 'icons/favicon-32-v5.png', 'icons/favicon-16-v5.png', 'icons/favicon-v5.ico', 'fonts/cairo-arabic-700.woff2', 'fonts/elmessiri.woff2', 'fonts/arefruqaa-arabic-700.woff2', 'img/eyad.jpg', 'img/shabab.jpg', 'img/afrah.jpg', 'img/khidma.jpg', 'img/ganayez.jpg', 'img/other.jpg', '/boot-guard.js'];
const nf=(req,c,key)=>new Promise(res=>{let done=false;const t=setTimeout(()=>c.match(key).then(h=>{if(h&&!done){done=true;res(h)}}),3000);fetch(req).then(r=>{if(done)return;done=true;clearTimeout(t);if(r&&r.ok){c.put(key,r.clone());res(r)}else c.match(key).then(h=>res(h||r))}).catch(()=>{clearTimeout(t);c.match(key).then(h=>{if(!done){done=true;res(h||Response.error())}})})});
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(async c => { await Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))); setTimeout(async () => { for (const f of ["data/occ-body-eyad.json", "data/occ-body-afrah.json", "data/occ-body-khidma.json", "data/occ-body-ganayez.json", "data/occ-body-other.json", "data/occ-body-shabab.json"]) { try { if (!(await c.match(f))) { const r = await fetch(f); if (r.ok) await c.put(f, r); } } catch (e) { } await new Promise(z => setTimeout(z, 1500)); } }, 8000); })); });
self.addEventListener('activate', e => { e.waitUntil((async () => { if (!(await clientsOpen())) for (const k of await caches.keys()) if (k.startsWith('occ-shell-') && k !== SHELL) await caches.delete(k); await self.clients.claim(); })()); });

/* إصلاح ذاتي للقشرة: iOS بيمسح الكاش من غير ما يمسح الـSW. لو التنقل لقى القشرة ناقصة،
   بنعيد تعبئتها مرة واحدة. العلامة بتتحفظ في كاش منفصل (sw-heal) وبتتشال بعد النجاح،
   فمفيش تكرار في كل تنقل — ولو الكاش اتمسح تاني، العلامة بتكون اتمسحت معاه فيشتغل تاني. */
let healing = false;
async function healShell() {
  if (healing) return;
  healing = true;
  try {
    const c = await caches.open(SHELL);
    const has = (await c.match('index.html', { ignoreSearch: true })) || (await c.match('./', { ignoreSearch: true }));
    if (has) return;
    const fc = await caches.open('sw-heal');
    const flag = 'occ-occappbar-20261208e';
    const prev = await fc.match(flag);
    const last = prev ? +(await prev.text() || 0) : 0;
    if (last && Date.now() - last < 6 * 3600e3) return;
    await fc.put(flag, new Response(String(Date.now())));
    try {
      const c2 = await caches.open(SHELL);
      await Promise.all(FILES.map(u => c2.add(new Request(u, { cache: 'no-cache' })).catch(() => 0)));
    } catch (e) { }
  } catch (e) { } finally { healing = false; }
}

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    healShell();
    e.respondWith(fetch(req, { cache: 'reload' }).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put('index.html', cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match('index.html', { ignoreSearch: true }).then(h => h || c.match('./')).then(h => h || offline()))));
    return;
  }
  if (/\/(app\.js|style\.css)$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put(req, cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  if (/\/data\/occ-body-[a-z]+\.json$/.test(url.pathname)) {
    e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }).then(h => h || fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }))));
    return;
  }
  if (/\/data\/occ[^/]*\.json$/.test(url.pathname)) { e.respondWith(caches.open(SHELL).then(c => nf(req, c, req))); return; }
  if (req.mode === 'navigate') { e.respondWith(caches.open(SHELL).then(c => nf(req, c, 'index.html'))); return; }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
});
