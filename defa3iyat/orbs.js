/* ===== الدفاعيات — «المزيد» أزرار دائرية (٢٧ ديسمبر ٢٠٢٦) =====
   قرار أبونا (أ): الستارة ٤ دواير — حجم الخط · الوضع · صوت الورق · أضف ملاحظة.
   الاتنين الأخيرين بيظهروا في صفحة المقال بس (لو الكنترول مش موجود، الدايرة بتتشال — مش بتتعطّل).
   كروت الرئيسية (بحث · الآيات · عن التطبيق) فهرس تنقّل، مش كنترول — فبتفضل مكانها.
   كل دايرة بتضغط الكنترول الحقيقي اللي في الصفحة — مفيش منطق مكرّر ومفيش لمس لأي نص.
   بكرة حجم الخط ٣ صفوف × ٤٤px وبتطبّق من نفس دالة التطبيق (__bawApply) زي بكرة الشريط بالظبط. */
(function () {
  'use strict';
  if (window.__dfmLoaded) return;
  window.__dfmLoaded = 1;

  var FS_MIN = 50, FS_MAX = 200, ROW = 44, VER = 'dfm-1';

  /* ---------- أدوات ---------- */
  function fsShown() {
    /* ٢٧ ديسمبر ٢٠٢٦: --fs نسبة مئوية حقيقية (النص = 22px × fs/100).
       الإصدار الأول كان بيضرب في ١.٤ فالعجلة كانت بتفتح على ١٤٠٪ وهي على ١٠٠٪. */
    var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs'));
    if (!isFinite(v) || !v) v = 100;
    return Math.max(FS_MIN, Math.min(FS_MAX, Math.round(v)));
  }
  /* التطبيق: __bawApply بياخد القيمة في سلم البكرة الأصلية (×١.٤) وبيرجّعها /١.٤،
     فبنبعتله v*1.4 عشان --fs يطلع v بالظبط — ونفس الدالة بتحفظ الإعداد. */
  function fsApply(v) {
    if (window.__bawApply) { window.__bawApply('fs', v * 1.4); return; }
    document.documentElement.style.setProperty('--fs', v + '%');
    document.documentElement.style.setProperty('--fsn', String(v));
  }
  function src(sel) { return document.querySelector(sel); }
  function hide(el) { if (el && el.style.display !== 'none') el.style.setProperty('display', 'none', 'important'); }

  /* ---------- إخفاء الكنترولات اللي اتنقلت (الدايركت دوبلكيت) ---------- */
  function dedupe() {
    hide(src('#v7z'));              /* A+ / A− العايمين في صفحة المقال (الحاوية اسمها #v7z) */
    hide(src('#v7zin'));
    hide(src('button.ib'));         /* صوت الورق */
    hide(src('#noteAdd'));          /* أضف ملاحظة */
    var cells = document.querySelectorAll('.cu-cell');
    for (var i = 0; i < cells.length; i++) {
      if (cells[i].querySelector('.bargrid-whl') || cells[i].querySelector('.tbtn.df-tb')) hide(cells[i]);
    }
  }

  /* ---------- CSS ---------- */
  function css() {
    var s = document.getElementById('dfm-css');
    if (s && s.getAttribute('data-v') === VER) return;
    if (!s) { s = document.createElement('style'); s.id = 'dfm-css'; (document.head || document.documentElement).appendChild(s); }
    s.textContent = [
      '.dfm-fab{position:fixed;z-index:60;bottom:calc(160px + env(safe-area-inset-bottom,0px));inset-inline-end:12px;display:flex;flex-direction:column;align-items:flex-end;gap:9px}',
      '.dfm-orbs{display:flex;flex-direction:row;align-items:flex-start;gap:10px;padding:9px 10px;border-radius:20px;background:#fffdf8;border:1px solid var(--gold,#C9A356);box-shadow:0 10px 24px -12px rgba(74,50,24,.45)}',
      '.dfm-orbs[hidden]{display:none!important}',
      'html[data-theme=night] .dfm-orbs{background:#241d17}',
      '.dfm-c{display:flex;flex-direction:column;align-items:center;gap:3px;padding:0;margin:0;min-width:44px;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.dfm-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:#672035;background:#fffdf8;border:1.5px solid var(--gold,#C9A356)}',
      'html[data-theme=night] .dfm-orb{color:#f2e8d4;background:#241d17;border-color:#C9A356}',
      '.dfm-c:active .dfm-orb{transform:scale(.94)}',
      '.dfm-lb{font-size:10px;font-weight:700;line-height:1;color:#672035;white-space:nowrap}',
      'html[data-theme=night] .dfm-lb{color:#f2e8d4}',
      '.dfm-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:22px;line-height:1;color:#f7efe1;background:#672035;border:1.5px solid #C9A356;box-shadow:0 8px 20px -8px rgba(0,0,0,.55)}',
      '.dfm-fab.open .dfm-f{transform:rotate(45deg)}',
      '.dfm-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:rgba(24,15,8,.42);-webkit-tap-highlight-color:transparent;z-index:59}',
      '.dfm-scrim[hidden]{display:none!important}',
      /* نافذة بكرة حجم الخط: ٣ صفوف × ٤٤px */
      '.dfm-pop{position:fixed;z-index:80;width:96px;padding:6px 0;border-radius:18px;background:#fffdf8;border:1px solid var(--gold,#C9A356);box-shadow:0 12px 28px -10px rgba(0,0,0,.45);overflow:hidden}',
      'html[data-theme=night] .dfm-pop{background:#241d17}',
      '.dfm-whl{height:' + (ROW * 3) + 'px;overflow-y:auto;overflow-x:hidden;scroll-snap-type:y mandatory;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
      '.dfm-whl::-webkit-scrollbar{display:none}',
      '.dfm-whl-in{padding:' + ROW + 'px 0}',
      '.dfm-whl-in > span{display:block;height:' + ROW + 'px;line-height:' + ROW + 'px;text-align:center;scroll-snap-align:center;font-family:inherit;font-size:16px;font-weight:700;color:#8a7a63;opacity:.55}',
      '.dfm-whl-in > span.on{color:#672035;opacity:1;font-size:19px}',
      'html[data-theme=night] .dfm-whl-in > span{color:#b3a693}',
      'html[data-theme=night] .dfm-whl-in > span.on{color:#f2e8d4}',
      '@media (max-width:360px){.dfm-orbs{gap:7px;padding:8px 8px}.dfm-lb{font-size:9px}}'
    ].join('');
    s.setAttribute('data-v', VER);
  }

  /* ---------- الدواير ---------- */
  var CMDS = [
    { k: 'fs', lb: 'حجم الخط', ic: 'أ' },
    { k: 'night', lb: 'الوضع', ic: '☾' },
    { k: 'snd', lb: 'صوت الورق', ic: '🔈', need: 'button.ib' },
    { k: 'note', lb: 'أضف ملاحظة', ic: '✎', need: '#noteAdd' }
  ];

  var fab, orbs, scrim, pop = null;

  function build() {
    if (fab && fab.isConnected) return;
    css();
    scrim = document.createElement('button');
    scrim.className = 'dfm-scrim'; scrim.hidden = true; scrim.setAttribute('aria-label', 'إغلاق');
    scrim.addEventListener('click', close);

    fab = document.createElement('div');
    fab.className = 'dfm-fab';
    orbs = document.createElement('div');
    orbs.className = 'dfm-orbs';
    orbs.hidden = true;

    var f = document.createElement('button');
    f.className = 'dfm-f';
    f.setAttribute('aria-label', 'المزيد');
    f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/></svg>';
    f.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (orbs.hidden) open(); else close();
    });

    fab.appendChild(orbs);
    fab.appendChild(f);
    document.body.appendChild(scrim);
    document.body.appendChild(fab);
    render();
  }

  function render() {
    if (!orbs) return;
    var wasHidden = orbs.hidden;
    orbs.innerHTML = '';
    CMDS.forEach(function (c) {
      if (c.need && !src(c.need)) return;          /* مش موجود في الصفحة دي → مش بيظهر */
      var b = document.createElement('button');
      b.className = 'dfm-c';
      b.setAttribute('aria-label', c.lb);
      b.innerHTML = '<span class="dfm-orb">' + c.ic + '</span><span class="dfm-lb">' + c.lb + '</span>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); run(c.k, b); });
      orbs.appendChild(b);
    });
    orbs.hidden = wasHidden;
  }

  function run(k, btn) {
    if (k === 'fs') { togglePop(btn); return; }
    closePop();
    if (k === 'night') { var t = src('.tbtn.df-tb'); if (t) t.click(); }
    else if (k === 'snd') { var s = src('button.ib'); if (s) s.click(); }
    else if (k === 'note') { var n = src('#noteAdd'); if (n) n.click(); }
    setTimeout(function () { dedupe(); render(); }, 60);
  }

  /* ---------- بكرة حجم الخط ---------- */
  function togglePop(btn) {
    if (pop) { closePop(); return; }
    var v = fsShown();
    pop = document.createElement('div');
    pop.className = 'dfm-pop';
    var h = '';
    for (var i = FS_MIN; i <= FS_MAX; i++) h += '<span data-v="' + i + '">' + i + '%</span>';
    pop.innerHTML = '<div class="dfm-whl" tabindex="0" role="spinbutton" aria-label="حجم الخط" aria-valuemin="' + FS_MIN + '" aria-valuemax="' + FS_MAX + '" aria-valuenow="' + v + '"><div class="dfm-whl-in">' + h + '</div></div>';
    document.body.appendChild(pop);

    var w = pop.querySelector('.dfm-whl');
    var rows = w.querySelectorAll('.dfm-whl-in > span');
    function paint(val) {
      for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('on', i === (val - FS_MIN));
    }
    paint(v);
    w.scrollTop = (v - FS_MIN) * ROW;

    var tmr = null, last = v;
    function commit(val) {
      if (val === last) { paint(val); return; }
      last = val;
      w.setAttribute('aria-valuenow', String(val));
      paint(val);
      fsApply(val);
    }
    w.addEventListener('scroll', function () {
      if (tmr) clearTimeout(tmr);
      tmr = setTimeout(function () {
        var idx = Math.round(w.scrollTop / ROW);
        commit(Math.max(FS_MIN, Math.min(FS_MAX, FS_MIN + idx)));
      }, 110);
    }, { passive: true });

    /* ٢٧ ديسمبر ٢٠٢٦: اللمس على الصف يطبّق فعلًا — الأول كان مستني سكرول، فدوسة ١٢٠٪ ما كانتش بتعمل حاجة. */
    for (var ri = 0; ri < rows.length; ri++) {
      rows[ri].addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var val = parseInt(this.getAttribute('data-v'), 10);
        if (!isFinite(val)) return;
        if (tmr) { clearTimeout(tmr); tmr = null; }
        var want = (val - FS_MIN) * ROW;
        if (Math.abs(w.scrollTop - want) > 1) w.scrollTop = want;
        commit(val);
      });
    }

    /* فوق الدايرة، ولو مفيش مكان تحتها */
    /* ٢٧ ديسمبر ٢٠٢٦: تثبيت العجلة جوه الشاشة — قياس الأول، وبعدين clamp على الحدود الأربعة، وجنب الزرار */
    ['top:0px','left:0px','right:auto','bottom:auto','inset-inline-start:auto','inset-inline-end:auto','transform:none','visibility:hidden'].forEach(function (d) {
      var i = d.indexOf(':');
      pop.style.setProperty(d.slice(0, i), d.slice(i + 1), 'important');
    });
    var pr = pop.getBoundingClientRect();
    var br = btn.getBoundingClientRect();
    var W = pr.width, H = pr.height, GAP = 10, M = 8;
    var left = br.left + br.width / 2 - W / 2;
    left = Math.max(M, Math.min(innerWidth - W - M, left));
    var top = br.top - H - GAP;                    /* فوق الزرار */
    if (top < M) top = br.bottom + GAP;            /* مفيش مكان فوق → تحت */
    if (top + H > innerHeight - M) top = Math.max(M, innerHeight - H - M);
    pop.style.setProperty('top', Math.round(top) + 'px', 'important');
    pop.style.setProperty('left', Math.round(left) + 'px', 'important');
    pop.style.removeProperty('visibility');
  }
  function closePop() { if (pop && pop.parentNode) pop.parentNode.removeChild(pop); pop = null; }

  function open() { orbs.hidden = false; scrim.hidden = false; fab.classList.add('open'); var f = fab.querySelector('.dfm-f'); if (f) f.setAttribute('aria-expanded', 'true'); render(); }
  function close() { orbs.hidden = true; scrim.hidden = true; fab.classList.remove('open'); var f = fab.querySelector('.dfm-f'); if (f) f.setAttribute('aria-expanded', 'false'); closePop(); }

  /* ---------- تشغيل + متابعة إعادة رسم الصفحة ---------- */
  function boot() {
    build();
    dedupe();
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* أي إعادة رسم للشريط أو الصفحة → نأكّد الإخفاء فورًا (مش نستنى الـinterval) */
  try {
    var mo = new MutationObserver(function () { dedupe(); });
    mo.observe(document.body, { childList: true, subtree: true });
  } catch (e) { }

  var n = 0;
  setInterval(function () {
    n++;
    build();
    dedupe();
    if (orbs && !orbs.hidden) render();
    if (n > 120) { /* أول دقيقتين بس بمراقبة كثيفة */ }
  }, 800);

  window.addEventListener('hashchange', function () { setTimeout(function () { dedupe(); render(); }, 250); });
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.dfm-fab', PANEL = '.dfm-orbs';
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
