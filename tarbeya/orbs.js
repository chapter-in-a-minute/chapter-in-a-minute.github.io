/* تربية — الزر العائم «مزيد» (قرار أبونا ٢٧/١٢)
   ٣٠ ديسمبر ٢٠٢٦: الزر العائم ظاهر دايمًا (مش بيختفي بالسكرول)، وكل دايرة بتنفّذ أمرها
   مباشرة بالضغط على زرار التطبيق الأصلي — مفيش أي منطق مكرر.
   التطبيق ده ماعندوش تكبير/تباعد/بحث في الستارة، فاللي بيتنقل هو الأوامر الموجودة فعلًا. */
(function () {
  'use strict';
  if (window.__tbMore) return;
  window.__tbMore = 1;

  var CSS_ID = 'tb-more-css', FAB = null, PANEL = null, SCRIM = null;

  function css() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style');
    s.id = CSS_ID;
    s.textContent = [
      '.tb-fab{position:fixed;z-index:9999;left:12px;bottom:calc(160px + env(safe-area-inset-bottom,0px));width:52px;height:52px;margin:0;padding:0;border:0;background:none;-webkit-tap-highlight-color:transparent}',
      '.tb-fab[hidden]{display:none!important}',
      '.tb-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font:700 22px/1 system-ui;color:#f7efe1;background:#6E1A24;border:1px solid #C8A24A;box-shadow:0 10px 24px -12px rgba(110,26,36,.65);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .2s ease}',
      '.tb-fab.open .tb-f{transform:rotate(45deg)}',
      '.tb-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:rgba(24,15,8,.34);z-index:9998;-webkit-tap-highlight-color:transparent}',
      '.tb-scrim[hidden]{display:none!important}',
      '.tb-orbs{position:fixed;z-index:10000;left:12px;bottom:calc(222px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:8px;padding:10px 12px;background:#fffdf7;border:1px solid #e0d3b6;border-radius:18px;box-shadow:0 18px 40px -18px rgba(60,40,10,.45);direction:rtl}',
      '.tb-orbs[hidden]{display:none!important}',
      '.tb-c{background:none;border:0;padding:0;cursor:pointer;font-family:inherit;display:flex;align-items:center;gap:8px}',
      '.tb-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#fffdf7;border:1.5px solid #c9a24a;color:#6E1A24;font:700 17px/1 system-ui;box-sizing:border-box}',
      '.tb-lb{font:700 12px/1 system-ui;color:#6E1A24;white-space:nowrap}',
      '.tb-c:active .tb-orb{transform:scale(.94)}',
      'html[data-theme="dark"] .tb-orbs,html[data-theme="night"] .tb-orbs{background:#221b16;border-color:#4a3d2c}',
      'html[data-theme="dark"] .tb-orb,html[data-theme="night"] .tb-orb{background:#2e251c;border-color:#8a6c2c;color:#f0d9a8}',
      'html[data-theme="dark"] .tb-lb,html[data-theme="night"] .tb-lb{color:#f0d9a8}'
    ].join('');
    document.head.appendChild(s);
  }

  function orb(label, glyph, fn) {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'tb-c';
    c.innerHTML = '<span class="tb-orb" aria-hidden="true">' + glyph + '</span><span class="tb-lb">' + label + '</span>';
    c.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try { fn(); } catch (err) { } });
    return c;
  }

  function build() {
    if (FAB) return;
    css();
    FAB = document.createElement('div'); FAB.className = 'tb-fab';
    var f = document.createElement('button');
    f.type = 'button'; f.className = 'tb-f'; f.setAttribute('aria-label', 'مزيد'); f.innerHTML = '···';
    f.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(); });
    FAB.appendChild(f);

    SCRIM = document.createElement('button');
    SCRIM.className = 'tb-scrim'; SCRIM.type = 'button'; SCRIM.setAttribute('aria-label', 'إغلاق'); SCRIM.hidden = true;
    SCRIM.addEventListener('click', function (e) { e.preventDefault(); close(); });

    PANEL = document.createElement('div'); PANEL.className = 'tb-orbs'; PANEL.hidden = true;
    PANEL.appendChild(orb('لفوق', '↑', function () {
      var t = document.getElementById('toTop');
      if (t && getComputedStyle(t).display !== 'none') t.click();
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }));
    PANEL.appendChild(orb('تحديث', '↻', function () {
      var u = document.getElementById('updBtn');
      if (u && getComputedStyle(u).display !== 'none') u.click();
      else location.reload();
    }));

    document.body.appendChild(SCRIM);
    document.body.appendChild(PANEL);
    document.body.appendChild(FAB);
  }

  function open() { build(); PANEL.hidden = false; SCRIM.hidden = false; FAB.classList.add('open'); }
  function close() { if (!FAB) return; PANEL.hidden = true; SCRIM.hidden = true; FAB.classList.remove('open'); }
  function toggle() { if (PANEL && !PANEL.hidden) close(); else open(); }

  function boot() { build(); FAB.hidden = false; }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setInterval(function () { try {
    if (!FAB) { boot(); return; }
    if (!FAB.isConnected || !PANEL.isConnected) {
      try { document.body.appendChild(SCRIM); document.body.appendChild(PANEL); document.body.appendChild(FAB); } catch (e) { }
    }
    /* التطبيق بيعيد بناء الصفحة → الحالة بتتلخبط: لو اللوحة مخفية لازم الزر يبقى مقفول */
    if (FAB.classList.contains('open') && PANEL.hidden) FAB.classList.remove('open');
    if (FAB.classList.contains('open') && SCRIM.hidden) SCRIM.hidden = false;
  } catch (e) { } }, 1200);
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.tb-fab', PANEL = '.tb-orbs';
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
