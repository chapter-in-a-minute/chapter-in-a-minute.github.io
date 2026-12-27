#!/usr/bin/env node
/* fix-matthew-henry-bundles.mjs — إصلاح «ماثيو هنري» + كابشنات تكلا، على الحزم المنشورة نفسها.
 *
 * ليه نسخة على الحزم: الريبو المنشور مافيهوش مصدر سفر-بسفر، فيه الحزم بس.
 *
 * مبدأ التعديل: **سِتْرING SURGERY على نص الـJSON الخام** — مش parse + stringify.
 * السبب: بعض الحزم المنشورة متكتّبة بشكل مختلف (Python pretty-print)، وإعادة
 * السيريالايز كانت هتغيّر الملف كله (شوفنا `chapters-psa-1` بينزل ١٤٦ كيلو
 * بسبب إعادة التنسيق). هنا بنستبدل السلسلة القديمة بالجديدة بالحرف، والباقي
 * بيفضل بايت ببايت زي ما هو.
 *
 * اللي بيتغيّر (٩ حزم):
 *   apch-2 · apch-3 · apolo-2 · apolo-3            دفاعيات (٤ مواضع)
 *   tafsir-3 · tafsir-6                            تفسير (١٥ موضع)
 *   chapter-psa-60 · chapters-psa-1                طبقة الإصحاح لنفس فقرة مزمور ٦٠
 *   enc                                             مزمور ٦٠ + ٣ كابشنات تكلا
 *   + data/bundle/manifest.json                     bytes · gz · hash لل٩ + version
 *
 * الاستخدام (من جذر الريبو):
 *   node tools/fix-matthew-henry-bundles.mjs --dry      # يقول هيعمل إيه
 *   node tools/fix-matthew-henry-bundles.mjs            # ينفّذ
 *   node tools/fix-matthew-henry-bundles.mjs --verify   # بعد النشر: الأرقام النهائية
 *
 * idempotent: تشغيله تاني = «already clean» و«0 bundle(s) changed» من غير أي كتابة.
 * أي عدد مطابقات مش متوقّع = خروج بكود ١ من غير أي كتابة.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const argv = process.argv.slice(2);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const DIR = arg('dir', path.join('chapter', 'data', 'bundle'));
const DRY = argv.includes('--dry');
const MAN = path.join(DIR, 'manifest.json');

const HENRY = /ماثيو\s*هنري|متى\s*هنري|Matthew\s+Henry/g;
const WEST = 'مفسّر غربي';
const CAPTION = /(?:St[-. ]+Takla\.org\s*Image\s*[:：]|صورة\s+في\s*موقع\s+(?:الأنبا|الانبا)\s*تكلا)/iu;
const sha1_16 = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
const get = (o, p) => p.reduce((x, k) => (x == null ? x : x[k]), o);

/* ---- وضع الفحص بعد النشر ---- */
if (argv.includes('--verify')) {
  let henry = 0, west = 0;
  const hits = [], wf = [];
  for (const f of fs.readdirSync(DIR)) {
    if (!f.endsWith('.json.gz')) continue;
    const t = zlib.gunzipSync(fs.readFileSync(path.join(DIR, f))).toString('utf8');
    const h = (t.match(HENRY) || []).length, w = (t.match(new RegExp(WEST, 'g')) || []).length;
    if (h) { henry += h; hits.push(f + '×' + h); }
    if (w) { west += w; wf.push(f + '×' + w); }
  }
  console.log('«ماثيو هنري / متى هنري / Matthew Henry» = ' + henry + (hits.length ? '  → ' + hits.join(' · ') : ''));
  console.log('«' + WEST + '» = ' + west + (wf.length ? '  → ' + wf.join(' · ') : ''));
  process.exit(henry ? 1 : 0);
}

