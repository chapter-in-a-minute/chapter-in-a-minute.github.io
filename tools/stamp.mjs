#!/usr/bin/env node
// stamp.mjs — يزامن الختم والأرقام المكتوبة في الصفحة مع الملفات نفسها.
// ١) <meta name="app-build"> في index.html مع BUILD اللي في sw.js.
// ٢) سطر الأرقام في defa3iyat/app.js (شبهات الإصحاحات / بنود المحاور) مع العدّ الفعلي.
// الهدف: ما فيش رقم مكتوب بالإيد، والرقم الغلط يوقف البيلد.
// الاستخدام:
//   node tools/stamp.mjs --dir .            # يظبط الختم والأرقام
//   node tools/stamp.mjs --dir . --check    # يفحص بس، ويفشل لو مش متطابقين
import fs from 'node:fs';

const args = process.argv.slice(2);
const dirIdx = args.indexOf('--dir');
const root = dirIdx >= 0 ? args[dirIdx + 1] : '.';
const checkOnly = args.includes('--check');

// ===== ٠) توليد الختم وقت البناء (مش sed على رقم ثابت) =====
// الاستخدام: node tools/stamp.mjs --dir . --bump chapter
// يكتب ختم جديد <prefix>-YYYYMMDD-HHMM بتوقيت القاهرة في sw.js (BUILD) و index.html مع بعض،
// فمستحيل الاتنين يختلفوا، ومفيش رقم بيتكتب بالإيد.
const STAMP_RE = [
  /const BUILD = '([^']+)';/,
  /const V='([^']+)';/,
  /var VERSION = '([^']+)';/,
  /const VERSION = '([^']+)';/,
  /var BUILD = '([^']+)';/,
];
const bumpIdx = args.indexOf('--bump');
if (bumpIdx >= 0) {
  const prefix = args[bumpIdx + 1];
  if (!prefix || prefix.startsWith('--')) { console.error('stamp: --bump محتاج اسم التطبيق، مثال: --bump chapter'); process.exit(2); }
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
  }).formatToParts(new Date());
  const g = (t) => (parts.find((x) => x.type === t) || {}).value;
  /* ٢١ ديسمبر ٢٠٢٦: الثواني + حارس ضد التكرار.
     البصمة داخلة في اسم كاش القشرة (sw.js: SHELL='ekhah-shell-'+BUILD) وفي مفتاح كل طلب،
     فنشرين في نفس الدقيقة كانوا بيدّوا نفس المفتاح والعميل يفضل على القشرة القديمة. */
  let stamp = `${prefix}-${g('year')}${g('month')}${g('day')}-${g('hour')}${g('minute')}${g('second')}`;
  {
    const swNow = fs.existsSync(root + '/sw.js') ? fs.readFileSync(root + '/sw.js', 'utf8') : '';
    const cur = (swNow.match(/const BUILD = '([^']+)';/) || swNow.match(/const V='([^']+)';/) || [])[1];
    const seen = /const PREV = \[([^\]]*)\]/.test(swNow) ? swNow.match(/const PREV = \[([^\]]*)\]/)[1] : '';
    if (cur === stamp || seen.indexOf("'" + stamp + "'") >= 0) {
      stamp = stamp + '-' + Date.now().toString(36).slice(-4);
    }
  }
  const swP = root + '/sw.js';
  const htmlP = root + '/index.html';
  const revP = root + '/revision-manifest.json';
  let wrote = [];
  /* ٢١ ديسمبر ٢٠٢٦: أي صيغة بصمة، أي تطبيق. قبل كده كان بيعرف BUILD وV بس،
     وbida3 بيستخدم VERSION فكان لازم ضبط يدوي — والضبط اليدوي هو اللي بيفتح باب التكرار. */
  let oldStamp = null;
  if (fs.existsSync(swP)) {
    let swSrc = fs.readFileSync(swP, 'utf8');
    const re = STAMP_RE.find((r) => r.test(swSrc));
    if (!re) { console.error('stamp: no build stamp found in sw.js (tried BUILD / V / VERSION)'); process.exit(2); }
    oldStamp = (swSrc.match(re) || [])[1] || null;
    swSrc = swSrc.replace(re, re.source.replace('([^\']+)', stamp).replace(/\\/g, ''));
    fs.writeFileSync(swP, swSrc);
    wrote.push('sw.js');
  }
  let hSrc = fs.readFileSync(htmlP, 'utf8');
  const reB = /<meta name="app-build" content="([^"]*)">/;
  if (!reB.test(hSrc)) { console.error('stamp: <meta name="app-build"> not found in index.html'); process.exit(2); }
  hSrc = hSrc.replace(reB, `<meta name="app-build" content="${stamp}">`);
  fs.writeFileSync(htmlP, hSrc);
  wrote.push('index.html');
  if (oldStamp && fs.existsSync(revP)) {
    const revSrc = fs.readFileSync(revP, 'utf8');
    if (revSrc.indexOf(oldStamp) >= 0) {
      fs.writeFileSync(revP, revSrc.split(oldStamp).join(stamp));
      wrote.push('revision-manifest.json');
    }
  }
  console.log(`stamp: NEW ${stamp} -> ${wrote.join(' + ')}`);
}

