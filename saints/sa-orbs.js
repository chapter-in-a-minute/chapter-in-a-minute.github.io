
/* ══════════════════════════════════════════════════════════════════════════════
   ٢٧ ديسمبر ٢٠٢٦ (توجيه أبونا): زر «المزيد» العائم + ستارة الدواير صف واحد
   + بكرة حجم الخط جوّه الستارة (خطوة ٥٪) — نفس شكل تأملات والخولاجي وكبسولات.
   القاعدة: كل وظيفة ليها مدخل واحد. الوضع وحجم الخط و«لفوق» انتقلوا للدايرة،
   فاتشالوا من مكانهم القديم (بار التطبيق + الزر العائم ↑). مفيش أي لمس للنصوص.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  if (window.__saOrbs) return;
  window.__saOrbs = 1;

  var PSTEP = 5, PMIN = 50, PMAX = 200;   /* --z في التطبيق من ٠٫٥ لـ٢٫٠ */
  var LS = {
    get: function (k, f) { try { var v = localStorage.getItem(k); return v == null ? f : v; } catch (e) { return f; } },
    set: function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }
  };
  var SVG = function (d) {
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var IC = {
    fs: '<path d="M4 19 9.5 5h1.6L16.6 19"/><path d="M6.3 14.4h8"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/>',
    up: '<path d="M12 19V5"/><path d="M5.5 11.5 12 5l6.5 6.5"/>'
  };

  /* ── القيمة ── */
  function getP() {
    var z = parseFloat(LS.get('saints-z', '1'));
    if (!isFinite(z) || !z) z = 1;
    var p = Math.round(z * 100);
    return Math.max(PMIN, Math.min(PMAX, p));
  }
  function applyP(p) {
    p = Math.max(PMIN, Math.min(PMAX, Math.round(p)));
    var z = +(p / 100).toFixed(2);
    LS.set('saints-z', z);
    LS.set('saints-z-user', '1');
    document.documentElement.style.setProperty('--z', String(z));
    paintPop();
    return p;
  }
  function setP(p) { applyP(p); }

  /* ── البكرة ── */
  function num(v) { return String(Math.round(v)); }
  function idxOf(v) {
    var i = Math.round((Number(v) - PMIN) / PSTEP);
    return Math.max(0, Math.min(Math.round((PMAX - PMIN) / PSTEP), isFinite(i) ? i : 0));
  }
  function at(i) { return PMIN + i * PSTEP; }
  function wheelHTML(val) {
    var h = '';
    for (var i = 0; at(i) <= PMAX; i++) h += '<span data-v="' + at(i) + '">' + num(at(i)) + '%</span>';
    return '<div class="sa-whl" data-whl="fs" role="spinbutton" tabindex="0"' +
      ' aria-valuemin="' + PMIN + '" aria-valuemax="' + PMAX + '" aria-valuenow="' + at(idxOf(val)) + '"' +
      ' aria-label="حجم الخط" style="visibility:hidden">' +
      '<div class="sa-whl-in">' + h + '</div></div>';
  }
  function wheelSet(w, val) {
    if (!w || !w.isConnected) return;
    var rows = w.querySelectorAll('.sa-whl-in > span');
    var n = Number(val);
    if (!rows.length || !isFinite(n)) return;
    var i = idxOf(n);
    w.__i = i;
    w.setAttribute('aria-valuenow', String(at(i)));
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
    var rows = function () { return w.querySelectorAll('.sa-whl-in > span'); };
    var rowH = function () { var a = rows(); return a.length ? a[0].offsetHeight : 0; };
    var startSt = null, startIdx = -1, lastSt = null, lastUser = null, tmr = null;
    w.__userTs = -1e9;
    ['pointerdown', 'touchstart', 'mousedown', 'wheel', 'keydown'].forEach(function (ev) {
      try {
        w.addEventListener(ev, function () {
          w.__userTs = performance.now();
          startSt = w.scrollTop;
          startIdx = (w.__i != null) ? w.__i : idxOf(w.getAttribute('aria-valuenow'));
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
        var v = at(i);
        wheelSet(w, v);
        onChange('fs', v);
      }, 110);
    }, { passive: true });
    wheelSet(w, w.getAttribute('aria-valuenow'));
    requestAnimationFrame(function () { wheelSet(w, w.getAttribute('aria-valuenow')); });
    setTimeout(function () { wheelSet(w, w.getAttribute('aria-valuenow')); }, 250);
  }

  /* ── CSS ── */
  function ensureCSS() {
    var s = document.getElementById('sa-orbs-css');
    if (s && s.getAttribute('data-v') === '3') return;
    if (!s) { s = document.createElement('style'); s.id = 'sa-orbs-css'; (document.head || document.documentElement).appendChild(s); }
    var CARD = 'var(--card,#FFFDF7)', GOLD = 'var(--gold,#C8A24A)', ACC = 'var(--ink,#241C1A)', BG = 'var(--bg,#FFFDF7)';
    s.textContent = [
      '.sa-fab{position:fixed;z-index:60;left:12px;bottom:calc(160px + env(safe-area-inset-bottom,0px));width:52px;height:52px}',
      '.sa-fab[hidden]{display:none!important}',
      '.sa-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-family:inherit;font-size:23px;line-height:1;color:#f7efe1;background:#6E1A24;border:1px solid var(--gold,#C8A24A);box-shadow:0 12px 26px -14px rgba(110,26,36,.6),0 2px 6px rgba(110,26,36,.07);transition:transform .22s ease;-webkit-tap-highlight-color:transparent}',
      '.sa-fab.open .sa-f{transform:rotate(45deg)}',
      '.sa-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:transparent;-webkit-tap-highlight-color:transparent}',
      '.sa-scrim[hidden]{display:none!important}',
      '.sa-orbs{position:absolute;left:0;bottom:60px;display:grid;grid-auto-flow:column;grid-template-rows:auto;gap:9px 11px;padding:9px 9px 14px;border-radius:20px;background:' + CARD + ';border:1px solid ' + GOLD + ';box-shadow:0 14px 34px -18px rgba(110,26,36,.5);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}',
      '.sa-orbs[hidden]{display:none!important}',
      '.sa-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;margin:0;width:auto;min-width:0;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.sa-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:' + ACC + ';background:' + BG + ';border:1px solid ' + GOLD + ';box-shadow:0 6px 14px -12px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent}',
      '.sa-orb svg{width:21px;height:21px;display:block}',
      '.sa-c:active .sa-orb{transform:scale(.94)}',
      '.sa-lb{font-size:10px;font-weight:700;line-height:1.45;color:' + ACC + ';white-space:nowrap;max-width:100%;overflow:visible;text-shadow:0 0 3px ' + CARD + ',0 0 4px ' + CARD + '}',
      '.sa-pop{position:absolute;left:0;bottom:148px;z-index:5;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:7px 8px;min-width:120px;border-radius:18px;background:' + CARD + ';border:1px solid rgba(200,162,74,.62);box-shadow:0 12px 28px -16px rgba(110,26,36,.65)}',
      '.sa-whl{width:80px;min-width:80px;max-width:80px;height:132px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;border:0;background:transparent;box-shadow:none;color:' + ACC + ';border-radius:14px}',
      '.sa-whl::-webkit-scrollbar{display:none}',
      '.sa-whl .sa-whl-in{display:block;padding:44px 0}',
      '.sa-whl .sa-whl-in > span{display:flex;align-items:center;justify-content:center;height:44px;line-height:44px;font-size:13.5px;font-weight:700;color:inherit;opacity:.6;transition:opacity .12s ease,transform .12s ease}',
      '.sa-whl .sa-whl-in > span.on{opacity:1;transform:scale(1.12)}',
      '@media (max-height:430px){.sa-lb{display:none}.sa-orbs{gap:7px 9px;padding:7px 7px}}',
      '@media (max-width:380px){.sa-orbs{gap:8px 9px;padding:7px 7px 12px}.sa-orb{width:40px;height:40px}.sa-orb svg{width:19px;height:19px}.sa-lb{font-size:9px}}',
      '.sa-empty{display:none!important}'
    ].join('');
    s.setAttribute('data-v', '3');
  }

  /* ── الواجهة ── */
  var fab, scrim, panel, pop, popKind = null;
  function cell(k, lb, ic) {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'sa-c'; c.setAttribute('data-sa', k);
    c.innerHTML = '<span class="sa-orb">' + SVG(ic) + '</span><span class="sa-lb" aria-hidden="true">' + lb + '</span>';
    c.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (k === 'fs') { togglePop(k, c); return; }
      closeAll();
      if (k === 'night') { var th = document.getElementById('saintsMode'); if (th) th.click(); }
      else if (k === 'up') { var tp = document.getElementById('v7top'); if (tp) tp.click(); else window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    return c;
  }
  function build() {
    ensureCSS();
    if (fab) return;
    fab = document.createElement('div');
    fab.className = 'sa-fab';
    scrim = document.createElement('button');
    scrim.className = 'sa-scrim'; scrim.type = 'button'; scrim.hidden = true; scrim.setAttribute('aria-label', 'إغلاق');
    panel = document.createElement('div');
    panel.className = 'sa-orbs'; panel.hidden = true;
    var f = document.createElement('button');
    f.className = 'sa-f'; f.type = 'button'; f.setAttribute('aria-label', 'المزيد'); f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '···';
    f.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); toggle(); });
    panel.appendChild(cell('night', 'الوضع', IC.moon));
    panel.appendChild(cell('fs', 'حجم الخط', IC.fs));
    panel.appendChild(cell('up', 'لفوق', IC.up));
    fab.appendChild(panel);
    fab.appendChild(f);
    document.body.appendChild(scrim);
    document.body.appendChild(fab);
    scrim.addEventListener('click', function (ev) { ev.preventDefault(); closeAll(); });
    window.addEventListener('resize', place, { passive: true });
    place();
    setTimeout(place, 400); setTimeout(place, 1200);
  }
  function place() {
    if (!fab) return;
    fitLabels();
  }
  function fitLabels() {
    var cells = panel ? panel.querySelectorAll('.sa-c') : [];
    for (var i = 0; i < cells.length; i++) {
      var orb = cells[i].querySelector('.sa-orb');
      var lb = cells[i].querySelector('.sa-lb');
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
    var f = fab.querySelector('.sa-f');
    if (f) f.setAttribute('aria-expanded', 'true');
    place();
  }
  function closeAll() {
    if (!fab) return;
    closePop();
    panel.hidden = true; scrim.hidden = true;
    fab.classList.remove('open');
    var f = fab.querySelector('.sa-f');
    if (f) f.setAttribute('aria-expanded', 'false');
  }
  function togglePop(kind, cellEl) {
    if (pop && popKind === kind) { closePop(); return; }
    closePop();
    popKind = kind;
    pop = document.createElement('div');
    pop.className = 'sa-pop';
    pop.setAttribute('data-kind', kind);
    pop.innerHTML = '<div class="sa-whl-host"></div>';
    fab.appendChild(pop);
    paintPop();
    placePop();
  }
  function closePop() {
    if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
    pop = null; popKind = null;
  }
  function paintPop() {
    if (!pop) return;
    var box = pop.querySelector('.sa-whl-host');
    if (!box) return;
    var val = getP();
    var w0 = box.querySelector('.sa-whl');
    if (w0 && w0.getAttribute('data-whl') === 'fs') { wheelSet(w0, val); return; }
    box.innerHTML = wheelHTML(val);
    wheelWire(box.querySelector('.sa-whl'), function (k, v) { setP(v); });
  }
  function placePop() {
    if (!pop) return;
    var ph = panel ? panel.offsetHeight : 77;
    pop.style.left = '0px';
    pop.style.bottom = Math.round(60 + ph + 8) + 'px';
    pop.style.top = 'auto';
  }

  /* البار بعد شيل الوضع وحجم الخط: الستارة بتحقن ستايلاتها inline !important،
     فالتوسيط لازم يكون inline !important برضه (stylesheet ما بيغلبش inline). */
  function layoutBar() {
    var row = document.querySelector('.cu-row[data-cu-row]');
    if (!row) return;
    var want = { 'justify-content': 'center' };
    for (var k in want) if (row.style.getPropertyValue(k) !== want[k]) row.style.setProperty(k, want[k], 'important');
    var bc = row.querySelector('.cu-cell[data-cu-cell="back"]');
    if (bc) {
      var B = { position: 'absolute', right: '8px', top: '0', bottom: '0', height: '100%' };
      for (var b in B) if (bc.style.getPropertyValue(b) !== B[b]) bc.style.setProperty(b, B[b], 'important');
    }
    var tc = row.querySelector('.cu-cell[data-cu-cell="title"]');
    if (tc) {
      var T = { flex: '0 1 auto', width: 'auto', 'max-width': 'calc(100% - 132px)' };
      for (var t in T) if (tc.style.getPropertyValue(t) !== T[t]) tc.style.setProperty(t, T[t], 'important');
      var tn = tc.querySelector('[data-cu-role="title"]');
      if (tn) {
        var N = { flex: '0 1 auto', width: 'auto', 'max-width': '100%' };
        for (var n in N) if (tn.style.getPropertyValue(n) !== N[n]) tn.style.setProperty(n, N[n], 'important');
      }
    }
  }

  /* إلغاء التكرار: النسخة القديمة تخرج من البار ومعاها خانتها (الستارة بتحقن
     ستايلاتها inline !important وبتعيدها كل مرة، فالإخفاء بالستايل ما بيثبتش)،
     والـnode بيفضل عايش في حاوية مخفية عشان دوال التطبيق تفضل شغالة. */
  var HOLD = null, moT = null;
  function holder() {
    if (HOLD && HOLD.isConnected) return HOLD;
    HOLD = document.getElementById('sa-hold');
    if (!HOLD) {
      HOLD = document.createElement('div');
      HOLD.id = 'sa-hold';
      HOLD.setAttribute('aria-hidden', 'true');
      document.body.appendChild(HOLD);
    }
    HOLD.style.setProperty('display', 'none', 'important');
    return HOLD;
  }
  function park(el) {
    if (!el) return;
    var box = holder();
    if (box.contains(el)) return;
    var cell = el.closest ? el.closest('.cu-cell') : null;
    var target = (cell && cell.parentNode && !box.contains(cell)) ? cell : el;
    box.appendChild(target);
  }
  function layoutBar() {
    var row = document.querySelector('.cu-row[data-cu-row]');
    if (!row) return;
    if (row.style.getPropertyValue('justify-content') !== 'center') row.style.setProperty('justify-content', 'center', 'important');
    var bc = row.querySelector('.cu-cell[data-cu-cell="back"]');
    if (bc) {
      var B = { position: 'absolute', right: '8px', top: '0', bottom: '0', height: '100%' };
      for (var b in B) if (bc.style.getPropertyValue(b) !== B[b]) bc.style.setProperty(b, B[b], 'important');
    }
    var tc = row.querySelector('.cu-cell[data-cu-cell="title"]');
    if (tc) {
      var T = { flex: '0 1 auto', width: 'auto', 'max-width': 'calc(100% - 132px)' };
      for (var t in T) if (tc.style.getPropertyValue(t) !== T[t]) tc.style.setProperty(t, T[t], 'important');
      var tn = tc.querySelector('[data-cu-role="title"]');
      if (tn) {
        var N = { flex: '0 1 auto', width: 'auto', 'max-width': '100%' };
        for (var n in N) if (tn.style.getPropertyValue(n) !== N[n]) tn.style.setProperty(n, N[n], 'important');
      }
    }
  }
  function hideDups() {
    park(document.getElementById('saintsMode'));
    park(document.getElementById('bawWheelRow'));
    var vt = document.getElementById('v7top');
    if (vt) { vt.style.setProperty('display', 'none', 'important'); park(vt); }
    var cells = document.querySelectorAll('.cu-row > .cu-cell');
    for (var ci = 0; ci < cells.length; ci++) {
      var kids = cells[ci].children, liveKid = 0;
      for (var kj = 0; kj < kids.length; kj++) if (getComputedStyle(kids[kj]).display !== 'none') liveKid++;
      if (!kids.length || liveKid === 0) cells[ci].style.setProperty('display', 'none', 'important');
    }
    layoutBar();
  }
  function watch() {
    try {
      var mo = new MutationObserver(function () {
        clearTimeout(moT);
        moT = setTimeout(function () { try { hideDups(); } catch (e) { } }, 60);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    window.addEventListener('resize', function () { setTimeout(function () { try { hideDups(); } catch (e) { } }, 60); }, { passive: true });
  }

  function start() {
    build();
    /* القيمة المحفوظة تتطبّق قبل أي رسم — نفس عيب الريلود اللي ظهر في كبسولات */
    applyP(getP());
    try { hideDups(); } catch (e) { }
    watch();
    var fast = 0, fi = setInterval(function () { try { hideDups(); } catch (e) { } if (++fast > 20) clearInterval(fi); }, 150);
    setInterval(function () { if (!document.querySelector('.sa-fab')) { fab = null; build(); } try { hideDups(); } catch (e) { } }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.sa-fab', PANEL = '.sa-orbs';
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
    var bv = (b ? b + 10 : 10) + 'px';
    if (f.__fabBv !== bv) { f.__fabBv = bv; f.style.setProperty('bottom', bv, 'important'); }
    if (f.style.getPropertyValue('left') !== '10px') f.style.setProperty('left', '10px', 'important');
    var p = document.querySelector(PANEL);
    if (p && p.__fabPb !== b) { p.__fabPb = b; p.style.setProperty('bottom', (b + 72) + 'px', 'important'); }
  }
  function boot() { place(); setInterval(place, 600); addEventListener('resize', function () { setTimeout(place, 120); }, { passive: true }); addEventListener('scroll', place, { passive: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
