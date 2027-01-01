#!/usr/bin/env node
/* حزم اقتباسات الآباء (fr-<book>) — نفس نمط write() في mkbundles.mjs بالظبط:
   gzip 9 · bytes = طول UTF-8 للسلسلة · hash = sha1 أول ١٦ حرف.
   المصدر: chapter/data/fr-<book>.json بالشكل {book, chapters:{ch:{verse:[{who,q,src,kind,r}]}}}
   وبعدها يضيف مدخلات المانيفست {id,kind:"fathers",name,books,bytes,gz,hash} ويعيد حساب version.
   تشغيله أكتر من مرة بيدي نفس النتيجة.  node tools/gen-fr-bundles.mjs [--src <jsonl>]
*/
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const ROOT = 'chapter';
const DATA = path.join(ROOT, 'data');
const OUT = path.join(DATA, 'bundle');
const args = process.argv.slice(2);
const SRC = args.includes('--src') ? args[args.indexOf('--src') + 1] : null;
const H = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
const NAME_FIX = [
  ['"via":"ملطي — ', '"via":"القمص تادرس يعقوب ملطي — '],
  ['(نقلًا عن ملطي)', '(نقلًا عن القمص تادرس يعقوب ملطي)'],
  ['تفسير الأب تادرس يعقوب ملطي', 'تفسير القمص تادرس يعقوب ملطي'],
  ['صموئيل الأول، الأب تادرس يعقوب ملطي', 'صموئيل الأول، القمص تادرس يعقوب ملطي'],
];
const normalizeNames = s => NAME_FIX.reduce((x, [a, b]) => x.split(a).join(b), s);
const books = JSON.parse(fs.readFileSync(path.join(ROOT, 'books.json'), 'utf8')).books;
const order = books.map(b => b.id);
const nameOf = Object.fromEntries(books.map(b => [b.id, b.name]));

/* ١) لو فيه jsonl، ابني مصادر fr-<book>.json منه. */
if (SRC) {
  const rows = fs.readFileSync(SRC, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  const by = {};
  for (const r of rows) {
    const b = r.b || r.key;
    const ch = String(r.c), v = String(r.v);
    by[b] = by[b] || { book: b, chapters: {} };
    by[b].chapters[ch] = by[b].chapters[ch] || {};
    (by[b].chapters[ch][v] = by[b].chapters[ch][v] || []).push({ who: r.who, q: r.q, src: r.src, kind: r.kind, r: r.r });
  }
  for (const b of Object.keys(by)) {
    const o = by[b];
    const chs = {};
    for (const ch of Object.keys(o.chapters).sort((a, b2) => +a - +b2)) {
      const vs = {};
      for (const v of Object.keys(o.chapters[ch]).sort((a, b2) => +a - +b2)) vs[v] = o.chapters[ch][v];
      chs[ch] = vs;
    }
    o.chapters = chs;
    fs.writeFileSync(path.join(DATA, 'fr-' + b + '.json'), JSON.stringify(o));
  }
  console.log('sources written', Object.keys(by).length, 'books ·', rows.length, 'quotes');
}

/* ٢) الحزم من المصادر. */
const manPath = path.join(OUT, 'manifest.json');
const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
man.bundles = man.bundles.filter(b => b.kind !== 'fathers');
const built = [];
for (const f of fs.readdirSync(DATA)) {
  const m = /^fr-([a-z0-9]+)\.json$/.exec(f);
  if (!m) continue;
  const id = m[1];
  const obj = JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
  const s = normalizeNames(JSON.stringify(obj));
  const raw = Buffer.from(s, 'utf8');
  const gz = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync(path.join(OUT, 'fr-' + id + '.json.gz'), gz);
  built.push({ id: 'fr-' + id, kind: 'fathers', name: 'اقتباسات الآباء — ' + (nameOf[id] || id), books: [id], bytes: raw.length, gz: gz.length, hash: H(gz) });
}
built.sort((a, b) => order.indexOf(a.books[0]) - order.indexOf(b.books[0]));
man.bundles.push(...built);
man.version = H(man.bundles.map(b => b.id + ':' + b.hash).join('|'));
man.generated = new Date().toISOString();
fs.writeFileSync(manPath, JSON.stringify(man, null, 1));
console.log('fr bundles', built.length, '| total bundles', man.bundles.length, '| version', man.version);
