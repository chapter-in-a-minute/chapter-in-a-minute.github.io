(function(){
  var nativeScroll = window.scrollTo.bind(window);
  function goTop(){ try{ nativeScroll({top:0,behavior:'smooth'}) }catch(e){ nativeScroll(0,0) }
    document.documentElement.scrollTop=0; if(document.body) document.body.scrollTop=0; }
  function bind(){
    var b=document.getElementById('top');
    if(b && !b.__kTop){ b.__kTop=1;
      b.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); goTop(); }, true);
      b.onclick = goTop;
    }
  }
  bind();
  new MutationObserver(bind).observe(document.documentElement,{childList:true,subtree:true});
})();


/* ══════════════════════════════════════════════════════════════════════════════
   ٢٧ ديسمبر ٢٠٢٦ (توجيه أبونا): زر «المزيد» العائم + ستارة دواير صف واحد — كبسولات.
   كبسولات كله صور: مفيش نص، فمفيش «حجم خط» ولا «تباعد». اللي موجود فعلًا هو تكبير
   الصورة، فالبكرة بتتحكم فيه على مفتاح التطبيق نفسه: kapsZoom (نسبة مئوية، خطوة ٥٪).
   الدواير كلها أزرار موجودة في التطبيق: #top · .kallbtn · شريحة التكبير · #tb (الوضع).
   مفيش أي لمس للبار العلوي ولا للنصوص.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  if (window.__kpOrbs) return;
  window.__kpOrbs = 1;

  /* تكبير الصورة — نفس مفتاح التطبيق بالحرف: localStorage.kapsZoom نسبة مئوية */
  var K_ZOOM = 'kapsZoom';
  var ZMIN = 50, ZMAX = 200, ZSTEP = 5;
  function rdZoom() {
    var v;
    try { v = +localStorage.getItem(K_ZOOM); } catch (e) { v = NaN; }
    if (!isFinite(v) || !v) v = 100;
    /* التطبيق نفسه بيعمل نفس الحكاية عند التحميل: if(zoom%5) zoom=Math.round(zoom/5)*5 */
    v = Math.round(v / ZSTEP) * ZSTEP;
    return Math.max(ZMIN, Math.min(ZMAX, v));
  }
  function wrZoom(v) { try { localStorage.setItem(K_ZOOM, String(v)); } catch (e) { } }
  /* نفس اللي التطبيق بيعمله لما التكبير يتغيّر */
  function applyZoom(v) {
    try { document.documentElement.style.setProperty('--kz', (v / 100).toFixed(2)); } catch (e) { }
    var im = document.getElementById('im');
    if (im) im.style.setProperty('--w', v + '%');
    var zpc = document.getElementById('zpc');
    if (zpc) zpc.textContent = v + '%';
    syncChip(v);
  }
  /* شريحة «100%» في البار: نص + بكرة البار المشتركة */
  function syncChip(v) {
    var chips = document.querySelectorAll('#zpc, [data-zchip]');
    for (var i = 0; i < chips.length; i++) chips[i].textContent = v + '%';
    var ws = document.querySelectorAll('.whl[data-whl="fs"]');
    for (var j = 0; j < ws.length; j++) {
      if (fab && fab.contains(ws[j])) continue;
      ws[j].setAttribute('aria-valuenow', String(v));
    }
    try { if (window.BAWWhl && BAWWhl.realign) BAWWhl.realign(document); } catch (e) { }
  }
  function indexHref() { return '#'; }
  function indexHref() { return '#/'; }
  function indexHref() { try { return (INDEX || 'index.html'); } catch (e) { return 'index.html'; } }
  var SVG = function (d) {
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var IC = {
    fs: '<path d="M4 19 9.5 5h1.6L16.6 19"/><path d="M6.3 14.4h8"/>',
    lh: '<path d="M9 5.5h12M9 12h12M9 18.5h12"/><path d="M4 7v10"/><path d="M1.8 9 4 6.8 6.2 9"/><path d="M1.8 15 4 17.2 6.2 15"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/>',
    up: '<path d="M12 19V5"/><path d="M5.5 11.5 12 5l6.5 6.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M15.8 15.8 20.5 20.5"/>',
    index: '<path d="M4 6h16M4 12h16M4 18h10"/>'
  };

  /* ── القيمة ── */
  function getZ() { return rdZoom(); }
  /* عيب: بعد الريلود الشريحة بتقرأ القيمة المحفوظة بس الصورة بتفضل ١٠٠٪ لحد ما حد يلمس
     البكرة. الدالة دي بتطبّق المحفوظ على --kz و --w وعلى نص النسبة، وبتتنادى وقت
     التحميل وبعد كل رسم للصورة. */
  function applySaved() {
    var v = getZ();
    try { document.documentElement.style.setProperty('--kz', (v / 100).toFixed(2)); } catch (e) { }
    var im = document.getElementById('im');
    if (im && im.style.getPropertyValue('--w') !== v + '%') im.style.setProperty('--w', v + '%');
    var zpc = document.getElementById('zpc');
    if (zpc && (zpc.textContent || '').trim() !== v + '%') zpc.textContent = v + '%';
    return v;
  }
  function setZ(v) {
    v = Math.round(v / ZSTEP) * ZSTEP;
    v = Math.max(ZMIN, Math.min(ZMAX, v));
    wrZoom(v);
    applyZoom(v);
    paintPop();
  }

  /* ── البكرة ── */
  var SPEC = { zoom: { min: ZMIN, max: ZMAX, step: ZSTEP, suf: '%' }, lh: { min: 80, max: 160, step: 5, suf: '%' } };
  /* ٣٠ ديسمبر ٢٠٢٦ — «التباعد»: نفس مفتاح التطبيق kapsTxt (نسبة ٨٠–١٦٠) ونفس متغيّر --tz */
  var K_TZ = 'kapsTxt', TZMIN = 80, TZMAX = 160, TZSTEP = 5;
  function rdTz() {
    var v; try { v = +localStorage.getItem(K_TZ); } catch (e) { v = NaN; }
    if (!isFinite(v) || !v) v = 100;
    v = Math.round(v / TZSTEP) * TZSTEP;
    return Math.max(TZMIN, Math.min(TZMAX, v));
  }
  function wrTz(v) { try { localStorage.setItem(K_TZ, String(v)); } catch (e) { } }
  function applyTzVal(v) {
    try { document.documentElement.style.setProperty('--tz', (v / 100).toFixed(2)); } catch (e) { }
    var e2 = document.querySelectorAll('.tzv');
    for (var i = 0; i < e2.length; i++) e2[i].textContent = v + '%';
  }
  function getVal(k) { return k === 'lh' ? rdTz() : rdZoom(); }
  function setVal(k, v) {
    if (k === 'lh') {
      v = Math.round(v / TZSTEP) * TZSTEP;
      v = Math.max(TZMIN, Math.min(TZMAX, v));
      wrTz(v); applyTzVal(v); paintPop(); return;
    }
    setZ(v);
  }
  function num(kind, v) { return kind === 'lh' ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)); }
  function idxOf(kind, v) {
    var sp = SPEC[kind], n = Math.round((sp.max - sp.min) / sp.step);
    var i = Math.round((Number(v) - sp.min) / sp.step);
    return Math.max(0, Math.min(n, isFinite(i) ? i : 0));
  }
  function at(kind, i) {
    var sp = SPEC[kind];
    return kind === 'lh' ? Math.round((sp.min + i * sp.step) * 10) / 10 : sp.min + i * sp.step;
  }
  function wheelHTML(kind, val) {
    var sp = SPEC[kind], h = '';
    for (var i = 0; sp.min + i * sp.step <= sp.max + 1e-9; i++) {
      var v = at(kind, i);
      h += '<span data-v="' + v + '">' + num(kind, v) + sp.suf + '</span>';
    }
    return '<div class="kt-whl" data-whl="' + kind + '" role="spinbutton" tabindex="0"' +
      ' aria-valuemin="' + sp.min + '" aria-valuemax="' + sp.max + '" aria-valuenow="' + at(kind, idxOf(kind, val)) + '"' +
      ' aria-label="' + (kind === 'zoom' ? 'التكبير' : (kind === 'lh' ? 'التباعد' : 'حجم الخط')) + '" style="visibility:hidden">' +
      '<div class="kt-whl-in">' + h + '</div></div>';
  }
  function wheelSet(w, val) {
    if (!w || !w.isConnected) return;
    var kind = w.getAttribute('data-whl'), sp = SPEC[kind], rows = w.querySelectorAll('.kt-whl-in > span');
    if (!sp || !rows.length) return;
    var n = Number(val);
    if (!isFinite(n)) return;
    if (n < sp.min - 1e-9 || n > sp.max + 1e-9) return;
    var i = idxOf(kind, n);
    w.__i = i;
    w.setAttribute('aria-valuenow', String(at(kind, i)));
    for (var k = 0; k < rows.length; k++) rows[k].classList.toggle('on', k === i);
    w.__prog = (w.__prog || 0) + 1;
    w.scrollTop = i * rows[0].offsetHeight;
    w.__prog--;
    w.__userTs = -1e9;
    w.style.visibility = 'visible';
  }
  function wheelWire(w, onChange) {
    if (!w || w.__wired) return;
    w.__wired = 1;
    var kind = w.getAttribute('data-whl');
    var rows = function () { return w.querySelectorAll('.kt-whl-in > span'); };
    var rowH = function () { var a = rows(); return a.length ? a[0].offsetHeight : 0; };
    var startSt = null, startIdx = -1, lastSt = null, lastUser = null, tmr = null;
    w.__userTs = -1e9;
    ['pointerdown', 'touchstart', 'mousedown', 'wheel', 'keydown'].forEach(function (ev) {
      try {
        w.addEventListener(ev, function () {
          w.__userTs = performance.now();
          startSt = w.scrollTop;
          startIdx = (w.__i != null) ? w.__i : idxOf(kind, w.getAttribute('aria-valuenow'));
          lastSt = w.scrollTop; lastUser = w.scrollTop;
        }, { passive: true });
      } catch (e) { }
    });
    w.addEventListener('scroll', function () {
      if (w.__prog > 0) return;
      if (startSt === null) { wheelSet(w, w.getAttribute('aria-valuenow')); return; }
      if (w.__userTs < 0 || performance.now() - w.__userTs > 2000) {
        startSt = null; startIdx = -1; lastSt = null; lastUser = null;
        wheelSet(w, w.getAttribute('aria-valuenow'));
        return;
      }
      w.__userTs = performance.now();
      var h = rowH();
      if (h && lastSt !== null && Math.abs(w.scrollTop - lastSt) > 5 * h) { startSt = w.scrollTop; lastUser = w.scrollTop; }
      else lastUser = w.scrollTop;
      lastSt = w.scrollTop;
      if (tmr) clearTimeout(tmr);
      tmr = setTimeout(function () {
        var h2 = rowH(), a = rows();
        if (!h2 || !a.length) return;
        var cur = (lastUser !== null) ? lastUser : w.scrollTop;
        var i = (startSt !== null && startIdx >= 0) ? startIdx + Math.round((cur - startSt) / h2) : Math.round(cur / h2);
        i = Math.max(0, Math.min(a.length - 1, i));
        startSt = null; startIdx = -1; lastUser = null;
        var v = at(kind, i);
        wheelSet(w, v);
        onChange(kind, v);
      }, 110);
    }, { passive: true });
    /* ٢٧ ديسمبر ٢٠٢٦ (أبونا: «الضغطة على صف مش بتغيّر القيمة») — اللمسة على صف في البكرة
       بتحدد القيمة وتطبّقها فورًا وتقفل النافذة، زي السحب بالظبط. السكرول ما اتغيّرش. */
    w.addEventListener('click', function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('.kt-whl-in > span') : null;
      if (!el || !w.contains(el)) return;
      var v = Number(el.getAttribute('data-v'));
      if (!isFinite(v)) return;
      ev.preventDefault(); ev.stopPropagation();
      wheelSet(w, v);
      if (typeof onChange === 'function') onChange(kind, v);
      try { closePop(); } catch (e) { }
    });
    wheelSet(w, w.getAttribute('aria-valuenow'));
    requestAnimationFrame(function () { wheelSet(w, w.getAttribute('aria-valuenow')); });
    setTimeout(function () { wheelSet(w, w.getAttribute('aria-valuenow')); }, 250);
  }

  /* ── CSS ── */
  function ensureCSS() {
    var s = document.getElementById('kt-orbs-css');
    if (s && s.getAttribute('data-v') === '3') return;
    if (!s) { s = document.createElement('style'); s.id = 'kt-orbs-css'; (document.head || document.documentElement).appendChild(s); }
    var CARD = 'var(--card,#FFFDF7)', GOLD = 'var(--gold,#C8A24A)', ACC = 'var(--acc,#6E1A24)', BG = 'var(--bg,#FFFDF7)';
    s.textContent = [
      '.kt-fab{position:fixed;z-index:60;left:12px;bottom:calc(160px + env(safe-area-inset-bottom,0px));width:52px;height:52px}',
      '.kt-fab[hidden]{display:none!important}',
      '.kt-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-family:inherit;font-size:23px;line-height:1;color:#f7efe1;background:#6E1A24;border:1px solid #C8A24A;box-shadow:0 12px 26px -14px rgba(110,26,36,.6),0 2px 6px rgba(110,26,36,.07);transition:transform .22s ease;-webkit-tap-highlight-color:transparent}',
      '.kt-fab.open .kt-f{transform:rotate(45deg)}',
      '.kt-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:rgba(24,15,8,.42);-webkit-tap-highlight-color:transparent}',
      '.kt-scrim[hidden]{display:none!important}',
      '.kt-orbs{position:absolute;left:0;bottom:60px;display:grid;grid-auto-flow:column;grid-template-rows:auto;gap:7px 9px;padding:9px 8px 14px;border-radius:20px;background:#FFFDF8;border:1px solid ' + GOLD + ';box-shadow:0 14px 34px -18px rgba(110,26,36,.5);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}',
      '.kt-orbs[hidden]{display:none!important}',
      '.kt-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;margin:0;width:auto;min-width:0;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.kt-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:' + ACC + ';background:' + BG + ';border:1px solid ' + GOLD + ';box-shadow:0 6px 14px -12px rgba(110,26,36,.7);-webkit-tap-highlight-color:transparent}',
      '.kt-orb svg{width:21px;height:21px;display:block}',
      '.kt-c:active .kt-orb{transform:scale(.94)}',
      '.kt-lb{font-size:10px;font-weight:700;line-height:1.45;color:' + ACC + ';white-space:nowrap;max-width:100%;overflow:visible;text-shadow:0 0 3px ' + CARD + ',0 0 4px ' + CARD + '}',
      '.kt-pop{position:absolute;left:0;bottom:148px;z-index:5;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:7px 8px;min-width:120px;border-radius:18px;background:#FFFDF8;border:1px solid rgba(200,162,74,.62);box-shadow:0 12px 28px -16px rgba(110,26,36,.65)}',
      '.kt-whl{width:80px;min-width:80px;max-width:80px;height:132px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;border:0;background:transparent;box-shadow:none;color:' + ACC + ';border-radius:14px}',
      '.kt-whl::-webkit-scrollbar{display:none}',
      '.kt-whl .kt-whl-in{display:block;padding:44px 0}',
      '.kt-whl .kt-whl-in > span{display:flex;align-items:center;justify-content:center;height:44px;line-height:44px;font-size:13.5px;font-weight:700;color:inherit;opacity:.6;transition:opacity .12s ease,transform .12s ease}',
      '.kt-whl .kt-whl-in > span.on{opacity:1;transform:scale(1.12)}',
      '@media (max-height:430px){.kt-lb{display:none}.kt-orbs{gap:5px 8px;padding:7px 7px}}',
      /* ٢٧ ديسمبر ٢٠٢٦: على الشاشات الضيقة الصف كله يدخل — دواير أصغر ومسافات أقل، مفيش قصّ */
      '@media (max-width:380px){.kt-orbs{gap:4px 6px;padding:7px 6px 12px}.kt-orb{width:40px;height:40px}.kt-orb svg{width:19px;height:19px}.kt-lb{font-size:9px}}',
      '@media (max-width:344px){.kt-orbs{gap:4px 5px;padding:6px 5px 11px}.kt-orb{width:38px;height:38px}.kt-orb svg{width:18px;height:18px}.kt-lb{font-size:8.5px}}'
    ].join('');
    s.setAttribute('data-v', '4');
  }

  /* ── الواجهة ── */
  var fab, scrim, panel, pop, popKind = null;
  function build() {
    ensureCSS();
    if (fab) return;
    fab = document.createElement('div');
    fab.className = 'kt-fab';
    scrim = document.createElement('button');
    scrim.className = 'kt-scrim'; scrim.type = 'button'; scrim.hidden = true; scrim.setAttribute('aria-label', 'إغلاق');
    panel = document.createElement('div');
    panel.className = 'kt-orbs'; panel.hidden = true;
    var f = document.createElement('button');
    f.className = 'kt-f'; f.type = 'button'; f.setAttribute('aria-label', 'المزيد'); f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '···';
    f.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); toggle(); });
    panel.appendChild(cell('night', 'الوضع', IC.moon));
    panel.appendChild(cell('zoom', 'تكبير', IC.fs));
    panel.appendChild(cell('lh', 'التباعد', IC.lh));
    panel.appendChild(cell('all', 'الكل', IC.index));
    panel.appendChild(cell('up', 'لفوق', IC.up));
    fab.appendChild(panel);
    fab.appendChild(f);
    document.body.appendChild(scrim);
    document.body.appendChild(fab);
    scrim.addEventListener('click', function (ev) { ev.preventDefault(); closeAll(); });
    window.addEventListener('resize', place, { passive: true });
    window.addEventListener('scroll', function () { if (!fab) return; if (place._t) return; place._t = setTimeout(function () { place._t = 0; place(); }, 120); }, { passive: true });
    place();
    setTimeout(place, 400); setTimeout(place, 1200);
  }
  function cell(k, lb, ic) {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'kt-c'; c.setAttribute('data-kt', k);
    c.innerHTML = '<span class="kt-orb">' + SVG(ic) + '</span><span class="kt-lb" aria-hidden="true">' + lb + '</span>';
    c.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (k === 'zoom' || k === 'lh') { togglePop(k, c); return; }
      closeAll();
      if (k === 'night') {
        var th = document.getElementById('tb') || document.querySelector('.tbtn.thm');
        if (th) th.click();
      }
      else if (k === 'up') {
        var up = document.getElementById('top');
        if (up && getComputedStyle(up).display !== 'none') up.click();
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (k === 'all') {
        var ab = document.querySelector('.kallbtn');
        if (ab) ab.click();
      }
    });
    return c;
  }
  /* إلغاء التكرار (توجيه أبونا): الوضع بقى دايرة، وشريحة التكبير بقت نص للقراءة فقط.
     الـnode بيفضل موجود عشان التطبيق ودوايرنا تكتب فيه القيمة. */
  function hideDups() {
    var tb = document.getElementById('tb');
    if (tb) {
      if (tb.style.getPropertyValue('display') !== 'none') tb.style.setProperty('display', 'none', 'important');
      var c = tb.closest ? tb.closest('.cu-cell') : null;
      if (c && c.style.getPropertyValue('display') !== 'none') c.style.setProperty('display', 'none', 'important');
    }
    var ws = document.querySelectorAll('.whl[data-whl="fs"]');
    for (var i = 0; i < ws.length; i++) {
      if (fab && fab.contains(ws[i])) continue;
      ws[i].style.setProperty('pointer-events', 'none', 'important');
      ws[i].setAttribute('tabindex', '-1');
      ws[i].setAttribute('aria-disabled', 'true');
    }
  }
  /* ٢٨ ديسمبر ٢٠٢٦ (توجيه أبونا): اللوحة والبوب يتثبّتوا جوّه الشاشة على الحدود الأربعة،
     وتفتح جنب الزرار اللي فتحها — مش في ركن ثابت. */
  function clampIn(el) {
    if (!el || !fab) return;
    try {
      /* ٢٨ ديسمبر ٢٠٢٦ (عيب مقيس على ٣٢٠): كان بيقرا el.style.bottom (فاضي = ٠) بدل
         القيمة المحسوبة (٦٠px)، فأي تعديل كان بينزّل اللوحة ٧٠px على زر «المزيد» —
         و«لفوق» بقى تحت الزر. وكمان مفيش أي حرس ضد التراكب مع الزر. */
      var W = window.innerWidth;
      var cs = getComputedStyle(el);
      var left = parseFloat(cs.left) || 0, bottom = parseFloat(cs.bottom) || 0;
      var r = el.getBoundingClientRect();
      var dx = 0;
      if (r.left < 8) dx = 8 - r.left;
      if (r.right + dx > W - 8) dx = (W - 8) - r.right;
      if (dx) { left += dx; el.style.left = left + 'px'; }
      /* (أ) فوق زر «المزيد» بمسافة ٨px على الأقل — الزر بيلفّ ٤٥° فحدّه فوق أعلى من صندوقه */
      r = el.getBoundingClientRect();
      var fb = (fab.querySelector('.kt-f') || fab).getBoundingClientRect();
      var over = r.bottom - (fb.top - 8);
      if (over > 0) { bottom += over; el.style.bottom = bottom + 'px'; r = el.getBoundingClientRect(); }
      /* (ب) ما تطلعش بره أعلى الشاشة */
      if (r.top < 8) { bottom -= (8 - r.top); el.style.bottom = bottom + 'px'; }
    } catch (e) { }
  }
  function place() {
    if (!fab) return;
    /* الفاب فوق زرار «أعلى» اللي في الركن — مسافة ثابتة ١٢px من حدّه العلوي،
       فالزرارين ما يتلامسوش على أي مقاس، و«أعلى» مكانه ما بيتغيّرش. */
    /* الخولاجي ماعندهوش زرار ثابت في الركن الشمال تحت (زر .top-btn بتاعه على اليمين
       لأن الصفحة RTL و`inset-inline-start` معناها يمين) — فالفاب بيقعد ١٨px من تحت
       + المنطقة الآمنة، و`left:12px` صريح في الـCSS مش inset-inline. */
    var safe = 0;
    try {
      var probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;bottom:0;height:env(safe-area-inset-bottom,0px);width:0;pointer-events:none';
      document.body.appendChild(probe);
      safe = probe.getBoundingClientRect().height || 0;
      document.body.removeChild(probe);
    } catch (e) { }
    var bottom = 18 + safe;
    /* #top (زرار «لفوق») ثابت شمال تحت 46×46 على 18px — الفاب بيقعد فوقه بـ12px
       على كل المقاسات، و#top نفسه ما بيتحركش. */
    var t = document.getElementById('top');
    if (t) {
      var tr = t.getBoundingClientRect();
      if (tr && tr.height) bottom = Math.round(window.innerHeight - tr.top + 12 + safe);
    }
    fab.style.bottom = 'calc(160px + env(safe-area-inset-bottom,0px))';
    fitLabels();
    clampIn(panel);
  }
  /* الليبل بكلمته الكاملة: لو أعرض من الدايرة بنصغّر الخط بدل ما نقصّ الكلمة،
     وبنضمن إنه ما يلمسش حد الدايرة ولا حد الستارة. */
  function fitLabels() {
    var cells = panel ? panel.querySelectorAll('.kt-c') : [];
    for (var i = 0; i < cells.length; i++) {
      var orb = cells[i].querySelector('.kt-orb');
      var lb = cells[i].querySelector('.kt-lb');
      if (!orb || !lb || !lb.offsetParent) continue;
      lb.style.fontSize = '';
      var max = Math.round(orb.getBoundingClientRect().width) - 3;
      var size = parseFloat(getComputedStyle(lb).fontSize) || 10;
      var guard = 0;
      while (lb.getBoundingClientRect().width > max && size > 6.5 && guard++ < 20) {
        size = Math.round((size - 0.25) * 100) / 100;
        lb.style.fontSize = size + 'px';
      }
    }
  }
  function toggle() {
    if (!panel.hidden) { closeAll(); return; }
    ensureCSS();
    panel.hidden = false; scrim.hidden = false;
    fab.classList.add('open');
    var f = fab.querySelector('.kt-f');
    if (f) f.setAttribute('aria-expanded', 'true');
    place();
  }
  function closeAll() {
    if (!fab) return;
    if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
    pop = null; popKind = null;
    panel.hidden = true; scrim.hidden = true;
    fab.classList.remove('open');
    var f = fab.querySelector('.kt-f');
    if (f) f.setAttribute('aria-expanded', 'false');
  }
  function togglePop(kind, cellEl) {
    if (pop && popKind === kind) { closePop(); return; }
    closePop();
    popKind = kind;
    pop = document.createElement('div');
    pop.className = 'kt-pop';
    pop.setAttribute('data-kind', kind);
    pop.innerHTML = '<div class="kt-whl-host"></div>';
    fab.appendChild(pop);
    paintPop();
    placePop(cellEl);
  }
  function closePop() {
    if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
    pop = null; popKind = null;
  }
  function paintPop() {
    if (!pop) return;
    var box = pop.querySelector('.kt-whl-host');
    if (!box) return;
    var kind = popKind, val = getVal(kind);
    var w0 = box.querySelector('.kt-whl');
    if (box.getAttribute('data-wk') === kind && w0 && w0.getAttribute('data-whl') === kind) { wheelSet(w0, val); return; }
    box.setAttribute('data-wk', kind);
    box.innerHTML = wheelHTML(kind, val);
    wheelWire(box.querySelector('.kt-whl'), function (k, v) { setVal(k, v); });
  }
  function placePop(cellEl) {
    /* البوب جوّه الفاب (position:fixed) → الإحداثيات بالنسبة للفاب نفسه.
       بيقعد فوق الستارة، والستارة فوق الفاب — فمفيش أي حساب للشاشة ولا للـRTL. */
    if (!pop) return;
    var ph = panel ? panel.offsetHeight : 77;
    pop.style.left = '0px';
    pop.style.bottom = Math.round(60 + ph + 8) + 'px';
    pop.style.top = 'auto';
    clampIn(pop);
  }

  function start() {
    build();
    /* القيمة المحفوظة تتطبّق فورًا — قبل ما المستخدم يشوف الصورة */
    try { applySaved(); hideDups(); } catch (e) { }
    setTimeout(function () { try { applySaved(); } catch (e) { } }, 250);
    setTimeout(function () { try { applySaved(); } catch (e) { } }, 1000);
    /* الشريحة والبكرة المشتركة في البار لازم يعرفوا القيمة الحالية */
    try { syncChip(getZ()); } catch (e) { }
    setInterval(function () {
      try {
        applySaved();
        hideDups();
        syncChip(getZ());
        if (pop && popKind === 'zoom') {
          var w = pop.querySelector('.kt-whl');
          var shown = w ? +w.getAttribute('aria-valuenow') : NaN;
          if (isFinite(shown) && Math.abs(shown - getZ()) > 0.5) wheelSet(w, getZ());
        }
      } catch (e) { }
    }, 800);
    /* الستارة بتتبني بعد كل رسم للصفحة (التطبيق بيعيد رسم الأقسام) — الفاب نفسه ثابت */
    setInterval(function () { if (!document.querySelector('.kt-fab')) { fab = null; build(); } }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.kt-fab', PANEL = '.kt-orbs';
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
