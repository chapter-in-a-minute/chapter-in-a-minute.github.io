'use strict';
const HOME = '/' + (location.pathname.split('/')[1] || '') + '/';
const HUB = 'بيت أبويا';
const LITE_PAGE = document.documentElement.classList.contains('lite'); /* الصفحة مدمجة جوه بيت أبويا */
/* زر الرجوع في صفحة البداية: الصفحة الأب = بيت أبويا. */
const HUB_BACK = LITE_PAGE ? '' : '/';

(async () => {
  const $app = document.getElementById('app');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isoNums = t => String(t || '')
    .replace(/\b(?:PG|PL)\s*[0-9]+(?:\s*:\s*[0-9]+(?:\s*[-–]\s*[0-9]+)?)?/g, m => '\u2066' + m + '\u2069')
    .replace(/[0-9\u0660-\u0669]+(?:\s*[:\uFF1A\-–\/]\s*[0-9\u0660-\u0669]+)*\s*[%٪]?/g, m => '\u2066' + m + '\u2069');
  const ORN = '<svg class="orn" viewBox="0 0 160 20" aria-hidden="true" focusable="false"><path d="M3 10h54M103 10h54" stroke="currentColor" stroke-width="1"/><path d="M80 1.6 88.4 10 80 18.4 71.6 10z" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="80" cy="10" r="2" fill="currentColor"/></svg>';
  const head = (title, sub, back) => {
    const H = 'display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center!important;justify-content:flex-start!important;gap:4px!important;padding:4px 8px!important;box-sizing:border-box!important;direction:rtl!important';
    const W = 'order:1!important;flex:0 0 110px!important;width:110px!important;min-width:110px!important;max-width:110px!important;height:26px!important;min-height:26px!important;max-height:26px!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:2px!important;overflow:visible!important;margin:0!important;padding:0!important';
    /* 25 Dec 2026 (owner): on 320 the back pill was pinned to 44px, so «رجوع» and the
       chevron were clipped inside it (and at 360 the label was hidden altogether).
       The pill now takes its width from its content, like agpeya: same height, same
       place, same order — width only, with 10px on each side and 12.5px text. */
    const BK = 'order:2!important;flex:0 0 auto!important;width:auto!important;min-width:44px!important;max-width:none!important;height:44px!important;margin:0!important;padding:0 10px!important;box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:4px!important;font-size:12.5px!important;position:static!important;inset:auto!important';
    const LG = 'order:3!important;flex:0 0 26px!important;width:26px!important;min-width:26px!important;max-width:26px!important;height:26px!important;display:block!important;margin:0!important;padding:0!important;position:static!important;inset:auto!important';
    const HD = 'order:4!important;flex:1 1 0!important;width:0!important;min-width:0!important;max-width:none!important;margin:0!important;padding:0!important;position:static!important;inset:auto!important;text-align:right!important';
    const TB = 'order:5!important;flex:0 0 44px!important;width:44px!important;min-width:44px!important;max-width:44px!important;height:44px!important;margin:0!important;padding:0!important;position:static!important;inset:auto!important';
    return '<header class="top bargrid" style="' + H + '">' +
      '<span class="bargrid-whl bawwhlrow" id="bawWheelRow" role="group" aria-label="ضبط الكتابة" style="' + W + '"></span>' +
      '<a id="backPill" class="bkhub" href="' + (back || '/') + '" aria-label="رجوع" data-back style="' + BK + '"><svg class="bkar" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>رجوع</a>' +
      '<div class="bar" style="' + LG + '"><img src="/occasions/icons/icon-192.png" width="26" height="26" alt="" style="width:26px;height:26px;border:0;box-shadow:none;border-radius:6px;display:block"></div>' +
      '<div class="hd" style="' + HD + '"><h1 style="font-size:11px;line-height:1.2;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(title) + '</h1></div>' +
      '<button class="tbtn thm" id="tb" type="button" data-theme-toggle aria-label="تغيير الوضع" style="' + TB + '"><svg class="thmico" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="i-sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6"/></g><g class="i-moon"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/></g></svg></button>' +
      '</header>';
  };

  const ar = n => String(n); /* أرقام إنجليزية */
  /* M2 · بحث بالعنوان فوق بيانات الفهرس المحلية، مع فلتر قسم اختياري وعدّادات.
     التطبيع عربي: تشكيل وألف/همزة وى/ي وتاء مربوطة/هاء — عشان البحث يلاقي مهما كتب. */
  const norm = s => String(s || '')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0640/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  let sq = '', scat = '';            /* استعلام البحث + القسم المختار (فاضي = الكل) */
  function findTitles(query, catId) {
    const q = norm(query);
    if (!q) return [];
    const out = [];
    for (const s of secs) {
      if (catId && s.id !== catId) continue;
      (s.titles || []).forEach((t, ti) => {
        const hit = norm(t.n).includes(q) || (t.s || []).some(x => norm(x.t).includes(q));
        if (!hit) return;
        out.push({ s, ti, t, ref: (t.s || []).map(x => x.ref).filter(Boolean)[0] || '' });
      });
    }
    return out;
  }
  const tcnt = n => n === 1 ? 'عنوان واحد' : ar(n) + ' عناوين';
  const scnt = n => n === 1 ? 'عظة واحدة' : (n >= 3 && n <= 10 ? ar(n) + ' عظات' : ar(n) + ' عظة');
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  /* ٢٥ ديسمبر ٢٠٢٦: الستارة كانت بتترسم جوّه .wrap — هامش ٣٠px يمين وشمال و٢٨px من فوق، فزر الرجوع
     كان واقع على y=28 والستارة عرضها ٣٣٠ مش ٣٩٠. نطلع الستارة بره .wrap والمحتوى يفضل جوّه.
     (الكلاس الحقيقي للستارة «top bargrid» مش «top» لوحده — ده اللي خلّى المحاولة الأولى ما اشتغلتش.) */
  const paint = html => {
    const m = String(html).match(/^\s*(<header class="top[^>]*>[\s\S]*?<\/header>)\s*([\s\S]*)$/);
    $app.innerHTML = m ? m[1] + '<div class="wrap">' + m[2] + '</div>' : '<div class="wrap">' + html + '</div>';
  };
  paint(`${head('عظات مناسبات', 'الأعياد والمناسبات', HUB_BACK)}<div class="grid two">${'<div class="card sk"><span class="sk-l"></span><span class="sk-l s"></span></div>'.repeat(6)}</div>`);
  /* مفتاح التبسيط: لو مش موجود، التطبيق يشتغل زي ما هو بالحرف */
  const LITE = (typeof window !== 'undefined' && window.LITE) || null;
  const DB = (LITE && LITE.base) || '';
  let D;
  const getJ = async (url, tries) => { for (let k = 0; k < tries; k++) { try { const r = await fetch(url); if (r.ok) return await r.json(); } catch (e) { } await new Promise(z => setTimeout(z, 800 * (k + 1))); } throw 0; };
  /* أداء: لو الرابط مباشر على عظة، نحمّل نص عظتها بالتوازي مع الفهرس بدل ما نستنى الفهرس
     الأول وبعده النص (كان بيضاعف زمن أول رسم للنص على الموبايل). */
  const EARLY_M = (function () { try { return String(location.hash || '').match(/^#\/d\/([A-Za-z0-9_-]+)\/(\d+)\//); } catch (e) { return null; } })();
  const EARLY_KEY = EARLY_M ? EARLY_M[1] + ':' + EARLY_M[2] : null;
  const EARLY_URL = EARLY_M ? DB + 'data/occ-body-' + EARLY_M[1] + '-' + EARLY_M[2] + '.json' : null;
  /* لو الهيد بدأ التحميل قبلنا (سكربت أول الصفحة) بناخد نفس الوعد بدل ما نطلب الملف تاني */
  const EARLY_BODY = EARLY_URL
    ? ((window.__occBodyEarly && window.__occBodyEarly.url === EARLY_URL)
        ? window.__occBodyEarly.p.then(function (j) { if (!j) throw 0; return j; })
        : getJ(EARLY_URL, 2))
    : null;
  if (EARLY_BODY) EARLY_BODY.catch(function () { });
  try { D = await getJ(DB + 'data/occ-lite.json', 4); }
  catch (e2) { $app.innerHTML = '<p class="loading">تعذّر تحميل العظات. الاتصال ضعيف.<br><button class="ib" onclick="location.reload()">إعادة المحاولة</button></p>'; return; }
  const secs = D.sections;
  /* «اسمع العظة»: عظات القناة المرتبطة بعنوان المناسبة نفسه (data/occ-sermons.json) */
  let YT = { map: {} };
  /* «اسمع العظة» ملف صغير (٢KB) بس كان بيوقف رسم أي شاشة لحد ما يوصل.
     بقى بيتحمّل في الخلفية، وأول ما يوصل بنعيد رسم الشاشة الحالية لو المستخدم لسه فوق. */
  const YTP = getJ(DB + 'data/occ-sermons.json', 2).then(function (j) {
    YT = j || { map: {} };
    try {
      const ae = document.activeElement || {};
      if ((window.scrollY || 0) < 50 && !/^(INPUT|TEXTAREA)$/.test(ae.tagName || '')) route();
    } catch (e) { }
  }).catch(function () { });
  const ytURL = id => 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
  /* ١٩ ديسمبر ٢٠٢٦ (طلب أبونا): صورة الحلقة نفسها مصغّرة بدل لوجو يوتيوب — متخزّنة أوفلاين في thumbs/،
     ولو الصورة مش موجودة بيرجع للدايرة الحمرا زي الأول. */
    /* ١٩ ديسمبر ٢٠٢٦ (طلب أبونا): العظة مسموعة مش مرئية — أيقونة صوت (سماعة) SVG بخط واحد،
     وصورة الحلقة بقت عنصر صغير جانب الزر مش بدل الأيقونة. */
  const SND_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><path d="M4 15a2 2 0 0 0 2 2h1v-4H6a2 2 0 0 0-2 2z"/><path d="M20 15a2 2 0 0 1-2 2h-1v-4h1a2 2 0 0 1 2 2z"/></svg>';
  const ytIco = id => `<span class="sndico" aria-hidden="true">${SND_SVG}</span><img class="ytthumb-sm" alt="" loading="lazy" decoding="async" src="thumbs/${encodeURIComponent(id)}.jpg" onerror="this.remove()">`;
  /* قرار أبونا ١٦ ديسمبر (١١:٣١ و١١:٤٤ م): السند يظهر كاقتباس + اسم الشاهد فقط.
     لا مرجع آية (supc) ولا لينك مصدر (supsrc/srcs) — ولا أي جزء منهم يظهر.
     عنوان الكارت من supkind: father → «شاهد آبائي» · writer → «شاهد تفسيري».
     فكري في خاناته (coptic/copticw) ومنسوبش لتادرس. quote-only والفاضي: بلا سند. */
  const supCard = it => {
    if (!it || it.supstate === 'quote-only') return '';
    var q = it.sup, w = it.supw, kind = it.supkind;
    if (!q && it.coptic) { q = it.coptic; w = it.copticw; kind = 'writer'; }
    if (!q) return '';
    var t = (kind === 'father') ? 'شاهد آبائي' : 'شاهد تفسيري';
    return '<div class="wit"><div class="withd">' + t + '</div><p class="witq">' + esc(q) + '</p>'
      + (w ? '<p class="witn">— ' + esc(w) + '</p>' : '') + '</div>';
  };
  function ytBlock(sid, name) {
    const list = (YT.map && YT.map[sid + '|' + name]) || [];
    if (!list.length) return '';
    if (list.length === 1) {
      const v = list[0];
      return `<a class="ytb" href="${ytURL(v.i)}" target="_blank" rel="noopener noreferrer">${ytIco(v.i)}<span class="ytt"><span class="ytlbl">اسمع العظة</span><span class="ytd">${esc(v.d)} · مسموعة</span></span></a>`;
    }
    return `<div class="ytbox"><div class="ythd">${ytIco(list[0].i)}<span class="ytlbl">اسمع العظة</span><span class="ytn">${ar(list.length)} عظات</span></div>` +
      list.map(v => `<a class="ytr" href="${ytURL(v.i)}" target="_blank" rel="noopener noreferrer">${ytIco(v.i)}<span class="ytt"><span class="yttx">${esc(v.t)}</span><span class="ytd">${esc(v.d)}</span></span></a>`).join('') + '</div>';
  }
  if (LITE) {
    for (const s of secs) {
      if (LITE.maxTitles > 0) s.titles = s.titles.slice(0, LITE.maxTitles);
      if (LITE.maxSermons > 0) s.titles.forEach(t => { t.s = t.s.slice(0, LITE.maxSermons); });
    }
    if (LITE.maxSections > 0) secs.length = Math.min(secs.length, LITE.maxSections);
    for (let i = secs.length - 1; i >= 0; i--) if (!secs[i].titles.length && !secs[i].pending) secs.splice(i, 1);
  }
  let fav = ls('occ-fav.v1', []), read = ls('occ-read.v1', []);
  let done = ls('occ-done.v1', []);
  let fs = ls('occ-fs.v1', 1.05);
  const LM = [.7, .8, .9, 1, 1.15, 1.3], LD = 3; let lh = ls('occ-lh.v1', LD); if (!(lh >= 0 && lh < LM.length)) lh = LD;
  /* بكرة أبونا (٢٤ ديسمبر ٢٠٢٦): بنخزّن القيمة الحقيقية — المعروض = الحقيقي ÷ ١٫٤ */
  /* 25 Dec 2026 (owner): the wheel used to start at 140 and read 140%, while agpeya
     reads 100% for the same comfortable size. Now the number is the real percent, with
     agpeya's range and step (50..200 by 1), and 100% renders exactly the size 140 used
     to render. Values saved by the old scale are converted once and stored under a new
     key, so they are never converted twice. */
  let fsR = ls('occ-fsr.v2', 0);
  if (!(fsR >= 50 && fsR <= 200)) {
    const oldR = ls('occ-fsr.v1', 0);
    fsR = (oldR >= 70 && oldR <= 280) ? Math.round(oldR / 1.4) : 100;
    if (!(fsR >= 50 && fsR <= 200)) fsR = 100;
    try { sv('occ-fsr.v2', fsR); } catch (e) { }
  }
  /* ٢٧ ديسمبر ٢٠٢٦ (أبونا): اللي بيتطبّق = اللي مكتوب على الصف (1.00 → 2.20 خطوة ٠٫٠٥)،
     وأي قيمة محفوظة أقل من 1.00 بتتطبّع لـ1.00. */
  let lhR = Number(ls('occ-lhr.v1', 1.45));
  if (!isFinite(lhR)) lhR = 1.45;
  lhR = Math.round(Math.max(1.0, Math.min(2.2, lhR)) * 100) / 100;
  try { sv('occ-lhr.v1', lhR); } catch (e) { }
  /* و`--v7-lh` هو اللي بيحكم line-height النص فعلًا (v7.js بيحقنه !important)،
     فبنكتبه من lhR في كل مرة — عشان الرقم اللي أبونا شايفه هو اللي بيتطبّق. */
  const applyLhNow = () => {
    try { document.documentElement.style.setProperty('--v7-lh', String(lhR)); } catch (e) { }
    const sc0 = document.querySelector('.sermon');
    if (sc0) { try { sc0.style.setProperty('--lm', (lhR / 1.4).toFixed(3)); } catch (e) { } }
  };
  window.applyOccLh = applyLhNow;
  try { applyLhNow(); } catch (e) { }
  const fsCss = () => (fsR * 0.0105).toFixed(3);   /* 100% = 1.05rem — نفس مقاس 140 القديم */
  /* 25 Dec 2026 (owner): the reading size in a sermon is driven by --fsn (oc9/oc10 pin
     font-size to calc(22.5px * --fsn/100)), and v7.js reads the same percent from
     localStorage['v7.fs']. So the wheel value has to be written there, exactly like
     agpeya does, otherwise the number moves and the text never does. */
  const applyFsNow = () => {
    try { document.documentElement.style.setProperty('--fsn', String(fsR)); } catch (e) { }
    try { localStorage.setItem('v7.fs', String(fsR)); } catch (e) { }
    const sc = document.querySelector('.sermon');
    if (sc) sc.style.setProperty('--fs', fsCss() + 'rem');
    else document.documentElement.style.setProperty('--oz', (fsR / 100).toFixed(3));
  };
  window.applyOccFs = applyFsNow;
  const pc = f => Math.round(f / 1.05 * 100) + '%';
  const key = (a, b, c) => a + '.' + b + '.' + c;
  /* M2: تباعد الأسطر كأمر واضح جوّه أدوات العظة (زي البكرة بالظبط، بيوصل نفس المتغيّر) */
  const SPC = [1.4, 1.7, 2.0];
  const spcOf = v => SPC.reduce((p, c) => Math.abs(c - v) < Math.abs(p - v) ? c : p, SPC[0]);
  const spcLab = () => ({ 1.4: 'عادي', 1.7: 'واسع', 2: 'أوسع' })[spcOf(lhR)] || 'عادي';
  const total = t => t.s.length;
  const secCount = s => s.titles.reduce((n, t) => n + t.s.length, 0);
  const secRead = s => s.titles.reduce((n, t, ti) => n + t.s.filter((x, i) => read.includes(key(s.id, ti, i))).length, 0);
  /* M2: التوست بقى منطقة إعلان (role=status + aria-live) — عشان «اتحفظت في المفضلة»
     و«تم النسخ» توصل لقارئ الشاشة زي ما البريف بيطلب، من غير أي تغيير في النص. */
  const toast = m => { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); t.setAttribute('aria-atomic', 'true'); document.body.appendChild(t); } t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1600); };
  /* M2: لو النسخ فشل (مفيش clipboard أو الإذن مرفوض) بنعرض النص نفسه في ورقة
     قابلة للتحديد والنسخ اليدوي بدل رسالة «تعذّر النسخ» وخلاص. النص هو نفسه
     اللي بيتنسخ — مفيش أي إعادة صياغة للمحتوى. */
  const copyFallback = (text, label) => {
    let d = document.getElementById('occCopyDlg');
    if (d) { try { d.remove(); } catch (e) { } }
    d = document.createElement('dialog');
    d.id = 'occCopyDlg';
    d.setAttribute('aria-label', label || 'نص العظة للنسخ');
    /* خلفية صلبة من الثيم الحالي + تعتيم برا الورقة بـbox-shadow بدل ::backdrop
       (مايحتاجش قاعدة CSS جديدة ولا style-src). */
    let _bg = '#fffdf8', _fg = '#241C1A';
    try {
      const w2 = document.querySelector('.wrap') || document.body;
      const cs = getComputedStyle(w2), cb = cs.backgroundColor, cf = cs.color;
      if (cb && cb !== 'transparent' && cb !== 'rgba(0, 0, 0, 0)') _bg = cb;
      if (cf) _fg = cf;
    } catch (e) { }
    d.style.cssText = 'position:fixed;inset:0;margin:auto;max-width:min(560px,92vw);width:92vw;max-height:88vh;border:1px solid rgba(127,127,127,.35);border-radius:14px;padding:0;background:' + _bg + ';color:' + _fg + ';box-shadow:0 0 0 100vmax rgba(0,0,0,.55),0 18px 50px rgba(0,0,0,.35);overflow:hidden';
    const ta = document.createElement('textarea');
    ta.readOnly = true; ta.value = text;
    ta.setAttribute('aria-label', label || 'نص العظة للنسخ');
    ta.style.cssText = 'display:block;width:100%;box-sizing:border-box;min-height:44vh;max-height:60vh;border:0;border-radius:14px 14px 0 0;padding:14px;font:inherit;line-height:1.8;background:transparent;color:inherit;resize:vertical';
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;justify-content:flex-start;padding:10px 12px;border-top:1px solid rgba(0,0,0,.12);flex-wrap:wrap';
    const sel = document.createElement('button');
    sel.type = 'button'; sel.className = 'ib'; sel.textContent = 'حدّد الكل';
    sel.onclick = () => { try { ta.focus(); ta.select(); } catch (e) { } };
    const cl = document.createElement('button');
    cl.type = 'button'; cl.className = 'ib'; cl.textContent = 'إغلاق';
    cl.onclick = () => { try { d.close(); } catch (e) { d.remove(); } };
    bar.appendChild(sel); bar.appendChild(cl);
    d.appendChild(ta); d.appendChild(bar);
    document.body.appendChild(d);
    try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
    d.addEventListener('close', () => { try { d.remove(); } catch (e) { } });
    try { ta.focus(); ta.select(); } catch (e) { }
    return d;
  };
  /* شريط التكبير على كل شاشة (طلب أبونا: التكبير في كل صفحة) — نفس شكل شريط العظة */
  const tuneBar = () => {
    const narrow = window.innerWidth <= 360;
    const bw = narrow ? 84 : 110, bh = 26, tw = narrow ? 40 : 44, fs2 = narrow ? 10 : 11, ww = narrow ? 42 : 54;
    const el = document.getElementById('bawWheelRow');
    if (el) {
      el.style.setProperty('flex', '0 0 ' + bw + 'px', 'important');
      el.style.setProperty('width', bw + 'px', 'important');
      el.style.setProperty('min-width', bw + 'px', 'important');
      el.style.setProperty('max-width', bw + 'px', 'important');
      el.style.setProperty('height', bh + 'px', 'important');
      el.style.setProperty('min-height', bh + 'px', 'important');
      el.style.setProperty('max-height', bh + 'px', 'important');
      el.querySelectorAll('.whl').forEach(w => { w.style.setProperty('height', bh + 'px', 'important'); w.style.setProperty('width', ww + 'px', 'important'); w.style.setProperty('min-width', ww + 'px', 'important'); });
    }
    const tb = document.getElementById('tb');
    if (tb) { tb.style.setProperty('flex', '0 0 ' + tw + 'px', 'important'); tb.style.setProperty('width', tw + 'px', 'important'); tb.style.setProperty('min-width', tw + 'px', 'important'); tb.style.setProperty('max-width', tw + 'px', 'important'); tb.style.setProperty('height', tw + 'px', 'important'); }
    const h1 = document.querySelector('header.top.bargrid .hd h1');
    if (h1) h1.style.setProperty('font-size', fs2 + 'px', 'important');
    try { if (typeof resyncWheel === 'function') resyncWheel(); } catch (e) { }
  };
  window.addEventListener('resize', () => { try { tuneBar(); } catch (e) { } try { fixBackPill(); } catch (e) { } });
  /* أبونا ٢٤ ديسمبر: البكرة كانت بتفضل على أول الصف (٥٠٪) لو الإقلاع سبق التخطيط.
     بعد أي تغيير مقاس نعيد ضبط موضع الصف المختار. */
  let wheelSyncAt = 0;
  const resyncWheel = () => {
    try {
      wheelSyncAt = Date.now();
      document.querySelectorAll('#bawWheelRow .whl').forEach(w => {
        const items = [].slice.call(w.querySelectorAll('.whl-in > span'));
        if (!items.length) return;
        const kind = w.getAttribute('data-whl');
        const real = kind === 'lh' ? lhR : fsR;
        const min = kind === 'lh' ? 1.0 : 50, step = kind === 'lh' ? 0.05 : 1;
        let idx = Math.round((real - min) / step);
        if (!isFinite(idx)) idx = 0;
        idx = Math.max(0, Math.min(items.length - 1, idx));
        const h = items[0].offsetHeight || 24;
        const target = idx * h;
        if (Math.abs(w.scrollTop - target) > 1) w.scrollTop = target;
        if (w.getAttribute('aria-valuenow') !== String(real)) w.setAttribute('aria-valuenow', String(real));
        items.forEach((s, i) => s.classList.toggle('on', i === idx));
      });
    } catch (e) { }
  };
  /* 25 Dec 2026 (owner): dragging the header wheel moved the rows but neither the number
     nor the text followed, and after a reload the position fell back to the first row.
     wheel.js caches the row height when it is wired, and it was wired before the rows had
     their height. So the app reads the geometry at the moment of use and applies the value
     itself: the number moves, the size moves, and the value is saved. */
  const applyFromBox = (w) => {
    const items = [].slice.call(w.querySelectorAll('.whl-in > span'));
    const it = items[0];
    if (!it || !it.offsetHeight) return false;
    const kind = w.getAttribute('data-whl');
    const min = kind === 'lh' ? 1.0 : 50, step = kind === 'lh' ? 0.05 : 1;
    let idx = Math.round(w.scrollTop / it.offsetHeight);
    idx = Math.max(0, Math.min(items.length - 1, idx));
    const val = kind === 'lh' ? Math.round((min + idx * step) * 100) / 100 : Math.round(min + idx * step);
    items.forEach((s, i) => s.classList.toggle('on', i === idx));
    if (w.getAttribute('aria-valuenow') !== String(val)) w.setAttribute('aria-valuenow', String(val));
    if (kind === 'lh') {
      lhR = Math.max(1.0, Math.min(2.2, val));
      try { sv('occ-lhr.v1', lhR); } catch (e) { }
      applyLhNow();
    } else {
      fsR = Math.max(50, Math.min(200, val));
      try { sv('occ-fsr.v2', fsR); } catch (e) { }
      applyFsNow();
    }
    return true;
  };
  const wireRowWheels = () => {
    const row = document.getElementById('bawWheelRow');
    if (!row) return;
    row.querySelectorAll('.whl').forEach(w => {
      if (w.__occWired) return;
      w.__occWired = 1;
      let t = null;
      w.addEventListener('scroll', () => {
        if (t) clearTimeout(t);
        t = setTimeout(() => {
          if (Date.now() - wheelSyncAt < 600) return;   /* ده تحريك من الكود مش سحب من أبونا */
          applyFromBox(w);
        }, 200);
      }, { passive: true });
    });
  };
  /* الموضع بيرجع صفر لأن scrollTop بيتحط والحاوية لسه scrollHeight = 0 والمتصفح
     بيرفض القيمة. بنستنى ResizeObserver على الحاوية نفسها: بيصحى أول ما تاخد
     ارتفاعها. بنحط الموضع بارتفاع الصف الحقيقي، وبنبعت حدث scroll لـwheel.js،
     وبعدها بنطبّق القيمة بنفسنا عشان الرقم يبقى صح مهما كان اللي wheel.js شافه.
     المراقب بيتقفل بعد أول نجاح. */
  const settleWheelPos = () => {
    const row = document.getElementById('bawWheelRow');
    if (!row) return;
    const boxes = [].slice.call(row.querySelectorAll('.whl'));
    if (!boxes.length) return;
    const one = (w) => {
      const it = w.querySelector('.whl-in > span');
      if (!it || !it.offsetHeight) return false;
      if (w.scrollHeight <= w.clientHeight) return false;
      const kind = w.getAttribute('data-whl');
      const real = kind === 'lh' ? lhR : fsR;
      const min = kind === 'lh' ? 1.0 : 50, step = kind === 'lh' ? 0.05 : 1;
      const n = w.querySelectorAll('.whl-in > span').length;
      const idx = Math.max(0, Math.min(n - 1, Math.round((real - min) / step)));
      const target = idx * it.offsetHeight;
      wheelSyncAt = Date.now();          /* قيم wheel.js أثناء ده مش موثوقة */
      if (Math.abs(w.scrollTop - target) > 1) w.scrollTop = target;
      const ok = Math.abs(w.scrollTop - target) <= 1;
      if (ok) { const items = [].slice.call(w.querySelectorAll('.whl-in > span')); items.forEach((s, i) => s.classList.toggle('on', i === idx)); if (w.getAttribute('aria-valuenow') !== String(real)) w.setAttribute('aria-valuenow', String(real)); }
      return ok;
    };
    const attempt = () => {
      let ok = true;
      boxes.forEach(w => { if (!one(w)) ok = false; });
      return ok;
    };
    if (attempt()) return;
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => { if (attempt()) { try { ro.disconnect(); } catch (e) { } } });
      boxes.forEach(w => { try { ro.observe(w); } catch (e) { } });
      setTimeout(() => { try { ro.disconnect(); } catch (e) { } }, 8000);
    }
    /* الهيدر بيتعاد بناؤه بعد كده، فالمراقب اللي على البكرة القديمة ما بيصحاش.
       مراقب واحد على body (childList بس) بيعيد المحاولة على البكرة الحالية. */
    if (!window.__occPosObs) {
      window.__occPosObs = 1;
      let q = 0;
      const again = () => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; try { settleWheelPos(); } catch (e) { } }); };
      try { new MutationObserver(again).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
      addEventListener('hashchange', again);
    }
  };
  const onWheel = (k, v) => {
    /* wheel.js بيقرا ارتفاع الصف المخزّن وقت الربط، فقيمته بتبقى غلط لو الصف
       ما كانش خد ارتفاعه. أثناء ضبط الموضع من الكود بنتجاهل قيمته. */
    if (Date.now() - wheelSyncAt < 700) return;
    if (k === 'lh') {
      lhR = Math.max(1.0, Math.min(2.2, Number(v) || 1.45));
      try { sv('occ-lhr.v1', lhR); } catch (e) { }
      applyLhNow();
    } else {
      fsR = Math.max(50, Math.min(200, Math.round(v)));
      try { sv('occ-fsr.v2', fsR); } catch (e) { }
      applyFsNow();
    }
  };
  /* 25 Dec 2026 (owner): the shared header layer rewrites the back pill after we build
     it — at 320 it sets font-size:0 and hides the chevron, so the pill ends up empty,
     and at 320/360 the width was pinned to 44px. The pill takes its width from its
     content now, like agpeya: label + chevron visible, 10px on each side. Only width,
     text size and the chevron's visibility are touched; place and order stay as they are. */
  const fixBackPill = () => {
    const bk = document.querySelector('header.top #backPill');
    if (!bk) return;
    if (!bk.__occPillObs) {
      bk.__occPillObs = 1;
      /* الطبقة المشتركة بتكتب على style الزر بعدنا، فبنراقب الستايل نفسه (مش الشجرة)
         وبنعيد الضبط بس لما القيمة تكون مختلفة — مفيش لوب. */
      try {
        let q = 0;
        new MutationObserver(() => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; try { fixBackPill(); } catch (e) { } }); }).observe(bk, { attributes: true, attributeFilter: ['style'] });
      } catch (e) { }
    }
    /* على أقل من ٣٦٠ الهيدر مابيسعش زر بعرض ٨٥px مع بكرة بعرضها الأصلي، فبنضيّق
       حشو الزر وخطه درجة (لسه ≥٤px من كل جنب) عشان البكرة تفضل بعرضها وما يحصلش تداخل. */
    const narrow = window.innerWidth < 360;
    const want = narrow
      ? { 'font-size': '11.5px', 'gap': '2px', 'padding-left': '4px', 'padding-right': '4px', 'width': 'auto', 'min-width': '44px', 'max-width': 'none', 'flex': '0 0 auto', 'box-sizing': 'border-box' }
      : { 'font-size': '12.5px', 'gap': '4px', 'padding-left': '10px', 'padding-right': '10px', 'width': 'auto', 'min-width': '44px', 'max-width': 'none', 'flex': '0 0 auto', 'box-sizing': 'border-box' };
    Object.keys(want).forEach(k => { if (bk.style.getPropertyValue(k) !== want[k]) bk.style.setProperty(k, want[k], 'important'); });
    /* الطبقة المشتركة بتقيس عرض البكرتين من المساحة الفاضلة، فلما الزر كبر ضيّقتهم
       لـ٢٨px و«100%» ما بقاش داخل فيهم. بنثبّت أقل عرض يسمح بالرقم (٣٨px) — قريب من
       عرض main (42) — عشان الرقمين ما يتلخبطوش. */
    const row = document.querySelector('header.top .bargrid-whl');
    if (row) {
      [].forEach.call(row.querySelectorAll('.whl'), w => {
        if (parseFloat(getComputedStyle(w).width) < 42) {
          if (w.style.getPropertyValue('min-width') !== '42px') w.style.setProperty('min-width', '42px', 'important');
          if (w.style.getPropertyValue('width') !== '42px') w.style.setProperty('width', '42px', 'important');
        }
      });
    }
    /* السهم اللي أبونا بيشوفه في main بترسمه الطبقة المشتركة (pseudo-element)، وsvg
       بتاعنا مخفي. لو أظهرناه بيطلع سهمين — فبنسيبه مخفي زي ما هو. */
  };
  const fmtVal = (kind, v) => kind === 'lh' ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)) + '%';
  /* 25 Dec 2026 (owner): الرقم اللي أبونا بيقراه ما يعتمدش على الموضع.
     بنحاول نضبط الموضع في rAF (لو الحاوية لسه مش قابلة للسكرول بنستنى الإطار اللي بعده)،
     وفي كل الحالات بنكتب الرقم من القيمة المحفوظة: لو الموضع ضبط، الصف في النص هو القيمة؛
     ولو ما ضبطش، بنكتب الرقم على الصف الظاهر نفسه. أول ما أبونا يلمس البكرة بنعيد بناءها
     من القيمة عشان نصوص الصفوف ترجع أصلها. */
  const ensureNumber = () => {
    const row = document.getElementById('bawWheelRow');
    if (!row) return;
    const boxes = [].slice.call(row.querySelectorAll('.whl'));
    if (!boxes.length) return;
    let frames = 0;
    const step = () => {
      frames++;
      let pending = false;
      boxes.forEach(w => {
        const kind = w.getAttribute('data-whl');
        const real = kind === 'lh' ? lhR : fsR;
        const min = kind === 'lh' ? 1.0 : 50, stepV = kind === 'lh' ? 0.05 : 1;
        const items = [].slice.call(w.querySelectorAll('.whl-in > span'));
        const it = items[0];
        if (!it || !it.offsetHeight) { pending = true; return; }
        const idx = Math.max(0, Math.min(items.length - 1, Math.round((real - min) / stepV)));
        const target = idx * it.offsetHeight;
        if (Math.abs(w.scrollTop - target) > 1) {
          wheelSyncAt = Date.now();
          w.scrollTop = target;
        }
        const off = Math.abs(w.scrollTop - target) > 1;
        const center = Math.max(0, Math.min(items.length - 1, Math.round(w.scrollTop / it.offsetHeight)));
        if (off) {
          pending = true;
          /* لو الموضع ما اتظبطش بعد كذا إطار، البكرة نفسها بايظة (اتربطت وارتفاعها
             صفر). بنعيد بناءها من القيمة، والربط الجديد بياخد الارتفاع الصح. */
          if (frames > 6 && (w.__occRebuild || 0) < 2) {
            w.__occRebuild = (w.__occRebuild || 0) + 1;
            try {
              const row2 = document.getElementById('bawWheelRow');
              if (row2 && window.BAWWhl) {
                row2.innerHTML = BAWWhl.html('fs', fsR) + BAWWhl.html('lh', lhR);
                BAWWhl.init(document, onWheel);
                return;
              }
            } catch (e) { }
          }
          const cell = items[center];
          const txt = fmtVal(kind, real);
          if (cell && cell.textContent !== txt) { cell.textContent = txt; w.__occPatched = 1; }
        }
        items.forEach((s, i) => s.classList.toggle('on', i === center));
        if (w.getAttribute('aria-valuenow') !== String(real)) w.setAttribute('aria-valuenow', String(real));
      });
      if (pending && frames < 40) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  /* لو الرقم اتكتب على صف، أول لمسة بتعيد بناء البكرة من القيمة (نصوص الصفوف ترجع أصلها). */
  const restoreOnTouch = () => {
    const row = document.getElementById('bawWheelRow');
    if (!row) return;
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(ev => row.addEventListener(ev, () => {
      const w = row.querySelector('.whl[data-whl="fs"]');
      if (w && w.__occPatched && window.BAWWhl) {
        w.__occPatched = 0;
        row.innerHTML = BAWWhl.html('fs', fsR) + BAWWhl.html('lh', lhR);
        try { BAWWhl.init(document, () => { }); } catch (e) { }
        ensureNumber();
      }
    }, { passive: true }));
  };
  /* fillWheel ساعات بيشتغل قبل ما صف البكرة يبقى في الـDOM (الرسم الأول في الريفريش)،
     فكل الضبط كان بيرجع من غير ما يعمل حاجة. المراقب ده بيعيد المحاولة أول ما الـDOM
     يتغيّر، وبيسكت بعد ٦ ثواني أو أول ما الموضع يظبط، عشان ما يمنعش سحب أبونا. */
  let wheelKickUntil = 0;
  const wheelNeedsFix = () => {
    const row = document.getElementById('bawWheelRow');
    if (!row) return false;
    let need = false;
    [].forEach.call(row.querySelectorAll('.whl'), w => {
      if (need) return;
      const it = w.querySelector('.whl-in > span');
      if (!it || !it.offsetHeight) { need = true; return; }
      const kind = w.getAttribute('data-whl');
      const real = kind === 'lh' ? lhR : fsR;
      const min = kind === 'lh' ? 1.0 : 50, step = kind === 'lh' ? 0.05 : 1;
      const idx = Math.round((real - min) / step);
      if (Math.abs(w.scrollTop - idx * it.offsetHeight) > 1) need = true;
    });
    return need;
  };
  const kickWheel = () => {
    try { fixBackPill(); } catch (e) { }
    if (!wheelNeedsFix()) return;
    try { settleWheelPos(); } catch (e) { }
    try { ensureNumber(); } catch (e) { }
  };
  const armWheelKick = () => {
    wheelKickUntil = Date.now() + 30000;
    let q = 0;
    const again = () => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; kickWheel(); }); };
    if (!window.__occKickObs) {
      window.__occKickObs = 1;
      try { new MutationObserver(again).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
      addEventListener('hashchange', () => { armWheelKick(); });
      addEventListener('load', () => { armWheelKick(); });
    }
    setTimeout(kickWheel, 200); setTimeout(kickWheel, 700); setTimeout(kickWheel, 1500); setTimeout(kickWheel, 3000);
  };
  const fillWheel = () => {
    const el = document.getElementById('bawWheelRow');
    /* البكرة بتتبني من القيمة المحفوظة، ولو القيمة اتغيّرت بنعيد بناءها عشان
       wheel.js يحسب الموضع من aria-valuenow الصح بدل ما يفضل على أول صف. */
    if (el && window.BAWWhl) {
      const cur = el.querySelector('.whl[data-whl="fs"]');
      if (!cur || cur.getAttribute('aria-valuenow') !== String(fsR)) el.innerHTML = BAWWhl.html('fs', fsR) + BAWWhl.html('lh', lhR);
    }
    tuneBar(); resyncWheel(); wireRowWheels(); settleWheelPos(); ensureNumber(); restoreOnTouch(); armWheelKick();
    try { fixBackPill(); } catch (e) { }
    /* wheel.js بيعيد ضبط الموضع من قيمته المخزّنة على ٧٠٠/١٥٠٠/٤٠٠٠ مللي، ولو
       الارتفاع كان صفر بيرجّعه لأول صف. فبنعيد تثبيت الموضع والقيمة مع كل مرة،
       وبنسكت أول ما أبونا يلمس البكرة. */
    (() => {
      const row = document.getElementById('bawWheelRow');
      let stop = false;
      if (row) ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(ev => row.addEventListener(ev, () => { stop = true; }, { passive: true }));
      let n = 0;
      const tick = () => {
        if (stop || n++ > 16) return;
        try { settleWheelPos(); } catch (e) { }
        setTimeout(tick, 350);
      };
      setTimeout(tick, 80);
    })();

    if (window.BAWWhl) BAWWhl.init(document, onWheel);
  };
  const zbar = () => `<div class="zb zrow bawwhlrow" role="group" aria-label="حجم الخط">${window.BAWWhl ? BAWWhl.html('fs', fsR) : ''}</div>`;
  const applyZoom = () => {
    const sc = document.querySelector('.sermon');
    if (sc) { sc.style.setProperty('--fs', fsCss() + 'rem'); document.documentElement.style.removeProperty('--oz'); }
    else document.documentElement.style.setProperty('--oz', (fs / 1.05).toFixed(3));
    document.querySelectorAll('.zv').forEach(z => { z.textContent = pc(fs); });
  };

  function searchPanel() {
    const cats = `<div class="schips" role="group" aria-label="فلتر القسم"><button class="schip${scat ? '' : ' on'}" type="button" data-cat="">الكل</button>` +
      secs.map(s => `<button class="schip${scat === s.id ? ' on' : ''}" type="button" data-cat="${esc(s.id)}">${esc(s.name)}</button>`).join('') + `</div>`;
    return `<div class="searchbox" id="occsearch">` +
      `<label class="sbl" for="occq">ابحث في عناوين المناسبات</label>` +
      `<input id="occq" type="search" value="${esc(sq)}" placeholder="اكتب جزءًا من العنوان" autocomplete="off" enterkeyhint="search">` +
      cats + `<div class="srchstat" id="occstat" role="status" aria-live="polite"></div>` +
      `<div class="occres" id="occres"></div></div>`;
  }
  /* نتائج البحث: عنوان + القسم + عدد العظات + أول شاهد من البيانات نفسها */
  function paintSearch() {
    const box = document.getElementById('occres'), stat = document.getElementById('occstat');
    if (!box || !stat) return;
    const hits = findTitles(sq, scat);
    if (!sq.trim()) { stat.textContent = ''; box.innerHTML = ''; return; }
    const nsec = new Set(hits.map(z => z.s.id)).size;
    stat.textContent = hits.length ? ar(hits.length) + ' عنوان في ' + ar(nsec) + (nsec === 1 ? ' قسم' : ' أقسام') : 'لا يوجد عنوان مطابق';
    box.innerHTML = hits.length ? hits.map(z => `<a class="row" href="#/t/${esc(z.s.id)}/${z.ti}"><span class="no">${ar(z.t.s.length)}</span><span class="tx"><span class="tt">${esc(z.t.n)}</span><span class="sub">${esc(z.s.name)}${z.ref ? ' · ' + esc(isoNums(z.ref)) : ''}</span></span></a>`).join('') : '';
  }
  function bindSearch() {
    const inp = document.getElementById('occq');
    if (inp) {
      inp.oninput = () => { sq = inp.value; paintSearch(); };
      if (sq) paintSearch();
    }
    document.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => {
      scat = b.dataset.cat || '';
      document.querySelectorAll('[data-cat]').forEach(x => x.classList.toggle('on', (x.dataset.cat || '') === scat));
      paintSearch();
    });
  }
  function home() {
    let h = head('عظات مناسبات', scnt(secs.reduce((n, s) => n + secCount(s), 0)) + ' · العناصر وشواهدها الآبائية', HUB_BACK);
    /* أبونا ٢٦ ديسمبر: كارت «تابع من حيث توقفت» اتشال من الرئيسية (مش موجود في الـDOM خالص). */
    const f = fav.length;
    /* M2: عمود الأقسام على الديسكتوب (البريف: Desktop keeps categories in the right column).
       في RTL العمود الأول (يمين) هو اللي واخد ٢٤٠px، فالأقسام تبقى على اليمين والمحتوى جنبها.
       على الموبايل العمود مخفي والشرايط جوه صندوق البحث هي الوسيلة. */
    const catsRail = () => `<nav class="occ-cats" aria-label="أقسام المناسبات"><p class="occ-cats-h">الأقسام</p>` +
      secs.map(s => `<a class="occ-cat${scat === s.id ? ' on' : ''}" href="#/s/${esc(s.id)}"${scat === s.id ? ' aria-current="true"' : ''}><span class="occ-cat-n">${esc(s.name)}</span><span class="occ-cat-c">${ar(secCount(s))}</span></a>`).join('') + `</nav>`;
    h += `<div class="occ-lay">${catsRail()}<div class="occ-main">`;
    h += `<div class="grid two">${secs.map(s => { const c = secCount(s), r = secRead(s); return `<a class="card${c ? '' : ' soon'}" href="#/s/${s.id}"><img class="ph" src="${DB}img/logo-${s.id}.svg" alt="" width="96" height="96"><span class="nm">${esc(s.name)}</span>${c ? `<span class="bar"><i style="width:${Math.round(r / c * 100)}%"></i></span>` : ''}</a>`; }).join('')}</div>`;
    h += `</div></div>`;
    if (f) h += `<p class="sec-h">المفضلة ★</p><div class="grid">${fav.map(k => { const [sid, ti, i] = k.split('.'); const s = secs.find(x => x.id === sid); if (!s) return ''; const t = s.titles[+ti]; const x = t && t.s[+i]; return x ? row(s, +ti, +i, x, s.name + ' · ' + t.n) : ''; }).join('')}</div>`;
    h += `<p class="credit">تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم</p><p class="credit">صور الأقسام من مصادر حرة الاستخدام.</p>`;
    return h;
  }
  function row(s, ti, i, x, sub) {
    const k = key(s.id, ti, i), done = read.includes(k);
    return `<a class="row${done ? ' done' : ''}" href="#/d/${s.id}/${ti}/${i}"><span class="no">${done ? '✓' : ar(i + 1)}</span><span class="tx"><span class="tt">${esc(x.t)}</span><span class="sub">${esc(isoNums(sub || x.ref))}</span></span>${fav.includes(k) ? '<span class="st">★</span>' : ''}</a>`;
  }
  function section(sid) {
    const s = secs.find(x => x.id === sid); if (!s) return home();
    let h = head(s.name, s.titles.length ? tcnt(s.titles.length) : 'قيد الإعداد', '#/');
    h += `<p class="crumb"><a href="#/">الرئيسية</a> › ${esc(s.name)}</p>`;
    const mixed = s.titles.some(t => !t.s.length) && s.titles.some(t => t.s.length);
    h += s.titles.length ? `<div class="grid${mixed ? ' counted' : ''}">${s.titles.map((t, ti) => `<a class="row" href="#/t/${s.id}/${ti}"><span class="no">${ar(ti + 1)}</span><span class="tx"><span class="tt">${esc(t.n)}</span><span class="sub">${t.s.length ? scnt(t.s.length) : 'قيد الإعداد'}</span></span></a>`).join('')}</div>` : `<p class="empty">عظات هذا القسم قيد الإعداد.<br>هنضيفها هنا قريبًا.</p>`;
    return h;
  }
  function title(sid, ti) {
    const s = secs.find(x => x.id === sid), t = s && s.titles[ti]; if (!t) return home();
    let h = head(t.n, s.name, '#/s/' + sid);
    h += `<p class="crumb"><a href="#/">الرئيسية</a> › <a href="#/s/${esc(sid)}">${esc(s.name)}</a> › ${esc(t.n)}</p>`;
    h += ytBlock(s.id, t.n);
    h += t.s.length ? `<div class="grid">${t.s.map((x, i) => row(s, ti, i, x, x.ref)).join('')}</div>` : '<p class="empty">عظات هذا العنوان قيد الإعداد.</p>';
    return h;
  }
  const bodyP = {};
  /* نص العظة: ملف لكل عنوان (occ-body-<قسم>-<عنوان>.json) بدل ملف القسم كله —
     كان أي عظة بتحمّل نصوص ١٠ عناوين (~١٢٠KB مضغوطة) عشان تعرض عظة واحدة.
     ولو الملف الصغير مش موجود (نسخة قديمة أو أوفلاين) بنرجع لملف القسم كامل. */
  const fillTitle = (sid, ti) => items => {
    const s = secs.find(z => z.id === sid), t = s && s.titles[ti];
    if (!t) return;
    t.s.forEach((x, i) => {
      /* ٢٨ ديسمبر ٢٠٢٦: العظة بقت كائن {t, ref, m, names, items} — الفكرة في جملة
         وأسماء العناصر السبعة قبل الشرح. الشكل القديم (مصفوفة عناصر) لسه بيتقرا زي ما هو. */
      const b = (items || [])[i];
      if (b && !Array.isArray(b) && Array.isArray(b.items)) {
        x.m = b.m || '';
        x.names = Array.isArray(b.names) && b.names.length ? b.names : null;
        x.items = b.items;
      } else {
        x.m = ''; x.names = null; x.items = b || [];
      }
      if (LITE && LITE.maxItems > 0) { x.items = x.items.slice(0, LITE.maxItems); x.items.forEach(it => { if (Array.isArray(it.l) && it.l.length > LITE.maxItems) it.l = it.l.slice(0, LITE.maxItems); }); }
    });
  };
  const ensure = (sid, ti) => {
    const bk = sid + ':' + ti;
    if (bodyP[bk]) return bodyP[bk];
    const split = (EARLY_KEY === bk && EARLY_BODY) ? EARLY_BODY : getJ(DB + 'data/occ-body-' + sid + '-' + ti + '.json', 2);
    bodyP[bk] = split.then(fillTitle(sid, ti))
      .catch(() => getJ(DB + 'data/occ-body-' + sid + '.json', 4).then(b => fillTitle(sid, ti)(b[ti] || [])))
      .catch(e => { delete bodyP[bk]; throw e; });
    return bodyP[bk];
  };
  function sermon(sid, ti, i) {
    const s = secs.find(x => x.id === sid), t = s && s.titles[ti], x = t && t.s[i]; if (!x) return home();
    if (!x.items) {
      const hh = location.hash;
      ensure(sid, ti).then(() => { if (location.hash === hh) route(); }, () => { if (location.hash === hh) { const w = document.querySelector('.wrap .loading'); if (w) w.innerHTML = 'تعذّر تحميل العظة.<br><button class="ib" id="rt">إعادة المحاولة</button>'; const b = document.getElementById('rt'); if (b) b.onclick = () => route(); } });
      return head(t.n, s.name, '#/t/' + sid + '/' + ti) + '<p class="loading">جارٍ تحميل العظة…</p>';
    }
    const k = key(sid, ti, i);
    if (!read.includes(k)) { read.push(k); sv('occ-read.v1', read); }
    sv('occ-last.v1', k);
    const isF = fav.includes(k);
    let h = head(t.n, s.name, '#/t/' + sid + '/' + ti);
    /* M2: العنوان والمرجع فوق الهدف والعناصر، والمفضلة جنب العنوان */
    const nCount = (function () { try { const J = JSON.parse(localStorage.getItem('v7.notes.occasions') || '{}'); return (J[k] || []).length; } catch (e) { return 0; } })();
    const sndList = (YT.map && YT.map[sid + '|' + t.n]) || [];
    const sndHref = sndList.length ? ytURL(sndList[0].i) : '';
    h += `<div class="sermon" style="--fs:${fsCss()}rem;--lm:${(lhR / 1.4).toFixed(3)}"><p class="crumb"><span class="crumb-trail"><a class="cs" href="#/s/${sid}">${esc(s.name)}</a><span class="csep"> › </span><a class="ct" href="#/t/${sid}/${ti}">${esc(t.n)}</a></span><span class="crumb-count"><span class="cq">› </span>عظة ${ar(i + 1)} من ${ar(t.s.length)}</span></p>
    <div class="shead"><h2>${esc(x.t)}</h2><button class="ib favb${isF ? ' on' : ''}" data-a="fav" aria-pressed="${isF ? 'true' : 'false'}">${isF ? '★ في المفضلة' : '☆ أضف للمفضلة'}</button><a class="pbtn prbtn" href="print.html?s=${encodeURIComponent(sid)}&t=${ti}&i=${i}&p=${(function(){try{var v=localStorage.getItem('occ-print-paper');return (v==='A6'||v==='A5'||v==='A4'||v==='Letter')?v:'A4';}catch(e){return 'A4';}})()}" target="_blank" rel="noopener" aria-label="طباعة العظة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 9V3.8h11V9"/><path d="M6.5 17.5H4.2A1.7 1.7 0 0 1 2.5 15.8v-4.6A1.7 1.7 0 0 1 4.2 9.5h15.6a1.7 1.7 0 0 1 1.7 1.7v4.6a1.7 1.7 0 0 1-1.7 1.7h-2.3"/><path d="M6.5 14h11v6.2h-11z"/></svg><span>طباعة</span></a></div>
    ${x.ref ? `<p class="sref">${esc(isoNums(x.ref))}</p>` : ''}
    ${x.m ? `<p class="sermm">${esc(x.m)}</p>` : ''}
    <div class="sermprint" role="group" aria-label="مقاس الورق">${['A6','A5','A4','Letter'].map(p=>{const on=p===((function(){try{var v=localStorage.getItem('occ-print-paper');return (v==='A6'||v==='A5'||v==='A4'||v==='Letter')?v:'A4';}catch(e){return 'A4';}})());return `<button type="button" class="psz${on?' on':''}" data-psz="${p}" aria-pressed="${on}">${p}</button>`;}).join('')}</div>
    <div class="tools"><div class="actgroup" role="group" aria-label="أدوات العظة"><p class="aglabel">أدوات العظة</p><div class="agrow"><button class="ib" data-a="copy">نسخ العظة</button><button class="ib" data-a="space">تباعد الأسطر: ${spcLab()}</button>${sndHref ? `<a class="ib" href="${sndHref}" target="_blank" rel="noopener noreferrer">اسمع العظة</a>` : ''}<button class="ib" data-a="notes">الملاحظات (${ar(nCount)})</button></div></div></div>`;
    /* ٢٧ ديسمبر ٢٠٢٦ (طلب أبونا): أسماء العناصر السبعة مكتوبة في أول العظة قبل الشرح —
       نص عادي بلا دوسة، وبعدد العناصر الفعلي لو كان مختلف. */
    if (Array.isArray(x.names) && x.names.length) {
      h += `<div class="sernames"><p class="sernh">عناصر العظة</p><ol class="sernl">` +
        x.names.map((nm, j) => `<li><span class="sernnum" aria-hidden="true">${ar(j + 1)}</span><span class="serntxt">${esc(nm)}</span></li>`).join('') +
        `</ol></div>`;
    }
    let elN = 0;
    /* ٢٨ ديسمبر ٢٠٢٦: شارة نوع السند كانت بتطلع بالإنجليزي («quote» · «malaty» · «writer»)
       وسط واجهة عربية. بقت بالعربي زي عظات يومية، وأي قيمة مش معروفة ما تطلعش. */
    const KLBL = { quote: 'سند حرفي', malaty: 'شرح من التفسير', writer: 'شرح' };
    x.items.forEach((it, n) => {
      const cls = it.v ? 'verse' : (it.w ? 'fa' : (it.s === 'الهدف' ? 'aim' : (it.s === 'الاتجاه' ? 'dir' : '')));
      const pts = it.l ? `<ol class="pts">${it.l.map((z, pi) => { const dk = k + '.' + n + '.' + pi, on = done.includes(dk); return `<li class="pt${on ? ' on' : ''}" data-a="pt" data-e="${n}" data-p="${pi}" role="button" tabindex="0"><span class="ptck" aria-hidden="true">${on ? '✓' : ''}</span><span class="ptx">${esc(z)}</span></li>`; }).join('')}</ol>` : (it.v ? `<p class="ix vv">${esc(it.v)}</p><p class="ix ex">${esc(it.x)}</p>` : `<p class="ix">${esc(it.x)}</p>`);
      /* قرار أبونا ١٦ ديسمبر: السند ما يظهرش للقارئ — اسم الشاهد بس، بلا عمل ولا موضع ولا زر مصدر.
         الحقول (o/c/src) فاضلة في الداتا زي ما هي. */
      h += `<div class="item ${cls}"><div class="ih"><span class="in">${it.v ? ar(++elN) : ''}</span><span class="is">${esc(it.s)}</span>${it.k && KLBL[it.k] ? `<span class="ik">${KLBL[it.k]}</span>` : ''}</div>${pts}${it.r ? `<span class="rf">${esc(isoNums(it.r))}</span>` : ''}${supCard(it)}${it.w ? `<span class="wh">${esc(it.w)}</span>` : ''}</div>`;
    });
    const pv = i > 0 ? `<a class="ib" href="#/d/${sid}/${ti}/${i - 1}">› السابقة</a>` : '', nx = i < t.s.length - 1 ? `<a class="ib" href="#/d/${sid}/${ti}/${i + 1}">التالية ‹</a>` : '';
    h += `<div class="nav">${nx}${pv}</div></div>`;
    return h;
  }
  function plain(sid, ti, i) {
    const s = secs.find(x => x.id === sid), t = s.titles[ti], x = t.s[i];
    return [t.n + ' · ' + x.t, ''].concat(x.items.map((it, n) => ar(n + 1) + '. ' + it.s + ': ' + (it.l ? '\n' + it.l.map(z => '- ' + z).join('\n') : it.x) + (it.r ? ' (' + isoNums(it.r) + ')' : '') + (it.w ? ' (' + it.w + '، ' + it.c + ')' : ''))).join('\n');
  }
  /* الفتات: لو المسار مش داخل، نشيل اسم العنوان ونسيب اسم القسم + «…» مستقلة —
     عشان ما يتقصّش نص كلمة (طلب أبونا ٢٦ ديسمبر). */
  function fitCrumb(){
    try{
      var c=document.querySelector('.sermon .crumb'); if(!c) return;
      var t=c.querySelector('.crumb-trail'); if(!t) return;
      t.classList.remove('cut');
      if(t.scrollWidth>t.clientWidth+1) t.classList.add('cut');
    }catch(e){}
  }
  if(typeof addEventListener==='function'){
    addEventListener('resize',function(){ fitCrumb(); });
    addEventListener('load',function(){ fitCrumb(); });
    setTimeout(fitCrumb,300); setTimeout(fitCrumb,1200); setTimeout(fitCrumb,2500);
  }
  const scrollMem = {};
  let lastHash = '';
  function route() {
    if (lastHash) scrollMem[lastHash] = window.scrollY || 0;   /* موضع كل شاشة يترجع عند الرجوع */
    const p = location.hash.replace(/^#\/?/, '').split('/');
    let h;
    if (p[0] === 's') h = section(p[1]);
    else if (p[0] === 't') h = title(p[1], +p[2]);
    else if (p[0] === 'd') h = sermon(p[1], +p[2], +p[3]);
    else h = home();
    paint(h);
    bindSearch();
    fillWheel();
    applyZoom();
    fitCrumb();
    if (window.BAWWhl) BAWWhl.init($app, onWheel);
    window.scrollTo(0, scrollMem[location.hash] || 0);
    lastHash = location.hash;
    document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = b.dataset.a, k = key(p[1], p[2], p[3]);
      if (a === 'pt') {
        const dk2 = k + '.' + b.dataset.e + '.' + b.dataset.p;
        done = done.includes(dk2) ? done.filter(z => z !== dk2) : done.concat(dk2);
        sv('occ-done.v1', done);
        const on = done.includes(dk2);
        b.classList.toggle('on', on);
        const ck = b.querySelector('.ptck'); if (ck) ck.textContent = on ? '✓' : '';
        return;
      }
      if (a === 'fav') {
        const on = !fav.includes(k);
        const next = on ? fav.concat(k) : fav.filter(z => z !== k);
        try { localStorage.setItem('occ-fav.v1', JSON.stringify(next)); } catch (e) { toast('تعذّر الحفظ على الجهاز'); return; }
        fav = next;                                   /* الإعلان بعد نجاح التخزين بس */
        document.querySelectorAll('[data-a="fav"]').forEach(el => { el.classList.toggle('on', on); el.setAttribute('aria-pressed', on ? 'true' : 'false'); el.textContent = on ? '★ في المفضلة' : '☆ أضف للمفضلة'; });
        toast(on ? 'اتحفظت في المفضلة' : 'اتشالت من المفضلة');
      }
      else if (a === 'space') {
        const cur2 = spcOf(lhR), next = SPC[(SPC.indexOf(cur2) + 1) % SPC.length];
        lhR = next; sv('occ-lhr.v1', lhR);
        const sc = document.querySelector('.sermon'); if (sc) sc.style.setProperty('--lm', (lhR / 1.4).toFixed(3));
        document.querySelectorAll('[data-a="space"]').forEach(el => el.textContent = 'تباعد الأسطر: ' + spcLab());
        toast('تباعد الأسطر: ' + spcLab());
      }
      else if (a === 'notes') {
        const nb = document.getElementById('notesBox');
        if (nb) { nb.scrollIntoView({ block: 'center' }); const f2 = nb.querySelector('textarea,input'); if (f2) f2.focus({ preventScroll: true }); }
        else toast('الملاحظات بتحمّل مع العظة…');
      }
      else if (a === 'copy') { const t = plain(p[1], +p[2], +p[3]); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('تم النسخ'), () => { toast('تعذّر النسخ — النص تحت جاهز للتحديد'); copyFallback(t, 'نص العظة للنسخ'); }); }
      else if (a === 'lh') { lh = (lh + 1) % LM.length; sv('occ-lh.v1', lh); document.querySelector('.sermon').style.setProperty('--lm', LM[lh]); toast('تباعد الأسطر: ' + (lh + 1) + ' من ' + LM.length + (lh === LD ? ' (الأصلي)' : '')); }
      else { fs = a === 'zreset' ? 1.05 : Math.max(.9, Math.min(1.5, +(fs + (a === 'plus' ? .1 : -.1)).toFixed(2))); sv('occ-fs.v1', fs); applyZoom(); toast('حجم الخط: ' + pc(fs)); }
    });
  }
  const pg = document.createElement('div'); pg.className = 'pgbar'; pg.setAttribute('aria-hidden', 'true'); document.body.appendChild(pg);
  addEventListener('scroll', () => { const d = document.documentElement, m = d.scrollHeight - d.clientHeight; pg.style.transform = 'scaleX(' + (m > 0 ? Math.min(1, d.scrollTop / m) : 0) + ')'; }, { passive: true });
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator) {
    var _hadSW = !!navigator.serviceWorker.controller, _rl = false;
    try {
      var _reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      try { _reg.update().catch(function(){}); } catch (e) {}
      document.addEventListener('visibilitychange', function () { if (!document.hidden) { try { _reg.update().catch(function(){}); } catch (e) {} } });
    } catch (e) {}
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (_hadSW && !_rl) { _rl = true; location.reload(); } });
  }
})();

