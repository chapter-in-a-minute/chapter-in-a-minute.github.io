#!/usr/bin/env node
/* يبني بيانات أسبوع الآلام لتطبيق «تسبيح» من داتا تطبيق «عظات يومية» (كاتامارس).
   نسخة كاملة: الساعات وقراءاتها بنصها + التأمل + هدف اليوم + العظات المختارة + سند كل عنصر.

   الاستخدام:
     node tools/build-pascha-week.mjs [--kat ../katamares] [--year 2027] [--out data/pascha-week]

   المدخلات من كاتامارس: data/days.json · data/verses.json · data/med.json · data/goals.json ·
   data/sermons/<التاريخ>.json. المخرجات: data/pascha-week/<اليوم>.json + index.json. */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i > -1 ? args[i + 1] : d; };
const KAT = path.resolve(opt('kat', '../katamares'));
const YEAR = +opt('year', '2027');
const OUT = path.resolve(opt('out', 'data/pascha-week'));

/* ---------------- تقويم ---------------- */
const C_MONTHS = ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبه', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'النسيء'];
const G_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EPOCH = 103605;
const gLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
function gToDay(y, m, d) {
  const cum = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const py = y - 1;
  return py * 365 + Math.floor(py / 4) - Math.floor(py / 100) + Math.floor(py / 400) + cum[m - 1] + (m > 2 && gLeap(y) ? 1 : 0) + d;
}
function dayToG(n) {
  const d0 = n - 1;
  const n400 = Math.floor(d0 / 146097), r1 = d0 - n400 * 146097;
  const n100 = Math.min(3, Math.floor(r1 / 36524)), r2 = r1 - n100 * 36524;
  const n4 = Math.floor(r2 / 1461), r3 = r2 - n4 * 1461;
  const n1 = Math.min(3, Math.floor(r3 / 365)), r4 = r3 - n1 * 365;
  const y = n400 * 400 + n100 * 100 + n4 * 4 + n1 + 1;
  const ml = [31, gLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let m = 0, r = r4; while (r >= ml[m]) { r -= ml[m]; m++; }
  return { y, m: m + 1, d: r + 1 };
}
const cToDay = (y, m, d) => EPOCH - 1 + 365 * (y - 1) + Math.floor(y / 4) + 30 * (m - 1) + d;
function dayToC(n) {
  const y = Math.floor((4 * (n - EPOCH) + 1463) / 1461);
  const m = Math.floor((n - cToDay(y, 1, 1)) / 30) + 1;
  return { y, m, d: n - cToDay(y, m, 1) + 1 };
}
function easterDay(gy) {                        // نفس حساب seasons.js في كاتامارس
  const a = gy % 4, b = gy % 7, c = gy % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const jm = Math.floor((d + e + 114) / 31), jd = ((d + e + 114) % 31) + 1;
  return gToDay(gy, jm, jd) + 13;
}
const WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const isoOf = n => { const g = dayToG(n); return `${g.y}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`; };

/* ---------------- قراءة داتا كاتامارس ---------------- */
const J = f => JSON.parse(fs.readFileSync(path.join(KAT, 'data', f), 'utf8'));
const D = J('days.json');
const V = J('verses.json');
const M = J('med.json');
const G = J('goals.json');
const STR = D.strings, BOOKS = D.books;
const MIN_DAY = gToDay(...D.start.split('-').map(Number));
const dayIndex = n => n - MIN_DAY;

const str = i => (i == null ? '' : (STR[i] == null ? '' : STR[i]));
const PSALM = 19;
const FEM = ['النبوة'];
const ORD_M = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
const ORD_F = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشر', 'الثانية عشر'];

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
/* نص الآيات كما يقرأه كاتامارس بالحرف: نفس التوسيع ونفس ترتيب المصدر ونفس منع التكرار */
function versesOf(p) {
  const bk = V[String(p[0])];
  if (!bk) return [];
  const out = [], seen = new Set();
  let last = null;
  for (const [c, a, z] of parseRef(p[2])) {
    const ch = bk[String(c)];
    if (!ch) continue;
    const maxV = Math.max(...Object.keys(ch).map(Number));
    const zz = z >= 999 ? maxV : z;
    for (let v = a; v <= zz; v++) {
      if (!ch[String(v)] || seen.has(c + ':' + v)) continue;
      seen.add(c + ':' + v);
      out.push({ ch: c, v, t: ch[String(v)], brk: last !== null && c !== last });
      last = c;
    }
  }
  return out;
}
const refText = p => (BOOKS[String(p[0])] || '') + ' ' + p[2].replace(/:/g, ': ').replace(/\s*-\s*/g, '-').replace(/\s*,\s*/g, '، ');

function labelOf(sub, rd) {
  const nm = str(sub[0]);
  if (!nm && rd[2].every(p => p[0] !== PSALM)) return 'النبوة';
  if (nm.includes('المزمور') && nm.includes('الإنجيل')) {
    if (rd[2].every(p => p[0] === PSALM)) return 'المزمور';
    if (!rd[2].some(p => p[0] === PSALM)) return 'الإنجيل';
  }
  return nm || 'قراءة';
}

/* ---------------- بناء يوم ---------------- */
function buildDay(dayNo, meta) {
  const blk = D.blocks[D.days[dayIndex(dayNo)]];
  const title = str(blk[0]) || meta.fallback;
  const hours = [];
  for (const sec of blk[2]) {
    const hName = str(sec[0]) || 'القراءات';
    const items = [];
    for (const sub of sec[1]) for (const rd of sub[1]) items.push({ sub, rd });
    const count = new Map();
    items.forEach(it => { const l = labelOf(it.sub, it.rd); count.set(l, (count.get(l) || 0) + 1); });
    const seen = new Map();
    const readings = items.map(it => {
      let label = labelOf(it.sub, it.rd);
      if (count.get(label) > 1) {                       // نفس تسمية كاتامارس: المزمور الأول، الإنجيل الأول…
        const i = seen.get(label) || 0; seen.set(label, i + 1);
        const ords = FEM.includes(label) ? ORD_F : ORD_M;
        label = label + ' ' + (ords[i] || (i + 1));
      }
      const ps = it.rd[2].map(p => {
        const meds = M[String(p[0]) + '|' + p[2]] || null;
        return { book: BOOKS[String(p[0])] || '', ref: p[2], refText: refText(p), verses: versesOf(p), med: meds };
      });
      const med = [];
      ps.forEach(p => { if (p.med) med.push(p.med); });
      return {
        label,
        slot: str(it.sub[0]) || label,
        ref: ps.map(p => p.refText).join(' · '),
        refNum: ps.map(p => p.ref).join(' · '),
        intro: str(it.rd[0]),
        outro: str(it.rd[1]),
        passages: ps.map(p => ({ book: p.book, ref: p.ref, refText: p.refText, verses: p.verses })),
        med: med.length ? med : null,
        hasText: ps.some(p => p.verses.length > 0)
      };
    });
    hours.push({ id: 'h' + (hours.length + 1), name: hName, readings });
  }

  const iso = isoOf(dayNo);
  const g = dayToG(dayNo), c = dayToC(dayNo);
  const gd = G.days[iso] || null;
  const goal = gd ? {
    text: gd.goal || '',
    direction: gd.direction || '',
    label: gd.label || '',
    month: gd.month || '',
    monthText: (gd.month && G.month_goals && G.month_goals[gd.month]) || '',
    elements: (gd.elements || []).map(e => ({
      slot: e.slot || '', ref: e.ref || '', refNum: e.ref_num || '', text: e.text || '',
      support: {
        type: (e.support && e.support.type) || 'none',
        father: (e.support && e.support.father) || '',
        work: (e.support && e.support.work) || '',
        range: (e.support && e.support.range) || '',
        source: (e.support && e.support.source) || '',
        quote: (e.support && e.support.quote) || ''
      }
    }))
  } : null;

  const sfile = path.join(KAT, 'data', 'sermons', iso + '.json');
  const sm = fs.existsSync(sfile) ? JSON.parse(fs.readFileSync(sfile, 'utf8')) : null;
  const sermons = ((sm && sm.sel && sm.sel.sermons) || []).map(s => ({
    t: s.t || '', m: s.m || '',
    items: (s.items || []).map(it => ({
      slot: it.slot || '', ref: it.ref || '', verse: it.v || '', gl: it.gl || '',
      x: it.x || '', q: it.q || '', fa: it.fa || ''
    }))
  }));

  const readings = hours.reduce((n, h) => n + h.readings.length, 0);
  const withMed = hours.reduce((n, h) => n + h.readings.filter(r => r.med && r.med.length).length, 0);
  const withText = hours.reduce((n, h) => n + h.readings.filter(r => r.hasText).length, 0);
  const support = (goal ? goal.elements : []).filter(e => e.support.type === 'father').length;

  return {
    id: meta.id,
    order: meta.order,
    inWeek: meta.inWeek,
    title,
    iso,
    gregorian: `${g.d} ${G_MONTHS[g.m - 1]} ${g.y}`,
    gregorianShort: `${g.d} ${G_MONTHS[g.m - 1]}`,
    coptic: `${c.d} ${C_MONTHS[c.m - 1]} ${c.y}`,
    weekday: WEEKDAYS[(gToDay(g.y, g.m, g.d) % 7)],
    hours, goal, sermons,
    counts: {
      hours: hours.length, readings, withText, withMed,
      goalElements: goal ? goal.elements.length : 0, withSupport: support,
      noSupport: goal ? goal.elements.length - support : 0,
      sermons: sermons.length,
      sermonItems: sermons.reduce((n, s) => n + s.items.length, 0)
    }
  };
}

const DAYS = [
  { k: -8, id: 'lazarus', inWeek: false, fallback: 'سبت لعازر' },
  { k: -7, id: 'palm', inWeek: true, fallback: 'أحد الشعانين' },
  { k: -6, id: 'mon', inWeek: true, fallback: 'اثنين البصخة' },
  { k: -5, id: 'tue', inWeek: true, fallback: 'ثلاثاء البصخة' },
  { k: -4, id: 'wed', inWeek: true, fallback: 'أربعاء البصخة' },
  { k: -3, id: 'thu', inWeek: true, fallback: 'خميس العهد' },
  { k: -2, id: 'fri', inWeek: true, fallback: 'الجمعة العظيمة' },
  { k: -1, id: 'sat', inWeek: true, fallback: 'سبت النور' }
];

const E = easterDay(YEAR);
fs.mkdirSync(OUT, { recursive: true });
const built = [];
DAYS.forEach((d, i) => {
  const day = buildDay(E + d.k, { id: d.id, order: i + 1, inWeek: d.inWeek, fallback: d.fallback });
  fs.writeFileSync(path.join(OUT, d.id + '.json'), JSON.stringify(day) + '\n');
  built.push(day);
});

const tot = built.reduce((a, d) => ({
  readings: a.readings + d.counts.readings, withMed: a.withMed + d.counts.withMed,
  goal: a.goal + d.counts.goalElements, support: a.support + d.counts.withSupport,
  sermons: a.sermons + d.counts.sermons, items: a.items + d.counts.sermonItems,
  hours: a.hours + d.counts.hours
}), { readings: 0, withMed: 0, goal: 0, support: 0, sermons: 0, items: 0, hours: 0 });

const index = {
  year: YEAR,
  easter: isoOf(E),
  week: { from: built[1].iso, to: built[built.length - 1].iso },
  days: built.map(d => ({
    id: d.id, title: d.title, iso: d.iso, coptic: d.coptic, gregorian: d.gregorian, gregorianShort: d.gregorianShort,
    weekday: d.weekday, inWeek: d.inWeek, counts: d.counts
  })),
  counters: tot
};
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index) + '\n');

