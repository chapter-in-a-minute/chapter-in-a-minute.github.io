'use strict';
const $app = document.getElementById('app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const APP = 'إصحاح X دقيقة';
const APPX = 'إصحاح <span class="x">X</span> دقيقة';
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
const norm = s => String(s).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي');
const ICONS = [
    [/محرق|نار|يوقد|لهيب/, '🔥'], [/ذبيح|ذبح|فداء|كفار|تكفير|صليب|افتد/, '✝️'], [/(^|[^ء-ي])(ال|و|ب|ف|ل|ك|وب|ول|فب|فل|بال|وال|لل|فال|كال)?دم(اء|ه|ها|ك|كم|نا|هم)?([^ء-ي]|$)/, '🩸'],
    [/صلا|دعا|صرخ|نداء|يسلم/, '🙏'], [/روح|حمام|طير|يمام/, '🕊️'], [/ملك|عرش|مملك/, '👑'],
    [/كاهن|كهنو|هارون|لاوي/, '🕯️'], [/خيمة|مسكن|هيكل|مقدس|تابوت|مذبح/, '⛪'],
    [/عهد|ميثاق|شريع|فرائض|وصايا|وصية|ناموس|فريضة/, '📜'], [/قضاء|حكم|عدل|دينونة/, '⚖️'],
    [/خطي|شرير|اثم|تجديف|عصا|معصية/, '⚠️'], [/توب|رجوع|رجع/, '↩️'], [/برك|بارك|مطر|غلة|خصب/, '🌿'],
    [/خبز|فطير|مائدة|طعام|اكل|تقدمة|قربان|دقيق|المن/, '🍞'], [/زيت|دهن|مسحة/, '🫒'],
    [/ماء|مياه|بحر|نهر|اغتسل|غسل|يغسل/, '💧'], [/نور|ضياء|منارة|سرج/, '💡'], [/سبت|راحة/, '🌅'],
    [/عيد|هتاف|بوق|احتفال/, '📯'], [/سماء|نجم|شمس|قمر/, '🌟'], [/ارض|جبل|برية|صحراء|وعد/, '⛰️'],
    [/شعب|جماعة|بني اسرائيل|اسباط|سبط|عشيرة|رئيس|شيخ/, '👥'], [/قلب|محب|احب/, '❤️'], [/ملاك/, '😇'],
    [/امراة|زوج|ولد|ابن|بنت|نسل|ولادة|حبل/, '👶'], [/موت|مات|رجم|قبر|قتل/, '🌑'],
    [/برص|طهارة|طاهر|نجس|مرض/, '🧼'], [/احص|عد |محاسب|جيش|حرب|قتال|سيف/, '⚔️'], [/غنم|بقر|ثور|كبش|حيوان|بهائم|ضان/, '🐑'],
];
const iconFor = t => { const n = norm(t); for (const [re, ic] of ICONS) if (re.test(n)) return ic; return '📖'; };
// ---------- book introduction, chapter background, book summary ----------
const REF_RE = /(?:(?:[٠-٩0-9]{1,3})\s+)?([\u0621-\u064A]{2,9})\s*([٠-٩0-9]{1,3})\s*:\s*([٠-٩0-9]{1,3})(?:\s*[–—-]\s*[٠-٩0-9]{1,3})?/g;
const refs = s => esc(s).replace(REF_RE, m => `<span class="ref">${m}</span>`);
const paras = t => String(t || '').split(/\n{2,}/).map(x => x.trim()).filter(Boolean);
const LEAD_RE = /^([^:：]{2,26}):\s*([\s\S]+)$/;
function proseBlock(t) {
  return paras(t).map(p => {
    const lines = p.split('\n').map(x => x.trim()).filter(Boolean);
    if (lines.length > 1) return `<h3 class="blk">${esc(lines[0].replace(/[:：]\s*$/, ''))}</h3>` + lines.slice(1).map(x => `<p class="li">${refs(x)}</p>`).join('');
    const m = lines[0].match(LEAD_RE);
    return `<p>${m ? `<b class="lead">${esc(m[1])}:</b> ` + refs(m[2]) : refs(lines[0])}</p>`;
  }).join('');
}
function metaView(b, kicker, title, text) { return `<div class="opening"><p class="opening-k">${esc(kicker)}</p><h2>${esc(title)}</h2>${proseBlock(text)}</div>`; }
function srcLines(jb) {
  const L = [];
  if (jb.src_jewish && jb.src_jewish !== 'لا شيء') L.push(`<b>المصادر اليهودية:</b> ${esc(jb.src_jewish)}`);
  if (jb.src_other && jb.src_other !== 'لا شيء') L.push(`<b>مصادر أخرى:</b> ${esc(jb.src_other)}`);
  return L.length ? `<div class="srcs">${L.join('<br>')}</div>` : '';
}
async function getMeta(b) {
  if (!b.meta) return null;
  const url = 'data/' + b.meta;
  let res = null;
  try { if (window.caches) res = await caches.match(url); } catch (e) { }
  if (!res) {
    res = await fetch(url); if (!res.ok) throw new Error('meta');
    try { if (window.caches) { const cp = res.clone(); caches.open(DATA_CACHE).then(c => c.put(url, cp)).catch(() => { }); } } catch (e) { }
  }
  return res.json();
}
const TABS = [['text', 'النص'], ['bg', 'الخلفية'], ['pts', 'النقاط'], ['tafsir', 'التفسير'], ['fathers', 'الآباء'], ['app', 'التطبيق']];
const BOOK_TABS = [['ch', 'الإصحاحات'], ['intro', 'المقدمة'], ['summary', 'الملخص']];
const tabsFor = ch => TABS.filter(([v]) => v !== 'bg' || (ch && ch.jb));

// ---------- storage ----------
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
};
let read = store.get('ekhah-read.v2', {});
let ptread = store.get('ekhah-ptread.v2', {});
let zoom = store.get('ekhah-zoom.v1', 100);
const applyZoom = () => { zoom = Math.min(220, Math.max(80, zoom)); document.documentElement.style.setProperty('--z', zoom / 100); store.set('ekhah-zoom.v1', zoom); const v = document.getElementById('zv'); if (v) v.textContent = ar(zoom) + '٪'; };
applyZoom();

