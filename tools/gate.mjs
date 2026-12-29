#!/usr/bin/env node
// gate.mjs — بوابة النشر. لو أي فحص فشل، الباب مقفول والنشر مرفوض.
// الاستخدام:
//   node tools/gate.mjs --dir .            # قبل الكوميت، على شجرة الملفات
//   node tools/gate.mjs --url https://...  # بعد النشر، على اللايف
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { runSW, fire, tick, FakeResponse as R } from './sw-test.mjs';

const APPS = [
  { app: 'personal',         sw: 'sw.js',                  scope: '/',                    prefixes: ['hub-shell-'] },
  { app: 'chapter',          sw: 'chapter/sw.js',          scope: '/chapter/',            prefixes: ['ekhah-'] },
  { app: 'occasions',        sw: 'occasions/sw.js',        scope: '/occasions/',          prefixes: ['occ-'] },
  { app: 'psychopathy',      sw: 'p-oudq13o7z7f966dgwofy5pig/sw.js',      scope: '/p-oudq13o7z7f966dgwofy5pig/',        prefixes: ['psy-'] },
  { app: 'part4',            sw: 'part4/sw.js',            scope: '/part4/',              prefixes: ['part4-'] },
  { app: 'khalas',           sw: 'khalas/sw.js',           scope: '/khalas/',             prefixes: ['khalas-'] },
  { app: 'kapsulat',         sw: 'kapsulat/sw.js',         scope: '/kapsulat/',           prefixes: ['kaps-'] },
  { app: 'saints',          sw: 'saints/sw.js',          scope: '/saints/',            prefixes: ['saints-'] },
  { app: 'siyagha', sw: 'kapsula-editor/sw.js', scope: '/kapsula-editor/', prefixes: ['kapsula-editor-shell-', 'kapsula-editor-imm-'] },
  { app: 'drasat', sw: 'drasat/sw.js', scope: '/drasat/', prefixes: ['drasat-'] },
  { app: 'agpeya', sw: 'agpeya/sw.js', scope: '/agpeya/', prefixes: ['agpeya-'] },
  { app: 'khoulagy', sw: 'khoulagy/sw.js', scope: '/khoulagy/', prefixes: ['khoulagy-'] },
  { app: 'defa3iyat', sw: 'defa3iyat/sw.js', scope: '/defa3iyat/', prefixes: ['dfa-'] },
  { app: 'kitab-eldin', sw: 'kitab-eldin/sw.js', scope: '/kitab-eldin/', prefixes: ['kd-'] },
  /* bida3: نسخة sw أقدم (من غير shield v1 ولا SCOPE_PATH)، فمفحوص على الختم بس
     دلوقتي — لحد ما الـsw بتاعه يترقّى في دفعة لوحدها. */
  { app: 'bida3', sw: 'bida3/sw.js', scope: '/bida3/', prefixes: ['bida3-'] },
  { app: 'bible-characters', sw: 'bible-characters/sw.js', scope: '/bible-characters/', prefixes: ['bible-characters-'] },
  /* ٢٤ ديسمبر ٢٠٢٦: تطبيقات عندها sw.js في الشجرة وكانت برّه البوابة، فختمها مكانش بيتفحص
     (الناشر كان بيرفع بصمة sw.js بالإيد). صيغتها أقدم من shield v1، فبتتفحص على الختم بس — زي bida3. */
  { app: 'tarbeya', sw: 'tarbeya/sw.js', scope: '/tarbeya/', prefixes: ['td3-'], stampOnly: true },
  { app: 'apps', sw: 'apps/sw.js', scope: '/apps/', prefixes: ['apps-shell-'], stampOnly: true },
  { app: 'riyada10', sw: 'riyada10/sw.js', scope: '/riyada10/', prefixes: ['riyada10-'], stampOnly: true }
];

// تطبيقات بتتنشر من مكان تاني: ملفاتها مش في الشجرة (git log --all على مساراتها فاضي)،
// وصفحاتها شغالة على اللايف. فحصها هنا كان بيدّي فشل دائم بيغرق أي فشل حقيقي جديد،
// فشلناها من لستة البوابة وبنطبعها تحت كمعلومة — مش فحص ومش فشل.
const EXTERNAL = [
  { app: 'katamares',        reason: 'بتتنشر من مكان تاني — sw.js مش في الشجرة' },
  { app: 'bc-men',           reason: 'بتتنشر من مكان تاني — sw.js مش في الشجرة' },
  { app: 'bc-women',         reason: 'بتتنشر من مكان تاني — sw.js مش في الشجرة' }
];

const PAGES = ['index.html', 'chapter/index.html',
  'kapsulat/index.html', 'occasions/index.html', 'part4/index.html', 'khalas/index.html', 'p-oudq13o7z7f966dgwofy5pig/index.html',
  'kapsula-editor/index.html', 'saints/index.html', 'privacy/index.html', 'drasat/index.html', 'agpeya/index.html', 'khoulagy/index.html', 'defa3iyat/index.html'];

