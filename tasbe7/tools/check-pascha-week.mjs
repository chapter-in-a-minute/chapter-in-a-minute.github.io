#!/usr/bin/env node
/* فحص آلي: يقارن ملفات أسبوع الآلام في «تسبيح» بالمصدر في «عظات يومية» (كاتامارس) حقلًا بحقل.
   مفيش عيّنة يدوية: كل يوم، وكل ساعة، وكل قراءة، وكل آية، وكل نقطة تأمل، وكل عنصر هدف،
   وكل عظة وعنصر جواها — بيتقارنوا بالمصدر. أي فرق واحد بيطلّع FAIL وكود خروج 1.

   الاستخدام: node tools/check-pascha-week.mjs [--kat ../katamares] [--dir data/pascha-week] [--year 2027] */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i > -1 ? args[i + 1] : d; };
const KAT = path.resolve(opt('kat', '../katamares'));
const DIR = path.resolve(opt('dir', 'data/pascha-week'));
const YEAR = +opt('year', '2027');

const gLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
function gToDay(y, m, d) {
  const cum = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const py = y - 1;
  return py * 365 + Math.floor(py / 4) - Math.floor(py / 100) + Math.floor(py / 400) + cum[m - 1] + (m > 2 && gLeap(y) ? 1 : 0) + d;
}
function easterDay(gy) {
  const a = gy % 4, b = gy % 7, c = gy % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const jm = Math.floor((d + e + 114) / 31), jd = ((d + e + 114) % 31) + 1;
  return gToDay(gy, jm, jd) + 13;
}
const J = f => JSON.parse(fs.readFileSync(path.join(KAT, 'data', f), 'utf8'));
const D = J('days.json'), V = J('verses.json'), M = J('med.json'), G = J('goals.json');
const MIN_DAY = gToDay(...D.start.split('-').map(Number));
const str = i => (i == null || D.strings[i] == null ? '' : D.strings[i]);
const PSALM = 19, BOOKS = D.books;

function parseRef(ref) {
  const out = [];
  let m = String(ref).match(/^(\d+):(\d+)-(\d+):(\d+)$/);
  if (m) {
    const c1 = +m[1], v1 = +m[2], c2 = +m[3], v2 = +m[4];
    for (let c = c1; c <= c2; c++) out.push([c, c === c1 ? v1 : 1, c === c2 ? v2 : 999]);
    return out;
  }
  m = String(ref).match(/^(\d+):(.+)$/);
  if (!m) return out;
  for (const part of m[2].split(',')) {
    const r = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (r) out.push([+m[1], +r[1], r[2] ? +r[2] : +r[1]]);
  }
  return out;
}
function srcVerses(p) {                        // نص المصدر لكل موضع: قائمة "إصحاح:عدد|نص"
  const bk = V[String(p[0])];
  const out = [], seen = new Set();
  if (!bk) return out;
  for (const [c, a, z] of parseRef(p[2])) {
    const ch = bk[String(c)];
    if (!ch) continue;
    const maxV = Math.max(...Object.keys(ch).map(Number));
    const zz = z >= 999 ? maxV : z;
    for (let v = a; v <= zz; v++) {
      if (!ch[String(v)] || seen.has(c + ':' + v)) continue;
      seen.add(c + ':' + v);
      out.push(c + ':' + v + '|' + ch[String(v)]);
    }
  }
  return out;
}

const DAYS = [['lazarus', -8], ['palm', -7], ['mon', -6], ['tue', -5], ['wed', -4], ['thu', -3], ['fri', -2], ['sat', -1]];
const E = easterDay(YEAR);
const fails = [];
const fail = (m) => fails.push(m);

const rows = [];
const tot = { h: 0, r: 0, v: 0, med: 0, gel: 0, gsup: 0, ser: 0, sit: 0 };

