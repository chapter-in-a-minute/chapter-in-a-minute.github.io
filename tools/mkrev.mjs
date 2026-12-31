/* mkrev.mjs — يبني revision-manifest.json: بصمة SHA-256 لكل ملف في قايمة الـprecache
   الاستخدام: node tools/mkrev.mjs <appdir> <scope-prefix>
   مثال: node tools/mkrev.mjs . /        node tools/mkrev.mjs chapter /chapter/ */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const appDir = process.argv[2] || '.';
const prefix = process.argv[3] || '/';
const swPath = path.join(appDir, 'sw.js');
const src = fs.readFileSync(swPath, 'utf8');

function grab(name) {
  const m = src.match(new RegExp('(?:const|var)\\s+' + name + '\\s*=\\s*\\[([\\s\\S]*?)\\];'));
  if (!m) return [];
  return [...m[1].matchAll(/'([^']+)'|"([^"]+)"/g)].map(x => x[1] || x[2]);
}
const buildM = src.match(/(?:const BUILD|var VERSION)\s*=\s*'([^']+)'/);
const files = {};
let missing = 0, total = 0;
/* ٣١ ديسمبر ٢٠٢٦: اتوسّعت تقرا SHELL كمان.
   سويتشات الجذر وchapter وdefa3iyat بتسمّي قايمة الـprecache «SHELL» مش «FILES»،
   فالأداة كانت بتطلع files=0 — مانيفست فاضي، وده أسوأ من مانيفست قديم. */
for (const name of ['FILES', 'LATE', 'REST', 'SHELL']) {
  for (const f of grab(name)) {
    /* ٣١ ديسمبر ٢٠٢٦: أي مدخل بينتهي بسلاش = مجلد، بيتحوّل لـindex.html بتاعه وياخد بصمة.
       قبل كده كان بيتخطّى، فتغيير صفحة تطبيق مسجّل كـ/app/ مكانش بيتنقل من الكاش القديم.
       وبنشيل الهاش كمان: '/app/#/today' مساره الفعلي '/app/'. */
    const clean = f.split('?')[0].split('#')[0];
    if (!clean) continue;
    let p, key;
    if (clean.startsWith('/')) {
      let rel = clean.slice(1);
      if (rel === '' || rel.endsWith('/')) rel += 'index.html';
      p = path.join(process.cwd(), rel);
      key = clean;
    } else {
      let rel = clean === './' ? 'index.html' : clean;
      if (rel.endsWith('/')) rel += 'index.html';
      p = path.join(appDir, rel);
      key = (prefix.endsWith('/') ? prefix : prefix + '/') + (clean === './' ? '' : clean);
    }
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { missing++; continue; }
    const buf = fs.readFileSync(p);
    files[key] = crypto.createHash('sha256').update(buf).digest('hex');
    total += buf.length;
  }
}
const out = { build: buildM ? buildM[1] : 'unknown', generated: new Date().toISOString(), count: Object.keys(files).length, bytes: total, files };
fs.writeFileSync(path.join(appDir, 'revision-manifest.json'), JSON.stringify(out));
console.log(appDir, 'build=' + out.build, 'files=' + out.count, 'bytes=' + total, 'missing=' + missing);
