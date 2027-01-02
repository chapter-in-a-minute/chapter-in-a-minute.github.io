/* v7 — السلوك المشترك لكل تطبيقات بيت أبويا (٢٠ ديسمبر ٢٠٢٦)
   ١) تكبير رقمي --fsn (+8% للضغطة) بيأثر على نص القراءة نفسه.
   ٢) زر عودة لأعلى (لو التطبيق مش عنده واحد).
   ٣) نص القراءة: ٢٢٫٥px · line-height ١٫٤٥ · لون v7 · بلا صناديق — بفاصل hairline. */
(function () {
  var d = document.documentElement;
  var FONT = 'calc(var(--v7-fs,22.5px) * var(--z,1) * var(--fsn,100) / 100)';
  var LH = 'var(--v7-lh,1.45)';
  var VERSE = 'var(--v7-verse,#8e1b3a)';
  var INK = 'var(--v7-ink,#800020)';

  var FS = 100;
  try { FS = parseInt(localStorage.getItem('v7.fs') || '100', 10) || 100; } catch (e) { }

  function styleAll(sel, fn) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) fn(els[i]);
  }

  function apply() {
    styleAll('#vlist .v', function (e) {
      e.style.setProperty('font-size', FONT, 'important');
      e.style.setProperty('line-height', LH, 'important');
      e.style.setProperty('color', VERSE, 'important');
      /* صندوق الآية — منقول بالحرف من `.item.verse` بتاع مناسبات (تصميم أبونا) */
      e.style.setProperty('border', '1.5px solid var(--v7-paper-line,#b08d3f)', 'important');
      e.style.setProperty('border-radius', '18px', 'important');
      /* ورق مسطّح بيتقلب مع الثيم بدل التدرّج الزخرفي (بريف المرحلة ٢) */
      e.style.setProperty('background', 'var(--v7-paper,#f4ecdb)', 'important');
      e.style.setProperty('box-shadow', '0 2px 10px rgba(90,60,30,.10)', 'important');
      e.style.setProperty('padding', '14px 16px', 'important');
      e.style.setProperty('margin', '0 0 8px', 'important');
    });
    styleAll('#vlist .v > b', function (e) { e.style.setProperty('color', INK, 'important'); });
  }

  function applyBar() {
    if ((location.pathname.split('/')[1] || '') !== 'chapter') return;  /* الستائر بتترسم بالجافاسكريبت — منلمسهاش غير في إصحاح */
    var hd = document.querySelector('header.top');
    if (!hd) return;
    /* ٢٣ ديسمبر ٢٠٢٦: الشريط بقى من محتواه (min-height) ومفيش قص — عشان البكرتين يظهروا كاملين */
    /* ٢ يناير ٢٠٢٧ (إزاحة مقيسة 0.0281 على اللايف): height:auto هنا كان بيلغي تثبيت الارتفاع
       بتاع app.js/الستارة، فالشريط يبقى ٨٥px (~٩٢) لحد ما الستارة تبني صفها عند ~٢.٥ ث،
       وبعدها ينزل ٥٦ — وmain يتحرك ٣٦px. الستارة شغالة = مفيش لمس للارتفاع. */
    if (!document.documentElement.hasAttribute('data-curtain-unified'))
      hd.style.setProperty('height', 'auto', 'important');
    hd.style.setProperty('min-height', '56px', 'important');
    hd.style.setProperty('padding', '3px 0', 'important');
    hd.style.setProperty('overflow', 'visible', 'important');
    var im = hd.querySelector('.ib img');
    if (im) { im.style.setProperty('width', '26px', 'important'); im.style.setProperty('height', '26px', 'important'); }
    var h1 = hd.querySelector('h1');
    if (h1) { h1.style.setProperty('font-size', '16px', 'important'); h1.style.setProperty('line-height', '1.2', 'important'); }
    var sub = hd.querySelector('.ttlwrap p');
    if (sub) sub.style.setProperty('display', 'none', 'important');
    var bts = hd.querySelectorAll('.tbtn');
    for (var i = 0; i < bts.length; i++) {
      bts[i].style.setProperty('width', '44px', 'important');   /* ٢١ ديسمبر ٢٠٢٦: هدف لمس 44×44 (كان 30) */
      bts[i].style.setProperty('min-width', '44px', 'important');
      bts[i].style.setProperty('padding', '0', 'important');
    }
  }

  function sync() {
    d.style.setProperty('--fsn', String(FS));
    /* ممنوع نلمس --z خالص: التطبيقات بتضبطه بنفسها وكتير منها بيبدأ على ١٢٩٪ */
    try { localStorage.setItem('v7.fs', String(FS)); } catch (e) { }
    apply();
  }
  function zoom(delta) { FS = Math.min(220, Math.max(70, FS + delta)); sync(); }

  var NOFLOAT = { saints: 1, occasions: 1 };
  var FORCEZOOM = { drasat: 1, part4: 1, kapsulat: 1 };  /* chapter اتشال ٢٣ ديسمبر ٢٠٢٦: بقى عنده بكرة تكبير */  /* إصحاح: الزوم بتاعه بيحط --z ومش ظاهر في شاشة القراءة — بنحط بتوعنا */  /* دول عندهم تكبير جوه شاشة القراءة نفسها */  /* تطبيقات عندها تكبيرها — مفيش أزرار عائمة فوق النص */
  /* التكبير في شاشة القراءة: لو التطبيق عنده زراره جوه الشاشة دي نفسها منحطش بتوعنا */
  function hasOwnZoom() {
    if (document.querySelector('#zsb,[data-z],[data-zz],.kbtn,.v7nozoom,.whl')) return true;
    var bs = document.querySelectorAll('button,a,[role="button"]');
    for (var i = 0; i < bs.length; i++) {
      if (bs[i].closest && bs[i].closest('#v7z')) continue;
      var t = (bs[i].textContent || '').trim();
      if (t === 'A+' || t === 'A−' || t === 'A-') return true;
    }
    return false;
  }
  /* عظات مناسبات: التكبير بتاع التطبيق بيغيّر --fs على .sermon، فبنحوّله لنسبة v7 */
  function occSync() {
    var sc = document.querySelector('.sermon');
    if (!sc) return;
    var raw = (sc.style.getPropertyValue('--fs') || '').trim();
    var n = parseFloat(raw);
    if (!n) n = 1.05;
    sc.style.setProperty('--v7k', (n / 1.05).toFixed(3));
  }
  var TB0 = 0;
  /* تربية: التطبيق بيزوّم بـ --z (خط أساسه ١٫٣) — بنحوّله لنسبة --fsn بتاعة v7 */
  function tbSync() {
    var app0 = (location.pathname.split('/')[1] || '');
    if (app0 === 'khoulagy') {
      /* الخولاجي بيزوّم بـ --fs كنسبة مئوية (١٠٠ = الأساس) */
      var f = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs')) || 100;
      document.documentElement.style.setProperty('--fsn', String(Math.round(f)));
      return;
    }
    if (app0 !== 'tarbeya') return;
    var r = document.documentElement;
    var z = parseFloat(getComputedStyle(r).getPropertyValue('--z')) || 1;
    if (!TB0) TB0 = z;
    r.style.setProperty('--fsn', String(Math.round((z / TB0) * 100)));
  }
  /* الجزء الرابع: تظليل بالتبادل — بنحسبه بالجافاسكريبت عشان العناصر مش دايمًا إخوات متتاليين */
  function zebra() {
    var app1 = (location.pathname.split('/')[1] || '');
    if (app1 !== 'part4') return;
    var i = 0;
    document.querySelectorAll('#view .li, #app .li, .wrap .li').forEach(function (e) {
      if (e.classList.contains('tag') || (e.parentElement && e.parentElement.classList.contains('cards'))) { e.classList.remove('v7zo'); return; }
      e.classList.toggle('v7zo', i % 2 === 0);
      i++;
    });
  }
  /* الجزء الرابع: تعليم الآية اللي جوّه الشرح — بس اللي بين «» وبعدها مرجع بين قوسين */
  var FATHERS = /(القديس|البابا|القمص|الأنبا|مار |أثناسيوس|ذهبي الفم|أغسطينوس|أوريجانوس|باسيليوس|كيرلس|غريغوريوس|جيروم|ديديموس|شنودة)/;
  function markVerses() {
    if ((location.pathname.split('/')[1] || '') !== 'part4') return;
    var RE = /«([^«»"]{12,})[»"](\s*\([^)]{3,40}\))/g;
    document.querySelectorAll('#view p, #view li, #view td, #view div').forEach(function (el) {
      if (el.closest('.v, .vi')) return;
      if (el.querySelector('p, li, div, span.vi')) return;
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (n) {
        var t = n.nodeValue || '';
        if (t.indexOf('«') < 0 || t.length < 20) return;
        var pre = (n.parentElement && n.parentElement.textContent || '').slice(0, 120);
        if (FATHERS.test(pre)) return;
        RE.lastIndex = 0;
        if (!RE.test(t)) return;
        RE.lastIndex = 0;
        var frag = document.createDocumentFragment(), last = 0, m;
        while ((m = RE.exec(t))) {
          frag.appendChild(document.createTextNode(t.slice(last, m.index)));
          var sp = document.createElement('span');
          sp.className = 'vi';
          sp.textContent = '«' + m[1] + '»';
          frag.appendChild(sp);
          last = m.index + m[0].length - m[2].length;
        }
        frag.appendChild(document.createTextNode(t.slice(last)));
        n.parentNode.replaceChild(frag, n);
      });
    });
  }
  /* الجزء الرابع: الفقرات المرقّمة (1. · 2- · (3)) تاخد نفس الفاصل والمسافة، من غير فاصل قبل الأول أو بعد الأخير */
  function numbered() {
    if ((location.pathname.split('/')[1] || '') !== 'part4') return;
    var RE = /^\s*(\d+\s*[\.\-\)]|\(\d+\))/;
    var ps = [].slice.call(document.querySelectorAll('#view p'));
    var run = [];
    ps.forEach(function (el, i) {
      var isNum = RE.test(el.textContent || '');
      if (isNum) { el.classList.add('v7np'); run.push(el); }
      else if (run.length) { run[run.length - 1].classList.add('v7nplast'); run = []; }
    });
    if (run.length) run[run.length - 1].classList.add('v7nplast');
    var first = document.querySelector('#view p.v7np');
    if (first) first.classList.add('v7npfirst');
  }
  function ensure() {
    occSync();
    tbSync();
    zebra();
    markVerses();
    numbered();
    var z0 = document.getElementById('v7z');
    if (z0 && (hasOwnZoom() || NOFLOAT[(location.pathname.split('/')[1] || '')]) && z0.parentNode) z0.parentNode.removeChild(z0);  /* التطبيق بقى عنده تكبيره — منسيبش أزرارنا العائمة */
    var nofloat = !!NOFLOAT[(location.pathname.split('/')[1] || '')];
    var reading = !!document.querySelector('.df-art,.aqt-art,.sermon,#vlist .v,p.verse,.reading,.article,.study,#view p,.aboutbox p');
    var force = !!FORCEZOOM[(location.pathname.split('/')[1] || '')];
    if (!document.getElementById('v7z') && (!hasOwnZoom() || force) && !nofloat && reading) {
      var box = document.createElement('div');
      box.id = 'v7z'; box.className = 'v7zin';
      var mk = function (id, txt, dlt, label) {
        var x = document.createElement('button');
        x.id = id; x.type = 'button'; x.textContent = txt;
        x.setAttribute('aria-label', label);
        x.addEventListener('click', function () { zoom(dlt); });
        box.appendChild(x);
      };
      mk('v7fp', 'A+', 8, 'تكبير الخط');
      mk('v7fm', 'A−', -8, 'تصغير الخط');
      var row = document.querySelector('.rtools .rrow2');
      if (row) row.appendChild(box); else document.body.appendChild(box);
    }
    if (!document.getElementById('v7top') && !document.getElementById('p2top') &&
        !document.querySelector('.p2top,.totop,.backtop')) {
      var b = document.createElement('button');
      b.id = 'v7top'; b.type = 'button'; b.setAttribute('aria-label', 'عودة لأعلى'); b.textContent = '↑';
      b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
      document.body.appendChild(b);
      window.addEventListener('scroll', function () {
        b.classList.toggle('on', (window.pageYOffset || 0) > 600);
      }, { passive: true });
    }
  }

  var APP = (location.pathname.split('/')[1] || '');
  try { document.documentElement.setAttribute('data-v7app', APP); } catch (e) { }
  function boot() {
    sync();
    if (APP === 'chapter') applyBar();   /* الستائر بتترسم بالجافاسكريبت — منلمسهاش غير في إصحاح */
    ensure();
    setTimeout(function () { ensure(); apply(); }, 600);
    setTimeout(function () { ensure(); apply(); }, 1800);
    document.addEventListener('click', function (e) {
      setTimeout(function () { occSync(); tbSync(); }, 60);
    }, true);
    try {
      var root = document.getElementById('app') || document.body;
      var t = null;
      new MutationObserver(function () {
        clearTimeout(t);
        t = setTimeout(function () { applyBar(); ensure(); apply(); }, 60);
      }).observe(root, { childList: true, subtree: true });
    } catch (e) { }
  }
  if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
})();
