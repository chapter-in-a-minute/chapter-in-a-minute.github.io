#!/usr/bin/env node
/* يعيد حساب bytes/gz/hash لكل مدخل في المانيفست من الملفات على الديسك.
   اتفاقية الإنتاج (المانيفست المنشور فعلًا): hash = sha1(بايتات الـgz) أول ١٦ حرف،
   و version = sha1('id:hash' موصولة بـ'|') أول ١٦ حرف.
   مفيد بعد أي إصلاح مباشر على الحزم (زي fix_content) عشان المانيفست ما يبقاش كذّاب.
   الاستعمال: node tools/rehash-manifest.mjs [--check] */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const dir = path.join('chapter', 'data', 'bundle');
const manPath = path.join(dir, 'manifest.json');
const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
const check = process.argv.includes('--check');
const H = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
let fixed = 0, missing = 0;
for (const b of man.bundles) {
  const p = path.join(dir, b.id + '.json.gz');
  if (!fs.existsSync(p)) { missing++; console.log('MISSING', b.id); continue; }
  const raw = fs.readFileSync(p);
  const s = zlib.gunzipSync(raw).toString('utf8');
  const bytes = Buffer.byteLength(s, 'utf8');
  const hash = H(raw);
  if (b.bytes !== bytes || b.gz !== raw.length || b.hash !== hash) {
    if (b.hash !== hash || b.bytes !== bytes) fixed++;
    b.bytes = bytes; b.gz = raw.length; b.hash = hash;
  }
}
const version = H(man.bundles.map(b => b.id + ':' + b.hash).join('|'));
if (check) { console.log('would fix', fixed, '| missing', missing, '| version on disk', man.version, '| computed', version); process.exit(fixed || missing ? 1 : 0); }
man.version = version;
man.generated = new Date().toISOString();
fs.writeFileSync(manPath, JSON.stringify(man, null, 1));
console.log('rehashed', man.bundles.length, 'bundles | fixed', fixed, '| missing', missing, '| version', version);
