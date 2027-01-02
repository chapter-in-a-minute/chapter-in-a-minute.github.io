/* ===== إصحاح: الخط واللون — تشغيل محفوظ على أي صفحة (٢ يناير ٢٠٢٧) =====
   ch-more.js بيتشال من صفحة القراءة (dropShell)، فكان applyFonts() ما بيشتغلش
   هناك: الاختيار بيتحفظ في localStorage لكن الخط ما بيتغيّرش ولا بيفضل بعد reload.
   الملف ده بسيط ومستقل: بيقرأ الاختيار، ويحقن @font-face + قواعد الأدوار،
   وبيشتغل على أي صفحة من غير ما يعتمد على شل «مزيد».

   ٢ يناير ٢٠٢٧ (قرار أبونا): تاب واحد «الخط» في «مزيد» فيه
   سمك الخط · حجم الخط · التباعد · تغيير الفونت · تغيير اللون.
   الفونت واللون والسمك لكل دور على حدة (متن النص · العنوان · الآية)،
   وكل اختيار بيتحفظ ويفضل بعد إغلاق التطبيق، و«افتراضي» بيرجّع الأصل.
   اللون في الوضع الليلي بيتفتّح/بيتغمّق بنفس الدرجة لحد ما يبقى مقروء. */
(function () {
  'use strict';
  var KEY = 'ch.fonts', CKEY = 'ch.colors', WKEY = 'ch.weights';
  var FONTS = {
    cairo: { nm: 'كايرو', fam: 'CHF Cairo', file: '/chapter/fonts/cairo-arabic-700.woff2', w: '700' },
    almarai: { nm: 'المراعي', fam: 'CHF Almarai', file: '/chapter/fonts/almarai-700.woff2', w: '700' },
    amiri: { nm: 'أميري', fam: 'CHF Amiri', file: '/chapter/fonts/amiri-arabic-400.woff2', w: '400' },
    naskh: { nm: 'نوتو نسخ', fam: 'CHF Naskh', file: '/chapter/fonts/naskh.woff2', w: '400 700' }
  };
  var PAL = [
    { id: 'ink', nm: 'أسود', c: '#141210' }, { id: 'gray', nm: 'رمادي', c: '#55504b' },
    { id: 'brown', nm: 'بني', c: '#6b4a2f' }, { id: 'maroon', nm: 'نبيتي', c: '#672035' },
    { id: 'red', nm: 'أحمر', c: '#b3261e' }, { id: 'orange', nm: 'برتقالي', c: '#b4531f' },
    { id: 'green', nm: 'أخضر', c: '#1e6b45' }, { id: 'teal', nm: 'تركوازي', c: '#0f6b6b' },
    { id: 'blue', nm: 'أزرق', c: '#1b4f8a' }, { id: 'purple', nm: 'بنفسجي', c: '#5b3a8e' }
  ];
  /* ٢ يناير ٢٠٢٧ (قياس): كل خط من الأربعة بوزن واحد، فالعريض بيتعمل بتسميك الحرف. */
  var WTS = [{ id: '700', nm: 'عريض' }];
  var CSS_ID = 'chf-boot-css';
  var MAROON = '#672035', GOLD = '#c9a356', CARD = '#fffdf7';
  var ROLES = [['text', 'متن النص'], ['head', 'العنوان'], ['verse', 'الآية']];
  var TOOLS = [['wt', 'سمك'], ['fs', 'حجم'], ['lh', 'تباعد'], ['ff', 'فونت'], ['col', 'لون']];
  var MAP = {
    text: '[data-reader] p:not(.hy-vt), #vlist p:not(.hy-vt), .hy-wrap p:not(.hy-vt), .reading p:not(.hy-vt), .vprow',
    verse: '#vlist .hy-vt, .hy-v p, .vstext',
    head: '#vlist .hy-sech, h1, h2, h3, h4'
  };

  function read(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function sel() { return read(KEY); }
  function cSel() { return read(CKEY); }
  function wSel() { return read(WKEY); }
  function palById(id) { for (var i = 0; i < PAL.length; i++) if (PAL[i].id === id) return PAL[i]; return null; }
  function wtById(id) { for (var i = 0; i < WTS.length; i++) if (WTS[i].id === id) return WTS[i]; return null; }

  function face(id) {
    var f = FONTS[id]; if (!f) return;
    if (document.getElementById('chf-b-' + id)) return;
    var st = document.createElement('style'); st.id = 'chf-b-' + id;
    st.textContent = "@font-face{font-family:'" + f.fam + "';font-style:normal;font-weight:" + f.w + ";font-display:swap;src:url('" + f.file + "') format('woff2')}";
    (document.head || document.documentElement).appendChild(st);
  }
  function rules() {
    if (document.getElementById(CSS_ID)) return;
    var st = document.createElement('style'); st.id = CSS_ID;
    st.textContent =
      (function () { var o = '', l = TXT_SEL.split(','); for (var i = 0; i < l.length; i++) o += 'html[data-chf-text="1"] ' + l[i] + '{font-family:var(--chf-text),"Noto Naskh Arabic",serif!important}'; return o; })() +
      'html[data-chf-verse="1"] #vlist .hy-vt,html[data-chf-verse="1"] .hy-v p,html[data-chf-verse="1"] .vstext{font-family:var(--chf-verse),"Noto Naskh Arabic",serif!important}' +
      'html[data-chf-head="1"] #vlist .hy-sech,html[data-chf-head="1"] h1,html[data-chf-head="1"] h2,html[data-chf-head="1"] h3,html[data-chf-head="1"] h4{font-family:var(--chf-head),"Almarai700",serif!important}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ── حسابات اللون: تباين مع الخلفية الفعلية ── */
  function parseRGB(s) {
    var m = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/.exec(String(s || ''));
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4] };
  }
  function fromHex(h) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(h || '').trim());
    if (!m) return null;
    var n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  function lin(c) { c = c / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function lum(p) { return 0.2126 * lin(p.r) + 0.7152 * lin(p.g) + 0.0722 * lin(p.b); }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function rgbCss(p) { return 'rgb(' + Math.round(p.r) + ',' + Math.round(p.g) + ',' + Math.round(p.b) + ')'; }
  function toHsl(p) {
    var r = p.r / 255, g = p.g / 255, b = p.b / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0, s = 0, l = (mx + mn) / 2;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: h, s: s, l: l };
  }
  function fromHsl(o) {
    function t(p, q, x) { if (x < 0) x += 1; if (x > 1) x -= 1; if (x < 1 / 6) return p + (q - p) * 6 * x; if (x < 1 / 2) return q; if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6; return p; }
    var h = o.h, s = o.s, l = o.l, r, g, b;
    if (!s) { r = g = b = l; }
    else { var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; r = t(p, q, h + 1 / 3); g = t(p, q, h); b = t(p, q, h - 1 / 3); }
    return { r: r * 255, g: g * 255, b: b * 255, a: 1 };
  }
  function avgPaint(str) {
    var found = [], re = /rgba?\([^)]+\)/g, m;
    while ((m = re.exec(str))) { var p = parseRGB(m[0]); if (p && p.a > 0.05) found.push(p); }
    var hx = /#[0-9a-f]{3,6}\b/gi, hm;
    while ((hm = hx.exec(str))) { var q = fromHex(hm[0]); if (q) found.push(q); }
    if (!found.length) return null;
    var r = 0, g = 0, b = 0;
    for (var i = 0; i < found.length; i++) { r += found[i].r; g += found[i].g; b += found[i].b; }
    return { r: r / found.length, g: g / found.length, b: b / found.length, a: 1 };
  }
  var surfCache = new WeakMap(), sigNow = '';
  function sig() {
    var de = document.documentElement, b = '';
    try { b = getComputedStyle(document.body).backgroundColor; } catch (e) { }
    return (de.getAttribute('data-theme') || '') + '|' + b;
  }
  function surfaceOf(el) {
    var hit = surfCache.get(el);
    if (hit && hit.sig === sigNow) return hit.rgb;
    var node = el, found = null;
    while (node && node.nodeType === 1) {
      var cs; try { cs = getComputedStyle(node); } catch (e) { break; }
      var bg = parseRGB(cs.backgroundColor);
      if (bg && bg.a > 0.05) { found = bg; break; }
      if (cs.backgroundImage && cs.backgroundImage !== 'none') { var av = avgPaint(cs.backgroundImage); if (av) { found = av; break; } }
      node = node.parentElement;
    }
    if (!found) found = { r: 255, g: 255, b: 255, a: 1 };
    surfCache.set(el, { sig: sigNow, rgb: found });
    return found;
  }
  function fit(rgb, surf) {
    if (contrast(rgb, surf) >= 4.5) return rgbCss(rgb);
    var lightSurface = lum(surf) > 0.4, o = toHsl(rgb);
    for (var i = 0; i < 50; i++) {
      o.l += lightSurface ? -0.02 : 0.02;
      if (o.l <= 0) { o.l = 0; return rgbCss(fromHsl(o)); }
      if (o.l >= 1) { o.l = 1; return rgbCss(fromHsl(o)); }
      var c = fromHsl(o);
      if (contrast(c, surf) >= 4.5) return rgbCss(c);
    }
    return lightSurface ? 'rgb(20,18,16)' : 'rgb(247,239,225)';
  }

  /* ── تطبيق الخط (زي الأول) ── */
  function applyFonts() {
    try { rules(); } catch (e) { }
    var v = sel(), r = document.documentElement;
    ['text', 'verse', 'head'].forEach(function (k) {
      var f = FONTS[v[k]];
      if (f) { face(v[k]); r.style.setProperty('--chf-' + k, "'" + f.fam + "'"); r.setAttribute('data-chf-' + k, '1'); }
      else { r.style.removeProperty('--chf-' + k); r.removeAttribute('data-chf-' + k); }
    });
  }

  /* ── تطبيق اللون والسمك على عناصر حقيقية ──
     ٢ يناير ٢٠٢٧: إصحاح بيمسح الستايل المضمّن من على عناصر الآية مع كل رسم،
     فاللون بيطلع في ورقة CSS بمتغيّر + !important (نفس طريقة الخط اللي شغالة). */
  var CCOL = 'chc-css';
  /* ٢ يناير ٢٠٢٧ (طلب أبونا ١٢:٢٢): اللون كان بيتحط على الحاوية بس، والنص جوه عناصر ليها لون ثابت،
     فما كانش بيبان. بقى بينزل على الحاويات وعلى أي عنصر نص جواها، ما عدا رقم الآية (.in)
     والشارات اللي ليها خلفية بلونها (.vchip وأي class فيه chip/badge/tag/num). */
  var TXT_SEL = '[data-reader] p:not(.hy-vt),#vlist p:not(.hy-vt),.hy-wrap p:not(.hy-vt),.reading p:not(.hy-vt),.vprow,.kjvt,.ix,.withd,.cap,.rf';
  var VRS_SEL = '#vlist .hy-vt,.hy-v p,.vstext';
  var HED_SEL = '#vlist .hy-sech,h1,h2,h3,h4';
  var SKIP_C = ':not(.in):not([class*="chip"]):not([class*="badge"]):not([class*="tag"]):not([class*="num"])';
  function colourCss(attr, v, sel) {
    var pre = 'html[' + attr + '="1"] ', out = '', list = sel.split(',');
    for (var i = 0; i < list.length; i++) out += pre + list[i] + '{color:var(' + v + ')!important}';
    var kids = list.map(function (s) { return s + ' *' + SKIP_C; }).join(',');
    return out + pre + kids + '{color:var(' + v + ')!important}';
  }

  function colourRules() {
    if (document.getElementById(CCOL)) return;
    var st = document.createElement('style'); st.id = CCOL;
    st.textContent =
      colourCss('data-chc-text', '--chc-text', TXT_SEL) +
      colourCss('data-chc-verse', '--chc-verse', VRS_SEL) +
      colourCss('data-chc-head', '--chc-head', HED_SEL) +
      'html[data-chw-text="1"] [data-reader] p:not(.hy-vt),html[data-chw-text="1"] #vlist p:not(.hy-vt),html[data-chw-text="1"] .vprow{font-weight:var(--chw-text)!important}' +
      'html[data-chw-verse="1"] #vlist .hy-vt,html[data-chw-verse="1"] .vstext{font-weight:var(--chw-verse)!important}' +
      'html[data-chw-head="1"] #vlist .hy-sech,html[data-chw-head="1"] h1,html[data-chw-head="1"] h2,html[data-chw-head="1"] h3,html[data-chw-head="1"] h4{font-weight:var(--chw-head)!important}' +
      'html[data-chws-text="1"] [data-reader] p:not(.hy-vt),html[data-chws-text="1"] #vlist p:not(.hy-vt),html[data-chws-text="1"] .vprow{-webkit-text-stroke-width:var(--chw-stroke-text)!important;-webkit-text-stroke-color:var(--chw-stroke-color-text)!important;paint-order:stroke fill}' +
      'html[data-chws-verse="1"] #vlist .hy-vt,html[data-chws-verse="1"] .vstext{-webkit-text-stroke-width:var(--chw-stroke-verse)!important;-webkit-text-stroke-color:var(--chw-stroke-color-verse)!important;paint-order:stroke fill}' +
      'html[data-chws-head="1"] #vlist .hy-sech,html[data-chws-head="1"] h1,html[data-chws-head="1"] h2,html[data-chws-head="1"] h3,html[data-chws-head="1"] h4{-webkit-text-stroke-width:var(--chw-stroke-head)!important;-webkit-text-stroke-color:var(--chw-stroke-color-head)!important;paint-order:stroke fill}';
    (document.head || document.documentElement).appendChild(st);
  }
  function pageSurface() {
    var b = (document.body && document.body.nodeType === 1) ? getComputedStyle(document.body).backgroundColor : '';
    var p = parseRGB(b);
    if (p && p.a > 0.05) return p;
    var d = parseRGB(getComputedStyle(document.documentElement).backgroundColor);
    if (d && d.a > 0.05) return d;
    return { r: 255, g: 255, b: 255, a: 1 };
  }
  function applyColour() {
    sigNow = sig();
    colourRules();
    var r = document.documentElement, c = cSel(), w = wSel(), surf = pageSurface();
    ['text', 'head', 'verse'].forEach(function (k) {
      var p = palById(c[k]), wt = wtById(w[k]) ? w[k] : '';
      if (p) { r.style.setProperty('--chc-' + k, fit(fromHex(p.c), surf)); r.setAttribute('data-chc-' + k, '1'); }
      else { r.style.removeProperty('--chc-' + k); r.removeAttribute('data-chc-' + k); }
      if (wt) { r.style.setProperty('--chw-' + k, wt); r.setAttribute('data-chw-' + k, '1'); }
      else { r.style.removeProperty('--chw-' + k); r.removeAttribute('data-chw-' + k); }
      /* تسميك الحرف للعريض — بيشتغل مع أي خط حتى لو مالوش وزن تقيل */
      if (wt && sel()[k]) {
        r.style.setProperty('--chw-stroke-' + k, '0.35px');
        r.style.setProperty('--chw-stroke-color-' + k, 'currentColor');
        r.setAttribute('data-chws-' + k, '1');
      } else { r.style.removeProperty('--chw-stroke-' + k); r.removeAttribute('data-chws-' + k); }
    });
  }
  function apply() { applyFonts(); applyColour(); }

  /* ── الورقة: دواير «مزيد» في إصحاح ── */
  var SHEET = null, tool = 'ff', role = 'text', moved = { fs: [], lh: [] }, ready = false, addCellT = 0;

  function css() {
    if (document.getElementById('chx-css')) return;
    var s = document.createElement('style'); s.id = 'chx-css';
    s.textContent = [
      '.chx-sheet{position:absolute;left:0;z-index:10005;width:calc(100vw - 24px);max-width:334px;max-height:calc(100vh - 96px);overflow-y:auto;overscroll-behavior:contain;padding:10px;border-radius:18px;background:' + CARD + ';border:1px solid ' + GOLD + ';box-shadow:0 16px 36px -18px rgba(103,32,53,.55);display:flex;flex-direction:column;gap:7px;direction:rtl;box-sizing:border-box}',
      '.chx-sheet[hidden]{display:none!important}',
      '.chx-tabs{display:flex;gap:6px}',
      '.chx-tab{flex:1;min-width:0;min-height:36px;padding:0 2px;border-radius:13px;border:1px solid rgba(201,163,86,.55);background:#fffdf7;color:' + MAROON + ';font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.chx-tab.on{background:' + MAROON + ';color:#fbf3e6;border-color:' + MAROON + '}',
      '.chx-roles .chx-tab{min-height:32px;font-size:11.5px;border-style:dashed}',
      '.chx-row{display:flex;align-items:center;gap:8px;width:100%;min-height:46px;padding:6px 10px;border-radius:14px;border:1px solid rgba(201,163,86,.45);background:#fffdf7;font-family:inherit;text-align:right;cursor:pointer}',
      '.chx-row.on{border-color:' + MAROON + ';box-shadow:inset 0 0 0 1px ' + MAROON + '}',
      '.chx-ck{width:14px;flex:0 0 14px;color:' + MAROON + ';font-size:13px;font-weight:800}',
      '.chx-nm{flex:0 0 auto;font-size:12.5px;font-weight:700;color:' + MAROON + '}',
      '.chx-pv{flex:1 1 auto;font-size:16px;line-height:1.5;color:#2a2020;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}',
      '.chx-sz{flex:0 0 auto;font-size:10.5px;color:#8a7a63}',
      '.chx-grid{display:flex;flex-wrap:wrap;gap:6px}',
      '.chx-sw{display:flex;align-items:center;justify-content:center;gap:6px;flex:1 1 calc(33.333% - 6px);min-width:0;min-height:42px;padding:4px 7px;border-radius:12px;border:1px solid rgba(201,163,86,.45);background:#fffdf7;font-family:inherit;cursor:pointer}',
      '.chx-sw.on{border-color:' + MAROON + ';box-shadow:inset 0 0 0 1px ' + MAROON + '}',
      '.chx-dot{width:18px;height:18px;flex:0 0 18px;border-radius:50%;border:1px solid rgba(0,0,0,.18);display:grid;place-items:center;font-size:11px;font-weight:800;color:#fff}',
      '.chx-def{background:conic-gradient(#b3261e,#1b4f8a,#1e6b45,#b3261e);color:#fff}',
      '.chx-nm2{font-size:11.5px;font-weight:700;color:' + MAROON + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.chx-prev{padding:8px 6px;border-radius:12px;border:1px dashed rgba(201,163,86,.55);background:#fff;text-align:center;font-size:16px;line-height:1.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.chx-wsw{flex:1 1 calc(33.333% - 6px);min-height:44px;border-radius:12px;border:1px solid rgba(201,163,86,.45);background:#fffdf7;color:#2a2020;font-family:inherit;font-size:13px;cursor:pointer}',
      '.chx-wsw.on{border-color:' + MAROON + ';box-shadow:inset 0 0 0 1px ' + MAROON + '}',
      '.chx-cells{display:flex;justify-content:center;align-items:flex-start;gap:14px;flex-wrap:wrap;padding:6px 0 2px}',
      '.chx-hint{font-size:11px;line-height:1.5;color:#8a7a63;text-align:center;margin:0}',
      'html[data-theme="dark"] .chx-sheet{background:#221b16;border-color:#8a6c2c}',
      'html[data-theme="dark"] .chx-tab,html[data-theme="dark"] .chx-row,html[data-theme="dark"] .chx-sw,html[data-theme="dark"] .chx-wsw{background:#2e251c;color:#f0d9a8;border-color:rgba(240,217,168,.35)}',
      'html[data-theme="dark"] .chx-tab.on{background:' + MAROON + ';color:#fbf3e6}',
      'html[data-theme="dark"] .chx-nm,html[data-theme="dark"] .chx-nm2,html[data-theme="dark"] .chx-ck{color:#f0d9a8}',
      'html[data-theme="dark"] .chx-prev{background:#1a1410;border-color:rgba(240,217,168,.3)}',
      'html[data-theme="dark"] .chx-hint{color:#c8b48a}',
      '@media (max-width:360px){.chx-sheet{padding:8px;gap:6px}.chx-sw,.chx-wsw{flex:1 1 calc(50% - 6px)}.chx-tab{font-size:11px;min-height:34px}}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }

  function panel() { return document.querySelector('.ch-orbs'); }
  function fab() { return document.querySelector('.ch-fab'); }

  /* بنلمّ أدوات الحجم والتباعد من اللوحة (نفس العناصر ونفس ربطها) */
  function collect() {
    var p = panel(); if (!p) return;
    ['fs', 'lh'].forEach(function (k) { moved[k] = moved[k].filter(function (c) { return c && c.isConnected; }); });
    var cells = p.querySelectorAll('.ch-c');
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i], lb = (c.getAttribute('aria-label') || c.textContent || '').trim();
      var k2 = /الحجم/.test(lb) ? 'fs' : (/التباعد/.test(lb) ? 'lh' : '');
      if (!k2) continue;
      if (moved[k2].indexOf(c) < 0) moved[k2].push(c);
      c.setAttribute('data-chx-moved', k2);
      c.style.setProperty('display', 'none', 'important');
    }
  }

  function moveInto(host, k) {
    if (!host) return;
    host.innerHTML = '';
    var list = moved[k] || [];
    if (!list.length) {
      var p = document.createElement('p'); p.className = 'chx-hint';
      p.textContent = 'التطبيق ده مفيهوش تحكم في ' + (k === 'fs' ? 'حجم الخط' : 'التباعد') + '.';
      host.appendChild(p); return;
    }
    list.forEach(function (c) {
      if (!c.isConnected) return;
      c.style.setProperty('display', 'flex', 'important');
      host.appendChild(c);
    });
  }

  function preview() {
    var v = sel()[role], c = palById(cSel()[role]), w = wtById(wSel()[role]), f = FONTS[v];
    var st = '';
    if (f) st += "font-family:'" + f.fam + "',serif;";
    if (w) st += 'font-weight:' + w.id + ';';
    if (c) st += 'color:' + fit(fromHex(c.c), surfaceOf(SHEET || document.body)) + ';';
    return '<div class="chx-prev" style="' + st + '">في البدء كان الكلمة</div>';
  }

  function render() {
    if (!SHEET) return;
    var h = '<div class="chx-tabs">';
    for (var i = 0; i < TOOLS.length; i++) {
      var k = TOOLS[i][0];
      if (k === 'fs' && !moved.fs.length) continue;
      if (k === 'lh' && !moved.lh.length) continue;
      h += '<button type="button" class="chx-tab' + (tool === k ? ' on' : '') + '" data-tool="' + k + '">' + TOOLS[i][1] + '</button>';
    }
    h += '</div>';
    if (tool === 'fs' || tool === 'lh') {
      h += '<div class="chx-cells" data-host="' + tool + '"></div>';
      h += '<p class="chx-hint">' + (tool === 'fs' ? 'اضغط الأداة واختار المقاس' : 'اضغط الأداة واختار التباعد') + '</p>';
    } else {
      h += '<div class="chx-tabs chx-roles">';
      for (var r = 0; r < ROLES.length; r++) h += '<button type="button" class="chx-tab' + (role === ROLES[r][0] ? ' on' : '') + '" data-role="' + ROLES[r][0] + '">' + ROLES[r][1] + '</button>';
      h += '</div>';
      if (tool === 'ff') {
        var cur = sel()[role] || '';
        h += '<button type="button" class="chx-row' + (cur ? '' : ' on') + '" data-f=""><span class="chx-ck">' + (cur ? '' : '✓') + '</span><span class="chx-nm">افتراضي</span><span class="chx-pv">في البدء كان الكلمة</span><span class="chx-sz">—</span></button>';
        for (var id in FONTS) {
          var f = FONTS[id];
          h += '<button type="button" class="chx-row' + (cur === id ? ' on' : '') + '" data-f="' + id + '"><span class="chx-ck">' + (cur === id ? '✓' : '') + '</span><span class="chx-nm">' + f.nm + '</span><span class="chx-pv" style="font-family:\'' + f.fam + '\',serif">في البدء كان الكلمة</span><span class="chx-sz">—</span></button>';
        }
      } else if (tool === 'col') {
        var cc = cSel()[role] || '';
        h += preview();
        h += '<div class="chx-grid"><button type="button" class="chx-sw' + (cc ? '' : ' on') + '" data-c=""><span class="chx-dot chx-def">' + (cc ? '' : '✓') + '</span><span class="chx-nm2">افتراضي</span></button>';
        for (var q = 0; q < PAL.length; q++) {
          var pc = PAL[q];
          h += '<button type="button" class="chx-sw' + (cc === pc.id ? ' on' : '') + '" data-c="' + pc.id + '"><span class="chx-dot" style="background:' + pc.c + '">' + (cc === pc.id ? '✓' : '') + '</span><span class="chx-nm2">' + pc.nm + '</span></button>';
        }
        h += '</div>';
      } else if (tool === 'wt') {
        var cw = wSel()[role] || '';
        h += preview();
        h += '<div class="chx-grid"><button type="button" class="chx-wsw' + (cw ? '' : ' on') + '" data-w="">افتراضي</button>';
        for (var z = 0; z < WTS.length; z++) h += '<button type="button" class="chx-wsw' + (cw === WTS[z].id ? ' on' : '') + '" data-w="' + WTS[z].id + '" style="font-weight:' + WTS[z].id + '">' + WTS[z].nm + '</button>';
        h += '</div>';
      }
    }
    SHEET.innerHTML = h;
    if (tool === 'fs' || tool === 'lh') moveInto(SHEET.querySelector('[data-host]'), tool);
  }

  function placeSheet() {
    if (!SHEET || SHEET.hidden) return;
    var p = panel(), f = fab();
    var ph = p ? Math.round(p.getBoundingClientRect().height) : 88;
    var vh = window.innerHeight;
    var fabBottom = f ? f.getBoundingClientRect().bottom : vh - 10;
    /* الـbottom هنا نسبي للزر العائم مش للشاشة — فبنحسب مكان حرف الورقة في الشاشة الأول */
    var want = 60 + ph + 8;
    var sheetBottomY = fabBottom - want;
    SHEET.style.maxHeight = Math.max(160, sheetBottomY - 12) + 'px';
    var h = SHEET.offsetHeight;
    var topY = sheetBottomY - h;
    if (topY < 8) sheetBottomY = 8 + h;
    SHEET.style.bottom = Math.round(fabBottom - sheetBottomY) + 'px';
  }

  function openSheet() {
    css(); collect();
    var f = fab(); if (!f) return;
    if (!SHEET) {
      SHEET = document.createElement('div');
      SHEET.className = 'chx-sheet';
      f.appendChild(SHEET);
      SHEET.addEventListener('click', onClick, true);
    }
    SHEET.hidden = false;
    render(); placeSheet();
  }
  function closeSheet() { if (SHEET) SHEET.hidden = true; }

  function onClick(ev) {
    if (ev.target.closest('[data-chx-moved]') || ev.target.closest('[data-host]')) {
      /* الأداة المنقولة بتفتح بكرة إصحاح نفسها — بنقفل الورقة عشان البكرة تبان */
      setTimeout(function () { closeSheet(); }, 0);
      return;
    }
    var b = ev.target.closest('button'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    if (b.getAttribute('data-tool')) { tool = b.getAttribute('data-tool'); if (tool === 'fs' || tool === 'lh') collect(); render(); return; }
    if (b.getAttribute('data-role')) { role = b.getAttribute('data-role'); render(); return; }
    if (b.hasAttribute('data-f')) {
      var v = sel(), id = b.getAttribute('data-f');
      if (id) { v[role] = id; face(id); } else delete v[role];
      write(KEY, v); apply(); render(); return;
    }
    if (b.hasAttribute('data-c')) {
      var c = cSel(), cid = b.getAttribute('data-c');
      if (cid) c[role] = cid; else delete c[role];
      write(CKEY, c); apply(); render(); return;
    }
    if (b.hasAttribute('data-w')) {
      var w = wSel(), wid = b.getAttribute('data-w');
      if (wid) w[role] = wid; else delete w[role];
      write(WKEY, w); apply(); render(); return;
    }
  }

  /* دايرة «الخط» في لوحة مزيد — بدل دايرة «خط» القديمة، مفيش تكرار */
  function dropApps(p) {
    if (!p) return;
    var cells = p.querySelectorAll('button, a');
    for (var i = 0; i < cells.length; i++) {
      var t = (cells[i].getAttribute('aria-label') || cells[i].textContent || '').replace(/\s+/g, ' ').trim();
      if (/^التطبيقات$/.test(t) || /التطبيقات الثلاثة/.test(t) || cells[i].classList.contains('fn-c')) {
        try { cells[i].parentNode.removeChild(cells[i]); } catch (e) { }
      }
    }
  }

  function watchPanel(p) {
    if (!p || p.__chxWatch) return;
    p.__chxWatch = 1;
    try {
      new MutationObserver(function () { dropApps(p); try { collect(); } catch (e) { } }).observe(p, { childList: true });
    } catch (e) { }
  }

  function addCell() {
    var p = panel(); if (!p) return;
    watchPanel(p);
    dropApps(p);
    /* أدوات الحجم والتباعد بتتشال من اللوحة أول ما تترسم، مش لما الورقة تفتح */
    try { collect(); } catch (e) { }
    var old = null;
    var cells = p.querySelectorAll('.ch-c');
    for (var i = 0; i < cells.length; i++) {
      var lb = (cells[i].getAttribute('aria-label') || '').trim();
      if (lb === 'خط') { old = cells[i]; break; }
    }
    if (old) old.style.setProperty('display', 'none', 'important');
    if (p.querySelector('.chx-btn')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ch-c chx-btn';
    b.setAttribute('aria-label', 'الخط');
    b.innerHTML = '<span class="ch-orb">Aa</span><span class="ch-lb" aria-hidden="true">الخط</span>';
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (SHEET && !SHEET.hidden) { closeSheet(); return; }
      openSheet();
    });
    if (old && old.parentNode) old.parentNode.insertBefore(b, old);
    else p.appendChild(b);
    ready = true;
  }

  function safe() { try { apply(); } catch (e) { } try { addCell(); } catch (e) { } }
  safe();
  /* ٢ يناير ٢٠٢٧: apply() وقت التحميل بيلاقي localStorage لسه مش جاهز في بعض الفتحات
     (بيترجع فاضي)، فبنعيد التطبيق بعد ما الصفحة تجهز. */
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', safe);
    else safe();
    window.addEventListener('load', safe);
    var n = 0, iv = setInterval(function () { safe(); if (++n > 15) clearInterval(iv); }, 400);
    /* شل «مزيد» بيرسم اللوحة من جديد كل ٤٠٠ms أول ١٦ ثانية، فبنرصد التغيير ونرجّع الدايرة فورًا */
    try {
      var mo = new MutationObserver(function () { if (addCellT) return; addCellT = setTimeout(function () { addCellT = 0; addCell(); }, 60); });
      var host = document.querySelector('.ch-fab');
      if (host) mo.observe(host, { childList: true, subtree: true });
      else setTimeout(function () { var h2 = document.querySelector('.ch-fab'); if (h2) mo.observe(h2, { childList: true, subtree: true }); }, 800);
    } catch (e) { }
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, apply, { passive: true, once: true });
    });
    /* بعد كده: بنعيد التطبيق كل نص ثانية (الصفحة بتترسم من جديد مع كل تنقّل) */
    /* ٢ يناير ٢٠٢٧ (عيب على اللايف): أي خطأ في apply() كان بيمنع تشغيل المؤقّت خالص،
       فدايرة «الخط» ما كانتش بتظهر على إصحاح. كل خطوة بقت في حالها. */
    setInterval(function () {
      safe();
      try { if (SHEET && !SHEET.hidden) { collect(); placeSheet(); } } catch (e) { }
    }, 900);
  } catch (e) { }
  /* لو الاختيار اتغيّر من شل «مزيد» أو من تبويب تاني */
  window.addEventListener('storage', function (e) { if (!e || e.key === KEY || e.key === CKEY || e.key === WKEY) apply(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) apply(); });
  window.__chfApply = apply;
  window.__chxColour = applyColour;
})();
