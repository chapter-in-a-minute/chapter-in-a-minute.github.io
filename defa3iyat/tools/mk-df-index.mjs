#!/usr/bin/env node
/* mk-df-index.mjs — يولّد فهرس البحث ومانيفست البناء لتطبيق «الدفاعيات» من الداتا.
   الاستخدام: node defa3iyat/tools/mk-df-index.mjs [stamp]
   القواعد:
   (١) ٣١ ديسمبر ٢٠٢٦: كل بند في data/b/*.json أو data/add1.json لازم يكون له صف في data/search.json،
       وإلا البند مش هيظهر في «بحث في الشبهات». السكربت **يضيف الناقص فقط** ولا يلمس أي صف موجود.
   (٢) ١ يناير ٢٠٢٧ (قرار: مفيش رقم في الواجهة مكتوب بالإيد): كل أرقام الواجهة بتتحسب هنا من الداتا
       وتتكتب في data/build.json، والتطبيق بيقراها وقت التشغيل:
         items_total   = بنود المحاور (ملفات data/axis/*.json + بنود المحاور في add1.json)
         chapters_total= كل البنود ناقص بنود المحاور (الباقي مربوط بإصحاح)
         items_all     = كل البنود المتفرّدة
         objection_total = بنود فيها شبهة وليست درس عقيدة
         sproul_total  = اقتباسات قسم R.C. Sproul
         verses_total  = مدخلات data/verses.json
   يرجّع كود 1 لو لسه فيه بند ناقص من الفهرس أو معرّف مكرر أو رقم مش مطابق. */
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const HERE = path.dirname(url.fileURLToPath(import.meta.url));
const DATA = path.join(HERE, '..', 'data');
const rd = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const wr = (p, o) => fs.writeFileSync(p, JSON.stringify(o), 'utf8');

const stampArg = process.argv[2] || (fs.existsSync(path.join(DATA, 'app-build'))
  ? fs.readFileSync(path.join(DATA, 'app-build'), 'utf8').trim() : '');
if (!stampArg) { console.error('مفيش استامب: مرّر الاستامب كوسيط أو اكتبه في data/app-build'); process.exit(2); }

const books = rd(path.join(DATA, 'books.json'));
const bookName = new Map(books.map((b) => [b.id, b.name]));
const bookIds = new Set(books.map((b) => b.id));
const axes = rd(path.join(DATA, 'axes.json')).axes || [];
const axisIdByTitle = new Map(axes.map((a) => [a.title, a.id]));
const add1 = rd(path.join(DATA, 'add1.json'));

/* مفاتيح أسفار قديمة في add1.json بصيغة تانية عن books.json — بنقراها بالاسم الصح
   بدل ما نرمي البند. أي مفتاح مش معروف بيتسجل في strayKeys ويتقال في التقرير. */
const ALIAS = { ro: 'rom', '1co': 'co1', '2co': 'co2', '1th': 'th1', '2th': 'th2', '1ti': 'ti1',
  '2ti': 'ti2', '1pe': 'pe1', '2pe': 'pe2', '1jn': 'jn1', '2jn': 'jn2', '3jn': 'jn3',
  jos: 'jo', deu: 'de', '1sa': 'sa1', '2sa': 'sa2', '1ki': 'ki1', '2ki': 'ki2', mark: 'mar' };
const canon = (k) => (bookIds.has(k) ? k : (ALIAS[k] || ''));

/* ١) البنود من كل ملفات الأسفار */
const items = new Map(); const dup = [];
for (const f of fs.readdirSync(path.join(DATA, 'b')).filter((n) => n.endsWith('.json')).sort()) {
  const j = rd(path.join(DATA, 'b', f));
  for (const [id, it] of Object.entries(j.items || {})) {
    if (items.has(id)) dup.push(id);
    items.set(id, { it, book: j.id });
  }
}

/* ٢) بنود add1.json (نفس ترتيب الدمج اللي التطبيق بيعمله: add1 فوق ملف السفر) */
const strayKeys = [];
for (const [rawBook, d] of Object.entries(add1.items || {})) {
  const book = canon(rawBook);
  for (const [id, it] of Object.entries(d)) {
    if (!book) { strayKeys.push(`${rawBook}/${id}`); continue; }
    const base = items.get(id);
    items.set(id, { it: base ? Object.assign({}, base.it, it) : it, book });
  }
}

