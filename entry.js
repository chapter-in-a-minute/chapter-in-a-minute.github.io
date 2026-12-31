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
  const ar = n => String(n);
  const norm = s => String(s).replace(/[\u064B-\u0652]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647').toLowerCase();
  // ---------- مراجع الآيات: كل مرجع شريحة مستقلة، والمدى يُعزل اتجاهيًا فيُقرأ تصاعديًا ----------
  // البيانات لا تُلمس: التقسيم على «؛» للعرض فقط.
  const DIG = '[0-9\u0660-\u0669]';
  const hasLetter = t => /[\u0621-\u064A]/.test(t);
  // يفصل اسم السفر عن أرقام الإصحاح والآية داخل المرجع الواحد
  const splitRef = seg => {
    if (!new RegExp(DIG).test(seg)) return [seg, ''];                        // سفر من غير إصحاح، مثل «الأناجيل»
    const toks = seg.split(/\s+/);
    for (let i = 1; i < toks.length; i++) {
      const head = toks.slice(0, i).join(' '), tail = toks.slice(i).join(' ');
      if (!new RegExp('^' + DIG).test(tail) || hasLetter(tail)) continue;     // الباقي أرقام بس
      if (!hasLetter(head) || new RegExp(DIG + '[^\\s]').test(head)) continue; // «١ أخبار الأيام»، مش «١ صموئيل ١٦»
      return [head, tail];
    }
    return ['', seg];                                                        // «٢٥» أو «٧٣ – ٨٣»
  };
  const refChip = t => `<bdi class="rc"${hasLetter(t) ? '' : ' dir="ltr"'}>${esc(t)}</bdi>`;
  // كل مرجع في سطر مستقل، والمرجع اللي بيكمّل نفس السفر بياخد اسم السفر معاه عشان مايتلزقش باللي قبله
  const refsHtml = s => {
    const rows = [];
    let book = '';
    String(s).split('\u061B').forEach(raw => {
      const seg = raw.trim();
      if (!seg) return;
      const parts = splitRef(seg);
      if (parts[0]) book = parts[0];
      const nums = parts[0] ? parts[1] : seg;
      if (!nums) return;
      rows.push(`<span class="rf">${book ? `<bdi class="rb">${esc(book)}</bdi>` : ''}${refChip(nums)}</span>`);
    });
    return `<span class="rlist">${rows.join('')}</span>`;
  };
  // الكروت بقت مكتوبة في index.html نفسه، فمفيش سبب نستنى طلب شبكة قبل ما نرسمها.
  // لو الصفحة قديمة (مفيش كروت) بنرجع للطريقة القديمة زي ما هي.
  let apps = [];
  /* ٢٤ ديسمبر ٢٠٢٦ (المرحلة ٣): الهَب بقى مرسوم في index.html بأصناف .mrow (كان .card).
     الكشف لازم يعرف الاتنين عشان الصفحة القديمة المحفوظة في الكاش تفضل شغّالة. */
  const hasCards = !!document.querySelector('#app .card, #app .mrow');
  if (!hasCards) {
    try {
      const r = await fetch('apps.json', { cache: 'no-cache' });
      apps = await r.json();
    } catch (e) {
      $app.innerHTML = '<p class="loading">تعذّر تحميل القائمة.</p>';
      return;
    }
  }

  let booksData = null, booksFailed = false;
  const loadReading = async () => {
  let readHtml = '';
  try {
    const rb = await fetch('chapter/books.json');
    booksData = (await rb.json()).books;
    const total = booksData.reduce((s, b) => s + b.ch.length, 0);
    const byId = {}; booksData.forEach(b => byId[b.id] = b);
    const ls = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
    const last = ls('ekhah-last.v1');
    const read = ls('ekhah-read.v2') || {};
    const readCount = Object.values(read).reduce((s, a) => s + (Array.isArray(a) ? a.length : 0), 0);
    if (last && byId[last.b]) {
      const b = byId[last.b];
      const ch = b.ch.find(c => (c.k || String(c.n)) === String(last.n)) || b.ch[0];
      const pct = total ? Math.round(readCount / total * 100) : 0;
      readHtml += `<a class="banner" href="/chapter/#/b/${esc(b.id)}/${ch.n}">
        <span class="bk">تابع من حيث توقفت</span>
        <span class="bt">${esc(b.name)} · الإصحاح ${ar(ch.n)} — ${esc(ch.t)}</span>
        <span class="bpr"><i style="width:${pct}%"></i></span>
        <span class="bp">قرأتَ ${ar(readCount)} من ${ar(total)} إصحاحًا · <b class="pct">${pct}%</b></span>
      </a>`;
    }
    /* ١٩ ديسمبر ٢٠٢٦ (طلب أبونا): «إصحاح اليوم» بقى من جدول الخطة نفسه (reading-plan.json)،
       مش من عدّاد أيام % عدد الإصحاحات. يوم الخطة = ترتيب اليوم في السنة، و٢٩ فبراير
       بياخد نصيب ٢٨ فبراير (يوم ٥٩) في السنة الكبيسة. */
    const plan = await fetch('/chapter/data/reading-plan.json', { cache: 'no-cache' }).then(r => r.json()).catch(() => null);
    let pick = null;
    if (plan && Array.isArray(plan.days) && plan.days.length) {
      const now = new Date();
      const dn = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);
      const y = now.getFullYear();
      const doy = dn(y, now.getMonth() + 1, now.getDate()) - dn(y, 1, 1) + 1;
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      const eff = (leap && doy > 59) ? doy - 1 : doy;
      const pday = plan.days[Math.min(plan.days.length, eff) - 1];
      const first = pday && ((pday.ot && pday.ot[0]) || (pday.nt && pday.nt[0]));
      if (first) {
        const b = booksData.find(x => x.name === first.b) || booksData.find(x => x.name.replace(/\s+/g, '') === String(first.b).replace(/\s+/g, ''));
        const num = String(first.c).replace(/[\u0660-\u0669]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).split(/[,\-–]/)[0].trim();
        const ch = b && b.ch.find(c => String(c.k || c.n) === String(num));
        if (b && ch) pick = { b, c: ch };
      }
    }
    if (pick) {
      readHtml += `<a class="today" href="/chapter/#/b/${esc(pick.b.id)}/${esc(pick.c.k || pick.c.n)}">
        <span class="tk">إصحاح اليوم</span>
        <span class="tt">${esc(pick.b.name)} · الإصحاح ${ar(pick.c.n)}</span>
        <span class="td">${esc(pick.c.t)}</span>
        <span class="tg">${esc(pick.c.g)}</span>
        <span class="go">اقرأ الآن ‹</span>
      </a>`;
    }
  } catch (e) { booksFailed = true; /* الفهرس مش موجود: البحث يقولها صريح بدل ما يقول «مفيش نتائج» */ }
  const slot = document.getElementById('reading'); if (slot) slot.innerHTML = readHtml;
  };

  const hh = new Date().getHours();
  const greet = hh < 12 ? 'صباح الخير' : hh >= 17 ? 'مساء الخير' : 'نهارك سعيد';
  /* ٢٤ ديسمبر ٢٠٢٦ (المرحلة ٣): سطر الإشراف بقى هو سطر الترويسة الثابت في index.html.
     كان هنا بيستبدله بتحية، فكان لازم index.html يرجّعه بسكربت تاني. اتشال من الأصل. */
  if (!hasCards) $app.innerHTML = `<div class="wrap">
<header class="top">
<button class="moon" id="tb" data-theme-toggle aria-label="تغيير الوضع"></button>
<a class="bk" id="bk" aria-hidden="true"><img src="icons/hub-96-v2.png" width="84" height="84" alt=""><span class="bl">رجوع</span></a>
<div class="hd2"><h1>بيت أبويا</h1><p>${greet} · كل التطبيقات في مكان واحد</p></div>

</header>
<div class="qwrap"><div class="sbox"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في الأسفار والإصحاحات…" aria-label="ابحث في الأسفار والإصحاحات"><button id="qc" class="qc" type="button" hidden aria-label="مسح البحث">✕</button></div></div>
<div id="sr" hidden></div>
<div id="home">
<div id="reading"></div>
<p class="sec-h">التطبيقات</p>
<div class="grid">${apps.map((a, i) => `<a class="card" style="--i:${i}" href="${esc(a.url)}"><img src="${esc(a.icon)}" alt="" width="240" height="180"><span class="nm">${esc(a.name)}</span>${a.desc ? `<span class="ds">${esc(a.desc)}</span>` : ''}</a>`).join('')}</div>
<footer>يعمل دون إنترنت</footer>
</div>
</div>`;

  // بيانات القراءة (books.json) مالهاش لازمة قبل أول رسم — بنأجلها لبعد ما الشاشة تظهر
  const readP = new Promise(res => {
    const go = () => res(loadReading());
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 200);
  });
  // Unified search: chapters (books.json) + characters (search-index.json)
  let charIdx = null, charIdxLoading = false;
  const q = document.getElementById('q'), sr = document.getElementById('sr'), home = document.getElementById('home');
  const qc = document.getElementById('qc');
  /* زر رجوع حقيقي لشاشة نتايج البحث: في الرئيسية أيقونة بس، ووقت البحث بيبقى زرار «رجوع» */
  const bk = document.getElementById('bk');
  const setSearchMode = (on) => {
    if (!bk) return;
    if (on) {
      bk.setAttribute('href', '/'); bk.setAttribute('aria-label', 'رجوع');
      bk.removeAttribute('aria-hidden'); bk.classList.add('on');
    } else {
      bk.removeAttribute('href'); bk.removeAttribute('aria-label');
      bk.setAttribute('aria-hidden', 'true'); bk.classList.remove('on');
    }
  };
  /* بحث المراجع (H3) — التطبيع والتفسير في refsearch.js، والعرض هنا.
     النص الأصلي بيفضل زي ما هو في الخانة، والتطبيع بيحصل على نسخة للبحث بس. */
  const RS = () => window.RefSearch || null;
  const strip = (s) => (RS() ? RS().N(s) : norm(s));
  let searchSeq = 0, debounceT = null;
  /* ٢٤ ديسمبر ٢٠٢٦ (H3): حد ظاهر محفوظ في مدخل التاريخ + زر «عرض المزيد» واحد.
     الصفوف بتاخد id ثابت (sr-٠ · sr-١ …) عشان التركيز يرجع لنفس الصف. */
  let searchLimit = 6;
  const STEP = 6;
  const rowId = (n) => 'sr-' + n;

  /* أول صف ظاهر تحت الترويسة — ده اللي بنحفظه كـ«مرتكز السكرول» */
  const firstRowId = () => {
    const rows = [].slice.call(sr.querySelectorAll('.sact,.srow'));
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i].getBoundingClientRect();
      if (r.bottom > 64) return rows[i].id || '';
    }
    return '';
  };

  const saveState = () => {
    try {
      const st = Object.assign({}, history.state || {}, {
        h3q: q.value,
        h3focus: document.activeElement && document.activeElement.id ? document.activeElement.id : '',
        h3anchor: firstRowId(),
        h3limit: searchLimit,
        /* لقطة من نفس اللي المستخدم شايفه: index.html بيرسمها قبل أي سكربت خارجي،
           فالرجوع بيرجّع البحث فورًا بدل ما يستنى تحميل books.json */
        h3html: (!sr.hidden && sr.innerHTML.length < 20000) ? sr.innerHTML : '',
        h3scroll: Math.round(window.scrollY),
        h3at: Date.now()
      });
      history.replaceState(st, '', location.href);
      /* نسخة مرآة في مساحة الجلسة: مدخل التاريخ بيرجع فاضي بعد الروحة والرجوع من /chapter/،
         والنسخة دي هي اللي بتخلي الاستعادة فورية. بتتمسح أول ما البحث يتقفل. */
      try {
        if (st.h3q && st.h3html) sessionStorage.setItem('hub3-last-search.v1', JSON.stringify({ q: st.h3q, html: st.h3html, at: st.h3at, focus: st.h3focus || '', anchor: st.h3anchor || '', limit: st.h3limit || 0 }));
        else sessionStorage.removeItem('hub3-last-search.v1');
      } catch (e) { }
    } catch (e) { }
  };

  /* لقطة الرجوع: من مدخل التاريخ، وإلا من مساحة الجلسة لو الرجوع back_forward */
  const clearSnapshot = () => { try { sessionStorage.removeItem('hub3-last-search.v1'); } catch (e) { } };
  const backSnapshot = () => {
    try {
      const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
      if (nav.type !== 'back_forward') return null;
      const raw = sessionStorage.getItem('hub3-last-search.v1');
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.q || !s.html || Date.now() - (+s.at || 0) > 1800000) return null;
      return { h3q: s.q, h3html: s.html, h3at: s.at, h3focus: s.focus || '', h3anchor: s.anchor || '', h3limit: s.limit || 0 };
    } catch (e) { return null; }
  };

  const group = (title, count, body) => `<div class="sgroup"><p class="sgh">${esc(title)} <span class="sgc">${ar(count)}</span></p>${body}</div>`;

  const renderRef = (r, raw, nextId) => {
    const hrefOf = (b, e) => RS().href(b, e);
    if (r.kind === 'unavailable') {
      return `<div class="serr"><p>بحث المراجع محتاج بيانات الأسفار، وهي مش محمّلة على الجهاز دلوقتي. جرّب بعد ما تفتح تطبيق «إصحاح X دقيقة» مرة واحدة.</p><button type="button" class="sbtn" id="sclear">امسح البحث</button></div>`;
    }
    if (r.kind === 'badref') {
      return `<div class="serr"><p>مش قادر أقرأ الرقم في «${esc(raw)}». اكتب مثل: يوحنا ٣ أو يو ٣:١٦.</p><button type="button" class="sbtn" id="sclear">امسح البحث</button></div>`;
    }
    if (r.kind === 'range') {
      return `<div class="serr"><p>${esc(r.book.name)} فيه ${ar(r.max)} إصحاحًا (${ar(r.min)}–${ar(r.max)}). جرّب رقمًا من ${ar(r.min)} إلى ${ar(r.max)}.</p><a class="sbtn" href="/chapter/#/b/${esc(r.book.id)}" style="text-decoration:none">افتح الإصحاحات المتاحة</a></div>`;
    }
    if (r.kind === 'verseRange') {
      return `<div class="serr"><p>${esc(r.book.name)} الإصحاح ${ar(r.chapter)} فيه ${ar(r.maxVerse)} آية. جرّب آية من 1 إلى ${ar(r.maxVerse)}.</p><a class="sbtn" href="${esc(hrefOf(r.book, r.entry))}" style="text-decoration:none">افتح الإصحاح بدون رقم الآية</a></div>`;
    }
    if (r.kind === 'ref') {
      const label = r.book.name + ' · الإصحاح ' + ar(r.chapter) + (r.verse ? ' · الآية ' + ar(r.verse) : '');
      const vAttr = r.verse ? ` data-v="${esc(r.verse)}" data-b="${esc(r.book.id)}" data-ch="${esc(RS().chapterKey(r.entry))}"` : '';
      return group(r.verse ? 'مرجع بآية' : 'مرجع', 1,
        `<a class="sact" id="${nextId()}" href="${esc(hrefOf(r.book, r.entry))}"${vAttr}><span><span class="st">${esc(raw)}</span><span class="sv">${esc(label)}</span></span><span class="chev" aria-hidden="true">‹</span></a>`);
    }
    if (r.kind === 'book') {
      const fam = (r.books || []).filter(Boolean);
      const rows = fam.map(b => `<a class="srow" id="${nextId()}" href="/chapter/#/b/${esc(b.id)}"><span class="sn">${esc(b.name)}</span><span class="sd">${ar(b.ch.length)} إصحاحًا</span></a>`).join('');
      return group('الأسفار', fam.length, rows);
    }
    return '';
  };

  const runSearch = () => {
    const raw = q.value.trim();
    const seq = ++searchSeq;
    if (raw.length < 2) { sr.hidden = true; home.hidden = false; sr.innerHTML = ''; setSearchMode(false); return; }
    const t = strip(raw);
    const lim = searchLimit;
    let h = '', k = 0, more = 0;
    const nextId = () => rowId(k++);
    const rowsOf = (list, fn) => list.slice(0, lim).map(fn).join('');
    let refHit = null;
    if (RS() && booksData) {
      RS().build(booksData);
      refHit = RS().lookup(raw, booksData);
      if (refHit && refHit.kind && refHit.kind !== 'none' && refHit.kind !== 'text') h += renderRef(refHit, raw, nextId);
    }
    /* النصوص: عناوين الإصحاحات + الشخصيات (بعد المراجع في الترتيب) */
    const chHits = [], bkHits = [];
    if (booksData) booksData.forEach(b => {
      if (norm(b.name).includes(t)) bkHits.push(b);
      b.ch.forEach(c => { if (norm(c.t).includes(t) || norm(c.g).includes(t)) chHits.push({ b, c }); });
    });
    const cHits = (charIdx || []).filter(x => typeof x[3] === 'string' && x[3].startsWith('/saints/') && (norm(x[1]).includes(t) || norm(x[2]).includes(t)));
    const isBookHit = refHit && (refHit.kind === 'book' || refHit.kind === 'ref');
    if (bkHits.length && !isBookHit) {
      more += Math.max(0, bkHits.length - lim);
      h += group('الأسفار', bkHits.length, rowsOf(bkHits, b => `<a class="srow" id="${nextId()}" href="/chapter/#/b/${esc(b.id)}"><span class="sn">${esc(b.name)}</span><span class="sd">${ar(b.ch.length)} إصحاحًا</span></a>`));
    }
    if (chHits.length) {
      more += Math.max(0, chHits.length - lim);
      h += group('الإصحاحات', chHits.length, rowsOf(chHits, ({ b, c }) => `<a class="srow" id="${nextId()}" href="/chapter/#/b/${esc(b.id)}/${esc(c.k || c.n)}"><span class="sn">${esc(b.name)} · الإصحاح ${ar(c.n)}</span><span class="sd">${esc(c.t)}</span></a>`));
    }
    if (cHits.length) {
      more += Math.max(0, cHits.length - lim);
      h += group('الشخصيات', cHits.length, rowsOf(cHits, x => `<a class="srow" id="${nextId()}" href="${esc(x[3])}#/c/${esc(x[0])}"><span class="sn">${esc(x[1])}</span><span class="sd">${refsHtml(x[2])}</span></a>`));
    }
    /* فعل واحد واضح للنمو، مهما كان عدد المجموعات */
    if (more) h += `<div class="smore"><button type="button" class="sbtn" id="smore">عرض المزيد من النتائج (${ar(more)})</button></div>`;
    if (!h) {
      if (booksFailed) {
        /* الفهرس مش موجود خالص: إفصاح صريح بدل «مفيش نتائج» الغلط */
        h = `<div class="serr"><p>بحث المراجع محتاج بيانات الأسفار، وهي مش متاحة على الجهاز دلوقتي. افتح تطبيق «إصحاح X دقيقة» مرة واحدة بالنت وارجع.</p><button type="button" class="sbtn" id="sclear">امسح البحث</button></div>`;
      } else if (!booksData && !charIdx) {
        h = `<p class="snote">جارٍ البحث…</p>`;
      } else {
        h = `<div class="serr"><p>مفيش نتائج، جرّب اسم السفر مع رقم الإصحاح.</p><button type="button" class="sbtn" id="sclear">امسح البحث</button></div>`;
      }
    }
    if (seq !== searchSeq) return;   // نتيجة قديمة اتلغت
    sr.innerHTML = h;
    sr.hidden = false; home.hidden = true; setSearchMode(true);
  };
  const loadCharIdx = () => {
    if (charIdx || charIdxLoading) return;
    charIdxLoading = true;
    /* ١٨ ديسمبر ٢٠٢٦: مهلة ٨ ثواني ومحاولة تانية — أول فتحة بتبطأ مع تثبيت العامل */
    const grab = (n) => {
      const ac = new AbortController();
      const tm = setTimeout(() => { try { ac.abort(); } catch (_) { } }, 8000);
      return fetch('search-index.json', { cache: n ? 'reload' : 'no-cache', signal: ac.signal })
        .then(r => r.json())
        .finally(() => { clearTimeout(tm); });
    };
    grab(0).catch(() => grab(1)).then(j => { charIdx = Array.isArray(j) ? j : []; })
      .catch(() => { charIdx = []; })
      .finally(() => { charIdxLoading = false; if (norm(q.value.trim()).length >= 2) runSearch(); });
  };
  q.addEventListener('input', () => {
    qc.hidden = !q.value;
    if (!charIdx) loadCharIdx();
    clearTimeout(debounceT);
    debounceT = setTimeout(runSearch, 180);   // ١٨٠ms — والمرجع التام بيروح فورًا على Enter
  });
  q.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    clearTimeout(debounceT);
    runSearch();
    const first = sr.querySelector('.sact, .srow');
    if (first) { try { first.focus(); } catch (er) { } }
  });
  /* فتح مرجع فيه آية: الآية بتتسلّم لقارئ إصحاح في مساحة الجلسة، ومفيش مسار عام جديد */
  sr.addEventListener('click', (e) => {
    const t2 = e.target;
    if (!t2 || !t2.closest) return;
    if (t2.closest('#smore')) {
      e.preventDefault();
      const seen = sr.querySelectorAll('.sact, .srow').length;
      searchLimit += STEP;
      runSearch();
      const rows = sr.querySelectorAll('.sact, .srow');
      if (rows[seen]) { try { rows[seen].focus({ preventScroll: true }); } catch (er) { } try { rows[seen].scrollIntoView({ block: 'center' }); } catch (er) { } }
      saveState();
      return;
    }
    if (t2.closest('#sclear')) {
      e.preventDefault(); q.value = ''; qc.hidden = true; sr.hidden = true; home.hidden = false; sr.innerHTML = ''; clearSnapshot(); q.focus();
      return;
    }
    const a = t2.closest('[data-v]');
    if (a && RS()) {
      const v = a.getAttribute('data-v'), b = a.getAttribute('data-b'), ch = a.getAttribute('data-ch');
      try { sessionStorage.setItem(RS().PENDING, JSON.stringify({ b: b, ch: ch, v: v, t: Date.now() })); } catch (er) { }
      if (window.hubAnnounce) window.hubAnnounce('بفتح ' + (a.querySelector('.st') ? a.querySelector('.st').textContent : 'المرجع') + '، والآية ' + v + ' في وسط الشاشة');
    }
    if (t2.closest('a[href]')) saveState();
  });
  /* رجوع من قارئ: نرجّع البحث والتركيز والموضع زي ما كانوا */
  let restoredSt = null;
  const applyRestoredFocus = () => {
    const st = restoredSt; if (!st) return;
    const anchor = st.h3anchor && document.getElementById(st.h3anchor);
    if (anchor) { try { anchor.scrollIntoView({ block: 'start' }); } catch (er) { } }
    if (st.h3focus) { const el = document.getElementById(st.h3focus); if (el) { try { el.focus({ preventScroll: true }); } catch (er) { } } }
    else if (st.h3scroll) window.scrollTo(0, st.h3scroll);
  };
  const restoreState = () => {
    const st = history.state && history.state.h3q ? history.state : backSnapshot();
    if (!st || !st.h3q) return false;
    restoredSt = st;
    q.value = st.h3q; qc.hidden = !q.value;
    if (typeof st.h3limit === 'number' && st.h3limit >= STEP) searchLimit = st.h3limit;
    if (!charIdx) loadCharIdx();
    /* لو index.html رسم اللقطة قبل تحميل السكربتات، مفيش داعي نمسحها ونجيب «جارٍ البحث…» */
    const painted = !!(st.h3html && sr.innerHTML);
    if (!painted) runSearch();
    setTimeout(applyRestoredFocus, painted ? 0 : 60);
    return true;
  };
  const restoredState = restoreState();
  /* أول ما بيانات الأسفار توصل، نعيد البحث لو الخانة فيها كلام — من غير ما نضيّع التركيز */
  readP.then(() => {
    if (q.value.trim().length < 2) return;
    runSearch();
    if (restoredState && restoredSt && q.value === restoredSt.h3q) setTimeout(applyRestoredFocus, 0);
  });

  qc.addEventListener('click', () => { q.value = ''; qc.hidden = true; sr.hidden = true; home.hidden = false; sr.innerHTML = ''; clearSnapshot(); q.focus(); });
  const goHome = (e) => {
    if (e) e.preventDefault();
    q.value = ''; qc.hidden = true; sr.hidden = true; home.hidden = false; sr.innerHTML = '';
    clearSnapshot();
    setSearchMode(false);
    /* الفوكس ما يسبقش الرجوع لفوق، وإلا الصفحة تفضل واقفة عند خانة البحث */
    try { q.focus({ preventScroll: true }); } catch (_) { q.focus(); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  if (bk) bk.addEventListener('click', (e) => { if (bk.classList.contains('on')) goHome(e); });
  /* الشريط الرفيع اللي بيظهر لما الستارة تنزل فيه نفس زر الرجوع (بيبنيه appbar.js):
     بنخليه يستخدم goHome زي #bk بالظبط، بدل ما يعمل تحميل صفحة كامل من جديد. */
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('.appbar-chip .appbar-back') : null;
    if (a && a.getAttribute('href')) goHome(e);
  });
  const hdr = document.querySelector('header.top');
  addEventListener('scroll', () => hdr.classList.toggle('scrolled', scrollY > 8), { passive: true });
  const hm = document.getElementById('hm'); if (hm) hm.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const tb = document.getElementById('tb'); if (tb) tb.onclick = cycleTheme;
  applyPrefs();

  /* ٢٣ ديسمبر ٢٠٢٦ (قرار المنسّق): البيت رجع له عامل خدمة جذري.
     السبب: أبونا بيقرأ أوفلاين كتير، وكان / بيعتمد على كاش المتصفح بس (بيتشال بمسح البيانات).
     العامل بيسخّن هيكل البيت + shared/ui بس (٥٨ ملف)، مفيش أي تنزيل تقيل. */
  if ('serviceWorker' in navigator) {
    try {
      /* ٢٦ ديسمبر ٢٠٢٦: إعادة التحميل بقت في مكان واحد بس (build-watch.js)، ومش بتحصل
         غير بعد التأكد إن الكاش فيه البيلد الجديد. الـreload اللي كان هنا كان بيحصل
         فور controllerchange، قبل ما الـSW الجديد يخلص تجهيز القشرة — فالصفحة ترجع
         تاني على النسخة القديمة وتضيّع فرصة التحديث الوحيدة في الفتحة. */
      /* ٣١ ديسمبر ٢٠٢٦: الـSW الجذري بيتسجّل على صفحات البوابة بس.
         قبل كده كان بيتسجّل على كل صفحة، فـ/sw.js (scope '/') كان بيمسك /katamares/
         قبل ما SW التطبيق نفسه يتفعّل، والصفحة تقف على «بيحمّل بيانات اليوم» ٢٠ ثانية. */
      var _hub = location.pathname === '/' || location.pathname === '/index.html' || location.pathname.indexOf('/apps/') === 0;
      if (_hub) {
        /* ٣١ ديسمبر ٢٠٢٦: تراجع عن hub-sw — بنشيل أي تسجيل لـ/hub-sw.js، وبنمسح كاش
           الكاش اللي اسمه بالظبط hub-shell-v1 بس. كاش البيت الحقيقي اسمه hub-shell-<build>-rev2
           فممنوع أي prefix match — مقارنة بالظبط، وإلا بنمسح كاش البيت الأوفلاين نفسه.
           من غير أي انتظار: التنضيف بيمشي في الخلفية والتسجيل بيكمّل عادي. */
        try {
          if (navigator.serviceWorker.getRegistrations) {
            navigator.serviceWorker.getRegistrations().then(function (rs) {
              for (var _hi = 0; _hi < rs.length; _hi++) {
                var _hw = rs[_hi].active || rs[_hi].waiting || rs[_hi].installing;
                var _hu = (_hw && _hw.scriptURL) || '';
                if (_hu.slice(-10) === '/hub-sw.js') { try { rs[_hi].unregister(); } catch (e) { } }
              }
            }).catch(function () { });
          }
          if (window.caches) {
            caches.keys().then(function (ks) {
              for (var _ci = 0; _ci < ks.length; _ci++) {
                if (ks[_ci] === 'hub-shell-v1') { try { caches.delete(ks[_ci]); } catch (e) { } }
              }
            }).catch(function () { });
          }
        } catch (e) { }
        await navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(function (r) { try { r.update().catch(function(){}); } catch (e) { } return r; });
      } else {
        /* خطة التنظيف: أي SW جذري (scriptURL ينتهي بـ/sw.js وscope '/') ماسك صفحة تطبيق → يتشال مرة واحدة.
           كاش التطبيق نفسه مش بنلمسه — ده SW تاني خالص. */
        try {
          var _regs = await navigator.serviceWorker.getRegistrations();
          for (var _i = 0; _i < _regs.length; _i++) {
            var _r = _regs[_i], _w = _r.active || _r.waiting || _r.installing;
            var _u = (_w && _w.scriptURL) || '';
            var _sc = '';
            try { _sc = new URL(_r.scope).pathname; } catch (_e) { }
            if (_u.slice(-7) === '/sw.js' && _sc === '/') { try { await _r.unregister(); } catch (_e2) { } }
          }
        } catch (_e3) { }
      }
    } catch (e) {}
  }
})();

