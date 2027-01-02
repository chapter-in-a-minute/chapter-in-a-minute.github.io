/* الجزء الرابع — الفاب العائم + دواير «المزيد» (نفس نموذج الأجبية والنفسية والدفاعيات)
   ٢٨ ديسمبر ٢٠٢٦ · توجيه أبونا: ٤٤px · اللمس على الصف يطبّق فعلًا · الصف المظلَّل = القيمة المطبَّقة
   · الشريط يفضل فيه رجوع · صفر سكرول أفقي ٣٢٠/٣٩٠/٧٦٨ · نهاري وليلي · البحث شغال من الستارة
   · العجلة تتثبّت جوّه الشاشة على الحدود الأربعة وتفتح جنب الزرار اللي فتحها
   · صف الدواير خلفية صلبة + ستارة بتعتّم الصفحة */
(function () {
  var K = 'part4.v1.settings', ROW = 44, VER = 'pa4-1';
  var BASE = window.innerWidth >= 820 ? 25 : 23;
  var fab = null, orbs = null, scrim = null, pop = null, popKind = null;

  function load() {
    var d = { fs: BASE, lh: 1.7, night: false, snd: true };
    try {
      var v = JSON.parse(localStorage.getItem(K) || 'null');
      if (v && typeof v === 'object') {
        if (typeof v.fs === 'number' && isFinite(v.fs)) d.fs = v.fs;
        if (typeof v.lh === 'number' && isFinite(v.lh)) d.lh = v.lh;
        if (typeof v.night === 'boolean') d.night = v.night;
        else d.night = !!(window.matchMedia && matchMedia('(prefers-color-scheme:dark)').matches);
        if (typeof v.snd === 'boolean') d.snd = v.snd;
      } else {
        d.night = !!(window.matchMedia && matchMedia('(prefers-color-scheme:dark)').matches);
      }
    } catch (e) { }
    return d;
  }
  var st = load();
  function save() { try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) { } }
  function pct() { return Math.round(st.fs / BASE * 100); }

  /* نفس اللي بيعمله applySettings بتاع التطبيق — عشان الشكل يتغيّر فورًا */
  function apply() {
    var h = document.documentElement;
    h.style.setProperty('--fs', st.fs + 'px');
    h.style.setProperty('--fsn', String(pct()));
    h.style.setProperty('--lh', String(st.lh));
    h.style.setProperty('--v7-lh', String(st.lh));   /* ده اللي v7.css بيستهلكه فعلًا (line-height !important) */
    h.setAttribute('data-theme', st.night ? 'night' : 'day');
    h.setAttribute('data-snd', st.snd ? '1' : '0');
    try { localStorage.setItem('v7.fs', String(pct())); } catch (e) { }
    var p = document.getElementById('fsPct');
    if (p) p.textContent = pct() + '%';
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', st.night ? '#151210' : '#f6efe0');
    save();
  }

  /* بعد الـrender بتاع التطبيق في نفس الدورة — مرة واحدة، مش مؤقتات */
  function burst() { apply(); requestAnimationFrame(function () { apply(); }); }

  function css() {
    var s = document.getElementById('pa4-css');
    if (s && s.getAttribute('data-v') === VER) return;
    if (!s) { s = document.createElement('style'); s.id = 'pa4-css'; (document.head || document.documentElement).appendChild(s); }
    s.textContent = [
      '.pa4-fab{position:fixed;z-index:70;left:12px;bottom:calc(160px + env(safe-area-inset-bottom,0px));width:52px;height:52px;margin:0;padding:0;border:0;background:none;-webkit-tap-highlight-color:transparent}',
      '.pa4-fab[hidden]{display:none!important}',
      '.pa4-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-family:inherit;font-size:23px;line-height:1;color:#f7efe1;background:#6E1A24;border:1px solid #C8A24A;box-shadow:0 12px 26px -14px rgba(110,26,36,.6),0 2px 6px rgba(110,26,36,.07);transition:transform .22s ease}',
      '.pa4-fab.open .pa4-f{transform:rotate(45deg)}',
      '.pa4-scrim{position:fixed;inset:0;z-index:68;padding:0;margin:0;border:0;background:rgba(24,15,8,.42);-webkit-tap-highlight-color:transparent}',
      '.pa4-scrim[hidden]{display:none!important}',
      '.pa4-orbs{position:fixed;z-index:69;left:12px;bottom:calc(160px + env(safe-area-inset-bottom,0px));display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:9px;padding:10px 9px 12px;border-radius:20px;background:#FFFDF8;border:1px solid #C8A24A;box-shadow:0 14px 34px -18px rgba(110,26,36,.5);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}',
      '.pa4-orbs[hidden]{display:none!important}',
      '.pa4-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;margin:0;width:56px;min-width:0;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.pa4-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:#6E1A24;background:#FFFDF8;border:1px solid #C8A24A;box-shadow:0 6px 14px -12px rgba(110,26,36,.7)}',
      '.pa4-orb svg{width:21px;height:21px;display:block}',
      '.pa4-c:active .pa4-orb{transform:scale(.94)}',
      '.pa4-lb{font-size:10px;font-weight:700;line-height:1.3;color:#6E1A24;white-space:normal;text-align:center;overflow-wrap:break-word;max-width:100%}',
      '.pa4-pop{position:fixed;z-index:71;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:7px 8px;min-width:120px;border-radius:18px;background:#FFFDF8;border:1px solid rgba(200,162,74,.62);box-shadow:0 12px 28px -16px rgba(110,26,36,.65)}',
      '.pa4-whl{width:80px;min-width:80px;max-width:80px;height:132px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;border:0;background:transparent;box-shadow:none;color:#6E1A24;border-radius:14px}',
      '.pa4-whl::-webkit-scrollbar{display:none}',
      '.pa4-whl .pa4-in{display:block;padding:44px 0}',
      '.pa4-whl .pa4-in > span{display:flex;align-items:center;justify-content:center;height:44px;line-height:44px;font-size:13.5px;font-weight:700;color:inherit;opacity:.6;transition:opacity .12s ease,transform .12s ease}',
      '.pa4-whl .pa4-in > span.on{opacity:1;transform:scale(1.12)}',
      'html[data-theme=night] .pa4-orbs,html[data-theme=night] .pa4-pop{background:#241d18;border-color:#8a6a35}',
      'html[data-theme=night] .pa4-orb{background:#241d18;color:#e9dcc2;border-color:#8a6a35}',
      'html[data-theme=night] .pa4-lb{color:#e9dcc2}',
      'html[data-theme=night] .pa4-whl{color:#e9dcc2}',
      'html[data-theme=night] .pa4-scrim{background:rgba(0,0,0,.55)}',
      '@media (max-width:380px){.pa4-orbs{gap:7px;padding:8px 7px 10px}.pa4-c{width:50px}.pa4-orb{width:40px;height:40px}.pa4-orb svg{width:19px;height:19px}.pa4-lb{font-size:9px}}',
      '@media (max-width:344px){.pa4-orbs{gap:6px;padding:7px 6px 9px}.pa4-c{width:46px}.pa4-orb{width:38px;height:38px}.pa4-orb svg{width:18px;height:18px}.pa4-lb{font-size:8.5px}}',
      /* إلغاء التكرار: أي زرار اتنقل للدواير بيتشال من مكانه القديم */
      'html body #fsMinus,html body #fsPlus,html body #fsPct,html body #lhMinus,html body #lhPlus,html body #btnSearch,html body #btnSnd,html body #btnTop,html body #btnNight,html body #btnAa#btnAa,html body #barTools{display:none!important}',
      '.tools:empty{display:none!important}'
    ].join('');
    s.setAttribute('data-v', VER);
  }

  function icon(k) {
    var P = {
      night: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5z"/></svg>',
      fs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 18 9 6l5 12M6 14h6"/><path d="M15.5 18 18 11l2.5 7M16.6 15.6h2.8"/></svg>',
      lh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 4v16M8 7l4-3 4 3M8 17l4 3 4-3"/></svg>',
      search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
      index: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
      top: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20V5M6 11l6-6 6 6"/></svg>',
      snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4.3 9.4h3L12 5.4v13.2l-4.7-4H4.3z"/><path d="M15.1 9.5a4.1 4.1 0 0 1 0 5"/><path d="M17.8 7.3a7.9 7.9 0 0 1 0 9.4"/></svg>'
    };
    return P[k] || '';
  }

  var CMDS = [
    { k: 'night', lb: 'الوضع' },
    { k: 'fs', lb: 'حجم الخط' },
    { k: 'lh', lb: 'التباعد' },
    { k: 'search', lb: 'بحث' },
    { k: 'index', lb: 'الفهرس' },
    { k: 'top', lb: 'لفوق' },
    { k: 'snd', lb: 'الصوت' }
  ];

  /* إلغاء التكرار بالجافاسكريبت كمان — inline important بيتغلب على أي قاعدة في التطبيق */
  function hideDups() {
    ['fsMinus','fsPlus','fsPct','lhMinus','lhPlus','btnSearch','btnSnd','btnTop','btnNight','btnAa','barTools'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.style.setProperty('display', 'none', 'important');
    });
  }

  function build() {
    if (fab && document.body.contains(fab)) return;
    css();
    fab = document.createElement('button');
    fab.className = 'pa4-fab'; fab.type = 'button';
    fab.setAttribute('aria-label', 'المزيد'); fab.setAttribute('aria-expanded', 'false');
    fab.innerHTML = '<span class="pa4-f" aria-hidden="true">•••</span>';
    fab.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (orbs.hidden) open(); else close();
    });
    document.body.appendChild(fab);

    scrim = document.createElement('button');
    scrim.className = 'pa4-scrim'; scrim.type = 'button'; scrim.tabIndex = -1;
    scrim.setAttribute('aria-label', 'إغلاق'); scrim.hidden = true;
    scrim.addEventListener('click', function () { close(); });
    document.body.appendChild(scrim);

    orbs = document.createElement('div');
    orbs.className = 'pa4-orbs'; orbs.hidden = true;
    orbs.setAttribute('role', 'group'); orbs.setAttribute('aria-label', 'أدوات القراءة');
    document.body.appendChild(orbs);
    render();
  }

  function render() {
    if (!orbs) return;
    orbs.innerHTML = '';
    CMDS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pa4-c';
      b.setAttribute('data-k', c.k);
      b.setAttribute('aria-label', c.lb);
      b.innerHTML = '<span class="pa4-orb">' + icon(c.k) + '</span><span class="pa4-lb">' + c.lb + '</span>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); run(c.k, b); });
      orbs.appendChild(b);
    });
    var s = orbs.querySelector('[data-k=snd] .pa4-orb');
    if (s) s.style.opacity = st.snd ? '1' : '.45';
  }

  function run(k, btn) {
    if (k === 'night') { st.night = !st.night; burst(); return; }
    if (k === 'snd') { st.snd = !st.snd; burst(); render(); return; }
    if (k === 'search') { var b = document.getElementById('btnSearch'); if (b) b.click(); close(); return; }
    if (k === 'index') { var i = document.getElementById('btnIndex'); if (i) i.click(); close(); return; }
    if (k === 'top') { window.scrollTo({ top: 0, behavior: 'smooth' }); close(); return; }
    if (k === 'fs' || k === 'lh') { togglePop(k, btn); return; }
  }

  function rowsFor(kind) {
    var out = [];
    if (kind === 'fs') { for (var px = 17; px <= 38; px++) out.push({ v: px, t: Math.round(px / BASE * 100) + '%' }); }
    else { for (var i = 27; i <= 44; i++) { var v = Math.round(i * 5) / 100; out.push({ v: v, t: String(v.toFixed(2)).replace(/0$/, '') }); } }
    return out;
  }
  function curIdx(kind, rows) {
    var v = kind === 'fs' ? st.fs : st.lh, bi = 0, bd = 1e9;
    for (var i = 0; i < rows.length; i++) { var d = Math.abs(rows[i].v - v); if (d < bd) { bd = d; bi = i; } }
    return bi;
  }

  function togglePop(kind, btn) {
    if (pop && popKind === kind) { closePop(); return; }
    closePop();
    popKind = kind;
    var rows = rowsFor(kind);
    pop = document.createElement('div');
    pop.className = 'pa4-pop';
    pop.setAttribute('data-kind', kind);
    var w = document.createElement('div');
    w.className = 'pa4-whl';
    w.setAttribute('role', 'listbox');
    w.setAttribute('aria-label', kind === 'fs' ? 'حجم الخط' : 'تباعد الأسطر');
    w.setAttribute('aria-valuenow', kind === 'fs' ? String(pct()) : String(st.lh));
    var inner = document.createElement('div');
    inner.className = 'pa4-in';
    rows.forEach(function (r, i) {
      var sp = document.createElement('span');
      sp.textContent = r.t;
      sp.setAttribute('data-i', String(i));
      inner.appendChild(sp);
    });
    w.appendChild(inner);
    pop.appendChild(w);
    document.body.appendChild(pop);
    var spans = Array.prototype.slice.call(inner.children);
    var idx = curIdx(kind, rows);
    function paint(i) { spans.forEach(function (s, j) { s.classList.toggle('on', j === i); }); }
    paint(idx);
    requestAnimationFrame(function () { w.scrollTop = idx * ROW; });
    function commit(i) {
      i = Math.max(0, Math.min(rows.length - 1, i));
      var r = rows[i];
      if (kind === 'fs') { st.fs = r.v; } else { st.lh = r.v; }
      burst(); paint(i);
      w.setAttribute('aria-valuenow', kind === 'fs' ? String(pct()) : String(st.lh));
    }
    var tmr = null, lock = 0;
    w.addEventListener('scroll', function () {
      if (Date.now() - lock < 320) return;      /* اللمس هو اللي يطبّق — السكرول اللي بيجي بعده ما يلغيش اختياره */
      if (tmr) clearTimeout(tmr);
      tmr = setTimeout(function () { commit(Math.round(w.scrollTop / ROW)); }, 110);
    });
    spans.forEach(function (sp, i) {
      sp.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        lock = Date.now();
        w.scrollTop = i * ROW; commit(i);
      });
    });
    placePop(btn);
  }

  function placePop(btn) {
    if (!pop || !btn) return;
    var W = window.innerWidth, H = window.innerHeight;
    var b = btn.getBoundingClientRect();
    pop.style.visibility = 'hidden'; pop.style.left = '0px'; pop.style.top = '0px';
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.round(b.left + b.width / 2 - pw / 2);
    left = Math.max(8, Math.min(W - 8 - pw, left));
    var top = Math.round(b.top - ph - 10);
    if (top < 8) top = Math.round(b.bottom + 10);
    top = Math.max(8, Math.min(H - 8 - ph, top));
    pop.style.left = left + 'px'; pop.style.top = top + 'px'; pop.style.visibility = 'visible';
  }

  function closePop() { if (pop && pop.parentNode) pop.parentNode.removeChild(pop); pop = null; popKind = null; }

  function place() {
    if (!orbs || orbs.hidden) return;
    var W = window.innerWidth, H = window.innerHeight;
    /* ٢ يناير ٢٠٢٧: القياس كان بيحصل والعنصر لسه عليه bottom من الـCSS، فيطلع
       مطاط بعرض الشاشة وطوله بيوصل آخرها، والزر يبان كأنه مش بيفتح.
       بنحرّر top و bottom الأول، نقيس الطول الحقيقي، وبعدها نحدّد المكان. */
    orbs.style.top = 'auto';
    orbs.style.bottom = 'auto';
    var w = orbs.offsetWidth, h = orbs.offsetHeight;
    if (h > H - 120) {
      orbs.style.maxHeight = (H - 120) + 'px';
      orbs.style.overflowY = 'auto';
      h = orbs.offsetHeight;
    }
    var left = 10, top = H - ((window.__fabB || 10) + 72) - h;
    if (top < 8) top = 8;
    if (left + w > W - 8) left = Math.max(8, W - 8 - w);
    orbs.style.left = left + 'px';
    orbs.style.top = top + 'px';
  }

  function open() {
    orbs.hidden = false; scrim.hidden = false; fab.classList.add('open');
    fab.setAttribute('aria-expanded', 'true');
    render(); place();
  }
  function close() {
    orbs.hidden = true; scrim.hidden = true; fab.classList.remove('open');
    fab.setAttribute('aria-expanded', 'false'); closePop();
  }

  function boot() {
    burst(); build(); hideDups(); place();
    try { new MutationObserver(function () { build(); }).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
    setInterval(function () { build(); hideDups(); apply(); if (orbs && !orbs.hidden) place(); }, 900);
    window.addEventListener('resize', function () { setTimeout(place, 120); });
    window.addEventListener('hashchange', function () { burst(); setTimeout(place, 150); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closePop(); close(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();


/* ٣٠ ديسمبر ٢٠٢٦ — قرار أبونا ٢٧/١٢: التكبير والتباعد برّه الستارة، جوّه زر «المزيد» بس.
   الأزرار (A−/A+) كانت لسه ظاهرة في .tools؛ بنخفيها هي وحاويتها لو فضلت فاضية.
   التحكم الحقيقي موجود أصلًا في اللوحة (حجم الخط + التباعد). */
(function () {
  'use strict';
  if (window.__zoomOutOfCurtain) return;
  window.__zoomOutOfCurtain = 1;
  function isZoom(t) { return t === 'A+' || t === 'A-' || t === 'A\u2212'; }
  function sweep() {
    var btns = document.querySelectorAll('.tools .tbtn, .toolgroup .tbtn');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!isZoom((b.textContent || '').trim())) continue;
      if (b.style.display !== 'none') b.style.setProperty('display', 'none', 'important');
      var g = b.parentNode;
      if (g && g.classList && g.classList.contains('toolgroup')) {
        var alive = 0;
        for (var j = 0; j < g.children.length; j++) {
          var c = g.children[j];
          if (getComputedStyle(c).display !== 'none') alive++;
        }
        if (!alive && g.style.display !== 'none') g.style.setProperty('display', 'none', 'important');
      }
    }
  }
  sweep();
  try { setInterval(sweep, 1200); } catch (e) { }
  try { document.addEventListener('DOMContentLoaded', sweep); } catch (e) { }
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.pa4-fab', PANEL = '.pa4-orbs';
  function barH() {
    var H = window.innerHeight, best = 0;
    var els = document.querySelectorAll('body *');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.nodeType !== 1 || (e.matches && e.matches(SEL))) continue;
      var cn = '' + (e.className && e.className.baseVal === undefined ? e.className : '');
      if (/-orbs|-pop$|-scrim|ch-orbs|ch-pop|ch-scrim/.test(cn)) continue;
      var cs; try { cs = getComputedStyle(e); } catch (er) { continue; }
      if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      var r = e.getBoundingClientRect();
      if (r.height < 18 || r.width < window.innerWidth * 0.6) continue;
      if (r.bottom < H - 6) continue;
      var t = Math.round(H - r.top);
      if (t > best) best = t;
    }
    return best;
  }
  function place() {
    var f = document.querySelector(SEL); if (!f) return;
    var b = barH(); window.__fabB = b;
    f.style.setProperty('bottom', (b ? b + 10 : 10) + 'px', 'important');
    f.style.setProperty('left', '10px', 'important');
    var p = document.querySelector(PANEL);
    if (p) p.style.setProperty('bottom', (b + 72) + 'px', 'important');
  }
  function boot() { place(); setInterval(place, 600); addEventListener('resize', function () { setTimeout(place, 120); }, { passive: true }); addEventListener('scroll', place, { passive: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
