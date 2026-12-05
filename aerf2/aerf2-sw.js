'use strict';
const BUILD = 'aerf2-18';
const SHELL = 'aerf2-shell-' + BUILD;
const DATA = 'aerf2-data-' + BUILD;
const IMGS = 'aerf2-img';
const LITE_SERMONS = location.origin + '/aerf2/data/sermons-lite.json';
const SERMONS_REQ = '/katamares/data/sermons.json';
const MAXCACHE = 6000000;
const MAXENTRIES = 400;
const NETWAIT = 2000;
const PRECACHE_WAIT = 8000;
const FILES = [
  '/aerf2/', '/aerf2/index.html', '/aerf2/app.webmanifest', '/aerf2/daily/', '/aerf2/occasions/',
  '/aerf2/bible/', '/aerf2/characters/men/', '/aerf2/characters/women/', '/aerf/20-aerf-icon-192.png',
  '/aerf/22-aerf-icon-180.png', '/aerf/21-aerf-icon-512.png', '/aerf/23-aerf-icon-maskable-512.png',
  '/entry.css', '/katamares/style.css', '/katamares/app.js', '/katamares/coptic.js', '/katamares/seasons.js',
  '/katamares/data/days.json', '/katamares/data/med.json', '/occasions/style.css', '/occasions/app.js',
  '/occasions/data/occ-lite.json', '/occasions/data/occ-body-afrah.json',
  '/occasions/data/occ-body-eyad.json', '/occasions/data/occ-body-ganayez.json',
  '/occasions/data/occ-body-khidma.json', '/occasions/data/occ-body-other.json', '/chapter/',
  '/chapter/index.html', '/chapter/manifest.webmanifest', '/chapter/style.css', '/chapter/app.js',
  '/chapter/books-index.json', '/chapter/books.json', '/chapter/data/gen.361eb33435.json',
  '/bible-characters/style.css', '/bible-characters/app.js', '/bible-characters/men/',
  '/bible-characters/women/', '/bible-characters/data/men-lite.json',
  '/bible-characters/data/women-lite.json', '/bible-characters/data/portraits.json',
  '/bible-characters/data/charbooks.json', '/aerf2/data/sermons-lite.json', '/icons/t-men.webp',
  '/icons/t-women.webp', '/icons/t-occasions.webp', '/icons/t-chapter.webp', '/icons/t-taamolat.webp',
  '/aerf2/icons/t-occasions-aerf2.webp', '/aerf2/icons/t-studies-aerf.webp', '/fonts/plex400.woff2',
  '/fonts/plex700.woff2', '/bible-characters/data/k/men/p233aa1fc151b/c001.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c002.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c277.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c003.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c167.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c278.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c004.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c279.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c280.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c005.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c281.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c006.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c007.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c202.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c008.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c009.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c178.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c179.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c180.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c010.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c011.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c012.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c013.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c014.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c185.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c197.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c015.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c198.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c181.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c016.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c017.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c236.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c018.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c019.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c020.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c021.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c022.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c023.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c026.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c027.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c216.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c260.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c209.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c257.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c253.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c243.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c287.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c024.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c025.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c213.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c028.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c031.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c222.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c045.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c223.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c224.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c046.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c049.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c262.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c261.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c247.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c263.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c169.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c226.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c256.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c266.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c225.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c060.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c221.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c271.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c274.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c242.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c212.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c275.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c241.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c251.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c079.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c218.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c080.json',
  '/bible-characters/data/k/women/p83d7d14fa5e5/c081.json'];

function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

/* أي حاجة متخزنة في DATA أو SHELL — SHELL تبقى احتياطي حقيقي */
async function fromCaches(req) {
  for (const name of [DATA, SHELL]) {
    const c = await caches.open(name);
    const hit = (await c.match(req)) || (await c.match(req, { ignoreSearch: true }));
    if (hit) return hit;
  }
  return null;
}
async function trim(c) {
  try {
    const keys = await c.keys();
    if (keys.length > MAXENTRIES) for (const k of keys.slice(0, keys.length - MAXENTRIES + 40)) await c.delete(k);
  } catch (e) { }
}
/* جلب من الشبكة مع تحديث الكاش — بترجع null لو الشبكة وقعت */
async function fromNet(req) {
  try {
    const r = await fetch(req);
    if (r && r.ok) {
      const len = +(r.headers.get('content-length') || 0);
      if (!len || len < MAXCACHE) {
        try { const c = await caches.open(DATA); await c.put(req, r.clone()); await trim(c); } catch (err) { }
      }
    }
    return r;
  } catch (err) { return null; }
}
async function precache(list, waitMs) {
  const c = await caches.open(SHELL);
  await Promise.all(list.map(u => Promise.race([
    c.add(new Request(u, { cache: 'reload' })).catch(() => { }),
    delay(waitMs)
  ])));
}
async function fillMissing() {
  const c = await caches.open(SHELL);
  for (const u of FILES) {
    const hit = await c.match(u, { ignoreSearch: true });
    if (!hit) { try { await c.add(new Request(u, { cache: 'reload' })); } catch (e) { } }
  }
}

self.addEventListener('install', e => {
  e.waitUntil(precache(FILES, PRECACHE_WAIT).then(() => self.skipWaiting()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('aerf2-shell-') || k.startsWith('aerf2-data-')) && k !== SHELL && k !== DATA) await caches.delete(k);
    await self.clients.claim();
    fillMissing();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    if (req.destination === 'image') {
      e.respondWith((async () => {
        const c = await caches.open(IMGS);
        const hit = await c.match(req);
        if (hit) return hit;
        try { const r = await fetch(req); if (r) { try { await c.put(req, r.clone()); } catch (err) { } } return r; }
        catch (err) { return Response.error(); }
      })());
    }
    return;
  }
  if (url.pathname === SERMONS_REQ) {
    /* نسخة اعرف المخففة: ٣ عظات لكل يوم بدل الملف الكامل */
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(LITE_SERMONS);
      if (hit) return hit;
      return (await fromNet(req)) || Response.error();
    })());
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const key = url.origin + url.pathname;
      try {
        const r = await fetch(req);
        if (r && r.ok) { try { await c.put(key, r.clone()); } catch (err) { } return r; }
        return (await fromCaches(req)) || r;
      } catch (err) {
        return (await fromCaches(req)) || (await c.match(key, { ignoreSearch: true })) || (await c.match(location.origin + '/aerf2/index.html')) || (await c.match(location.origin + '/aerf2/')) || Response.error();
      }
    })());
    return;
  }
  if (req.destination === 'font' || req.destination === 'image') {
    e.respondWith((async () => {
      const hit = await fromCaches(req);
      if (hit) { fromNet(req); return hit; }
      return (await fromNet(req)) || Response.error();
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await fromCaches(req);
    if (hit) {
      const net = fromNet(req);
      const fresh = await Promise.race([net, delay(NETWAIT)]);
      return (fresh && fresh.ok) ? fresh : hit;
    }
    return (await fromNet(req)) || Response.error();
  })());
});
