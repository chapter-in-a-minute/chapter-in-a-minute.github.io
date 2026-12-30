/* كبسولات — الزر العائم «مزيد» (قرار أبونا ٢٧/١٢)
   ٣٠ ديسمبر ٢٠٢٦: التكبير والتباعد (صف البكرات #bawWheelRow) بيتنقلوا من الستارة العلوية
   جوّه زر «مزيد» — نفس العنصر بالحالة الحقيقية، مفيش أي منطق مكرر ومفيش تغيير في سلوك البكرات.
   الزر العائم ظاهر دايمًا ومش بيختفي بالسكرول. */
(function () {
  'use strict';
  if (window.__ksMore) return;
  window.__ksMore = 1;

  var CSS_ID = 'ks-more-css', FAB = null, PANEL = null, SCRIM = null, WROW = null, GRID = null;

  function css() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style');
    s.id = CSS_ID;
    s.textContent = [
      '.ks-fab{position:fixed;z-index:9999;left:12px;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:52px;height:52px;margin:0;padding:0;border:0;background:none;-webkit-tap-highlight-color:transparent}',
      '.ks-fab[hidden]{display:none!important}',
      '.ks-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font:700 22px/1 system-ui;color:#f7efe1;background:#6E1A24;border:1px solid #C8A24A;box-shadow:0 10px 24px -12px rgba(110,26,36,.65);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .2s ease}',
      '.ks-fab.open .ks-f{transform:rotate(45deg)}',
      '.ks-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:rgba(24,15,8,.38);z-index:9998;-webkit-tap-highlight-color:transparent}',
      '.ks-scrim[hidden]{display:none!important}',
      '.ks-orbs{position:fixed;z-index:10000;left:12px;bottom:calc(78px + env(safe-area-inset-bottom,0px));max-width:calc(100vw - 24px);background:#fffdf7;border:1px solid #e0d3b6;border-radius:18px;padding:10px 12px 12px;box-shadow:0 18px 40px -18px rgba(60,40,10,.45);direction:rtl;max-height:calc(100vh - 120px);overflow:auto}',
      '.ks-orbs[hidden]{display:none!important}',
      '.ks-wrow{display:flex;align-items:center;justify-content:center;gap:10px;padding:2px 0 8px;border-bottom:1px solid #efe3c9;margin-bottom:10px}',
      '.ks-wrow .bawwhlrow{display:flex!important;align-items:center!important;justify-content:center!important;gap:6px!important;margin:0!important;padding:0!important}',
      '.ks-wrow .whl, .ks-wrow .whl *, .ks-wrow .whl-in > span{color:#6E1A24!important;-webkit-text-fill-color:#6E1A24!important;opacity:1!important}',
      'html[data-theme="night"] .ks-wrow .whl,html[data-theme="night"] .ks-wrow .whl *,html[data-theme="dark"] .ks-wrow .whl,html[data-theme="dark"] .ks-wrow .whl *{color:#f0d9a8!important;-webkit-text-fill-color:#f0d9a8!important}',
      '.ks-grid{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-start}',
      '.ks-c{background:none;border:0;padding:0;cursor:pointer;font-family:inherit}',
      '.ks-orb{min-width:76px;min-height:44px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:#fffdf7;border:1px solid #c9a24a;color:#6E1A24;font:700 13px/1.25 system-ui,sans-serif;text-align:center;padding:6px 10px;box-sizing:border-box}',
      '.ks-c.on .ks-orb{background:#6E1A24;color:#fbf3e6;border-color:#6E1A24}',
      'html[data-theme="night"] .ks-orbs,html[data-theme="dark"] .ks-orbs{background:#221b16;border-color:#4a3d2c}',
      'html[data-theme="night"] .ks-orb,html[data-theme="dark"] .ks-orb{background:#2e251c;border-color:#8a6c2c;color:#f0d9a8}',
      'html[data-theme="night"] .ks-wrow,html[data-theme="dark"] .ks-wrow{border-color:#4a3d2c}'
    ].join('');
    document.head.appendChild(s);
  }

  function isOpen() { return FAB && FAB.classList.contains('open'); }

  function moveWheels() {
    var w = document.getElementById('bawWheelRow') || document.querySelector('.bawwhlrow') || document.querySelector('.barwhl');
    if (!w) return;
    if (!WROW.contains(w)) WROW.appendChild(w);
    /* الحاوية القديمة في الستارة تتفضى — بنخفيها بس لو مبقى فيها حاجة ظاهرة */
    var old = w.parentNode;
    if (old && old !== WROW) {
      var alive = 0;
      for (var i = 0; i < old.children.length; i++) {
        if (getComputedStyle(old.children[i]).display !== 'none') alive++;
      }
      if (!alive && old.style.display !== 'none') old.style.setProperty('display', 'none', 'important');
    }
  }

  function build() {
    if (FAB) return;
    css();
    FAB = document.createElement('div');
    FAB.className = 'ks-fab';
    var f = document.createElement('button');
    f.type = 'button'; f.className = 'ks-f'; f.setAttribute('aria-label', 'مزيد');
    f.innerHTML = '···';
    f.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(); });
    FAB.appendChild(f);

    SCRIM = document.createElement('button');
    SCRIM.className = 'ks-scrim'; SCRIM.type = 'button'; SCRIM.setAttribute('aria-label', 'إغلاق'); SCRIM.hidden = true;
    SCRIM.addEventListener('click', function (e) { e.preventDefault(); close(); });

    PANEL = document.createElement('div'); PANEL.className = 'ks-orbs'; PANEL.hidden = true;
    WROW = document.createElement('div'); WROW.className = 'ks-wrow';
    GRID = document.createElement('div'); GRID.className = 'ks-grid';
    PANEL.appendChild(WROW); PANEL.appendChild(GRID);

    var tb = document.getElementById('tb');
    if (tb) {
      var c = document.createElement('button');
      c.type = 'button'; c.className = 'ks-c' + (tb.classList.contains('on') ? ' on' : '');
      var o = document.createElement('span'); o.className = 'ks-orb'; o.textContent = 'الوضع';
      c.appendChild(o);
      c.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); tb.click(); });
      GRID.appendChild(c);
    }

    document.body.appendChild(SCRIM);
    document.body.appendChild(PANEL);
    document.body.appendChild(FAB);
  }

  function open() {
    build(); moveWheels();
    PANEL.hidden = false; SCRIM.hidden = false; FAB.classList.add('open');
  }
  function close() {
    if (!FAB) return;
    PANEL.hidden = true; SCRIM.hidden = true; FAB.classList.remove('open');
  }
  function toggle() { if (isOpen()) close(); else open(); }

  function boot() {
    build();
    FAB.hidden = false;
    moveWheels();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* التطبيق بيعيد بناء الستارة أحيانًا — بنرجع نتبنّى صف البكرات */
  setInterval(function () { try { if (!FAB) boot(); else if (!isOpen()) moveWheels(); } catch (e) { } }, 1500);
})();