/* زر «أعلى» للصفحات الطويلة — يظهر بعد التمرير ويرجع لأول الصفحة */
(function () {
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'totop'; b.id = 'toTop';
  b.setAttribute('aria-label', 'العودة إلى أعلى الصفحة');
  b.innerHTML = '<span class="tarr" aria-hidden="true">\u2191</span><span class="ttl">\u0623\u0639\u0644\u0649</span>';
  b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  function upd() { b.classList.toggle('on', (window.scrollY || window.pageYOffset || 0) > 480); }
  function mount() { if (!document.body.contains(b)) document.body.appendChild(b); upd(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  addEventListener('scroll', upd, { passive: true });
})();

/* ---------- الوضع: تلقائي / نهاري / ليلي ---------- */
(function(){
  var K='ekhah-theme.v1',theme='auto';
  try{var v=localStorage.getItem(K);if(v)theme=JSON.parse(v);}catch(e){}
  var LBL={auto:'تغيير الوضع',light:'تغيير الوضع',dark:'تغيير الوضع'};
  function pd(){return window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches;}
  function apply(){
    var dark=theme==='dark'||(theme==='auto'&&pd());var r=document.documentElement;
    r.dataset.theme=dark?'dark':'light';r.dataset.pref=theme;
    var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',dark?'#0a1317':'#f5efe3');
    var b=document.getElementById('tb');
    if(b){b.title=LBL[theme]||'';b.setAttribute('aria-label',LBL[theme]||'تغيير الوضع');}
  }
  /* أول ضغطة على الزر بتقلب الشكل فعلاً (كان auto→light فمابانش تغيير)،
     وبعد كده الاختيار بيتحفظ ويفضل بعد reload. النظام بيتّبع قبل أول ضغطة بس. */
  function cycle(){var cur=document.documentElement.dataset.theme==='dark'?'dark':'light';
    theme=cur==='dark'?'light':'dark';try{localStorage.setItem(K,JSON.stringify(theme));}catch(e){}apply();}
  apply();
  try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',function(){if(theme==='auto')apply();});}catch(e){}
  document.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('[data-theme-toggle]'):null;if(t){e.preventDefault();cycle();}},true);
  new MutationObserver(apply).observe(document.body,{childList:true,subtree:true});
})();