let failed = false;

// ===== ١) ختم البيلد =====
const swPath = root + '/sw.js';
const htmlPath = root + '/index.html';
const sw = fs.readFileSync(swPath, 'utf8');
const m = STAMP_RE.map((r) => sw.match(r)).find(Boolean) || null;
if (!m) { console.error('stamp: BUILD (or V) not found in sw.js'); process.exit(2); }
const build = m[1];

let h = fs.readFileSync(htmlPath, 'utf8');
const re = /<meta name="app-build" content="([^"]*)">/;
const cur = h.match(re);
if (!cur) { console.error('stamp: <meta name="app-build"> not found in index.html'); process.exit(2); }

if (cur[1] === build) {
  console.log('stamp: in sync — ' + build);
} else if (checkOnly) {
  console.error(`stamp: MISMATCH — app-build="${cur[1]}" BUILD="${build}"`);
  failed = true;
} else {
  h = h.replace(re, `<meta name="app-build" content="${build}">`);
  fs.writeFileSync(htmlPath, h);
  console.log(`stamp: app-build ${cur[1]} -> ${build}`);
}

// ===== ٢) أرقام الدفاعيات =====
// الرقم ما يتكتبش بالإيد: يتحسب من data/axis/*.json و data/b/*.json.
const AR = '٠١٢٣٤٥٦٧٨٩';
const toAr = (n) => String(n).replace(/[0-9]/g, (d) => AR[+d]);
const dfDir = root + '/defa3iyat';
if (fs.existsSync(dfDir + '/app.js')) {
  const axisDir = dfDir + '/data/axis';
  let axisTotal = 0;
  for (const f of fs.readdirSync(axisDir)) {
    if (!f.endsWith('.json')) continue;
    axisTotal += (JSON.parse(fs.readFileSync(axisDir + '/' + f, 'utf8')).items || []).length;
  }
  let objTotal = 0;
  const bDir = dfDir + '/data/b';
  for (const f of fs.readdirSync(bDir)) {
    if (!f.endsWith('.json')) continue;
    const items = JSON.parse(fs.readFileSync(bDir + '/' + f, 'utf8')).items || {};
    for (const k of Object.keys(items)) {
      const it = items[k];
      if (it && it.objection && !it.doctrine) objTotal++;
    }
  }
  const appPath = dfDir + '/app.js';
  let app = fs.readFileSync(appPath, 'utf8');
  const leadRe = /(h \+= '<p class="df-lead">)([^<]*)(<\/p>';)/;
  const lm = app.match(leadRe);
  if (!lm) { console.error('stamp: df-lead line not found in defa3iyat/app.js'); process.exit(2); }
  /* أرقام لاتينية (قاعدة أبونا: كل الأرقام إنجليزي إلا أرقام الآيات) — ١٧ ديسمبر ٢٠٢٦ */
  const want = `${objTotal} شبهة على الإصحاحات · ${axisTotal} في المحاور — من مدخل «آيات»`;
  if (lm[2] === want) {
    console.log('stamp: defa3iyat counts in sync — ' + objTotal + ' / ' + axisTotal);
  } else if (checkOnly) {
    console.error(`stamp: DEFAIYAT COUNT MISMATCH — page="${lm[2]}" actual="${want}"`);
    failed = true;
  } else {
    app = app.replace(leadRe, lm[1] + want + lm[3]);
    fs.writeFileSync(appPath, app);
    console.log('stamp: defa3iyat counts -> ' + want);
  }
}

