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
    /* ٢٧ ديسمبر ٢٠٢٦ (قرار أبونا ١:٤٩ م): بدل صف الأزرار الطويلة، الضغط على الزر العائم
       بيفتح أزرارًا دائرية فوقه على شمال الشاشة، وكل واحد بينفّذ أمره على طول من غير ورقة. */
    return '<div class="qs-fab" data-qs="fab">' +
      /* role="dialog" مش تزيين: حارس التقليب في app.js (blocked) بيمنع تقليب الإصحاح طول ما
         فيه [role=dialog] ظاهر — فبمجرد ما اللوحة تفتح، اللمس على حرف الشاشة بيقفلها مش بيقلّب. */
      '<button type="button" class="qs-scrim" data-qs="scrim" aria-label="إغلاق الأدوات" hidden></button>' +
      '<div class="qs-orbs" data-qs="orbs" role="dialog" aria-label="أدوات القراءة" hidden></div>' +
      '<button type="button" class="qs-f" data-qs="toggle" aria-label="أدوات القراءة" aria-expanded="false"><i aria-hidden="true">⋯</i></button>' +
    '</div>' +
    /* ١ يناير ٢٠٢٧ — اتجاه التقليب (شكوى أبونا ٦:٠١ ص: «الشمال يقلب للتالي، وبيحصل العكس»):
       الصفحة rtl، و«inline-start» في RTL = **يمين** الشاشة، و«inline-end» = شمالها.
       فالزر qs-el (inline-start) واقف على اليمين فعليًا، وqs-er على الشمال.
       لازم الشمال = التالي، واليمين = السابق — فالأمرين متبدّلين هنا. */
    '<button type="button" class="qs-edge qs-el" data-qs="prev" aria-label="الإصحاح السابق"></button>' +
    '<button type="button" class="qs-edge qs-er" data-qs="next" aria-label="الإصحاح التالي"></button>';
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

  /* ===== ٢٧ ديسمبر ٢٠٢٦ — «المزيد» أزرار دائرية (قرار أبونا ١:٤٩ م) =====
     الأوامر اللي كانت في ورقة «المزيد» بقت أزرارًا دائرية فوق الزر العائم، كل واحد ينفّذ
     أمره مباشرة. حجم الخط والتباعد بيفتحوا مسارًا صغيرًا (٣ أزرار) جنب الزر الدائري نفسه.
     القياسات: ٤٤px لكل زر (أقل من ٤٤ صعب اللمس)، عمودان متجاوران عشان الـ١٣ زر يبانوا
     كلهم من غير تمرير حتى على ٣٢٠px. */
  function SVG24(d) {
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  }
  var ORB_IC = {
    lh: SVG24('<path d="M4 6h12M4 12h12M4 18h12"/><path d="M19.5 6v12M17 8.5 19.5 6l2.5 2.5M17 15.5 19.5 18l2.5-2.5"/>'),
    find: SVG24('<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>'),
    share: SVG24('<path d="M12 16V4M8 8l4-4 4 4"/><path d="M5 14v5h14v-5"/>'),
    eye: SVG24('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>'),
    globe: SVG24('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.5 2.6 14.5 0 17M12 3.5c-2.6 2.5-2.6 14.5 0 17"/>'),
    chips: SVG24('<rect x="2.8" y="8.6" width="18.4" height="6.8" rx="3.4"/><path d="M9.5 12h5"/>')
  };
  /* ١ يناير ٢٠٢٧ (طلب أبونا): إخفاء/إظهار شيبات الآية من «المزيد» — نفس مفتاح ch-more.js
     بالحرف (ch.chips) عشان الاختيار يفضل واحد في الصفحتين. */
  function chipsHidden() { try { return localStorage.getItem('ch.chips') === 'off'; } catch (e) { return false; } }
  function paintChips(off) {
    try { document.documentElement.setAttribute('data-chips', off ? 'off' : 'on'); } catch (e) { }
  }
  paintChips(chipsHidden());

  function ensureOrbCSS() {
    var s = document.getElementById('qs-orbs-css');
    if (s && s.getAttribute('data-v') === '2') return;
    if (!s) {
      s = document.createElement('style');
      s.id = 'qs-orbs-css';
      (document.head || document.documentElement).appendChild(s);
    }
    s.textContent = [
      '[data-reader] .qs-orbs{position:relative;display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,auto);gap:7px 9px;padding:9px 8px;border-radius:20px;background:var(--br-bg);border:1px solid rgba(200,162,74,.45);box-shadow:0 14px 34px -18px rgba(110,26,36,.6)}',
      /* حاجز شفاف فوق الصفحة وتحت اللوحة: أي لمسة برّه تمسك هو مش الصفحة — فما تقلّبش الإصحاح */
      'html[data-chips="off"] .vchips,html[data-chips="off"] .vchips-wait{display:none!important}',
      '[data-reader] .qs-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:transparent;-webkit-tap-highlight-color:transparent}',
      '[data-reader] .qs-scrim[hidden]{display:none!important}',
      '[data-reader] .qs-orbs[hidden]{display:none!important}',
      '[data-reader] .qs-orb-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:0;margin:0;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      /* ٢٧ ديسمبر ٢٠٢٦: العنوان بقى جوّه الزر نفسه — الضغط على الكلمة تحت الدايرة بقى
         بيفتح الأدوات زي الدايرة بالظبط (أبونا كان بيدوس الكلمة فمفيش حاجة بتحصل). */
      '[data-reader] .qs-orb{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:600;line-height:1;color:var(--br-accent);background:var(--br-bg);border:1px solid rgba(200,162,74,.62);box-shadow:0 6px 14px -12px rgba(110,26,36,.7);-webkit-tap-highlight-color:transparent}',
      '[data-reader] .qs-orb-c:active .qs-orb{transform:scale(.94)}',
      '[data-reader] .qs-orb svg{width:21px;height:21px;display:block}',
      '[data-reader] .qs-orb-c.on .qs-orb,[data-reader] .qs-orb[aria-pressed="true"]{background:var(--br-accent);color:var(--br-bg);border-color:#C8A24A}',
      '[data-reader] .qs-orb-lb{font-size:10.5px;font-weight:700;line-height:1;color:var(--br-accent);white-space:nowrap;text-shadow:0 0 3px var(--br-bg),0 0 4px var(--br-bg)}',
      /* الموضع بيتحسب بالبكسل من getBoundingClientRect ويتقصّ جوّه الشاشة — مفيش أي اعتماد على خصائص منطقية */
      '[data-reader] .qs-pop{position:absolute;left:0;top:0;z-index:5;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:7px 8px;min-width:186px;border-radius:18px;background:var(--br-bg);border:1px solid rgba(200,162,74,.62);box-shadow:0 12px 28px -16px rgba(110,26,36,.65)}',
      /* ٢٧ ديسمبر ٢٠٢٦: منتقي صغير ثنائي «النص / الترجمة» جوّه مسار الحجم والتباعد —
         كل واحد له قيمته المحفوظة، فالتكبير والتباعد يشتغلوا على الاتنين منفصلين. */
      '[data-reader] .qs-pop-seg{display:flex;width:100%;box-sizing:border-box;gap:4px;padding:2px;border-radius:999px;background:var(--br-soft,rgba(200,162,74,.12));border:1px solid rgba(200,162,74,.3)}',
      '[data-reader] .qs-seg-b{flex:1 1 0;min-width:0;height:26px;padding:0 10px;border:0;border-radius:999px;background:none;font-family:inherit;font-size:11.5px;font-weight:700;color:var(--br-accent);cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '[data-reader] .qs-seg-b.on{background:var(--br-accent);color:var(--br-bg)}',
      '[data-reader] .qs-seg-b[disabled]{opacity:.38}',
      '[data-reader] .qs-pop-whl{display:flex;align-items:center;justify-content:center;padding:2px 0 0}',
      /* البكرة جوّه الستارة بتاخد قواعدها من نفسها — مش محتاجة ملف البكرة المشترك في أي تطبيق */
      '[data-reader] .qs-pop-whl .qs-whl{width:80px;min-width:80px;max-width:80px;height:72px;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;scrollbar-width:none;-ms-overflow-style:none;border:0;background:transparent;box-shadow:none;color:var(--br-accent);border-radius:14px}',
      '[data-reader] .qs-pop-whl .qs-whl::-webkit-scrollbar{display:none}',
      '[data-reader] .qs-pop-whl .qs-whl .qs-whl-in{display:block;padding:24px 0}',
      '[data-reader] .qs-pop-whl .qs-whl .qs-whl-in > span{display:flex;align-items:center;justify-content:center;height:24px;line-height:24px;font-size:12.5px;font-weight:700;color:inherit;opacity:.6;transition:opacity .12s ease,transform .12s ease}',
      '[data-reader] .qs-pop-whl .qs-whl .qs-whl-in > span.on{opacity:1;transform:scale(1.12)}',
      '[data-reader] .qs-pop-b{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:22px;font-weight:600;line-height:1;color:var(--br-accent);background:var(--br-bg);border:1px solid rgba(200,162,74,.55);-webkit-tap-highlight-color:transparent}',
      '[data-reader] .qs-pop-v{min-width:64px;height:44px;padding:0 8px;border-radius:999px;font-family:inherit;font-size:15px;font-weight:700;color:var(--br-accent);background:var(--br-soft,rgba(200,162,74,.12));border:1px solid rgba(200,162,74,.35)}',
      '@media (max-height:640px){[data-reader] .qs-orb-lb{display:none}[data-reader] .qs-orbs{gap:5px 8px;padding:7px 7px}}',
      /* ٢٧ ديسمبر ٢٠٢٦ (عطل ٣٢٠): على العروض الضيقة العمود بيتزح شوية بعيد عن حرف الشاشة،
         ومنطقة التقليب بتتعطّل خالص طول ما اللوحة مفتوحة (التقليب نفسه بالمسافة، فالحارس
         الحقيقي في app.js — ده بيمنع اللمس يوصل لشريط التقليب أصلًا). */
      '@media (max-width:359px){[data-reader] .qs-fab{inset-inline-end:22px}}',
      '[data-reader] .qs-fab.open ~ .qs-edge{pointer-events:none}',
      '[data-reader] .qs-toast{position:fixed;bottom:84px;inset-inline-end:14px;z-index:70;padding:9px 14px;border-radius:999px;background:var(--br-accent);color:var(--br-bg);font-family:inherit;font-size:12.5px;font-weight:600;box-shadow:0 10px 24px -14px rgba(0,0,0,.5)}'
    ].join('');
    s.setAttribute('data-v', '2');
  }

  function orbIcon(el) {
    var s = el && el.querySelector && el.querySelector('svg');
    return s ? s.outerHTML : '';
  }

  function bindOrbs(fab, host) {
    var panel = fab.querySelector('[data-qs="orbs"]');
    var main = fab.querySelector('[data-qs="toggle"]');
    if (!panel || !main) return;
    ensureOrbCSS();
    var dock = host.querySelector('.br-tools');
    var idxB = dock ? dock.querySelector('a.br-btn') : null;
    var kjB = host.querySelector('#brkjv');

    /* ٢٧ ديسمبر ٢٠٢٦ (طلب أبونا): التكبير والتباعد يشتغلوا على الترجمة كمان، وكل نوع
       بقيمته المحفوظة المستقلة. النص بيفضل على مساره القديم (ekhah-zoom.v2 / ekhah-lh.v3)
       والترجمة ليها مفتاحين جداد، فما فيش أي تعارض أو ترحيل. */
    var KJZ_KEY = 'ekhah-kjvz.v1', KJL_KEY = 'ekhah-kjvl.v1';
    function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
    function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }
    function curKjvZ() {
      var n = parseInt(lsGet(KJZ_KEY, '100'), 10);
      return isFinite(n) ? Math.max(50, Math.min(200, n)) : 100;
    }
    function setKjvZ(v) {
      v = Math.max(50, Math.min(200, Math.round(v)));
      document.documentElement.style.setProperty('--kjvz', String(v));
      lsSet(KJZ_KEY, v);
      return v;
    }
    function curKjvL() {
      var n = parseFloat(lsGet(KJL_KEY, '1.8'));
      return isFinite(n) ? Math.max(1, Math.min(2.2, Math.round(n * 20) / 20)) : 1.8;
    }
    function setKjvL(v) {
      v = Math.round(Math.max(1, Math.min(2.2, v)) * 20) / 20;
      document.documentElement.style.setProperty('--kjvl', String(v));
      lsSet(KJL_KEY, v);
      return v;
    }
    function applyKjvVars() {
      document.documentElement.style.setProperty('--kjvz', String(curKjvZ()));
      document.documentElement.style.setProperty('--kjvl', String(curKjvL()));
    }
    /* الترجمة ظاهرة ولا لأ — بنقراها من الزر الحقيقي وقت الفتح، مش من نسخة قديمة */
    function kjvOnNow() {
      var k = host.querySelector('#brkjv') || document.querySelector('#brkjv');
      return !!(k && (k.classList.contains('on') || /إخفاء/.test(k.getAttribute('aria-label') || '')));
    }
    applyKjvVars();

    /* حجم الخط: بنحرّك نفس مسار شيت «إعدادات القراءة» (اللي بيحفظ وبيعيد التموضع حول نفس الآية)،
       فالرقم اللي بيتعرض هنا هو نفس الرقم اللي في بكرة التطبيق (١٠٠٪ = الافتراضي). */
    function curFont() {
      try { if (typeof zoom === 'number' && isFinite(zoom)) return Math.round(zoom); } catch (e) { }
      var r = host.querySelector('.br-sheet [data-range="fs"]');
      return r ? Math.round(+r.value / 1.4) : 100;
    }
    function setFontPct(v) {
      v = Math.max(50, Math.min(200, Math.round(v)));
      var r = host.querySelector('.br-sheet [data-range="fs"]');
      if (r) {
        r.value = String(Math.round(v * 1.4));
        try { r.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) { }
      }
      /* ٢٧ ديسمبر ٢٠٢٦: بنتأكد إن الحجم اتغيّر فعلًا بعد المسار المشترك، وإلا بنكتبه بنفسنا —
         «الرقم بيتغيّر في التخزين بس مش على الشاشة» مش مقبول. */
      if (Math.abs(curFont() - v) > 0.6) {
        try { zoom = v; applyZoom(); } catch (e) {
          document.documentElement.style.setProperty('--z', String(Math.round(v * 1.4) / 100));
        }
      }
      return v;
    }
    /* التباعد: نفس متغيّر التطبيق (--lh / --v7-lh) اللي الآيات بتقراه، فالتغيير بيتحفظ زي البكرة */
    function curLh() {
      try { if (typeof lhVal === 'number' && isFinite(lhVal)) return Math.round(lhVal * 100) / 100; } catch (e) { }
      return 1.4;
    }
    function setLh(v) {
      v = Math.round(Math.max(1, Math.min(2.1, v)) * 20) / 20;
      try { lhVal = v; applyLh(); } catch (e) { }
      /* نفس الحارس: القيمة اللي على الشاشة هي اللي تتحقق، مش اللي في التخزين */
      var now = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lh'));
      if (!(Math.abs(now - v) < 0.011)) {
        document.documentElement.style.setProperty('--lh', String(v));
        document.documentElement.style.setProperty('--v7-lh', String(v));
      }
      return v;
    }

    function toast(msg) {
      var old = document.querySelectorAll('.qs-toast');
      for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
      var t = document.createElement('div');
      t.className = 'qs-toast';
      t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 1800);
    }
    function sharePage() {
      var u = location.href, ttl = (document.title || '').trim();
      try {
        if (navigator.share) { navigator.share({ title: ttl, url: u }).catch(function () { }); return; }
      } catch (e) { }
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = u; ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta); ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { }
      toast(ok ? 'تم نسخ الرابط' : 'انسخ الرابط من شريط المتصفح');
    }
    function goTab(id) {
      var src = host.querySelector('.hy-tabsrc [data-tab="' + id + '"]') || host.querySelector('.tabs [data-tab="' + id + '"]');
      if (!src) return;
      closePanel();
      src.click();
    }
    function doAct(k) {
      if (k === 'idx') { if (idxB) idxB.click(); }
      else if (k === 'kjv') { var kb = host.querySelector('#brkjv'); if (kb) kb.click(); }
      else if (k === 'chips') { var off = !chipsHidden(); try { localStorage.setItem('ch.chips', off ? 'off' : 'on'); } catch (e) { } paintChips(off); }
      else if (k === 'find') { try { CH_BR.openFind(); } catch (e) { } }
      else if (k === 'share') { sharePage(); }
      else if (k === 'read') { try { CH_BR.setReading(true); } catch (e) { } }
      else if (k.indexOf('tab:') === 0) { goTab(k.slice(4)); }
    }

    /* شريط التقليب (qs-edge) بيتقفل بالكود وقت ما اللوحة مفتوحة — CSS بالـsibling selector
       ما كانش بيمسك على كل الحالات، وضغطة على الحرف كانت بتقلّب الإصحاح بدل ما تقفل اللوحة. */
    function setEdges(off) {
      var es = document.querySelectorAll('[data-qs="next"],[data-qs="prev"]');
      for (var i = 0; i < es.length; i++) es[i].style.pointerEvents = off ? 'none' : '';
    }
    function closePanel() {
      panel.hidden = true;
      var sc = fab.querySelector('[data-qs="scrim"]');
      if (sc) sc.hidden = true;
      setEdges(false);
      fab.classList.remove('open');
      main.setAttribute('aria-expanded', 'false');
      document.removeEventListener('keydown', onEsc, true);
      var p = fab.querySelector('.qs-pop');
      if (p) p.parentNode.removeChild(p);
    }
    function onEsc(ev) { if (ev.key === 'Escape') { ev.preventDefault(); closePanel(); main.focus(); } }
    function openPanel() {
      build();
      setEdges(true);
      var sc = fab.querySelector('[data-qs="scrim"]');
      if (sc) sc.hidden = false;
      panel.hidden = false;
      fab.classList.add('open');
      main.setAttribute('aria-expanded', 'true');
      document.addEventListener('keydown', onEsc, true);
    }

    /* ٢٧ ديسمبر ٢٠٢٦: الخلية كلها زر واحد (الدايرة + العنوان تحتها) — الضغط على الكلمة
       بيفتح الأدوات زي الدايرة. قبل كده العنوان كان <span> ميّت، وأبونا كان بيدوس عليه
       فيقول «زر حجم الخط لا يعمل». */
    function cell(it) {
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'qs-orb-c' + (it.on ? ' on' : '');
      c.setAttribute('data-qs-orb', it.k);
      c.setAttribute('aria-label', it.aria || it.lb);
      if (it.on != null) c.setAttribute('aria-pressed', it.on ? 'true' : 'false');
      c.innerHTML = '<span class="qs-orb' + (it.on ? ' on' : '') + '">' + (it.ic || '<span>' + E(it.lb) + '</span>') + '</span>' +
        '<span class="qs-orb-lb" aria-hidden="true">' + E(it.lb) + '</span>';
      c.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (it.k === 'fs' || it.k === 'lh') { togglePop(it.k, c); return; }
        closePanel();
        doAct(it.k);
      });
      return c;
    }

    /* ٢٧ ديسمبر ٢٠٢٦ (توجيه أبونا): التكبير والتباعد بقوا ببكرة — نفس شكل بكرة الأرقام
       المعتمدة في كل التطبيقات — مش + و−. البكرة بتتحرك بالسحب، والرقم اللي في نصها هو
       القيمة، وكل تغيير بيتحفظ على طول في مسار النوع المختار.
       الخطوة زي ما كانت بالحرف: حجم الخط ٥٪، التباعد ٠٫١ — الشكل اتغيّر مش المقدار. */
    var POPW = {
      fs: { min: 50, max: 200, step: 5, suf: '%' },
      lh: { min: 1, max: 2.2, step: 0.1, suf: '' }
    };
    function popValue(kind, tgt) {
      if (kind === 'fs') return tgt === 'kjv' ? curKjvZ() : curFont();
      return tgt === 'kjv' ? curKjvL() : curLh();
    }
    function popNum(kind, v) {
      return kind === 'lh' ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v));
    }
    function popIdx(kind, v) {
      var sp = POPW[kind];
      var n = Math.round((sp.max - sp.min) / sp.step);
      var i = Math.round((Number(v) - sp.min) / sp.step);
      if (!isFinite(i)) i = 0;
      return Math.max(0, Math.min(n, i));
    }
    function popAt(kind, i) {
      var sp = POPW[kind];
      return kind === 'lh' ? Math.round((sp.min + i * sp.step) * 10) / 10 : sp.min + i * sp.step;
    }
    function popHTML(kind, val) {
      var sp = POPW[kind], h = '';
      for (var i = 0; i * sp.step + sp.min <= sp.max + 1e-9; i++) {
        var v = popAt(kind, i);
        h += '<span data-v="' + v + '">' + popNum(kind, v) + sp.suf + '</span>';
      }
      return '<div class="qs-whl" data-pwhl="' + kind + '" role="spinbutton" tabindex="0"' +
        ' aria-valuemin="' + sp.min + '" aria-valuemax="' + sp.max + '"' +
        ' aria-valuenow="' + popAt(kind, popIdx(kind, val)) + '"' +
        ' aria-label="' + (kind === 'fs' ? 'حجم الخط' : 'التباعد') + '" style="visibility:hidden">' +
        '<div class="qs-whl-in">' + h + '</div></div>';
    }
    /* ستّ البكرة على قيمة: نعلّم الصف، نظبط السكرول، ونوريها. */
    function popSet(w, val) {
      if (!w) return;
      var kind = w.getAttribute('data-pwhl');
      var rows = w.querySelectorAll('.qs-whl-in > span');
      if (!rows.length || !w.isConnected) return;
      var sp0 = POPW[kind];
      var n0 = Number(val);
      if (!sp0 || !isFinite(n0)) return;
      /* قيمة مش من مدى البكرة دي (مثلًا رقم تباعد على بكرة الحجم) = مش قيمة البكرة
         — ما نحركهاش بيها، البكرة تفضل على اللي هي عليه. */
      if (n0 < sp0.min - 1e-9 || n0 > sp0.max + 1e-9) return;
      var i = popIdx(kind, val);
      w.__popIdx = i;
      w.setAttribute('aria-valuenow', String(popAt(kind, i)));
      for (var k = 0; k < rows.length; k++) rows[k].classList.toggle('on', k === i);
      w.__popProg = (w.__popProg || 0) + 1;
      w.scrollTop = i * rows[0].offsetHeight;
      w.__popProg--;
      w.__popUserTs = -1e9;          /* السكرول ده إحنا اللي عملناه، مش المستخدم */
      w.style.visibility = 'visible';
    }
    function popWire(w, onChange) {
      if (!w || w.__popWired) return;
      w.__popWired = 1;
      var kind = w.getAttribute('data-pwhl');
      var rows = function () { return w.querySelectorAll('.qs-whl-in > span'); };
      var rowH = function () { var a = rows(); return a.length ? a[0].offsetHeight : 0; };
      var startSt = null, startIdx = -1, lastSt = null, lastUser = null, tmr = null;
      w.__popUserTs = -1e9;
      ['pointerdown', 'touchstart', 'mousedown', 'wheel', 'keydown'].forEach(function (ev) {
        try {
          w.addEventListener(ev, function () {
            w.__popUserTs = performance.now();
            startSt = w.scrollTop;
            startIdx = (w.__popIdx != null) ? w.__popIdx : popIdx(kind, w.getAttribute('aria-valuenow'));
            lastSt = w.scrollTop;
            lastUser = w.scrollTop;
          }, { passive: true });
        } catch (e) { }
      });
      w.addEventListener('scroll', function () {
        if (w.__popProg > 0) return;                       /* سكرول إحنا عملناه */
        /* القيمة ما تتغيّرش إلا بسحب بدأ بلمسة/عجلة/كيبورد. أي سكرول تاني
           (إعادة بناء، تغيير مقاس، تصفير) بيترجع مكانه — مش بيتحوّل خطوات. */
        if (w.__popUserTs < 0 || performance.now() - w.__popUserTs > 2000) {
          startSt = null; startIdx = -1; lastSt = null; lastUser = null;
          popSet(w, w.getAttribute('aria-valuenow'));
          return;
        }
        w.__popUserTs = performance.now();
        var hNow = rowH();
        if (hNow && lastSt !== null && Math.abs(w.scrollTop - lastSt) > 5 * hNow) {
          startSt = w.scrollTop; lastUser = w.scrollTop;    /* قفزة كبيرة = إعادة بناء */
        } else {
          lastUser = w.scrollTop;
        }
        lastSt = w.scrollTop;
        if (tmr) clearTimeout(tmr);
        tmr = setTimeout(function () {
          var h = rowH(), a = rows();
          if (!h || !a.length) return;
          var cur = (lastUser !== null) ? lastUser : w.scrollTop;
          var i = (startSt !== null && startIdx >= 0) ? startIdx + Math.round((cur - startSt) / h) : Math.round(cur / h);
          i = Math.max(0, Math.min(a.length - 1, i));
          startSt = null; startIdx = -1; lastUser = null;
          var val = popAt(kind, i);
          popSet(w, val);
          onChange(kind, val);
        }, 110);
      }, { passive: true });
      popSet(w, w.getAttribute('aria-valuenow'));
      requestAnimationFrame(function () { popSet(w, w.getAttribute('aria-valuenow')); });
      setTimeout(function () { popSet(w, w.getAttribute('aria-valuenow')); }, 250);
    }
    function onWheel(pop, kind, real) {
      var spw = POPW[kind];
      if (spw && (Number(real) < spw.min - 1e-9 || Number(real) > spw.max + 1e-9)) return;
      var tgt = pop.getAttribute('data-target') || 'text';
      var applied;
      if (kind === 'fs') applied = tgt === 'kjv' ? setKjvZ(real) : setFontPct(real);
      else applied = tgt === 'kjv' ? setKjvL(real) : setLh(real);
      /* لو التطبيق سقّف القيمة على مداه، البكرة ترجع لنفس الرقم المطبَّق */
      if (Number(applied) !== Number(real)) popSet(pop.querySelector('.qs-whl'), applied);
    }
    function paintPop(pop, kind) {
      var box = pop.querySelector('[data-whl-host]');
      if (!box) return;
      var tgt = pop.getAttribute('data-target') || 'text';
      var val = popValue(kind, tgt);
      var wk = kind === 'fs' ? 'fs' : 'lh';
      var w0 = box.querySelector('.qs-whl');
      if (box.getAttribute('data-wk') === wk && box.getAttribute('data-wt') === tgt && w0 && w0.getAttribute('data-pwhl') === wk) {
        popSet(w0, val);
        return;
      }
      box.setAttribute('data-wk', wk);
      box.setAttribute('data-wt', tgt);
      box.innerHTML = popHTML(wk, val);
      popWire(box.querySelector('.qs-whl'), function (k, v) { onWheel(pop, kind, v); });
    }
    function paintSeg(pop) {
      var tgt = pop.getAttribute('data-target') || 'text';
      [].forEach.call(pop.querySelectorAll('[data-seg]'), function (b) {
        var on = b.getAttribute('data-seg') === tgt;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var kj = pop.querySelector('[data-seg="kjv"]');
      if (!kj) return;
      var on2 = kjvOnNow();
      kj.disabled = !on2;
      kj.setAttribute('aria-disabled', on2 ? 'false' : 'true');
      kj.title = on2 ? '' : 'الترجمة مش ظاهرة';
    }
    /* المسار بيتفتح بره اللوحة على اليمين؛ لو مفيش مكان، على الشمال؛ وأي حال بيتقصّ جوّه
       الشاشة بـ٨px من كل ناحية. القياس بالبكسل من الشاشة نفسها، مش بخصائص منطقية. */
    function placePop(pop, cellEl) {
      var fr = fab.getBoundingClientRect();
      var pr = panel.getBoundingClientRect();
      var cr = cellEl.getBoundingClientRect();
      var w = pop.offsetWidth, h = pop.offsetHeight, gap = 10, m = 8;
      var x;
      if (pr.right + gap + w <= window.innerWidth - m) x = pr.right + gap;
      else if (pr.left - gap - w >= m) x = pr.left - gap - w;
      else x = Math.min(Math.max(m, (window.innerWidth - w) / 2), window.innerWidth - w - m);
      var y = cr.top + cr.height / 2 - h / 2;
      y = Math.min(Math.max(m, y), window.innerHeight - h - m);
      pop.style.left = Math.round(x - fr.left) + 'px';
      pop.style.top = Math.round(y - fr.top) + 'px';
    }
    function togglePop(kind, cellEl) {
      var old = fab.querySelector('.qs-pop');
      if (old) {
        var same = old.getAttribute('data-kind') === kind;
        old.parentNode.removeChild(old);
        if (same) return;
      }
      var pop = document.createElement('div');
      pop.className = 'qs-pop';
      pop.setAttribute('data-kind', kind);
      pop.setAttribute('role', 'group');
      pop.setAttribute('aria-label', kind === 'fs' ? 'حجم الخط' : 'تباعد الأسطر');
      pop.setAttribute('data-target', 'text');
      pop.innerHTML =
        '<div class="qs-pop-seg" role="tablist" aria-label="الهدف">' +
        '<button type="button" class="qs-seg-b" data-seg="text" role="tab" aria-selected="true">النص</button>' +
        '<button type="button" class="qs-seg-b" data-seg="kjv" role="tab" aria-selected="false">الترجمة</button>' +
        '</div>' +
        '<div class="qs-pop-whl" data-whl-host></div>';
      fab.appendChild(pop);
      paintSeg(pop);
      placePop(pop, cellEl);
      paintPop(pop, kind);
      pop.addEventListener('click', function (ev) {
        var b = ev.target.closest('button');
        if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        var seg = b.getAttribute('data-seg');
        if (seg) {
          if (seg === 'kjv' && !kjvOnNow()) return;
          pop.setAttribute('data-target', seg);
          paintSeg(pop); paintPop(pop, kind);
          return;
        }
      });
    }

    function build() {
      panel.innerHTML = '';
      var tabs = [].slice.call(host.querySelectorAll('.hy-tabsrc [data-tab]'));
      if (!tabs.length) tabs = [].slice.call(host.querySelectorAll('.tabs [data-tab]'));
      var onTab = null;
      tabs.forEach(function (t) { if (t.classList.contains('on')) onTab = t.dataset.tab; });
      var kjvOnNow = !!(kjB && (kjB.classList.contains('on') || /إخفاء/.test(kjB.getAttribute('aria-label') || '')));
      var items = [
        { k: 'idx', lb: 'الفهرس', ic: orbIcon(idxB), aria: 'الفهرس' },
        { k: 'fs', lb: 'حجم الخط', ic: 'أ', aria: 'حجم الخط' },
        { k: 'lh', lb: 'التباعد', ic: ORB_IC.lh, aria: 'تباعد الأسطر' },
        { k: 'kjv', lb: 'الترجمة', ic: orbIcon(kjB) || ORB_IC.globe, aria: 'الترجمة الإنجليزية', on: kjvOnNow },
        { k: 'chips', lb: chipsHidden() ? 'إظهار الشيبات' : 'إخفاء الشيبات', ic: ORB_IC.chips, aria: 'إخفاء أو إظهار شيبات الآية', on: chipsHidden() },
        { k: 'find', lb: 'بحث', ic: ORB_IC.find, aria: 'بحث في الصفحة' },
        { k: 'share', lb: 'مشاركة', ic: ORB_IC.share, aria: 'مشاركة الصفحة' },
        { k: 'read', lb: 'قراءة', ic: ORB_IC.eye, aria: 'وضع القراءة' }
      ];
      tabs.forEach(function (t) {
        var lb = (t.textContent || '').trim();
        items.push({ k: 'tab:' + t.dataset.tab, lb: lb, ic: orbIcon(t), aria: 'تاب ' + lb, on: t.dataset.tab === onTab });
      });
      items.forEach(function (it) { panel.appendChild(cell(it)); });
    }

    /* ٢٧ ديسمبر ٢٠٢٦: الضغطة بتتنفّذ على الزر اللي في الصفحة وقت الضغط، مش على نسخة مربوطة
       بالـhandler وقت الرسم (لو الصفحة أعادت تركيب الزر بين الضغط والتنفيذ، الضغطة كانت بتضيع).
       الربط واحد بس: مستمع على المستند بيتنادي على الدالة الحالية — مفيش إدخال مزدوج. */
    window.__qsOrbToggle = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (panel.hidden) openPanel(); else closePanel();
    };
    if (!window.__qsOrbToggleBound) {
      window.__qsOrbToggleBound = 1;
      document.addEventListener('click', function (ev) {
        var t = ev.target && ev.target.closest && ev.target.closest('[data-qs="toggle"]');
        if (!t) return;
        if (typeof window.__qsOrbToggle === 'function') window.__qsOrbToggle(ev);
      }, true);
    }
    var scrimEl = fab.querySelector('[data-qs="scrim"]');
    if (scrimEl) scrimEl.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      closePanel();
    };
    /* لمسة برّه تقفل — مستمع واحد على المستند، بيقرأ الزر العائم الحالي عشان ما يتراكمش مع كل رسم.
       لو الموديول اتحمّل تاني (أو اتحقن للاختبار) بنشيل المستمع القديم الأول: مستمع قديم بدون
       stopPropagation كان بيقفل اللوحة قبل الجديد، فالجديد ما بيلحقش يمنع التقليب. */
    if (!window.__qsOrbDoc) {
      window.__qsOrbDoc = 1;
      if (window.__qsOrbDocFn) { try { document.removeEventListener('click', window.__qsOrbDocFn, true); } catch (e) { } }
      window.__qsOrbDocFn = function (ev) {
        var f = document.querySelector('[data-qs="fab"]');
        if (!f || !f.isConnected) return;
        if (ev.target && ev.target.closest && ev.target.closest('[data-qs="fab"]')) return;
        var p = f.querySelector('[data-qs="orbs"]');
        if (p && !p.hidden) {
          /* اللمسة اللي بتقفل اللوحة تخصّها هي بس: من غير كده نفس اللمسة كانت توصل لحارس
             التقليب في app.js بعد ما اللوحة تقفل، فتقفل اللوحة وتقلّب الإصحاح في نفس الضغطة
             (عطل ٣٢٠). الحارس بيمنع التقليب طول ما اللوحة مفتوحة، وده بيمنع اللي بعدها. */
          try { ev.stopPropagation(); } catch (e) { }
          p.hidden = true;
          f.classList.remove('open');
          var m = f.querySelector('[data-qs="toggle"]');
          if (m) m.setAttribute('aria-expanded', 'false');
          var pp = f.querySelector('.qs-pop');
          if (pp) pp.parentNode.removeChild(pp);
        }
      };
      document.addEventListener('click', window.__qsOrbDocFn, true);
    }
  }

  /* ٢٧ ديسمبر ٢٠٢٦ — حالة ورقة معلّقة: لو ورق القارئ (إعدادات القراءة / المزيد) كان مفتوح
     وقت إعادة رسم القارئ، القارئ بيتمسح من غير closeSheet، فبيفضل على body كلاس br-sheet-open
     (بيخفّي الزر العائم بـopacity:0 وpointer-events:none للأبد) و#app بيفضل inert (الصفحة ميتة).
     الحارس ده بيشتغل مع كل رسم: مفيش ورقة ظاهرة ⇒ الحالة المعلّقة تتنضّف. */
  function clearStaleSheet(host) {
    var scope = host || document;
    var list = scope.querySelectorAll('.br-sheet, .br-scrim');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.hidden) continue;
      var cs = window.getComputedStyle(el), r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden') return false;
    }
    if (!document.body.classList.contains('br-sheet-open')) return false;
    document.body.classList.remove('br-sheet-open');
    var hostEl = scope === document ? null : scope;
    [].forEach.call(document.body.children, function (n) {
      if (!n.hasAttribute || !n.hasAttribute('inert')) return;
      if (hostEl && (n === hostEl || n.contains(hostEl))) return;
      n.removeAttribute('inert');
      if (n.getAttribute('aria-hidden') === 'true') n.removeAttribute('aria-hidden');
    });
    var shell = document.querySelector('.br-shell');
    if (shell && shell.hasAttribute('inert')) {
      shell.removeAttribute('inert');
      if (shell.getAttribute('aria-hidden') === 'true') shell.removeAttribute('aria-hidden');
    }
    return true;
  }

  /* حارس مستمر: أي ضغطة أو تنقّل أو تغيير على body — لو مفيش ورقة ظاهرة والكلاس لسه موجود، يتشال.
     كده الحالة المعلّقة بتتنضّف حتى لو القارئ ما اتعادش تركيبه (تبديل تاب مثلًا). */
  function startSheetWatch() {
    if (window.__qsSheetWatch) return;
    window.__qsSheetWatch = 1;
    var run = function () { clearStaleSheet(document.getElementById('brHost') || document); };
    /* بنكرّر الفحص ~٣ ثواني بعد أي ضغطة/تنقّل: ساعات القارئ القديم بيتشال بعد الرسم الجديد
       بكام مية ملّي، فالفحص الواحد بيفوته الحالة المعلّقة. */
    var later = function () {
      var n = 0;
      var tick = setInterval(function () {
        n++;
        if (clearStaleSheet(document.getElementById('brHost') || document) || n > 12) clearInterval(tick);
      }, 250);
    };
    window.addEventListener('hashchange', later);
    document.addEventListener('click', later, true);
    try {
      new MutationObserver(function () {
        if (!document.body.classList.contains('br-sheet-open')) return;
        requestAnimationFrame(run);
      }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    } catch (e) { }
  }

  function bindSheet(art) {
    var host = art.closest('#brHost') || document;
    var shell = host.querySelector('.br-shell') || host;
    clearStaleSheet(host);
    startSheetWatch();
    /* شيت «المزيد» هو المسار الوحيد للتابات الستة وحجم الخط والترجمة — لازم يتحشى كل مرة */
    fitHead();
    bindMoreMenu(host);
    if (!window.__hyHead) { window.__hyHead = 1; addEventListener('resize', fitHead); }
    var dock = shell.querySelector('.br-tools');
    /* ترتيب أزرار الشريط بيتغيّر (kjvbtn و br-fsbtn بيتحشرا قبل «المزيد»)، فبناخدها بالمعنى مش بالرقم */
    var btns = dock ? dock.querySelectorAll('.br-btn') : [];
    var prevB = btns[0] || null, nextB = btns[2] || null;
    var idxB = dock ? dock.querySelector('a.br-btn') : null;
    var fab = art.querySelector('[data-qs="fab"]') || injectFab(art);
    if (fab) bindOrbs(fab, host);
    /* الزر العائم بيختفي وهو نازل ويرجع لما يقف أو يطلع — نفس سلوك الستارة اللي أبونا معتاد عليه */
    if (fab && !fab.__qsScroll) {
      fab.__qsScroll = 1;
      var sc = shell.querySelector('.br-scroll') || shell.querySelector('.br-article');
      if (sc) {
        var lastY = sc.scrollTop, acc = 0, tmr = null;
        function showFab() { fab.classList.remove('qs-hide'); }
        function hideFab() {
          fab.classList.add('qs-hide');
          var p = fab.querySelector('[data-qs="orbs"]');
          if (p) p.hidden = true;
          var pp = fab.querySelector('.qs-pop');
          if (pp) pp.parentNode.removeChild(pp);
          fab.classList.remove('open');
        }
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
