/* chapter/app-p4.js — ملحق المرحلة الرابعة (٢٤ ديسمبر ٢٠٢٦)
   ------------------------------------------------------------------
   ملف صغير بيتحمّل بعد app.js عشان يكمّل بندين من غير ما نلمس app.js نفسه
   (app.js ٢٦٠ ك.ب ومش بيتدفع من محرر GitHub).

   ١) «صوت التقليب» و«إظهار/إخفاء الترجمة» في «المزيد»:
      «المزيد» في هذا التطبيق هو زر في شريط القارئ المشترك (nav.br-tools)
      بيفتح ورقة .br-sheet اسمها «المزيد». الزرارين الأصليين (#sndbtn
      و#kjvbtn) بيفضلوا كما هم في مكانهم ومعالجاتهم، بس بيتخفوا بصريًا
      (display:none + aria-hidden + tabindex=-1)، وبيتحط في ورقة «المزيد»
      زرارين مرايا بيضغطوا الأصليين (orig.click()) وبياخدوا حالتهم من
      aria-pressed. كده مفيش أدوات ظاهرة مرتين، ومفيش إعادة بناء لأي سلوك،
      والزرار الأصلي ما بيتنقلش لمكان بيتعاد رسمه.

   ٢) اختيار الإصحاح بعد نهاية الإصحاح: بلوك أرقام الإصحاحات تحت أزرار
      السابق/التالي. الأرقام **منقولة** من قائمة الإصحاحات اللي التطبيق
      بيرسمها أصلًا (#chplist) — نفس الروابط ونفس الحالة (✓ للمقروء).

   اللي **مش** بيعمله: مش بيرسم شبكة الإصحاحات في صفحة السفر ومش بيلمس
   رندر app.js — ده بند مؤجل بقر+ار main لحد ما يبقى فيه مسار دفع.

   مفيش لمس لمحتوى أو نصوص أو رووتس أو IDs. */
