#!/usr/bin/env node
/* يبني حزم المزامنة (نسخة ١٧ ديسمبر ٢٠٢٦ — أوفلاين كامل):
   الحزم بقت تغطي كل مسار بيقرا منه التطبيق، مش الإصحاحات والتفسير بس.
   لكل مجموعة (١..٧): الدفاعيات · التفسير (إصحاح بإصحاح) · الإصحاحات · فهرس إصحاحات السفر ·
   دفاعيات الإصحاح · ملف السفر للدفاعيات · الملخصات · الخلفيات · خلفيات الكتاب.
   وحزم عامة: المقدمة/الملخص · الموسوعة · apolo2 · فهرس خلفيات الكتاب.
   كل حزمة بتتخزن gzip والتطبيق بيفكّها بـ DecompressionStream.
   manifest.version = بصمة محتوى الحزم (مش وقت البناء): مفيش إعادة تنزيل لو الداتا زي ما هي. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { cleanTafsirNavigation } from './tafsir-navigation.mjs';
import { cleanVerifiedPhotoCaptions } from './verified-photo-alt-cuts.mjs';
import { restoreVerifiedTafsir } from './tafsir-source-restorations.mjs';

const ROOT = 'chapter';
const DATA = path.join(ROOT, 'data');
const OUT = path.join(DATA, 'bundle');
const booksJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'books.json'), 'utf8'));
const books = booksJson.books;
const GROUPS = [
  ['1', 'أسفار موسى', ['gen', 'exo', 'lev', 'num', 'de']],
  ['2', 'التاريخية', ['jo', 'jdg', 'rut', 'sa1', 'sa2', 'ki1', 'ki2', 'chr1', 'chr2', 'ezr', 'neh', 'tob', 'jdt', 'est']],
  ['3', 'الشعر والحكمة', ['job', 'psa', 'pro', 'ecc', 'sng', 'wisdom', 'sir']],
  ['4', 'الأنبياء', ['isa', 'jer', 'lam', 'bar', 'ezk', 'dan', 'hos', 'jol', 'amo', 'oba', 'jon', 'mic', 'nah', 'hab', 'zep', 'hag', 'zec', 'mal', 'mac1', 'mac2']],
  ['5', 'الأناجيل', ['mat', 'mar', 'luk', 'joh']],
  ['6', 'أعمال وبولس', ['act', 'rom', 'co1', 'co2', 'gal', 'eph', 'php', 'col', 'th1', 'th2', 'ti1', 'ti2', 'tit', 'phm', 'heb']],
  ['7', 'الجامعة والرؤيا', ['jas', 'pe1', 'pe2', 'jn1', 'jn2', 'jn3', 'jud', 'rev']],
];
const byId = Object.fromEntries(books.map(b => [b.id, b]));
fs.mkdirSync(OUT, { recursive: true });
const WORK = fs.mkdtempSync(path.join(OUT, '.draft-bundles-'));
process.on('exit', () => fs.rmSync(WORK, { recursive: true, force: true }));
const H = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);

/* قاعدة أبونا: اسم القمص يُكتب كاملًا دايماً «القمص تادرس يعقوب ملطي».
   التصحيح هنا وقت البناء، مش في المخرجات بس — أي مصدر جاي بصيغة ناقصة
   (via/work/note/name) بيتصلّح قبل ما الحزمة تتكتب، فإعادة البناء ما ترجّعش الغلط.
   المتن والمقتبس ما بيتلمسوش: الصيغ دي في حقول الإسناد بس. */
const NAME_FIX = [
  ['"via":"ملطي — ', '"via":"القمص تادرس يعقوب ملطي — '],
  ['(نقلًا عن ملطي)', '(نقلًا عن القمص تادرس يعقوب ملطي)'],
  ['تفسير الأب تادرس يعقوب ملطي', 'تفسير القمص تادرس يعقوب ملطي'],
  ['صموئيل الأول، الأب تادرس يعقوب ملطي', 'صموئيل الأول، القمص تادرس يعقوب ملطي'],
];
const normalizeNames = s => NAME_FIX.reduce((x, [a, b]) => x.split(a).join(b), s);

