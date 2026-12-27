#!/usr/bin/env node
// check-newmode.mjs — فحص «الوضع الجديد» لإصحاح × دقيقة.
// الإصحاح اللي فيه p و bg إلزامي عليه: ١٠ نقاط · تغطية متصلة · ٢٠–٣٢ كلمة · مفيش افتتاح سردي.
// الإصحاح القديم (مفيش فيه p/bg) بيتطبع في تقرير ومش بيوقف النشر — لحد ما يتعاد.
// الاستخدام: node tools/check-newmode.mjs --dir <worktree> [--report] [--quiet]
import fs from 'node:fs';
import path from 'node:path';

const NARRATIVE = new Set(['يعلن', 'يصف', 'يذكر', 'ثم', 'يقول', 'المزمور', 'اللازمة', 'يفتح', 'يبدأ',
  'يختم', 'يجيب', 'يعدد', 'يضيف', 'وينتقل', 'يشهد', 'يدعو', 'يطلب']);
const POINTS = 10, WMIN = 20, WMAX = 36, MAX_SPAN = 9;

const args = process.argv.slice(2);
const dirIdx = args.indexOf('--dir');
const root = dirIdx >= 0 ? args[dirIdx + 1] : '.';
const reportOnly = args.includes('--report');
const quiet = args.includes('--quiet');

const DIAC = /[\u064B-\u0652\u0670\u0640]/g;
const norm = s => String(s).replace(DIAC, '')
  .replace(/[ٱأإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/[«»"':،؛؟!.,()\[\]…\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
const wordsOf = s => norm(s).split(' ').filter(Boolean);
const numOf = x => { const n = Number(String(x).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))); return Number.isFinite(n) ? n : null; };

function checkChapter(ch) {
  const errs = [];
  const pts = ch.p || [];
  if (!Array.isArray(pts)) { errs.push(`p مش مصفوفة (${typeof pts})`); return errs; }
  if (!pts.every(p => p && typeof p === 'object' && 'a' in p && 'b' in p && 't' in p)) {
    errs.push('p عناصرها مش a/b/t'); return errs;
  }
  const nv0 = Array.isArray(ch.v) ? ch.v.length : 0;
  const minPts = nv0 ? Math.min(POINTS, 3 * nv0) : POINTS;
  if (pts.length < minPts) errs.push(`عدد النقاط ${pts.length} أقل من ${minPts}`);
  const spans = [];
  pts.forEach((p, i) => {
    const a = numOf(p.a), b = numOf(p.b), t = String(p.t || '').trim();
    if (a === null || b === null) { errs.push(`نقطة ${i + 1}: a/b مش أرقام`); return; }
    if (a > b) errs.push(`نقطة ${i + 1}: البداية ${a} بعد النهاية ${b}`);
    const w = wordsOf(t).length;
    if (w < WMIN || w > WMAX) errs.push(`نقطة ${i + 1} (${a}-${b}): ${w} كلمة مش ${WMIN}-${WMAX}`);
    const first = wordsOf(t)[0] || '';
    if (NARRATIVE.has(first)) errs.push(`نقطة ${i + 1} (${a}-${b}): افتتاح سردي «${first}»`);
    spans.push([a, b]);
  });
  spans.sort((x, y) => x[0] - y[0]);
  let prev = 0;
  for (const [a, b] of spans) {
    if (a > prev + 1) errs.push(`فجوة من ${prev} إلى ${a}`);
    else if (a < prev) errs.push(`تراكب أوسع من آية مشتركة عند الآية ${a}`);
    prev = Math.max(prev, b);
  }
  const use = {};
  for (const [a, b] of spans) for (let v = a; v <= b; v++) use[v] = (use[v] || 0) + 1;
  const heavy = Object.keys(use).filter(v => use[v] > 3);
  if (heavy.length) errs.push(`آيات داخلة في أكتر من ٣ نقاط: ${heavy.slice(0, 5).join(', ')}`);
  const nv = Array.isArray(ch.v) ? ch.v.length : null;
  if (nv && prev !== nv) errs.push(`التغطية بتخلص عند ${prev} مش ${nv}`);
  return errs;
}

const booksPath = path.join(root, 'chapter', 'books.json');
if (!fs.existsSync(booksPath)) { console.log(`check-newmode: مفيش ${booksPath}`); process.exit(2); }
const books = JSON.parse(fs.readFileSync(booksPath, 'utf8')).books;

let newCh = 0, newBad = 0, oldCh = 0;
const fails = [], oldList = [];
for (const b of books) {
  const fp = path.join(root, 'chapter', 'data', b.file || '');
  if (!b.file || !fs.existsSync(fp)) continue;
  let arr;
  try { arr = JSON.parse(fs.readFileSync(fp, 'utf8')); } catch (e) { fails.push(`${b.id}: ملف السفر مش JSON — ${e.message}`); newBad++; continue; }
  for (const ch of arr) {
    const isNew = ch.p && ch.bg;
    if (!isNew) { oldCh++; if (ch.p || ch.bg) oldList.push(`${b.id} ${ch.n} (ناقص ${ch.p ? 'bg' : 'p'})`); continue; }
    newCh++;
    const errs = checkChapter(ch);
    if (errs.length) { newBad++; errs.slice(0, 4).forEach(e => fails.push(`${b.id} ${ch.n}: ${e}`)); }
  }
}

if (!quiet) {
  console.log(`check-newmode: إصحاحات الوضع الجديد ${newCh} (منها ${newBad} مرفوض) · إصحاحات قديمة ${oldCh} (تقرير بس)`);
  if (fails.length) { console.log('  اللي فشل:'); fails.slice(0, 20).forEach(f => console.log('   - ' + f)); if (fails.length > 20) console.log(`   … و${fails.length - 20} كمان`); }
  if (oldList.length) console.log(`  قديمة ناقصة حقول (تقرير): ${oldList.slice(0, 6).join(' · ')}${oldList.length > 6 ? ' …' : ''}`);
}
if (newBad && !reportOnly) process.exit(1);
process.exit(0);