const ORIGIN = 'https://site.test';
const unhandled = [];
process.on('unhandledRejection', (e) => { unhandled.push(String((e && e.message) || e)); });
let pass = 0, fail = 0;
const perApp = [];
const fails = [];
const stampWarnings = [];
function ok(name, cond, detail = '') {
  if (cond) { pass++; return true; }
  fail++; fails.push(`${name}${detail ? ' — ' + detail : ''}`);
  return false;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Temporary through stage 5: record stale stamps as warnings; the later stamp-sync commit will make these blocking.
// ---------- Stamp freshness: a stamped unit must not have tracked files changed after its current app-build value was set. ----------
function stampFreshnessCheck(root, a, stamp) {
  const swRel = a.sw.replace(/\\/g, '/');
  const appDir = path.posix.dirname(swRel);
  const htmlRel = path.posix.join(appDir === '.' ? '' : appDir, 'index.html');
  const rootAbs = path.resolve(root);
  const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: rootAbs, encoding: 'utf8' });
  if (top.status !== 0 || !top.stdout.trim()) {
    ok(`stamp:${a.app}: freshness history available`, false, 'Git history is unavailable');
    return;
  }
  const repoRoot = top.stdout.trim();
  const relRoot = path.relative(repoRoot, rootAbs).split(path.sep).join('/');
  const prefix = relRoot ? relRoot + '/' : '';
  const indexPath = prefix + htmlRel;
  const git = (args) => spawnSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

  const headHtml = git(['show', `HEAD:${indexPath}`]);
  if (headHtml.status !== 0) {
    ok(`stamp:${a.app}: freshness history available`, false, `Could not read HEAD:${indexPath}`);
    return;
  }
  const headStamp = (headHtml.stdout.match(/<meta name="app-build" content="([^"]*)">/) || [])[1] || null;
  const stampChangedInWorkingTree = headStamp !== stamp;
  let stampCommit = 'HEAD';
  if (!stampChangedInWorkingTree) {
    const found = git(['log', '-1', '--format=%H', '-S' + stamp, '--', indexPath]);
    if (found.status !== 0 || !found.stdout.trim()) {
      ok(`stamp:${a.app}: freshness history available`, false, `Could not find the commit that set ${stamp}`);
      return;
    }
    stampCommit = found.stdout.trim();
  }

  const changed = [];
  if (!stampChangedInWorkingTree) {
    const laterCommits = git(['log', '--format=', '--name-only', `${stampCommit}..HEAD`]);
    if (laterCommits.status !== 0) {
      ok(`stamp:${a.app}: freshness history available`, false, 'Could not inspect commits after the app-build stamp');
      return;
    }
    changed.push(...laterCommits.stdout.split(/\r?\n/).filter(Boolean));
    const workingTree = git(['diff', '--name-only', 'HEAD']);
    if (workingTree.status !== 0) {
      ok(`stamp:${a.app}: freshness history available`, false, 'Could not inspect the working tree');
      return;
    }
    changed.push(...workingTree.stdout.split(/\r?\n/).filter(Boolean));
  }

  const inScope = (repoPath) => {
    if (prefix) {
      if (!repoPath.startsWith(prefix)) return false;
      repoPath = repoPath.slice(prefix.length);
    }
    if (a.app === 'personal') return !repoPath.includes('/') || repoPath.startsWith('shared/');
    return repoPath === appDir || repoPath.startsWith(appDir + '/');
  };
  const stale = [...new Set(changed)].filter(inScope).sort();
  const detail = stale.length
    ? `${stale.length} changed path(s) after ${stamp}: ${stale.slice(0, 8).join(', ')}${stale.length > 8 ? ', …' : ''}`
    : `no tracked unit changes after ${stamp}`;
  const checkName = `stamp:${a.app}: unit files current for app-build`;
  if (stale.length) {
    const warning = `${checkName} — ${detail}`;
    stampWarnings.push(warning);
    console.log(`  · WARNING ${warning}`);
    return;
  }
  ok(checkName, true, detail);
}

// ---------- Stamp: <meta name="app-build"> must match BUILD in sw.js ----------
function stampCheck(root, a) {
  const swFile = path.join(root, a.sw);
  const dir = path.dirname(swFile);
  const htmlFile = path.join(dir, 'index.html');
  if (!ok(`stamp:${a.app}: index.html beside sw.js`, fs.existsSync(htmlFile), 'missing index.html')) return;
  if (!ok(`stamp:${a.app}: sw.js exists`, fs.existsSync(swFile), 'missing sw.js')) return;

  const h = fs.readFileSync(htmlFile, 'utf8');
  const mm = h.match(/<meta name="app-build" content="([^"]*)">/);
  if (!mm) {
    console.log(`  · stamp:${a.app}: no app-build meta; freshness check skipped`);
    return;
  }
  ok(`stamp:${a.app}: app-build in page`, true);

  const sw = fs.readFileSync(swFile, 'utf8');
  const m = sw.match(/const BUILD = '([^']+)';/) || sw.match(/const V='([^']+)';/)
    || sw.match(/var VERSION = '([^']+)';/) || sw.match(/const VERSION = '([^']+)';/)
    || sw.match(/var BUILD = '([^']+)';/);
  if (!ok(`stamp:${a.app}: stamp in sw.js`, !!m, 'no BUILD / V / VERSION')) return;
  ok(`stamp:${a.app}: stamp matches BUILD`, mm[1] === m[1], `app-build="${mm[1]}" BUILD="${m[1]}"`);
  stampFreshnessCheck(root, a, mm[1]);
}