const write = (id, obj) => {
  const s = normalizeNames(JSON.stringify(obj));
  const raw = Buffer.from(s, 'utf8');
  const gz = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync(path.join(WORK, id + '.json.gz'), gz);
  return { bytes: raw.length, gz: gz.length, hash: H(s) };
};
const rd = p => {
  const name = path.relative(DATA, p);
  const j = cleanVerifiedPhotoCaptions(JSON.parse(fs.readFileSync(p, 'utf8')), name);
  return name.startsWith('tafsir-') ? cleanTafsirNavigation(restoreVerifiedTafsir(j)) : j;
};
const has = p => fs.existsSync(p);
const hashOf = f => { const m = f && /\.([0-9a-f]+)\.json$/.exec(f); return m ? m[1] : null; };
const dirJson = d => {
  const o = {};
  if (!has(d)) return o;
  for (const f of fs.readdirSync(d)) {
    if (!/\.json$/.test(f) || f === 'index.json') continue;
    o[f.replace(/\.json$/, '')] = rd(path.join(d, f));
  }
  return o;
};

/* Do not replace good bundles with empty ones if run on the published export. */
for (const b of books) {
  for (const f of [b.file, b.meta, b.ap].filter(Boolean)) {
    if (!has(path.join(DATA, f))) throw new Error('Bundle sources absent. Run from the unpruned authoring checkout: ' + f);
  }
}

const manifest = { version: 'x', generated: new Date().toISOString(), bundles: [] };
const add = (id, kind, name, obj, ids) => {
  const w = write(id, obj);
  manifest.bundles.push({ id, kind, name, books: ids, ...w });
};

for (const [n, name, ids] of GROUPS) {
  const ap = {}, tf = {}, chs = {}, chm = {}, apch = {}, apbk = {}, sum = {}, bg = {}, kh = {};
  for (const id of ids) {
    const b = byId[id];
    if (!b) continue;
    if (b.ap && has(path.join(DATA, b.ap))) ap[id] = rd(path.join(DATA, b.ap));
    /* التفسير إصحاح بإصحاح — نفس مسار القراءة في app.js: data/tafsir-<id>/<key>.json */
    const tdir = path.join(DATA, 'tafsir-' + id);
    if (has(tdir)) { const m = dirJson(tdir); if (Object.keys(m).length) tf[id] = m; }
    else if (has(path.join(DATA, 'tafsir-' + id + '.json'))) {
      const arr = rd(path.join(DATA, 'tafsir-' + id + '.json'));
      if (Array.isArray(arr)) { const m = {}; arr.forEach((o, i) => { const k = String((o && o.k) || (o && o.n) || (i + 1)); m[m[k] ? k + 'b' : k] = o; }); tf[id] = m; }
    }
    /* الإصحاحات + فهرس إصحاحات السفر */
    const hf = hashOf(b.file);
    if (hf) {
      const dir = path.join(DATA, 'c', hf);
      if (has(dir)) {
        const o = {};
        for (const f of fs.readdirSync(dir)) {
          if (!/\.json$/.test(f) || f === 'ch.json' || f === 'index.json') continue;
          o[f.replace(/\.json$/, '')] = rd(path.join(dir, f));
        }
        if (Object.keys(o).length) chs[id] = o;
        if (has(path.join(dir, 'ch.json'))) chm[id] = { ch: rd(path.join(dir, 'ch.json')) };
      }
    }
    /* دفاعيات الإصحاح (a<n>.json) + ملف السفر (book.json) — في مجلد بصمة b.ap */
    const ha = hashOf(b.ap);
    if (ha) {
      const dir = path.join(DATA, 'c', ha);
      if (has(dir)) {
        const o = {};
        for (const f of fs.readdirSync(dir)) {
          if (!/^a[0-9a-z]+\.json$/.test(f)) continue;
          o[f.replace(/\.json$/, '')] = rd(path.join(dir, f));
        }
        if (Object.keys(o).length) apch[id] = o;
        if (has(path.join(dir, 'book.json'))) apbk[id] = rd(path.join(dir, 'book.json'));
      }
    }
    const sp = path.join(DATA, 'sum-' + id + '.json'); if (has(sp)) sum[id] = rd(sp);
    const bp = path.join(DATA, 'bg-' + id + '.json'); if (has(bp)) bg[id] = rd(bp);
    const kp = path.join(DATA, 'khelfa-' + id + '.json'); if (has(kp)) kh[id] = rd(kp);
  }
  const push = (kind, obj, nm) => { if (Object.keys(obj).length) add(kind + '-' + n, kind, nm + ' — ' + name, obj, Object.keys(obj)); };
  push('apolo', ap, 'الدفاعيات');
  push('tafsir', tf, 'التفسير');
  push('chapters', chs, 'الإصحاحات');
  push('chmeta', chm, 'فهرس إصحاحات السفر');
  push('apch', apch, 'دفاعيات الإصحاح');
  push('apbook', apbk, 'ملف السفر للدفاعيات');
  push('sum', sum, 'الملخصات');
  push('bg', bg, 'الخلفيات');
  push('khelfa', kh, 'خلفيات الكتاب');
}
/* المقدمة/الملخص */
const meta = {};
for (const b of books) { if (b.meta && has(path.join(DATA, b.meta))) meta[b.id] = rd(path.join(DATA, b.meta)); }
add('meta', 'meta', 'المقدمة والملخص', meta, Object.keys(meta));
/* الموسوعة الكنسية */
const enc = {};
if (has(path.join(DATA, 'enc-map.json'))) enc.map = rd(path.join(DATA, 'enc-map.json'));
for (const f of fs.readdirSync(DATA)) if (/^enc-.+\.json$/.test(f) && f !== 'enc-map.json') enc[f.replace(/\.json$/, '')] = rd(path.join(DATA, f));
add('enc', 'enc', 'الموسوعة الكنسية', enc, Object.keys(enc));
/* فهرس خلفيات الكتاب */
const khm = {};
if (has(path.join(DATA, 'khelfa-map.json'))) khm.map = rd(path.join(DATA, 'khelfa-map.json'));
add('khelfa-map', 'khelfa-map', 'فهرس خلفيات الكتاب', khm, Object.keys(khm));
/* apolo2 (كروت الكلمات) */
const ap2 = { books: {} };
for (const f of fs.readdirSync(DATA)) if (/^apolo2\.p\d+\..*\.json$/.test(f)) { const j = rd(path.join(DATA, f)); Object.assign(ap2.books, j.books || {}); }
add('apolo2', 'apolo2', 'كروت الكلمات', ap2, ['*']);