// ===== ٣) عدد بنود كل محور على الكروت (data/axes.json) =====
// الكارت لازم يقول عدد البنود اللي في data/axis/N.json بالظبط.
if (fs.existsSync(dfDir + '/data/axes.json')) {
  const axPath = dfDir + '/data/axes.json';
  const axRaw = fs.readFileSync(axPath, 'utf8');
  const axesDoc = JSON.parse(axRaw);
  const real = {};
  const axisDir2 = dfDir + '/data/axis';
  for (const f of fs.readdirSync(axisDir2)) {
    if (!f.endsWith('.json')) continue;
    const d = JSON.parse(fs.readFileSync(axisDir2 + '/' + f, 'utf8'));
    real[d.id] = { n: (d.items || []).length, title: d.title, nField: d.n };
  }
  let axesDirty = false;
  const problems = [];
  for (const ax of axesDoc.axes || []) {
    const r = real[ax.id];
    if (!r) { problems.push('axis ' + ax.id + ': no data/axis/' + ax.id + '.json'); continue; }
    if (r.nField !== r.n) problems.push('axis ' + ax.id + ': n field ' + r.nField + ' != items ' + r.n);
    if (r.title && ax.title !== r.title) problems.push('axis ' + ax.id + ': title mismatch "' + ax.title + '" vs "' + r.title + '"');
    if (ax.n !== r.n) { problems.push('axes.json axis ' + ax.id + ': badge ' + ax.n + ' != items ' + r.n); ax.n = r.n; axesDirty = true; }
  }
  if (problems.length) {
    for (const p of problems) console.error('stamp: ' + p);
    if (checkOnly) failed = true;
  }
  if (axesDirty && !checkOnly) {
    fs.writeFileSync(axPath, JSON.stringify(axesDoc) + '\n');
    console.log('stamp: data/axes.json badges synced');
  } else if (!problems.length) {
    console.log('stamp: axis badges in sync');
  }
}

// ===== ٤) items_total في data/build.json = مجموع بنود المحاور (مش مكتوب بإيد) =====
if (fs.existsSync(dfDir + '/data/build.json')) {
  const bp = dfDir + '/data/build.json';
  const bd = JSON.parse(fs.readFileSync(bp, 'utf8'));
  const axisDir3 = dfDir + '/data/axis';
  let total = 0;
  for (const f of fs.readdirSync(axisDir3)) {
    if (!f.endsWith('.json')) continue;
    total += (JSON.parse(fs.readFileSync(axisDir3 + '/' + f, 'utf8')).items || []).length;
  }
  if (bd.items_total === total) {
    console.log('stamp: build.json items_total in sync — ' + total);
  } else if (checkOnly) {
    console.error('stamp: BUILD ITEMS_TOTAL MISMATCH — build.json=' + bd.items_total + ' actual=' + total);
    failed = true;
  } else {
    bd.items_total = total;
    fs.writeFileSync(bp, JSON.stringify(bd));
    console.log('stamp: build.json items_total -> ' + total);
  }
}

process.exit(failed ? 1 : 0);
