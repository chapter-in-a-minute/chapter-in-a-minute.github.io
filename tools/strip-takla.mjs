#!/usr/bin/env node
/* يشيل اسم «الأنبا تكلا» من النص الظاهر للمستخدم في كل التطبيقات (طلب أبونا ١٤ ديسمبر ٢٠٢٦).
   بيستبدل الاسم بعبارة محايدة، ويسيب أي رابط (URL) زي ما هو.
   الاستخدام:  node tools/strip-takla.mjs --dry     (تقرير بس، من غير كتابة)
              node tools/strip-takla.mjs           (تنفيذ)
   آمن للتشغيل أكتر من مرة: بعد أول تشغيل مفيش مطابقات. */
import fs from 'node:fs';
import path from 'node:path';

const DRY = process.argv.includes('--dry');
const REPL = 'الموقع المنشور';
const RULES = [
  ['موقع الأنبا تكلا هيمانوت', REPL],
  ['موقع الأنبا تكلا هيمانوث', REPL],
  ['موقع الانبا تكلا', REPL],
  ['موقع الأنبا تكلا', REPL],
  ['الأنبا تكلا هيمانوت', REPL],
  ['الأنبا تكلا', REPL],
  ['الانبا تكلا', REPL],
  ['تكلاهيمانوت', REPL],
  ['تكلاهيمانوث', REPL]
];
const EXTS = new Set(['.html', '.js', '.mjs', '.json', '.css', '.md', '.webmanifest', '.txt']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'bida3']);   /* bida3 عليه شغل تاني — مش بنلمسه */
const SKIP_FILES = new Set([path.join('tools', 'strip-takla.mjs'), path.join('katamares', 'index.html')]);  /* السكربت نفسه + ملف عند وكيل الاستقرار */

let files = 0, hits = 0;
const perApp = new Map();
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') && e.name !== '.') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p); continue; }
    if (!EXTS.has(path.extname(e.name))) continue;
    if (SKIP_FILES.has(path.relative(process.cwd(), p))) continue;
    let s;
    try { s = fs.readFileSync(p, 'utf8'); } catch { continue; }
    const o = s;
    let n = 0;
    for (const [a, b] of RULES) { n += s.split(a).length - 1; s = s.split(a).join(b); }
    if (s === o) continue;
    files++; hits += n;
    const rel = path.relative(process.cwd(), p);
    const app = rel.includes(path.sep) ? rel.split(path.sep)[0] : '(root)';
    perApp.set(app, (perApp.get(app) || 0) + n);
    if (!DRY) fs.writeFileSync(p, s, 'utf8');
  }
}
walk(process.cwd());
console.log((DRY ? 'DRY RUN — ' : '') + `ملفات: ${files} · مواضع: ${hits} · البديل: «${REPL}»`);
console.log([...perApp.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${k}: ${v}`).join('\n'));
