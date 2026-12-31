/* family-nav.js — ٣١ ديسمبر ٢٠٢٦
   «تنقّل واحد» بين التطبيقات التلاتة الأصلية اللي حدّدها أبونا:
   إصحاح × دقيقة · كل الشخصيات · عظات يومية (القطمارس).
   شرطه (٣/١٢ ١:٠١ م): «تمايز بين الثلاثة، مش صور متطابقة. عيلة بصرية واحدة وكل تطبيق
   بشخصية مختلفة» — فالتنقّل هو المشترك، وكل تطبيق بيفضل بشخصيته.
   السكربت بيضيف دايرة «التطبيقات» جوّه لوحة «مزيد» الموجودة في التطبيق، وبيفتح كارت
   صغير فيه التلاتة بأيقوناتهم وأسمائهم، والحالي معلَّم. مفيش أي لمس لتنسيق أي تطبيق.
   الاستخدام: <script src="/shared/ui/family-nav.js?v=fn1-20261231-1145" defer></script> */
(function () {
  'use strict';
  if (window.__familyNav) return;
  window.__familyNav = 1;

  var APPS = [
    { id: 'chapter', name: 'إصحاح × دقيقة', url: '/chapter/', icon: '/icons/t-chapter.webp' },
    { id: 'saints', name: 'كل الشخصيات', url: '/saints/', icon: '/saints/icons/icon-192.png' },
    { id: 'katamares', name: 'عظات يومية', url: '/katamares/', icon: '/icons/t-taamolat.webp' }
  ];
  /* لوحة «مزيد» في كل تطبيق من التلاتة */
  var PANELS = [
    { id: 'chapter', sel: '.ch-orbs' },
    { id: 'saints', sel: '.sa-orbs' },
    { id: 'katamares', sel: '.kt-orbs' }
  ];

  function here() {
    var p = location.pathname;
    if (/^\/chapter\//.test(p)) return 'chapter';
    if (/^\/saints\//.test(p)) return 'saints';
    if (/^\/katamares\//.test(p)) return 'katamares';
    return '';
  }
  function panelFor(id) {
    for (var i = 0; i < PANELS.length; i++) if (PANELS[i].id === id) return document.querySelector(PANELS[i].sel);
    return null;
  }

  function css() {
    if (document.getElementById('fn-css')) return;
    var s = document.createElement('style'); s.id = 'fn-css';
    s.textContent = [
      '.fn-c{display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;margin:0;width:58px;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.fn-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;color:#672035;background:#fffdf7;border:1px solid #c9a356;box-shadow:0 6px 14px -12px rgba(0,0,0,.35)}',
      '.fn-orb svg{width:21px;height:21px;display:block}',
      '.fn-c:active .fn-orb{transform:scale(.94)}',
      '.fn-lb{font-size:10px;font-weight:700;line-height:1.25;color:#672035;text-align:center;max-width:58px}',
      '.sa-c .fn-orb,.kt-c .fn-orb{width:44px;height:44px}',
      'html[data-theme="dark"] .fn-orb{background:#2e251c;border-color:#8a6c2c;color:#f0d9a8}',
      'html[data-theme="dark"] .fn-lb{color:#f0d9a8}',
      '.fn-pop{position:fixed;z-index:10050;left:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));width:250px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:8px;border-radius:18px;background:#fffdf7;border:1px solid #c9a356;box-shadow:0 18px 40px -18px rgba(103,32,53,.55);direction:rtl}',
      '.fn-row{display:flex;align-items:center;gap:10px;padding:8px;border-radius:12px;text-decoration:none;color:#672035;font:700 13px/1.2 system-ui,sans-serif}',
      '.fn-row:active{background:rgba(201,163,86,.16)}',
      '.fn-row.on{background:rgba(201,163,86,.22)}',
      '.fn-ic{width:34px;height:34px;border-radius:9px;object-fit:cover;flex:0 0 34px;border:1px solid rgba(201,163,86,.55)}',
      '.fn-nm{flex:1 1 auto}',
      '.fn-cur{font-size:10px;font-weight:700;opacity:.75}',
      'html[data-theme="dark"] .fn-pop{background:#221b16;border-color:#8a6c2c}',
      'html[data-theme="dark"] .fn-row{color:#f0d9a8}',
      '@media (max-width:380px){.fn-c{width:52px}.fn-lb{font-size:9px;max-width:52px}}'
    ].join('');
    document.head.appendChild(s);
  }

  var POP = null;
  function closePop() { if (POP && POP.parentNode) POP.parentNode.removeChild(POP); POP = null; }
  function openPop() {
    if (POP) { closePop(); return; }
    var cur = here();
    POP = document.createElement('div');
    POP.className = 'fn-pop';
    POP.setAttribute('role', 'menu');
    APPS.forEach(function (a) {
      var row = document.createElement('a');
      row.className = 'fn-row' + (a.id === cur ? ' on' : '');
      row.href = a.url;
      row.innerHTML = '<img class="fn-ic" src="' + a.icon + '" alt="" loading="lazy">' +
        '<span class="fn-nm">' + a.name + '</span>' +
        (a.id === cur ? '<span class="fn-cur">الحالي</span>' : '');
      row.addEventListener('click', function () { closePop(); });
      POP.appendChild(row);
    });
    document.body.appendChild(POP);
    setTimeout(function () {
      document.addEventListener('click', onDoc, true);
    }, 0);
  }
  function onDoc(e) {
    if (POP && !POP.contains(e.target) && !(e.target.closest && e.target.closest('.fn-c'))) {
      closePop();
      document.removeEventListener('click', onDoc, true);
    }
  }

  function cell() {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'fn-c';
    c.setAttribute('aria-label', 'التطبيقات الثلاثة');
    c.innerHTML = '<span class="fn-orb"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg></span><span class="fn-lb" aria-hidden="true">التطبيقات</span>';
    c.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openPop(); });
    return c;
  }

  function tick() {
    var id = here();
    if (!id) return;
    var panel = panelFor(id);
    if (!panel || !panel.children.length) return;
    if (panel.querySelector('.fn-c')) return;
    css();
    panel.appendChild(cell());
  }

  function start() {
    var n = 0, iv = setInterval(function () { tick(); if (++n > 60) clearInterval(iv); }, 300);
    tick();
    setInterval(tick, 1200);
    window.addEventListener('resize', function () { setTimeout(tick, 120); }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