/* حزم آباء خارجية (fr-<book>) — تُقرأ من chapter/data/fr-<book>.json وتُضاف كخطوة إضافية فقط */
for (const f of fs.readdirSync(DATA).filter(n => /^fr-[a-z0-9]+\.json$/.test(n)).sort()) {
  const book = f.slice(3, -5);
  add('fr-' + book, 'fathers', 'آباء — ' + book, rd(path.join(DATA, f)), [book]);
}

manifest.version = H(manifest.bundles.map(b => b.id + ':' + b.hash).join('|'));
fs.writeFileSync(path.join(WORK, 'manifest.json'), JSON.stringify(manifest, null, 1));
/* A failed validation never changes any prior bundle. Promote the manifest last. */
for (const {id} of manifest.bundles) fs.renameSync(path.join(WORK, id+'.json.gz'), path.join(OUT, id+'.json.gz'));
fs.renameSync(path.join(WORK, 'manifest.json'), path.join(OUT, 'manifest.json'));
const gz = manifest.bundles.reduce((s, b) => s + b.gz, 0);
const raw = manifest.bundles.reduce((s, b) => s + b.bytes, 0);
console.log('bundles', manifest.bundles.length, '| gz', (gz / 1048576).toFixed(1) + ' MB', '| raw', (raw / 1048576).toFixed(1) + ' MB', '| version', manifest.version);
const kinds = {};
for (const b of manifest.bundles) { kinds[b.kind] = kinds[b.kind] || { gz: 0, n: 0 }; kinds[b.kind].gz += b.gz; kinds[b.kind].n++; }
for (const k of Object.keys(kinds)) console.log('  ', k.padEnd(10), kinds[k].n + ' حزمة', (kinds[k].gz / 1048576).toFixed(1) + ' MB gz');
