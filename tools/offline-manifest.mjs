/* مولد فهرس التحميل الكامل أوفلاين لبيت أبويا (٢١ ديسمبر ٢٠٢٦).
   بيمشي على الشجرة كلها ويكتب offline-manifest.json: قايمة مسارات + أحجام.
   الاستخدام: node tools/offline-manifest.mjs --dir . --build hub-YYYYMMDD-HHMM */
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const args = process.argv.slice(2);
const get = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const dir = get('--dir', '.');
const build = get('--build', 'dev');
const SKIP_DIRS = new Set(['.git', 'node_modules']);
const SKIP_FILES = new Set(['offline-manifest.json']);
/* استثناءات معتمدة من المنسّق ٢١ ديسمبر ٢٠٢٦: أدوات البناء مش بتتخدم للزائر */
const SKIP_PATHS = [/^\/tools\//, /^\/chapter\/tools\//, /\.py$/, /\.sh$/, /\/chapter\/fonts\/almarai-700\.ttf$/, /^\/chapter\/data\/enc-[^/]+\.json$/];
/* ٢٣ ديسمبر ٢٠٢٦: المانيفست لازم يطابق اللي بيتنشر بالظبط — أي ملف مش متتبَّع في git
   بيرجع ٤٠٤ من الدومين (زي chapter/data/verse-links.json)، فبنستبعد أي حاجة مش في git. */
import { execSync } from 'node:child_process';
const TRACKED = new Set(execSync('git ls-files -z', { cwd: dir, encoding: 'utf8' }).split('\0').filter(Boolean).map((f) => '/' + f));
const out = [];
function walk(d) {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    const st = statSync(p);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(name)) walk(p); continue; }
    const rel = '/' + relative(dir, p).split(sep).join('/');
    if (SKIP_FILES.has(rel.slice(1))) continue;
    if (SKIP_PATHS.some((re) => re.test(rel))) continue;
    if (!TRACKED.has(rel)) continue;
    out.push({ u: rel, s: st.size });
  }
}
walk(dir);
out.sort((a, b) => a.u.localeCompare(b.u));
const bytes = out.reduce((n, f) => n + f.s, 0);
/* خريطة المكرر: sha256 لكل ملف → أول مسار. المكرر بيتحمّل مرة واحدة والباقي بيتخدم منه. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const seen = new Map();
const dup = {};
for (const f of out) {
  let h = null;
  try { h = createHash('sha256').update(readFileSync(join(dir, f.u))).digest('hex'); } catch { continue; }
  if (seen.has(h)) dup[f.u] = seen.get(h); else seen.set(h, f.u);
}
const manifest = { build, count: out.length, bytes, files: out, dup };
writeFileSync(join(dir, 'offline-manifest.json'), JSON.stringify(manifest));
console.log(`offline-manifest: ${out.length} ملف · ${(bytes / 1048576).toFixed(1)} م.ب خام · build ${build}`);
