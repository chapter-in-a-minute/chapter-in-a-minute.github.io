/* reader.js — R1 · سطح القراءة المشترك (الموجة الرابعة)
   فكرة العقد: القارئ بيملك الهيكل (رأس، سطر توجيه، منطقة تمرير واحدة، صف أدوات، ورقة إعدادات،
   بحث داخل الصفحة، وضع القراءة، إيماءات التقليب). والتطبيق بيملك المحتوى والملاحة والتخزين،
   وبيسلّمهم عبر adapter. أي تطبيق مش بينادي BAReader.mount ما بيتغيّرش فيه حاجة. */
(function () {
  'use strict';

  var STEPS = [100, 115, 130, 150, 200];
  var SPACING = [1.9, 2.15];
  var DEFAULT_SAMPLE = 'في البدء كان الكلمة، والكلمة كان عند الله، وكان الكلمة الله. هذا كان في البدء عند الله.';

  var SVG = function (d) {
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };
  var IC = {
    back: SVG('<path d="M15 5l-7 7 7 7"/>'),
    set: SVG('<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>'),
    prev: SVG('<path d="M9 5l7 7-7 7"/>'),
    next: SVG('<path d="M15 5l-7 7 7 7"/>'),
    idx: SVG('<path d="M4 6h16M4 12h10M4 18h13"/>'),
    more: SVG('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
    find: SVG('<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>'),
    share: SVG('<path d="M12 16V4M8 8l4-4 4 4"/><path d="M5 14v5h14v-5"/>'),
    sound: SVG('<path d="M4 9v6h3l4 3.5V5.5L7 9z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>'),
    soundoff: SVG('<path d="M4 9v6h3l4 3.5V5.5L7 9z"/><path d="m16 9 5 6M21 9l-5 6"/>'),
    eye: SVG('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>')
  };

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (html != null) n.innerHTML = html;
    return n;
  }
  function txt(s) { return String(s == null ? '' : s); }
  function clampStep(i) { return Math.max(0, Math.min(STEPS.length - 1, i)); }
  function nearestStep(pct) {
    var best = 0, d = 1e9;
    for (var i = 0; i < STEPS.length; i++) { var x = Math.abs(STEPS[i] - (pct || 100)); if (x < d) { d = x; best = i; } }
    return best;
  }

  function mount(opts) {
    opts = opts || {};
    var root = opts.root || document.body;
    var appId = opts.appId || 'reader';
    var apply = opts.apply || {};
    var st = {
      font: (opts.initial && opts.initial.font) || 100,
      spacing: (opts.initial && opts.initial.spacing) || 1.9,
      theme: (opts.initial && opts.initial.theme) || 'auto',
      reading: false
    };
    var stepIdx = nearestStep(st.font);
    if (SPACING.indexOf(st.spacing) < 0) st.spacing = 1.9;

    /* ---------- shell ---------- */
    var shell = el('div', { class: 'br-shell' });
    var head = el('header', { class: 'br-head' });
    var backA = el('a', { class: 'br-iconbtn br-back', href: opts.back && opts.back.href || '#/', 'aria-label': (opts.back && opts.back.label) || 'رجوع' }, IC.back);
    var titleEl = el('h1', { class: 'br-title' }, txt(opts.title));
    var setBtn = el('button', { class: 'br-iconbtn br-set', type: 'button', 'aria-label': 'إعدادات القراءة', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }, IC.set + '<span aria-hidden="true">إعدادات القراءة</span>');
    head.appendChild(backA); head.appendChild(titleEl); head.appendChild(setBtn);

    var orient = el('div', { class: 'br-orient' });
    var secEl = el('span', { class: 'br-sec' });
    var countEl = el('span', { class: 'br-count' });
    var idxLink = el('a', { class: 'br-idx', href: (opts.index && opts.index.href) || '#' }, 'الفهرس');
    orient.appendChild(secEl); orient.appendChild(countEl); orient.appendChild(idxLink);

    var findBar = el('div', { class: 'br-find', hidden: '', role: 'search' });
    var findInput = el('input', { class: 'br-input', type: 'search', placeholder: 'ابحث في الصفحة الحالية', 'aria-label': 'ابحث في الصفحة الحالية' });
    var findStatus = el('span', { class: 'br-findstatus', role: 'status', 'aria-live': 'polite' });
    var findPrev = el('button', { class: 'br-iconbtn', type: 'button', 'aria-label': 'النتيجة السابقة' }, IC.prev);
    var findNext = el('button', { class: 'br-iconbtn', type: 'button', 'aria-label': 'النتيجة التالية' }, IC.next);
    var findClear = el('button', { class: 'br-iconbtn', type: 'button' }, '<span>مسح</span>');
    var findClose = el('button', { class: 'br-iconbtn', type: 'button', 'aria-label': 'إغلاق البحث' }, '✕');
    findBar.appendChild(findInput); findBar.appendChild(findStatus); findBar.appendChild(findPrev);
    findBar.appendChild(findNext); findBar.appendChild(findClear); findBar.appendChild(findClose);

    var scroll = el('div', { class: 'br-scroll', id: 'br-scroll', tabindex: '-1' });
    scroll.style.overflowAnchor = 'none';   /* مانسمحش للمتصفح يعدّل السكرول لوحده وقت تغيير الخط */
    var article = el('article', { class: 'br-article' });
    scroll.appendChild(article);

    var tools = el('nav', { class: 'br-tools', 'aria-label': 'أدوات القراءة' });
    var prevBtn = el('button', { class: 'br-btn', type: 'button' }, IC.prev + '<span>السابق</span>');
    var idxBtn = el('a', { class: 'br-btn', href: (opts.index && opts.index.href) || '#' }, IC.idx + '<span>الفهرس</span>');
    var nextBtn = el('button', { class: 'br-btn', type: 'button' }, IC.next + '<span>التالي</span>');
    var moreBtn = el('button', { class: 'br-btn', type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, IC.more + '<span>المزيد</span>');
    tools.appendChild(prevBtn); tools.appendChild(idxBtn); tools.appendChild(nextBtn); tools.appendChild(moreBtn);

    var indexPanel = el('nav', { class: 'br-index', 'aria-label': 'فهرس المحتوى', hidden: '' });

    shell.appendChild(head); shell.appendChild(orient); shell.appendChild(findBar);
    shell.appendChild(scroll); shell.appendChild(tools); shell.appendChild(indexPanel);
    root.innerHTML = '';
    root.appendChild(shell);
    /* مالك تمرير واحد: الصفحة اللي ورا القارئ كانت بتفضل قابلة للتمرير (scrollHeight ٩٩٦px
       على شاشة ٩٠٠px)، فبقت مقفولة طول ما القارئ شغّال. القفل بيرجع لوحده لو التطبيق
       شال القارئ من الشاشة من غير ما ينادي destroy() — زي ما بيحصل في الأجبية والخولاجي. */
    var prevHtmlOverflow = document.documentElement.style.overflow;
    var prevBodyOverflow = document.body.style.overflow;
    var scrollLocked = false;
    function lockScroll() {
      if (scrollLocked) return;
      scrollLocked = true;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    }
    function unlockScroll() {
      if (!scrollLocked) return;
      scrollLocked = false;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    }
    lockScroll();
    if (window.MutationObserver) {
      var lockMO = new MutationObserver(function () {
        if (root.isConnected) return;
        unlockScroll();
        lockMO.disconnect();
      });
      lockMO.observe(document.body, { childList: true, subtree: true });
    }
    var host = root.closest('[data-reader]') || root;
    if (!host.hasAttribute('data-reader')) host.setAttribute('data-reader', appId);

    /* ---------- settings sheet ----------
       ٢٥ ديسمبر ٢٠٢٦: خيار wheels — الورقة تستخدم نفس بكرة التكبير المشتركة (BAWWhl) اللي في
       شريط التطبيق بدل أزرار −/+، عشان البكرة تبقى واحدة في الشكل والقيم في كل التطبيقات.
       الافتراضي مقفول، فمفيش تغيير في أي تطبيق ما طلبهوش. */
    var useWheels = opts.wheels === true && !!window.BAWWhl;
    var scrim = el('div', { class: 'br-scrim', hidden: '' });
    var sheet = el('div', { class: 'br-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'إعدادات القراءة', hidden: '' });
    sheet.innerHTML =
      '<h2>إعدادات القراءة</h2>' +
      '<p class="br-sample" aria-hidden="true">' + txt(opts.sample || DEFAULT_SAMPLE) + '</p>' +
      (useWheels
        /* ٢٧ ديسمبر ٢٠٢٦: بكرة السكرول كانت بتترسم شريطة ميتة (٤٢×٢٦) والسحب عليها
           ما بيغيّرش القيمة على اللمس. بقت مسار سحب حقيقي (input range) بمقبض واضح:
           المسار كامل، المقبض بيتسحب بالإصبع والماوس والكيبورد، والقيمة الحقيقية
           جنبه وبتتحدّث لحظيًا. */
        ? '<div class="br-row br-sl"><span class="br-lbl">حجم الخط</span>' +
          '<input class="br-range" type="range" data-range="fs" min="50" max="200" step="1" value="100" aria-label="حجم الخط">' +
          '<span class="br-val" data-val="fs" role="status" aria-live="polite">100%</span></div>' +
          '<div class="br-row br-sl"><span class="br-lbl">تباعد الأسطر</span>' +
          '<input class="br-range" type="range" data-range="lh" min="1" max="2.2" step="0.05" value="1.9" aria-label="تباعد الأسطر">' +
          '<span class="br-val" data-val="lh" role="status" aria-live="polite">1.90</span></div>'
        : '<div class="br-row"><span class="br-lbl">حجم الخط</span>' +
          '<button class="br-chip" type="button" data-act="font-dec" aria-label="تصغير الخط">−</button>' +
          '<span class="br-pct" role="status" aria-live="polite">100%</span>' +
          '<button class="br-chip" type="button" data-act="font-inc" aria-label="تكبير الخط">+</button>' +
          '<button class="br-chip" type="button" data-act="font-reset">إعادة الضبط</button></div>' +
          '<div class="br-row"><span class="br-lbl">تباعد الأسطر</span>' +
          '<button class="br-chip" type="button" data-sp="1.9">مريح ١٫٩</button>' +
          '<button class="br-chip" type="button" data-sp="2.15">واسع ٢٫١٥</button></div>') +
      '<div class="br-row"><span class="br-lbl">الوضع</span>' +
        '<button class="br-chip" type="button" data-theme="auto">تلقائي</button>' +
        '<button class="br-chip" type="button" data-theme="light">فاتح</button>' +
        '<button class="br-chip" type="button" data-theme="dark">داكن</button></div>' +
      '<div class="br-row"><button class="br-chip" type="button" data-act="reading">وضع القراءة</button>' +
        '<button class="br-chip" type="button" data-act="close">إغلاق</button></div>';
    var exitBtn = el('button', { class: 'br-exit', type: 'button', hidden: '' }, 'إنهاء وضع القراءة');
    root.appendChild(scrim); root.appendChild(sheet); root.appendChild(exitBtn);

    var pctEl = sheet.querySelector('.br-pct');
    var fsRange = sheet.querySelector('[data-range="fs"]');
    var lhRange = sheet.querySelector('[data-range="lh"]');
    function onRange(kind, v) {
      if (kind === 'fs') setFont(Math.max(50, Math.min(200, Math.round(v))));
      else setSpacing(Math.max(1, Math.min(2.2, Math.round(v * 20) / 20)));
    }
    [fsRange, lhRange].forEach(function (r) {
      if (!r) return;
      r.addEventListener('input', function () { onRange(r.getAttribute('data-range'), parseFloat(r.value)); });
    });
    var sampleEl = sheet.querySelector('.br-sample');

    function themeIsDark() {
      var t = st.theme;
      if (t === 'dark') return true;
      if (t === 'light') return false;
      try { return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
    }
    function paint() {
      host.setAttribute('data-theme', themeIsDark() ? 'dark' : 'light');
      host.style.setProperty('--br-read', (22 * st.font / 100).toFixed(2) + 'px');
      host.style.setProperty('--br-lh', String(st.spacing));
      if (pctEl) pctEl.textContent = st.font + '%';
      if (fsRange && fsRange.value !== String(st.font)) fsRange.value = String(st.font);
      if (lhRange && Math.abs(parseFloat(lhRange.value) - st.spacing) > 1e-6) lhRange.value = String(st.spacing);
      sheet.querySelectorAll('[data-val]').forEach(function (n) {
        var k = n.getAttribute('data-val');
        if (k === 'fs') n.textContent = st.font + '%';
        else n.textContent = (Math.round(st.spacing * 100) / 100).toFixed(2);
      });
      sheet.querySelectorAll('[data-sp]').forEach(function (b) { b.setAttribute('aria-pressed', String(parseFloat(b.dataset.sp) === st.spacing)); });
      sheet.querySelectorAll('[data-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.theme === st.theme)); });
      sampleEl.style.fontSize = (22 * st.font / 100).toFixed(2) + 'px';
      sampleEl.style.lineHeight = String(st.spacing);
    }

    /* تغيير الحجم/المسافة بيحفظ الموضع قبل إعادة التدفق وبيرجّعه بعده.
       بنمسك موضع المؤشر النصي (caret) عند أول سطر ظاهر وقت فتح الإعدادات — قبل ما الحجاب يغطّي النص،
       وده أدق من الفقرة لأن المقال كتل كبيرة. ولو الـcaret مش متاح: المقطع، وإلا ترتيبه، وإلا نصه. */
    var ANCHOR_SEL = '[data-anchor], p, li, h2, h3, .br-para';
    var sheetCaret = null;
    function passageAnchor() {
      var top = scroll.getBoundingClientRect().top + 8;
      var kids = article.querySelectorAll(ANCHOR_SEL);
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].getBoundingClientRect().bottom > top) return kids[i];
      }
      return null;
    }
    function caretAtTop() {
      var r = scroll.getBoundingClientRect();
      var x = r.left + Math.min(140, Math.max(24, r.width / 3));
      var y = r.top + 12;
      var range = null;
      try {
        if (document.caretRangeFromPoint) range = document.caretRangeFromPoint(x, y);
        else if (document.caretPositionFromPoint) {
          var cp = document.caretPositionFromPoint(x, y);
          if (cp && cp.offsetNode) { range = document.createRange(); range.setStart(cp.offsetNode, cp.offset); range.collapse(true); }
        }
      } catch (e) { range = null; }
      if (!range || !range.startContainer || !article.contains(range.startContainer)) return null;
      return { node: range.startContainer, offset: range.startOffset };
    }
    function withAnchor(fn) {
      var caret = caretAtTop() || sheetCaret;
      var a = passageAnchor();
      var off = a ? a.getBoundingClientRect().top - scroll.getBoundingClientRect().top : 0;
      var key = a ? (a.getAttribute('data-anchor') || a.id || null) : null;
      var idx = a ? Array.prototype.indexOf.call(article.querySelectorAll(ANCHOR_SEL), a) : -1;
      var txt = a ? (a.textContent || '').trim().slice(0, 60) : '';
      fn();
      function restore() {
        if (caret && caret.node && caret.node.isConnected) {
          try {
            var rg = document.createRange();
            rg.setStart(caret.node, Math.min(caret.offset, (caret.node.nodeValue || '').length));
            rg.collapse(true);
            var rc = rg.getBoundingClientRect();
            if (rc && (rc.top || rc.left)) {
              var d = rc.top - (scroll.getBoundingClientRect().top + 8);
              if (Math.abs(d) > 2) scroll.scrollTop += d;
              return;
            }
          } catch (e) { }
        }
        var target = null;
        if (key) {
          try {
            target = article.querySelector('[data-anchor="' + key + '"]');
            if (!target) { var byId = document.getElementById(key); if (byId && article.contains(byId)) target = byId; }
          } catch (e) { target = null; }
        }
        if (!target && idx > -1) { var list = article.querySelectorAll(ANCHOR_SEL); if (list[idx]) target = list[idx]; }
        if (!target && txt) {
          var all = article.querySelectorAll(ANCHOR_SEL);
          for (var i = 0; i < all.length; i++) { if ((all[i].textContent || '').trim().slice(0, 60) === txt) { target = all[i]; break; } }
        }
        if (!target && a && a.isConnected && article.contains(a)) target = a;
        if (target) {
          var now = target.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
          if (Math.abs(now - off) > 1) scroll.scrollTop += (now - off);
        }
      }
      restore();
      requestAnimationFrame(function () { requestAnimationFrame(restore); });
      /* إعادة التدفق ممكن تتأخر (خطوط/انتقالات): بنعيد الاسترجاع لحد ما تستقر */
      var until = Date.now() + 900;
      (function again() {
        restore();
        if (Date.now() < until) setTimeout(again, 60);
      })();
    }

    function setFont(pct) {
      st.font = pct;
      withAnchor(function () { paint(); if (apply.font) apply.font(pct); });
      api.state.font = pct;
    }
    function setSpacing(v) {
      st.spacing = v;
      withAnchor(function () { paint(); if (apply.spacing) apply.spacing(v); });
    }
    function setTheme(v) {
      st.theme = v;
      paint();
      if (apply.theme) apply.theme(v);
    }

    /* حبس الفوكس: الورقة (إعدادات/المزيد) لما تفتح، الخلفية تبقى خاملة والفوكس ما يخرجش منها. */
    var inerted = [];
    function inertBackground(on) {
      if (on) {
        if (inerted.length) return;
        [].forEach.call(document.body.children, function (n) {
          if (!n.tagName || n === host || n.contains(host)) return;
          if (n.hasAttribute('inert')) return;
          n.setAttribute('inert', '');
          n.setAttribute('aria-hidden', 'true');
          inerted.push(n);
        });
        if (shell && !shell.hasAttribute('inert')) {
          shell.setAttribute('inert', '');
          shell.setAttribute('aria-hidden', 'true');
          inerted.push(shell);
        }
      } else {
        inerted.forEach(function (n) { n.removeAttribute('inert'); n.removeAttribute('aria-hidden'); });
        inerted = [];
      }
    }
    function trapTab(box, e) {
      var f = box.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); return; }
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function openSheet() {
      sheetCaret = caretAtTop();   /* قبل ما الشيت/الحجاب يغطّي النص */
      paint();
      sheet.hidden = false; scrim.hidden = false;
      setBtn.setAttribute('aria-expanded', 'true');
      inertBackground(true);
      document.body.classList.add('br-sheet-open');
      var first = sheet.querySelector('button');
      if (first) first.focus();
      document.addEventListener('keydown', escSheet, true);
    }
    function closeSheet() {
      sheetCaret = null;
      sheet.hidden = true; scrim.hidden = true;
      setBtn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('keydown', escSheet, true);
      inertBackground(false);
      document.body.classList.remove('br-sheet-open');
      setBtn.focus();
    }
    function escSheet(e) {
      if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
      if (e.key === 'Tab') trapTab(sheet, e);
    }

    setBtn.addEventListener('click', openSheet);
    scrim.addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var a = b.dataset.act;
      if (a === 'font-dec') { stepIdx = clampStep(stepIdx - 1); setFont(STEPS[stepIdx]); }
      else if (a === 'font-inc') { stepIdx = clampStep(stepIdx + 1); setFont(STEPS[stepIdx]); }
      else if (a === 'font-reset') { stepIdx = nearestStep(100); setFont(100); }
      else if (a === 'reading') { closeSheet(); setReading(true); }
      else if (a === 'close') { closeSheet(); }
      else if (b.dataset.sp) { setSpacing(parseFloat(b.dataset.sp)); }
      else if (b.dataset.theme) { setTheme(b.dataset.theme); }
    });

    function setReading(on) {
      st.reading = !!on;
      host.setAttribute('data-reading', on ? '1' : '0');
      exitBtn.hidden = !on;
      if (on) { scroll.focus({ preventScroll: true }); exitBtn.focus(); }
      else if (setBtn) setBtn.focus();
      api.state.reading = !!on;
    }
    exitBtn.addEventListener('click', function () { setReading(false); });

    /* ---------- more menu ---------- */
    var menu = el('div', { class: 'br-sheet', role: 'menu', 'aria-label': 'المزيد', hidden: '' });
    root.appendChild(menu);
    function buildMenu() {
      var acts = opts.actions || {};
      var rows = [];
      if (acts.search !== false) rows.push(['search', IC.find + '<span>بحث في الصفحة</span>']);
      if (acts.sound) rows.push(['sound', (acts.sound.on ? IC.soundoff + '<span>إيقاف صوت التقليب</span>' : IC.sound + '<span>صوت التقليب</span>')]);
      if (acts.share !== false) rows.push(['share', IC.share + '<span>مشاركة الصفحة</span>']);
      rows.push(['reading', IC.eye + '<span>وضع القراءة</span>']);
      (opts.more || []).forEach(function (m, i) { rows.push(['x' + i, '<span>' + txt(m.label) + '</span>']); });
      menu.innerHTML = '<h2>المزيد</h2><div class="br-row" style="flex-direction:column;align-items:stretch"></div>';
      var box = menu.querySelector('.br-row');
      rows.forEach(function (r) {
        var b = el('button', { class: 'br-btn', type: 'button', role: 'menuitem', 'data-m': r[0] }, r[1]);
        b.style.flexDirection = 'row'; b.style.justifyContent = 'flex-start'; b.style.gap = '10px'; b.style.padding = '10px 12px';
        box.appendChild(b);
      });
    }
    function openMenu() {
      buildMenu();
      menu.hidden = false;
      moreBtn.setAttribute('aria-expanded', 'true');
      inertBackground(true);
      document.body.classList.add('br-sheet-open');
      var first = menu.querySelector('button[data-m]');
      if (first) first.focus();
      document.addEventListener('keydown', escMenu, true);
    }
    function closeMenu() {
      menu.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('keydown', escMenu, true);
      inertBackground(false);
      document.body.classList.remove('br-sheet-open');
    }
    function escMenu(e) {
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); moreBtn.focus(); return; }
      if (e.key === 'Tab') trapTab(menu, e);
    }
    moreBtn.addEventListener('click', function () { menu.hidden ? openMenu() : closeMenu(); });
    menu.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-m]'); if (!b) return;
      var k = b.dataset.m;
      closeMenu();
      if (k === 'search') openFind();
      else if (k === 'sound' && opts.actions && opts.actions.sound) { opts.actions.sound.onToggle(); api.update({ actions: opts.actions }); }
      else if (k === 'share') doShare();
      else if (k === 'reading') setReading(true);
      else if (k.charAt(0) === 'x') { var m = (opts.more || [])[+k.slice(1)]; if (m && m.onClick) m.onClick(); }
    });

    function doShare() {
      var url = location.href, t = api.state.title || document.title;
      if (navigator.share) { navigator.share({ title: t, url: url }).catch(function () { }); return; }
      try { navigator.clipboard.writeText(url); findStatus.textContent = 'تم نسخ الرابط'; } catch (e) { }
    }

    /* ---------- in-page search ---------- */
    var marks = [], cur = -1, savedScroll = 0;
    function clearMarks() {
      marks.forEach(function (m) {
        var p = m.parentNode; if (!p) return;
        p.replaceChild(document.createTextNode(m.textContent), m);
        p.normalize();
      });
      marks = []; cur = -1;
    }
    /* نص الكتاب مكتوب بالشكل الكامل (ٱللّٰه · ٱلْـ…)، والبحث الحرفي كان بيرجّع «لا توجد نتائج»
       لكلمة زي «الله». بنطابق على نص مطوي — من غير تشكيل ولا تطويل، وبتوحيد الألف والياء
       والتاء المربوطة — وبعدها بنعلّم على النص الأصلي زي ما هو من غير أي إعادة كتابة. */
    var AR_MARK = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
    function foldAr(s) {
      var out = '', map = [];
      for (var i = 0; i < s.length; i++) {
        var ch = s.charAt(i);
        if (AR_MARK.test(ch)) continue;
        var c = ch.toLowerCase();
        if (c === '\u0671' || c === '\u0622' || c === '\u0623' || c === '\u0625') c = '\u0627';
        else if (c === '\u0649') c = '\u064A';
        else if (c === '\u0629') c = '\u0647';
        out += c; map.push(i);
      }
      map.push(s.length);
      return { s: out, map: map };
    }
    function findMatches(q) {
      clearMarks();
      if (!q || q.length < 1) { findStatus.textContent = ''; return; }
      var needle = foldAr(q).s;
      if (!needle) { findStatus.textContent = 'لا توجد نتائج في الصفحة الحالية'; return; }
      var walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          var p = n.parentNode;
          if (!p || /^(SCRIPT|STYLE|MARK)$/.test(p.nodeName)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(function (node) {
        var f = foldAr(node.nodeValue);
        var idx = f.s.indexOf(needle);
        if (idx < 0) return;
        var frag = document.createDocumentFragment(), last = 0;
        while (idx >= 0) {
          var a = f.map[idx], b = f.map[idx + needle.length];
          frag.appendChild(document.createTextNode(node.nodeValue.slice(last, a)));
          var m = el('mark', { class: 'br-hit' }, node.nodeValue.slice(a, b));
          frag.appendChild(m); marks.push(m);
          last = b;
          idx = f.s.indexOf(needle, idx + needle.length);
        }
        frag.appendChild(document.createTextNode(node.nodeValue.slice(last)));
        node.parentNode.replaceChild(frag, node);
      });
      if (!marks.length) { findStatus.textContent = 'لا توجد نتائج في الصفحة الحالية'; return; }
      cur = 0; focusMatch(0);
    }
    function focusMatch(i) {
      if (!marks.length) return;
      marks.forEach(function (m, j) { if (j === i) m.setAttribute('data-cur', '1'); else m.removeAttribute('data-cur'); });
      var m = marks[i];
      var top = m.getBoundingClientRect().top - scroll.getBoundingClientRect().top + scroll.scrollTop - 80;
      scroll.scrollTo ? scroll.scrollTo({ top: Math.max(0, top), behavior: 'auto' }) : (scroll.scrollTop = Math.max(0, top));
      findStatus.textContent = (i + 1) + ' من ' + marks.length;
    }
    function openFind() {
      savedScroll = scroll.scrollTop;
      findBar.hidden = false; findInput.focus(); findInput.select();
      document.addEventListener('keydown', findKeys, true);
    }
    function closeFind() {
      findBar.hidden = true; clearMarks(); findStatus.textContent = ''; findInput.value = '';
      document.removeEventListener('keydown', findKeys, true);
      scroll.scrollTop = savedScroll;
    }
    function findKeys(e) {
      if (e.key === 'Escape') { e.preventDefault(); closeFind(); moreBtn.focus(); }
      else if (e.key === 'Enter') { e.preventDefault(); e.shiftKey ? stepMatch(-1) : stepMatch(1); }
    }
    function stepMatch(d) {
      if (!marks.length) return;
      cur = (cur + d + marks.length) % marks.length;
      focusMatch(cur);
    }
    findInput.addEventListener('input', function () { findMatches(findInput.value.trim()); });
    findPrev.addEventListener('click', function () { stepMatch(-1); });
    findNext.addEventListener('click', function () { stepMatch(1); });
    findClear.addEventListener('click', function () { findInput.value = ''; findMatches(''); findInput.focus(); });
    findClose.addEventListener('click', closeFind);

    /* ---------- page turn gestures ---------- */
    function turnable(t) {
      if (!t || !t.closest) return false;
      if (t.closest('input, textarea, select, button, a, [contenteditable=""], [contenteditable="true"], .br-sheet, .br-find')) return false;
      var e = t;
      while (e && e !== scroll) {
        if (e.scrollWidth > e.clientWidth + 4 && getComputedStyle(e).overflowX !== 'visible') return false;
        e = e.parentElement;
      }
      return true;
    }
    var tStart = null;
    scroll.addEventListener('touchstart', function (e) {
      if (e.touches.length > 1) { tStart = null; return; }
      if (window.getSelection && String(window.getSelection()) !== '') { tStart = null; return; }
      if (!turnable(e.target)) { tStart = null; return; }
      tStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
    }, { passive: true });
    scroll.addEventListener('touchend', function (e) {
      if (!tStart) return;
      var t = e.changedTouches[0], dx = t.clientX - tStart.x, dy = t.clientY - tStart.y;
      var dt = Date.now() - tStart.t; tStart = null;
      if (dt > 900 || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
      if (window.getSelection && String(window.getSelection()) !== '') return;
      if (dx < 0) api.go('next'); else api.go('prev');
    }, { passive: true });

    /* ---------- reserved tools height ---------- */
    function measureLift() {
      var t = tools.getBoundingClientRect();
      var lift = Math.max(0, Math.round(window.innerHeight - t.top + 12));
      document.documentElement.style.setProperty('--up-toast-lift', lift + 'px');
      /* التوست بيترسم من update-pill.js وبعض التطبيقات عندها قواعد bottom أعلى تخصيص
         (gold.css · skin-v2.css)، فبنثبّت المسافة بأنماط مضمّنة !important على العنصر نفسه. */
      var toast = document.getElementById('up-toast');
      if (toast) toast.style.setProperty('bottom', 'calc(14px + ' + lift + 'px + env(safe-area-inset-bottom, 0px))', 'important');
    }
    function reserve() {
      if (window.matchMedia('(min-width: 900px)').matches) indexPanel.hidden = false;
      var tr = tools.getBoundingClientRect();
      var h = Math.ceil(tr.height) || 56;
      scroll.style.paddingBottom = 'calc(' + h + 'px + var(--br-safe) + 24px)';
      /* قاعدة عامة: أي توست ثابت يقعد فوق صف الأدوات بمسافة ≥١٢px — بنقيس من موضع الصف
         نفسه (مش من تحت الشاشة) لأن الصف في الشاشة الواسعة مش ملزوق في القاع. */
      measureLift();
    }
    if (window.ResizeObserver) new ResizeObserver(reserve).observe(tools);
    requestAnimationFrame(function () { hideChrome(); measureLift(); });
    setTimeout(hideChrome, 250);
    setTimeout(hideChrome, 1200);
    if (window.MutationObserver) {
      new MutationObserver(function () { measureLift(); })
        .observe(document.body, { childList: true, subtree: false });
    }
    setTimeout(measureLift, 250);
    setTimeout(measureLift, 1200);
    window.addEventListener('resize', function () { reserve(); measureLift(); });
    /* ٢٦ ديسمبر ٢٠٢٦ — measureLift بتعمل getBoundingClientRect (قراءة layout) على كل حدث
       سكرول، مرتين (window + حاوية القارئ). بنجمّعها في rAF واحد: مرة كل فريم بدل كل حدث.
       نفس القيمة النهائية بالظبط — تغيير توقيت التنفيذ بس، مفيش أي تغيير بصري. */
    var liftRaf = 0;
    function liftSoon() {
      if (liftRaf) return;
      liftRaf = requestAnimationFrame(function () { liftRaf = 0; measureLift(); });
    }
    window.addEventListener('scroll', liftSoon, { passive: true });
    scroll.addEventListener('scroll', liftSoon, { passive: true });
    window.addEventListener('orientationchange', function () { setTimeout(reserve, 150); });

    /* ---------- public api ---------- */
    var api = {
      state: { font: st.font, spacing: st.spacing, theme: st.theme, reading: false, title: txt(opts.title) },
      root: root,
      shell: shell,
      scroll: scroll,
      article: article,
      setArticle: function (node) {
        article.innerHTML = '';
        if (node) article.appendChild(node);
        api.refreshAnchorTargets();
      },
      update: function (next) {
        next = next || {};
        if (next.title != null) { titleEl.textContent = txt(next.title); titleEl.setAttribute('title', txt(next.title)); api.state.title = txt(next.title); }
        if (next.back) { backA.href = next.back.href || backA.href; backA.setAttribute('aria-label', next.back.label || 'رجوع'); }
        if (next.section) { secEl.textContent = txt(next.section.title); secEl.hidden = !next.section.title; }
        if (next.position) {
          var p = next.position;
          countEl.textContent = p.label != null ? txt(p.label) : (p.total ? (p.index + 1) + ' من ' + p.total : '');
          countEl.hidden = !countEl.textContent;
        }
        if (next.index) {
          if (next.index.href) { idxLink.href = next.index.href; idxBtn.href = next.index.href; }
          if (next.index.items) renderIndex(next.index);
        }
        if (next.prev !== undefined) setBound(prevBtn, next.prev);
        if (next.next !== undefined) setBound(nextBtn, next.next);
        if (next.actions) { opts.actions = next.actions; }
        measureLift();
        return api;
      },
      go: function (dir) {
        if (dir === 'prev' && prevBtn.disabled) return;
        if (dir === 'next' && nextBtn.disabled) return;
        var cb = dir === 'prev' ? opts.onPrev : opts.onNext;
        var href = dir === 'prev' ? (prevBtn.dataset.href || null) : (nextBtn.dataset.href || null);
        if (typeof cb === 'function') cb();
        else if (href) location.href = href;
      },
      openSettings: openSheet,
      closeSettings: closeSheet,
      setReading: setReading,
      openFind: openFind,
      refreshAnchorTargets: function () {
        var n = 0;
        article.querySelectorAll('p, li, h2, h3').forEach(function (x) {
          if (!x.hasAttribute('data-anchor')) x.setAttribute('data-anchor', 'p' + (n++));
        });
      },
      destroy: function () {
        if (api.releaseScroll) api.releaseScroll();
        root.innerHTML = '';
        unlockScroll();
        hiddenChrome.forEach(function (p) { p[0].style.display = p[1]; });
        document.documentElement.style.removeProperty('--up-toast-lift');
      }
    };

    function setBound(btn, b) {
      b = b || {};
      btn.disabled = !!b.disabled;
      if (b.href) btn.dataset.href = b.href; else delete btn.dataset.href;
      if (b.label) btn.setAttribute('aria-label', b.label);
      if (b.disabled) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
    }
    indexPanel.addEventListener('click', function (e) {
      if (e.target.closest('[data-idx-close]')) { indexPanel.hidden = true; idxBtn.focus(); }
      else if (e.target.closest('a') && window.matchMedia('(max-width: 899px)').matches) indexPanel.hidden = true;
    });
    prevBtn.addEventListener('click', function () { api.go('prev'); });
    nextBtn.addEventListener('click', function () { api.go('next'); });
    idxBtn.addEventListener('click', function (e) {
      if (window.matchMedia('(max-width: 899px)').matches) { e.preventDefault(); indexPanel.hidden = !indexPanel.hidden; }
      if (opts.onIndex) { opts.onIndex(); }
    });

    function renderIndex(ix) {
      var rows = '', group = null, inOl = false;
      (ix.items || []).forEach(function (it) {
        if (it.group && it.group !== group) {
          if (inOl) { rows += '</ol>'; inOl = false; }
          rows += '<p class="br-igroup">' + txt(it.group) + '</p>';
          group = it.group;
        }
        if (!inOl) { rows += '<ol>'; inOl = true; }
        rows += '<li><a href="' + txt(it.href || '#') + '"' + (it.current ? ' aria-current="true"' : '') + '>' + txt(it.title) + '</a></li>';
      });
      if (inOl) rows += '</ol>';
      indexPanel.innerHTML = '<div class="br-row" style="justify-content:space-between"><strong>' +
        txt(ix.title || 'الفهرس') + '</strong>' +
        '<button class="br-chip" type="button" data-idx-close>إغلاق</button></div>' + rows;
      if (window.matchMedia('(min-width: 900px)').matches) indexPanel.hidden = false;
      var cur = indexPanel.querySelector('[aria-current="true"]');
      if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' });
      return;
      indexPanel.innerHTML = '<ol>' + (ix.items || []).map(function (it) {
        return '<li><a href="' + txt(it.href || '#') + '"' + (it.current ? ' aria-current="true"' : '') + '>' + txt(it.title) + '</a></li>';
      }).join('') + '</ol>';
    }

    /* أدوات عايمة على حرف الشاشة (زرار التكبير في v7) بتتشال في صفحات القراءة. */
    var hiddenChrome = [];
    function hideChrome() {
      ['#v7z', '#v7fp', '#v7fm', '.top-btn', '.v7zin'].forEach(function (sel) {
        var n = document.querySelector(sel);
        if (!n || n.__brHidden) return;
        n.__brHidden = 1;
        hiddenChrome.push([n, n.style.display]);
        n.style.setProperty('display', 'none', 'important');
      });
    }
    hideChrome();
    /* اختياري: لو التطبيق بيحرّك الصفحة بـwindow.scrollTo، بنحوّله لمنطقة تمرير القارئ
       عشان يفضل مالك تمرير واحد. */
    if (opts.captureScroll) {
      var _wst = window.scrollTo.bind(window);
      window.scrollTo = function (a, b) {
        var y = (a && typeof a === 'object') ? a.top : a;
        if (typeof y === 'number') scroll.scrollTop = y;
      };
      api.releaseScroll = function () { window.scrollTo = _wst; };
    }
    paint();
    api.update(opts);
    reserve();
    api.refreshAnchorTargets();
    if (opts.article) api.setArticle(opts.article);
    if (opts.persist) {
      scroll.addEventListener('scroll', throttle(function () {
        var a = passageAnchor();
        opts.persist({ anchor: a ? a.getAttribute('data-anchor') : null, scrollTop: scroll.scrollTop });
      }, 400), { passive: true });
    }
    function throttle(fn, ms) { var t = 0; return function () { var n = Date.now(); if (n - t > ms) { t = n; fn(); } }; }

    return api;
  }

  window.BAReader = { mount: mount, STEPS: STEPS, SPACING: SPACING, version: '1.0.0' };
})();
