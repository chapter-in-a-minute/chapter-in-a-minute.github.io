'use strict';
(async () => {
  if (location.hash) { location.replace('/chapter/' + location.hash); return; }
  const $app = document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ar = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  let apps = [];
  try {
    const r = await fetch('apps.json', { cache: 'no-cache' });
    apps = await r.json();
  } catch (e) {
    $app.innerHTML = '<p class="loading">تعذّر تحميل القائمة.</p>';
    return;
  }

  // Reading widgets: continue-reading, progress, daily chapter (from the chapter app's own data)
  let readHtml = '';
  try {
    const rb = await fetch('chapter/books.json', { cache: 'no-cache' });
    const books = (await rb.json()).books;
    const total = books.reduce((s, b) => s + b.ch.length, 0);
    const byId = {}; books.forEach(b => byId[b.id] = b);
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
        <span class="bp">قرأتَ ${ar(readCount)} من ${ar(total)} إصحاحًا</span>
      </a>`;
    }
    // Daily chapter: fixed rotation through every chapter, no randomness
    const day = Math.floor(Date.now() / 86400000);
    let idx = total ? day % total : 0, pick = null;
    for (const b of books) { if (idx < b.ch.length) { pick = { b, c: b.ch[idx] }; break; } idx -= b.ch.length; }
    if (pick) {
      readHtml += `<a class="today" href="/chapter/#/b/${esc(pick.b.id)}/${pick.c.n}">
        <span class="tk">إصحاح اليوم</span>
        <span class="tt">${esc(pick.b.name)} · الإصحاح ${ar(pick.c.n)}</span>
        <span class="td">${esc(pick.c.t)}</span>
        <span class="tg">${esc(pick.c.g)}</span>
      </a>`;
    }
  } catch (e) { /* reading widgets stay hidden without data */ }

  $app.innerHTML = `<div class="wrap">
<header class="top"><img src="icons/hub-192.png" alt="" width="44" height="44"><div><h1>المدخل</h1><p>كل التطبيقات في مكان واحد</p></div></header>
${readHtml}
<div class="grid">${apps.map(a => `<a class="card" href="${esc(a.url)}"><img src="${esc(a.icon)}" alt="" width="120" height="120"><span class="nm">${esc(a.name)}</span></a>`).join('')}</div>
</div>`;
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('sw.js');
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
    } catch (e) {}
  }
})();