/* ===== شاشة «عن التطبيق» ===== */
(function () {
  function mount() {
    var app = document.getElementById('app');
    if (!app || document.getElementById('aboutBtn')) return;
    var b = document.createElement('button');
    b.id = 'aboutBtn'; b.type = 'button'; b.textContent = 'عن التطبيق';
    app.appendChild(b);
    var o = document.createElement('div');
    o.id = 'about'; o.hidden = true;
    o.innerHTML = '<div class="aboutbox" role="dialog" aria-modal="true" aria-labelledby="aboutTitle">'
      + '<div class="abouthead"><button type="button" class="aback" id="aboutClose" aria-label="رجوع">‹ رجوع</button><h2 id="aboutTitle">عن التطبيق</h2></div>'
      + '<p class="aboutlead">تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم</p>'
      + '<h3>التطبيق</h3><p>بيت أبويا: بوابة تجمع تطبيقات الخدمة في مكان واحد — إصحاح X دقيقة، عظات يومية، عظات مناسبات، كبسولات روحية، كل الشخصيات، الأجبية، الخولاجي، الدفاعيات، وبدع وهرطقات.</p>'
      + '<p>وكان فيه مسار قديم اسمه «تسبيح»؛ بقى دلوقتي هو تطبيق «الأجبية» نفسه، ولينكه القديم <bdi dir="ltr">/tasbe7/</bdi> بيوصل للأجبية.</p>'
      + '<p>ومعظم التطبيقات تعمل بدون إنترنت بعد أول فتحة. صور الكبسولات بتتحمّل وقت العرض وبتتحفظ في كاش الجهاز (بحد أقصى ٤٠٠ صورة) عشان تفضل تبان من غير نت.</p>'
      + '<h3>المصادر</h3><p>كل تطبيق فيه مصادره وموادّه في شاشة «عن التطبيق» الخاصة به.</p>'
      + '<h3>الإصدار</h3><p class="aboutver" id="aboutVer">hub56adc5c7f7</p>'
      + '</div>';
    document.body.appendChild(o);
    /* B4: حصر التركيز داخل «عن التطبيق» — كان Tab بيوصل لـ«الخصوصية» اللي تحتها */
    var aboutBg = [], aboutOpen = false;
    function setBgInert(on) {
      if (on) {
        aboutBg = [];
        [].slice.call(document.body.children).forEach(function (el) {
          if (el === o || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'LINK') return;
          aboutBg.push([el, el.hasAttribute('inert'), el.getAttribute('aria-hidden')]);
          try { el.setAttribute('inert', ''); } catch (e) { }
          el.setAttribute('aria-hidden', 'true');
        });
      } else {
        aboutBg.forEach(function (t) {
          if (!t[1]) t[0].removeAttribute('inert');
          if (t[2] === null) t[0].removeAttribute('aria-hidden'); else t[0].setAttribute('aria-hidden', t[2]);
        });
        aboutBg = [];
      }
    }
    function focusables() {
      return [].slice.call(o.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return el.offsetWidth || el.offsetHeight || el.getClientRects().length; });
    }
    var aboutScroll = 0;
    function openAbout() {
      if (aboutOpen) return;
      aboutOpen = true; aboutLast = document.activeElement;
      aboutScroll = window.scrollY || window.pageYOffset || 0;
      /* B4: الصفحة اللي ورا الشيت ما تتحركش وهو مفتوح (كانت بتقفز ١٤٦px) */
      try { document.documentElement.style.overflow = 'hidden'; } catch (e) { }
      o.hidden = false; o.scrollTop = 0;
      setBgInert(true);
      var c = document.getElementById('aboutClose');
      if (c) { try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); } }
    }
    function closeAbout() {
      if (!aboutOpen) return;
      aboutOpen = false;
      o.hidden = true;
      setBgInert(false);
      try { document.documentElement.style.overflow = ''; } catch (e) { }
      /* B4 (المرحلة ١): رجوع التركيز من غير ما الصفحة تقفز — الموضع بيتحفظ ويتعاد */
      if (aboutLast && aboutLast.focus) { try { aboutLast.focus({ preventScroll: true }); } catch (e) { try { aboutLast.focus(); } catch (e2) { } } }
      try { window.scrollTo(0, aboutScroll); } catch (e) { }
    }
    var aboutLast = null;
    b.onclick = openAbout;
    o.addEventListener('click', function (e) { if (e.target && e.target.id === 'aboutClose') closeAbout(); });
    o.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !o.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && aboutOpen) { e.preventDefault(); closeAbout(); } });
    fetch('sw.js').then(function (r) { return r.text(); }).then(function (t) { var m = t.match(/BUILD\s*=\s*'([^']+)'/); var v = document.getElementById('aboutVer'); if (m && v) v.textContent = m[1]; }).catch(function () {});
  }
  addEventListener('load', function () { setTimeout(mount, 200); });
  setTimeout(mount, 900);
})();