/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر ٢٠٢٦) */
(function () {
  var SEL = '.item.verse .ix, p.ix.vv';
  function mark() {
    var els = document.querySelectorAll(SEL), i, j, el, r, rects, tops, n, t;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      
      if (el.hasAttribute('data-vlong')) el.removeAttribute('data-vlong');
      try {
        r = document.createRange(); r.selectNodeContents(el);
        rects = r.getClientRects(); tops = {}; n = 0;
        for (j = 0; j < rects.length; j++) {
          if (rects[j].height > 0 && rects[j].width > 0) { t = Math.round(rects[j].top); if (!tops[t]) { tops[t] = 1; n++; } }
        }
        if (n > 3) el.setAttribute('data-vlong', '');
      } catch (e) {}
    }
  }
  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(mark, 80); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
  window.addEventListener('resize', later);
  window.addEventListener('hashchange', later);
  window.addEventListener('orientationchange', later);
  document.addEventListener('click', later, true);
  try { new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();

/* ═══ ٢٩ ديسمبر ٢٠٢٦ (طلب أبونا: «فين زر الطباعة في عظات المناسبات») ═══
   نفس زر كاتامارس بالحرف: زر «طباعة» جنب عنوان العظة على الشمال + شرائح المقاس
   A6 · A5 · A4 · Letter، والمقاس المختار بيتحفظ ويتحط في لينك صفحة الطباعة. */
(function () {
  var KEY = 'occ-print-paper', OK = ['A6', 'A5', 'A4', 'Letter'];
  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('.psz[data-psz]') : null;
    if (!b) return;
    var p = b.getAttribute('data-psz'); if (OK.indexOf(p) < 0) return;
    try { localStorage.setItem(KEY, p); } catch (e) { }
    var sc = document.querySelector('.sermon'); if (!sc) return;
    Array.prototype.forEach.call(sc.querySelectorAll('.psz[data-psz]'), function (x) {
      var on = x.getAttribute('data-psz') === p;
      x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var a = sc.querySelector('.prbtn');
    if (a) {
      try {
        var u = new URL(a.getAttribute('href'), location.href);
        u.searchParams.set('p', p);
        a.setAttribute('href', 'print.html' + u.search);
      } catch (e) { }
    }
  }, true);
})();