(function () {
  'use strict';

  var CH_RE = /^#\/b\/[^\/]+\/\d+/;          /* مسار إصحاح فقط */
  var PICK_ID = 'p4Chp';

  function css() {
    if (document.getElementById('p4css')) return;
    var s = document.createElement('style');
    s.id = 'p4css';
    s.textContent =
      '.br-sheet[aria-label="المزيد"] #p4Row{display:flex;flex-direction:column;align-items:stretch;gap:8px;' +
      'padding-bottom:calc(6px + env(safe-area-inset-bottom,0px))}' +
      '.br-sheet[aria-label="المزيد"] #p4Row .p4-btns{display:flex;flex-wrap:wrap;gap:8px}' +
      '.br-sheet[aria-label="المزيد"] #p4Row .p4-mbtn{min-height:44px;font-size:16px;padding:0 14px;' +
      'border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;' +
      'font:inherit;cursor:pointer;white-space:nowrap}' +
      '.br-sheet[aria-label="المزيد"] #p4Row .p4-mbtn[aria-pressed="true"]{font-weight:700}' +
      '@media (max-width:380px){' +
      '.br-sheet[aria-label="المزيد"] #p4Row .p4-mbtn{font-size:15px;padding:0 12px}' +
      '.br-sheet[aria-label="المزيد"] #p4Row .br-lbl{font-size:14px}' +
      '}' +
      '.p4-chp{margin:14px 0 0;padding:12px 0 0;border-top:1px solid rgba(127,127,127,.28)}' +
      '.p4-chp>h2{margin:0 0 8px;font-size:16px;font-weight:700}' +
      '.p4-chp .p4-grid{display:flex;flex-wrap:wrap;gap:8px}' +
      '.p4-chp .p4-grid a{min-width:44px;min-height:44px;display:inline-flex;align-items:center;' +
      'justify-content:center;border-radius:12px;border:1px solid rgba(127,127,127,.35);' +
      'text-decoration:none;color:inherit;font-size:16px}' +
      '.p4-chp .p4-grid a[aria-current="true"]{border-width:2px;font-weight:700}';
    document.head.appendChild(s);
  }

  function isChapter() { return CH_RE.test(location.hash || ''); }

  function moreSheet() {
    var sh = document.querySelector('.br-sheet[aria-label="المزيد"]');
    if (sh) return sh;
    var all = document.querySelectorAll('.br-sheet');
    for (var i = 0; i < all.length; i++) {
      if (all[i].getAttribute('aria-label') !== 'إعدادات القراءة') return all[i];
    }
    return null;
  }

  /* ---------- ١) مرايا الزرارين جوه «المزيد» ---------- */
  function hideOriginal(el) {
    if (!el) return;
    if (el.getAttribute('data-p4-hidden') === '1') return;
    el.setAttribute('data-p4-hidden', '1');
    el.style.display = 'none';
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('tabindex', '-1');
  }

  function labelOf(orig, kind) {
    var t = (orig.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) return t;
    return kind === 'snd' ? 'صوت التقليب' : 'الترجمة';
  }

  function mirror(sheet, orig, kind, id, label) {
    var b = sheet.querySelector('#' + id);
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.id = id;
      b.className = 'p4-mbtn';
      b.addEventListener('click', function () {
        var o = document.getElementById(kind === 'snd' ? 'sndbtn' : 'kjvbtn');
        if (o) o.click();
        setTimeout(sync, 60);
      });
    }
    b.setAttribute('aria-pressed', orig.getAttribute('aria-pressed') === 'true' ? 'true' : 'false');
    b.setAttribute('aria-label', label);
    b.textContent = labelOf(orig, kind);
    return b;
  }

  function sync() {
    var snd = document.getElementById('sndbtn'), kjv = document.getElementById('kjvbtn');
    if (!snd && !kjv) return;
    hideOriginal(snd);
    hideOriginal(kjv);
    var sheet = moreSheet();
    if (!sheet) return;
    var row = sheet.querySelector('#p4Row');
    if (!row) {
      row = document.createElement('div');
      row.id = 'p4Row';
      row.className = 'br-row';
      var lbl = document.createElement('span');
      lbl.className = 'br-lbl';
      lbl.textContent = 'أدوات النص';
      var btns = document.createElement('div');
      btns.className = 'p4-btns';
      row.appendChild(lbl);
      row.appendChild(btns);
      sheet.appendChild(row);
    }
    var box = row.querySelector('.p4-btns') || row;
    if (kjv) { var bk = mirror(sheet, kjv, 'kjv', 'p4Kjv', 'إظهار أو إخفاء الترجمة'); if (bk.parentNode !== box) box.appendChild(bk); }
    if (snd) { var bs = mirror(sheet, snd, 'snd', 'p4Snd', 'صوت تقليب الورق'); if (bs.parentNode !== box) box.appendChild(bs); }
  }

  /* ---------- ٢) اختيار الإصحاح بعد نهاية الإصحاح ---------- */
  function buildPicker() {
    var nav = document.querySelector('.rnav');
    if (!nav) return false;
    if (document.getElementById(PICK_ID)) return true;
    var src = document.getElementById('chplist');
    if (!src) return false;
    var links = src.querySelectorAll('a.chchip');
    if (!links.length) return false;

    var wrap = document.createElement('nav');
    wrap.id = PICK_ID;
    wrap.className = 'p4-chp';
    wrap.setAttribute('aria-label', 'اختيار إصحاح آخر');
    var h = document.createElement('h2');
    h.textContent = 'اختر إصحاحًا';
    var grid = document.createElement('div');
    grid.className = 'p4-grid';
    for (var i = 0; i < links.length; i++) {
      var src2 = links[i];
      var a = document.createElement('a');
      a.href = src2.getAttribute('href');
      var done = /\u2713/.test(src2.textContent || '');
      var num = (src2.textContent || '').replace(/\s*\u2713\s*/, '').trim();
      a.textContent = num + (done ? ' ✓' : '');
      a.setAttribute('aria-label', 'الإصحاح ' + num + (done ? ' — مقروء' : ''));
      if (done) a.setAttribute('aria-current', 'true');
      grid.appendChild(a);
    }
    wrap.appendChild(h);
    wrap.appendChild(grid);
    nav.parentNode.insertBefore(wrap, nav.nextSibling);
    return true;
  }

  function run() {
    css();
    if (!isChapter()) {
      var old = document.getElementById(PICK_ID);
      if (old) old.remove();
      return;
    }
    sync();
    buildPicker();
  }

  var t = null, busy = false;
  function later() { if (busy) return; clearTimeout(t); t = setTimeout(run, 90); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later);
  else later();
  window.addEventListener('hashchange', later);
  window.addEventListener('load', later);

  function watch() {
    try {
      new MutationObserver(function () {
        if (busy) return;
        busy = true;
        setTimeout(function () { busy = false; later(); }, 90);
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-label', 'class'] });
    } catch (e) { }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
})();