// ---------- data ----------
let BOOKS = [], BUILD = '';
const cacheMem = {};
const DATA_CACHE = 'ekhah-data';
async function getBook(b) {
  if (cacheMem[b.id]) return cacheMem[b.id];
  const url = 'data/' + b.file;
  let res = null;
  try { if (window.caches) res = await caches.match(url); } catch (e) { }
  if (!res) {
    res = await fetch(url);
    if (!res.ok) throw new Error('load');
    try { if (window.caches) { const cp = res.clone(); caches.open(DATA_CACHE).then(c => c.put(url, cp)).catch(() => { }); } } catch (e) { }
  }
  cacheMem[b.id] = await res.json();
  return cacheMem[b.id];
}
const dl = { done: 0, total: 0, running: false, err: false };
async function downloadAll() {
  if (dl.running || !window.caches) return;
  dl.running = true; dl.err = false;
  try {
    const c = await caches.open(DATA_CACHE);
    const keep = new Set(BOOKS.flatMap(b => [b.file, b.meta].filter(Boolean).map(f => new URL('data/' + f, location.href).href)));
    for (const k of await c.keys()) if (!keep.has(k.url)) await c.delete(k);
    dl.total = BOOKS.length; dl.done = 0;
    for (const b of BOOKS) {
      for (const f of [b.file, b.meta].filter(Boolean)) {
        const url = 'data/' + f;
        if (!(await c.match(url))) { const r = await fetch(url); if (!r.ok) throw new Error('dl'); await c.put(url, r); }
      }
      dl.done++; paintDl();
    }
  } catch (e) { dl.err = true; }
  dl.running = false; paintDl();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
}
function paintDl() {
  const el = document.getElementById('dl'); if (!el) return;
  const p = dl.total ? Math.round(dl.done / dl.total * 100) : 0;
  let msg;
  if (!window.caches || !('serviceWorker' in navigator)) msg = 'هذا المتصفح لا يدعم العمل دون إنترنت.';
  else if (dl.running) msg = `جارٍ تنزيل الكتب للعمل دون إنترنت: ${ar(dl.done)} من ${ar(dl.total)}`;
  else if (dl.err) msg = 'توقف التنزيل (تحقق من الاتصال). <button class="btn" id="dlretry">إعادة المحاولة</button>';
  else if (dl.total && dl.done === dl.total) msg = '✓ كل الكتب محفوظة على هذا الجهاز وتعمل دون إنترنت.';
  else msg = '';
  el.innerHTML = msg + (dl.running ? `<div class="prog"><i style="width:${p}%"></i></div>` : '');
  const r = document.getElementById('dlretry'); if (r) r.onclick = downloadAll;
}

