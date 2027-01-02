
/* ══════════════════════════════════════════════════════════════════════════════
   ٢٧ ديسمبر ٢٠٢٦ (توجيه أبونا): زر «المزيد» العائم + ستارة الدواير صف واحد
   + بكرة حجم الخط (خطوة ٥٪) وبكرة التباعد (خطوة ٠٫١) جوّه الستارة.
   القاعدة: كل وظيفة ليها مدخل واحد — الوضع وحجم الخط والتباعد و«لفوق» انتقلوا
   للدايرة، فاتشالوا من مكانهم القديم (بار التطبيق + زر ↑ العائم).
   مفيش أي لمس للنصوص ولا للتابات ولا لزر الرجوع.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  if (window.__ocOrbs) return;
  window.__ocOrbs = 1;

  /* بكرة التطبيق نفسها هي المصدر: بنحرّكها بلمسة+سكرول فالتطبيق يحسب ويطبّق ويحفظ.
     مداها الحقيقي في app.js: حجم الخط ٥٠..٢٠٠، التباعد ٠٫٨+الخطوة×١٠ ومسقوف 1.12..2.1. */
  var SPEC = {
    fs: { min: 50, max: 200, step: 5, suf: '%', lab: 'حجم الخط' },
    lh: { min: 1.0, max: 2.2, step: 0.05, suf: '', lab: 'التباعد' }
  };
  var LS = {
    get: function (k, f) { try { var v = localStorage.getItem(k); return v == null ? f : v; } catch (e) { return f; } },
    set: function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }
  };
  var SVG = function (d) {
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var IC = {
    fs: '<path d="M4 19 9.5 5h1.6L16.6 19"/><path d="M6.3 14.4h8"/>',
    lh: '<path d="M9 5.5h12M9 12h12M9 18.5h12"/><path d="M4 7v10"/><path d="M1.8 9 4 6.8 6.2 9"/><path d="M1.8 15 4 17.2 6.2 15"/>',
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/>',
    up: '<path d="M12 19V5"/><path d="M5.5 11.5 12 5l6.5 6.5"/>',
    /* ٢٨ ديسمبر ٢٠٢٦: أدوات العظة بقت دواير في «المزيد» (توجيه أبونا). */
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15.5 6.5V5.5A1.5 1.5 0 0 0 14 4H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5h1"/>',
    notes: '<path d="M5.2 4.5h13.6v15H5.2z"/><path d="M8.2 9h7.6M8.2 12.5h7.6M8.2 16h4.6"/>',
    sound: '<path d="M4 9.5h3.2L12 5.8v12.4L7.2 14.5H4z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.6a7.6 7.6 0 0 1 0 10.8"/>',
    listen: '<path d="M4.5 14.2v-2a7.5 7.5 0 0 1 15 0v2"/><path d="M4.5 14.2h2.3v5.2H6.2a1.7 1.7 0 0 1-1.7-1.7z"/><path d="M19.5 14.2h-2.3v5.2h.6a1.7 1.7 0 0 0 1.7-1.7z"/>',
    star: '<path d="M12 3.9l2.55 5.17 5.7.83-4.13 4.02.98 5.68L12 16.92l-5.1 2.68.98-5.68L3.75 9.9l5.7-.83z"/>',
    print: '<path d="M6.5 9V3.8h11V9"/><path d="M6.5 17.5H4.2A1.7 1.7 0 0 1 2.5 15.8v-4.6A1.7 1.7 0 0 1 4.2 9.5h15.6a1.7 1.7 0 0 1 1.7 1.7v4.6a1.7 1.7 0 0 1-1.7 1.7h-2.3"/><path d="M6.5 14h11v6.2h-11z"/>'
  };

  /* ── قراءة القيمة الحقيقية من التطبيق ── */
  function getV(kind) {
    if (kind === 'lh') {
      var v = parseFloat(LS.get('occ-lhr.v1', '1.45'));
      if (!isFinite(v)) v = 1.45;
      v = Math.round(v * 100) / 100;
      return Math.max(SPEC.lh.min, Math.min(SPEC.lh.max, v));
    }
    var p = parseInt(LS.get('occ-fsr.v2', '100'), 10);
    if (!isFinite(p)) p = 100;
    return Math.max(SPEC.fs.min, Math.min(SPEC.fs.max, p));
  }
  function appWheel(kind) {
    var all = document.querySelectorAll('.whl[data-whl="' + kind + '"]');
    return all.length ? all[0] : null;
  }
  /* تحريك بكرة التطبيق: لمسة (بتفتح نافذة ٢ ثانية في wheel.js) + سكرول + حدث scroll.
     التطبيق هو اللي بيحسب ويحفظ — إحنا مش بنكتب أي قيمة بنفسنا. */
  function drive(kind, v) {
    var w = appWheel(kind);
    if (!w) return false;
    var rows = w.querySelectorAll('.whl-in > span');
    if (!rows.length) return false;
    var h = rows[0].offsetHeight;
    if (!h) return false;
    var idx = (kind === 'lh') ? Math.round((v - 1.0) / 0.05) : Math.round((v - 50) / 1);
    idx = Math.max(0, Math.min(rows.length - 1, idx));
    try { w.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }
    catch (e) { try { w.dispatchEvent(new Event('pointerdown', { bubbles: true })); } catch (e2) { } }
    w.scrollTop = idx * h;
    try { w.dispatchEvent(new Event('scroll')); } catch (e) { }
    return true;
  }
  /* التطبيق بيرفض أي سكرول جاي في أول ٦٠٠–٧٠٠ مللي بعد أي إعادة رسم (حماية من
     تحريكه هو للبكرة)، وأي فتح للستارة بيعمل mutation بيفعّل الحماية دي. فبنعيد
     المحاولة لحد ما القيمة المحفوظة فعلاً تساوي المطلوب، وبعدها نرسم الرقم. */
  var pending = {};
  function setV(kind, v) {
    pending[kind] = v;
    attempt(kind, 0);
  }
  function attempt(kind, n) {
    var want = pending[kind];
    if (want == null) return;
    drive(kind, want);
    setTimeout(function () {
      if (pending[kind] !== want) return;
      var got = getV(kind);
      if (Math.abs(got - want) <= 1e-9) { pending[kind] = null; paintPop(); return; }
      if (n >= 10) { pending[kind] = null; paintPop(); return; }
      attempt(kind, n + 1);
    }, 400);
  }

  /* ── بكرة الستارة ── */
  function num(kind, v) { return kind === 'lh' ? (Math.round(v * 100) / 100).toFixed(2) : String(Math.round(v)) + '%'; }
  function idxOf(kind, v) {
    var sp = SPEC[kind];
    var i = Math.round((Number(v) - sp.min) / sp.step);
    return Math.max(0, Math.min(Math.round((sp.max - sp.min) / sp.step), isFinite(i) ? i : 0));
  }
  function at(kind, i) { return kind === 'lh' ? Math.round((SPEC.lh.min + i * SPEC.lh.step) * 100) / 100 : SPEC.fs.min + i * SPEC.fs.step; }
  function wheelHTML(kind, val) {
    var sp = SPEC[kind], h = '';
    for (var i = 0; at(kind, i) <= sp.max + 1e-9; i++) h += '<span data-v="' + at(kind, i) + '">' + num(kind, at(kind, i)) + '</span>';
    return '<div class="oc-whl" data-whl="' + kind + '" role="spinbutton" tabindex="0"' +
      ' aria-valuemin="' + sp.min + '" aria-valuemax="' + sp.max + '" aria-valuenow="' + at(kind, idxOf(kind, val)) + '"' +
      ' aria-label="' + sp.lab + '" style="visibility:hidden"><div class="oc-whl-in">' + h + '</div></div>';
  }
  function wheelSet(w, val) {
    if (!w || !w.isConnected) return;
    var kind = w.getAttribute('data-whl'), rows = w.querySelectorAll('.oc-whl-in > span');
    var n = Number(val);
    if (!rows.length || !isFinite(n)) return;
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
    var rows = function () { return w.querySelectorAll('.oc-whl-in > span'); };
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
    /* ٢٧ ديسمبر ٢٠٢٦ (أبونا: «كل ضغطة على صف بتقفل العجلة من غير ما تغيّر القيمة»)
       اللمسة على صف = تحدد القيمة وتطبّقها وتقفل النافذة. السكرول فضل زي ما هو. */
    w.addEventListener('click', function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('.oc-whl-in > span') : null;
      if (!el || !w.contains(el)) return;
      var v = Number(el.getAttribute('data-v'));
      if (!isFinite(v)) return;
      ev.preventDefault(); ev.stopPropagation();
      wheelSet(w, v);
      if (typeof onChange === 'function') onChange(kind, v);
      closePop();
    });
    wheelSet(w, w.getAttribute('aria-valuenow'));
    requestAnimationFrame(function () { wheelSet(w, w.getAttribute('aria-valuenow')); });
    setTimeout(function () { wheelSet(w, w.getAttribute('aria-valuenow')); }, 250);
  }

  /* ── CSS ── */
  function ensureCSS() {
    var s = document.getElementById('oc-orbs-css');
    if (s && s.getAttribute('data-v') === '7') return;
    if (!s) { s = document.createElement('style'); s.id = 'oc-orbs-css'; (document.head || document.documentElement).appendChild(s); }
    var CARD = 'var(--card,#fffdf7)', GOLD = 'var(--gold,#b08d3f)', ACC = 'var(--ink,#2b2118)', BG = 'var(--bg,#f5efe3)';
    s.textContent = [
      '.oc-fab{position:fixed;z-index:60;left:12px;bottom:calc(160px + env(safe-area-inset-bottom,0px));width:52px;height:52px}',
      '.oc-fab[hidden]{display:none!important}',
      '.oc-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-family:inherit;font-size:23px;line-height:1;color:#f7efe1;background:#6E1A24;border:1px solid var(--gold,#b08d3f);box-shadow:0 12px 26px -14px rgba(0,0,0,.45),0 2px 6px rgba(0,0,0,.08);transition:transform .22s ease;-webkit-tap-highlight-color:transparent}',
      '.oc-fab.open .oc-f{transform:rotate(45deg)}',
      '.oc-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:transparent;-webkit-tap-highlight-color:transparent}',
      '.oc-scrim[hidden]{display:none!important}',
      /* ٢٨ ديسمبر ٢٠٢٦: الدواير بقت ٩ (أدوات العظة كلها) — الصف بيلفّ لسطرين على الضيق بدل ما يتقصّ */
      '.oc-orbs{position:absolute;left:0;bottom:60px;display:flex;flex-wrap:wrap;justify-content:flex-start;gap:9px 10px;padding:9px 9px 14px;border-radius:20px;background:' + CARD + ';border:1px solid ' + GOLD + ';box-shadow:0 14px 34px -18px rgba(0,0,0,.45);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}',
      '.oc-orbs[hidden]{display:none!important}',
      '.oc-c[hidden]{display:none!important}',
      '.oc-c[data-on="true"] .oc-orb{background:' + ACC + ';color:' + BG + ';border-color:' + ACC + '}',
      '.oc-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;margin:0;width:auto;min-width:0;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.oc-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:' + ACC + ';background:' + BG + ';border:1px solid ' + GOLD + ';box-shadow:0 6px 14px -12px rgba(0,0,0,.35);-webkit-tap-highlight-color:transparent}',
      '.oc-orb svg{width:21px;height:21px;display:block}',
      '.oc-c:active .oc-orb{transform:scale(.94)}',
      '.oc-lb{font-size:10px;font-weight:700;line-height:1.45;color:' + ACC + ';white-space:nowrap;max-width:100%;overflow:visible;text-shadow:0 0 3px ' + CARD + ',0 0 4px ' + CARD + '}',
      '.oc-c[hidden]{display:none!important}',
      '.oc-c[data-off="true"] .oc-orb{opacity:.45}',
      /* نافذة الطباعة */
      '.oc-pp{display:flex;flex-direction:column;gap:8px;align-items:stretch;min-width:128px}',
      '.oc-psz-row{display:flex;gap:8px;justify-content:center}',
      '.oc-psz{flex:1 1 0;min-height:44px;border-radius:14px;border:1px solid ' + GOLD + ';background:' + BG + ';color:' + ACC + ';font-family:inherit;font-size:15px;font-weight:800;cursor:pointer}',
      '.oc-psz[aria-pressed="true"]{background:#6E1A24;color:#fbf3e6;border-color:#6E1A24}',
      '.oc-pgo{min-height:44px;border-radius:14px;border:1px solid ' + GOLD + ';background:#6E1A24;color:#fbf3e6;font-family:inherit;font-size:15px;font-weight:800;cursor:pointer}',
      '.oc-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:80;background:#2b2118;color:#fbf3e6;border-radius:999px;padding:10px 18px;font:700 13px/1.4 "BCX Amiri",system-ui,sans-serif;opacity:1;transition:opacity .35s ease}',
      '.oc-toast.out{opacity:0}',
      '.oc-pop{position:absolute;left:0;bottom:148px;z-index:5;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:7px 8px;min-width:120px;border-radius:18px;background:' + CARD + ';border:1px solid ' + GOLD + ';box-shadow:0 12px 28px -16px rgba(0,0,0,.5)}',
      '.oc-whl{width:80px;min-width:80px;max-width:80px;height:132px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;border:0;background:transparent;box-shadow:none;color:' + ACC + ';border-radius:14px}',
      '.oc-whl::-webkit-scrollbar{display:none}',
      '.oc-whl .oc-whl-in{display:block;padding:44px 0}',
      '.oc-whl .oc-whl-in > span{display:flex;align-items:center;justify-content:center;height:44px;line-height:44px;font-size:13.5px;font-weight:700;color:inherit;opacity:.6;transition:opacity .12s ease,transform .12s ease}',
      '.oc-whl .oc-whl-in > span.on{opacity:1;transform:scale(1.12)}',
      '@media (max-height:430px){.oc-lb{display:none}.oc-orbs{gap:7px 9px;padding:7px 7px}}',
      '@media (max-width:380px){.oc-orbs{gap:8px 8px;padding:7px 7px 12px}}',
      '.oc-empty{display:none!important}',
      /* الحاوية اللي بتشيل الكنترولات القديمة: مخفية بالعين بس ليها تخطيط،
         لأن بكرة التطبيق بتحسب ارتفاع صفوفها من offsetHeight. */
      '#oc-hold{position:fixed!important;left:-10000px!important;top:0!important;width:160px!important;height:140px!important;opacity:0!important;pointer-events:none!important;overflow:hidden!important;z-index:-1!important;display:block!important}'
    ].join('');
    s.setAttribute('data-v', '7');
  }

  /* ── الواجهة ── */
  var fab, scrim, panel, pop, popKind = null;
  function cell(k, lb, ic) {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'oc-c'; c.setAttribute('data-oc', k);
    c.innerHTML = '<span class="oc-orb">' + SVG(ic) + '</span><span class="oc-lb" aria-hidden="true">' + lb + '</span>';
    c.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (k === 'fs' || k === 'lh' || k === 'print') { togglePop(k, c); return; }
      closeAll();
      if (k === 'night') { var th = document.getElementById('tb'); if (th) th.click(); }
      else if (k === 'up') { var tp = document.getElementById('toTop'); if (tp) tp.click(); else window.scrollTo({ top: 0, behavior: 'smooth' }); }
      /* أدوات العظة: بندوس على الأداة الأصلية نفسها — نفس الكود ونفس التخزين،
         مفيش نسخة تانية من المنطق هنا. */
      else if (k === 'fav') { var fb = document.querySelector('[data-a="fav"]'); if (fb) fb.click(); else noSermon(); syncTools(); }
      else if (k === 'copy') { var cb = document.querySelector('.tools [data-a="copy"]'); if (cb) cb.click(); else noSermon(); }
      else if (k === 'notes') { var nb = document.querySelector('.tools [data-a="notes"]'); if (nb) nb.click(); else noSermon(); }
      else if (k === 'sound') { var sb = document.querySelector('[data-ch-snd]'); if (sb) sb.click(); else noSermon(); syncTools(); }
      else if (k === 'listen') { var lb = document.querySelector('.tools a.ib[href]'); if (lb) window.open(lb.getAttribute('href'), '_blank', 'noopener'); else noSermon(); }
    });
    return c;
  }
  function build() {
    ensureCSS();
    if (fab) return;
    fab = document.createElement('div');
    fab.className = 'oc-fab';
    scrim = document.createElement('button');
    scrim.className = 'oc-scrim'; scrim.type = 'button'; scrim.hidden = true; scrim.setAttribute('aria-label', 'إغلاق');
    panel = document.createElement('div');
    panel.className = 'oc-orbs'; panel.hidden = true;
    var f = document.createElement('button');
    f.className = 'oc-f'; f.type = 'button'; f.setAttribute('aria-label', 'المزيد'); f.setAttribute('aria-expanded', 'false');
    f.innerHTML = '···';
    f.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); toggle(); });
    panel.appendChild(cell('night', 'الوضع', IC.moon));
    panel.appendChild(cell('fs', 'حجم الخط', IC.fs));
    panel.appendChild(cell('lh', 'التباعد', IC.lh));
    /* أدوات العظة — كلها هنا، ومفيش نسخة تانية منها في الصفحة */
    panel.appendChild(cell('fav', 'المفضلة', IC.star));
    panel.appendChild(cell('copy', 'نسخ', IC.copy));
    panel.appendChild(cell('listen', 'اسمع العظة', IC.listen));
    panel.appendChild(cell('notes', 'الملاحظات', IC.notes));
    panel.appendChild(cell('sound', 'صوت الورق', IC.sound));
    panel.appendChild(cell('print', 'طباعة', IC.print));
    panel.appendChild(cell('up', 'لفوق', IC.up));
    syncTools();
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
    var cells = panel ? panel.querySelectorAll('.oc-c') : [];
    for (var i = 0; i < cells.length; i++) {
      var orb = cells[i].querySelector('.oc-orb');
      var lb = cells[i].querySelector('.oc-lb');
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
    var f = fab.querySelector('.oc-f');
    if (f) f.setAttribute('aria-expanded', 'true');
    place();
  }
  function closeAll() {
    if (!fab) return;
    closePop();
    panel.hidden = true; scrim.hidden = true;
    fab.classList.remove('open');
    var f = fab.querySelector('.oc-f');
    if (f) f.setAttribute('aria-expanded', 'false');
  }
  function togglePop(kind, cellEl) {
    if (pop && popKind === kind) { closePop(); return; }
    closePop();
    popKind = kind;
    pop = document.createElement('div');
    pop.className = 'oc-pop';
    pop.setAttribute('data-kind', kind);
    if (kind === 'print') { pop.innerHTML = printPopHTML(); wirePrintPop(); }
    else { pop.innerHTML = '<div class="oc-whl-host"></div>'; }
    fab.appendChild(pop);
    if (kind !== 'print') paintPop();
    placePop();
  }
  /* ── نافذة الطباعة: مقاس الورق + «اطبع» ── */
  function paperNow() {
    var p = LS.get('occ-paper.v1', 'A4');
    return (p === 'A4' || p === 'A5') ? p : 'A4';
  }
  function printPopHTML() {
    var p = paperNow();
    return '<div class="oc-pp">'
      + '<div class="oc-psz-row" role="group" aria-label="مقاس الورق">'
      + '<button type="button" class="oc-psz" data-p="A4" aria-pressed="' + (p === 'A4') + '">A4</button>'
      + '<button type="button" class="oc-psz" data-p="A5" aria-pressed="' + (p === 'A5') + '">A5</button>'
      + '</div>'
      + '<button type="button" class="oc-pgo">اطبع</button>'
      + '</div>';
  }
  function routeNow() {
    var m = String(location.hash || '').match(/^#\/d\/([^\/]+)\/(\d+)\/(\d+)/);
    return m ? { s: m[1], t: m[2], i: m[3] } : null;
  }
  function wirePrintPop() {
    if (!pop) return;
    pop.querySelectorAll('.oc-psz').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var p = b.getAttribute('data-p');
        LS.set('occ-paper.v1', p);
        pop.querySelectorAll('.oc-psz').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    var go = pop.querySelector('.oc-pgo');
    if (go) go.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      var r = routeNow();
      if (!r) { closePop(); noSermon(); return; }
      var url = 'print.html?s=' + encodeURIComponent(r.s) + '&t=' + r.t + '&i=' + r.i + '&p=' + paperNow();
      closePop(); closeAll();
      window.open(url, '_blank', 'noopener');
    });
  }
  /* ── حالة الأدوات: «اسمع العظة» بتظهر بس لما العظة ليها تسجيل، والقفل لما مفيش عظة ── */
  function noSermon() {
    var d = document.createElement('div');
    d.className = 'oc-toast';
    d.textContent = 'افتح عظة الأول';
    document.body.appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 1400);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 1900);
  }
  function syncTools() {
    if (!panel) return;
    var listen = panel.querySelector('.oc-c[data-oc="listen"]');
    if (listen) {
      var has = !!document.querySelector('.tools a.ib[href]');
      if (listen.hidden !== !has) listen.hidden = !has;
    }
    var snd = document.querySelector('[data-ch-snd]');
    var sndOrb = panel.querySelector('.oc-c[data-oc="sound"] .oc-lb');
    if (snd && sndOrb) {
      var on = snd.getAttribute('aria-pressed') === 'true';
      var t = on ? 'الصوت شغّال' : 'صوت الورق';
      if (sndOrb.textContent !== t) sndOrb.textContent = t;
    }
    var favBtn = document.querySelector('[data-a="fav"]');
    var favCell = panel.querySelector('.oc-c[data-oc="fav"]');
    if (favCell) {
      if (favCell.hidden !== !favBtn) favCell.hidden = !favBtn;
      var onF = favBtn && favBtn.getAttribute('aria-pressed') === 'true';
      if (favCell.getAttribute('data-on') !== String(!!onF)) favCell.setAttribute('data-on', String(!!onF));
      var fLb = favCell.querySelector('.oc-lb');
      if (fLb) { var ft = onF ? 'في المفضلة' : 'المفضلة'; if (fLb.textContent !== ft) fLb.textContent = ft; }
    }
    var on2 = !!document.querySelector('.tools [data-a="copy"]');
    ['copy', 'notes', 'sound'].forEach(function (k) {
      var c = panel.querySelector('.oc-c[data-oc="' + k + '"]');
      if (c) { if (c.getAttribute('data-off') !== String(!on2)) c.setAttribute('data-off', String(!on2)); }
    });
  }
  function closePop() {
    if (pop && pop.parentNode) pop.parentNode.removeChild(pop);
    pop = null; popKind = null;
  }
  function paintPop() {
    if (!pop) return;
    var box = pop.querySelector('.oc-whl-host');
    if (!box) return;
    var kind = popKind, val = (pending[kind] != null) ? pending[kind] : getV(kind);
    var w0 = box.querySelector('.oc-whl');
    if (box.getAttribute('data-wk') === kind && w0 && w0.getAttribute('data-whl') === kind) { wheelSet(w0, val); return; }
    box.setAttribute('data-wk', kind);
    box.innerHTML = wheelHTML(kind, val);
    wheelWire(box.querySelector('.oc-whl'), function (k, v) { setV(k, v); });
  }
  function placePop() {
    if (!pop) return;
    var ph = panel ? panel.offsetHeight : 77;
    pop.style.left = '0px';
    pop.style.bottom = Math.round(60 + ph + 8) + 'px';
    pop.style.top = 'auto';
  }

  /* إلغاء التكرار: النسخة القديمة تخرج من البار ومعاها خانتها، والـnode بيفضل عايش
     في حاوية مخفية (بس ليها تخطيط) عشان دوال التطبيق وبكرة التطبيق تفضل شغالة. */
  var HOLD = null, moT = null;
  function holder() {
    if (HOLD && HOLD.isConnected) return HOLD;
    HOLD = document.getElementById('oc-hold');
    if (!HOLD) {
      HOLD = document.createElement('div');
      HOLD.id = 'oc-hold';
      HOLD.setAttribute('aria-hidden', 'true');
      document.body.appendChild(HOLD);
    }
    return HOLD;
  }
  function park(el) {
    if (!el) return;
    var box = holder();
    if (box.contains(el)) return;
    var cell = el.closest ? el.closest('.cu-cell') : null;
    var target = (cell && cell.parentNode && !box.contains(cell)) ? cell : el;
    /* التطبيق بيعيد بناء صف البكرة في كل رسم (fillWheel) — لو النسخة القديمة فضلت
       في الحاوية كانت بتتراكم، والدايرة تقدر تحرّك نسخة ميتة. بنشيل القديم. */
    if (el.id) {
      var olds = [].slice.call(box.querySelectorAll('[id="' + el.id + '"]'));
      for (var i = 0; i < olds.length; i++) {
        if (olds[i] === el) continue;
        var oc = olds[i].closest ? olds[i].closest('.cu-cell') : null;
        (oc || olds[i]).remove();
      }
    }
    box.appendChild(target);
    var row = document.getElementById('bawWheelRow');
    if (row) {
      var ws = [].slice.call(box.querySelectorAll('.whl'));
      for (var k = 0; k < ws.length; k++) if (!row.contains(ws[k])) ws[k].remove();
    }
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
      var T = { flex: '0 1 auto', width: 'auto', 'max-width': 'calc(100% - 160px)' };
      for (var t in T) if (tc.style.getPropertyValue(t) !== T[t]) tc.style.setProperty(t, T[t], 'important');
      var tn = tc.querySelector('[data-cu-role="title"]');
      if (tn) {
        var N = { flex: '0 1 auto', width: 'auto', 'max-width': '100%' };
        for (var n in N) if (tn.style.getPropertyValue(n) !== N[n]) tn.style.setProperty(n, N[n], 'important');
      }
    }
  }
  function hideDups() {
    /* أدوات العظة (نسخ · تباعد الأسطر · الملاحظات · صوت الورق) كلها دواير في «المزيد»،
       فبلوكها في الصفحة بيتشال — والـnode بيفضل عايش عشان الدواير تدوس عليه. */
    /* ٢٨ ديسمبر: زرار المفضلة اللي جنب العنوان بقى دواير في «المزيد» كمان —
       بنخفيه ونبقي الـnode عايش عشان الدايرة تدوس عليه. */
    var fb = document.querySelector('.shead .favb');
    if (fb && fb.style.getPropertyValue('display') !== 'none') fb.style.setProperty('display', 'none', 'important');
    var tl = document.querySelector('.tools');
    if (tl && tl.style.getPropertyValue('display') !== 'none') tl.style.setProperty('display', 'none', 'important');
    park(document.getElementById('tb'));
    park(document.getElementById('bawWheelRow'));
    var tp = document.getElementById('toTop');
    if (tp) { tp.style.setProperty('display', 'none', 'important'); park(tp); }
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
        moT = setTimeout(function () { try { hideDups(); } catch (e) { } try { syncTools(); } catch (e) { } }, 60);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    window.addEventListener('resize', function () { setTimeout(function () { try { hideDups(); } catch (e) { } }, 60); }, { passive: true });
  }

  function start() {
    build();
    try { hideDups(); } catch (e) { }
    watch();
    var fast = 0, fi = setInterval(function () { try { hideDups(); } catch (e) { } if (++fast > 20) clearInterval(fi); }, 150);
    setInterval(function () { if (!document.querySelector('.oc-fab')) { fab = null; build(); } try { hideDups(); } catch (e) { } }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.oc-fab', PANEL = '.oc-orbs';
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