for (const [id, k] of DAYS) {
  const f = path.join(DIR, id + '.json');
  if (!fs.existsSync(f)) { fail(`${id}: الملف مش موجود`); continue; }
  const B = JSON.parse(fs.readFileSync(f, 'utf8'));
  const dayNo = E + k;
  const blk = D.blocks[D.days[dayNo - MIN_DAY]];
  const title = str(blk[0]);
  if (B.title !== title) fail(`${id}: العنوان «${B.title}» ≠ المصدر «${title}»`);

  let sr = 0, sv = 0, smed = 0;
  if ((B.hours || []).length !== blk[2].length) fail(`${id}: عدد الساعات ${B.hours.length} ≠ المصدر ${blk[2].length}`);
  blk[2].forEach((sec, hi) => {
    const hName = str(sec[0]) || 'القراءات';
    const bh = (B.hours || [])[hi];
    if (!bh) return;
    if (bh.name !== hName) fail(`${id}/${hName}: اسم الساعة «${bh.name}» ≠ المصدر`);
    const items = [];
    for (const sub of sec[1]) for (const rd of sub[1]) items.push(rd);
    if ((bh.readings || []).length !== items.length) fail(`${id}/${hName}: عدد القراءات ${bh.readings.length} ≠ المصدر ${items.length}`);
    items.forEach((rd, ri) => {
      const br = (bh.readings || [])[ri];
      if (!br) return;
      sr++;
      /* المرجع زي المصدر بالحرف */
      const expRef = rd[2].map(p => (BOOKS[String(p[0])] || '') + ' ' + p[2].replace(/:/g, ': ').replace(/\s*-\s*/g, '-').replace(/\s*,\s*/g, '، ')).join(' · ');
      if (br.ref !== expRef) fail(`${id}/${hName}#${ri + 1}: المرجع «${br.ref}» ≠ المصدر «${expRef}»`);
      if (br.intro !== str(rd[0])) fail(`${id}/${hName}#${ri + 1}: مقدمة القراءة مختلفة عن المصدر`);
      if (br.outro !== str(rd[1])) fail(`${id}/${hName}#${ri + 1}: ختام القراءة مختلف عن المصدر`);
      /* النص: كل آية بنصها، بنفس الترتيب */
      if ((br.passages || []).length !== rd[2].length) fail(`${id}/${hName}#${ri + 1}: عدد المواضع مختلف عن المصدر`);
      rd[2].forEach((p, pi) => {
        const bp = (br.passages || [])[pi] || { verses: [] };
        const exp = srcVerses(p);
        const got = (bp.verses || []).map(v => v.ch + ':' + v.v + '|' + v.t);
        sv += exp.length;
        if (exp.length !== got.length) fail(`${id}/${hName}#${ri + 1} «${p[2]}»: عدد الآيات ${got.length} ≠ المصدر ${exp.length}`);
        for (let i = 0; i < Math.min(exp.length, got.length); i++) if (exp[i] !== got[i]) { fail(`${id}/${hName}#${ri + 1} «${p[2]}»: الآية ${i + 1} مختلفة عن المصدر`); break; }
        /* التأمل: نص المصدر لنفس الموضع */
        const sm = M[String(p[0]) + '|' + p[2]];
        if (sm && !((br.med || []).includes(sm))) fail(`${id}/${hName}#${ri + 1} «${p[2]}»: نقطة التأمل مش موجودة`);
      });
      if (br.med) smed++;
    });
  });

  /* هدف اليوم */
  const gd = G.days[B.iso];
  if (!gd) { if (B.goal) fail(`${id}: هدف اليوم موجود في تسبيح ومش في المصدر`); }
  else {
    if (!B.goal) fail(`${id}: هدف اليوم ناقص`);
    else {
      if (B.goal.text !== (gd.goal || '')) fail(`${id}: نص هدف اليوم مختلف`);
      if (B.goal.direction !== (gd.direction || '')) fail(`${id}: اتجاه هدف اليوم مختلف`);
      if ((B.goal.elements || []).length !== (gd.elements || []).length) fail(`${id}: عدد عناصر الهدف ${B.goal.elements.length} ≠ المصدر ${gd.elements.length}`);
      (gd.elements || []).forEach((e, i) => {
        const b = (B.goal.elements || [])[i];
        if (!b) return;
        if (b.slot !== (e.slot || '')) fail(`${id}/هدف#${i + 1}: الموضع مختلف`);
        if (b.ref !== (e.ref || '')) fail(`${id}/هدف#${i + 1}: المرجع مختلف`);
        if (b.text !== (e.text || '')) fail(`${id}/هدف#${i + 1}: نص العنصر مختلف`);
        const s = e.support || {};
        ['type', 'father', 'work', 'range', 'source', 'quote'].forEach(kk => {
          if (b.support[kk] !== (s[kk] || '')) fail(`${id}/هدف#${i + 1}: سند «${kk}» مختلف عن المصدر`);
        });
      });
    }
  }

  /* العظات */
  const sfile = path.join(KAT, 'data', 'sermons', B.iso + '.json');
  const sm = fs.existsSync(sfile) ? JSON.parse(fs.readFileSync(sfile, 'utf8')) : null;
  const srcSerm = (sm && sm.sel && sm.sel.sermons) || [];
  if ((B.sermons || []).length !== srcSerm.length) fail(`${id}: عدد العظات ${(B.sermons || []).length} ≠ المصدر ${srcSerm.length}`);
  srcSerm.forEach((s, i) => {
    const b = (B.sermons || [])[i];
    if (!b) return;
    if (b.t !== (s.t || '')) fail(`${id}/عظة#${i + 1}: العنوان مختلف`);
    if (b.m !== (s.m || '')) fail(`${id}/عظة#${i + 1}: الفكرة مختلفة`);
    if ((b.items || []).length !== (s.items || []).length) fail(`${id}/عظة#${i + 1}: عدد العناصر ${b.items.length} ≠ المصدر ${(s.items || []).length}`);
    (s.items || []).forEach((it, j) => {
      const bi = (b.items || [])[j];
      if (!bi) return;
      const pairs = [['slot', it.slot], ['ref', it.ref], ['verse', it.v], ['gl', it.gl], ['x', it.x], ['q', it.q], ['fa', it.fa]];
      pairs.forEach(([kk, vv]) => { if (bi[kk] !== (vv || '')) fail(`${id}/عظة#${i + 1}/عنصر${j + 1}: «${kk}» مختلف`); });
    });
  });

  const gel = (B.goal && B.goal.elements ? B.goal.elements.length : 0);
  const gsup = (B.goal && B.goal.elements ? B.goal.elements.filter(e => e.support.type === 'father').length : 0);
  const ser = (B.sermons || []).length;
  const sit = (B.sermons || []).reduce((n, s) => n + s.items.length, 0);
  tot.h += (B.hours || []).length; tot.r += sr; tot.v += sv; tot.med += smed; tot.gel += gel; tot.gsup += gsup; tot.ser += ser; tot.sit += sit;
  rows.push({ id, title: B.title, hours: (B.hours || []).length, srcHours: blk[2].length, readings: sr, verses: sv, med: smed, gel, gsup, ser, sit });
}

