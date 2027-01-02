/* ===== خطوط التطبيقات — ملف مشترك (٢ يناير ٢٠٢٧) =====
   أربعة خطوط محلية، وكل دور (متن النص · العنوان · الآية) بياخد خط مستقل،
   والاختيار بيتحفظ في localStorage. الافتراضي = خط التطبيق الحالي،
   فاللي مش بيختار ما بيشوفش أي فرق.
   الاستخدام: <script src="/shared/ui/fonts.js?v=fonts-4" defer></script>
   الملف بيدوّر على زر «مزيد» بتاع التطبيق ويضيف جواه دايرة «خط». */
(function () {
  'use strict';
  if (window.__APPFONTS) return;
  window.__APPFONTS = 1;

  /* مفاتيح كل تطبيق: زر مزيد · لوحة الدواير · مكان الخطوط */
  var APPS = {
    drasat: { fab: '.dro-fab', panel: '.dro-orbs', cell: '.dro-c', root: '/drasat/' },
    khalas: { fab: '.kho-fab', panel: '.kho-orbs', cell: '.kho-c', root: '/khalas/' },
    part4: { fab: '.pa4-fab', panel: '.pa4-orbs', cell: '.pa4-c', root: '/part4/' },
    agpeya: { fab: '.agm-fab', panel: '.agm-orbs', cell: '.agm-c', root: '/agpeya/' },
    bida3: { fab: '.bdm-fab', panel: '.bdm-orbs', cell: '.bdm-c', root: '/bida3/' },
    defa3iyat: { fab: '.dfm-fab', panel: '.dfm-orbs', cell: '.dfm-c', root: '/defa3iyat/' },
    occasions: { fab: '.oc-fab', panel: '.oc-orbs', cell: '.oc-c', root: '/occasions/' },
    saints: { fab: '.sa-fab', panel: '.sa-orbs', cell: '.sa-c', root: '/saints/' },
    kapsulat: { fab: '.kt-fab', panel: '.kt-orbs', cell: '.kt-c', root: '/kapsulat/' },
    khoulagy: { fab: '.kt-fab', panel: '.kt-orbs', cell: '.kt-c', root: '/khoulagy/', textSel: 'p, .secb, .slot' },
    tarbeya: { fab: '.tb-fab', panel: '.tb-orbs', cell: '.tb-c', root: '/tarbeya/' },
    riyada10: { fab: '.ry-fab', panel: '.ry-orbs', cell: '.ry-c', root: '/riyada10/' },
    'kitab-eldin': { fab: '.ke-fab', panel: '.ke-orbs', cell: '.ke-c', root: '/kitab-eldin/' },
    'p-oudq13o7z7f966dgwofy5pig': { fab: '.pso-fab', panel: '.pso-orbs', cell: '.pso-c', root: '/p-oudq13o7z7f966dgwofy5pig/' },
    katamares: { fab: '.kt-fab', panel: '.kt-orbs', cell: '.kt-c', root: '/katamares/' }
  };
  var seg = location.pathname.split('/')[1] || '';
  var CFG = APPS[seg];
  if (!CFG) return;

  /* الملفات الأربعة موجودة ومخدومة من مجلد إصحاح — نفس الأصل، مفيش نسخ مكرر */
  var FB = '/chapter/fonts/';
  var FONTS = [
    { id: 'cairo', nm: 'كايرو', fam: 'APF Cairo', file: FB + 'cairo-arabic-700.woff2', w: '700', sz: '30KB' },
    { id: 'almarai', nm: 'المراعي', fam: 'APF Almarai', file: FB + 'almarai-700.woff2', w: '700', sz: '18KB' },
    { id: 'amiri', nm: 'أميري', fam: 'APF Amiri', file: FB + 'amiri-arabic-400.woff2', w: '400', sz: '106KB' },
    { id: 'naskh', nm: 'نوتو نسخ', fam: 'APF Naskh', file: FB + 'naskh.woff2', w: '400 700', sz: '92KB' }
  ];
  var KEY = 'app.fonts', MAROON = '#672035', GOLD = '#c9a356', CARD = '#fffdf7';
  var TABS = [['text', 'متن النص'], ['head', 'العنوان'], ['verse', 'الآية']];

  function sel() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function byId(id) { for (var i = 0; i < FONTS.length; i++) if (FONTS[i].id === id) return FONTS[i]; return null; }
  function face(f) {
    if (!f || document.getElementById('apf-' + f.id)) return;
    var st = document.createElement('style'); st.id = 'apf-' + f.id;
    st.textContent = "@font-face{font-family:'" + f.fam + "';font-style:normal;font-weight:" + f.w + ";font-display:swap;src:url('" + f.file + "') format('woff2')}";
    document.head.appendChild(st);
  }
  var MAP = { text: (CFG.textSel || 'p') + ':not(.apf-pv):not(.apf-lb):not(.apf-sz):not(.apf-nm)', head: CFG.headSel || 'h1,h2,h3,h4', verse: CFG.verseSel || 'blockquote,[class*="verse"]' };
  /* التطبيق بالإينلاين + important: بيغلب أي قاعدة في التطبيق مهما كانت قوّتها */
  function apply() {
    var v = sel();
    ['text', 'head', 'verse'].forEach(function (k) {
      var f = byId(v[k]);
      if (f) face(f);
      var fam = f ? "'" + f.fam + '", serif' : '';
      var els = document.querySelectorAll(MAP[k]);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.closest('.apf-pop') || el.closest('.apf-btn')) continue;
        if (f) { el.style.setProperty('font-family', fam, 'important'); el.setAttribute('data-apf-set', k); }
        else if (el.getAttribute('data-apf-set') === k) { el.style.removeProperty('font-family'); el.removeAttribute('data-apf-set'); }
      }
    });
  }

  function css() {
    if (document.getElementById('apf-css')) return;
    var s = document.createElement('style'); s.id = 'apf-css';
    s.textContent = [
      '.apf-btn{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:0;margin:0;background:none;border:0;font-family:inherit;cursor:pointer}',
      '.apf-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:15px;font-weight:800;color:' + MAROON + ';background:' + CARD + ';border:1.5px solid ' + GOLD + '}',
      '.apf-lb{font-size:10px;font-weight:700;line-height:1;color:' + MAROON + ';white-space:nowrap}',
      '.apf-pop{position:fixed;z-index:2147483000;width:calc(100vw - 24px);max-width:334px;padding:10px;border-radius:18px;background:' + CARD + ';border:1px solid ' + GOLD + ';box-shadow:0 16px 36px -18px rgba(103,32,53,.55);display:flex;flex-direction:column;gap:7px;direction:rtl}',
      '.apf-pop[hidden]{display:none!important}',
      '.apf-tabs{display:flex;gap:6px}',
      '.apf-tab{flex:1;min-height:38px;border-radius:13px;border:1px solid rgba(201,163,86,.55);background:#fffdf7;color:' + MAROON + ';font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer}',
      '.apf-tab.on{background:' + MAROON + ';color:#fbf3e6;border-color:' + MAROON + '}',
      '.apf-row{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;padding:6px 10px;border-radius:14px;border:1px solid rgba(201,163,86,.45);background:#fffdf7;font-family:inherit;text-align:right;cursor:pointer}',
      '.apf-row.on{border-color:' + MAROON + ';box-shadow:inset 0 0 0 1px ' + MAROON + '}',
      '.apf-ck{width:14px;flex:0 0 14px;color:' + MAROON + ';font-size:13px;font-weight:800}',
      '.apf-nm{flex:0 0 auto;font-size:12.5px;font-weight:700;color:' + MAROON + '}',
      '.apf-pv{flex:1 1 auto;font-size:16px;line-height:1.5;color:#2a2020;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}',
      '.apf-sz{flex:0 0 auto;font-size:10.5px;color:#8a7a63}',
      'html[data-apf-text="1"] [data-reader] p:not(.apf-v),html[data-apf-text="1"] main p,html[data-apf-text="1"] .content p,html[data-apf-text="1"] article p{font-family:var(--apf-text)!important}',
      'html[data-apf-verse="1"] blockquote,html[data-apf-verse="1"] .verse,html[data-apf-verse="1"] [class*="verse"]{font-family:var(--apf-verse)!important}',
      'html[data-apf-head="1"] h1,html[data-apf-head="1"] h2,html[data-apf-head="1"] h3,html[data-apf-head="1"] h4{font-family:var(--apf-head)!important}',
      /* ٢ يناير ٢٠٢٧: لوحة «مزيد» كانت صف واحد بعرض max-content، فالأداة الزايدة (خط) كانت
         تطلع برة الشمال (x = −31 في بدع). الصفوف بقت تلتف جوّه الشاشة على ٣٩٠px. */
      '.agm-orbs,.bdm-orbs,.dfm-orbs,.dro-orbs,.kho-orbs,.pa4-orbs,.oc-orbs,.sa-orbs,.kt-orbs,.pso-orbs{display:flex!important;flex-wrap:wrap!important;align-content:flex-end!important;justify-content:flex-start!important;width:max-content!important;max-width:calc(100vw - 20px)!important;box-sizing:border-box!important}',
      '.agm-orbs>*,.bdm-orbs>*,.dfm-orbs>*,.dro-orbs>*,.kho-orbs>*,.pa4-orbs>*,.oc-orbs>*,.sa-orbs>*,.kt-orbs>*,.pso-orbs>*{flex:0 0 auto!important}',
      '.agm-orbs[hidden],.bdm-orbs[hidden],.dfm-orbs[hidden],.dro-orbs[hidden],.kho-orbs[hidden],.pa4-orbs[hidden],.tb-orbs[hidden],.ry-orbs[hidden],.ke-orbs[hidden],.oc-orbs[hidden],.sa-orbs[hidden],.kt-orbs[hidden],.pso-orbs[hidden]{display:none!important}'
    ].join('');
    document.head.appendChild(s);
  }

  var POP = null, tab = 'text';
  function render() {
    if (!POP) return;
    var v = sel(), cur = v[tab] || '', h = '<div class="apf-tabs">';
    for (var t = 0; t < TABS.length; t++) h += '<button type="button" class="apf-tab' + (tab === TABS[t][0] ? ' on' : '') + '" data-t="' + TABS[t][0] + '">' + TABS[t][1] + '</button>';
    h += '</div>';
    h += '<button type="button" class="apf-row' + (cur ? '' : ' on') + '" data-f=""><span class="apf-ck">' + (cur ? '' : '✓') + '</span><span class="apf-nm">افتراضي</span><span class="apf-pv">في البدء كان الكلمة</span><span class="apf-sz">—</span></button>';
    for (var i = 0; i < FONTS.length; i++) {
      var f = FONTS[i];
      h += '<button type="button" class="apf-row' + (cur === f.id ? ' on' : '') + '" data-f="' + f.id + '"><span class="apf-ck">' + (cur === f.id ? '✓' : '') + '</span><span class="apf-nm">' + f.nm + '</span><span class="apf-pv" style="font-family:\'' + f.fam + '\',serif">في البدء كان الكلمة</span><span class="apf-sz">' + f.sz + '</span></button>';
    }
    POP.innerHTML = h;
  }
  function openPop(anchor) {
    css();
    for (var i = 0; i < FONTS.length; i++) face(FONTS[i]);
    if (!POP) { POP = document.createElement('div'); POP.className = 'apf-pop'; document.body.appendChild(POP); POP.addEventListener('click', onClick, true); }
    render();
    var r = anchor.getBoundingClientRect();
    POP.hidden = false;
    var h = POP.offsetHeight, w = POP.offsetWidth;
    var top = r.top - h - 10; if (top < 8) top = r.bottom + 10;
    var left = r.left; if (left + w > innerWidth - 8) left = innerWidth - 8 - w; if (left < 8) left = 8;
    POP.style.top = Math.round(top) + 'px'; POP.style.left = Math.round(left) + 'px';
  }
  function closePop() { if (POP) POP.hidden = true; }
  function onClick(ev) {
    var b = ev.target.closest('button'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    if (b.getAttribute('data-t')) { tab = b.getAttribute('data-t'); render(); return; }
    if (b.hasAttribute('data-f')) {
      var v = sel(), id = b.getAttribute('data-f');
      if (id) { v[tab] = id; face(byId(id)); } else delete v[tab];
      try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { }
      apply(); render();
    }
  }

  function addCell() {
    var panel = document.querySelector(CFG.panel);
    if (!panel || panel.querySelector('.apf-btn')) return;
    var ref = panel.querySelector(CFG.cell);
    if (!ref) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'apf-btn';
    b.setAttribute('aria-label', 'خط');
    b.innerHTML = '<span class="apf-orb">Aa</span><span class="apf-lb">خط</span>';
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (POP && !POP.hidden) { closePop(); return; }
      openPop(b);
    });
    panel.appendChild(b);
    document.addEventListener('click', function (ev) {
      if (!POP || POP.hidden) return;
      if (ev.target.closest('.apf-pop') || ev.target.closest('.apf-btn')) return;
      closePop();
    }, true);
  }

  apply();
  function boot() {
    css(); apply(); addCell();
    /* التطبيقات بتعيد بناء لوحة الدواير مع كل فتحة — بنرجع نضيف الدايرة بعد كل رسم */
    document.addEventListener('click', function (ev) {
      if (ev.target.closest && ev.target.closest(CFG.fab)) { setTimeout(addCell, 30); setTimeout(addCell, 260); }
    }, true);
    try {
      var mo = new MutationObserver(function () { addCell(); if (window.__apfT) return; window.__apfT = setTimeout(function () { window.__apfT = 0; try { apply(); } catch (e) { } }, 250); });
      document.querySelectorAll(CFG.panel).forEach ? null : null;
      var host = document.body;
      if (host) mo.observe(host, { childList: true, subtree: true });
    } catch (e) { }
    setInterval(function () {
      if (document.querySelector(CFG.panel)) addCell();
      var v = sel();
      if (v.text || v.head || v.verse) apply();
    }, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
