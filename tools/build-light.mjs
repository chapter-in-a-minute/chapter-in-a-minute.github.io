#!/usr/bin/env node
/* build-light.mjs — يولّد ملفات الآيات الخفيفة لكل إصحاح.
 *
 * بيقرا حزم الإصحاح الموجودة في chapter/data/bundle/*.json.gz
 * ويكتب لكل إصحاح chapter/data/light/<book>-<ch>.json.gz فيه الحقول اللي
 * القارئ بيرسمها في أول رسم بس (الآيات + العنوان + الفاصل + المقدمة + الفهرس).
 *
 * قواعد:
 *  - مش بيعدّل ولا بيحذف أي ملف بره chapter/data/light/.
 *  - مش بيكتب ملف مالوش لازمة: لو المحتوى زي اللي على القرص، بيتخطّاه.
 *  - من غير أي مكتبات خارجية (node:fs / node:path / node:zlib فقط).
 *  - بيطبع تقرير في اللوج في الآخر.
 *
 * الاستخدام: node tools/build-light.mjs [--in <dir>] [--out <dir>] [--dry]
 */

import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');

const argOf = (name, fallback) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const DRY = process.argv.includes('--dry');

const IN_DIR = resolve(argOf('in', join(ROOT, 'chapter', 'data', 'bundle')));
const OUT_DIR = resolve(argOf('out', join(ROOT, 'chapter', 'data', 'light')));

/* الحقول اللي أول رسم محتاجها. أي حقل تاني (secs/pts/fq/jb/tafseer) بيتحمّل
   مع الحزمة الكاملة بعد الرسم. */
const LIGHT_KEYS = ['n', 't', 'g', 's', 'p', 'v', 'verses', 'book_index', 'chapter_title', 'order', 'url'];

const log = (...a) => console.log(...a);

function lightOf(chapter) {
  const out = {};
  for (const k of LIGHT_KEYS) if (chapter[k] !== undefined) out[k] = chapter[k];
  return out;
}

function main() {
  if (!existsSync(IN_DIR)) {
    console.error('المجلد مش موجود: ' + IN_DIR);
    process.exit(1);
  }
  const files = readdirSync(IN_DIR).filter((f) => /^chapter-.+\.json\.gz$/.test(f)).sort();
  log('build-light: source ' + IN_DIR);
  log('build-light: output ' + OUT_DIR + (DRY ? ' (dry run)' : ''));
  log('build-light: chapter bundles found = ' + files.length);
  if (!DRY) mkdirSync(OUT_DIR, { recursive: true });

  const report = { total: files.length, written: 0, skipped: 0, failed: 0, books: new Set(), inBytes: 0, outBytes: 0, failures: [] };

  for (const f of files) {
    const id = f.replace(/\.json\.gz$/, ''); // chapter-<book>-<ch>
    try {
      const raw = gunzipSync(readFileSync(join(IN_DIR, f)));
      report.inBytes += raw.length;
      const parsed = JSON.parse(raw.toString('utf8'));
      const chapter = parsed && typeof parsed === 'object' ? Object.values(parsed)[0] : null;
      if (!chapter || !Array.isArray(chapter.v)) throw new Error('no verses');

      /* الاسم من اسم الحزمة نفسها: chapter-<book>-<ch>. (book_index جوّه المحتوى رقم مش سلَغ.) */
      const parts = id.split('-');
      const book = parts.slice(1, -1).join('-') || parts[1];
      const ch = parts[parts.length - 1];

      const body = Buffer.from(JSON.stringify(lightOf(chapter)), 'utf8');
      const gz = gzipSync(body, { level: 9 });
      const target = join(OUT_DIR, book + '-' + ch + '.json.gz');
      report.books.add(book);
      report.outBytes += gz.length;

      if (existsSync(target) && readFileSync(target).equals(gz)) {
        report.skipped++;
        continue;
      }
      if (!DRY) writeFileSync(target, gz);
      report.written++;
    } catch (e) {
      report.failed++;
      report.failures.push(id + ': ' + (e && e.message ? e.message : String(e)));
    }
  }

  log('build-light: books = ' + report.books.size);
  log('build-light: written = ' + report.written + ' · unchanged = ' + report.skipped + ' · failed = ' + report.failed);
  log('build-light: source bytes = ' + report.inBytes + ' · light bytes = ' + report.outBytes);
  if (report.total) log('build-light: average light file = ' + Math.round(report.outBytes / report.total) + ' bytes');
  if (report.failures.length) {
    log('build-light: failures:');
    for (const x of report.failures.slice(0, 40)) log('  - ' + x);
  }
  if (report.failed) process.exitCode = 1;
}

main();
