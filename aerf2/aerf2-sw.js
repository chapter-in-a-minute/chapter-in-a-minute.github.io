'use strict';
const BUILD = 'aerf2-21';
const SHELL = 'aerf2-shell-' + BUILD;
const DATA = 'aerf2-data-' + BUILD;
const IMGS = 'aerf2-img';
const LITE_SERMONS = location.origin + '/aerf2/data/sermons-lite.json';
const SERMONS_REQ = '/katamares/data/sermons.json';
const MAXCACHE = 6000000;
const MAXENTRIES = 400;
const NETWAIT = 2000;
const PRECACHE_WAIT = 8000;
const CORE = [
  '/aerf2/',
  '/aerf2/index.html',
  '/aerf2/app.webmanifest',
  '/aerf2/daily/',
  '/aerf2/occasions/',
  '/aerf2/bible/',
  '/aerf2/characters/men/',
  '/aerf2/characters/women/',
  '/entry.css',
  '/katamares/style.css',
  '/katamares/app.js',
  '/katamares/coptic.js',
  '/katamares/seasons.js',
  '/occasions/style.css',
  '/occasions/app.js',
  '/chapter/',
  '/chapter/index.html',
  '/chapter/style.css',
  '/chapter/app.js',
  '/chapter/books-index.json',
  '/chapter/books.json',
  '/bible-characters/style.css',
  '/bible-characters/app.js',
  '/bible-characters/men/',
  '/bible-characters/women/',
  '/aerf/20-aerf-icon-192.png',
  '/aerf/22-aerf-icon-180.png',
  '/icons/t-men.webp',
  '/icons/t-women.webp',
  '/icons/t-occasions.webp',
  '/icons/t-chapter.webp',
  '/icons/t-taamolat.webp',
  '/aerf2/icons/t-occasions-aerf2.webp',
  '/aerf2/icons/t-studies-aerf.webp',
  '/fonts/plex400.woff2',
  '/fonts/plex700.woff2'];

