/* تطبيقاتي — service worker: يخزّن الصفحة وأيقونات التطبيقات للعمل بدون إنترنت */
const BUILD = 'apps-20261220-2155';

/* b17: طلب متجاوز لكاش المتصفح والـCDN، والكاش احتياطي أوفلاين. */
function bustReq(req) {
  var u = req.url, sep = u.indexOf('?') < 0 ? '?' : '&';
  return new Request(u + sep + 'b=' + encodeURIComponent(BUILD), { cache: 'no-store' });
}
const CACHE = 'apps-shell-' + BUILD;
const SHELL = ["/apps/gold.css?v=apps-20261220-2155",'/vcons.css?v=1',"/apps/", "/apps/index.html", "/apps/manifest.webmanifest", "/apps/icon-192-v3.png", "/apps/icon-512-v3.png", "/apps/apple-touch-icon-v3.png", "/apps/icon-mark-192-v3.webp", "/apps/favicon-48-v3.png", "/boot-guard.js", "/update-pill.js", "/build-watch.js"];
const ICONS = ["/apps/icon-mark-192-v3.webp", "/icons/cross-coptic.svg", "/icons/card-agpeya.webp", "/icons/card-aqida.png", "/icons/card-bida3.png", "/icons/card-defa3iyat.png", "/icons/card-drasat.png", "/icons/card-kapsulat.webp", "/icons/card-khoulagy.webp", "/icons/card-kitab-eldin.png", "/icons/card-nafsiya.png", "/icons/card-part4.png", "/icons/card-saints.png", "/icons/card-tarbeya.png", "/icons/hub-mark-v2.webp", "/icons/t-chapter.webp", "/icons/t-kapsula.webp", "/icons/t-occasions.webp", "/icons/t-taamolat.webp"];
const FILES = SHELL.concat(ICONS);
/* علامة «الكاش ده كامل» — بتتحفظ جوّه الكاش نفسه، والتفعيل بيعتمد عليها قبل ما يمسح نسخة قديمة */
const MARK = '__complete';

async function fillOnce(c, list) {
  const bad = [];
  for (const u of list) {
    try { await c.add(new Request(u, { cache: 'reload' })); } catch (err) { bad.push(u); }
  }
  return bad;
}
/* محاولة تانية للملفات اللي فشلت — تعثّر لحظي مايعلّمش الكاش ناقص */
async function fillWithRetry(c, list) {
  let bad = await fillOnce(c, list);
  if (bad.length) bad = await fillOnce(c, bad);
  return bad;
}
async function markComplete(name) {
  try { const c = await caches.open(name); await c.put(MARK, new Response('ok')); } catch (e) { }
}
let _complete = null;
function isComplete(name) {
  if (name !== CACHE) return Promise.resolve(false);
  if (!_complete) _complete = caches.open(CACHE).then(c => c.match(MARK)).then(r => !!r).catch(() => false);
  return _complete;
}
let dropped = false;
async function dropOld() {
  if (dropped) return;
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.indexOf('apps-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    dropped = true;
  } catch (e) { }
}
/* إكمال الكاش الناقص لما الشبكة ترجع. بيتنادى في التفعيل وعند كل فتح —
   محاولة واحدة متزامنة على الأكثر، والتكلفة عند الفشل طلب واحد لكل ملف ناقص. */
let topping = false;
async function topUp() {
  if (topping) return;
  if (await isComplete(CACHE)) { await dropOld(); return; }
  topping = true;
  try {
    const c = await caches.open(CACHE);
    const missing = [];
    for (const u of FILES) {
      let hit = null;
      try { hit = await c.match(u, { ignoreSearch: true }); } catch (e) { }
      if (!hit) missing.push(u);
    }
    const bad = missing.length ? await fillWithRetry(c, missing) : [];
    if (!bad.length) { await markComplete(CACHE); _complete = Promise.resolve(true); await dropOld(); }
  } catch (e) { } finally { topping = false; }
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const bad = await fillWithRetry(c, FILES);
    /* الكاش الجديد مايتعلّمش «كامل» غير لما كل الملفات توصل */
    if (!bad.length) await markComplete(CACHE);
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    await self.clients.claim();
    /* كامل: امسح القديم. ناقص: سيب القديم مكانه وحاول تكمّل */
    await topUp();
  })());

  /* 18 ديسمبر 2026: التحكم في الصفحات بعد التنظيف والتحميل المسبق */
  try { e.waitUntil(self.clients.claim()); } catch (err) { }
});

/* القراءة: النسخة الحالية لو كاملة، وإلا النسخة القديمة الكاملة الأول —
   عشان لو التحديث اتعثّر يفتح الأب نسخة قديمة كاملة، مش نسخة مخلوطة ناقصة. */
async function lookup(req) {
  const cur = await caches.open(CACHE);
  if (await isComplete(CACHE)) {
    const hit = await cur.match(req, { ignoreSearch: true });
    if (hit) return hit;
  } else {
    const keys = await caches.keys();
    for (const k of keys) {
      if (k === CACHE || k.indexOf('apps-') !== 0) continue;
      let hit = null;
      try { hit = await (await caches.open(k)).match(req, { ignoreSearch: true }); } catch (e) { }
      if (hit) return hit;
    }
  }
  const own = await cur.match(req, { ignoreSearch: true });
  if (own) return own;
  return caches.match(req, { ignoreSearch: true });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
    /* 18 ديسمبر 2026: ملفات البيت المشتركة — بره نطاق التطبيق، بتتخدم من الكاش قبل أي شرط نطاق */
    if (['/vcons.css','/boot-guard.js','/update-pill.js','/build-watch.js'].indexOf(url.pathname) >= 0) {
      e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (h) { return h || fetch(e.request); }).then(function (r) {
        try { var hd = new Headers(r.headers); hd.set('X-SW-Shared', '1'); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: hd }); } catch (x) { return r; }
      }).catch(function () { return fetch(e.request); }));
      return;
    }
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      topUp();   /* فرصة لإكمال الكاش الناقص عند أول فتح بعد رجوع الشبكة */
      try {
        /* b17b: مهلة ١٢٠٠ مللي، والرد المتأخر بيكتب في الكاش لما يوصل. */
        const r = await Promise.race([
          fetch(bustReq(req)).then(async res => {
            if (res && res.ok) { const c = await caches.open(CACHE); c.put('/apps/', res.clone()).catch(() => { }); }
            return res;
          }),
          new Promise(res => setTimeout(() => res(null), 1200))
        ]);
        if (r && r.ok) return r;
      } catch (err) {
        return (await lookup(new Request('/apps/'))) || Response.error();
      }
    })());
    return;
  }
  /* b17: الكود (CSS/JS) الشبكة الأول بمهلة ٣ ثواني، والكاش احتياطي. */
  if (/\.(css|js)$/.test(url.pathname)) {
    e.respondWith(Promise.race([
      fetch(bustReq(req)),
      new Promise((_, rej) => setTimeout(() => rej(new Error('net-timeout')), 1200))
    ]).then(r => { if (r && r.ok) { const c = caches.open(CACHE); c.then(cc => cc.put(req, r.clone())).catch(() => { }); } return r; })
      .catch(() => lookup(req).then(h => h || Response.error())));
    return;
  }
  e.respondWith((async () => {
    const hit = await lookup(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && r.ok && (url.pathname.indexOf('/apps/') === 0 || url.pathname.indexOf('/icons/') === 0)) {
        const c = await caches.open(CACHE); c.put(req, r.clone()).catch(() => { });
      }
      return r;
    } catch (err) {
      return Response.error();
    }
  })());
});
