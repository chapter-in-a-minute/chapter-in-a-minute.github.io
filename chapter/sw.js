'use strict';
const BUILD = '2b7d5e10c4';
const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>التطبيق ما فتحش</title><body style="margin:0;background:#f5efe3;color:#2b2118;font-family:system-ui,-apple-system,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100dvh;padding:24px"><div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px"><div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div><p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p><button onclick="fix()" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff">حدّث</button></div><script>function fix(){var j=[],B="/chapter/",P=["ekhah-"];try{j.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.filter(function(r){return new URL(r.scope).pathname===B}).map(function(r){return r.unregister()}))}))}catch(e){}try{j.push(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return P.some(function(p){return k.indexOf(p)===0})}).map(function(k){return caches.delete(k)}))}))}catch(e){}Promise.all(j).then(function(){location.reload()},function(){location.reload()})}<\/script>';
const offline = () => new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
/* مفيش مسح للكاش القديم وفيه صفحة مفتوحة: الصفحة دي لسه بتقرأ ملفاتها منه.
   المسح بيحصل في تفعيل تالي لما مايكونش فيه صفحة مفتوحة. */
async function clientsOpen() { try { const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }); return cs.length > 0; } catch (e) { return true; } }
const SHELL = 'ekhah-shell-' + BUILD;
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'appbar.css', 'appbar.js', 'books-index.json', 'sermons.json', 'manifest.webmanifest', 'icons/icon-192.png', 'fonts/cairo-arabic-700.woff2', 'fonts/naskh.woff2', 'fonts/arefruqaa-arabic-700.woff2', '/boot-guard.js'];
const REST = ['books.json', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-48.png', 'icons/hero.jpg', 'fonts/cairo-latin-700.woff2', 'fonts/arefruqaa-latin-700.woff2', 'fonts/noto-hebrew-700.woff2', 'fonts/noto-greek-700.woff2'];
const nf=(req,c,key)=>new Promise(res=>{let done=false;const t=setTimeout(()=>c.match(key).then(h=>{if(h&&!done){done=true;res(h)}}),3000);fetch(req).then(r=>{if(done)return;done=true;clearTimeout(t);if(r&&r.ok){c.put(key,r.clone());res(r)}else c.match(key).then(h=>res(h||r))}).catch(()=>{clearTimeout(t);c.match(key).then(h=>{if(!done){done=true;res(h||Response.error())}})})});
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(async c => { await Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })))); setTimeout(() => REST.forEach(f => c.add(new Request(f)).catch(() => 0)), 4000); })); });
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    if (!(await clientsOpen())) for (const k of await caches.keys()) if (k.startsWith('ekhah-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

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
    const flag = 'ekhah-2b7d5e10c4';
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

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\/data\//.test(url.pathname)) return;
  if (req.mode === 'navigate') { healShell(); e.respondWith(fetch(req, { cache: 'reload' }).then(r => { const cp = r.clone(); caches.open(SHELL).then(c => c.put('index.html', cp)); return r; }).catch(() => caches.open(SHELL).then(c => c.match('index.html', { ignoreSearch: true }).then(h => h || offline())))); return; }
  // books.json: network first so updates are seen, fall back to cache
  if (/\/books(-index)?\.json$/.test(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }))));
    return;
  }
  e.respondWith(caches.open(SHELL).then(c => c.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(n => { if (n && n.ok && n.type === 'basic') c.put(req, n.clone()); return n; }))));
});