const BULK = [
  '/aerf/21-aerf-icon-512.png',
  '/aerf/23-aerf-icon-maskable-512.png',
  '/katamares/data/days.json',
  '/katamares/data/med.json',
  '/occasions/data/occ-lite.json',
  '/occasions/data/occ-body-afrah.json',
  '/occasions/data/occ-body-eyad.json',
  '/occasions/data/occ-body-ganayez.json',
  '/occasions/data/occ-body-khidma.json',
  '/occasions/data/occ-body-other.json',
  '/chapter/manifest.webmanifest',
  '/chapter/data/gen.361eb33435.json',
  '/bible-characters/data/men-lite.json',
  '/bible-characters/data/women-lite.json',
  '/bible-characters/data/portraits.json',
  '/bible-characters/data/charbooks.json',
  '/aerf2/data/sermons-lite.json',
  '/bible-characters/data/k/men/p233aa1fc151b/c001.json',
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
  '/bible-characters/data/k/women/p83d7d14fa5e5/c081.json',
  '/katamares/fonts/amiri400.woff2',
  '/katamares/fonts/amiri700.woff2',
  '/katamares/fonts/kufi.woff',
  '/katamares/fonts/naskh.woff',
  '/katamares/fonts/ruqaa400.woff2',
  '/katamares/fonts/ruqaa700.woff2',
  '/occasions/fonts/arefruqaa-arabic-700.woff2',
  '/occasions/fonts/cairo-arabic-700.woff2',
  '/occasions/fonts/elmessiri.woff2',
  '/chapter/fonts/arefruqaa-arabic-700.woff2',
  '/chapter/fonts/arefruqaa-latin-700.woff2',
  '/chapter/fonts/cairo-arabic-700.woff2',
  '/chapter/fonts/cairo-latin-700.woff2',
  '/chapter/fonts/noto-greek-700.woff2',
  '/chapter/fonts/noto-hebrew-700.woff2',
  '/chapter/fonts/naskh.woff2',
  '/bible-characters/fonts/markazi.woff2',
  '/chapter/icons/favicon-48.png',
  '/chapter/icons/apple-touch-icon.png',
  '/chapter/icons/icon-192.png',
  '/chapter/icons/icon-maskable-192.png',
  '/chapter/icons/hero.jpg',
  '/chapter/data/c/05a7ea3e96/ch.json',
  '/chapter/data/c/06acd109c2/ch.json',
  '/chapter/data/c/08c80b330a/ch.json',
  '/chapter/data/c/10519808ff/ch.json',
  '/chapter/data/c/11a19f47fe/ch.json',
  '/chapter/data/c/19317aca06/ch.json',
  '/chapter/data/c/1bb501e701/ch.json',
  '/chapter/data/c/1ce4eb306b/ch.json',
  '/chapter/data/c/1dc4e08372/ch.json',
  '/chapter/data/c/211695e1b6/ch.json',
  '/chapter/data/c/26c60bb709/ch.json',
  '/chapter/data/c/283bac45a4/ch.json',
  '/chapter/data/c/2974d2a72f/ch.json',
  '/chapter/data/c/2a1ef2b6e3/ch.json',
  '/chapter/data/c/2bcfc30650/ch.json',
  '/chapter/data/c/33cf2a6aa5/ch.json',
  '/chapter/data/c/361eb33435/ch.json',
  '/chapter/data/c/3b8f73079f/ch.json',
  '/chapter/data/c/41bfcddec0/ch.json',
  '/chapter/data/c/49a23e7e10/ch.json',
  '/chapter/data/c/49f9ccb256/ch.json',
  '/chapter/data/c/55e80067dc/ch.json',
  '/chapter/data/c/5923873a38/ch.json',
  '/chapter/data/c/59b707cf25/ch.json',
  '/chapter/data/c/5d7092519c/ch.json',
  '/chapter/data/c/602707933c/ch.json',
  '/chapter/data/c/6409031c9b/ch.json',
  '/chapter/data/c/647ea0cfea/ch.json',
  '/chapter/data/c/65cde82053/ch.json',
  '/chapter/data/c/6784642b4a/ch.json',
  '/chapter/data/c/679e8d79d0/ch.json',
  '/chapter/data/c/70d4fa6e4a/ch.json',
  '/chapter/data/c/75ee3d9f98/ch.json',
  '/chapter/data/c/78a2adb9ec/ch.json',
  '/chapter/data/c/7956e804de/ch.json',
  '/chapter/data/c/7d8878e5d9/ch.json',
  '/chapter/data/c/88fadc8aa2/ch.json',
  '/chapter/data/c/90db29b5eb/ch.json',
  '/chapter/data/c/988c29e88c/ch.json',
  '/chapter/data/c/9ac4056c59/ch.json',
  '/chapter/data/c/a1046da7aa/ch.json',
  '/chapter/data/c/a256fd2b69/ch.json',
  '/chapter/data/c/a32be04fe5/ch.json',
  '/chapter/data/c/a3d9c534eb/ch.json',
  '/chapter/data/c/ae6b2259a3/ch.json',
  '/chapter/data/c/b26e8ce737/ch.json',
  '/chapter/data/c/b392eae291/ch.json',
  '/chapter/data/c/b50482f59b/ch.json',
  '/chapter/data/c/b67af396a6/ch.json',
  '/chapter/data/c/b90ad08401/ch.json',
  '/chapter/data/c/b9341f06b9/ch.json',
  '/chapter/data/c/bdfd6ca89d/ch.json',
  '/chapter/data/c/beed020150/ch.json',
  '/chapter/data/c/bfe54209ed/ch.json',
  '/chapter/data/c/c4410c211c/ch.json',
  '/chapter/data/c/c87ea7b6de/ch.json',
  '/chapter/data/c/cb421fd853/ch.json',
  '/chapter/data/c/cdd220048e/ch.json',
  '/chapter/data/c/cf05a5e4da/ch.json',
  '/chapter/data/c/d710ee4f40/ch.json',
  '/chapter/data/c/d776f9c00c/ch.json',
  '/chapter/data/c/d891b0a572/ch.json',
  '/chapter/data/c/dd5eca4393/ch.json',
  '/chapter/data/c/e48bc2074b/ch.json',
  '/chapter/data/c/e4bb0777bf/ch.json',
  '/chapter/data/c/e5851d7701/ch.json',
  '/chapter/data/c/e5a01d5391/ch.json',
  '/chapter/data/c/e64c2dfb6c/ch.json',
  '/chapter/data/c/e8b5d878ff/ch.json',
  '/chapter/data/c/ed07d4c2b8/ch.json',
  '/chapter/data/c/efe31f49b1/ch.json',
  '/chapter/data/c/f0e077d29a/ch.json',
  '/chapter/data/c/f11a76ecc2/ch.json',
  '/chapter/data/c/f186769fb5/ch.json',
  '/chapter/data/c/f46a1bb3a0/ch.json'];


