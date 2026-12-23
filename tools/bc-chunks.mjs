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

const keys = DATA.keys || Object.keys(DATA.pages);
const pages = DATA.pages;
const chunks = Math.ceil(keys.length / PER);

const index = {
  build: (html.match(/app-build" content="([^"]*)"/) || [, ''])[1],
  per: PER,
  chunks,
  count: keys.length,
  keys,
  meta: { head: DATA.head, orn: DATA.orn, books_n: DATA.books_n, kico: DATA.kico, clock: DATA.clock, list: DATA.list, featured: DATA.featured },
  items: keys.map((k, i) => {
    const p = pages[k];
    return { k, n: p.name, k2: p.kick || '', e: p.epi || '', g: p.g || '', c: Math.floor(i / PER) + 1 };
  })
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'bc-index.json'), JSON.stringify(index));
for (let c = 1; c <= chunks; c++) {
  const slice = keys.slice((c - 1) * PER, c * PER);
  const part = {};
  for (const k of slice) part[k] = pages[k];
  const name = 'bc-c' + String(c).padStart(2, '0') + '.json';
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(part));
}
const sizes = fs.readdirSync(OUT).filter(f => /^bc-c\d+\.json$/.test(f)).map(f => fs.statSync(path.join(OUT, f)).size);
console.log(JSON.stringify({
  pages: keys.length, chunks, per: PER,
  index_bytes: fs.statSync(path.join(OUT, 'bc-index.json')).size,
  largest_chunk: Math.max(...sizes), smallest_chunk: Math.min(...sizes), total_chunks_bytes: sizes.reduce((a, b) => a + b, 0)
}));
