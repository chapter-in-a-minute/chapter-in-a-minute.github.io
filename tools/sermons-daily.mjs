#!/usr/bin/env node
/* sermons-daily.mjs — يحدّث عظات القناة المرتبطة بالإصحاح في chapter/sermons.json
   الاستخدام:
     node tools/sermons-daily.mjs --dir .            # يحدّث sermons.json ويطبع ملخص JSON
     node tools/sermons-daily.mjs --dir . --dry      # يقرأ ويطبع بس، من غير كتابة
   القواعد:
   - مفيش إضافة إلا لو العنوان ذكر السفر والإصحاح صراحة.
   - مفيش حذف ولا تعديل لأي لينك قديم.
   - اللي فيه سفر وعنوان إصحاح مش مقروء → قايمة pending («مش مربوطة») مش تخمين.
   - العظات اللي مش عن إصحاح (مناسبات، تذكارات...) بتتساب بره خالص. */
import fs from 'node:fs';
import path from 'node:path';

const CHANNEL_ID = 'UC_NGvoPWYb4u8O0X2rctTNQ';
const HANDLE = 'frtawadrous';
const args = process.argv.slice(2);
const dirIdx = args.indexOf('--dir');
const ROOT = dirIdx >= 0 ? args[dirIdx + 1] : '.';
const DRY = args.includes('--dry');
const CH = path.join(ROOT, 'chapter');
const SERMONS = path.join(CH, 'sermons.json');
const BOOKS = path.join(CH, 'books.json');

/* ---------- ١) قراءة القناة ---------- */
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36';

async function fromRss() {
  const r = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=' + CHANNEL_ID, { headers: { 'user-agent': UA, 'accept-language': 'ar' } });
  if (!r.ok) throw new Error('rss http ' + r.status);
  const x = await r.text();
  const out = [];
  const re = /<entry>([\s\S]*?)<\/entry>/g;
  let m;
  while ((m = re.exec(x))) {
    const e = m[1];
    const id = (e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const t = (e.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
    if (id) out.push({ id, title: unxml(t), duration: '' });
  }
  if (!out.length) throw new Error('rss empty');
  return out;
}

function unxml(s) {
  return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}


/* الصفحة بتيجي بشكلين: <script id="yt-initial-data">JSON</script> أو var ytInitialData = {...}; */
function extractInit(h) {
  const m = h.match(/<script id="yt-initial-data"[^>]*>([\s\S]*?)<\/script>/);
  if (m) return m[1];
  const i = h.indexOf('ytInitialData = ');
  if (i < 0) throw new Error('no ytInitialData');
  const start = h.indexOf('{', i);
  let depth = 0, inStr = false, esc = false;
  for (let j = start; j < h.length; j++) {
    const c = h[j];
    if (inStr) {
      if (esc) esc = false;
      else if (c === '\\') esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return h.slice(start, j + 1); }
  }
  throw new Error('bad ytInitialData');
}

async function fromChannelPage() {
  const url = 'https://www.youtube.com/@' + HANDLE + '/videos?hl=ar&gl=EG';
  const r = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'ar-EG,ar;q=0.9' } });
  if (!r.ok) throw new Error('page http ' + r.status);
  const h = await r.text();
  const d = JSON.parse(extractInit(h));
  const out = [];
  const walk = (o) => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    if (o.lockupViewModel) {
      const l = o.lockupViewModel;
      const id = l.contentId;
      const acc = [];
      const grab = (x) => {
        if (Array.isArray(x)) { x.forEach(grab); return; }
        if (!x || typeof x !== 'object') return;
        for (const [k, v] of Object.entries(x)) {
          if ((k === 'content' || k === 'text') && typeof v === 'string') acc.push(v);
          else grab(v);
        }
      };
      grab(l);
      const dur = (acc.find(s => /^\d{1,2}:\d{2}(:\d{2})?$/.test(s)) || '');
      /* العنوان أطول نص مش رقم ومش اسم القناة */
      const cands = acc.filter(s => s.length > 8 && !/^\d{1,2}:\d{2}/.test(s) && s !== 'Fr Tawadrous Wesa');
      const title = cands[0] || '';
      if (id && title) out.push({ id, title, duration: dur });
    }
    for (const v of Object.values(o)) walk(v);
  };
  walk(d);
  if (!out.length) throw new Error('page empty');
  return out;
}

