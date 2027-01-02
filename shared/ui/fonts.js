/* ===== خطوط وألوان التطبيقات — ملف مشترك (٢ يناير ٢٠٢٧) =====
   تاب واحد «الخط» في لوحة «مزيد» بيفتح ورقة فيها كل ما يخصّ الخط:
     سمك الخط (وزن الحروف) · حجم الخط · التباعد · تغيير الفونت · تغيير اللون.
   الفونت واللون والسمك لكل دور على حدة (متن النص · العنوان · الآية).
   كل اختيار بيتحفظ في localStorage، و«افتراضي» بيرجّع لون/خط/سمك التطبيق الأصلي.
   الأدوات القديمة المتفرقة (حجم الخط · التباعد · فونت) بتتنقل جوه الورقة
   ونفس العنصر هو اللي بيشتغل — مفيش منطق مكرر ومفيش أداة اتشالت من غير بديل.

   اللون في الوضع الليلي: بنحسب تباين اللون المختار مع الخلفية الفعلية للعنصر،
   ولو أقل من ٤.٥ بنفتّح/بنغمّق نفس الدرجة لحد ما يبقى مقروء — اللون بيفضل هو،
   والنص ما بيتكسرش.

   الاستخدام: <script src="/shared/ui/fonts.js?v=fonts-6" defer></script> */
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
  /* ألوان الكتابة — مفيش أصفر (قاعدة أبونا) ولا ذهبي في النص */
  var PAL = [
    { id: 'ink', nm: 'أسود', c: '#141210' },
    { id: 'gray', nm: 'رمادي', c: '#55504b' },
    { id: 'brown', nm: 'بني', c: '#6b4a2f' },
    { id: 'maroon', nm: 'نبيتي', c: '#672035' },
    { id: 'red', nm: 'أحمر', c: '#b3261e' },
    { id: 'orange', nm: 'برتقالي', c: '#b4531f' },
    { id: 'green', nm: 'أخضر', c: '#1e6b45' },
    { id: 'teal', nm: 'تركوازي', c: '#0f6b6b' },
    { id: 'blue', nm: 'أزرق', c: '#1b4f8a' },
    { id: 'purple', nm: 'بنفسجي', c: '#5b3a8e' }
  ];
  /* ٢ يناير ٢٠٢٧ (قياس): الخطوط الأربعة المحمّلة كل واحد منها بوزن واحد بس (كايرو ٧٠٠ ·
   المراعي ٧٠٠ · أميري ٤٠٠ · نسخ ٤٠٠-٧٠٠)، فطلب وزن ٣٠٠ أو ٤٠٠ مش بيغيّر شكل الحرف
   (العرض اتقاس ١٨٤.٨٤px في التلاتة زي ما هو). فالعريض بيتعمل بتسميك الحرف
   بـ-webkit-text-stroke، والنحيف مالوش وجود في الملفات فاتشال. */
  var WTS = [{ id: '700', nm: 'عريض' }];
  var KEY = 'app.fonts', CKEY = 'app.colors', WKEY = 'app.weights';
  var MAROON = '#672035', GOLD = '#c9a356', CARD = '#fffdf7';
  var TABS = [['text', 'متن النص'], ['head', 'العنوان'], ['verse', 'الآية']];
  var TOOLS = [['wt', 'سمك'], ['fs', 'حجم'], ['lh', 'تباعد'], ['ff', 'فونت'], ['col', 'لون']];

  function read(key) { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { return {}; } }
  function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { } }
  function sel() { return read(KEY); }
  function cSel() { return read(CKEY); }
  function wSel() { return read(WKEY); }
  function byId(id) { for (var i = 0; i < FONTS.length; i++) if (FONTS[i].id === id) return FONTS[i]; return null; }
  function palById(id) { for (var i = 0; i < PAL.length; i++) if (PAL[i].id === id) return PAL[i]; return null; }
  function wtById(id) { for (var i = 0; i < WTS.length; i++) if (WTS[i].id === id) return WTS[i]; return null; }
  function face(f) {
    if (!f || document.getElementById('apf-' + f.id)) return;
    var st = document.createElement('style'); st.id = 'apf-' + f.id;
    st.textContent = "@font-face{font-family:'" + f.fam + "';font-style:normal;font-weight:" + f.w + ";font-display:swap;src:url('" + f.file + "') format('woff2')}";
    document.head.appendChild(st);
  }
  /* ٢ يناير ٢٠٢٧ (طلب أبونا ١٢:٢٢): «متن النص» كان بيلاقي عنصر واحد بس في القراءة،
     لأن نص الترجمة والتفسير مش <p>. القايمة بقت تشمل حاويات النص الحقيقية. */
  var TEXT_DEF = 'p,.ix,.kjvt,.withd,.cap,.rf,.vstext';
  function mapOf(list, extra) { return list.split(',').map(function (s) { return s.trim() + extra; }).join(','); }
  var MAP = { text: mapOf(CFG.textSel || TEXT_DEF, ':not(.apf-pv):not(.apf-lb):not(.apf-sz):not(.apf-nm)'), head: CFG.headSel || 'h1,h2,h3,h4', verse: CFG.verseSel || 'blockquote,[class*="verse"]' };

  /* ── حسابات اللون: تباين مع الخلفية الفعلية للعنصر ── */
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
  function css(p) { return 'rgb(' + Math.round(p.r) + ',' + Math.round(p.g) + ',' + Math.round(p.b) + ')'; }
  function toHsl(p) {
    var r = p.r / 255, g = p.g / 255, b = p.b / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0, s = 0, l = (mx + mn) / 2;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return { h: h, s: s, l: l };
  }
  function fromHsl(o) {
    function t(p, q, x) { if (x < 0) x += 1; if (x > 1) x -= 1; if (x < 1 / 6) return p + (q - p) * 6 * x; if (x < 1 / 2) return q; if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6; return p; }
    var h = o.h, s = o.s, l = o.l, r, g, b;
    if (!s) { r = g = b = l; }
    else {
      var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
      r = t(p, q, h + 1 / 3); g = t(p, q, h); b = t(p, q, h - 1 / 3);
    }
    return { r: r * 255, g: g * 255, b: b * 255, a: 1 };
  }
  /* الخلفية الفعلية: أول خلفية معتمة فوق العنصر (أو متوسط التدرّج لو الخلفية صورة) */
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
  var surfCache = new WeakMap(), themeSig = '';
  function sig() {
    var de = document.documentElement;
    var b = '';
    try { b = getComputedStyle(document.body).backgroundColor + '|' + getComputedStyle(de).backgroundColor; } catch (e) { }
    return (de.getAttribute('data-theme') || '') + '|' + (de.getAttribute('data-ba-night') || '') + '|' + b;
  }
  function surfaceOf(el) {
    var hit = surfCache.get(el);
    if (hit && hit.sig === themeSig) return hit.rgb;
    var node = el, found = null;
    while (node && node.nodeType === 1) {
      var cs;
      try { cs = getComputedStyle(node); } catch (e) { break; }
      var bg = parseRGB(cs.backgroundColor);
      if (bg && bg.a > 0.05) { found = bg; break; }
      if (cs.backgroundImage && cs.backgroundImage !== 'none') {
        var av = avgPaint(cs.backgroundImage);
        if (av) { found = av; break; }
      }
      node = node.parentElement;
    }
    if (!found) found = { r: 255, g: 255, b: 255, a: 1 };
    surfCache.set(el, { sig: themeSig, rgb: found });
    return found;
  }
  /* اللون المختار زي ما هو لو مقروء؛ وإلا نفس الدرجة أفتح/أغمق لحد التباين */
  function fit(rgb, surf) {
    if (contrast(rgb, surf) >= 4.5) return css(rgb);
    var lightSurface = lum(surf) > 0.4;
    var o = toHsl(rgb);
    for (var i = 0; i < 50; i++) {
      o.l += lightSurface ? -0.02 : 0.02;
      if (o.l <= 0) { o.l = 0; return css(fromHsl(o)); }
      if (o.l >= 1) { o.l = 1; return css(fromHsl(o)); }
      var c = fromHsl(o);
      if (contrast(c, surf) >= 4.5) return css(c);
    }
    return lightSurface ? 'rgb(20,18,16)' : 'rgb(247,239,225)';
  }

  /* ── التطبيق على العناصر الحقيقية ── */
  /* ٢ يناير ٢٠٢٧ (طلب أبونا ١٢:٢٢): اللون على الحاوية لوحدها ما كانش بيبان، لأن النص جوه
     عناصر ليها لونها. paint بتنزّل اللون على العنصر وكل نص جواه، ما عدا رقم الآية والشارات. */
  var SKIP_C = '.in,.vchip,[class*="chip"],[class*="badge"],[class*="tag"],[class*="num"]';
  function ownSurface(e) {
    try { var b = parseRGB(getComputedStyle(e).backgroundColor); return !!(b && b.a > 0.05); } catch (x) { return false; }
  }
  function paint(root, col, k) {
    if (root.style.getPropertyValue('color') !== col) root.style.setProperty('color', col, 'important');
    root.setAttribute('data-apc-set', k);
    var kids = root.querySelectorAll('*');
    for (var i = 0; i < kids.length; i++) {
      var e = kids[i];
      if (e.closest('.apx-sheet') || e.closest('.apf-pop') || e.closest('.apx-btn')) continue;
      if (e.matches(SKIP_C) || ownSurface(e)) continue;
      if (e.style.getPropertyValue('color') !== col) e.style.setProperty('color', col, 'important');
      e.setAttribute('data-apc-set', k);
    }
  }
  function unpaint(root, k) {
    var all = [root].concat([].slice.call(root.querySelectorAll('[data-apc-set="' + k + '"]')));
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (e.getAttribute('data-apc-set') !== k) continue;
      e.style.removeProperty('color'); e.removeAttribute('data-apc-set');
    }
  }

  function apply() {
    themeSig = sig();
    var v = sel(), c = cSel(), w = wSel();
    ['text', 'head', 'verse'].forEach(function (k) {
      var f = byId(v[k]);
      if (f) face(f);
      var fam = f ? "'" + f.fam + '", serif' : '';
      var p = palById(c[k]);
      var wt = wtById(w[k]) ? w[k] : '';
      var els = document.querySelectorAll(MAP[k]);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.closest('.apf-pop') || el.closest('.apf-btn') || el.closest('.apx-sheet') || el.closest('.apx-btn')) continue;
        if (f) { el.style.setProperty('font-family', fam, 'important'); el.setAttribute('data-apf-set', k); }
        else if (el.getAttribute('data-apf-set') === k) { el.style.removeProperty('font-family'); el.removeAttribute('data-apf-set'); }
        if (wt) {
          el.style.setProperty('font-weight', wt, 'important');
          if (f) { el.style.setProperty('-webkit-text-stroke-width', '0.35px', 'important'); el.style.setProperty('-webkit-text-stroke-color', 'currentColor', 'important'); el.style.setProperty('paint-order', 'stroke fill', 'important'); }
          el.setAttribute('data-apw-set', k);
        } else if (el.getAttribute('data-apw-set') === k) {
          el.style.removeProperty('font-weight'); el.style.removeProperty('-webkit-text-stroke-width');
          el.style.removeProperty('-webkit-text-stroke-color'); el.style.removeProperty('paint-order');
          el.removeAttribute('data-apw-set');
        }
        if (p) {
          paint(el, fit(fromHex(p.c), surfaceOf(el)), k);
        } else if (el.getAttribute('data-apc-set') === k) {
          unpaint(el, k);
        }
      }
    });
  }

  function css2() {
    if (document.getElementById('apf-css')) return;
    var s = document.createElement('style'); s.id = 'apf-css';
    s.textContent = [
      '.apf-btn,.apx-btn{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:0;margin:0;background:none;border:0;font-family:inherit;cursor:pointer}',
      '.apf-orb,.apx-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:15px;font-weight:800;color:' + MAROON + ';background:' + CARD + ';border:1.5px solid ' + GOLD + '}',
      '.apf-lb,.apx-lb{font-size:10px;font-weight:700;line-height:1;color:' + MAROON + ';white-space:nowrap}',
      '.apf-pop,.apx-sheet{position:fixed;z-index:2147483000;width:calc(100vw - 24px);max-width:334px;max-height:calc(100vh - 96px);overflow-y:auto;overscroll-behavior:contain;padding:10px;border-radius:18px;background:' + CARD + ';border:1px solid ' + GOLD + ';box-shadow:0 16px 36px -18px rgba(103,32,53,.55);display:flex;flex-direction:column;gap:7px;direction:rtl;box-sizing:border-box}',
      '.apf-pop[hidden],.apx-sheet[hidden]{display:none!important}',
      '.apf-tabs,.apx-tabs{display:flex;gap:6px}',
      '.apf-tab,.apx-tab{flex:1;min-width:0;min-height:36px;padding:0 2px;border-radius:13px;border:1px solid rgba(201,163,86,.55);background:#fffdf7;color:' + MAROON + ';font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.apf-tab.on,.apx-tab.on{background:' + MAROON + ';color:#fbf3e6;border-color:' + MAROON + '}',
      '.apx-roles .apx-tab{min-height:32px;font-size:11.5px;border-style:dashed}',
      '.apf-row,.apx-row{display:flex;align-items:center;gap:8px;width:100%;min-height:46px;padding:6px 10px;border-radius:14px;border:1px solid rgba(201,163,86,.45);background:#fffdf7;font-family:inherit;text-align:right;cursor:pointer}',
      '.apf-row.on,.apx-row.on{border-color:' + MAROON + ';box-shadow:inset 0 0 0 1px ' + MAROON + '}',
      '.apf-ck,.apx-ck{width:14px;flex:0 0 14px;color:' + MAROON + ';font-size:13px;font-weight:800}',
      '.apf-nm,.apx-nm{flex:0 0 auto;font-size:12.5px;font-weight:700;color:' + MAROON + '}',
      '.apf-pv{flex:1 1 auto;font-size:16px;line-height:1.5;color:#2a2020;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}',
      '.apf-sz{flex:0 0 auto;font-size:10.5px;color:#8a7a63}',
      '.apx-grid{display:flex;flex-wrap:wrap;gap:6px}',
      '.apx-sw{display:flex;align-items:center;gap:6px;flex:1 1 calc(33.333% - 6px);min-width:0;min-height:42px;padding:4px 7px;border-radius:12px;border:1px solid rgba(201,163,86,.45);background:#fffdf7;font-family:inherit;cursor:pointer;justify-content:center}',
      '.apx-sw.on{border-color:' + MAROON + ';box-shadow:inset 0 0 0 1px ' + MAROON + '}',
      '.apx-dot{width:18px;height:18px;flex:0 0 18px;border-radius:50%;border:1px solid rgba(0,0,0,.18);display:grid;place-items:center;font-size:11px;font-weight:800;color:#fff}',
      '.apx-dot.apx-def{background:conic-gradient(#b3261e,#1b4f8a,#1e6b45,#b3261e);color:#fff;border-color:rgba(0,0,0,.25)}',
      '.apx-nm2{font-size:11.5px;font-weight:700;color:' + MAROON + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.apx-prev{padding:8px 6px;border-radius:12px;border:1px dashed rgba(201,163,86,.55);background:#fff;text-align:center;font-size:16px;line-height:1.6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.apx-wsw{flex:1 1 calc(33.333% - 6px);min-height:44px;border-radius:12px;border:1px solid rgba(201,163,86,.45);background:#fffdf7;color:#2a2020;font-family:inherit;font-size:13px;cursor:pointer}',
      '.apx-wsw.on{border-color:' + MAROON + ';box-shadow:inset 0 0 0 1px ' + MAROON + '}',
      '.apx-cells{display:flex;justify-content:center;align-items:flex-start;gap:14px;flex-wrap:wrap;padding:6px 0 2px}',
      '.apx-hint{font-size:11px;line-height:1.5;color:#8a7a63;text-align:center;margin:0}',
      'html[data-theme="dark"] .apx-sheet,html[data-theme="dark"] .apf-pop{background:#221b16;border-color:#8a6c2c}',
      'html[data-theme="dark"] .apx-tab,html[data-theme="dark"] .apx-row,html[data-theme="dark"] .apx-sw,html[data-theme="dark"] .apx-wsw,html[data-theme="dark"] .apf-row,html[data-theme="dark"] .apf-tab{background:#2e251c;color:#f0d9a8;border-color:rgba(240,217,168,.35)}',
      'html[data-theme="dark"] .apx-tab.on,html[data-theme="dark"] .apf-tab.on{background:' + MAROON + ';color:#fbf3e6}',
      'html[data-theme="dark"] .apx-nm2,html[data-theme="dark"] .apx-lb,html[data-theme="dark"] .apx-ck,html[data-theme="dark"] .apf-nm{color:#f0d9a8}',
      'html[data-theme="dark"] .apx-prev{background:#1a1410;border-color:rgba(240,217,168,.3)}',
      'html[data-theme="dark"] .apx-hint{color:#c8b48a}',
      'html[data-theme="night"] .apx-sheet,html[data-theme="night"] .apf-pop{background:#221b16;border-color:#8a6c2c}',
      'html[data-theme="night"] .apx-tab,html[data-theme="night"] .apx-row,html[data-theme="night"] .apx-sw,html[data-theme="night"] .apx-wsw,html[data-theme="night"] .apf-row,html[data-theme="night"] .apf-tab{background:#2e251c;color:#f0d9a8;border-color:rgba(240,217,168,.35)}',
      'html[data-theme="night"] .apx-nm2,html[data-theme="night"] .apx-lb,html[data-theme="night"] .apx-ck,html[data-theme="night"] .apf-nm{color:#f0d9a8}',
      'html[data-theme="night"] .apx-prev{background:#1a1410;border-color:rgba(240,217,168,.3)}',
      'html[data-theme="night"] .apx-hint{color:#c8b48a}',
      /* ٢ يناير ٢٠٢٧: لوحة «مزيد» كانت صف واحد بعرض max-content، فالأداة الزايدة (خط) كانت
         تطلع برة الشمال (x = −31 في بدع). الصفوف بقت تلتف جوّه الشاشة على ٣٩٠px. */
      '.agm-orbs,.bdm-orbs,.dfm-orbs,.dro-orbs,.kho-orbs,.pa4-orbs,.oc-orbs,.sa-orbs,.kt-orbs,.pso-orbs{display:flex!important;flex-wrap:wrap!important;align-content:flex-end!important;justify-content:flex-start!important;width:max-content!important;max-width:calc(100vw - 20px)!important;box-sizing:border-box!important}',
      '.agm-orbs>*,.bdm-orbs>*,.dfm-orbs>*,.dro-orbs>*,.kho-orbs>*,.pa4-orbs>*,.oc-orbs>*,.sa-orbs>*,.kt-orbs>*,.pso-orbs>*{flex:0 0 auto!important}',
      '.agm-orbs[hidden],.bdm-orbs[hidden],.dfm-orbs[hidden],.dro-orbs[hidden],.kho-orbs[hidden],.tb-orbs[hidden],.ry-orbs[hidden],.ke-orbs[hidden],.oc-orbs[hidden],.sa-orbs[hidden],.kt-orbs[hidden],.pso-orbs[hidden]{display:none!important}',
      '@media (max-width:360px){.apf-pop,.apx-sheet{padding:8px;gap:6px}.apx-sw,.apx-wsw{flex:1 1 calc(50% - 6px)}.apf-tab,.apx-tab{font-size:11px;min-height:34px}}'
    ].join('');
    document.head.appendChild(s);
  }

  /* ── الورقة: تاب «الخط» بأدواته الخمسة ── */
  var SHEET = null, tool = 'ff', tab = 'text', CELLS = null, dirty = 1;
  var has = { fs: false, lh: false };

  function sizeCell(t) { return /حجم|تكبير|تصغير|A\+|A−|A-|١٠٠٪|100%/.test(t) && !/تباعد/.test(t); }
  function spaceCell(t) { return /تباعد/.test(t); }
  function cellText(c) { return (c.textContent || '').replace(/\s+/g, ' ').trim(); }

  /* بنشيل الأدوات القديمة من اللوحة وبنحطّها جوّه الورقة — نفس العنصر ونفس ربطه */
  function collect() {
    var panel = document.querySelector(CFG.panel);
    if (!panel) return;
    if (!CELLS) CELLS = { fs: [], lh: [] };
    ['fs', 'lh'].forEach(function (k) {
      CELLS[k] = CELLS[k].filter(function (c) { return c && c.isConnected; });
    });
    var all = panel.querySelectorAll('button');
    for (var i = 0; i < all.length; i++) {
      var c = all[i];
      if (c.classList.contains('apx-btn')) continue;
      var t = cellText(c);
      if (!t || t.length > 24) continue;
      var bucket = sizeCell(t) ? 'fs' : (spaceCell(t) ? 'lh' : '');
      if (!bucket) continue;
      if (CELLS[bucket].indexOf(c) < 0) CELLS[bucket].push(c);
      c.setAttribute('data-apx-moved', bucket);
      c.style.setProperty('display', 'none', 'important');
    }
    /* تطبيقات (تربية · كتاب الدين) بتستخدم البكرة الحقيقية جوّه صف .mw-row */
    var whls = panel.querySelectorAll('[data-whl]');
    for (var j = 0; j < whls.length; j++) {
      var kind = whls[j].getAttribute('data-whl');
      var bucket2 = kind === 'fs' ? 'fs' : (kind === 'lh' ? 'lh' : '');
      if (!bucket2) continue;
      var holder = whls[j].closest('.mw-cell') || whls[j];
      if (CELLS[bucket2].indexOf(holder) < 0) CELLS[bucket2].push(holder);
      holder.setAttribute('data-apx-moved', bucket2);
      holder.style.setProperty('display', 'none', 'important');
    }
    has.fs = CELLS.fs.length > 0;
    has.lh = CELLS.lh.length > 0;
  }

  function moveCells(host, bucket) {
    if (!host) return;
    var list = (CELLS && CELLS[bucket]) || [];
    host.innerHTML = '';
    if (!list.length) {
      var p = document.createElement('p'); p.className = 'apx-hint';
      p.textContent = 'التطبيق ده مفيهوش تحكم في ' + (bucket === 'fs' ? 'حجم الخط' : 'التباعد') + '.';
      host.appendChild(p); return;
    }
    list.forEach(function (c) {
      if (!c.isConnected) return;
      c.style.setProperty('display', 'flex', 'important');
      host.appendChild(c);
    });
  }

  function preview(k) {
    var v = sel()[k], c = palById(cSel()[k]), w = wtById(wSel()[k]);
    var f = byId(v);
    var style = '';
    if (f) style += "font-family:'" + f.fam + "',serif;";
    if (w) style += 'font-weight:' + w.id + ';';
    if (c) {
      var rgb = fromHex(c.c);
      var host = SHEET ? SHEET : document.body;
      var surf = surfaceOf(host);
      style += 'color:' + fit(rgb, surf) + ';';
    }
    return '<div class="apx-prev" style="' + style + '">في البدء كان الكلمة</div>';
  }

  function roleTabs() {
    var h = '<div class="apf-tabs apx-tabs apx-roles">';
    for (var i = 0; i < TABS.length; i++) h += '<button type="button" class="apf-tab apx-tab' + (tab === TABS[i][0] ? ' on' : '') + '" data-role="' + TABS[i][0] + '">' + TABS[i][1] + '</button>';
    return h + '</div>';
  }

  function render() {
    if (!SHEET) return;
    var h = '<div class="apf-tabs apx-tabs">';
    for (var i = 0; i < TOOLS.length; i++) {
      var k = TOOLS[i][0];
      if (k === 'fs' && !has.fs) continue;
      if (k === 'lh' && !has.lh) continue;
      h += '<button type="button" class="apf-tab apx-tab' + (tool === k ? ' on' : '') + '" data-tool="' + k + '">' + TOOLS[i][1] + '</button>';
    }
    h += '</div>';

    if (tool === 'fs' || tool === 'lh') {
      h += '<div class="apx-cells" data-host="' + tool + '"></div>';
      h += '<p class="apx-hint">' + (tool === 'fs' ? 'اضغط الأداة واختار المقاس' : 'اضغط الأداة واختار التباعد') + '</p>';
    } else {
      h += roleTabs();
      if (tool === 'ff') {
        var cur = sel()[tab] || '';
        h += '<button type="button" class="apf-row apx-row' + (cur ? '' : ' on') + '" data-f=""><span class="apf-ck apx-ck">' + (cur ? '' : '✓') + '</span><span class="apf-nm apx-nm">افتراضي</span><span class="apf-pv">في البدء كان الكلمة</span><span class="apf-sz">—</span></button>';
        for (var j = 0; j < FONTS.length; j++) {
          var f = FONTS[j];
          h += '<button type="button" class="apf-row apx-row' + (cur === f.id ? ' on' : '') + '" data-f="' + f.id + '"><span class="apf-ck apx-ck">' + (cur === f.id ? '✓' : '') + '</span><span class="apf-nm apx-nm">' + f.nm + '</span><span class="apf-pv" style="font-family:\'' + f.fam + '\',serif">في البدء كان الكلمة</span><span class="apf-sz">' + f.sz + '</span></button>';
        }
      } else if (tool === 'col') {
        var cc = cSel()[tab] || '';
        h += preview(tab);
        h += '<div class="apx-grid">';
        h += '<button type="button" class="apx-sw' + (cc ? '' : ' on') + '" data-c=""><span class="apx-dot apx-def">' + (cc ? '' : '✓') + '</span><span class="apx-nm2">افتراضي</span></button>';
        for (var q = 0; q < PAL.length; q++) {
          var pc = PAL[q];
          h += '<button type="button" class="apx-sw' + (cc === pc.id ? ' on' : '') + '" data-c="' + pc.id + '"><span class="apx-dot" style="background:' + pc.c + '">' + (cc === pc.id ? '✓' : '') + '</span><span class="apx-nm2">' + pc.nm + '</span></button>';
        }
        h += '</div>';
      } else if (tool === 'wt') {
        var cw = wSel()[tab] || '';
        h += preview(tab);
        h += '<div class="apx-grid">';
        h += '<button type="button" class="apx-wsw' + (cw ? '' : ' on') + '" data-w="">افتراضي</button>';
        for (var z = 0; z < WTS.length; z++) {
          h += '<button type="button" class="apx-wsw' + (cw === WTS[z].id ? ' on' : '') + '" data-w="' + WTS[z].id + '" style="font-weight:' + WTS[z].id + '">' + WTS[z].nm + '</button>';
        }
        h += '</div>';
      }
    }
    SHEET.innerHTML = h;
    if (tool === 'fs' || tool === 'lh') moveCells(SHEET.querySelector('[data-host]'), tool);
  }

  function place(anchor) {
    if (!SHEET || !anchor) return;
    var r = anchor.getBoundingClientRect();
    SHEET.hidden = false;
    var h = SHEET.offsetHeight, w = SHEET.offsetWidth;
    /* الورقة بتقعد فوق لوحة الدواير نفسها (مش فوقها وهي باينة من ورا) لو فيه مكان */
    var panel = document.querySelector(CFG.panel);
    var pr = panel ? panel.getBoundingClientRect() : null;
    var top = (pr && pr.height > 40) ? pr.top - h - 8 : r.top - h - 10;
    if (top < 8) top = r.top - h - 10;
    if (top < 8) top = r.bottom + 10;
    if (top + h > innerHeight - 8) top = Math.max(8, innerHeight - 8 - h);
    var left = r.left;
    if (left + w > innerWidth - 8) left = innerWidth - 8 - w;
    if (left < 8) left = 8;
    SHEET.style.top = Math.round(top) + 'px';
    SHEET.style.left = Math.round(left) + 'px';
  }

  function openSheet(anchor) {
    css2();
    collect();
    for (var i = 0; i < FONTS.length; i++) face(FONTS[i]);
    if (!SHEET) {
      SHEET = document.createElement('div');
      SHEET.className = 'apf-pop apx-sheet';
      document.body.appendChild(SHEET);
      SHEET.addEventListener('click', onClick, true);
    }
    SHEET.__anchor = anchor;
    render();
    place(anchor);
  }
  function closeSheet() { if (SHEET) SHEET.hidden = true; }
  function sheetOpen() { return SHEET && !SHEET.hidden; }

  function onClick(ev) {
    /* الأداة المنقولة (حجم/تباعد) بتشتغل بمنطق التطبيق نفسه — ما نعترضهاش */
    if (ev.target.closest('[data-apx-moved]') || ev.target.closest('[data-host]')) return;
    var b = ev.target.closest('button');
    if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    if (b.getAttribute('data-tool')) {
      tool = b.getAttribute('data-tool');
      if (tool === 'fs' || tool === 'lh') collect();
      render();
      return;
    }
    if (b.getAttribute('data-role')) { tab = b.getAttribute('data-role'); render(); return; }
    if (b.hasAttribute('data-f')) {
      var v = sel(), id = b.getAttribute('data-f');
      if (id) { v[tab] = id; face(byId(id)); } else delete v[tab];
      write(KEY, v); dirty = 1; apply(); render(); return;
    }
    if (b.hasAttribute('data-c')) {
      var c = cSel(), cid = b.getAttribute('data-c');
      if (cid) c[tab] = cid; else delete c[tab];
      write(CKEY, c); dirty = 1; apply(); render(); return;
    }
    if (b.hasAttribute('data-w')) {
      var w = wSel(), wid = b.getAttribute('data-w');
      if (wid) w[tab] = wid; else delete w[tab];
      write(WKEY, w); dirty = 1; apply(); render(); return;
    }
  }

  /* ٢ يناير ٢٠٢٧ (طلب أبونا ١٢:١٨: «زر التطبيقات جوه المزيد مش مطلوب الغيه»):
     بيتشال من اللوحة خالص (مش مخفي) — وأي تطبيق بيرسم لوحته من جديد بيرجع يتشال. */
  function dropApps(panel) {
    if (!panel) return;
    var cells = panel.querySelectorAll('button, a');
    for (var i = 0; i < cells.length; i++) {
      var t = (cells[i].getAttribute('aria-label') || cells[i].textContent || '').replace(/\s+/g, ' ').trim();
      if (/^التطبيقات$/.test(t) || /التطبيقات الثلاثة/.test(t) || cells[i].classList.contains('fn-c')) {
        try { cells[i].parentNode.removeChild(cells[i]); } catch (e) { }
      }
    }
  }

  function watchPanel(panel) {
    if (!panel || panel.__apxWatch) return;
    panel.__apxWatch = 1;
    try { new MutationObserver(function () { dropApps(panel); }).observe(panel, { childList: true }); } catch (e) { }
  }

  function addCell() {
    var panel = document.querySelector(CFG.panel);
    if (!panel) return;
    watchPanel(panel);
    dropApps(panel);
    if (panel.querySelector('.apx-btn')) { collect(); return; }
    var ref = panel.querySelector(CFG.cell);
    if (!ref) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'apf-btn apx-btn';
    b.setAttribute('aria-label', 'الخط');
    b.innerHTML = '<span class="apf-orb">Aa</span><span class="apf-lb">الخط</span>';
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (sheetOpen()) { closeSheet(); return; }
      openSheet(b);
    });
    panel.appendChild(b);
  }

  /* الضغط برة الورقة بيقفلها — إلا جوّه ورقة أو بكرة التطبيق اللي اتفتحت منها */
  function outsideClose(ev) {
    if (!sheetOpen()) return;
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('.apx-sheet') || t.closest('.apx-btn')) return;
    if (t.closest('[class*="-pop"]') || t.closest('.whl') || t.closest('[class*="wheel"]')) return;
    closeSheet();
  }

  apply();
  function boot() {
    css2(); apply(); addCell();
    document.addEventListener('click', outsideClose, true);
    /* التطبيقات بتعيد بناء لوحة الدواير مع كل فتحة — بنرجع نضيف الدايرة بعد كل رسم */
    document.addEventListener('click', function (ev) {
      if (ev.target.closest && ev.target.closest(CFG.fab)) { setTimeout(addCell, 30); setTimeout(addCell, 260); }
    }, true);
    try {
      var mo = new MutationObserver(function () { addCell(); if (window.__apfT) return; window.__apfT = setTimeout(function () { window.__apfT = 0; try { apply(); } catch (e) { } }, 250); });
      if (document.body) mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
    setInterval(function () {
      if (document.querySelector(CFG.panel)) { addCell(); if (sheetOpen()) collect(); }
      var v = sel(), c = cSel(), w = wSel();
      if (dirty || v.text || v.head || v.verse || c.text || c.head || c.verse || w.text || w.head || w.verse) { dirty = 0; apply(); }
      if (sheetOpen() && SHEET.__anchor && SHEET.__anchor.isConnected) place(SHEET.__anchor);
    }, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
