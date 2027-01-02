/* إصحاح × دقيقة — «مزيد» في صفحة السفر
   ٣١ ديسمبر ٢٠٢٦ — الشكل النهائي اللي حدّده أبونا ٢٧ ديسمبر ١:٤٩ م:
   «الضغط على المزيد يطلّع كل الأيقونات كأزرار دائرية فوق الزر العائم على شمال الشاشة،
   وكل واحدة بتنفّذ أمرها مباشرة من غير ورقة».
   فمفيش ورقة ولا شبكة مستطيلات: الزر العائم (٥٢px) على الشمال، وفوقه كارت الدواير
   (٤٤px دايرة + اسم ١٠px) — نفس شكل «المزيد» في تأملات وكل الشخصيات والخولاجي.
   الأصل بيتشال من مكانه والدايرة بتنادي الأصل — مفيش منطق مكرر.
   الحجم والتباعد: دايرة بتفتح بكرة صغيرة جنبها (نفس بكرة التطبيق المشتركة). */
(function () {
  'use strict';
  if (window.__chMore) return;
  window.__chMore = 1;

  var CSS_ID = 'ch-more-css', VER = '5', FAB_BASE = 10;
  var FAB = null, PANEL = null, SCRIM = null, POP = null, popKind = null;
  var open = false, moT = 0;

  var CARD = '#fffdf7', GOLD = '#c9a356', MAROON = '#672035';
  /* ١ يناير ٢٠٢٧ (طلب أبونا): زر «إخفاء الشيبات / إظهار الشيبات» جوّه مزيد.
     الحالة الافتراضية = ظاهرة، والاختيار بيتحفظ في localStorage ويفضل بعد إغلاق التطبيق. */
  var CHIPS_KEY = 'ch.chips';
  function chipsHidden() { try { return localStorage.getItem(CHIPS_KEY) === 'off'; } catch (e) { return false; } }
  function applyChips() {
    try { document.documentElement.setAttribute('data-chips', chipsHidden() ? 'off' : 'on'); } catch (e) { }
  }
  function setChips(hidden) {
    try { localStorage.setItem(CHIPS_KEY, hidden ? 'off' : 'on'); } catch (e) { }
    applyChips();
  }
  applyChips();

  /* ٢ يناير ٢٠٢٧ (موافقة أبونا: «يمكن الاستخدام في الكل»): أربعة خطوط محلية،
     كل خط بيتحمّل أول مرة يتختار بس، والاختيار بيتحفظ في localStorage.
     الافتراضي = خط التطبيق الحالي بالحرف، فاللي مش بيختار ما بيشوفش أي فرق. */
  var FONTS = [
    { id: 'cairo', nm: 'كايرو', fam: 'CHF Cairo', file: 'fonts/cairo-arabic-700.woff2', w: '700', sz: '30KB' },
    { id: 'almarai', nm: 'المراعي', fam: 'CHF Almarai', file: 'fonts/almarai-700.woff2', w: '700', sz: '18KB' },
    { id: 'amiri', nm: 'أميري', fam: 'CHF Amiri', file: 'fonts/amiri-arabic-400.woff2', w: '400', sz: '106KB' },
    { id: 'naskh', nm: 'نوتو نسخ', fam: 'CHF Naskh', file: 'fonts/naskh.woff2', w: '400 700', sz: '92KB' }
  ];
  var FONTS_KEY = 'ch.fonts';
  function fSel() { try { return JSON.parse(localStorage.getItem(FONTS_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function fById(id) { for (var i = 0; i < FONTS.length; i++) if (FONTS[i].id === id) return FONTS[i]; return null; }
  function fFace(f) {
    if (!f || document.getElementById('chf-' + f.id)) return;
    var st = document.createElement('style'); st.id = 'chf-' + f.id;
    st.textContent = "@font-face{font-family:'" + f.fam + "';font-style:normal;font-weight:" + f.w + ";font-display:swap;src:url('" + f.file + "') format('woff2')}";
    document.head.appendChild(st);
  }
  function applyFonts() {
    /* ٢ يناير ٢٠٢٧: لو الصفحة اتفتحت على إصحاح مباشرة، شل «مزيد» بيتشال فورًا
       وكانت قواعد الخطوط ما بتتحقنش. بنحقن الورقة هنا كمان عشان الخط يشتغل في أي فتحة. */
    try { ensureCSS(); } catch (e) { }
    var v = fSel(), r = document.documentElement;
    ['text', 'verse', 'head'].forEach(function (k) {
      var f = fById(v[k]);
      if (f) { fFace(f); r.style.setProperty('--chf-' + k, "'" + f.fam + "'"); r.setAttribute('data-chf-' + k, '1'); }
      else { r.style.removeProperty('--chf-' + k); r.removeAttribute('data-chf-' + k); }
    });
  }
  applyFonts();
  var SVG = function (d) {
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var IC = {
    moon: '<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.6 4.6"/>',
    fs: '<path d="M4 19 9.5 5h1.6L16.6 19"/><path d="M6.3 14.4h8"/>',
    lh: '<path d="M12 4v16"/><path d="M8 8l4-4 4 4"/><path d="M8 16l4 4 4-4"/>',
    tab: '<rect x="3.5" y="6" width="17" height="12.5" rx="2.5"/><path d="M3.5 10h17"/>',
    sec: '<path d="M5 7h14"/><path d="M5 12h14"/><path d="M5 17h9"/>',
    eye: '<path d="M2.5 12S6 6.2 12 6.2 21.5 12 21.5 12 18 17.8 12 17.8 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.7"/>',
    font: '<path d="M4 19 10 5h1.8L18 19"/><path d="M6.6 13.6h10.2"/><path d="M14.5 19h5"/>'
  };

  function ensureCSS() {
    var s = document.getElementById(CSS_ID);
    if (s && s.getAttribute('data-v') === VER) return;
    if (!s) { s = document.createElement('style'); s.id = CSS_ID; document.head.appendChild(s); }
    s.textContent = [
      /* ١ يناير ٢٠٢٧ (قرار أبونا): موضع واحد ثابت لزر «المزيد» فوق شريط تنزيل الكتاب المقدس،
         فمش بيتحرك لما الشريط يظهر. نفس الموضع في كل التطبيقات. */
      '.ch-fab{position:fixed;z-index:9999;left:12px;bottom:' + FAB_BASE + 'px;width:52px;height:52px}',
      '.ch-fab[hidden]{display:none!important}',
      /* إخفاء شيبات الآية (الخلفيات · الدفاعيات · العقيدة) من زر «مزيد» */
      'html[data-chips="off"] .vchips,html[data-chips="off"] .vchips-wait{display:none!important}',
      '.ch-fonts{position:absolute;left:0;z-index:10002;width:calc(100vw - 24px);max-width:334px;padding:10px;border-radius:18px;background:' + CARD + ';border:1px solid ' + GOLD + ';box-shadow:0 16px 36px -18px rgba(103,32,53,.55);display:flex;flex-direction:column;gap:7px}',
      '.ch-fonts[hidden]{display:none!important}',
      '.ch-ftabs{display:flex;gap:6px;margin-bottom:2px}',
      '.ch-ftab{flex:1;min-height:38px;border-radius:13px;border:1px solid rgba(201,163,86,.55);background:#fffdf7;color:' + MAROON + ';font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer}',
      '.ch-ftab.on{background:' + MAROON + ';color:#fbf3e6;border-color:' + MAROON + '}',
      '.ch-frow{display:flex;align-items:center;gap:8px;width:100%;min-height:48px;padding:6px 10px;border-radius:14px;border:1px solid rgba(201,163,86,.45);background:#fffdf7;font-family:inherit;text-align:right;cursor:pointer}',
      '.ch-frow.on{border-color:' + MAROON + ';box-shadow:inset 0 0 0 1px ' + MAROON + '}',
      '.ch-fck{width:14px;flex:0 0 14px;color:' + MAROON + ';font-size:13px;font-weight:800}',
      '.ch-fnm{flex:0 0 auto;font-size:12.5px;font-weight:700;color:' + MAROON + '}',
      '.ch-fpv{flex:1 1 auto;font-size:16px;line-height:1.5;color:#2a2020;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}',
      '.ch-fsz{flex:0 0 auto;font-size:10.5px;color:#8a7a63}',
      'html[data-theme="dark"] .ch-fonts{background:#221b16;border-color:#8a6c2c}',
      'html[data-theme="dark"] .ch-ftab,html[data-theme="dark"] .ch-frow{background:#2e251c;color:#f0d9a8;border-color:rgba(240,217,168,.35)}',
      'html[data-theme="dark"] .ch-fpv{color:#f4ead6}',
      'html[data-theme="dark"] .ch-fnm,html[data-theme="dark"] .ch-fck{color:#f0d9a8}',
      'html[data-chf-text="1"] [data-reader] p:not(.hy-vt),html[data-chf-text="1"] #vlist p:not(.hy-vt),html[data-chf-text="1"] .hy-wrap p:not(.hy-vt),html[data-chf-text="1"] .reading p:not(.hy-vt),html[data-chf-text="1"] .vprow{font-family:var(--chf-text),"Noto Naskh Arabic",serif!important}',
      'html[data-chf-verse="1"] #vlist .hy-vt,html[data-chf-verse="1"] .hy-v p,html[data-chf-verse="1"] .vstext{font-family:var(--chf-verse),"Noto Naskh Arabic",serif!important}',
      'html[data-chf-head="1"] #vlist .hy-sech,html[data-chf-head="1"] h1,html[data-chf-head="1"] h2,html[data-chf-head="1"] h3,html[data-chf-head="1"] h4{font-family:var(--chf-head),"Almarai700",serif!important}',
      '.ch-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:23px;line-height:1;color:#f7efe1;background:' + MAROON + ';border:1px solid ' + GOLD + ';box-shadow:0 12px 26px -14px rgba(103,32,53,.6),0 2px 6px rgba(103,32,53,.07);transition:transform .22s ease;-webkit-tap-highlight-color:transparent}',
      '.ch-fab.open .ch-f{transform:rotate(45deg)}',
      '.ch-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:transparent;z-index:9998;-webkit-tap-highlight-color:transparent}',
      '.ch-scrim[hidden]{display:none!important}',
      '.ch-orbs{position:absolute;left:0;bottom:60px;z-index:10000;display:grid;justify-content:center;justify-items:center;gap:10px 6px;padding:9px 9px 14px;border-radius:20px;background:' + CARD + ';border:1px solid ' + GOLD + ';box-shadow:0 14px 34px -18px rgba(103,32,53,.5);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}',
      '.ch-orbs[hidden]{display:none!important}',
      '.ch-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;margin:0;width:58px;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.ch-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:15px;font-weight:700;line-height:1;color:' + MAROON + ';background:#fffdf7;border:1px solid ' + GOLD + ';box-shadow:0 6px 14px -12px rgba(0,0,0,.35)}',
      '.ch-orb svg{width:21px;height:21px;display:block}',
      '.ch-c:active .ch-orb{transform:scale(.94)}',
      '.ch-c.on .ch-orb{background:' + MAROON + ';color:#fbf3e6;border-color:' + MAROON + '}',
      '.ch-lb{font-size:10px;font-weight:700;line-height:1.25;color:' + MAROON + ';text-align:center;max-width:58px;overflow-wrap:anywhere}',
      '.ch-pop{position:absolute;left:0;z-index:10001;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;border-radius:18px;background:' + CARD + ';border:1px solid rgba(201,163,86,.62);box-shadow:0 12px 28px -16px rgba(103,32,53,.65)}',
      '.ch-pop .ch-pt{font-size:10px;font-weight:700;color:' + MAROON + '}',
      '.ch-pop .whl{height:132px!important;width:84px!important;min-width:84px!important;max-width:84px!important;overflow-y:auto!important;overflow-x:hidden!important;color:' + MAROON + ';border:0!important;background:transparent!important;box-shadow:none!important;border-radius:14px}',
      '.ch-pop .whl .whl-in{padding:44px 0!important}',
      '.ch-pop .whl .whl-in>span{display:flex!important;align-items:center!important;justify-content:center!important;height:44px!important;line-height:44px!important;font-size:13.5px!important;font-weight:700!important;opacity:.6}',
      '.ch-pop .whl .whl-in>span.on{opacity:1!important}',
      'html[data-theme="dark"] .ch-orbs,html[data-theme="dark"] .ch-pop{background:#221b16;border-color:#8a6c2c}',
      'html[data-theme="dark"] .ch-orb{background:#2e251c;border-color:#8a6c2c;color:#f0d9a8}',
      'html[data-theme="dark"] .ch-lb,html[data-theme="dark"] .ch-pop .ch-pt{color:#f0d9a8}',
      'html[data-theme="dark"] .ch-pop .whl{color:#f0d9a8}',
      '@media (max-width:380px){.ch-orbs{gap:8px 8px;padding:7px 7px 12px}.ch-c{width:52px}.ch-orb{width:40px;height:40px}.ch-lb{font-size:9px;max-width:52px}}',
      '@media (max-height:430px){.ch-lb{display:none}}'
    ].join('');
    s.setAttribute('data-v', VER);
  }

  /* العناصر: أدوات + تابات السفر + أقسام المقدمة — كلها دواير بتنادي الأصل */
  function circleSpecs() {
    var out = [];
    out.push({ label: 'خط', ic: IC.font, kind: 'fonts' });
    var tb = document.getElementById('tb');
    if (tb) out.push({ el: tb, label: 'الوضع', ic: IC.moon, kind: 'tool', hide: tb });
    var sr = document.getElementById('pSrch');
    if (sr) out.push({ el: sr, label: 'البحث', ic: IC.search, kind: 'tool', hide: sr });
    /* ٣١ ديسمبر ٢٠٢٦ (بند «شيل التكبير والتباعد من الستارة»): بكرات الشريط العلوي
       بتختفي من الستارة، والتحكم بقى في دايرتَي «الحجم» و«التباعد» جوّه مزيد. */
    var hw = document.querySelector('.cu-row .barwhl') || document.querySelector('header .barwhl');
    if (hw) out.push({ label: 'الحجم', ic: IC.fs, kind: 'wheel', wheel: 'fs', hide: hw });
    out.push({ label: 'التباعد', ic: IC.lh, kind: 'wheel', wheel: 'lh' });
    out.push({ label: chipsHidden() ? 'إظهار الشيبات' : 'إخفاء الشيبات', ic: IC.eye, kind: 'toggle', on: chipsHidden() });
    /* ٢٨ ديسمبر ٢٠٢٦ (قرار أبونا): «الإصحاحات» و«مقدمة» مربعين في الصفحة، فمش داخلين في «مزيد». */
    var HIDE_TABS = { ch: 1, overview: 1 };
    var tabs = document.querySelectorAll('.booktabs [data-btab]');
    for (var i = 0; i < tabs.length; i++) {
      if (HIDE_TABS[tabs[i].getAttribute('data-btab')]) continue;
      out.push({ el: tabs[i], label: (tabs[i].textContent || '').trim(), ic: IC.tab, kind: 'tab', on: tabs[i].classList.contains('on'), row: tabs[i].closest('.booktabs') });
    }
    var chips = document.querySelectorAll('.toc .chip[data-jump]');
    for (var j = 0; j < chips.length; j++) {
      if ((chips[j].textContent || '').trim() === 'المقدمة') continue;
      out.push({ el: chips[j], label: (chips[j].textContent || '').trim(), ic: IC.sec, kind: 'sec', row: chips[j].closest('.toc') });
    }
    return out;
  }

  function ensureShell() {
    ensureCSS();
    if (FAB && FAB.isConnected) return;
    FAB = document.createElement('div'); FAB.className = 'ch-fab';
    var f = document.createElement('button'); f.type = 'button'; f.className = 'ch-f';
    f.setAttribute('aria-label', 'مزيد'); f.setAttribute('aria-expanded', 'false'); f.innerHTML = '···';
    f.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(); });
    SCRIM = document.createElement('button'); SCRIM.className = 'ch-scrim'; SCRIM.type = 'button';
    SCRIM.setAttribute('aria-label', 'إغلاق'); SCRIM.hidden = true;
    SCRIM.addEventListener('click', function (e) { e.preventDefault(); close(); });
    PANEL = document.createElement('div'); PANEL.className = 'ch-orbs'; PANEL.hidden = true;
    FAB.appendChild(PANEL); FAB.appendChild(f);
    document.body.appendChild(SCRIM); document.body.appendChild(FAB);
  }

  function cell(sp) {
    var c = document.createElement('button');
    c.type = 'button'; c.className = 'ch-c' + (sp.on ? ' on' : '');
    c.setAttribute('aria-label', sp.label);
    c.innerHTML = '<span class="ch-orb">' + SVG(sp.ic || IC.sec) + '</span><span class="ch-lb" aria-hidden="true">' + sp.label + '</span>';
    c.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (sp.kind === 'wheel') { togglePop(sp.wheel, c); return; }
      if (sp.kind === 'toggle') { setChips(!chipsHidden()); close(); return; }
      if (sp.kind === 'fonts') { openFonts(); return; }
      close();
      try { sp.el.click(); } catch (err) { }
    });
    return c;
  }

  /* ── بكرة الحجم والتباعد: نفس بكرة التطبيق المشتركة (BAWWhl) في كارت صغير جنب الدايرة ── */
  function textBridge() { return window.__chText || null; }
  function wheelVal(kind) {
    var b = textBridge();
    var cur = b ? b.get() : null;
    return cur ? (kind === 'fs' ? cur.zoom : cur.lh) : (kind === 'fs' ? 100 : 1.4);
  }
  function togglePop(kind, cellEl) {
    if (POP && popKind === kind) { closePop(); return; }
    closePop();
    if (!window.BAWWhl || !textBridge()) return;   /* مفيش جسر = مفيش بكرة شغالة */
    popKind = kind;
    POP = document.createElement('div');
    POP.className = 'ch-pop';
    var t = document.createElement('p'); t.className = 'ch-pt';
    t.textContent = kind === 'fs' ? 'حجم الخط' : 'تباعد الأسطر';
    var host = document.createElement('div');
    host.className = 'zrow zwhl';
    host.innerHTML = window.BAWWhl.html(kind, wheelVal(kind));
    POP.appendChild(t); POP.appendChild(host);
    FAB.appendChild(POP);
    window.BAWWhl.init(POP, function (k, v) {
      var b = textBridge(); if (!b) return;
      if (k === 'fs') b.setZoom(v); else b.setLh(v);
    });
    placePop();
  }
  function closePop() { if (POP && POP.parentNode) POP.parentNode.removeChild(POP); POP = null; popKind = null; }
  function placePop() {
    if (!POP || !PANEL) return;
    var ph = Math.round(PANEL.getBoundingClientRect().height) || 88;
    POP.style.bottom = Math.round(60 + ph + 8) + 'px';
  }

  /* ── لوحة الخطوط ── */
  var FONTS_EL = null, fTab = 'text';
  function closeFonts() { if (FONTS_EL && FONTS_EL.parentNode) FONTS_EL.parentNode.removeChild(FONTS_EL); FONTS_EL = null; }
  function openFonts() {
    closePop(); closeFonts();
    for (var i = 0; i < FONTS.length; i++) fFace(FONTS[i]);
    FONTS_EL = document.createElement('div');
    FONTS_EL.className = 'ch-fonts';
    FAB.appendChild(FONTS_EL);
    renderFonts();
    placeFonts();
  }
  function placeFonts() {
    if (!FONTS_EL || !PANEL) return;
    var ph = Math.round(PANEL.getBoundingClientRect().height) || 88;
    FONTS_EL.style.bottom = Math.round(60 + ph + 8) + 'px';
  }
  function renderFonts() {
    if (!FONTS_EL) return;
    var sel = fSel(), cur = sel[fTab] || '', h = '';
    h += '<div class="ch-ftabs">';
    var TABS = [['text', 'متن النص'], ['head', 'العنوان'], ['verse', 'الآية']];
    for (var t = 0; t < TABS.length; t++) {
      h += '<button type="button" class="ch-ftab' + (fTab === TABS[t][0] ? ' on' : '') + '" data-ft="' + TABS[t][0] + '">' + TABS[t][1] + '</button>';
    }
    h += '</div>';
    h += '<button type="button" class="ch-frow' + (cur ? '' : ' on') + '" data-fid=""><span class="ch-fck">' + (cur ? '' : '✓') + '</span><span class="ch-fnm">افتراضي</span><span class="ch-fpv">في البدء كان الكلمة</span><span class="ch-fsz">—</span></button>';
    for (var i = 0; i < FONTS.length; i++) {
      var f = FONTS[i];
      h += '<button type="button" class="ch-frow' + (cur === f.id ? ' on' : '') + '" data-fid="' + f.id + '">'
        + '<span class="ch-fck">' + (cur === f.id ? '✓' : '') + '</span>'
        + '<span class="ch-fnm">' + f.nm + '</span>'
        + '<span class="ch-fpv" style="font-family:\'' + f.fam + '\',serif">في البدء كان الكلمة</span>'
        + '<span class="ch-fsz">' + f.sz + '</span></button>';
    }
    FONTS_EL.innerHTML = h;
    FONTS_EL.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      if (b.getAttribute('data-ft')) { fTab = b.getAttribute('data-ft'); renderFonts(); return; }
      if (b.hasAttribute('data-fid')) {
        var v = fSel();
        var id = b.getAttribute('data-fid');
        if (id) { v[fTab] = id; fFace(fById(id)); } else { delete v[fTab]; }
        try { localStorage.setItem(FONTS_KEY, JSON.stringify(v)); } catch (e) { }
        applyFonts();
        renderFonts();
      }
    }, true);
  }

  function render() {
    var specs = circleSpecs();
    if (!specs.length) { if (FAB) FAB.hidden = true; return; }
    ensureShell();
    FAB.hidden = false;
    fitFab();
    /* ٣١ ديسمبر ٢٠٢٦: دواير التطبيقات (family-nav) بتتحط في نفس اللوحة — بنحتفظ بيها
       وإحنا بنعيد بناء دواير إصحاح، وإلا كانت بتتمسح مع كل إعادة رسم. */
    var keep = [].slice.call(PANEL.querySelectorAll(':scope > .fn-c'));
    PANEL.innerHTML = '';
    for (var ki = 0; ki < keep.length; ki++) PANEL.appendChild(keep[ki]);
    var cols = specs.length <= 4 ? specs.length : (specs.length <= 6 ? 3 : 4);
    PANEL.style.gridTemplateColumns = 'repeat(' + cols + ', 58px)';
    for (var i = 0; i < specs.length; i++) {
      var sp = specs[i];
      PANEL.appendChild(cell(sp));
      if (sp.row) sp.row.style.setProperty('display', 'none', 'important');
      if (sp.hide) {
        sp.hide.style.setProperty('display', 'none', 'important');
        var hc = sp.hide.closest('.cu-cell');
        if (hc) hc.style.setProperty('display', 'none', 'important');
      }
    }
    /* أي خلية في الشريط فضيت بعد النقل بتتشال من التخطيط */
    var cells = document.querySelectorAll('.cu-row > .cu-cell');
    for (var ci = 0; ci < cells.length; ci++) {
      var kids = cells[ci].children, live = 0;
      for (var kj = 0; kj < kids.length; kj++) {
        var st = getComputedStyle(kids[kj]);
        if (st.display !== 'none' && kids[kj].getBoundingClientRect().width > 0) live++;
      }
      if (!kids.length || live === 0) cells[ci].style.setProperty('display', 'none', 'important');
    }
    if (open) { placePop(); placeFonts(); }
  }

  function barH() {
    /* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): نقيس أي شريط سفلي ثابت
       ظاهر (زي شريط «نزّل الكتاب المقدس») والزر يقعد فوقه بـ١٠px — ويتحرك معاه لو ظهر/اختفى. */
    var H = window.innerHeight, best = 0, els = document.querySelectorAll('body *');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.nodeType !== 1 || (e.matches && e.matches('.ch-fab'))) continue;
      var cn = '' + (e.className && e.className.baseVal === undefined ? e.className : '');
      if (/ch-orbs|ch-pop|ch-scrim/.test(cn)) continue;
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
  function fitFab() {
    if (!FAB) return;
    var b = barH();
    window.__fabB = b;
    /* ٢ يناير ٢٠٢٧ (عيب مقيس: إزاحة تخطيط 0.008 على ٣٩٠ و0.002 على ٨٢٠):
       الزر كان بيتحرك بتغيير bottom، وده إزاحة تخطيط في CLS. المكان واحد بصريًا،
       بس بنحرّكه بـtransform — الـCLS مابيحسبش transform. */
    var target = b ? b + 10 : 10;
    FAB.style.setProperty('bottom', FAB_BASE + 'px', 'important');
    FAB.style.setProperty('transform', 'translateY(-' + (target - FAB_BASE) + 'px)', 'important');
    FAB.style.setProperty('left', '10px', 'important');
  }

  /* ٢٨ ديسمبر ٢٠٢٦ (طلب أبونا: «أو فراغات بلا داعي تلغى» + توسيط) — كارت «مقدمة السفر» */
  function fitIntro() {
    var o = document.getElementById('opc');
    if (!o) return;
    var leaves = o.querySelectorAll('.pck, .pcn, .pcgo');
    if (!leaves.length) return;
    o.style.setProperty('width', 'auto', 'important');
    var mx = 0;
    for (var i = 0; i < leaves.length; i++) {
      try {
        var r = document.createRange();
        r.selectNodeContents(leaves[i]);
        var w = r.getBoundingClientRect().width;
        if (w > mx) mx = w;
      } catch (e) { }
    }
    if (!mx) return;
    var host = o.parentElement ? o.parentElement.clientWidth : window.innerWidth;
    var target = Math.min(host, Math.ceil(mx) + 20);
    o.style.setProperty('width', target + 'px', 'important');
    o.style.setProperty('max-width', '100%', 'important');
    o.style.setProperty('padding-left', '10px', 'important');
    o.style.setProperty('padding-right', '10px', 'important');
    o.style.setProperty('margin-left', 'auto', 'important');
    o.style.setProperty('margin-right', 'auto', 'important');
    o.style.setProperty('justify-content', 'center', 'important');
    o.style.setProperty('text-align', 'center', 'important');
  }

  function toggle() { if (open) close(); else openPanel(); }
  function openPanel() {
    render();
    PANEL.hidden = false; SCRIM.hidden = false; open = true;
    FAB.classList.add('open');
    var f = FAB.querySelector('.ch-f'); if (f) f.setAttribute('aria-expanded', 'true');
  }
  function close() {
    closePop(); closeFonts();
    if (PANEL) PANEL.hidden = true;
    if (SCRIM) SCRIM.hidden = true;
    open = false;
    if (FAB) {
      FAB.classList.remove('open');
      var f = FAB.querySelector('.ch-f'); if (f) f.setAttribute('aria-expanded', 'false');
    }
  }

  /* ٣٠ ديسمبر ٢٠٢٦ (قرار أبونا: «الزيادة على الشمال شيله»): الزر العائم في صفحة السفر بس. */
  function isChapterPage() { return /^#\/b\/[^\/]+\/[^\/]+/.test(location.hash || ''); }
  function dropShell() {
    close();
    try { if (FAB && FAB.parentNode) FAB.parentNode.removeChild(FAB); } catch (e) { }
    try { if (SCRIM && SCRIM.parentNode) SCRIM.parentNode.removeChild(SCRIM); } catch (e) { }
    FAB = PANEL = SCRIM = POP = null; popKind = null;
  }
  function refresh() {
    try {
      if (isChapterPage()) { dropShell(); return; }
      ensureShell(); render(); fitIntro(); if (open) placePop();
    } catch (e) { }
  }
  function start() {
    var n = 0, iv = setInterval(function () { refresh(); if (++n > 40) clearInterval(iv); }, 400);
    refresh();
    try {
      var mo = new MutationObserver(function (muts) {
        /* تغييرات لوحتنا نفسها مش سبب لإعادة رسم — وإلا دخلنا في حلقة لا تنتهي */
        var outside = false;
        for (var mi = 0; mi < muts.length; mi++) {
          var t = muts[mi].target;
          if (!(FAB && FAB.contains(t))) { outside = true; break; }
        }
        if (!outside) return;
        clearTimeout(moT); moT = setTimeout(refresh, 120);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    window.addEventListener('resize', function () { setTimeout(refresh, 100); }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
