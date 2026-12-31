#!/usr/bin/env node
/* mk-df-index.mjs — يولّد فهرس البحث ومانيفست البناء لتطبيق «الدفاعيات» من الداتا.
   الاستخدام: node defa3iyat/tools/mk-df-index.mjs [stamp]
   القاعدة (٣١ ديسمبر ٢٠٢٦): كل بند في data/b/*.json لازم يكون له صف في data/search.json،
   وإلا البند مش هيظهر في «بحث في الشبهات». السكربت **يضيف الناقص فقط** ولا يلمس أي صف موجود
   (عشان ترتيب الصفوف وتسميات المحاور القديمة تفضل زي ما هي).
   يرجّع كود 1 لو لسه فيه بند ناقص أو معرّف مكرر. */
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
const axes = rd(path.join(DATA, 'axes.json')).axes || [];
const axisIdByTitle = new Map(axes.map((a) => [a.title, a.id]));

/* ١) البنود من كل ملفات الأسفار */
const items = new Map(); const dup = [];
for (const f of fs.readdirSync(path.join(DATA, 'b')).filter((n) => n.endsWith('.json')).sort()) {
  const j = rd(path.join(DATA, 'b', f));
  for (const [id, it] of Object.entries(j.items || {})) {
    if (items.has(id)) dup.push(id);
    items.set(id, { it, book: j.id });
  }
}

/* ٢) فهرس البحث: نضيف الناقص بس */
const searchPath = path.join(DATA, 'search.json');
const rows = rd(searchPath);
const have = new Set(rows.map((r) => String(r[0])));
const missing = [...items.keys()].filter((id) => !have.has(id)).sort();
for (const id of missing) {
  const { it, book } = items.get(id);
  const tags = it.tags || [];
  const axisId = tags.length ? axisIdByTitle.get(tags[0]) : null;
  rows.push([id, it.title, bookName.get(book) || '', String(it.chapter ?? ''), axisId ? `${axisId} ${tags[0]}` : '']);
}
/* «بدع وهرطقات» (القسم الرابع): مداخل الموسوعة بتتضاف للفهرس بمعرّف بادئته bd: */
const bdDir = path.join(DATA, 'bd');
let addedBd = 0;
if (fs.existsSync(bdDir)) {
  const bdIx = rd(path.join(bdDir, 'index.json'));
  const bNames = new Map((bdIx.branches || []).map((b) => [b.id, b.name || b.title || b.id]));
  const tNames = new Map((bdIx.topics || []).map((t) => [t.id, t.title || '']));
  const haveAll = new Set(rows.map((r) => String(r[0])));
  for (const it of bdIx.items || []) {
    const key = 'bd:' + it.id;
    if (haveAll.has(key)) continue;
    const label = (bNames.get(it.branch) || 'بدع وهرطقات') + (it.topic && tNames.get(it.topic) ? ' · ' + tNames.get(it.topic) : '');
    rows.push([key, it.title, '', '', '', label]);
    haveAll.add(key); addedBd++;
  }
}

wr(searchPath, rows);

/* ٣) مانيفست البناء */
const axisRows = [];
for (const f of fs.readdirSync(path.join(DATA, 'axis')).filter((n) => n.endsWith('.json'))) {
  const id = parseInt(f.replace('.json', ''), 10);
  const d = rd(path.join(DATA, 'axis', f));
  const list = Array.isArray(d) ? d : (d.items || []);
  const name = (!Array.isArray(d) && (d.name || d.title)) || (axes.find((a) => a.id === id) || {}).title || '';
  axisRows.push({ id, name, items: list.length });
}
axisRows.sort((a, b) => a.id - b.id);
const add1 = rd(path.join(DATA, 'add1.json'));
const aq = rd(path.join(DATA, 'aq1.json'));
const objection = [...items.values()].filter(({ it }) => String(it.objection || '').trim()).length;
const bdIxPath = path.join(DATA, 'bd', 'index.json');
const bdCount = fs.existsSync(bdIxPath) ? (rd(bdIxPath).items || []).length : 0;
wr(path.join(DATA, 'build.json'), {
  build: stampArg,
  items_total: axisRows.reduce((n, a) => n + a.items, 0),
  axes: axisRows,
  books_index: books.length,
  refs_section: true,
  objection_total: objection,
  items_all: items.size,
  chapters_total: add1.chapter_total,
  bd_items: bdCount,
  aq: { books: (aq.books || []).length, items: aq.total, release: aq.release,
        note: 'أبواب العقيدة المنقولة من تاب العقيدة — 21 ديسمبر 2026' }
});
fs.writeFileSync(path.join(DATA, 'app-build'), stampArg, 'utf8');

const still = [...items.keys()].filter((id) => !new Set(rows.map((r) => String(r[0]))).has(id));
console.log(JSON.stringify({ stamp: stampArg, books: books.length, items: items.size,
  search_rows: rows.length, added: missing.length, added_bd: addedBd, duplicates: dup.length, missing_after: still.length }, null, 1));
if (dup.length || still.length) { console.error('فشل: معرّفات مكررة أو بنود لسه بره الفهرس'); process.exit(1); }
