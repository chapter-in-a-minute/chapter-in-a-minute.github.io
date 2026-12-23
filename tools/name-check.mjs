#!/usr/bin/env node
/* name-check.mjs — فحص اسم القمص تادرس يعقوب ملطي في كل التطبيقات.
   قاعدة أبونا: الاسم يُكتب كاملًا دايماً «القمص تادرس يعقوب ملطي»، وممنوع «ملطي» وحده
   أو لقب ناقص أو مقلوب في أي حقل إسناد/مصدر/ملاحظة.

   الاستخدام:
     node tools/name-check.mjs --dir .          # يفشل (exit 1) لو فيه صيغة ناقصة في حقل إسناد
     node tools/name-check.mjs --dir . --all    # يعرض كمان الصيغ اللي جوه نص مقتبس (تحذير، مش فشل)

   اللي بيتستثنى (مش اسمه):
   - «ملطية» بلد · «ملطيا الجبعوني» (نح ٣: ٧) · «ملطيانوس» بابا · «المعلم ملطي يوسف» شهيد (السنكسار). */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const FULL = 'القمص تادرس يعقوب ملطي';
/* الحقول اللي الإسناد بيتكتب فيها — أي صيغة ناقصة هنا فشل */
const ATTR = new Set(['via', 'work', 'note', 'father', 'who', 'c', 'o', 'more', 'summary',
  'sourceNote', 'supc', 'body', 'title', 'srcs', 'short', 'label', 'by', 'author', 'interp_name',
  'source', 'ref', 'credit', 'quoted_from']);
/* «name» اسم إسناد في محتوى التفسير/الكتاب المقدس، لكنه اسم قديس في ملفات السنكسار (syn-*.json).
   قرار أبونا ٢٣/١٢: يُفحص في الأول ومستثنى في التاني — والفحص نفسه ما يتضعّفش. */
const NAME_CHECKED_OUTSIDE = /^saints\/syn-[^/]*\.json$/;
const SKIP_DIRS = new Set(['.git', 'node_modules']);

function deficient(s) {
  const out = [];
  let i = s.indexOf('ملطي');
  while (i >= 0) {
    const before = s.slice(Math.max(0, i - 45), i);
    const after = s.slice(i + 4, i + 12);
    const isFull = /قمص تادرس يعقوب\s*$/.test(before);
    const other = /^(ة|ا|انوس)/.test(after) || /(المعلم|المعلّم|والمعلم)\s*$/.test(before);
    if (!isFull && !other) out.push(i);
    i = s.indexOf('ملطي', i + 1);
  }
  return out;
}

const args = process.argv.slice(2);
const di = args.indexOf('--dir');
const root = di >= 0 ? args[di + 1] : '.';
const showAll = args.includes('--all');

let hard = 0, soft = 0;
const hardLines = [], softLines = [];

function checkString(s, file, where) {
  const hits = deficient(s);
  if (!hits.length) return;
  const key = String(where).split('/').pop().split('[')[0];
  let isAttr = ATTR.has(key);
  if (key === 'name') isAttr = !NAME_CHECKED_OUTSIDE.test(file);
  for (const i of hits) {
    const ctx = s.slice(Math.max(0, i - 40), i + 30).replace(/\s+/g, ' ');
    if (isAttr) { hard++; if (hardLines.length < 40) hardLines.push(`${file}${where} — ${ctx}`); }
    else { soft++; if (softLines.length < 40) softLines.push(`${file}${where} — ${ctx}`); }
  }
}

function walk(o, file, p) {
  if (typeof o === 'string') return checkString(o, file, p);
  if (Array.isArray(o)) return o.forEach((v, j) => walk(v, file, `${p}[${j}]`));
  if (o && typeof o === 'object') for (const k of Object.keys(o)) walk(o[k], file, `${p}/${k}`);
}

function visit(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { visit(p); continue; }
    const rel = path.relative(root, p).split(path.sep).join('/');
    try {
      if (e.name.endsWith('.json.gz')) {
        const o = JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString('utf8'));
        walk(o, rel, '');
      } else if (e.name.endsWith('.json')) {
        walk(JSON.parse(fs.readFileSync(p, 'utf8')), rel, '');
      } else if (/\.(js|mjs|html|md|tsv|txt)$/.test(e.name)) {
        const s = fs.readFileSync(p, 'utf8');
        const hits = deficient(s);
        for (const i of hits) {
          soft++;
          if (softLines.length < 40) softLines.push(`${rel} — ${s.slice(Math.max(0, i - 40), i + 30).replace(/\s+/g, ' ')}`);
        }
      }
    } catch (err) { /* ملف مش JSON صالح أو مش نص — البوابة عندها فحوصها */ }
  }
}

visit(root);
if (hard) {
  console.log('صيغ ناقصة في حقول الإسناد (' + hard + '):');
  hardLines.forEach((l) => console.log(' - ' + l));
}
if (showAll && soft) {
  console.log('صيغ جوه نص/كود (' + soft + ') — للمراجعة بس:');
  softLines.forEach((l) => console.log(' - ' + l));
}
console.log(hard ? 'فشل: الاسم لازم يكون «' + FULL + '» كامل في كل حقل إسناد' : 'نجح: مفيش صيغة ناقصة في حقول الإسناد');
process.exit(hard ? 1 : 0);
