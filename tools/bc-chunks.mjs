#!/usr/bin/env node
/* يولّد فهرس + أجزاء قسم «الكتاب المقدس» لتطبيق كل القديسين من bible-characters/index.html.
   التشغيل: node tools/bc-chunks.mjs [--per 45] [--src bible-characters/index.html] [--out saints] */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const PER = parseInt(arg('per', '45'), 10);
const SRC = arg('src', 'bible-characters/index.html');
const OUT = arg('out', 'saints');

const html = fs.readFileSync(SRC, 'utf8');
const start = html.indexOf('window.__DATA__ = ');
if (start < 0) { console.error('مفيش __DATA__ في ' + SRC); process.exit(1); }
const from = start + 'window.__DATA__ = '.length;
const to = html.indexOf(';</script>', from);
const DATA = JSON.parse(html.slice(from, to));


/* اشتقاق حقل الأسفار من مرجع الآية حين يكون الحقل فاضيًا (عيب بيانات في المصدر: ٢٠٢١ من ٢١٨٤ صفحة حقلها فاضي) */
const BOOK_ALIAS = { 'الأعمال': 'أعمال الرسل', 'المزمور': 'المزامير' };
const BOOK_ORDER = ['التكوين','الخروج','اللاويين','العدد','التثنية','يشوع','القضاة','راعوث','صموئيل الأول','صموئيل الثاني','الملوك الأول','الملوك الثاني','أخبار الأيام الأول','أخبار الأيام الثاني','عزرا','نحميا','أستير','طوبيا','يهوديت','المكابيين الأول','المكابيين الثاني','أيوب','المزامير','الأمثال','الجامعة','نشيد الأنشاد','الحكمة','يشوع بن سيراخ','إشعياء','إرميا','مراثي إرميا','باروك','حزقيال','دانيال','هوشع','يوئيل','عاموس','عوبديا','يونان','ميخا','ناحوم','حبقوق','صفنيا','حجي','زكريا','ملاخي','متى','مرقس','لوقا','يوحنا','أعمال الرسل','رومية','كورنثوس الأولى','كورنثوس الثانية','غلاطية','أفسس','فيلبي','كولوسي','تسالونيكي الأولى','تسالونيكي الثانية','تيموثاوس الأولى','تيموثاوس الثانية','تيطس','فليمون','العبرانيين','يعقوب','بطرس الأولى','بطرس الثانية','يوحنا الأولى','يوحنا الثانية','يوحنا الثالثة','يهوذا','الرؤيا'];
const AB = {'تك':'التكوين','خر':'الخروج','لا':'اللاويين','عد':'العدد','تث':'التثنية','يش':'يشوع','قض':'القضاة','را':'راعوث','1 صم':'صموئيل الأول','2 صم':'صموئيل الثاني','1 مل':'الملوك الأول','2 مل':'الملوك الثاني','1 أخ':'أخبار الأيام الأول','2 أخ':'أخبار الأيام الثاني','عز':'عزرا','نح':'نحميا','أس':'أستير','طو':'طوبيا','يهو':'يهوديت','1 مك':'المكابيين الأول','2 مك':'المكابيين الثاني','أي':'أيوب','مز':'المزامير','أم':'الأمثال','جا':'الجامعة','نش':'نشيد الأنشاد','حك':'الحكمة','سي':'يشوع بن سيراخ','إش':'إشعياء','إر':'إرميا','مرا':'مراثي إرميا','با':'باروك','حز':'حزقيال','دا':'دانيال','هو':'هوشع','يؤ':'يوئيل','عا':'عاموس','عو':'عوبديا','يون':'يونان','مي':'ميخا','نا':'ناحوم','حب':'حبقوق','صف':'صفنيا','حج':'حجي','زك':'زكريا','ملا':'ملاخي','مت':'متى','مر':'مرقس','لو':'لوقا','يو':'يوحنا','أع':'أعمال الرسل','رو':'رومية','1 كو':'كورنثوس الأولى','2 كو':'كورنثوس الثانية','غل':'غلاطية','أف':'أفسس','في':'فيلبي','كو':'كولوسي','1 تس':'تسالونيكي الأولى','2 تس':'تسالونيكي الثانية','1 تي':'تيموثاوس الأولى','2 تي':'تيموثاوس الثانية','تي':'تيطس','فل':'فليمون','عب':'العبرانيين','يع':'يعقوب','1 بط':'بطرس الأولى','2 بط':'بطرس الثانية','1 يو':'يوحنا الأولى','2 يو':'يوحنا الثانية','3 يو':'يوحنا الثالثة','يه':'يهوذا','رؤ':'الرؤيا'};