/* ٣) بنود المحاور: ملفات المحاور + بنود المحاور في add1.json */
const axisIds = new Set();
for (const f of fs.readdirSync(path.join(DATA, 'axis')).filter((n) => n.endsWith('.json'))) {
  const d = rd(path.join(DATA, 'axis', f));
  const list = Array.isArray(d) ? d : (d.items || []);
  for (const it of list) if (it && it.id) axisIds.add(String(it.id));
}
const add1AxisById = new Map();
for (const [aid, list] of Object.entries(add1.axes || {})) {
  for (const it of list || []) { if (it && it.id) { axisIds.add(String(it.id)); add1AxisById.set(String(it.id), aid); } }
}

/* ٤) فهرس البحث: نضيف الناقص بس */
const searchPath = path.join(DATA, 'search.json');
const rows = rd(searchPath);
const have = new Set(rows.map((r) => String(r[0])));
const missing = [...items.keys()].filter((id) => !have.has(id)).sort();
for (const id of missing) {
  const { it, book } = items.get(id);
  const tags = it.tags || [];
  let axisId = tags.length ? axisIdByTitle.get(tags[0]) : null;
  if (!axisId && add1AxisById.has(String(id))) axisId = Number(add1AxisById.get(String(id)));
  rows.push([id, it.title, bookName.get(book) || '', String(it.chapter ?? ''), axisId ? `${axisId} ${(tags[0] || (axes.find((a) => a.id === axisId) || {}).title || '')}` : '']);
}
wr(searchPath, rows);

/* ٥) مانيفست البناء — كل رقم محسوب من الداتا */
const axisRows = [];
for (const f of fs.readdirSync(path.join(DATA, 'axis')).filter((n) => n.endsWith('.json'))) {
  const id = parseInt(f.replace('.json', ''), 10);
  const d = rd(path.join(DATA, 'axis', f));
  const list = Array.isArray(d) ? d : (d.items || []);
  const name = (!Array.isArray(d) && (d.name || d.title)) || (axes.find((a) => a.id === id) || {}).title || '';
  const extra = (add1.axes && add1.axes[String(id)]) ? add1.axes[String(id)].length : 0;
  axisRows.push({ id, name, items: list.length + extra });
}
axisRows.sort((a, b) => a.id - b.id);

const itemsAll = items.size;
const axisTotal = axisRows.reduce((n, a) => n + a.items, 0);
const chapterTotal = itemsAll - axisTotal;
const objectionTotal = [...items.values()].filter(({ it }) => String(it.objection || '').trim() && !it.doctrine).length;
const sproul = rd(path.join(DATA, 'sproul.json'));
const sproulTotal = (sproul.axes || []).reduce((n, a) => n + ((a.quotes || []).length), 0);
const verses = rd(path.join(DATA, 'verses.json'));
let versesTotal = 0;
for (const bk of Object.keys(verses)) for (const ch of Object.keys(verses[bk])) versesTotal += (verses[bk][ch] || []).length;

wr(path.join(DATA, 'build.json'), {
  build: stampArg,
  items_total: axisTotal,
  axes: axisRows,
  books_index: books.length,
  refs_section: true,
  objection_total: objectionTotal,
  items_all: itemsAll,
  chapters_total: chapterTotal,
  sproul_total: sproulTotal,
  verses_total: versesTotal
});
fs.writeFileSync(path.join(DATA, 'app-build'), stampArg, 'utf8');

const nowHave = new Set(rows.map((r) => String(r[0])));
const still = [...items.keys()].filter((id) => !nowHave.has(id));
const bad = [];
if (chapterTotal !== versesTotal) bad.push(`chapters_total ${chapterTotal} ≠ verses_total ${versesTotal}`);
if (sproulTotal < 1) bad.push('sproul_total صفر');
console.log(JSON.stringify({ stamp: stampArg, books: books.length, items: itemsAll,
  axis_items: axisTotal, chapter_items: chapterTotal, objections: objectionTotal,
  sproul: sproulTotal, verses: versesTotal, search_rows: rows.length, added: missing.length,
  duplicates: dup.length, missing_after: still.length, stray_keys: strayKeys.length }, null, 1));
if (strayKeys.length) console.error('مفاتيح أسفار مش معروفة (بنودها مش هتوصل): ' + strayKeys.join(' · '));
if (dup.length || still.length || bad.length) {
  console.error('فشل: ' + JSON.stringify({ duplicates: dup, missing_after: still, numbers: bad }));
  process.exit(1);
}
