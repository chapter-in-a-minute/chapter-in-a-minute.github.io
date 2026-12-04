'use strict';
(async () => {
  const $app = document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ar = n => String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  let D;
  try { D = await (await fetch('data/occ.json', { cache: 'no-cache' })).json(); }
  catch (e) { try { D = await (await fetch('data/occ.json')).json(); } catch (e2) { $app.innerHTML = '<p class="loading">تعذّر تحميل العظات.</p>'; return; } }
  const secs = D.sections;
  let fav = ls('occ-fav.v1', []), read = ls('occ-read.v1', []);
  let used = ls('occ-used.v1', []);
  const usedOf = (s, ti, i) => { const base = key(s.id, ti, i) + '.'; return used.filter(u => u.indexOf(base) === 0).length; };
  const doneTitle = (s, ti) => { const t = s.titles[ti]; return t.s.filter((x, i) => { const n = (x.items || []).length; return n > 0 && usedOf(s, ti, i) >= n; }).length; };
  let fs = ls('occ-fs.v1', 1.05);
  const key = (a, b, c) => a + '.' + b + '.' + c;
  const total = t => t.s.length;
  const secCount = s => s.titles.reduce((n, t) => n + t.s.length, 0);
  const secRead = s => s.titles.reduce((n, t, ti) => n + t.s.filter((x, i) => read.includes(key(s.id, ti, i))).length, 0);
  const toast = m => { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1600); };
  const head = (title, sub, back) => `<header class="top">${back ? `<a class="ib" href="${back}" aria-label="رجوع">›</a>` : `<a class="ib" href="/" aria-label="المدخل">المدخل</a>`}<h1>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</h1></header>`;

  function home(q) {
    let h = head('عظات مناسبات', ar(secs.reduce((n, s) => n + secCount(s), 0)) + ' عظة، لكل عظة الآية وأقوال الآباء وسبع نقاط');
    h += `<input class="search" type="search" placeholder="ابحث في العناوين والعظات" value="${esc(q || '')}" aria-label="بحث">`;
    if (q) {
      const r = [];
      secs.forEach(s => s.titles.forEach((t, ti) => t.s.forEach((x, i) => { if ((t.n + ' ' + x.t + ' ' + x.ref).includes(q)) r.push({ s, t, ti, x, i }); })));
      h += r.length ? `<div class="grid">${r.slice(0, 60).map(o => row(o.s, o.ti, o.i, o.x, o.s.name + ' · ' + o.t.n)).join('')}</div>` : '<p class="empty">لا نتائج.</p>';
      return h;
    }
    const f = fav.length;
    h += `<div class="grid two">${secs.map(s => { const c = secCount(s), r = secRead(s); return `<a class="card" href="#/s/${s.id}"><span class="nm">${esc(s.name)}</span><span class="ct">${s.titles.length ? ar(s.titles.length) + ' عناوين' : ''}${c ? ' · ' + ar(c) + ' عظة' : ' · قيد الإعداد'}</span>${c ? `<span class="bar"><i style="width:${Math.round(r / c * 100)}%"></i></span>` : ''}</a>`; }).join('')}</div>`;
    if (f) h += `<p class="sec-h">المفضلة ★</p><div class="grid">${fav.map(k => { const [sid, ti, i] = k.split('.'); const s = secs.find(x => x.id === sid); if (!s) return ''; const t = s.titles[+ti]; const x = t && t.s[+i]; return x ? row(s, +ti, +i, x, s.name + ' · ' + t.n) : ''; }).join('')}</div>`;
    h += `<p class="note">${esc(D.note)}</p>`;
    return h;
  }
  function row(s, ti, i, x, sub) {
    const k = key(s.id, ti, i), done = read.includes(k);
    const un = usedOf(s, ti, i), ut = (x.items || []).length, all = ut > 0 && un >= ut;
    const chip = un ? `<span class="chip${all ? ' full' : ''}">${ar(un)}/${ar(ut)}</span>` : '';
    return `<a class="row${done ? ' done' : ''}" href="#/d/${s.id}/${ti}/${i}"><span class="no">${all ? '✓' : ar(i + 1)}</span><span class="tx"><span class="tt">${esc(x.t)}</span><span class="sub">${esc(sub || x.ref)}</span></span>${chip}${fav.includes(k) ? '<span class="st">★</span>' : ''}</a>`;
  }
  function section(sid) {
    const s = secs.find(x => x.id === sid); if (!s) return home();
    let h = head(s.name, ar(s.titles.length) + ' عناوين', '#/');
    h += `<div class="grid">${s.titles.map((t, ti) => { const d = doneTitle(s, ti); return `<a class="row${t.s.length && d >= t.s.length ? ' done' : ''}" href="#/t/${s.id}/${ti}"><span class="no">${ar(ti + 1)}</span><span class="tx"><span class="tt">${esc(t.n)}</span><span class="sub">${t.s.length ? ar(t.s.length) + ' عظات' + (d ? ' · ' + ar(d) + ' مكتملة' : '') : 'قيد الإعداد'}</span></span>${d ? `<span class="chip${d >= t.s.length ? ' full' : ''}">${ar(d)}/${ar(t.s.length)}</span>` : ''}</a>`; }).join('')}</div>`;
    return h;
  }
  function title(sid, ti) {
    const s = secs.find(x => x.id === sid), t = s && s.titles[ti]; if (!t) return home();
    let h = head(t.n, s.name, '#/s/' + sid);
    h += t.s.length ? `<div class="grid">${t.s.map((x, i) => row(s, ti, i, x, x.ref)).join('')}</div>` : '<p class="empty">عظات هذا العنوان قيد الإعداد.</p>';
    return h;
  }
  function sermon(sid, ti, i) {
    const s = secs.find(x => x.id === sid), t = s && s.titles[ti], x = t && t.s[i]; if (!x) return home();
    const k = key(sid, ti, i);
    if (!read.includes(k)) { read.push(k); sv('occ-read.v1', read); }
    const isF = fav.includes(k);
    let h = head(t.n, s.name, '#/t/' + sid + '/' + ti);
    h += `<div class="sermon" style="--fs:${fs}rem"><p class="crumb"><a href="#/s/${sid}">${esc(s.name)}</a> › <a href="#/t/${sid}/${ti}">${esc(t.n)}</a> › عظة ${ar(i + 1)} من ${ar(t.s.length)}</p><h2>${esc(x.t)}</h2>
    <div class="tools"><button class="ib${isF ? ' on' : ''}" data-a="fav">${isF ? '★ في المفضلة' : '☆ أضف للمفضلة'}</button><button class="ib" data-a="copy">نسخ العظة</button><button class="ib" data-a="plus">أ+</button><button class="ib" data-a="minus">أ−</button></div>`;
    x.items.forEach((it, n) => {
      const cls = n === 0 ? 'verse' : (it.w ? 'fa' : '');
      const uk = k + '.' + n, isU = used.includes(uk);
      h += `<div class="item ${cls}${isU ? ' used' : ''}"><div class="ih"><span class="in">${ar(n + 1)}</span><span class="is">${esc(it.s)}</span><button class="imark${isU ? ' on' : ''}" data-a="use" data-e="${n}" aria-pressed="${isU}" aria-label="علامة الاستخدام">${isU ? 'تم ✓' : 'علّم'}</button></div>${it.l?`<ol class="pts">${it.l.map(z=>`<li>${esc(z)}</li>`).join('')}</ol>`:`${it.l?`<ol class="pts">${it.l.map(z=>`<li>${esc(z)}</li>`).join('')}</ol>`:`<p class="ix">${esc(it.x)}</p>`}`}${it.r ? `<span class="rf">${esc(it.r)}</span>` : ''}${it.w ? `<span class="wh">${esc(it.w)}</span><span class="sr">${it.o ? esc(it.o) + ' · ' : ''}من تفسير القمص تادرس يعقوب ملطي، ${esc(it.c)}</span>` : ''}</div>`;
    });
    const pv = i > 0 ? `<a class="ib" href="#/d/${sid}/${ti}/${i - 1}">› السابقة</a>` : '', nx = i < t.s.length - 1 ? `<a class="ib" href="#/d/${sid}/${ti}/${i + 1}">التالية ‹</a>` : '';
    h += `<div class="nav">${nx}${pv}</div></div>`;
    return h;
  }
  function plain(sid, ti, i) {
    const s = secs.find(x => x.id === sid), t = s.titles[ti], x = t.s[i];
    return [t.n + ' · ' + x.t, ''].concat(x.items.map((it, n) => ar(n + 1) + '. ' + it.s + ': ' + (it.l ? '\n' + it.l.map(z => '- ' + z).join('\n') : it.x) + (it.r ? ' (' + it.r + ')' : '') + (it.w ? ' (' + it.w + '، ' + it.c + ')' : ''))).join('\n');
  }
  function route() {
    const p = location.hash.replace(/^#\/?/, '').split('/');
    let h;
    if (p[0] === 's') h = section(p[1]);
    else if (p[0] === 't') h = title(p[1], +p[2]);
    else if (p[0] === 'd') h = sermon(p[1], +p[2], +p[3]);
    else h = home();
    $app.innerHTML = `<div class="wrap">${h}</div>`;
    window.scrollTo(0, 0);
    const sb = document.querySelector('.search');
    if (sb) sb.oninput = () => { const q = sb.value.trim(); const w = document.querySelector('.wrap'); const keep = sb.selectionStart; w.innerHTML = home(q); const nb = w.querySelector('.search'); nb.focus(); nb.setSelectionRange(keep, keep); nb.oninput = sb.oninput; };
    document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a, k = key(p[1], p[2], p[3]);
      if (a === 'use') {
        const uk2 = k + '.' + b.dataset.e;
        used = used.includes(uk2) ? used.filter(z => z !== uk2) : used.concat(uk2);
        sv('occ-used.v1', used);
        const on = used.includes(uk2);
        b.classList.toggle('on', on);
        b.textContent = on ? 'تم ✓' : 'علّم';
        b.setAttribute('aria-pressed', String(on));
        const card = b.closest('.item'); if (card) card.classList.toggle('used', on);
        return;
      }
      if (a === 'fav') { fav = fav.includes(k) ? fav.filter(z => z !== k) : fav.concat(k); sv('occ-fav.v1', fav); const on = fav.includes(k); b.classList.toggle('on', on); b.textContent = on ? '★ في المفضلة' : '☆ أضف للمفضلة'; }
      else if (a === 'copy') { const t = plain(p[1], +p[2], +p[3]); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('تم النسخ'), () => toast('تعذّر النسخ')); }
      else { fs = Math.max(.9, Math.min(1.5, +(fs + (a === 'plus' ? .1 : -.1)).toFixed(2))); sv('occ-fs.v1', fs); document.querySelector('.sermon').style.setProperty('--fs', fs + 'rem'); }
    });
  }
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator) { try { await navigator.serviceWorker.register('sw.js'); } catch (e) {} }
})();
