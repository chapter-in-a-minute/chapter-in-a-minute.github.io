#!/usr/bin/env node
/* يشيل اسم «الأنبا تكلا» / St-Takla.org من النص الظاهر للمستخدم في كل التطبيقات.
   قواعد أبونا (١٤ ديسمبر ٢٠٢٦):
   ١) الاسم جوّه قوس أو ملاحظة مصدر → القوس كله يتشال.
   ٢) الاسم في جملة نعت → «المصدر».
   ٣) الاسم الإنجليزي St-Takla.org → «المصدر» (اللينكات نفسها بتفضل زي ما هي).
   ٤) الاقتباسات الآبائية (بين «» أو "") متتغيّرش — بتتعدّ وتتبلّغ.
   الاستخدام: node tools/strip-takla.mjs --dry [--examples 10]
              node tools/strip-takla.mjs
   آمن للتشغيل أكتر من مرة: بعد أول تشغيل مفيش مطابقات. */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const DRY = args.includes('--dry');
const EXN = (() => { const i = args.indexOf('--examples'); return i > -1 ? (Number(args[i + 1]) || 10) : 10; })();

const AR = 'الأنبا\\s+تكلاهيمانو[تث]|الانبا\\s+تكلاهيمانو[تث]|تكلاهيمانوت|تكلاهيمانوث|الأنبا\\s+تكلا(?:\\s+هيمانوت|\\s+هيمانوث)?(?![ء-ي])|الانبا\\s+تكلا(?![ء-ي])';
const EN = 'St-Takla\\.org|st-takla\\.org';
const EXTS = new Set(['.html', '.js', '.mjs', '.json', '.css', '.md', '.webmanifest', '.txt']);
const SKIP_DIRS = new Set(['.git', 'node_modules', 'bida3']);        /* bida3 عليه شغل تاني */
/* قرار أبونا ١٤ ديسمبر ٢٠٢٦: أي ملف كود فيه قايمة regex للتصنيف مايتلمسش —
   5-app.js وapp.js عندهم SRC_RE فيها الاسم كبديل للتصنيف، فتغييرها بيغيّر سلوك الفلترة. */
const SKIP_FILES = new Set([path.join('tools', 'strip-takla.mjs'), path.join('katamares', 'index.html'),
  '5-app.js', 'app.js']);

let files = 0, nParen = 0, nAdj = 0, nEn = 0, nQuoted = 0, nLib = 0, nOn = 0;
const perApp = new Map(), samples = [];

/* بناخد عيّنات من الملفات اللي اتغيّرت ونعرض الفرق الحقيقي بعد التنفيذ */

function fix(s) {
  /* ٤) نحمي الاقتباسات (بين «» أو بين "") */
  const quoted = [];
  s = s.replace(/«[^»]{0,800}»|“[^”]{0,800}”|\\"[^\\]{0,800}?\\"/g, (m) => {
    const hits = (m.match(new RegExp(AR, 'g')) || []).length + (m.match(new RegExp(EN, 'gi')) || []).length;
    if (hits) nQuoted += hits;
    quoted.push(m); return '\u0001' + (quoted.length - 1) + '\u0002';
  });
  /* ١) القوس اللي فيه الاسم يتشال بالكامل (ومعاه المسافة اللي قبله) */
  s = s.replace(new RegExp('[ \\t]*\\(\\s*[^()]{0,180}?(?:' + AR + '|' + EN + ')[^()]{0,180}?\\)', 'g'), (m, off, str) => {
    nParen++;
    return '';
  });
  /* «بحثت على موقع الأنبا تكلا» → «بحثت في المصدر» (حرف الجر يتظبط مع الاستبدال) */
  s = s.replace(new RegExp('على\\s+موقع\\s+(?:' + AR + ')', 'g'), () => { nOn++; return 'في المصدر'; });
  /* ٣) الاسم الإنجليزي بره اللينكات — «for St-Takla.org» تتشال، والباقي «المصدر» */
  s = s.replace(/\s+for\s+St-Takla\.org/g, '');
  s = s.replace(/\s+ل\s*:?\s*St-Takla\.org/g, '');
  s = s.replace(/[ \t]*(?<!\/\/)(?<!\/)(?:St-Takla\.org|st-takla\.org)[ \t]*/g, (m, off, str) => {
    nEn++;
    return ' ';
  });
  /* ٢) الباقي عربي → «المصدر» */
  s = s.replace(new RegExp(AR, 'g'), (m, off, str) => {
    nAdj++;
    return 'المصدر';
  });
  s = s.replace(/\u0001(\d+)\u0002/g, (_, i) => quoted[Number(i)]);
  /* «موقع المصدر» مكسورة — كلمة «موقع» اللي لازقة قبل «المصدر» تتشال (طلب أبونا ١٤ ديسمبر) */
  s = s.replace(/موقع\s+المصدر\s+المنشور/g, 'المصدر')
       .replace(/الموقع\s+المنشور/g, 'المصدر')
       .replace(/موقع\s+المصدر/g, 'المصدر')
       .replace(/\bموقع\s+(?=المصدر)/g, '');
  /* ممر أخير صغير (طلب أبونا): «مكتبة المصدر» → «المكتبة» · «على المصدر» → «في المصدر» */
  s = s.replace(/مكتبة\s+المصدر/g, () => { nLib++; return 'المكتبة'; });
  s = s.replace(/على\s+موقع\s+المصدر/g, () => { nOn++; return 'في المصدر'; });
  /* تنظيف بسيط للفراغات اللي سابها شيل القوس */
  return s.replace(/\(\s+\)/g, '').replace(/\s+\)/g, ')').replace(/\s+([،؛])/g, '$1');
}

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p); continue; }
    if (!EXTS.has(path.extname(e.name))) continue;
    const rel = path.relative(process.cwd(), p);
    if (SKIP_FILES.has(rel)) continue;
    let s; try { s = fs.readFileSync(p, 'utf8'); } catch { continue; }
    const t = fix(s);
    if (t === s) continue;
    files++;
    const app = rel.includes(path.sep) ? rel.split(path.sep)[0] : '(root)';
    perApp.set(app, (perApp.get(app) || 0) + 1);
    if (samples.length < 40) samples.push({ file: rel, a: s, b: t });
    if (!DRY) fs.writeFileSync(p, t, 'utf8');
  }
}
walk(process.cwd());
console.log((DRY ? 'DRY RUN — ' : '') + `ملفات: ${files} · أقواس اتشالت: ${nParen} · نعت→«المصدر»: ${nAdj} · إنجليزي→«المصدر»: ${nEn} · اقتباسات آبائية اتسابت: ${nQuoted} · «مكتبة المصدر»→«المكتبة»: ${nLib} · «على المصدر»→«في المصدر»: ${nOn}`);
console.log([...perApp.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${k}: ${v} ملف`).join('\n'));
if (EXN) {
  console.log('\nأمثلة (الفرق الحقيقي بعد التنفيذ):');
  const seen = new Set();
  let shown = 0;
  for (const e of samples) {
    let i = 0; while (i < e.a.length && e.a[i] === e.b[i]) i++;
    const from = Math.max(0, i - 70);
    const before = e.a.slice(from, i + 110).replace(/\s+/g, ' ');
    const after = e.b.slice(from, i + 110).replace(/\s+/g, ' ');
    if (seen.has(before.slice(0, 50))) continue;
    seen.add(before.slice(0, 50));
    console.log(`[${e.file}]\n  قبل: …${before}…\n  بعد: …${after}…`);
    if (++shown >= EXN) break;
  }
}