/* ---------- ٢) قراءة العنوان: سفر + إصحاح ---------- */
const AR_D = '٠١٢٣٤٥٦٧٨٩', FA_D = '۰۱۲۳۴۵۶۷۸۹';
function norm(s) {
  return String(s)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[٠-٩]/g, c => String(AR_D.indexOf(c)))
    .replace(/[۰-۹]/g, c => String(FA_D.indexOf(c)))
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[«»"'’‘]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* أسماء/ألقاب كل سفر زي ما بتظهر في عناوين القناة — الأطول الأول */
const ALIASES = {
  gen: ['تكوين'], exo: ['خروج'], lev: ['لاويين'], num: ['عدد'], de: ['تثنيه'],
  jo: ['يشوع'], jdg: ['قضاه'], rut: ['راعوث'], sa1: ['صموئيل الاول', 'صموئيل الاولي'], sa2: ['صموئيل الثاني'],
  ki1: ['ملوك الاول'], ki2: ['ملوك الثاني'], chr1: ['اخبار الايام الاول'], chr2: ['اخبار الايام الثاني'],
  ezr: ['عزرا'], neh: ['نحميا'], tob: ['طوبيا'], jdt: ['يهوديت'], est: ['استير'], job: ['ايوب'],
  psa: ['مزامير', 'مزمور'], pro: ['امثال'], ecc: ['جامعه'], sng: ['نشيد الاناشيد'],
  wisdom: ['الحكمه'], sir: ['يشوع بن سيراخ'], isa: ['اشعياء'], jer: ['ارميا'], lam: ['مراثي ارميا'],
  bar: ['باروخ'], ezk: ['حزقيال'], dan: ['دانيال'], hos: ['هوشع'], jol: ['يوئيل'], amo: ['عاموس'],
  oba: ['عوبديا'], jon: ['يونان'], mic: ['ميخا'], nah: ['ناحوم'], hab: ['حبقوق'], zep: ['صفنيا'],
  hag: ['حجاي'], zec: ['زكريا'], mal: ['ملاخي'], mac1: ['مكابيين الاول'], mac2: ['مكابيين الثاني'],
  mat: ['متي'], mar: ['مرقس'], luk: ['لوقا'], joh: ['يوحنا'], act: ['اعمال الرسل', 'اعمال'],
  rom: ['روميه'], co1: ['كورنثوس الاولي'], co2: ['كورنثوس الثانيه'], gal: ['غلاطيه'], eph: ['افسس'],
  php: ['فيلبي'], col: ['كولوسي'], th1: ['تسالونيكي الاولي'], th2: ['تسالونيكي الثانيه'],
  ti1: ['تيموثاوس الاولي'], ti2: ['تيموثاوس الثانيه'], tit: ['تيطس'], phm: ['فليمون'],
  heb: ['العبرانيين'], jas: ['يعقوب'], pe1: ['بطرس الاولي'], pe2: ['بطرس الثانيه'],
  jn1: ['يوحنا الاولي'], jn2: ['يوحنا الثانيه'], jn3: ['يوحنا الثالثه'], jud: ['يهوذا'], rev: ['رؤيا', 'رويا']
};
/* الرسائل: لازم كلمة «رساله» أو رقم — عشان «يوحنا» الإنجيل ما يخطفش «رسالة يوحنا» */
const EPISTLE = { rom:1, co1:1, co2:1, gal:1, eph:1, php:1, col:1, th1:1, th2:1, ti1:1, ti2:1, tit:1, phm:1, heb:1, jas:1, pe1:1, pe2:1, jn1:1, jn2:1, jn3:1, jud:1 };

function findBook(t) {
  let best = null;
  for (const [id, list] of Object.entries(ALIASES)) {
    for (const a of list) {
      const i = t.indexOf(a);
      if (i < 0) continue;
      if (EPISTLE[id] && !/رسال/.test(t)) continue;
      if (id === 'joh' && /رسال/.test(t)) continue;
      if (!best || a.length > best.alias.length) best = { id, alias: a, at: i };
    }
  }
  return best;
}

function findChapter(t, book, maxCh) {
  const nums = [];
  const re = /\d{1,3}/g;
  let m;
  while ((m = re.exec(t))) nums.push({ v: +m[0], at: m.index });
  const near = (kw) => {
    const k = t.indexOf(kw);
    if (k < 0) return null;
    const tail = t.slice(k, k + 40);
    const mm = tail.match(/(\d{1,3})/);
    return mm ? +mm[1] : null;
  };
  let n = near('الاصحاح') ?? near('اصحاح') ?? near('صحاح') ?? near('الفصل');
  if (n == null && book.alias === 'مزمور') n = near('مزمور');
  if (n == null) {
    const ok = nums.filter(x => x.v >= 1 && x.v <= maxCh);
    if (ok.length === 1) n = ok[0].v;
    else if (ok.length > 1) {
      /* رقم الإصحاح عادةً أول رقم بعد اسم السفر */
      const after = ok.filter(x => x.at > book.at);
      if (after.length === 1) n = after[0].v;
      else return { n: null, why: 'أرقام كتير في العنوان' };
    }
  }
  if (n == null) return { n: null, why: 'مفيش رقم إصحاح' };
  if (n < 1 || n > maxCh) return { n: null, why: 'رقم بره عدد إصحاحات السفر (' + n + ')' };
  return { n, why: '' };
}

/* ---------- ٣) الدمج ---------- */
const booksJson = JSON.parse(fs.readFileSync(BOOKS, 'utf8'));
const chCount = {}, bookName = {};
for (const b of booksJson.books) { chCount[b.id] = b.ch.length; bookName[b.id] = b.name; }

const serm = JSON.parse(fs.readFileSync(SERMONS, 'utf8'));
serm.books = serm.books || {};
if (!Array.isArray(serm.pending)) serm.pending = [];

const have = new Set();
for (const byCh of Object.values(serm.books)) for (const list of Object.values(byCh)) for (const v of list) have.add(v.i);
const pendIds = new Set(serm.pending.map(p => p.i));

let videos = [];
let source = 'rss';
try { videos = await fromRss(); } catch (e) { source = 'page'; videos = await fromChannelPage(); }

const added = [], pending = [], ignored = [];
for (const v of videos) {
  if (have.has(v.id)) continue;
  const t = norm(v.title);
  const book = findBook(t);
  if (!book) { ignored.push({ i: v.id, t: v.title, why: 'مش عظة إصحاح (مفيش سفر في العنوان)' }); continue; }
  const r = findChapter(t, book, chCount[book.id] || 200);
  if (!r.n) {
    if (!pendIds.has(v.id)) { serm.pending.push({ i: v.id, t: v.title, book: book.id, why: r.why, seen: new Date().toISOString().slice(0, 10) }); }
    pending.push({ i: v.id, t: v.title, why: r.why });
    continue;
  }
  serm.books[book.id] = serm.books[book.id] || {};
  serm.books[book.id][r.n] = serm.books[book.id][r.n] || [];
  serm.books[book.id][r.n].push({ t: v.title.trim(), i: v.id, d: v.duration || '' });
  have.add(v.id);
  added.push({ book: book.id, bookName: bookName[book.id], ch: r.n, i: v.id, t: v.title.trim() });
}

const changed = added.length > 0 || pending.length > 0;
if (changed && !DRY) fs.writeFileSync(SERMONS, JSON.stringify(serm));

/* ---------- ٤) صور الحلقات (thumbnails) ----------
   أبونا طلب صورة الحلقة نفسها مصغّرة بدل لوجو يوتيوب، وبتتخزّن مع التطبيق عشان تشتغل أوفلاين.
   بننزّل اللي ناقص بس، وبنكتب الملف بعد ما نتأكد إنه صورة JPEG سليمة. */
async function ensureThumb(dir, id) {
  const p = path.join(dir, id + '.jpg');
  try { if (fs.statSync(p).size > 1000) return 'exists'; } catch (e) { }
  for (const name of ['mqdefault', 'default']) {
    try {
      const r = await fetch('https://img.youtube.com/vi/' + encodeURIComponent(id) + '/' + name + '.jpg', { headers: { 'user-agent': UA } });
      if (!r.ok) continue;
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 1000 || b[0] !== 0xFF || b[1] !== 0xD8) continue;
      if (!DRY) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(p, b); }
      return 'new';
    } catch (e) { }
  }
  return 'failed';
}