/* الفهرس والبحث */
const IDX = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
const app = JSON.parse(fs.readFileSync(path.resolve(opt('app', 'data/index.json')), 'utf8'));
const psec = (app.sections || []).find(s => s.id === 'pascha');
if (!psec) fail('data/index.json: قسم البصخة مش موجود');
else {
  if ((psec.parts || []).length !== IDX.days.length) fail(`data/index.json: ${psec.parts.length} يوم ≠ ${IDX.days.length}`);
  IDX.days.forEach((d, i) => {
    const p = psec.parts[i];
    if (!p || p.id !== d.id) fail(`data/index.json: اليوم ${i + 1} («${d.id}») مش مطابق`);
    else if (p.kind !== 'pday') fail(`data/index.json: اليوم ${d.id} نوعه «${p.kind}» مش pday`);
  });
}
const SEARCH = JSON.parse(fs.readFileSync(path.resolve(opt('search', 'data/search.json')), 'utf8'));
const sp = SEARCH.filter(x => x.s === 'pascha');
const want = IDX.days.length + IDX.days.reduce((n, d) => n + d.counts.readings + d.counts.sermons, 0);
if (sp.length !== want) fail(`data/search.json: مدخلات البصخة ${sp.length} ≠ المتوقع ${want}`);
if (sp.some(x => !x.pd)) fail('data/search.json: مدخل بصخة من غير رابط صفحة اليوم (pd)');
/* الـSW لازم يخزّن كل ملفات الأسبوع */
const SW = fs.readFileSync(path.resolve(opt('sw', 'sw.js')), 'utf8');
IDX.days.forEach(d => { if (!SW.includes(`./data/pascha-week/${d.id}.json`)) fail(`sw.js: ${d.id}.json مش في قايمة الأوفلاين`); });
if (!SW.includes('./data/pascha-week/index.json')) fail('sw.js: فهرس الأسبوع مش في قايمة الأوفلاين');
if (!SW.includes('./pascha.css')) fail('sw.js: pascha.css مش في قايمة الأوفلاين');

/* التقرير */
const pad = (s, n) => { s = String(s); return s + ' '.repeat(Math.max(0, n - s.length)); };
console.log('فحص أسبوع الآلام — المصدر (عظات يومية) مقابل تسبيح');
console.log(pad('اليوم', 15) + pad('ساعات', 8) + pad('قراءات', 8) + pad('آيات', 7) + pad('تأمل', 6) + pad('هدف', 6) + pad('سند', 5) + pad('عظات', 6) + 'عناصر');
rows.forEach(r => console.log(pad(r.title, 15) + pad(r.hours + '/' + r.srcHours, 8) + pad(r.readings, 8) + pad(r.verses, 7) + pad(r.med, 6) + pad(r.gel, 6) + pad(r.gsup, 5) + pad(r.ser, 6) + r.sit));
console.log(pad('الإجمالي', 15) + pad(tot.h, 8) + pad(tot.r, 8) + pad(tot.v, 7) + pad(tot.med, 6) + pad(tot.gel, 6) + pad(tot.gsup, 5) + pad(tot.ser, 6) + tot.sit);
console.log('');
if (fails.length) {
  console.log(`FAIL — ${fails.length} فرق:`);
  fails.slice(0, 60).forEach(f => console.log('  - ' + f));
  if (fails.length > 60) console.log(`  … و${fails.length - 60} غيرها`);
  process.exit(1);
}
console.log('PASS — كل الأيام والساعات والقراءات والآيات والتأمل وهدف اليوم والعظات مطابقة للمصدر، والفهرس والبحث والأوفلاين مظبوطين.');