/* القواعد النصية: [regex, بديل] */
const R = {
  ki1: [/وادم كلارك وماثيو هنري وغيرهم كثيرين/g, 'وادم كلارك وغيرهم كثيرين'],
  chr1: [/شراح كثيرين منهم ماثيو هنري \(v\. ii وغيرهم الكثير/g, 'شراح كثيرين وغيرهم الكثير'],
  job3: [/\(172\) Matthew Henry: Comm\. On Job\. ?/g, ''],
  job27: [/\(1123\) Cf\. Matthew Henry Commentary\. ?/g, ''],
  gal: [/ويقول\s*[“"]متى هنري[“"]\s*:/g, 'ويقول ' + WEST + ':'],
  psaEnc: [/يرى\s*متى\s*هنري\s*أن/g, 'يرى ' + WEST + ' أن'],
  psaTf: [/يرى أحد المفسّرين أن/g, 'يرى ' + WEST + ' أن'],
};

/* تعديلات على قيمة سلسلة واحدة: [ruleId, المسار, عدد متوقّع] */
const PLAN = {
  'apch-2': [['ki1', ['ki1', 'a1', 'objections', 0, 'reply'], 1],
             ['chr1', ['chr1', 'a2', 'objections', 4, 'reply'], 1]],
  'apch-3': [['job3', ['job', 'a3', 'objections', 1, 'reply'], 1],
             ['job27', ['job', 'a27', 'objections', 1, 'reply'], 1]],
  'apolo-2': [['ki1', ['ki1', 'chapters', 0, 'objections', 0, 'reply'], 1],
              ['chr1', ['chr1', 'chapters', 1, 'objections', 4, 'reply'], 1]],
  'apolo-3': [['job3', ['job', 'chapters', 2, 'objections', 1, 'reply'], 1],
              ['job27', ['job', 'chapters', 26, 'objections', 1, 'reply'], 1]],
  'chapter-psa-60': [['psaTf', ['60', 'secs', 1, 'p'], 1]],
  'chapters-psa-1': [['psaTf', ['psa', '60', 'secs', 1, 'p'], 1]],
  'enc': [['psaEnc', ['enc-psa-n60', 0, 'sections', 1, 't'], 1]],
};
/* التفسير: النص في sections[].t */
const SECTION_PLAN = {
  'tafsir-3': [['psaTf', 'psa', '60', 1]],
  'tafsir-6': [['gal', 'gal', '2', 2], ['gal', 'gal', '3', 3], ['gal', 'gal', '4', 4], ['gal', 'gal', '6', 5]],
};
/* كابشنات الموسوعة: [مفتاح, رقم القسم, بداية, نهاية] */
const CAPS = [['enc-zep-2', 0, 5679, 5917], ['enc-zep-2', 4, 2468, 2557], ['enc-zep-3', 4, 473, 806]];

const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const byId = Object.fromEntries(man.bundles.map(b => [b.id, b]));
const report = [];
const pending = [];
let failures = 0;

/* استبدال خام: السلسلة القديمة (بصيغة JSON) بالجديدة، مع تأكيد العدد */
function rawSwap(raw, oldVal, newVal, label, expect) {
  if (oldVal === newVal) return [raw, `· ${label} already clean`];
  const a = JSON.stringify(oldVal), b = JSON.stringify(newVal);
  const n = raw.split(a).length - 1;
  if (n === 0 && raw.includes(b)) return [raw, `· ${label} already clean`];
  if (n !== expect) { failures++; return [raw, `✗ ${label}: expected ${expect} occurrence(s), found ${n}`]; }
  return [raw.split(a).join(b), `✓ ${label} ×${n}`];
}

for (const id of [...new Set([...Object.keys(PLAN), ...Object.keys(SECTION_PLAN)])]) {
  const file = path.join(DIR, id + '.json.gz');
  if (!fs.existsSync(file)) { console.error('missing bundle ' + file); process.exit(1); }
  const gz = fs.readFileSync(file);
  const raw = zlib.gunzipSync(gz).toString('utf8');
  const data = JSON.parse(raw);
  let text = raw;
  const notes = [];

  for (const [rid, p, expect] of (PLAN[id] || [])) {
    const oldVal = get(data, p);
    if (typeof oldVal !== 'string') { failures++; notes.push(`✗ ${rid} @ ${p.join('/')}: not a string`); continue; }
    const newVal = oldVal.replace(R[rid][0], R[rid][1]);
    const [next, note] = rawSwap(text, oldVal, newVal, `${rid} @ ${p.join('/')}`, expect);
    text = next; notes.push(note);
  }
  for (const [rid, book, ch, expect] of (SECTION_PLAN[id] || [])) {
    const secs = get(data, [book, ch, 'sections']) || [];
    let total = 0, done = 0;
    for (const sec of secs) {
      if (typeof sec.t !== 'string') continue;
      const m = sec.t.match(R[rid][0]);
      if (!m) continue;
      const nv = sec.t.replace(R[rid][0], R[rid][1]);
      const [next, note] = rawSwap(text, sec.t, nv, `${rid} ${book}/${ch}`, 1);
      text = next; notes.push(note); done++;
      total += m.length;
    }
    if (!done) notes.push(`· ${rid} ${book}/${ch} already clean`);
    else if (total !== expect) { failures++; notes.push(`✗ ${rid} ${book}/${ch}: expected ${expect} occurrence(s), got ${total}`); }
  }
  if (id === 'enc') {
    for (const [key, idx, s, e] of CAPS) {
      const t = get(data, [key, 0, 'sections', idx, 't']);
      if (typeof t !== 'string') { failures++; notes.push(`✗ caption ${key}#${idx}: not found`); continue; }
      if (!CAPTION.test(t.slice(s, e))) {
        if (CAPTION.test(t)) { failures++; notes.push(`✗ caption ${key}#${idx}: span moved`); }
        else notes.push(`· caption ${key}#${idx} already clean`);
        continue;
      }
      const nv = (t.slice(0, s) + t.slice(e)).trim();
      if (CAPTION.test(nv)) { failures++; notes.push(`✗ caption ${key}#${idx}: still present`); continue; }
      const [next, note] = rawSwap(text, t, nv, `caption ${key}#${idx}`, 1);
      text = next; notes.push(note);
    }
  }
  if (failures) { report.push([id, notes]); continue; }

  const newRaw = Buffer.from(text, 'utf8');
  const henryLeft = (text.match(HENRY) || []).length;
  const capsLeft = id === 'enc' ? (text.match(new RegExp(CAPTION, 'giu')) || []).length : 0;
  if (henryLeft || capsLeft) { failures++; notes.push(`✗ still present: henry=${henryLeft} captions=${capsLeft}`); report.push([id, notes]); continue; }
  if (newRaw.equals(zlib.gunzipSync(gz))) { report.push([id, [...notes, '· no change']]); continue; }

  const newGz = zlib.gzipSync(newRaw, { level: 9 });
  const newHash = sha1_16(newGz);
  pending.push({ id, file, newGz, newHash, bytes: newRaw.length, gzLen: newGz.length,
                 before: Buffer.byteLength(raw, 'utf8'), after: newRaw.length, notes });
}

if (failures) {
  console.error('\nFAILED — no files written.');
  for (const [id, n] of report) console.error(' ' + id + ': ' + n.join(' · '));
  for (const p of pending) console.error(' ' + p.id + ': ' + p.notes.join(' · '));
  process.exit(1);
}
if (!DRY) for (const p of pending) {
  fs.writeFileSync(p.file, p.newGz);
  const b = byId[p.id];
  b.bytes = p.bytes; b.gz = p.gzLen; b.hash = p.newHash;
}
const changed = pending;
if (changed.length && !DRY) {
  man.version = sha1_16(Buffer.from(man.bundles.map(b => b.id + ':' + b.hash).join('|')));
  fs.writeFileSync(MAN, JSON.stringify(man));
}
for (const [id, n] of report) console.log(id.padEnd(16), n.join(' · '));
for (const p of pending) console.log(p.id.padEnd(16), p.notes.join(' · ') + ` · ${DRY ? 'would write' : 'written'} ${p.before}→${p.after}B · hash ${p.newHash}`);
console.log(`\n${DRY ? 'dry run' : 'done'}: ${changed.length} bundle(s) ${DRY ? 'to change' : 'changed'} · manifest version ${man.version}`);
