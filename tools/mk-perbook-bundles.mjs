#!/usr/bin/env node
/* Per-book and per-chapter bundles (18 Dec 2026).
   الإصحاحات كانت بتتشحن كملف واحد لكل مجموعة (5-20 سفر)، ففتح إصحاح واحد كان بينزّل
   1.7-6.6MB قبل أول آية. السكربت ده بيعمل ملف لكل سفر، وملف لكل إصحاح في الأسفار
   الكبيرة، ويشيل بندلات المجموعات القديمة (الملفات والمدخلات) بعد ما البيانات تبقى
   محفوظة في ملفات الأسفار. تشغيله أكتر من مرة بيدي نفس النتيجة.
   Run from the repo root:  node tools/mk-perbook-bundles.mjs [--check]
*/
import {readFileSync, writeFileSync, existsSync, readdirSync, unlinkSync} from 'node:fs';
import {gunzipSync, gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

const dir = join('chapter', 'data', 'bundle');
const manPath = join(dir, 'manifest.json');
const man = JSON.parse(readFileSync(manPath, 'utf8'));
const check = process.argv.includes('--check');
/* السفر اللي ملفه أكبر من كده بياخد ملف لكل إصحاح كمان. */
const BIG = 300 * 1024;

/* ١) نجمع بيانات كل سفر من أي ملف موجود: بندل مجموعة قديم أو بندل سفر.
      كده السكربت يقدر يشتغل بعد ما بندلات المجموعات تتشال. */
const src = new Map();
const books = new Set();
const groups = [];
const load = id => {
  const p = join(dir, id + '.json.gz');
  if (!existsSync(p)) return null;
  try { return JSON.parse(gunzipSync(readFileSync(p)).toString('utf8')); } catch (e) { return null; }
};
for (const b of man.bundles) {
  if (b.kind !== 'chapters') continue;
  for (const x of (b.books || [])) books.add(x);
  if ((b.books || []).length > 1) groups.push(b.id);
  const j = load(b.id);
  if (!j) continue;
  for (const k of Object.keys(j)) if (!src.has(k)) src.set(k, j[k]);
}
if (!books.size) throw new Error('مفيش مصادر إصحاحات في ' + dir);

/* ٢) ملف لكل سفر + ملف لكل إصحاح في السفر الكبير. */
const rest = man.bundles.filter(b => b.kind !== 'chapters' && b.kind !== 'chapter');
const out = [];
const keepCh = new Set();
let wrote = 0, total = 0, chFiles = 0, chBytes = 0;
for (const book of books) {
  const part = src.get(book);
  if (!part) throw new Error('مفيش بيانات للسفر ' + book);
  const body = Buffer.from(JSON.stringify({[book]: part}));
  const gz = gzipSync(body, {level: 9});
  const id = `chapters-${book}-1`;
  if (!check) writeFileSync(join(dir, id + '.json.gz'), gz);
  wrote++; total += gz.length;
  out.push({id, kind: 'chapters', name: 'الإصحاحات — ' + book, books: [book], bytes: body.length, gz: gz.length, hash: createHash('sha1').update(gz).digest('hex').slice(0, 16)});
  if (gz.length > BIG) {
    for (const key of Object.keys(part)) {
      const one = Buffer.from(JSON.stringify({[key]: part[key]}));
      const ogz = gzipSync(one, {level: 9});
      const cid = `chapter-${book}-${key}`;
      if (!check) writeFileSync(join(dir, cid + '.json.gz'), ogz);
      keepCh.add(cid);
      wrote++; total += ogz.length; chFiles++; chBytes += ogz.length;
      out.push({id: cid, kind: 'chapter', name: 'إصحاح ' + key + ' — ' + book, books: [book], bytes: one.length, gz: ogz.length, hash: createHash('sha1').update(ogz).digest('hex').slice(0, 16)});
    }
  }
}

/* ٣) شيل بندلات المجموعات القديمة وملفات الإصحاحات اللي مبقاش لها لازمة. */
let removedGroups = 0, removedStale = 0, freed = 0;
if (!check) {
  for (const id of groups) {
    const p = join(dir, id + '.json.gz');
    if (!existsSync(p)) continue;
    freed += readFileSync(p).length; unlinkSync(p); removedGroups++;
  }
  for (const f of readdirSync(dir)) {
    if (!/^chapter-[a-z0-9]+-[^-]+\.json\.gz$/.test(f)) continue;
    if (keepCh.has(f.slice(0, -'.json.gz'.length))) continue;
    const p = join(dir, f);
    freed += readFileSync(p).length; unlinkSync(p); removedStale++;
  }
}

man.bundles = out.concat(rest);
if (!check) writeFileSync(manPath, JSON.stringify(man));
console.log(`${check ? 'checked' : 'wrote'} ${wrote} files (${books.size} book bundles, ${chFiles} chapter bundles ${(chBytes / 1048576).toFixed(1)} MB), ${(total / 1048576).toFixed(1)} MB total; removed ${removedGroups} group bundles and ${removedStale} stale chapter files, ${(freed / 1048576).toFixed(1)} MB freed`);