const thumbStats = {};
async function ensureAllThumbs(label, dir, ids) {
  const st = { dir: path.relative(ROOT, dir), total: ids.length, new: 0, exists: 0, failed: [] };
  for (const id of ids) {
    const r = await ensureThumb(dir, id);
    if (r === 'new') st.new++;
    else if (r === 'exists') st.exists++;
    else st.failed.push(id);
  }
  thumbStats[label] = st;
}

{
  const ids = new Set();
  for (const byCh of Object.values(serm.books)) for (const list of Object.values(byCh)) for (const v of list) if (v.i) ids.add(v.i);
  await ensureAllThumbs('chapter', path.join(CH, 'thumbs'), [...ids]);
}
{
  const occPath = path.join(ROOT, 'occasions', 'data', 'occ-sermons.json');
  if (fs.existsSync(occPath)) {
    const occ = JSON.parse(fs.readFileSync(occPath, 'utf8'));
    const ids = new Set();
    for (const list of Object.values(occ.map || {})) for (const v of list) if (v.i) ids.add(v.i);
    await ensureAllThumbs('occasions', path.join(ROOT, 'occasions', 'thumbs'), [...ids]);
  }
}

console.log(JSON.stringify({ source, scanned: videos.length, added, pending, ignored: ignored.slice(0, 5), changed, thumbs: thumbStats }, null, 1));
