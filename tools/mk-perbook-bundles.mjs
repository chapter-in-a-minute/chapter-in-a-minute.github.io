#!/usr/bin/env node
/* Per-book chapter bundles (18 Dec 2026).
   The chapter data shipped as one gzip per group of 5-20 books, so opening a single
   chapter downloaded 1.7-6.6 MB before the first verse. This splits every group into
   one small file per book and registers it in the manifest ahead of the group, so
   sync.js's find() picks the small file and the group stays as a fallback.
   Run from the repo root:  node tools/mk-perbook-bundles.mjs [--check]
*/
import {readFileSync, writeFileSync, existsSync, statSync} from 'node:fs';
import {gunzipSync, gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

const dir = join('chapter', 'data', 'bundle');
const manPath = join(dir, 'manifest.json');
const man = JSON.parse(readFileSync(manPath, 'utf8'));
const check = process.argv.includes('--check');
const groups = man.bundles.filter(b => b.kind === 'chapters');
const perBook = [];
let wrote = 0, total = 0;
for (const g of groups) {
  const file = join(dir, g.id + '.json.gz');
  if (!existsSync(file)) throw new Error('missing group bundle ' + file);
  const obj = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  for (const book of g.books) {
    const part = obj[book];
    if (!part) throw new Error(`${g.id} has no data for ${book}`);
    const body = Buffer.from(JSON.stringify({[book]: part}));
    const gz = gzipSync(body, {level: 9});
    const id = `chapters-${book}-1`;
    if (!check) writeFileSync(join(dir, id + '.json.gz'), gz);
    wrote++;
    total += gz.length;
    perBook.push({id, kind: 'chapters', name: 'الإصحاحات — ' + book, books: [book], bytes: body.length, gz: gz.length, hash: createHash('sha1').update(gz).digest('hex').slice(0, 16)});
    /* السفر الكبير (مزامير وأمثاله): ملف لكل إصحاح، عشان فتح إصحاح واحد ما ينزّلش السفر كله. */
    if (gz.length > 1500 * 1024) {
      for (const key of Object.keys(part)) {
        const one = Buffer.from(JSON.stringify({[key]: part[key]}));
        const ogz = gzipSync(one, {level: 9});
        const cid = `chapter-${book}-${key}`;
        if (!check) writeFileSync(join(dir, cid + '.json.gz'), ogz);
        wrote++;
        total += ogz.length;
        perBook.push({id: cid, kind: 'chapter', name: 'إصحاح ' + key + ' — ' + book, books: [book], bytes: one.length, gz: ogz.length, hash: createHash('sha1').update(ogz).digest('hex').slice(0, 16)});
      }
    }
  }
}
const rest = man.bundles.filter(b => b.kind !== 'chapters');
man.bundles = perBook.concat(rest, groups);
if (!check) writeFileSync(manPath, JSON.stringify(man));
console.log(`${check ? 'checked' : 'wrote'} ${wrote} per-book chapter bundles, ${(total / 1048576).toFixed(1)} MB total`);
