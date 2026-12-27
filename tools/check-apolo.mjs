#!/usr/bin/env node
// check-apolo.mjs — يتأكد إن ملفات الإصحاحات (data/c/<hash>/aN.json) مطابقة لملف السفر لكل الأسفار.
// لو فيه فرق، البوابة تقفل. الاستخدام: node tools/check-apolo.mjs --dir .
import fs from 'node:fs';
import path from 'node:path';
const i = process.argv.indexOf('--dir');
const root = i >= 0 ? process.argv[i + 1] : '.';
const booksFile = path.join(root, 'chapter', 'books.json');
const books = JSON.parse(fs.readFileSync(booksFile, 'utf8')).books || [];
let bad = 0, checked = 0, rows = [];
for (const b of books) {
  if (!b.ap) continue;
  const h = (b.ap.match(/\.([0-9a-f]+)\.json$/) || [])[1];
  if (!h) continue;
  const dir = path.join(root, 'chapter', 'data', 'c', h);
  if (!fs.existsSync(dir)) continue;
  const whole = JSON.parse(fs.readFileSync(path.join(root, 'chapter', 'data', b.ap), 'utf8'));
  const wSum = (whole.chapters || []).reduce((a, c) => a + (c.objections || []).length, 0);
  let pSum = 0;
  for (const c of whole.chapters || []) {
    const f = path.join(dir, 'a' + c.n + '.json');
    if (!fs.existsSync(f)) { rows.push(`${b.id}: ملف الإصحاح ${c.n} ناقص`); bad++; continue; }
    pSum += (JSON.parse(fs.readFileSync(f, 'utf8')).objections || []).length;
  }
  checked++;
  if (pSum !== wSum) { bad++; rows.push(`${b.id}: ملف السفر ${wSum} مقابل ملفات الإصحاحات ${pSum}`); }
}
if (bad) { console.log('check-apolo: ' + bad + ' مشكلة'); rows.slice(0, 10).forEach(r => console.log(' - ' + r)); process.exit(1); }
console.log(`check-apolo: ${checked} سفر مطابق (ملف السفر = مجموع ملفات الإصحاحات)`);
