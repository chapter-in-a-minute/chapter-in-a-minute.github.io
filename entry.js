'use strict';
// ---------- الوضع الليلي (نهاري / ليلي / تلقائي) — نفس مفاتيح باقي التطبيقات ----------
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
let theme = store.get('ekhah-theme.v1', 'auto');
const prefersDark = () => window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches;
const THEME_ICON = { auto: '◐', light: '☀', dark: '☾' };
const THEME_LBL = { auto: 'الوضع: تلقائي (يتبع النظام)', light: 'الوضع: نهاري', dark: 'الوضع: ليلي' };
function applyPrefs() {
  const dark = theme === 'dark' || (theme === 'auto' && prefersDark());
  const r = document.documentElement;
  r.dataset.theme = dark ? 'dark' : 'light';
  r.dataset.pref = theme;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', dark ? '#0e1a24' : '#f5efe3');
  const b = document.getElementById('tb');
  if (b) { b.textContent = THEME_ICON[theme] || '◐'; b.title = THEME_LBL[theme] || ''; b.setAttribute('aria-label', THEME_LBL[theme] || 'تغيير الوضع'); }
}
applyPrefs();
try { matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { if (theme === 'auto') applyPrefs(); }); } catch (e) {}
const cycleTheme = () => { theme = theme === 'auto' ? 'light' : theme === 'light' ? 'dark' : 'auto'; store.set('ekhah-theme.v1', theme); applyPrefs(); };