/* ---------------- تقرير ---------------- */
const pad = (s, n) => { s = String(s); return s + ' '.repeat(Math.max(0, n - s.length)); };
console.log(`أسبوع الآلام ${YEAR} — عيد القيامة ${index.easter} · ${built.length} يوم (${built.filter(d => d.inWeek).length} في الأسبوع + ${built.filter(d => !d.inWeek).length} خارجه)`);
console.log(pad('اليوم', 16) + pad('الساعات', 8) + pad('قراءات', 8) + pad('بنص', 6) + pad('تأمل', 6) + pad('هدف', 6) + pad('سند', 6) + pad('عظات', 6) + 'عناصر');
built.forEach(d => {
  console.log(pad(d.title, 16) + pad(d.counts.hours, 8) + pad(d.counts.readings, 8) + pad(d.counts.withText, 6) +
    pad(d.counts.withMed, 6) + pad(d.counts.goalElements, 6) + pad(d.counts.withSupport, 6) + pad(d.counts.sermons, 6) + d.counts.sermonItems);
});
console.log(pad('الإجمالي', 16) + pad(tot.hours, 8) + pad(tot.readings, 8) + pad('', 6) + pad(tot.withMed, 6) + pad(tot.goal, 6) + pad(tot.support, 6) + pad(tot.sermons, 6) + tot.items);
console.log(`المخرجات: ${path.relative(process.cwd(), OUT)}`);