const EXTRA = [
  '/chapter/data/c/05a7ea3e96/1.json',
  '/chapter/data/c/06acd109c2/1.json',
  '/chapter/data/c/08c80b330a/1.json',
  '/chapter/data/c/10519808ff/1.json',
  '/chapter/data/c/11a19f47fe/1.json',
  '/chapter/data/c/19317aca06/1.json',
  '/chapter/data/c/1bb501e701/1.json',
  '/chapter/data/c/1ce4eb306b/1.json',
  '/chapter/data/c/1dc4e08372/1.json',
  '/chapter/data/c/211695e1b6/1.json',
  '/chapter/data/c/26c60bb709/1.json',
  '/chapter/data/c/283bac45a4/1.json',
  '/chapter/data/c/2974d2a72f/1.json',
  '/chapter/data/c/2a1ef2b6e3/1.json',
  '/chapter/data/c/2bcfc30650/1.json',
  '/chapter/data/c/33cf2a6aa5/1.json',
  '/chapter/data/c/361eb33435/1.json',
  '/chapter/data/c/3b8f73079f/1.json',
  '/chapter/data/c/41bfcddec0/1.json',
  '/chapter/data/c/49a23e7e10/1.json',
  '/chapter/data/c/49f9ccb256/1.json',
  '/chapter/data/c/55e80067dc/1.json',
  '/chapter/data/c/5923873a38/1.json',
  '/chapter/data/c/59b707cf25/1.json',
  '/chapter/data/c/5d7092519c/1.json',
  '/chapter/data/c/602707933c/1.json',
  '/chapter/data/c/6409031c9b/1.json',
  '/chapter/data/c/647ea0cfea/1.json',
  '/chapter/data/c/65cde82053/1.json',
  '/chapter/data/c/6784642b4a/1.json',
  '/chapter/data/c/679e8d79d0/1.json',
  '/chapter/data/c/70d4fa6e4a/1.json',
  '/chapter/data/c/75ee3d9f98/1.json',
  '/chapter/data/c/78a2adb9ec/1.json',
  '/chapter/data/c/7956e804de/1.json',
  '/chapter/data/c/7d8878e5d9/1.json',
  '/chapter/data/c/88fadc8aa2/1.json',
  '/chapter/data/c/90db29b5eb/1.json',
  '/chapter/data/c/988c29e88c/1.json',
  '/chapter/data/c/9ac4056c59/1.json',
  '/chapter/data/c/a1046da7aa/1.json',
  '/chapter/data/c/a256fd2b69/1.json',
  '/chapter/data/c/a32be04fe5/1.json',
  '/chapter/data/c/a3d9c534eb/1.json',
  '/chapter/data/c/ae6b2259a3/1.json',
  '/chapter/data/c/b26e8ce737/1.json',
  '/chapter/data/c/b392eae291/1.json',
  '/chapter/data/c/b50482f59b/1.json',
  '/chapter/data/c/b67af396a6/1.json',
  '/chapter/data/c/b90ad08401/1.json',
  '/chapter/data/c/b9341f06b9/1.json',
  '/chapter/data/c/bdfd6ca89d/1.json',
  '/chapter/data/c/beed020150/1.json',
  '/chapter/data/c/bfe54209ed/1.json',
  '/chapter/data/c/c4410c211c/1.json',
  '/chapter/data/c/c87ea7b6de/1.json',
  '/chapter/data/c/cb421fd853/1.json',
  '/chapter/data/c/cdd220048e/1.json',
  '/chapter/data/c/cf05a5e4da/1.json',
  '/chapter/data/c/d710ee4f40/1.json',
  '/chapter/data/c/d776f9c00c/1.json',
  '/chapter/data/c/d891b0a572/1.json',
  '/chapter/data/c/dd5eca4393/1.json',
  '/chapter/data/c/e48bc2074b/1.json',
  '/chapter/data/c/e4bb0777bf/1.json',
  '/chapter/data/c/e5851d7701/1.json',
  '/chapter/data/c/e5a01d5391/1.json',
  '/chapter/data/c/e64c2dfb6c/1.json',
  '/chapter/data/c/e8b5d878ff/1.json',
  '/chapter/data/c/ed07d4c2b8/1.json',
  '/chapter/data/c/efe31f49b1/1.json',
  '/chapter/data/c/f0e077d29a/1.json',
  '/chapter/data/c/f11a76ecc2/1.json',
  '/chapter/data/c/f186769fb5/1.json',
  '/chapter/data/c/f46a1bb3a0/1.json'];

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

async function fillOne(c, u) {
  try { const hit = await c.match(u, { ignoreSearch: true }); if (hit) return; } catch (e) { }
  try { const r = await fetch(new Request(u, { cache: 'reload' })); if (r && r.ok) await c.put(u, r.clone()); } catch (e) { }
}
/* تعبئة تدريجية بعد التفعيل: ما لا يتّسع له التثبيت يُجلب في الخلفية */
async function fillAll(list, conc) {
  const c = await caches.open(SHELL);
  let i = 0;
  const worker = async () => { while (i < list.length) { const u = list[i++]; await fillOne(c, u); } };
  await Promise.all(Array.from({ length: conc }, worker));
}
self.addEventListener('install', e => {
  e.waitUntil((async () => { try { await precache(CORE, PRECACHE_WAIT); } catch (err) { } await self.skipWaiting(); })());
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('aerf2-shell-') || k.startsWith('aerf2-data-')) && k !== SHELL && k !== DATA) await caches.delete(k);
    await self.clients.claim();
    await Promise.all([fillAll(BULK, 6), fillAll(EXTRA, 6)]);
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