/* ربط الأسفار بأصحابها حين لا يذكرها مرجع آية (قرار أبونا ٢٣/١٢): الكاتب الحقيقي للسفر */
const AUTHOR_BOOKS = {
  solomon:  ['الجامعة', 'نشيد الأنشاد', 'الحكمة'],
  jeremiah: ['مراثي إرميا'],
  paul:     ['أفسس', 'تسالونيكي الأولى', 'تسالونيكي الثانية'],
  john_q2:  ['يوحنا الثانية']
};
function refBook(ref){ const m = String(ref||'').match(/^\s*(\d\s*[\u0621-\u064A]+|[\u0621-\u064A]+)/); return m ? m[1].trim() : ''; }
function booksOf(p){
  const own = String(p.books||'').split('·').map(x=>x.trim()).filter(Boolean);
  const got = new Set(own);
  for (const v of (p.verses||[])) { const b = AB[refBook(v[0])]; if (b) got.add(b); }
  for (const b of (AUTHOR_BOOKS[p.__k]||[])) got.add(b);
  /* احتياطي أخير: اسم السفر مذكور في سطر التصنيف بعد «·» */
  if (!got.size) { const tail = String(p.kick||'').split('·').pop().trim(); if (tail && Object.values(AB).includes(tail)) got.add(tail); }
  return [...new Set([...got].map(b => BOOK_ALIAS[b] || b))];
}

const keys = DATA.keys || Object.keys(DATA.pages);
const pages = DATA.pages;
const chunks = Math.ceil(keys.length / PER);

const index = {
  build: (html.match(/app-build" content="([^"]*)"/) || [, ''])[1],
  per: PER,
  chunks,
  count: keys.length,
  keys,
  books: BOOK_ORDER,
  meta: { head: DATA.head, orn: DATA.orn, books_n: DATA.books_n, kico: DATA.kico, clock: DATA.clock, list: DATA.list, featured: DATA.featured },
  items: keys.map((k, i) => {
    const p = pages[k];
    return { k, n: p.name, k2: p.kick || '', e: p.epi || '', g: p.g || '', c: Math.floor(i / PER) + 1, b: booksOf(Object.assign({__k:k}, p)).map(x => BOOK_ORDER.indexOf(x)).filter(x => x >= 0) };
  })
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'bc-index.json'), JSON.stringify(index));
for (let c = 1; c <= chunks; c++) {
  const slice = keys.slice((c - 1) * PER, c * PER);
  const part = {};
  for (const k of slice) { const pg = Object.assign({}, pages[k]); pg.__k = k; const bb = booksOf(pg); if (!String(pg.books||'').trim() && bb.length) pg.books = bb.join(' · '); part[k] = pg; }
  const name = 'bc-c' + String(c).padStart(2, '0') + '.json';
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(part));
}
const sizes = fs.readdirSync(OUT).filter(f => /^bc-c\d+\.json$/.test(f)).map(f => fs.statSync(path.join(OUT, f)).size);
console.log(JSON.stringify({
  pages: keys.length, chunks, per: PER,
  index_bytes: fs.statSync(path.join(OUT, 'bc-index.json')).size,
  largest_chunk: Math.max(...sizes), smallest_chunk: Math.min(...sizes), total_chunks_bytes: sizes.reduce((a, b) => a + b, 0)
}));
