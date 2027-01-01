#!/usr/bin/env node
/* sync-shell.mjs — يزامن قائمة الـprecache في sw.js مع الـURLs اللي الصفحة بتطلبها بالحرف.
   المشكلة اللي بيقفلها: الـSW بيكاش 'app.js?v=قديم' والصفحة بتطلب 'app.js?v=جديد'
   → كل طلب cache miss → الأوفلاين بيفشل من أول فتحة.

   الاستعمال:
     node tools/sync-shell.mjs            # يصلّح ويكتب
     node tools/sync-shell.mjs --check    # يفحص بس ويفشل لو فيه عدم تطابق
     node tools/sync-shell.mjs --app chapter

   لكل تطبيق: يقرا <app>/index.html ويجيب كل src/href، وبيستبدل في مصفوفة الـprecache
   (SHELL أو ASSETS) كل مدخل فيه ?v= بالـURL اللي الصفحة بتطلبه فعلًا.
   بيفشل بصوت عالي لو مدخل في الـprecache مالوش أي مقابل في الصفحة.
*/
import fs from 'node:fs';
import path from 'node:path';

/* ١ يناير ٢٠٢٧ (قرار أبونا): القايمة كانت مكتوبة بالإيد، فـ«عظات يومية» (ريبو كاتامارس) خرج
   «اتصلّح ٠» وهو مش مغطّى أصلًا. بقى بيكتشف التطبيقات من الواقع: أي مجلد فيه sw.js + index.html،
   والجذر كمان لو فيه الاتنين. والأداة بتقول بالاسم اللي مش مغطّى. */
function discoverApps() {
  const out = [];
  try {
    if (fs.existsSync('sw.js') && fs.existsSync('index.html')) out.push('.');
    for (const d of fs.readdirSync('.', { withFileTypes: true })) {
      if (!d.isDirectory() || d.name.startsWith('.') || d.name === 'node_modules') continue;
      if (fs.existsSync(path.join(d.name, 'sw.js')) && fs.existsSync(path.join(d.name, 'index.html'))) out.push(d.name);
    }
  } catch (e) { }
  return out;
}
const APPS = discoverApps();
const ARRAY_RE = /(?:const|var|let)\s+(SHELL|ASSETS)\s*=\s*\[/;
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const appIdx = args.indexOf('--app');
const only = appIdx >= 0 ? args[appIdx + 1] : null;

function pageUrls(html) {
  const out = new Set();
  const re = /(?:src|href)="([^"]+)"/g;
  let m;
  while ((m = re.exec(html))) {
    let u = m[1].trim();
    if (!u || u.startsWith('#') || /^(https?:|data:|mailto:|javascript:|blob:)/i.test(u)) continue;
    if (u.startsWith('./')) u = u.slice(2);
    out.add(u);
  }
  return out;
}

function norm(p) { return p.split('#')[0]; }
/* مفتاح المقارنة: نفس المسار بغض النظر عن './' أو '/' في الأول أو بادئة اسم التطبيق */
function key(u, appKeyPrefix) {
  let x = norm(u).split('?')[0];
  if (x.startsWith('./')) x = x.slice(2);
  if (x.startsWith('/')) x = x.slice(1);
  if (appKeyPrefix && x.startsWith(appKeyPrefix + '/')) x = x.slice(appKeyPrefix.length + 1);
  return x;
}

let totalFixed = 0, totalFail = 0; const uncovered = [];
if (only && !APPS.includes(only)) {
  console.error(`${only}: مش مغطّى — مفيش sw.js + index.html في المسار ده`);
  process.exit(1);
}
for (const app of APPS) {
  if (only && app !== only) continue;
  const appKeyPrefix = app === '.' ? '' : app;
  const swPath = path.join(app, 'sw.js');
  const idxPath = path.join(app, 'index.html');
  if (!fs.existsSync(swPath) || !fs.existsSync(idxPath)) { console.log(`${app}: مفيش ملف`); continue; }
  let sw = fs.readFileSync(swPath, 'utf8');
  const html = fs.readFileSync(idxPath, 'utf8');
  const urls = pageUrls(html);
  const m = ARRAY_RE.exec(sw);
  if (!m) { console.log(`${app}: مش مغطّى — مفيش مصفوفة SHELL/ASSETS`); uncovered.push(app); continue; }
  const start = m.index + m[0].length;
  const end = sw.indexOf('];', start);
  if (end < 0) { console.log(`${app}: مصفوفة مش مقفولة`); continue; }
  const body = sw.slice(start, end);
  const entries = [...body.matchAll(/'([^']*)'|"([^"]*)"/g)].map(x => x[1] !== undefined ? x[1] : x[2]);
  const byPath = new Map();
  for (const u of urls) byPath.set(key(u, appKeyPrefix), u);
  let fixed = 0;
  const missing = []; const warn = [];
  const rewritten = entries.map(e => {
    if (!/\?v=/.test(e)) return e;
    const base = key(e, appKeyPrefix);
    const want = byPath.get(base);
    if (!want) {
      /* مش في الصفحة: لو الملف موجود على الديسك يبقى بيتحمّل ديناميكيًا — تحذير مش فشل.
         لو مش موجود أصلًا، ده مدخل ميت ولازم يفشل. */
      const onDisk = fs.existsSync(path.join(app, base)) || fs.existsSync(base);
      if (onDisk) { warn.push(e); return e; }
      missing.push(e); return e;
    }
    if (want !== e) { fixed++; return want; }
    return e;
  });
  totalFixed += fixed;
  if (missing.length) { totalFail += missing.length; }
  if (warn.length) console.log(`${app}: تحذير — ${warn.length} مدخل مش في الصفحة بس موجود على الديسك: ${warn.slice(0,3).join(' · ')}`);
  const report = `${app}: مداخل بـ?v= ${entries.filter(e => /\?v=/.test(e)).length} · اتصلّح ${fixed} · مالوش مقابل في الصفحة ${missing.length}`;
  if (missing.length) {
    console.log(report);
    for (const x of missing.slice(0, 8)) console.log(`   !! ${x}`);
  } else console.log(report);
  if (checkOnly) continue;
  if (fixed) {
    const newBody = body.replace(/'([^']*)'|"([^"]*)"/g, (full, a, b) => {
      const val = a !== undefined ? a : b;
      if (!/\?v=/.test(val)) return full;
      const want = byPath.get(key(val, appKeyPrefix));
      return want ? `'${want}'` : full;
    });
    sw = sw.slice(0, start) + newBody + sw.slice(end);
    fs.writeFileSync(swPath, sw);
  }
}
if (uncovered.length) console.log(`مش مغطّى (${uncovered.length}): ${uncovered.join(' · ')}`);
console.log(`الإجمالي: اتصلّح ${totalFixed} · مالوش مقابل ${totalFail} · تطبيقات ${APPS.length}`);
process.exit(checkOnly && totalFail ? 1 : 0);
