/* مولد فهرس التحميل الكامل أوفلاين لبيت أبويا (٢١ ديسمبر ٢٠٢٦).
   بيكتب offline-manifest.json: قايمة مسارات + أحجام لكل ملف بيتنشر.
   الاستخدام: node tools/offline-manifest.mjs --dir . --build hub-YYYYMMDD-HHMM

   ٢٣ ديسمبر ٢٠٢٦ (قرار المنسّق): القايمة بتيجي من git نفسه (`git ls-tree -r -l HEAD`)
   مش من المشي على الديسك. السبب: الشيك أوت ممكن يكون sparse أو ناقص، فالمولّد كان
   بيطلّع مانيفست ناقص من غير ما حد يحس (١٧ صورة splash كانت ناقصة وهي شغالة على الدومين).
   ls-tree بيرجّع كل ملف متتبَّع + حجمه، سواء موجود على الديسك أو لأ.
   الـdup بقى بيعتمد على blob sha بتاع git (نفس المحتوى = نفس الـsha)، فمش محتاجين
   نقرا الملفات من الديسك خالص. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dir = get('--dir', '.');
const build = get('--build', 'dev');
const SKIP_FILES = new Set(['offline-manifest.json']);
/* استثناءات معتمدة من المنسّق ٢١ ديسمبر ٢٠٢٦: أدوات البناء مش بتتخدم للزائر */
const SKIP_PATHS = [/^\/tools\//, /^\/chapter\/tools\//, /\.py$/, /\.sh$/, /\/chapter\/fonts\/almarai-700\.ttf$/, /^\/chapter\/data\/enc-[^/]+\.json$/, /^\/\.github\//];

const listing = execSync('git ls-tree -r -l HEAD', { cwd: dir, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
const out = [];
const shaOf = new Map();
for (const line of listing.split('\n')) {
  if (!line) continue;
  const tab = line.indexOf('\t');
  if (tab < 0) continue;
  const [mode, type, sha, sizeStr] = line.slice(0, tab).trim().split(/\s+/);
  if (type !== 'blob') continue;               /* نتخطّى الـsubmodules */
  const path = line.slice(tab + 1);
  const u = '/' + path;
  if (SKIP_FILES.has(path)) continue;
  if (SKIP_PATHS.some((re) => re.test(u))) continue;
  const s = sizeStr === '-' ? 0 : (parseInt(sizeStr, 10) || 0);
  out.push({ u, s });
  shaOf.set(u, sha);
}
out.sort((a, b) => a.u.localeCompare(b.u));
const bytes = out.reduce((n, f) => n + f.s, 0);
/* خريطة المكرر: blob sha → أول مسار. المكرر بيتحمّل مرة واحدة والباقي بيتخدم منه. */
const seen = new Map();
const dup = {};
for (const f of out) {
  const h = shaOf.get(f.u);
  if (!h) continue;
  if (seen.has(h)) dup[f.u] = seen.get(h); else seen.set(h, f.u);
}
const manifest = { build, count: out.length, bytes, files: out, dup };
writeFileSync(join(dir, 'offline-manifest.json'), JSON.stringify(manifest));
console.log(`offline-manifest: ${out.length} ملف · ${(bytes / 1048576).toFixed(1)} م.ب خام · build ${build}`);