(async () => {
  if (location.hash) { location.replace('/chapter/' + location.hash); return; }
  const $app = document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ar = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const norm = s => String(s).replace(/[\u064B-\u0652]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647').toLowerCase();
  let apps = [];
  try {
    const r = await fetch('apps.json', { cache: 'no-cache' });
    apps = await r.json();
  } catch (e) {
    $app.innerHTML = '<p class="loading">تعذّر تحميل القائمة.</p>';
    return;
  }

  let booksData = null;
  const loadReading = async () => {
  let readHtml = '';
  try {
    const rb = await fetch('chapter/books.json', { cache: 'no-cache' });
    booksData = (await rb.json()).books;
    const total = booksData.reduce((s, b) => s + b.ch.length, 0);
    const byId = {}; booksData.forEach(b => byId[b.id] = b);
    const ls = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
    const last = ls('ekhah-last.v1');
    const read = ls('ekhah-read.v2') || {};
    const readCount = Object.values(read).reduce((s, a) => s + (Array.isArray(a) ? a.length : 0), 0);
    if (last && byId[last.b]) {
      const b = byId[last.b];
      const ch = b.ch.find(c => c.n === last.n) || b.ch[0];
      const pct = total ? Math.round(readCount / total * 100) : 0;
      readHtml += `<a class="banner" href="/chapter/#/b/${esc(b.id)}/${ch.n}">
        <span class="bk">تابع من حيث توقفت</span>
        <span class="bt">${esc(b.name)} · الإصحاح ${ar(ch.n)} — ${esc(ch.t)}</span>
        <span class="bpr"><i style="width:${pct}%"></i></span>
        <span class="bp">قرأتَ ${ar(readCount)} من ${ar(total)} إصحاحًا · <b class="pct">${ar(pct)}٪</b></span>
      </a>`;
    }
    const day = Math.floor(Date.now() / 86400000);
    let idx = total ? day % total : 0, pick = null;
    for (const b of booksData) { if (idx < b.ch.length) { pick = { b, c: b.ch[idx] }; break; } idx -= b.ch.length; }
    if (pick) {
      readHtml += `<a class="today" href="/chapter/#/b/${esc(pick.b.id)}/${pick.c.n}">
        <span class="tk">إصحاح اليوم</span>
        <span class="tt">${esc(pick.b.name)} · الإصحاح ${ar(pick.c.n)}</span>
        <span class="td">${esc(pick.c.t)}</span>
        <span class="tg">${esc(pick.c.g)}</span>
        <span class="go">اقرأ الآن ‹</span>
      </a>`;
    }
  } catch (e) { /* reading widgets stay hidden without data */ }
  const slot = document.getElementById('reading'); if (slot) slot.innerHTML = readHtml;
  };

  const hh = new Date().getHours();
  const greet = hh < 12 ? 'صباح الخير' : hh >= 17 ? 'مساء الخير' : 'نهارك سعيد';
  $app.innerHTML = `<div class="wrap">
<header class="top">
<div class="row nav"><a class="tbtn hub" href="/" data-back aria-label="رجوع">رجوع</a><button class="tbtn home" id="hm" aria-label="أعلى الصفحة"></button><button class="tbtn" id="tb" data-theme-toggle aria-label="تغيير الوضع"></button></div>
<a class="ttl" href="/" data-back aria-label="personal"><img class="seal" src="icons/hub-96.png" alt="" width="56" height="56"><h1>personal</h1><small>${greet} · كل التطبيقات في مكان واحد</small></a>
<svg class="orn" viewBox="0 0 160 20" aria-hidden="true" focusable="false"><path d="M3 10h54M103 10h54" stroke="currentColor" stroke-width="1"/><path d="M80 1.6 88.4 10 80 18.4 71.6 10z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="80" cy="10" r="2" fill="currentColor"/></svg>
<div class="sbox"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في الإصحاحات والشخصيات…" aria-label="بحث في كل التطبيقات"><button id="qc" class="qc" type="button" hidden aria-label="مسح البحث">✕</button></div>
</header>
<div id="sr" hidden></div>
<div id="home">
<div id="reading"></div>
<p class="sec-h">التطبيقات</p>
<div class="grid">${apps.map((a, i) => `<a class="card" style="--i:${i}" href="${esc(a.url)}"><img src="${esc(a.icon)}" alt="" width="120" height="120"><span class="nm">${esc(a.name)}</span></a>`).join('')}</div>
<footer>يعمل دون إنترنت</footer>
</div>
</div>`;

  const readP = loadReading();
  // Unified search: chapters (books.json) + characters (search-index.json)
  let charIdx = null;
  const q = document.getElementById('q'), sr = document.getElementById('sr'), home = document.getElementById('home');
  const qc = document.getElementById('qc');
  q.addEventListener('input', async () => {
    await readP;
    qc.hidden = !q.value;
    const t = norm(q.value.trim());
    if (t.length < 2) { sr.hidden = true; home.hidden = false; sr.innerHTML = ''; return; }
    if (!charIdx) { try { charIdx = await (await fetch('search-index.json', { cache: 'no-cache' })).json(); } catch (e) { charIdx = []; } }
    const chHits = [], bkHits = [];
    if (booksData) booksData.forEach(b => {
      if (norm(b.name).includes(t)) bkHits.push(b);
      b.ch.forEach(c => { if (norm(c.t).includes(t) || norm(c.g).includes(t)) chHits.push({ b, c }); });
    });
    const cHits = charIdx.filter(x => norm(x[1]).includes(t) || norm(x[2]).includes(t));
    let h = '';
    if (bkHits.length) h += `<h2 class="sh">الأسفار</h2>` + bkHits.slice(0, 4).map(b => `<a class="srow" href="/chapter/#/b/${esc(b.id)}"><span class="sn">${esc(b.name)}</span><span class="sd">${ar(b.ch.length)} إصحاحًا</span></a>`).join('');
    if (chHits.length) h += `<h2 class="sh">الإصحاحات <span class="sc">${ar(chHits.length)}</span></h2>` + chHits.slice(0, 8).map(({ b, c }) => `<a class="srow" href="/chapter/#/b/${esc(b.id)}/${c.n}"><span class="sn">${esc(b.name)} · الإصحاح ${ar(c.n)}</span><span class="sd">${esc(c.t)}</span></a>`).join('');
    if (cHits.length) h += `<h2 class="sh">الشخصيات <span class="sc">${ar(cHits.length)}</span></h2>` + cHits.slice(0, 8).map(x => `<a class="srow" href="${esc(x[3] || '/bible-characters/')}#/c/${esc(x[0])}"><span class="sn">${esc(x[1])}</span><span class="sd">${esc(x[2])}</span></a>`).join('');
    sr.innerHTML = h || `<p class="loading">لا نتائج لـ «${esc(q.value.trim())}».</p>`;
    sr.hidden = false; home.hidden = true;
  });

  qc.addEventListener('click', () => { q.value = ''; qc.hidden = true; sr.hidden = true; home.hidden = false; sr.innerHTML = ''; q.focus(); });
  const hdr = document.querySelector('header.top');
  addEventListener('scroll', () => hdr.classList.toggle('scrolled', scrollY > 8), { passive: true });
  document.querySelectorAll('[data-back]').forEach(a => a.addEventListener('click', e => { if (history.length > 1) { e.preventDefault(); history.back(); } }));
  const hm = document.getElementById('hm'); if (hm) hm.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const tb = document.getElementById('tb'); if (tb) tb.onclick = cycleTheme;
  applyPrefs();

  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('sw.js');
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
    } catch (e) {}
  }
})();
