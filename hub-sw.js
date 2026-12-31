/* hub-sw v1 — ٣١ ديسمبر ٢٠٢٦
   عامل خدمة لصفحة البيت (/) بس. القاعدة الأساسية: مفيش سيطرة على التطبيقات.
   • التنقّل: بيخدم / و /privacy/ من الكاش. أي مسار تاني (أي تطبيق) بيعدّي من غير
     respondWith — المتصفح بيتصرف طبيعي والتطبيق بيفضل على الـSW بتاعه.
   • الأصول: كاش أولًا للطلبات اللي جاية من صفحات البيت، والشبكة لو المفتاح مش موجود.
   • مفيش أي مسح لأي كاش — لا الآن ولا في التفعيل. */
'use strict';
var CACHE = 'hub-shell-v1';
var OWN = ['/', '/index.html', '/privacy/', '/privacy/index.html'];

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    try {
      var c = await caches.open(CACHE);
      await Promise.all(['/', '/privacy/'].map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () { });
      }));
    } catch (x) { }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () { await self.clients.claim(); })());
});

function offlinePage() {
  return new Response('<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>بيت أبويا</title>'
    + '<body style="font-family:system-ui,-apple-system,Tahoma,Arial;background:#f5efe3;color:#2b2118;'
    + 'display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center">'
    + '<div style="max-width:420px;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px">'
    + '<div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">مفيش نت دلوقتي</div>'
    + '<p style="margin:0;font-size:.9rem;line-height:1.7;color:#6b5d4d">افتح الصفحة مرة واحدة على النت '
    + 'وهتشتغل أوفلاين بعد كده.</p></div></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (x) { return; }
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    /* صفحة البيت بس. أي تطبيق → عدّي، ومفيش respondWith. */
    if (OWN.indexOf(url.pathname) === -1) return;
    e.respondWith((async function () {
      var c = await caches.open(CACHE);
      var key = url.pathname === '/privacy/' || url.pathname === '/privacy/index.html' ? '/privacy/' : '/';
      var hit = (await c.match(key)) || (await c.match(req));
      if (hit) return hit;
      try {
        var r = await fetch(req);
        if (r && r.ok) { try { await c.put(key, r.clone()); } catch (x) { } }
        return r;
      } catch (x) { return offlinePage(); }
    })());
    return;
  }

  /* أصول صفحات البيت: كاش أولًا، والشبكة لو مش موجودة. مفيش رد فاضي على سكربت/ستايل. */
  e.respondWith((async function () {
    var c = await caches.open(CACHE);
    var hit = null;
    try { hit = await c.match(req); } catch (x) { }
    if (hit) return hit;
    try {
      var r = await fetch(req);
      if (r && r.ok && r.type === 'basic') { try { await c.put(req, r.clone()); } catch (x) { } }
      return r;
    } catch (x) {
      var p = url.pathname;
      if (/\.css$/i.test(p)) return new Response('', { status: 504, headers: { 'Content-Type': 'text/css; charset=utf-8' } });
      if (/\.m?js$/i.test(p)) return new Response('', { status: 504, headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
      return new Response('', { status: 504 });
    }
  })());
});
