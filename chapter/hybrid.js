/* hybrid.js — شاشة القراءة الهجينة (قرار أبونا ٢٦ ديسمبر ٢٠٢٦: «١ موبايل ٢ ايباد»)
   تحت ٧٦٨px  : مفهوم «الطبقات»   — الآيات تحت بعض بعناوين الأقسام، والعمق بالسحب الأفقي
                                     (شرحها · قول أب · الخلفية · دفاعيات). مفيش تابات ولا صف فهرس.
   ٧٦٨px وطالع: مفهوم «الهامش الحي» — النص والهامش جانب بعض، وكل ملاحظة مربوطة بخط رفيع
                                     بالآية اللي هي جنبها.
   الكود ده بيقرا نفس بيانات الإصحاح اللي التطبيق حمّلها (v · secs · pts · jb) — مفيش أي طلب
   جديد ولا أي تغيير في المحتوى. بيشتغل بس على الإصحاحات اللي التطبيق بيعرضها بالوضع الجديد. */
(function () {
  'use strict';

  var BP = 768;
  var AP_CACHE = {};
  var live = false;

  function E(s) {
    try { if (typeof esc === 'function') return esc(s); } catch (e) { }
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function N(n) {
    try { if (typeof ar === 'function') return ar(n); } catch (e) { }
    return String(n);
  }
  function R(t) {
    try { if (typeof refsHTML === 'function') return refsHTML(t); } catch (e) { }
    return E(t);
  }
  function paras(t) {
    return String(t || '').split(/\n{2,}/).map(function (x) { return '<p>' + R(x) + '</p>'; }).join('');
  }
  function rangeOf(x) {
    var raw = (x && (x.r != null ? x.r : (x.a != null ? (x.a + '-' + (x.b != null ? x.b : x.a)) : '')));
    var p = String(raw).split(/[-–—]/).map(function (s) { return parseInt(s, 10); });
    var a = p[0] || 0, b = p[1] || p[0] || a;
    return [a, b];
  }
  function covers(x, vn) { var g = rangeOf(x); return vn >= g[0] && vn <= g[1]; }

  function secFor(ch, vn) {
    var list = ch.secs || [], i;
    for (i = 0; i < list.length; i++) if (list[i] && covers(list[i], vn)) return list[i];
    return null;
  }
  function fatherFor(ch, vn) {
    var list = ch.pts || [], i;
    for (i = 0; i < list.length; i++) if (list[i] && list[i].f && covers(list[i], vn)) return list[i];
    return null;
  }
  function bgFor(ch, vn) {
    var list = Array.isArray(ch.bg) ? ch.bg : null, i;
    if (list) for (i = 0; i < list.length; i++) if (list[i] && covers(list[i], vn)) return list[i];
    return null;
  }

  /* ---------- الطبقات ---------- */
  function layersFor(ch, vn, cnum) {
    var out = [];
    var s = secFor(ch, vn);
    if (s && s.p) out.push({
      k: 'sharh', label: 'شرحها',
      body: (s.t ? '<h4>' + E(s.t) + '</h4>' : '<h4>التفسير</h4>') + paras(s.p)
    });
    var f = fatherFor(ch, vn);
    if (f) {
      var who = (f.f.who || 'من الآباء');
      var src = [f.f.work, f.f.loc].filter(function (x) { return x && String(x).trim(); }).map(E).join(' · ');
      out.push({
        k: 'ab', label: 'قول أب',
        body: '<h4>' + E(who) + '</h4>' + (src ? '<span class="hy-src">' + src + '</span>' : '') +
          (f.f.ar ? '<p>' + E(f.f.ar) + '</p>' : '')
      });
    }
    var b = bgFor(ch, vn);
    if (b && (b.p || b.t)) out.push({
      k: 'bg', label: 'الخلفية',
      body: '<h4>' + E(b.t || 'الخلفية') + '</h4>' + paras(b.p || '')
    });
    else if (vn === (ch.v && ch.v[0] ? +ch.v[0].n : 1) && ch.jb && ch.jb.ctx) out.push({
      k: 'bg', label: 'الخلفية',
      body: '<h4>خلفية الإصحاح</h4><p>' + R(ch.jb.ctx) + '</p>' +
        (ch.jb.trad ? '<p>' + R(ch.jb.trad) + '</p>' : '')
    });
    return out;
  }

  /* ---------- شاشة الطبقات (مفهوم ١ بالحرف): ضغطة آية = طبقاتها بعمق أفقي وشريط جانبي ---------- */
  function railLabel(k) { return k === 'sharh' ? 'التفسير' : (k === 'ab' ? 'قول أب' : 'الخلفية'); }

  function openOverlay(vEl, ch, cnum) {
    var old = document.querySelector('.hy-ov'); if (old) old.remove();
    var vn = +vEl.dataset.vn;
    var L = layersFor(ch, vn, cnum);
    var txt = vEl.getAttribute('data-s') || vEl.textContent || '';
    var sec = secFor(ch, vn);
    var secT = (sec && sec.t) ? E(sec.t) : ('الآية ' + N(vn));
    var slides = [{ k: 'text', label: 'النص', body: '<h4>' + secT + '</h4><p class="hy-ov-v">' + E(txt) + '</p>' }];
    L.forEach(function (x) { slides.push({ k: x.k, label: railLabel(x.k), body: x.body }); });

    var rail = slides.map(function (s, i) {
      return '<button class="hy-ov-r' + (i ? '' : ' on') + '" type="button" data-i="' + i + '"><i>' + N(i + 1) + '</i><b>' + E(s.label) + '</b></button>';
    }).join('');
    var body = slides.map(function (s) {
      return '<section class="hy-ov-s" data-k="' + s.k + '">' + s.body + '</section>';
    }).join('');

    var el = document.createElement('div');
    el.className = 'hy-ov';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'طبقات الآية ' + N(vn));
    el.innerHTML =
      '<div class="hy-ov-top"><button class="hy-ov-x" type="button" aria-label="إغلاق">✕</button>' +
      '<div class="hy-ov-ttl"><b>الآية ' + N(vn) + '</b></div></div>' +
      '<div class="hy-ov-body"><nav class="hy-ov-rail" aria-label="الطبقات">' + rail + '</nav>' +
      '<div class="hy-ov-slides">' + body + '</div></div>' +
      '<div class="hy-ov-hint"><span class="hy-ov-dash"><i></i><i></i><i></i><i></i></span><span class="hy-ov-ht">اسحب لليسار · الطبقة التالية: <b>' + E(slides[1] ? slides[1].label : '') + '</b></span></div>';

    /* الـoverlay بره [data-reader] فبياخد ألوان القارئ منه مباشرة (وبالتالي الوضع الليلي شغال) */
    var rd = document.querySelector('[data-reader]');
    if (rd) {
      var cs = getComputedStyle(rd);
      ['--br-bg', '--br-fg', '--br-line', '--br-accent', '--br-soft'].forEach(function (k) {
        var v = cs.getPropertyValue(k); if (v && v.trim()) el.style.setProperty(k, v.trim());
      });
    }
    document.body.appendChild(el);
    var box = el.querySelector('.hy-ov-slides');
    var btns = el.querySelectorAll('.hy-ov-r');
    var hintB = el.querySelector('.hy-ov-ht b');

    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      box.scrollTo({ left: -(i * box.clientWidth), behavior: 'auto' });
      btns.forEach(function (x, j) { x.classList.toggle('on', j === i); });
      var nx = slides[i + 1] ? slides[i + 1].label : null;
      if (hintB) hintB.textContent = nx || 'آخر طبقة';
    }
    btns.forEach(function (x) { x.addEventListener('click', function () { go(+x.dataset.i); }); });
    box.addEventListener('scroll', function () {
      var i = Math.round(Math.abs(box.scrollLeft) / (box.clientWidth || 1));
      btns.forEach(function (x, j) { x.classList.toggle('on', j === i); });
      var nx = slides[i + 1] ? slides[i + 1].label : null;
      if (hintB) hintB.textContent = nx || 'آخر طبقة';
    }, { passive: true });

    function close() {
      el.remove();
      document.removeEventListener('keydown', onKey);
      history.length && history.state && history.state.hyOv ? null : null;
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    el.querySelector('.hy-ov-x').addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    return el;
  }

  /* ---------- الشريط السفلي: يختفي وهو نازل ويرجع بأول سكرول لفوق ---------- */
  /* على الشاشات الضيقة عنوان الرأس بيلف سطرين — بنصغّره inline بـ!important لأن قواعد الورقة بتتغلب */
  function fitHead() {
    var t = document.querySelector('.br-head .br-title') || document.querySelector('.br-title');
    if (!t) return;
    if (window.innerWidth < 400) t.style.setProperty('font-size', '15.5px', 'important');
    else t.style.removeProperty('font-size');
  }

  /* «المزيد» صف واحد: حجم الخط والترجمة بيدخلوا جوّه شيت «المزيد» كصفوف،
     والأزرار الأصلية بتفضل في الشريط مخفية (display:none) فبتشتغل زي ما هي. */
  function bindMoreMenu(host) {
    var menu = host.querySelector('.br-sheet[role="menu"]');
    if (!menu || menu.__hyMore) return;
    menu.__hyMore = 1;
    /* ٢٧ ديسمبر ٢٠٢٦: «التابات مش بتفتح محتواها».
       القارئ بينادي inertBackground(true) لما «المزيد» تفتح، فبيحط inert على .br-shell
       و .hy-tabsrc جوّاه (وهو مصدر صفوف التابات الستة). WebKit مابيوصلش click للعنصر اللي
       جوّه شجرة inert، فـsrc.click() كانت بتضيع من غير أي خطأ والورقة تفضل مفتوحة زي ما هي.
       وكمان الورقة كانت بتتهدّ مع إعادة رسم التاب من غير closeMenu، فبيفضل على الـbody
       كلاس br-sheet-open (بيخفّي الزر العائم ويمنع لمسه) و#app بيفضل inert.
       الحل: نفكّ inert الأول (نفس اللي closeMenu بيعمله)، نقفل الورقة، وبعدين نضغط المصدر. */
    function unlockAll() {
      var out = [];
      [].forEach.call(document.querySelectorAll('[inert]'), function (n) {
        out.push([n, n.getAttribute('aria-hidden')]);
        n.removeAttribute('inert');
        n.removeAttribute('aria-hidden');
      });
      return out;
    }
    function relockAll(list) {
      list.forEach(function (p) {
        if (p[0].isConnected) {
          p[0].setAttribute('inert', '');
          if (p[1] !== null) p[0].setAttribute('aria-hidden', p[1]);
        }
      });
    }
    function shutMenu() {
      var m = host.querySelector('.br-sheet[role="menu"]');
      var mb = host.querySelector('.br-tools [aria-haspopup="menu"]');
      if (m) m.hidden = true;
      if (mb) mb.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('br-sheet-open');
    }
    function srcTab(id) { return host.querySelector('.hy-tabsrc [data-tab="' + id + '"]'); }
    function fill() {
      if (menu.hidden) return;
      var box = menu.querySelector('.br-row');
      if (!box) return;
      /* ٢٧ ديسمبر ٢٠٢٦: الصفوف بتتبني مرة واحدة، لكن حالة الترجمة لازم تتحدّث كل فتح
         (كانت بتفضل على «إظهار» حتى بعد ما الترجمة تتفتح). */
      if (box.querySelector('[data-hy-more]')) { kjvState(); return; }
      var fs = host.querySelector('.br-tools .br-fsbtn');
      var kj = host.querySelector('.br-tools #brkjv');
      function kjvState() {
        var k2 = host.querySelector('.br-tools #brkjv');
        var b = box.querySelector('[data-hy-more="kjv"]');
        if (!k2 || !b) return;
        var on = /إخفاء/.test(k2.getAttribute('aria-label') || '');
        var sp = b.querySelector('span');
        if (sp) sp.textContent = on ? 'إخفاء الترجمة' : 'إظهار الترجمة';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.setAttribute('aria-label', (on ? 'إخفاء الترجمة' : 'إظهار الترجمة') + ' — ' + (on ? 'مفعّلة' : 'متوقفة'));
        var sw = b.querySelector('.hy-sw');
        if (!sw) {
          sw = document.createElement('em');
          sw.className = 'hy-sw';
          sw.setAttribute('aria-hidden', 'true');
          b.appendChild(sw);
        }
        sw.textContent = on ? 'مفعّلة' : 'متوقفة';
      }
      function row(id, src, label) {
        if (!src) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'br-btn';
        b.setAttribute('role', 'menuitem');
        b.setAttribute('data-hy-more', id);
        b.style.cssText = 'flex-direction:row;justify-content:flex-start;gap:10px;padding:10px 12px;width:100%';
        b.innerHTML = src.innerHTML;
        var sp = b.querySelector('span');
        if (sp) sp.textContent = label;
        b.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          var live = host.querySelector('.br-tools #brkjv') || src;
          var inv = unlockAll();          /* المصدر جوّه .br-shell المقفول بـinert */
          if (live) live.click();
          relockAll(inv);                 /* الورقة بتفضل مفتوحة، فالخلفية ترجع inert زي ما كانت */
          setTimeout(fill, 40);
        });
        box.appendChild(b);
      }
      /* مسارات المحتوى: النص · الخلفية · ملخص · التفسير · دفاعيات · عقيدة */
      var tabBtns = [].slice.call(host.querySelectorAll('.hy-tabsrc [data-tab]'));
      /* على تابات المحتوى مفيش .hy-tabsrc (بيتبني في شل النص بس)، فالمصدر هو شبكة
         التابات الظاهرة نفسها — نفس العناصر بنفس الـhandlers بتاعة التطبيق. */
      if (!tabBtns.length) tabBtns = [].slice.call(host.querySelectorAll('.tabs [data-tab]'));
      tabBtns.forEach(function (t) {
        if (!box.querySelector('[data-hy-tab="' + t.dataset.tab + '"]')) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'br-btn';
          b.setAttribute('role', 'menuitem');
          b.setAttribute('data-hy-tab', t.dataset.tab);
          b.style.cssText = 'flex-direction:row;justify-content:flex-start;gap:10px;padding:10px 12px;width:100%';
          b.innerHTML = (t.querySelector('svg') ? t.querySelector('svg').outerHTML : '') + '<span>' + (t.textContent || '').trim() + '</span>';
          /* ٢٧ ديسمبر ٢٠٢٦: التاب المفتوح حاليًا يتعلّم في الورقة، عشان الضغط عليه
             ما يبانش «مش شغال» وهو أصلًا مفتوح. */
          if (t.classList.contains('on')) {
            b.style.background = '#F3E9D6';
            b.style.borderColor = '#C8A24A';
            b.setAttribute('aria-current', 'true');
            var cur = document.createElement('em');
            cur.setAttribute('aria-hidden', 'true');
            cur.style.cssText = 'margin-inline-start:auto;font-style:normal;font-size:11.5px;font-weight:700;color:#8A6A22;border:1px solid rgba(200,162,74,.55);border-radius:999px;padding:2px 8px';
            cur.textContent = 'الحالي';
            b.appendChild(cur);
          }
          b.addEventListener('click', function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            var src2 = srcTab(t.dataset.tab) || t;
            unlockAll();                  /* قبل أي click: WebKit مابيوصلش click جوّه inert */
            shutMenu();                   /* الورقة تتقفل قبل التنفيذ، والحالة المعلّقة تتنضّف */
            if (src2) src2.click();
          });
          box.appendChild(b);
        }
      });
      /* حجم الخط بقى في الزر العائم — مش مكرر هنا (قرار ٢٧ ديسمبر) */
      row('kjv', kj, 'الترجمة');
      kjvState();
    }
    new MutationObserver(fill).observe(menu, { attributes: true, attributeFilter: ['hidden'], childList: true });
    fill();
  }

  function bindDock(art) {
    fitHead();
    bindMoreMenu(art.closest('#brHost') || document);
    if (!window.__hyHead) { window.__hyHead = 1; addEventListener('resize', fitHead); }
    var host = art.closest('#brHost') || art;
    var shell = host.querySelector('.br-shell') || host;
    var dock = shell.querySelector('.br-tools');
    var sc = shell.querySelector('.br-scroll') || shell.querySelector('.br-article');
    if (!dock || !sc || dock.__hyDock) return;
    dock.__hyDock = 1;
    dock.classList.add('hy-dock');
    var last = sc.scrollTop, acc = 0, t = null;
    function show() { dock.classList.remove('hy-hide'); }
    function hide() { dock.classList.add('hy-hide'); }
    sc.addEventListener('scroll', function () {
      var y = sc.scrollTop, d = y - last;
      last = y;
      if (y < 24) { show(); acc = 0; return; }
      if (y + sc.clientHeight >= sc.scrollHeight - 24) { show(); acc = 0; return; }
      acc += d;
      if (acc > 18) { hide(); acc = 0; }
      else if (acc < -18) { show(); acc = 0; }
    }, { passive: true });
    shell.addEventListener('click', function (ev) {
      if (ev.target.closest('.br-tools') || ev.target.closest('.hy-ov')) return;
      clearTimeout(t); t = setTimeout(show, 0);
    });
  }

  /* ---------- الهيكل ---------- */
  function verseHTML(v, ch, cnum, kjv) {
    var vn = +v.n;
    var L = layersFor(ch, vn, cnum);
    var kjvT = kjv && kjv[String(v.n)] ? '<span class="kjvt" dir="ltr" lang="en" style="display:none">' + E(kjv[String(v.n)]) + '</span>' : '';
    return '<div class="hy-v" data-vn="' + vn + '">' +
      '<p class="hy-vt" id="v' + v.n + '" data-vn="' + v.n + '" data-s="' + E(v.t) + '"><b>' + N(v.n) + '</b>' + E(v.t) + kjvT + '</p>' +
      (L.length ? '<span class="hy-mk" aria-hidden="true">≡</span>' : '') +
      '</div>';
  }

  function sectionHead(title) {
    return '<h3 class="hy-sech">' + E(title) + '</h3>';
  }

  function layersBody(b, n, cnum, ch, kjvBook) {
    var kjv = (kjvBook && kjvBook[String(n)]) || null;
    var out = [], open = false, lastTitle = null;
    (ch.v || []).forEach(function (v) {
      var s = secFor(ch, +v.n);
      var t = s && s.t ? s.t : null;
      if (t && t !== lastTitle) { out.push(sectionHead(t)); lastTitle = t; }
      out.push(verseHTML(v, ch, cnum, kjv));
    });
    return '<div class="hy-wrap hy-layers"><div class="hy-ch" id="vlist">' + out.join('') + '</div></div>';
  }

  /* ---------- الورقة الهادئة (٢٧ ديسمبر ٢٠٢٦) ----------
     نص لوحده: آيات نبيتي جوّه صناديق، عناوين أقسام بخط رفيع، مفيش شيبات ولا شريط سفلي.
     العمق (تفسير · آباء · خلفية · دفاعيات) من «المزيد» — والزر العائم فيه ٣ أدوات بس. */
  function sheetBody(b, n, cnum, ch, kjvBook) {
    var kjv = (kjvBook && kjvBook[String(n)]) || null;
    var out = [], lastTitle = null;
    (ch.v || []).forEach(function (v) {
      var vn = +v.n;
      var s = secFor(ch, vn);
      var t = s && s.t ? s.t : null;
      if (t && t !== lastTitle) { out.push(sectionHead(t)); lastTitle = t; }
      var kjvT = kjv && kjv[String(v.n)] ? '<span class="kjvt" dir="ltr" lang="en" style="display:none">' + E(kjv[String(v.n)]) + '</span>' : '';
      out.push('<div class="hy-v qs-v" data-vn="' + vn + '">' +
        '<p class="hy-vt" id="v' + v.n + '" data-vn="' + v.n + '" data-s="' + E(v.t) + '"><b>' + N(v.n) + '</b>' + E(v.t) + kjvT + '</p></div>');
    });
    return '<div class="hy-wrap hy-sheet"><div class="hy-ch qs-paper" id="vlist">' + out.join('') + '</div></div>';
  }

  function fabHTML() {
    return '<div class="qs-fab" data-qs="fab">' +
      '<div class="qs-tools" hidden>' +
        '<button type="button" class="qs-t" data-qs="idx"><span>الفهرس</span><i aria-hidden="true">≡</i></button>' +
        '<button type="button" class="qs-t" data-qs="fs"><span>حجم الخط</span><i aria-hidden="true">أ</i></button>' +
        '<button type="button" class="qs-t" data-qs="more"><span>المزيد</span><i aria-hidden="true">⋯</i></button>' +
      '</div>' +
      '<button type="button" class="qs-f" data-qs="toggle" aria-label="أدوات القراءة" aria-expanded="false"><i aria-hidden="true">⋯</i></button>' +
    '</div>' +
    '<button type="button" class="qs-edge qs-el" data-qs="next" aria-label="الإصحاح التالي"></button>' +
    '<button type="button" class="qs-edge qs-er" data-qs="prev" aria-label="الإصحاح السابق"></button>';
  }

  /* ٢٧ ديسمبر ٢٠٢٦: الزر العائم كان بيتحشى في شل «النص» بس (fabHTML جوّه shell)،
     فتاب الخلفية/ملخص/التفسير/دفاعيات/عقيدة كان بلا أي أدوات: لا حجم خط ولا فهرس
     ولا «المزيد». بنحشيه على أي تاب ناقص بنفس الماركب والـhandlers. */
  function injectFab(art) {
    if (!art) return null;
    var have = art.querySelector('[data-qs="fab"]');
    if (have) return have;
    var box = document.createElement('div');
    box.innerHTML = fabHTML();
    while (box.firstChild) art.appendChild(box.firstChild);
    return art.querySelector('[data-qs="fab"]');
  }

  function bindSheet(art) {
    var host = art.closest('#brHost') || document;
    var shell = host.querySelector('.br-shell') || host;
    /* شيت «المزيد» هو المسار الوحيد للتابات الستة وحجم الخط والترجمة — لازم يتحشى كل مرة */
    fitHead();
    bindMoreMenu(host);
    if (!window.__hyHead) { window.__hyHead = 1; addEventListener('resize', fitHead); }
    var dock = shell.querySelector('.br-tools');
    /* ترتيب أزرار الشريط بيتغيّر (kjvbtn و br-fsbtn بيتحشرا قبل «المزيد»)، فبناخدها بالمعنى مش بالرقم */
    var btns = dock ? dock.querySelectorAll('.br-btn') : [];
    var prevB = btns[0] || null, nextB = btns[2] || null;
    var idxB = dock ? dock.querySelector('a.br-btn') : null;
    var moreB = btns.length ? btns[btns.length - 1] : null;
    var fsB = dock ? dock.querySelector('.br-fsbtn') : null;
    var fab = art.querySelector('[data-qs="fab"]') || injectFab(art);
    if (fab) {
      var tools = fab.querySelector('.qs-tools');
      var main = fab.querySelector('[data-qs="toggle"]');
      main.onclick = function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var open = tools.hidden;
        tools.hidden = !open;
        main.setAttribute('aria-expanded', open ? 'true' : 'false');
        fab.classList.toggle('open', open);
      };
      fab.querySelectorAll('.qs-t').forEach(function (btn) {
        btn.onclick = function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          var k = btn.dataset.qs;
          tools.hidden = true; main.setAttribute('aria-expanded', 'false'); fab.classList.remove('open');
          if (k === 'idx' && idxB) idxB.click();
          else if (k === 'more' && moreB) moreB.click();
          else if (k === 'fs') {
            var st = shell.querySelector('.br-set');
            if (fsB) fsB.click(); else if (st) st.click();
          }
        };
      });
      document.addEventListener('click', function (ev) {
        if (!fab.isConnected) return;
        if (ev.target.closest('[data-qs="fab"]')) return;
        tools.hidden = true; main.setAttribute('aria-expanded', 'false'); fab.classList.remove('open');
      }, true);
    }
    /* الزر العائم بيختفي وهو نازل ويرجع لما يقف أو يطلع — نفس سلوك الستارة اللي أبونا معتاد عليه */
    if (fab && !fab.__qsScroll) {
      fab.__qsScroll = 1;
      var sc = shell.querySelector('.br-scroll') || shell.querySelector('.br-article');
      if (sc) {
        var lastY = sc.scrollTop, acc = 0, tmr = null;
        function showFab() { fab.classList.remove('qs-hide'); }
        function hideFab() { fab.classList.add('qs-hide'); fab.querySelector('.qs-tools').hidden = true; }
        sc.addEventListener('scroll', function () {
          var y = sc.scrollTop, d = y - lastY;
          lastY = y;
          if (y < 24) { showFab(); acc = 0; clearTimeout(tmr); return; }
          acc += d;
          if (acc > 16) { hideFab(); acc = 0; }
          else if (acc < -16) { showFab(); acc = 0; }
          clearTimeout(tmr);
          tmr = setTimeout(function () { showFab(); acc = 0; }, 450);
        }, { passive: true });
      }
    }
    /* تقليب الصفحة: شريط ٤٠px عند كل حرف — الضغط عليه يقلّب، والنص في النص يتمرر عادي */
    art.querySelectorAll('.qs-edge').forEach(function (e) {
      e.onclick = function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var t = e.dataset.qs === 'next' ? nextB : prevB;
        if (t) t.click();
      };
    });
  }

  function noteFor(ch, vn) {
    var f = fatherFor(ch, vn);
    if (f && f.f) {
      var who = String(f.f.who || 'من الآباء').replace(/\s+/g, ' ').trim();
      var txt = f.f.ar || f.t || '';
      var src = [f.f.work, f.f.loc].filter(function (x) { return x && String(x).trim(); }).map(E).join(' · ');
      return { who: who, txt: txt, src: src };
    }
    return null;
  }

  function marginBody(b, n, cnum, ch, kjvBook) {
    var kjv = (kjvBook && kjvBook[String(n)]) || null;
    var main = [], notes = [], lastTitle = null, lastWho = null;
    (ch.v || []).forEach(function (v) {
      var vn = +v.n;
      var s = secFor(ch, vn);
      var t = s && s.t ? s.t : null;
      if (t && t !== lastTitle) { main.push(sectionHead(t)); lastTitle = t; }
      var kjvT = kjv && kjv[String(v.n)] ? '<span class="kjvt" dir="ltr" lang="en" style="display:none">' + E(kjv[String(v.n)]) + '</span>' : '';
      main.push('<div class="hy-v" data-vn="' + vn + '">' +
        '<p class="hy-vt" id="v' + v.n + '" data-vn="' + v.n + '" data-s="' + E(v.t) + '"><b>' + N(v.n) + '</b>' + E(v.t) + kjvT + '</p></div>');
      var nt = noteFor(ch, vn);
      if (nt) {
        /* اسم الأب بيتكتب مرة واحدة لما يتغيّر — مش مع كل ملاحظة (شكوى التكرار) */
        var same = nt.who === lastWho;
        lastWho = nt.who;
        notes.push('<div class="hy-note" data-vn="' + vn + '"><span class="hy-nvn">' + N(vn) + '</span>' + (same ? '' : '<b>' + E(nt.who) + '</b>') + '<p>' + R(nt.txt) + '</p>' + (!same && nt.src ? '<span class="hy-nx">' + nt.src + '</span>' : '') + '</div>');
      }
    });
    return '<div class="hy-wrap hy-mg">' +
      '<div class="hy-main"><div class="hy-ch" id="vlist">' + main.join('') + '</div></div>' +
      '<aside class="hy-margin" aria-label="هامش التفسير">' + notes.join('') + '</aside>' +
      '</div>';
  }

  function endBlock(b, n, cnum, ch, data, i, rd) {
    var pv = i > 0 ? data[i - 1] : null, nx = i < data.length - 1 ? data[i + 1] : null;
    function card(c, dir, cap) {
      if (!c) return '';
      var k = (typeof ck === 'function') ? ck(c) : c.n;
      return '<a class="btn nav navc ' + dir + '" href="#/b/' + b.id + '/' + k + '"><i class="navi">' + (dir === 'nx' ? '‹' : '›') + '</i><span class="navt"><small>' + cap + '</small>الإصحاح ' + N(c.n) + '</span></a>';
    }
    return '<div class="chend"><div class="chend-t">وصلت إلى نهاية الإصحاح ' + N(cnum) + '</div>' +
      '<div class="chend-b">' + card(pv, 'pv', 'السابق') + card(nx, 'nx', 'التالي') + '</div></div>' +
      '<div class="actions"><a class="btn ghost" href="#/b/' + b.id + '">فهرس السفر</a></div>';
  }

  /* ---------- الربط ---------- */
  function setSlide(vEl, idx) {
    var rail = vEl.querySelector('.hy-rail');
    if (!rail) return;
    var slides = rail.querySelectorAll('.hy-slide');
    if (!slides.length) return;
    idx = Math.max(0, Math.min(slides.length - 1, idx));
    /* RTL: scrollLeft بيبدأ من صفر عند أقصى اليمين وينزل بالسالب، فالحساب بالسالب مش بالـoffsetLeft */
    var target = -(idx * rail.clientWidth);
    /* قفزة فورية مش smooth: الشريحة لازم تكون في مكانها في نفس الفريم (وإلا الشريحة الغلط تفضل معروضة) */
    try { rail.scrollTo({ left: target, behavior: 'auto' }); }
    catch (e) { rail.scrollLeft = target; }
    paint(vEl, idx);
  }
  function paint(vEl, idx) {
    vEl.querySelectorAll('.hy-lay').forEach(function (c, j) { c.classList.toggle('on', j === idx); });
    vEl.dataset.hyIdx = String(idx);
    var rail = vEl.querySelector('.hy-rail');
    if (rail) rail.dataset.hyIdx = String(idx);
  }
  function openLayer(vEl, idx) {
    if (!vEl.querySelector('.hy-panel')) return;
    vEl.classList.add('open');
    setSlide(vEl, idx);
  }

  function layoutMargin(art) {
    var mg = art.querySelector('.hy-mg');
    if (!mg) return;
    var margin = mg.querySelector('.hy-margin');
    if (!margin) return;
    var notes = [].slice.call(margin.querySelectorAll('.hy-note'));
    if (!notes.length) { margin.style.minHeight = '0px'; return; }
    var base = mg.getBoundingClientRect().top;
    var y = 0;
    notes.forEach(function (nt) {
      var v = art.querySelector('.hy-v[data-vn="' + nt.dataset.vn + '"]');
      var top = v ? (v.getBoundingClientRect().top - base) : y;
      top = Math.max(top, y);
      nt.style.top = Math.round(top) + 'px';
      y = top + nt.offsetHeight + 14;
    });
    margin.style.minHeight = Math.round(y) + 'px';
  }

  function bindMargin(host, art) {
    layoutMargin(art);
    if (!host.__hyMargin) {
      host.__hyMargin = 1;
      /* تفويض على الحاوية نفسها: الضغط بيفضل شغال حتى لو القارئ أعاد بناء الهامش */
      host.addEventListener('click', function (ev) {
        var nt = ev.target && ev.target.closest ? ev.target.closest('.hy-note') : null;
        if (!nt || !host.contains(nt)) return;
        var box = nt.closest('.hy-mg') || host;
        var v = box.querySelector('.hy-v[data-vn="' + nt.dataset.vn + '"]');
        var wasOn = nt.classList.contains('on');
        box.querySelectorAll('.hy-note.on').forEach(function (x) { x.classList.remove('on'); });
        box.querySelectorAll('.hy-v.hi').forEach(function (x) { x.classList.remove('hi'); });
        if (!wasOn) { nt.classList.add('on'); if (v) { v.classList.add('hi'); } }
        layoutMargin(box);
      });
      var t = null;
      addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { layoutMargin(art); }, 120); });
    }
  }

  /* ---------- الدفاعيات (تُطلب مرة واحدة لكل إصحاح) ---------- */
  function apoloInto(vEl, b, cnum) {
    var slide = vEl.querySelector('.hy-slide[data-hy-slide="ap"]');
    if (!slide) return;
    var key = b.id + '.' + cnum;
    function paint2(list) {
      if (!list.length) { slide.innerHTML = '<h4>دفاعيات</h4><p class="hy-none">لا شبهات مسجّلة على هذا الإصحاح.</p>'; return; }
      slide.innerHTML = '<h4>دفاعيات</h4>' + list.map(function (o) {
        return '<p><strong>' + E(o.title || '') + '</strong></p>' + paras(o.body || o.answer || o.t || '');
      }).join('');
      layoutMargin(vEl.closest('.hy-mg') ? vEl.closest('.hy-mg') : vEl);
    }
    if (AP_CACHE[key]) { paint2(AP_CACHE[key]); return; }
    slide.innerHTML = '<h4>دفاعيات</h4><p class="hy-none">بيحمّل…</p>';
    var get = window.getApoloCh;
    if (typeof get !== 'function') { slide.innerHTML = '<h4>دفاعيات</h4><p class="hy-none">الدفاعيات مش متاحة هنا.</p>'; return; }
    Promise.resolve(get(b, cnum)).then(function (d) {
      var list = (d && (d.objections || d.items)) || [];
      AP_CACHE[key] = list;
      paint2(list);
    }).catch(function () { slide.innerHTML = '<h4>دفاعيات</h4><p class="hy-none">تعذّر تحميل الدفاعيات.</p>'; });
  }

  function addApoloChip(ch, vn, vEl, b, cnum) {
    if (!vEl || vEl.querySelector('[data-hy-lay="ap"]')) return;
    var L = layersFor(ch, vn, cnum);
    if (L.some(function (x) { return x.k === 'bg'; }) === false && !L.length) return;
    var lays = vEl.querySelector('.hy-lays');
    var rail = vEl.querySelector('.hy-rail');
    if (!lays || !rail) return;
    var btn = document.createElement('button');
    btn.className = 'hy-lay'; btn.type = 'button'; btn.dataset.hyLay = String(rail.children.length);
    btn.textContent = 'دفاعيات';
    lays.appendChild(btn);
    var s = document.createElement('div');
    s.className = 'hy-slide'; s.dataset.hySlide = 'ap';
    rail.appendChild(s);
  }

  window.CHHybrid = {
    get live() { return live; },
    /* ٢٧ ديسمبر ٢٠٢٦ (قرار أبونا «الورقة الهادئة»): وضع واحد على كل العروض — نص ومساحة. */
    mode: function () { return 'sheet'; },
    on: function (ch) { return !!(ch && ch.v && ch.v.length && (ch.secs || ch.pts)); },

    shell: function (ctx) {
      var b = ctx.b, n = ctx.n, cnum = ctx.cnum, ch = ctx.ch, data = ctx.data, i = ctx.i;
      live = true;
      /* عنوان الإصحاح موجود في رأس القارئ وسطر التوجيه — مش بنكرره تاني (شكوى التكرار) */
      /* شريط التابات مش بيظهر في شاشة القراءة (أبونا رفض التابات)، بس بيفضل موجود في الـDOM
         مخفي عشان صفوفه في «المزيد» تشتغل بنفس الـhandlers بتاعة التطبيق. */
      var head = (ctx.tabsB ? '<div class="hy-tabsrc" hidden aria-hidden="true">' + ctx.tabsB + '</div>' : '') + (ctx.ytB || '');
      var bodyHTML = sheetBody(b, n, cnum, ch, ctx.kjvBook);
      return head + bodyHTML + endBlock(b, n, cnum, ch, data, i) + fabHTML();
    },

    bind: function (host, ctx) {
      if (!host) return;
      var art = host.querySelector('.br-article') || host;
      var b = ctx.b, cnum = ctx.cnum, ch = ctx.ch;
      var wrap = art.querySelector('.hy-wrap');
      if (!wrap) { bindSheet(art); return; }
      /* شكل «الآية كارت» القديم بيغلب أي قاعدة في الورقة (فيه قواعد بـ!important جوه @media)،
         فبنصفّره inline بـ!important زي ما التطبيق بيعمل في حالات زي دي. */
      /* ضغطة الآية بتفتح ورقة الآية زي قبل كده (نفس openVerse) */
      var self = this;
      if (this.mode() !== 'sheet') art.querySelectorAll('.hy-v').forEach(function (p) {
        p.addEventListener('click', function (ev) {
          /* على الآيباد الهامش ظاهر أصلًا، فالضغطة مش بتفتح شاشة طبقات */
          if (self.mode() !== 'layers') return;
          ev.preventDefault(); ev.stopPropagation();
          try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { }
          openOverlay(p, ch, cnum);
        });
      });
      var mode = this.mode();
      art.setAttribute('data-hy', mode);
      bindSheet(art);

      if (mode === 'layers') {
        /* ضغطة على طبقة: تفتح اللوحة وتودّيها للطبقة المطلوبة */
        art.querySelectorAll('.hy-lay').forEach(function (btn) {
          btn.addEventListener('click', function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            var vEl = btn.closest('.hy-v');
            var idx = +btn.dataset.hyLay;
            openLayer(vEl, idx);
            if (btn.textContent === 'دفاعيات' || (vEl.querySelector('.hy-rail') && vEl.querySelector('.hy-rail').children[idx] && vEl.querySelector('.hy-rail').children[idx].dataset.hySlide === 'ap')) {
              apoloInto(vEl, b, cnum);
            }
          });
        });
        /* السحب الأفقي بيغيّر الطبقة المضيئة */
        art.querySelectorAll('.hy-rail').forEach(function (rail) {
          var vEl = rail.closest('.hy-v');
          rail.addEventListener('scroll', function () {
            var w = rail.clientWidth || 1;
            var idx = Math.round(Math.abs(rail.scrollLeft) / w);
            paint(vEl, idx);
          }, { passive: true });
        });
      } else {
        bindMargin(host, art);
      }
      this.maybeApolo(art, b, cnum, ch);
    },

    /* تاب الدفاعيات بيظهر لو الإصحاح عنده شبهات — بنسأل الفهرس مرة واحدة */
    maybeApolo: function (art, b, cnum, ch) {
      var has = (window.TIDX && TIDX.ap && TIDX.ap[b.id] && TIDX.ap[b.id][String(cnum)] && (TIDX.ap[b.id][String(cnum)][0] > 0));
      if (!has) return;
      art.querySelectorAll('.hy-v').forEach(function (vEl) { addApoloChip(ch, +vEl.dataset.vn, vEl, b, cnum); });
      if (this.mode() === 'margin') layoutMargin(art);
    },

    relayout: function (host) {
      var art = host && (host.querySelector('.br-article') || host);
      if (art && this.mode() === 'margin') layoutMargin(art);
    },

    /* قياس مساحة القراءة على الشاشة الحالية */
    measure: function () {
      var H = window.innerHeight, chrome = 0;
      document.querySelectorAll('.br-head, .br-orient, .br-tools').forEach(function (e) {
        var r = e.getBoundingClientRect();
        if (r.height > 0 && r.bottom > 0 && r.top < H) chrome += Math.min(r.bottom, H) - Math.max(r.top, 0);
      });
      var art = document.querySelector('.br-article');
      var vt = art ? art.querySelectorAll('.hy-vt') : [];
      var t = 0, bt = 0;
      [].slice.call(vt).forEach(function (e) {
        var r = e.getBoundingClientRect();
        if (r.bottom > 0 && r.top < H) { t = t ? Math.min(t, r.top) : r.top; bt = Math.max(bt, Math.min(r.bottom, H)); }
      });
      var main = art && art.querySelector('.hy-main'), mg = art && art.querySelector('.hy-mg');
      var colShare = (main && mg) ? Math.round(main.getBoundingClientRect().width / mg.getBoundingClientRect().width * 1000) / 10 : null;
      return {
        mode: this.mode(), w: window.innerWidth, h: H,
        readPct: Math.round((H - chrome) / H * 1000) / 10,
        chromePx: Math.round(chrome),
        textPct: Math.round((bt - t) / H * 1000) / 10,
        textColPct: colShare,
        verses: art ? art.querySelectorAll('.hy-v').length : 0,
        notes: art ? art.querySelectorAll('.hy-note').length : 0,
        dupChrome: (function () {
          try {
            var t = [].slice.call(document.querySelectorAll('.br-head, .br-orient, .br-tools')).map(function (e) { return e.innerText; }).join(' ');
            return Math.max(0, (t.match(/التكوين/g) || []).length - 1);
          } catch (e) { return null; }
        })(),
        dupIndex: (function () {
          try { return Math.max(0, [].slice.call(document.querySelectorAll('.br-tools a, .br-tools button, .br-orient a')).filter(function (e) { return e.offsetParent && /الفهرس/.test(e.innerText); }).length - 1); } catch (e) { return null; }
        })()
      };
    }
  };
})();