// ---------- views ----------
const totalCh = () => BOOKS.reduce((s, b) => s + b.ch.length, 0);
const totalPts = () => BOOKS.reduce((s, b) => s + b.ch.reduce((x, c) => x + c.c, 0), 0);
const readCount = () => Object.values(read).reduce((s, a) => s + a.length, 0);
function zbar() { return `<div class="zb" role="group" aria-label="حجم الخط"><button class="btn" data-z="-10" aria-label="تصغير الخط">أ−</button><button class="btn" data-z="0" aria-label="إعادة الحجم الأصلي" id="zv">${ar(zoom)}٪</button><button class="btn" data-z="10" aria-label="تكبير الخط">أ+</button></div>`; }
function shell(title, body, back) {
  $app.innerHTML = `<header class="top">${back ? `<a class="btn" href="${back}" aria-label="رجوع">←</a>` : ''}<h1>${title}</h1>${zbar()}</header><main>${body}</main><div class="bar" id="upd"><span>يوجد تحديث للتطبيق.</span><button class="btn on" id="updbtn">تحديث الآن</button></div>`;
  $app.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { const d = +b.dataset.z; zoom = d ? zoom + d : 100; applyZoom(); });
  if (updateReady) showUpd();
}
function route() {
  const h = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!BOOKS.length) return;
  if (h[0] === 'b' && h[1]) {
    const b = BOOKS.find(x => x.id === h[1]);
    if (b) return h[2] ? viewChapter(b, +h[2]) : viewBook(b);
  }
  if (h[0] === 's') return viewSearch(decodeURIComponent(h[1] || ''));
  viewIndex();
}
let idxQ = '';
function viewIndex() {
  const k = norm(idxQ.trim());
  const list = b => !k || norm(b.name).includes(k) || b.ch.some(c => norm(c.t).includes(k) || norm(c.g).includes(k));
  const sec = (t, label) => { const l = BOOKS.filter(b => b.test === t && list(b)); return l.length ? `<h2>${label} <span class="cap">${ar(l.length)} سفرًا</span></h2><div class="grid">${l.map(b => { const r = (read[b.id] || []).length; return `<a class="card" href="#/b/${b.id}"><span class="nm">${esc(b.name)}</span><span class="dt">${ar(b.ch.length)} إصحاحًا${r ? ' · قرأتَ ' + ar(r) : ''}</span></a>`; }).join('')}</div>` : ''; };
  shell(APPX, `<div class="hero"><img src="icons/hero.jpg" alt="${APP}" width="640" height="640"><div class="herocap">${APPX}</div></div><p class="cap">${ar(BOOKS.length)} سفرًا، ${ar(totalCh())} إصحاحًا، ${ar(totalPts())} نقطة بنص فان دايك، مع تفسير القمص تادرس يعقوب ملطي وأقوال الآباء وتطبيق عملي لكل إصحاح. قرأتَ ${ar(readCount())} إصحاحًا.</p>
  <div class="box" id="dl"></div>
  <input type="search" id="q" placeholder="ابحث باسم سفر أو بعنوان إصحاح" value="${esc(idxQ)}" aria-label="بحث">
  <div class="actions"><button class="btn" id="deep">ابحث داخل النصوص والنقاط في كل الأسفار</button></div>
  ${sec('OT', 'العهد القديم')}${sec('NT', 'العهد الجديد')}
  <p class="cap">نص الآيات: ترجمة فان دايك (ebible.org)، وبعض الأسفار القانونية الثانية من ترجمات أخرى كما في المصدر. التفسير من تفسير القمص تادرس يعقوب ملطي على كنوز قبطية، مختصرًا مع رابط للنص الكامل. تقدّمك في القراءة محفوظ على هذا الجهاز فقط.</p>`);
  const q = document.getElementById('q');
  q.oninput = () => { idxQ = q.value; const p = q.selectionStart; viewIndex(); const n = document.getElementById('q'); n.focus(); try { n.setSelectionRange(p, p); } catch (e) { } };
  document.getElementById('deep').onclick = () => { if (norm(idxQ.trim()).length < 2) { q.focus(); return; } location.hash = '#/s/' + encodeURIComponent(idxQ.trim()); };
  paintDl();
}
let bookTab = 'ch';
async function viewBook(b, keep) {
  if (!keep) bookTab = 'ch';
  const rd = read[b.id] || [];
  let meta = null;
  if (b.meta) { try { meta = await getMeta(b); } catch (e) { } }
  if (!meta && bookTab !== 'ch') bookTab = 'ch';
  let body = '';
  if (meta) body += `<div class="tabs booktabs" role="tablist">${BOOK_TABS.map(([v, l]) => `<button class="btn${bookTab === v ? ' on' : ''}" data-btab="${v}" role="tab">${l}</button>`).join('')}</div>`;
  if (bookTab === 'intro' && meta) body += metaView(b, 'مقدمة السفر', 'مقدمة ' + b.name, meta.intro);
  else if (bookTab === 'summary' && meta) body += metaView(b, 'ملخص السفر', 'ملخص ' + b.name, meta.summary);
  else body += `<p class="cap">${ar(b.ch.length)} إصحاحًا · قرأتَ ${ar(rd.length)}</p><div class="grid">${b.ch.map(c => `<a class="card" href="#/b/${b.id}/${c.n}"><span class="num">${ar(c.n)}${rd.includes(c.n) ? ' ✓' : ''}</span><span class="nm">${esc(c.t)}</span><span class="dt">${ar(c.c)} نقطة · ${esc(c.g)}</span></a>`).join('')}</div>`;
  shell(esc(b.name), body, '#/');
  $app.querySelectorAll('[data-btab]').forEach(t => t.onclick = () => { bookTab = t.dataset.btab; viewBook(b, true); window.scrollTo(0, 0); });
  window.scrollTo(0, 0);
}
let curTab = 'text';
async function viewChapter(b, n, keepTab) {
  if (!keepTab) curTab = 'text';
  shell(esc(b.name), '<p class="cap">جارٍ التحميل…</p>', '#/b/' + b.id);
  let data;
  try { data = await getBook(b); } catch (e) { $app.querySelector('main').innerHTML = '<div class="box">تعذر تحميل هذا السفر. تأكد من الاتصال بالإنترنت لأول مرة، ثم حاول مرة أخرى.</div>'; return; }
  const i = data.findIndex(c => c.n === n); if (i < 0) { location.hash = '#/b/' + b.id; return; }
  const ch = data[i], rd = (read[b.id] || []).includes(n), pr = ptread[b.id] || [];
  if (curTab === 'bg' && !ch.jb) curTab = 'text';
  let body = `<p class="cap">الإصحاح ${ar(n)}</p><h2>${APPX} | ${esc(ch.t)}</h2><div class="tabs" role="tablist">${tabsFor(ch).map(([v, l]) => `<button class="btn${curTab === v ? ' on' : ''}" data-tab="${v}" role="tab">${l}</button>`).join('')}</div>`;
  if (curTab === 'text') body += ch.v.map(v => `<p class="v" id="v${v.n}"><b>${ar(v.n)}</b>${esc(v.t)}</p>`).join('');
  else if (curTab === 'bg') body += ch.jb ? `<div class="jb"><p class="jb-k">الخلفية اليهودية</p>${ch.jb.ctx ? `<p>${refs(ch.jb.ctx)}</p>` : ''}${ch.jb.trad ? `<h4>التقليد اليهودي</h4><p>${refs(ch.jb.trad)}</p>` : ''}${ch.jb.chr ? `<h4>قراءة آبائية</h4><p>${refs(ch.jb.chr)}</p>` : ''}${srcLines(ch.jb)}</div>` : '<div class="box">لا توجد خلفية لهذا الإصحاح بعد.</div>';
  else if (curTab === 'pts') body += `<div class="pts">${ch.pts.map((p, j) => { const r = pr.includes(n + '.' + j); return `<button class="pt${r ? ' read' : ''}" data-pt="${j}"><span class="top"><span class="badge">${r ? '✓' : ar(p.a) + (p.b !== p.a ? '–' + ar(p.b) : '')}</span><span>${iconFor(p.t)}</span></span><span class="ptx">${esc(p.t)}</span></button>`; }).join('')}</div>`;
  else if (curTab === 'tafsir') body += `<div class="sec"><p>${esc(ch.s)}</p>${ch.secs.map(s => `<h3>الآيات ${esc(ar(s.r))}${s.t ? ': ' + esc(s.t) : ''}</h3>${String(s.p).split(/\n\n+/).map(x => `<p>${esc(x)}</p>`).join('')}`).join('')}${ch.url ? `<p><a href="${esc(ch.url)}" target="_blank" rel="noopener">اقرأ تفسير القمص تادرس يعقوب ملطي كاملًا على كنوز قبطية</a></p>` : ''}</div>`;
  else if (curTab === 'fathers') body += `<p class="cap">الأقوال منقولة عن تفسير القمص تادرس يعقوب ملطي، مترجمة عن الإنجليزية، مع المصدر الذي ذكره.</p>` + (ch.fq.length ? ch.fq.map(q => `<blockquote>«${esc(q.q)}»<br><span class="src">${esc(q.who || q.w || '')}${(q.src || q.s) ? '، ' + esc(q.src || q.s) : ''}</span></blockquote>`).join('') : '<div class="box"><b>لا أقوال لهذا الإصحاح</b><br>لا يورد التفسير المنشور لهذا الإصحاح أقوالًا منسوبة للآباء، ولم نضف أي قول من عندنا.</div>');
  else body += `<div class="box app"><span class="app-lbl">تطبيق عملي</span><p class="app-txt">${esc(ch.p)}</p></div>`;
  body += `<div class="actions"><button class="btn${rd ? ' on' : ''}" id="rd">${rd ? 'قرأتُ هذا الإصحاح ✓' : 'علّم أنني قرأته'}</button><button class="btn" id="top">أعلى الصفحة</button></div><div class="actions">${i > 0 ? `<a class="btn" href="#/b/${b.id}/${data[i - 1].n}">الإصحاح السابق</a>` : ''}${i < data.length - 1 ? `<a class="btn" href="#/b/${b.id}/${data[i + 1].n}">الإصحاح التالي</a>` : ''}<a class="btn ghost" href="#/b/${b.id}">فهرس السفر</a></div>`;
  $app.querySelector('main').innerHTML = body;
  $app.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { curTab = t.dataset.tab; viewChapter(b, n, true); window.scrollTo(0, 0); });
  $app.querySelectorAll('[data-pt]').forEach(t => t.onclick = () => {
    const j = +t.dataset.pt, p = ch.pts[j]; const a = ptread[b.id] || []; const k = n + '.' + j;
    if (!a.includes(k)) { ptread[b.id] = [...a, k]; store.set('ekhah-ptread.v2', ptread); }
    curTab = 'text'; viewChapter(b, n, true).then(() => {
      let first = null;
      for (let v = +p.a; v <= +p.b; v++) { const el = document.getElementById('v' + v); if (el) { el.classList.remove('hi'); void el.offsetWidth; el.classList.add('hi'); first = first || el; } }
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
  const rb = document.getElementById('rd'); if (rb) rb.onclick = () => { const a = read[b.id] || []; read[b.id] = a.includes(n) ? a.filter(x => x !== n) : [...a, n]; store.set('ekhah-read.v2', read); viewChapter(b, n, true); };
  const tb = document.getElementById('top'); if (tb) tb.onclick = () => window.scrollTo(0, 0);
  if (!keepTab) window.scrollTo(0, 0);
}
let searchTok = 0;
async function viewSearch(q) {
  const tok = ++searchTok, k = norm(q);
  shell(esc('نتائج البحث'), `<p class="cap">البحث عن «${esc(q)}»</p><div class="prog"><i id="sp"></i></div><p class="cap" id="sst">جارٍ البحث…</p><div id="sres" class="pts"></div>`, '#/');
  const out = []; let i = 0;
  for (const b of BOOKS) {
    if (tok !== searchTok) return;
    i++; document.getElementById('sst').textContent = 'جارٍ البحث في ' + b.name + '…'; document.getElementById('sp').style.width = Math.round(i / BOOKS.length * 100) + '%';
    let data; try { data = await getBook(b); } catch (e) { continue; }
    for (const c of data) {
      const pt = c.pts.find(p => norm(p.t).includes(k));
      const v = pt ? null : c.v.find(x => norm(x.t).includes(k));
      if (pt || v) out.push(`<a class="pt" href="#/b/${b.id}/${c.n}"><span class="top"><span class="badge">${esc(b.name)} ${ar(c.n)}</span><span>${pt ? 'نقطة' : 'آية ' + ar(v.n)}</span></span>${esc(pt ? pt.t : v.t)}</a>`);
      if (out.length >= 80) break;
    }
    document.getElementById('sres').innerHTML = out.join('');
    if (out.length >= 80) break;
  }
  document.getElementById('sst').textContent = out.length ? `${ar(out.length)} نتيجة${out.length >= 80 ? ' (أول ٨٠)' : ''}` : 'لا نتائج.';
}

// ---------- update + service worker ----------
let updateReady = null;
function showUpd() { const u = document.getElementById('upd'); if (!u) return; u.classList.add('show'); document.getElementById('updbtn').onclick = () => { if (updateReady) updateReady.postMessage('skip'); }; }
function setupSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').then(reg => {
    const track = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { updateReady = w; showUpd(); } });
    if (reg.waiting && navigator.serviceWorker.controller) { updateReady = reg.waiting; showUpd(); }
    reg.addEventListener('updatefound', () => track(reg.installing));
    setInterval(() => reg.update().catch(() => { }), 6 * 3600 * 1000);
  }).catch(() => { });
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
}
window.addEventListener('hashchange', route);
(async function init() {
  setupSW();
  try {
    let res = await fetch('books.json', { cache: 'no-cache' }).catch(() => null);
    if (!res || !res.ok) res = await caches.match('books.json');
    const j = await res.json(); BOOKS = j.books; BUILD = j.build;
  } catch (e) { $app.innerHTML = '<p style="padding:20px">تعذر تحميل الفهرس. افتح التطبيق مرة واحدة مع اتصال بالإنترنت.</p>'; return; }
  route();
  setTimeout(downloadAll, 1500);
})();
