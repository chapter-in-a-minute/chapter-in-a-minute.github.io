#!/usr/bin/env node
/* offline-gate.mjs — ٣١ ديسمبر ٢٠٢٦
   بوابة قبل النشر: تتأكد إن كل ملف داخلي الصفحة بتطلبه (<script src> و<link href> css)
   موجود في قايمة SHELL بتاع الـsw.js بتاع نفس التطبيق. الناقص = 504 أوفلاين.
   الاستخدام:
     node tools/offline-gate.mjs            # يقرا من مجلد الريبو الحالي
     node tools/offline-gate.mjs --live     # يقرا من الموقع اللايف
     node tools/offline-gate.mjs --app chapter --app katamares
   يخرج بكود 1 لو فيه ناقص (يعطّل النشر). */
import fs from 'node:fs';
import path from 'node:path';

const APPS = (process.env.GATE_APPS || 'chapter,katamares,defa3iyat,kapsulat,khoulagy,bida3,agpeya,saints,occasions,privacy').split(',');
const LIVE = process.argv.includes('--live');
const ORIGIN = process.env.GATE_ORIGIN || 'https://chapter-in-a-minute.github.io';
const argvApps = [];
for (let i = 0; i < process.argv.length; i++) if (process.argv[i] === '--app') argvApps.push(process.argv[++i]);
const apps = argvApps.length ? argvApps : APPS;

/* استثناءات معروفة ومعلنة — مش بتعطّل النشر:
   ١) ملفات بيانات المحتوى: بتتخزن في كاش بيانات مستقل (DATA_CACHE) وبتتحدّث يوميًا.
   ٢) sw.js نفسه، والمانيفست، وصفحة الخصوصية.
   ٣) أي رابط خارج الأصل. */
const ALLOW_PREFIX = ['data/', 'bida3-data/', 'sw.js', 'manifest.webmanifest'];
const ALLOW_RE = /(^|\/)(privacy)(\/|$)/;

async function readText(app, file) {
  if (LIVE) {
    const r = await fetch(`${ORIGIN}/${app}/${file}`, { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.text();
  }
  const p = path.join(process.cwd(), app, file);
  try { return fs.readFileSync(p, 'utf8'); } catch (e) { return null; }
}

function pageAssets(html) {
  const out = new Set();
  const re = /<(script|link)\b[^>]*?(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    const tag = m[1].toLowerCase();
    const url = m[2].trim();
    if (!url || url.startsWith('#') || url.startsWith('data:') || url.startsWith('mailto:')) continue;
    if (/^https?:\/\//i.test(url) && !url.startsWith(ORIGIN)) continue;
    if (tag === 'link' && !/\.css(\?|$)/i.test(url) && !/stylesheet/i.test(m[0])) continue;
    out.add(url.replace(/^\.\//, ''));
  }
  return [...out];
}

function shellPaths(swText, app) {
  const set = new Set();
  const m = swText.match(/SHELL\s*=\s*\[([\s\S]*?)\]\s*;/);
  if (!m) return set;
  const re = /["']([^"']+)["']/g;
  let x;
  while ((x = re.exec(m[1]))) {
    let u = x[1];
    try { u = new URL(u, `${ORIGIN}/${app}/`).pathname; } catch (e) { continue; }
    set.add(u);
  }
  /* ٣١ ديسمبر ٢٠٢٦: الإضافات اللي بتتكتب بره المصفوفة (SHELL.push(...)) لازم تتقرا كمان،
     وإلا البوابة تقول «ناقص» على تطبيق سليم. */
  const pushRe = /SHELL\.push\s*\(([\s\S]*?)\)\s*;/g;
  let pm;
  while ((pm = pushRe.exec(swText))) {
    const inner = pm[1];
    const r2 = /["']([^"']+)["']/g;
    let y;
    while ((y = r2.exec(inner))) {
      let u = y[1];
      try { u = new URL(u, `${ORIGIN}/${app}/`).pathname; } catch (e) { continue; }
      set.add(u);
    }
  }
  return set;
}

function norm(p, app) {
  try { return new URL(p, `${ORIGIN}/${app}/`).pathname; } catch (e) { return p; }
}

let bad = 0;
const rows = [];
for (const app of apps) {
  const html = await readText(app, 'index.html');
  const sw = await readText(app, 'sw.js');
  if (!html || !sw) { rows.push({ app, status: 'SKIP (مفيش ملف)' }); continue; }
  const have = shellPaths(sw, app);
  if (!have.size) { rows.push({ app, status: 'SKIP (مفيش قايمة SHELL)' }); continue; }
  const missing = pageAssets(html).filter((u) => {
    const p = norm(u, app);
    const rel = p.replace(new RegExp('^/' + app + '/'), '');
    if (ALLOW_RE.test(p)) return false;
    if (ALLOW_PREFIX.some((a) => rel.startsWith(a))) return false;
    return !have.has(p);
  });
  rows.push({ app, status: missing.length ? `ناقص ${missing.length}` : 'سليم', missing });
  if (missing.length) bad++;
}
for (const r of rows) {
  const icon = r.status === 'سليم' ? '✅' : r.status.startsWith('SKIP') ? '•' : '❌';
  console.log(`${icon} ${r.app}: ${r.status}`);
  for (const m of r.missing || []) console.log(`      - ${m}`);
}
console.log(bad ? `\n${bad} تطبيق فيه أصول ناقصة من الـprecache` : '\nكل التطبيقات سليمة');
process.exit(bad ? 1 : 0);
