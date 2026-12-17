#!/usr/bin/env node
/* يبني حزم المزامنة: ١٥ حزمة + manifest.json
   الدفاعيات: ٧ حزم (كل سفر بمفتاحه) · التفسير: ٧ حزم · المقدمة/الملخص: حزمة واحدة. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
const ROOT = 'chapter';
const DATA = path.join(ROOT, 'data');
const OUT = path.join(DATA, 'bundle');
const books = JSON.parse(fs.readFileSync(path.join(ROOT, 'books.json'), 'utf8')).books;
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
const H = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
/* الحزم بتتخزن مضغوطة (gzip) عشان حجم الريبو والتنزيل: ~٣٥ ميجا بدل ١٢٩ ميجا.
   التطبيق بيفكّها بـ DecompressionStream في المتصفح. */
const write = (id, obj) => {
  const s = JSON.stringify(obj);
  const raw = Buffer.from(s, 'utf8');
  const gz = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync(path.join(OUT, id + '.json.gz'), gz);
  try { fs.unlinkSync(path.join(OUT, id + '.json')); } catch (e) { }
  return { bytes: raw.length, gz: gz.length, hash: H(s) };
};
const manifest = { version: JSON.parse(fs.readFileSync(path.join(ROOT, 'books.json'), 'utf8')).build || 'x', generated: new Date().toISOString(), bundles: [] };
for (const [n, name, ids] of GROUPS) {
  // الدفاعيات
  const ap = {};
  for (const id of ids) { const b = byId[id]; if (b && b.ap && fs.existsSync(path.join(DATA, b.ap))) ap[id] = JSON.parse(fs.readFileSync(path.join(DATA, b.ap), 'utf8')); }
  let w = write('apolo-' + n, ap);
  manifest.bundles.push({ id: 'apolo-' + n, kind: 'apolo', name: 'الدفاعيات — ' + name, books: Object.keys(ap), ...w });
  // التفسير
  const tf = {};
  for (const id of ids) { const p = path.join(DATA, 'tafsir-' + id + '.json'); if (fs.existsSync(p)) tf[id] = JSON.parse(fs.readFileSync(p, 'utf8')); }
  if (Object.keys(tf).length) {
    w = write('tafsir-' + n, tf);
    manifest.bundles.push({ id: 'tafsir-' + n, kind: 'tafsir', name: 'التفسير — ' + name, books: Object.keys(tf), ...w });
  }
  // الإصحاحات (كاش دائم عشان أوفلاين): {bookId: {chapterKey: chapterObject}}
  const chs = {};
  for (const id of ids) {
    const b = byId[id];
    const m = b && b.file && /\.([0-9a-f]+)\.json$/.exec(b.file);
    if (!m) continue;
    const dir = path.join(DATA, 'c', m[1]);
    if (!fs.existsSync(dir)) continue;
    const obj = {};
    for (const f of fs.readdirSync(dir)) {
      if (!/\.json$/.test(f) || f === 'ch.json' || f === 'index.json') continue;
      obj[f.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    }
    if (Object.keys(obj).length) chs[id] = obj;
  }
  if (Object.keys(chs).length) {
    w = write('chapters-' + n, chs);
    manifest.bundles.push({ id: 'chapters-' + n, kind: 'chapters', name: 'الإصحاحات — ' + name, books: Object.keys(chs), ...w });
  }
}
// المقدمة/الملخص
const meta = {};
for (const b of books) { if (b.meta && fs.existsSync(path.join(DATA, b.meta))) meta[b.id] = JSON.parse(fs.readFileSync(path.join(DATA, b.meta), 'utf8')); }
const wm = write('meta', meta);
manifest.bundles.push({ id: 'meta', kind: 'meta', name: 'المقدمة والملخص', books: Object.keys(meta), ...wm });
/* نسخة المانيفست = بصمة محتوى الحزم نفسها (مش وقت البناء): التطبيق بيعيد التنزيل لما الداتا تتغير بس،
   ومش بينزّل ٣٥ ميجا من جديد كل بيلد والداتا زي ما هي. */
manifest.version = H(manifest.bundles.map(b => b.id + ':' + b.hash).join('|'));
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
const ap = manifest.bundles.filter(b => b.kind === 'apolo').reduce((s, b) => s + b.bytes, 0);
const tf = manifest.bundles.filter(b => b.kind === 'tafsir').reduce((s, b) => s + b.bytes, 0);
const apg = manifest.bundles.filter(b => b.kind === 'apolo').reduce((s, b) => s + b.gz, 0);
const tfg = manifest.bundles.filter(b => b.kind === 'tafsir').reduce((s, b) => s + b.gz, 0);
console.log('bundles', manifest.bundles.length, '| apolo', (ap / 1048576).toFixed(2) + ' MB (gz ' + (apg / 1048576).toFixed(2) + ')', '| tafsir', (tf / 1048576).toFixed(2) + ' MB (gz ' + (tfg / 1048576).toFixed(2) + ')');
for (const b of manifest.bundles) console.log(' ', b.id, (b.bytes / 1048576).toFixed(2) + ' MB raw · ' + (b.gz / 1048576).toFixed(2) + ' MB gz', b.books.length + ' سفر');
