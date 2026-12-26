#!/usr/bin/env node
/* verify-build.mjs — يتحقق إن البيلد المنشور وصل فعلًا لـCDN بتاع GitHub Pages.
   بيقرا index.html وsw.js من غير أي query string (لأن Pages بيتجاهل الـquery في الكاش،
   فأي cache-buster بيرجع نفس الكائن المخزّن)، ويقارن الـstamp بالبيلد المتوقع،
   ويفضل يعيد لحد ما يطابق أو تخلص المهلة.

   نسخة ٢: المقارنة مساواة تامة (===) مش indexOf.
   السبب: أي بادئة مشتركة (20261226-1530) كانت بتطابق بيلد تطبيق تاني،
   فالأداة تقول MATCH على بيلد قديم. دلوقتي لازم الـstamp كامل بالحرف.

   الجذر بيلبس ستامبين مختلفين: index.html app-build = personal-<ts> و sw.js BUILD = hf<N>-<ts>،
   فـ--sw-stamp بيغطي الحالة دي. لو مش موجود، الـsw بيقارن بنفس --stamp.

   الاستخدام:
     node tools/verify-build.mjs --stamp agpeya-20261226-1530 --app /agpeya
     node tools/verify-build.mjs --stamp personal-20261226-1530 --sw-stamp hf42-20261226-1530
     node tools/verify-build.mjs --stamp x --app /chapter --timeout 900 --interval 25
     node tools/verify-build.mjs --stamp x --once

   الخروج: 0 = مطابق (الـCDN بيخدم البيلد الجديد) | 1 = المهلة خلصت من غير مطابقة | 2 = خطأ في الاستخدام
   (المفروض يشتغل قبل أي «خلصت» يتقال لأبونا.) */

const DEFAULTS = { base: 'https://chapter-in-a-minute.github.io', app: '/', timeout: 900, interval: 25, once: false, stamp: '', swstamp: '' };

function args(argv) {
  const o = Object.assign({}, DEFAULTS);
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--stamp') o.stamp = next();
    else if (a === '--sw-stamp') o.swstamp = next();
    else if (a === '--base') o.base = next();
    else if (a === '--app') o.app = next();
    else if (a === '--timeout') o.timeout = +next();
    else if (a === '--interval') o.interval = +next();
    else if (a === '--once') o.once = true;
    else if (a === '-h' || a === '--help') o.help = true;
    else { console.error('unknown arg: ' + a); o.bad = true; }
  }
  return o;
}

const opt = args(process.argv.slice(2));
if (opt.help || opt.bad || !opt.stamp) {
  console.log('usage: node tools/verify-build.mjs --stamp <app-build> [--sw-stamp <sw BUILD>] [--app /] [--base https://…] [--timeout 900] [--interval 25] [--once]');
  process.exit(2);
}

const base = opt.base.replace(/\/+$/, '');
const app = opt.app.endsWith('/') ? opt.app : opt.app + '/';
const htmlUrl = base + app + 'index.html';   /* من غير أي query — ده اللي الجهاز بيطلبه فعلًا */
const swUrl = base + app + 'sw.js';
/* المسار المجرّد (base + app) كائن كاش منفصل عند GitHub Pages عن /index.html،
   والزائر بيفتح المسار المجرّد. لازم الاتنين يطابقوا. */
const rootUrl = base + app;
const wantSw = opt.swstamp || opt.stamp;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now();
const hhmmss = () => new Date().toTimeString().slice(0, 8);

async function grab(url) {
  const res = await fetch(url, { headers: { 'cache-control': 'no-cache', pragma: 'no-cache' }, redirect: 'follow' });
  const body = res.ok ? await res.text() : '';
  return {
    ok: res.ok, status: res.status, body,
    age: res.headers.get('age') || '-',
    xcache: res.headers.get('x-cache') || '-',
    etag: res.headers.get('etag') || '-'
  };
}

function htmlBuild(body) {
  const m = body.match(/<meta[^>]+name=["']app-build["'][^>]*content=["']([^"']+)["']/i);
  return m ? m[1] : '';
}
function swBuild(body) {
  const m = body.match(/(?:const|var)\s+BUILD\s*=\s*'([^']+)'/);
  return m ? m[1] : '';
}

(async () => {
  let attempt = 0;
  for (;;) {
    attempt++;
    const t = Math.round((Date.now() - t0) / 1000);
    let h, s, r;
    try {
      [h, s, r] = await Promise.all([grab(htmlUrl), grab(swUrl), grab(rootUrl)]);
    } catch (e) {
      console.log(`[${hhmmss()}] +${t}s  network error: ${e && e.message || e}`);
      h = null; s = null; r = null;
    }
    if (h && s && r) {
      const hb = htmlBuild(h.body), sb = swBuild(s.body), rb = htmlBuild(r.body);
      const okH = hb === opt.stamp;
      const okS = sb === wantSw;
      const okR = rb === opt.stamp;
      console.log(`[${hhmmss()}] +${t}s  ${app} app-build=${rb || '?'} (age ${r.age}, ${r.xcache})  index.html app-build=${hb || '?'} (age ${h.age})  sw.js BUILD=${sb || '?'} (age ${s.age})  => ${okH && okS && okR ? 'MATCH' : 'old'}`);
      if (okH && okS && okR) {
        console.log(`OK: الـCDN بيخدم البيلد ${opt.stamp} / ${wantSw} على ${base}${app} (بعد ${t} ثانية، ${attempt} محاولة)`);
        process.exit(0);
      }
    }
    if (opt.once) { console.log('FAIL: مش مطابق (--once)'); process.exit(1); }
    if ((Date.now() - t0) / 1000 + opt.interval > opt.timeout) {
      console.log(`FAIL: المهلة ${opt.timeout} ثانية خلصت والـCDN لسه مش بيخدم ${opt.stamp} (${attempt} محاولة)`);
      process.exit(1);
    }
    await sleep(opt.interval * 1000);
  }
})();
