'use strict';
(async () => {
  // Legacy links: the chapter app used to live at the root with hash routes (#/b/gen/1 etc).
  if (location.hash) { location.replace('/chapter/' + location.hash); return; }
  const $app = document.getElementById('app');
  let apps = [];
  try {
    const r = await fetch('apps.json', { cache: 'no-cache' });
    apps = await r.json();
  } catch (e) {
    $app.innerHTML = '<p class="loading">تعذّر تحميل القائمة.</p>';
    return;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  $app.innerHTML = `<div class="wrap">
<header class="top"><img src="icons/hub-192.png" alt="" width="44" height="44"><div><h1>المدخل</h1><p>كل التطبيقات في مكان واحد</p></div></header>
<div class="grid">${apps.map(a => `<a class="card" href="${esc(a.url)}"><img src="${esc(a.icon)}" alt="" width="136" height="136"><span class="nm">${esc(a.name)}</span></a>`).join('')}</div>
</div>`;
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('sw.js');
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
    } catch (e) {}
  }
})();