async function swChecks(root, a) {
  const file = path.join(root, a.sw);
  const tag = `sw:${a.app}`;
  if (!ok(`${tag}: موجود`, fs.existsSync(file))) return;
  const src = fs.readFileSync(file, 'utf8');
  if (process.env.GATE_DEBUG) console.log('stage1', tag);

  ok(`${tag}: shield موجود`, src.includes('shield v1'));
  ok(`${tag}: APP صح`, src.includes(`var APP = '${a.app}'`));
  ok(`${tag}: النطاق صح`, src.includes(`var SCOPE_PATH = '${a.scope}'`));
  ok(`${tag}: كل بادئات كاشه`, a.prefixes.every((p) => src.includes(`"${p}"`) || src.includes(`'${p}'`)));
  ok(`${tag}: صفحة الطوارئ مقصورة`, !/rs\.map\(function\s*\(r\)\s*\{\s*return r\.unregister\(\)/.test(src));

  const uBefore = unhandled.length;
  // التثبيت: skipWaiting مايتنفذش قبل ما التخزين يخلص
  const fetchOk = async () => { await sleep(2); return new R('<html><body>SHELL</body></html>', { headers: { 'Content-Type': 'text/html' } }); };
  if (process.env.GATE_DEBUG) console.log('stage2', tag);
  let r = await runSW(src, ORIGIN, a.scope, { fetchImpl: fetchOk });
  if (!ok(`${tag}: يتحمّل`, !r.loadError, r.loadError && String(r.loadError))) return;
  let { ev, waits } = fire(r.env, 'install', {});
  await Promise.all(waits); await tick();
  const logAfter = r.env.log.slice();
  const iSkip = logAfter.indexOf('skipWaiting');
  /* ١٩ ديسمبر ٢٠٢٦: التخزين في التثبيت بقى مقبول بشكلين — add أو put.
     psychopathy بيخزّن بـfetch+c.put (النمط الآمن اللي منع مشكلة c.add)، فالبوابة ما تعتبرهاش فشل. */
  const lastAdd = logAfter.reduce((acc, x, i) => ((x.startsWith('add:') || x.startsWith('put:')) ? i : acc), -1);
  ok(`${tag}: بيتثبت`, lastAdd >= 0, 'مفيش ملفات اتخزنت');
  ok(`${tag}: skipWaiting بعد التخزين`, iSkip === -1 || lastAdd === -1 || iSkip > lastAdd,
     `add@${lastAdd} skip@${iSkip}`);

  // تحديث: فيه نسخة قديمة شغالة → التفعيل الذاتي مطلوب (قرار ٥: التحديث مابيستناش دوسة)
  let rA = await runSW(src, ORIGIN, a.scope, { fetchImpl: fetchOk, hasActive: true });
  const insA = fire(rA.env, 'install', {}); await Promise.all(insA.waits); await sleep(10); await tick(); await tick();
  ok(`${tag}: التحديث بيتفعّل لوحده`, rA.env.log.includes('skipWaiting'), rA.env.log.slice(-3).join(','));
  // ممنوع أي إعادة تحميل تلقائية: الـreload الوحيد المسموح هو زرار صفحة الطوارئ
  const reloadLines = src.split('\n').filter((l) => l.includes('location.reload'));
  ok(`${tag}: مفيش reload تلقائي`, reloadLines.every((l) => l.includes('OFFLINE_HTML')), `reload@${reloadLines.length}`);

  // وبعد ما الصفحة تبعت 'skip' (زرار «حدّث الآن») → يتفعّل
  const msg = fire(rA.env, 'message', { data: 'skip' }); await tick();
  ok(`${tag}: بيتفعّل لما الصفحة تطلب`, rA.env.log.includes('skipWaiting'));

  // أول تثبيت أصلًا (مفيش نسخة شغالة) → يتفعّل عادي
  let rB = await runSW(src, ORIGIN, a.scope, { fetchImpl: fetchOk, hasActive: false });
  const insB = fire(rB.env, 'install', {}); await Promise.all(insB.waits); await tick();
  ok(`${tag}: أول تثبيت بيتفعّل`, rB.env.log.includes('skipWaiting'));

  // زرار «حدّث الآن» بيتخزن مع القشرة
  ok(`${tag}: precache للزرار`, src.includes('/update-pill.js'));

  // قائمة الـprecache: كل مسار مطلق لازم يكون جوه نطاق التطبيق أو من تبعياته
  {
    const fm = src.match(/const F\s*=\s*\[([\s\S]*?)\];/) || src.match(/FILES\s*=\s*\[([\s\S]*?)\];/);
    if (fm) {
      const depsM = src.match(/var DEPS = (\[[^\]]*\])/);
      let deps = [];
      try { deps = JSON.parse(depsM ? depsM[1] : '[]'); } catch (e) { deps = []; }
      const items = [...fm[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
      const bad = items.filter((it) => {
        if (!it.startsWith('/')) return false;              // نسبي = جوه النطاق
        if (it.startsWith(a.scope)) return false;           // جوه نطاقه
        /* ١٩ ديسمبر ٢٠٢٦: /build-watch.js و/vcons.css ملفات مشتركة على نفس الأصل زي boot-guard
           وupdate-pill — بتتخزن مع كل تطبيق وهي بره نطاقه، فالبوابة ما تعتبرهاش خروج عن النطاق. */
        const SHARED = ['/update-pill.js', '/boot-guard.js', '/build-watch.js', '/vcons.css'];
        if (SHARED.some((x) => it === x || it.startsWith(x + '?'))) return false;
        /* ٢٩ ديسمبر ٢٠٢٦: /privacy/ صفحة مشتركة على نفس الأصل — لينك «الخصوصية» في فوتر كل تطبيق،
           وكل تطبيق بيخزّنها عشان تفتح أوفلاين من جوّاه. برّه نطاق التطبيق بس مش خروج عن النطاق،
           زي الملفات المشتركة فوق. */
        const SHARED_PAGES = ['/privacy/'];
        if (SHARED_PAGES.some((x) => it === x || it.startsWith(x + '?'))) return false;
        return !deps.some((d) => it.startsWith(d));         // أو تبعية مسجّلة
      });
      ok(`${tag}: precache كله جوه نطاقه`, bad.length === 0, bad.join(','));
      ok(`${tag}: precache مش فاضي`, items.length > 0);
    }
  }

  // الإصلاح الذاتي لسه موجود
  ok(`${tag}: الإصلاح الذاتي موجود`, src.includes('sw-heal'));

  // التفعيل: كاشات التطبيقات التانية ما تتمسحش
  r.env.store.set('occ-shell-old', new Map());
  r.env.store.set('kat-old', new Map());
  r.env.store.set('hub-shell-old', new Map());
  const before = [...r.env.store.keys()];
  const act = fire(r.env, 'activate', {});
  await Promise.all(act.waits); await tick();
  for (const foreign of ['occ-shell-old', 'kat-old', 'hub-shell-old']) {
    if (a.prefixes.some((p) => foreign.startsWith(p))) continue;
    ok(`${tag}: مامسحش ${foreign}`, r.env.store.has(foreign));
  }

  // مفيش نت + مفيش كاش: لازم Response حقيقي للصفحة
  if (process.env.GATE_DEBUG) console.log('stage3', tag);
  let r2 = await runSW(src, ORIGIN, a.scope, { fetchImpl: async () => { throw new Error('offline'); } });
  let nav = fire(r2.env, 'fetch', { request: { url: ORIGIN + a.scope, method: 'GET', mode: 'navigate' } });
  let res = nav.ev.__resp ? await nav.ev.__resp.catch(() => null) : null;
  ok(`${tag}: صفحة طوارئ وقت القطع`, !!res && res.status > 0 && res.status < 500 && String(res.body).includes('ما فتحش'));

  // مفيش نت + فيه كاش: لازم القشرة المتخزنة
  if (process.env.GATE_DEBUG) console.log('stage4', tag);
  let r3 = await runSW(src, ORIGIN, a.scope, { fetchImpl: fetchOk });
  const ins = fire(r3.env, 'install', {}); await Promise.all(ins.waits); await tick();
  r3.env.sandbox.fetch = async () => { throw new Error('offline'); };
  nav = fire(r3.env, 'fetch', { request: { url: ORIGIN + a.scope, method: 'GET', mode: 'navigate' } });
  res = nav.ev.__resp ? await nav.ev.__resp.catch(() => null) : null;
  ok(`${tag}: بيفتح من الكاش وقت القطع`, !!res && res.status === 200 && String(res.body).includes('SHELL'));

  // ملف جوه النطاق من الكاش وقت القطع
  const assetPath = a.scope + 'index.html';
  nav = fire(r3.env, 'fetch', { request: { url: ORIGIN + assetPath, method: 'GET', mode: 'cors' } });
  res = nav.ev.__resp ? await nav.ev.__resp.catch(() => null) : null;
  ok(`${tag}: ملف من الكاش وقت القطع`, !!res && res.status > 0 && res.status < 500, res ? String(res.status) : 'مفيش');

  // طلب من أصل تاني: مايتدخلش
  let cross = fire(r3.env, 'fetch', { request: { url: 'https://other.test/x.js', method: 'GET', mode: 'cors' } });
  ok(`${tag}: مابيتدخلش في أصل تاني`, cross.ev.__resp === undefined);

  // طلب تبع تطبيق تاني: مايتدخلش
  const otherPath = a.scope === '/' ? '/chapter/app.js' : '/zzz-other/app.js';
  let outScope = fire(r3.env, 'fetch', { request: { url: ORIGIN + otherPath, method: 'GET', mode: 'cors' } });
  ok(`${tag}: مابيتدخلش في ${otherPath}`, outScope.ev.__resp === undefined);

  // هيدرز الأمان على HTML
  if (process.env.GATE_DEBUG) console.log('stage5', tag);
  let r4 = await runSW(src, ORIGIN, a.scope, { fetchImpl: async () => new R('<html><body>NET</body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip', 'Content-Length': '27' } }) });
  nav = fire(r4.env, 'fetch', { request: { url: ORIGIN + a.scope, method: 'GET', mode: 'navigate' } });
  res = nav.ev.__resp ? await nav.ev.__resp.catch(() => null) : null;
  const csp = res && res.headers && res.headers.get('Content-Security-Policy');
  ok(`${tag}: CSP على الصفحة`, !!csp && csp.includes("default-src 'self'"), csp || 'مفيش');
  ok(`${tag}: مفيش Content-Encoding على HTML`, !!res && !res.headers.get('Content-Encoding'), res && String(res.headers.get('Content-Encoding')));
  ok(`${tag}: referrer/no-sniff`, !!res && res.headers.get('Referrer-Policy') === 'no-referrer' && res.headers.get('X-Content-Type-Options') === 'nosniff');

  // محاولة مسح كاش تطبيق تاني من جوه الـSW: لازم ترفض
  const foreignName = 'zzz-foreign-cache';
  r4.env.store.set(foreignName, new Map());
  let delRes;
  try { delRes = await r4.env.sandbox.caches.delete(foreignName); } catch (e) { delRes = 'threw:' + e.message; }
  ok(`${tag}: مفيش وعد سايب من غير معالجة`, unhandled.length === uBefore, unhandled.slice(uBefore).join(' | '));
  ok(`${tag}: قفل المسح شغال`, delRes === false && r4.env.store.has(foreignName), String(delRes));
}

async function fixCardCheck(root, a) {
  const f = path.join(root, a.sw);
  if (!fs.existsSync(f)) return; /* التطبيق مش في الشجرة — مش دورنا نقع */
  const src = fs.readFileSync(f, 'utf8');
  const m = src.match(/function fix\(\)\{[\s\S]*?\}<\/script>/);
  const tag = `fix:${a.app}`;
  if (!m) { /* مش فشل — التطبيق مالوش صفحة طوارئ جوه الـSW — بس لازم يبان في التقرير */
    console.log(`  · fix:${a.app}: مفيش صفحة طوارئ جوه الـSW — مش فحص`); return; }
  const code = m[0].replace(/<\/script>$/, '');
  const deleted = [], unreg = [];
  const scope = ORIGIN + a.scope;
  const page = {
    navigator: { serviceWorker: { getRegistrations: async () => [
      { scope }, { scope: ORIGIN + '/other/' }, { scope: ORIGIN + '/' } ] } },
    caches: { keys: async () => [...a.prefixes.map((p) => p + 'own'), 'occ-x', 'hub-shell-y'],
      delete: async (k) => { deleted.push(k); return true; } },
    location: { reload() {} }, Promise, console, setTimeout, URL
  };
  page.caches.delete = async (k) => { deleted.push(k); return true; };
  const vm = await import('node:vm');
  const ctx = vm.createContext(page);
  try { vm.runInContext(code + ';fix();', ctx); } catch (e) { }
  await sleep(30);
  ok(`${tag}: مامسحش كاش غريب`, deleted.every((k) => a.prefixes.some((p) => k.startsWith(p))), deleted.join(','));
}

function pageChecks(root, p) {
  const file = path.join(root, p);
  const tag = `page:${p}`;
  if (!ok(`${tag}: موجود`, fs.existsSync(file))) return;
  const html = fs.readFileSync(file, 'utf8');
  ok(`${tag}: CSP`, /http-equiv="Content-Security-Policy"/i.test(html) && html.includes("default-src 'self'"));
  ok(`${tag}: referrer`, /name="referrer"/i.test(html));
  const ext = [
    /<script[^>]+src="https?:\/\//i, /<link[^>]+href="https?:\/\//i,
    /<img[^>]+src="https?:\/\//i, /<iframe[^>]+src="https?:\/\//i,
    /url\(\s*['"]?https?:\/\//i
  ].filter((re) => re.test(html));
  ok(`${tag}: مفيش مورد خارجي`, ext.length === 0);
  ok(`${tag}: زرار «حدّث الآن»`, p === 'privacy/index.html' || /update-pill\.js/.test(html));
  ok(`${tag}: مفيش eval`, !/\beval\s*\(|new Function\s*\(/.test(html));
}

// ---------- live mode ----------
async function liveChecks(base) {
  const get = async (u) => {
    const url = u + (u.includes('?') ? '&' : '?') + 'cb=' + Date.now().toString(36) + Math.random().toString(36).slice(2);
    const r = await fetch(url, { redirect: 'follow', headers: { 'Cache-Control': 'no-cache' } });
    return { s: r.status, t: await r.text() };
  };
  for (const a of APPS) {
    const u = base.replace(/\/$/, '') + '/' + a.sw;
    let r; try { r = await get(u); } catch (e) { ok(`live:${a.app}`, false, 'fetch failed'); continue; }
    ok(`live:${a.app}: 200`, r.s === 200, String(r.s));
    ok(`live:${a.app}: shield`, r.t.includes('shield v1') && r.t.includes(`var APP = '${a.app}'`));
  }
  for (const p of PAGES) {
    const u = base.replace(/\/$/, '') + '/' + p;
    let r; try { r = await get(u); } catch (e) { ok(`live:${p}`, false, 'fetch failed'); continue; }
    ok(`live:${p}: 200`, r.s === 200, String(r.s));
    ok(`live:${p}: CSP`, /http-equiv="Content-Security-Policy"/i.test(r.t));
  }
}

// ---------- run ----------
const args = process.argv.slice(2);
const urlIdx = args.indexOf('--url');
if (urlIdx >= 0) {
  await liveChecks(args[urlIdx + 1]);
} else {
  const dirIdx = args.indexOf('--dir');
  const root = dirIdx >= 0 ? args[dirIdx + 1] : '.';
  for (const a of APPS) {
    const p0 = pass, f0 = fail;
    try {
      const swFile = path.join(root, a.sw);
      if (!fs.existsSync(swFile)) {
        ok(`sw:${a.app}: موجود`, false, 'الملف مش في الشجرة — التطبيق مش هيتفحص');
      } else if (a.stampOnly) {
        stampCheck(root, a);
      } else {
        await swChecks(root, a);
        stampCheck(root, a);
        await fixCardCheck(root, a);
      }
    } catch (e) {
      ok(`sw:${a.app}: التشغيل`, false, String((e && e.message) || e));
    }
    const dp = pass - p0, df = fail - f0;
    perApp.push({ app: a.app, pass: dp, fail: df });
    console.log(`… ${a.app}: ${dp} نجح · ${df} فشل`);
  }
  for (const p of PAGES) pageChecks(root, p);

  // بوابة: ممنوع أي إرسال 'skip' تلقائي أو reload تلقائي من الصفحة
  for (const p of PAGES) {
    const f = path.join(root, p);
    if (!fs.existsSync(f)) continue;
    const h = fs.readFileSync(f, 'utf8');
    ok(`صفحة ${p}: مفيش skip تلقائي`, !/postMessage\(\s*['"]skip['"]\s*\)/.test(h) && !h.includes('SKIP_WAITING'));
    /* ١٩ ديسمبر ٢٠٢٦ (قرار المالك ١٢:١٠): العكس بقى هو الصح — التحديث لازم يوصل لوحده،
       فالبوابة بتقبل إما reload بعد controllerchange أو تحميل /sw-boot.js المشترك. */
    if (/name="app-build"/.test(h)) ok(`صفحة ${p}: تحديث ذاتي (reload بعد controllerchange أو sw-boot)`, /controllerchange[\s\S]{0,400}?location\.reload/.test(h) || h.indexOf('sw-boot.js') > -1);
  }
  // بوابة: ستايل فوتر الصفحة الرئيسية ولينك الخصوصية
  {
    const f = path.join(root, 'index.html');
    if (fs.existsSync(f)) {
      const h = fs.readFileSync(f, 'utf8');
      ok('root: ستايل الفوتر', h.includes('shield-footer-fix'));
      ok('root: لينك الخصوصية موجود', h.includes('href="/privacy/"'));
      ok('root: لينك الخصوصية بلون مقروء', /body>footer a\[href="\/privacy\/"\]\{color:var\(--mut\)/.test(h));
    }
  }
  // بوابة: جارد الـreload المزدوج
  {
    const pill = path.join(root, 'update-pill.js');
    if (fs.existsSync(pill)) ok('pill: بيعلّم __updGoing', fs.readFileSync(pill, 'utf8').includes('__updGoing'));
    const en = path.join(root, 'entry.js');
    if (fs.existsSync(en)) ok('entry: بيحترم __updGoing', fs.readFileSync(en, 'utf8').includes('__updGoing'));
  }
  const pillPath = path.join(root, 'update-pill.js');
  if (ok('pill: موجود', fs.existsSync(pillPath))) {
    const pill = fs.readFileSync(pillPath, 'utf8');
    ok('pill: مفيش زرار انتظار', !pill.includes('حدّث الآن') && !pill.includes('up-pill'));
    ok('pill: مفيش reload', !pill.includes('location.reload'));
    ok('pill: مش بيمسك دوس', pill.includes('pointer-events:none'));
    ok('pill: بيسمع controllerchange', pill.includes('controllerchange'));
    ok('pill: مفيش مورد خارجي', !/https?:\/\//.test(pill));
  }
}
// ---------- بوابة CSS: توازن الأقواس في كل ملف لوحده + قاعدة من غير محدِّد ----------
/* ٢٣ ديسمبر ٢٠٢٦: إصحاح ٦:١٧–٢٦ طلع ٣ أزرار بدل ٤ بسبب `}` ناقصة في CSS،
   والصفحة كانت بتحمّل عادي فمفيش فحص لقطها. المنطق متاخد من بوابة الريبوهات التانية. */
function cssStrip(src) {
  let out = ''; let i = 0; const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      out += ' '.repeat(stop - i); i = stop; continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n) { if (src[j] === '\\') { j += 2; continue; } if (src[j] === c) break; if (src[j] === '\n') break; j++; }
      out += c + c; i = j + 1; continue;
    }
    out += c; i++;
  }
  return out;
}
function cssProblems(file) {
  const clean = cssStrip(fs.readFileSync(file, 'utf8'));
  const problems = [];
  const opens = (clean.match(/\{/g) || []).length;
  const closes = (clean.match(/\}/g) || []).length;
  if (opens !== closes) problems.push(`أقواس مش متوازنة: ${opens} { · ${closes} }`);
  let depth = 0, extraClose = 0;
  for (const ch of clean) { if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth < 0) { extraClose++; depth = 0; } } }
  if (extraClose) problems.push(`${extraClose} قوس قافل زيادة`);
  const bare = [];
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] !== '{') continue;
    let j = i - 1;
    while (j >= 0 && /\s/.test(clean[j])) j--;
    const prev = j >= 0 ? clean[j] : '';
    if (prev === '' || prev === '{' || prev === '}' || prev === ';') {
      bare.push(`سطر ${clean.slice(0, i).split('\n').length}`);
    }
  }
  if (bare.length) problems.push(`قاعدة من غير محدِّد (اسم كلاس ناقص): ${bare.slice(0, 5).join(' · ')}`);
  const q1 = (clean.match(/"/g) || []).length, q2 = (clean.match(/'/g) || []).length;
  if (q1 % 2 || q2 % 2) problems.push('علامة تنصيص مش مقفولة');
  let par = 0;
  for (const ch of clean) { if (ch === '(') par++; else if (ch === ')') par--; }
  if (par !== 0) problems.push('أقواس عادية مش متوازنة');
  return problems;
}
{
  const walkCss = (dir, out) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walkCss(p, out);
      else if (e.name.toLowerCase().endsWith('.css')) out.push(p);
    }
    return out;
  };
  const cssFiles = walkCss('.', []).sort();
  ok('css: فيه ملفات CSS', cssFiles.length > 0, `${cssFiles.length} ملف`);
  /* عيوب معروفة: بتتقرا من gate.config.json (ملف → بصمة المشكلة بالحرف + سبب).
     مطابقة البصمة بالحرف = تحذير مش فشل، والسبب بيطلع في المخرَج.
     أي اختلاف في الشكل، أو ملف جديد فيه نفس العيب = فشل عادي.
     drasat/khalas/part4 gold.css: سطر ٦ قوس زيادة — سِيبوا زي ما هو بقرار أبونا (٢٣ ديسمبر ٢٠٢٦). */
  const CSS_KNOWN = {};
  {
    const cands = [path.resolve('gate.config.json')];
    if (process.argv[1]) cands.push(path.resolve(path.dirname(process.argv[1]), '..', 'gate.config.json'));
    let cfg = null, used = null;
    for (const c of cands) { try { cfg = JSON.parse(fs.readFileSync(c, 'utf8')); used = c; break; } catch (e) { } }
    if (cfg && cfg.cssKnown && typeof cfg.cssKnown === 'object') Object.assign(CSS_KNOWN, cfg.cssKnown);
    console.log(`  · قائمة العيوب المعروفة: ${Object.keys(CSS_KNOWN).length}${used ? '' : ' — مفيش gate.config.json، فالقائمة فاضية'}`);
  }
  for (const f of cssFiles) {
    const rel = path.relative('.', f).split(path.sep).join('/');
    const probs = cssProblems(f);
    const sig = probs.join(' | ');
    if (!probs.length) { ok(`css: ${rel}`, true); continue; }
    const known = CSS_KNOWN[rel];
    if (known && known.signature === sig) { ok(`css: ${rel}`, true); console.log(`  · تحذير (معروف، مش فشل): ${rel} — ${sig}\n     السبب: ${known.reason || '—'}`); continue; }
    ok(`css: ${rel}`, false, sig);
  }
}
console.log('\n— لكل تطبيق —');
for (const r of perApp) console.log(`  ${r.app}: ${r.pass} نجح · ${r.fail} فشل`);
console.log(`\n${pass} نجح · ${fail} فشل`);
if (stampWarnings.length) {
  console.log(`\n— ${stampWarnings.length} تحذير ختم بناء —`);
  stampWarnings.forEach((warning) => console.log(' - ' + warning));
}
console.log('  limitation: shared/** is checked only against the personal/root stamp, although other apps also use shared assets.');
console.log('\n— مش مغطاة بالبوابة (بتتنشر من مكان تاني) —');
for (const e of EXTERNAL) console.log(`  ${e.app}: ${e.reason}`);
// ---------- بوابة: اتساق السندات بين المصدر والمقسّم ----------
{
  try {
    const di = process.argv.indexOf('--dir');
    const gateRoot = di >= 0 ? process.argv[di + 1] : '.';
    const chDir = path.join(gateRoot, 'chapter');
    const idxP = path.join(chDir, 'books-index.json');
    if (fs.existsSync(idxP)) {
      const idx = JSON.parse(fs.readFileSync(idxP, 'utf8'));
      const books = [];
      (function walk(o) {
        if (Array.isArray(o)) { o.forEach(walk); return; }
        if (o && typeof o === 'object') {
          if (o.id && o.file && o.ch) books.push(o);
          Object.values(o).forEach(walk);
        }
      })(idx);
      const diffs = [];
      for (const b of books) {
        const h = b.file.split('.')[1];
        const sp = path.join(chDir, 'data', b.file);
        if (!fs.existsSync(sp)) continue;
        let src;
        try { src = JSON.parse(fs.readFileSync(sp, 'utf8')); } catch (_) { continue; }
        const chs = Array.isArray(src) ? src : (src.chapters || []);
        for (const c of chs) {
          const fp = path.join(chDir, 'data', 'c', h, c.n + '.json');
          if (!fs.existsSync(fp)) continue;
          let j;
          try { j = JSON.parse(fs.readFileSync(fp, 'utf8')); } catch (_) { continue; }
          const pts = Array.isArray(j) ? j : (j.points || j.pts || []);
          const spts = c.pts || [];
          if (pts.length !== spts.length) continue;
          const cnt = (arr) => arr.filter((x) => x && x.f && typeof x.f === 'object' && x.f.who).length;
          const a = cnt(spts), b2 = cnt(pts);
          if (a !== b2) diffs.push((b.name || b.id) + ' ' + c.n + ': مصدر ' + a + ' / مقسّم ' + b2);
        }
      }
      ok('chapter: السندات متساوية بين المصدر والمقسّم', diffs.length === 0, diffs.slice(0, 3).join(' · '));
    }
  } catch (e) {
    ok('chapter: فحص اتساق السندات اشتغل', false, String(e && e.message));
  }
}
// ---------- بوابة: الوضع الجديد لإصحاح × دقيقة ----------
{
  try {
    const di = process.argv.indexOf('--dir');
    const gateRoot = di >= 0 ? process.argv[di + 1] : '.';
    const nm = path.join(gateRoot, 'tools', 'check-newmode.mjs');
    if (fs.existsSync(nm)) {
      const r = spawnSync(process.execPath, [nm, '--dir', gateRoot], { encoding: 'utf8' });
      const out = ((r.stdout || '') + (r.stderr || '')).trim();
      ok('chapter: الوضع الجديد (١٠ نقاط · تغطية متصلة · ٢٠–٣٢ كلمة · مفيش افتتاح سردي)', r.status === 0, out.split('\n').slice(0, 3).join(' · ').slice(0, 300));
    }
  } catch (e) {
    ok('chapter: فحص الوضع الجديد اشتغل', false, String(e && e.message));
  }
}
// ---------- بوابة: نسب الاقتباسات ----------
{
  try {
    const di2 = process.argv.indexOf('--dir');
    const gateRoot = di2 >= 0 ? process.argv[di2 + 1] : '.';
    // فحص النسب: بيشتغل بس لو فيه نصوص صفحات في chapter/_pages/<book>.json
    const pagesDir = path.join(gateRoot, 'chapter', '_pages');
    const auditPy = path.join(gateRoot, 'tools', 'attribution-audit.py');
    if (fs.existsSync(pagesDir) && fs.existsSync(auditPy)) {
      const booksJson = path.join(gateRoot, 'chapter', 'books.json');
      let bl = [];
      try { bl = JSON.parse(fs.readFileSync(booksJson, 'utf8')).books || []; } catch (e) { bl = []; }
      let bad = 0, checked = 0, out = [];
      for (const b of bl) {
        const pg = path.join(pagesDir, (b.id || '') + '.json');
        const tp = path.join(gateRoot, 'chapter', 'data', b.file || '');
        if (!b.id || !b.file || !fs.existsSync(pg) || !fs.existsSync(tp)) continue;
        checked++;
        const r2 = spawnSync('python3', [auditPy, '--pages', pg, '--tafseer', tp], { encoding: 'utf8' });
        if (r2.status !== 0) { bad++; out.push((b.id + ': ' + ((r2.stdout || '') + (r2.stderr || '')).split('\n').slice(0, 3).join(' · ')).slice(0, 200)); }
      }
      ok('chapter: نسب الاقتباسات (' + checked + ' سفر بنصوص صفحات)', bad === 0, bad ? out.slice(0, 3).join(' | ') : 'مفيش اقتباس منسوب غلط');
    }
  } catch (e) {
    ok('chapter: فحص النسب اشتغل', false, String(e && e.message));
  }
}
// ---------- بوابة: اسم القمص تادرس يعقوب ملطي كاملًا في كل حقل إسناد ----------
{
  try {
    const diN = process.argv.indexOf('--dir');
    const gateRootN = diN >= 0 ? process.argv[diN + 1] : '.';
    const nc = path.join(gateRootN, 'tools', 'name-check.mjs');
    if (fs.existsSync(nc)) {
      const rN = spawnSync(process.execPath, [nc, '--dir', gateRootN], { encoding: 'utf8' });
      const outN = ((rN.stdout || '') + (rN.stderr || '')).trim();
      ok('كل التطبيقات: «القمص تادرس يعقوب ملطي» كامل في حقول الإسناد', rN.status === 0, outN.split('\n').slice(0, 4).join(' · ').slice(0, 300));
    }
  } catch (e) {
    ok('فحص الاسم اشتغل', false, String(e && e.message));
  }
}
if (fail) { console.log('\nاللي فشل:'); fails.forEach((f) => console.log(' - ' + f)); process.exit(1); }
console.log('البوابة مفتوحة ✅');