/* ---------- تسجيل عوامل التطبيقات بعد تحميل الصفحة (١٨ ديسمبر ٢٠٢٦) ----------
   المشكلة: لو المستخدم فتح «بيت أبويا» بس، مفيش تطبيق مسجّل عامله، فأي كارت أوفلاين
   كان بيروح للشبكة ويطلع صفحة كروم ERR_INTERNET_DISCONNECTED.
   الحل: البيت يسجّل عوامل التطبيقات بنفسه — الخفيف فورًا، والتقيل لما الشبكة تكون كويسة
   أو بعد ما المستخدم يوقف شوية. مفيش تنزيل ضخم من غير ما نراعي الشبكة. */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var LIGHT = ['agpeya', 'apps', 'aqida', 'bida3', 'defa3iyat', 'drasat', 'kitab-eldin', 'occasions', 'saints', 'tarbeya', 'khoulagy', 'kapsula-editor', 'p-oudq13o7z7f966dgwofy5pig'];
  var HEAVY = ['chapter', 'kapsulat', 'part4', 'khalas', 'katamares'];
  function conn() { try { return navigator.connection || {}; } catch (e) { return {}; } }
  function saveData() { var c = conn(); return c.saveData === true; }
  function goodNet() { var c = conn(); var t = c.effectiveType || ''; return !saveData() && (t === '' || t === '4g'); }
  function reg(app) {
    /* ٢١ ديسمبر ٢٠٢٦: updateViaCache:'none' — كان المتصفح بيخدم sw.js التطبيق من كاش HTTP،
       فأي إصلاح في عامل الخدمة ماكانش بيوصل، والتحميل الكامل كان بيفشل عند ناس عندها نسخة قديمة. */
    return navigator.serviceWorker.register('/' + app + '/sw.js', { scope: '/' + app + '/', updateViaCache: 'none' }).catch(function () { return null; });
  }
  /* ٢٢ ديسمبر ٢٠٢٦ (قرار: البيت مايسجّلش): تسجيل عوامل التطبيقات من الرئيسية اتقفل.
     كل تطبيق بيسجّل عامله هو أول ما يفتح. */
  var __homeNoReg = (location.pathname.replace(/index\.html$/, '') === '/');
  function regList(list, gap, done) {
    if (__homeNoReg) { if (done) done(); return; }
    var i = 0;
    (function next() {
      if (i >= list.length) { if (done) done(); return; }
      var app = list[i++];
      reg(app).then(function () { setTimeout(next, gap); });
    })();
  }
  function markOfflineReady() {
    navigator.serviceWorker.getRegistrations().then(function (rs) {
      var scopes = {};
      rs.forEach(function (r) { try { scopes[new URL(r.scope).pathname] = 1; } catch (e) { } });
      Array.prototype.forEach.call(document.querySelectorAll('a.card, a.qbtn'), function (a) {
        var href = a.getAttribute('href') || '';
        if (href.charAt(0) !== '/') return;
        var p = href.split('#')[0].split('?')[0];
        if (p.charAt(p.length - 1) !== '/') p += '/';
        if (scopes[p]) a.classList.add('off-ready');
      });
    }).catch(function () { });
  }
  function boot() {
    /* الخفيف: على طول */
    regList(LIGHT, 350, function () { markOfflineReady(); setTimeout(markOfflineReady, 1500); });
    /* التقيل: لو الشبكة كويسة؛ وإلا نستنى تحسّن الشبكة أو وقفة المستخدم */
    if (goodNet()) { setTimeout(function () { regList(HEAVY, 900, markOfflineReady); }, 2500); }
    else if (!saveData()) {
      var started = false;
      var start = function () { if (started) return; started = true; setTimeout(function () { regList(HEAVY, 900, markOfflineReady); }, 1200); };
      try { conn().addEventListener('change', function () { if (goodNet()) start(); }); } catch (e) { }
      setTimeout(start, 90000);
    }
    setTimeout(markOfflineReady, 6000);
    setTimeout(markOfflineReady, 20000);
    try { navigator.serviceWorker.addEventListener('controllerchange', function () { setTimeout(markOfflineReady, 500); }); } catch (err) { }
  }
  if (document.readyState === 'complete') setTimeout(boot, 800);
  else window.addEventListener('load', function () { setTimeout(boot, 800); });
})();
