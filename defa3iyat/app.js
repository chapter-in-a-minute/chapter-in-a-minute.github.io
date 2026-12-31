/* الدفاعيات — تطبيق شبهات وردود على بناء البصخة */
(function () {
  'use strict';
  var VIEW = document.getElementById('view');
  var CHAP = 'https://chapter-in-a-minute.github.io/chapter/#/b/';
  var K_SET = 'dfa.settings', K_MARK = 'dfa.marks';
  var AXES = null, BOOKS = null, AX = {}, BKC = {}, BKN = {}, SEARCH = null, VERSES = null, ADD = null;
  /* طبقة الإضافات: ملف واحد بيتحمّل مع التطبيق، وبيتدمج في المحاور والأسفار والفهرس.
     كل بند فيها معلَّم «جديد» عشان يبان مختلف عن نص المستخدم. */
  function loadAdd() {
    if (ADD) return Promise.resolve(ADD);
    return getJSON('data/add1.json').then(function (j) { ADD = j; return j; })
      .catch(function () { ADD = { items: {}, chapters: {}, axes: {}, verses: {}, search: [], counts: {} }; return ADD; });
  }
  var OPEN_AXIS = null, OPEN_BOOK = null;

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* ٢٤ ديسمبر ٢٠٢٦ (بريف المرحلة ٢: «عزل المراجع الرقمية بـbdi، والحفاظ على ترتيب الترقيم»):
     في نص عربي فيه «3:25» الأقواس والنقط كانوا بيتقلبوا لآخر السطر («) 25 : 3 .»).
     بنغلّف الأرقام في bdi — النص نفسه ما بيتغيّرش حرف واحد. */
  function bdi(html) {
    var s2 = String(html);
    /* الأول: القوس اللي جواه مرجع رقمي كامل — بيتعزل كوحدة واحدة عشان القوس ما يتفصلش عن الرقم */
    s2 = s2.replace(/\(([^()]*\d[^()]*)\)/g, '<bdi>($1)</bdi>');
    /* وبعدين أي أرقام لسه بره القوس */
    return s2.replace(/(\d+(?:\s*[:：\-–]\s*\d+)?)/g, '<bdi>$1</bdi>');
  }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  /* ٢٤ ديسمبر ٢٠٢٦ (M6/٤): كل لينك بيفتح في تاب جديد بيبان موسوم بكلمة وعلامة */
  var DF_EXT = '<span class="df-ext" aria-hidden="true">↗</span>';
  /* ---------- ٢٤ ديسمبر ٢٠٢٦ (D-03): الرجوع بيرجّع للمكان اللي المستخدم جه منه ----------
     بنسجّل «أصل» البند (المحور أو نتيجة البحث) في مدخل التاريخ نفسه،
     فزر الواجهة وزر المتصفح بيعملوا نفس الحاجة: history.back(). */
  var DF_ORIGIN = null, AX_Y = 0;
  /* ٢٥ ديسمبر ٢٠٢٦ — أول رسم بيستنى أعداد data/add1.json قبل ما يرسم،
     فمفيش رسم تاني بعد كده (كان سبب أكبر إزاحة CLS في التطبيق). */
  var CU_FIRST_PAINT = true;
  function histMerge(obj) {
    try {
      var base = {}, st = history.state;
      if (st && typeof st === 'object') { for (var k in st) if (Object.prototype.hasOwnProperty.call(st, k)) base[k] = st[k]; }
      for (var j in obj) if (Object.prototype.hasOwnProperty.call(obj, j)) base[j] = obj[j];
      history.replaceState(base, '', location.hash || '#/');
    } catch (e) { }
  }
  function curState() { try { return (history.state && typeof history.state === 'object') ? history.state : {}; } catch (e) { return {}; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function settings() { return load(K_SET, { night: false, fs: 100 }); }
  window.__bawApply = function(k,v){ var s=settings(); s.fs=Math.max(50,Math.min(200,Math.round(v/1.4))); setSettings(s); zvalSync(s.fs); };
  function applySettings() {
    var s = settings();
    /* ١٧ ديسمبر ٢٠٢٦: لو ما فيش اختيار متخزّن، نقرا إعداد النظام */
    try{if(JSON.parse(localStorage.getItem('dfa.settings')||'{}').night==null) s.night=!!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches);}catch(e){}
    document.documentElement.setAttribute('data-theme', s.night ? 'night' : 'day');
    document.documentElement.style.setProperty('--fs', s.fs + '%');
    /* ٢٠ ديسمبر ٢٠٢٦: --fs نسبة مئوية، فـcalc(... * var(--fs)/100) كانت لاغية والنص ما بيتكبّرش.
       --fsn رقم مجرّد عشان أي font-size يقدر يتحرك مع التكبير. */
    document.documentElement.style.setProperty('--fsn', String(s.fs || 100));
    try { var _p=(s.fs||100)+'%'; document.querySelectorAll('.zval').forEach(function(e){ if(e.textContent!==_p) e.textContent=_p; }); } catch(e){}
  }
  function setSettings(s) { save(K_SET, s); applySettings(); }
  /* لافتة النسبة: تتحدّث في نفس الضغطة، مش مستنية إعادة رسم */
  function zvalSync(fs) { var p=(fs||100)+'%'; document.querySelectorAll('.zval').forEach(function(e){ if(e.textContent!==p) e.textContent=p; }); }
  function marks() { return load(K_MARK, {}); }
  function isMarked(id) { return !!marks()[id]; }
  function toggleMark(id) { var m = marks(); if (m[id]) delete m[id]; else m[id] = 1; save(K_MARK, m); }

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  /* ٢١/١٢/٢٠٢٦ (أداء، أمر أبونا): add1.json (١٩٢ ك) مكانش لازم يوقف الرسم الأول.
     الرسم بيتم فورًا بأعداد محفوظة من آخر فتح (dfa.counts)، والملف بيتحمّل بعده
     والأرقام بتتحدّث. لو مفيش أعداد محفوظة، الباب بيتعرض بلا رقم خالص —
     مش صفر ومش «قيد الكتابة»، عشان ما يبانش رقم غلط ولو للحظة. */
  var K_CNT = 'dfa.counts';
  function cachedCounts() {
    try { var v = JSON.parse(localStorage.getItem(K_CNT) || 'null'); return (v && v.axes) ? v : null; } catch (e) { return null; }
  }
  var CNT = cachedCounts(), ADD_P = null, COUNTS_KNOWN = !!CNT;
  function mergeCounts(c) {
    if (!c) return;
    CNT = c; COUNTS_KNOWN = true;
    (AXES || []).forEach(function (a) {
      var x = (c.axes && c.axes[String(a.id)]) || 0;
      a.n = (a.n0 || 0) + x;
    });
  }
  function loadCore() {
    if (AXES) return Promise.resolve();
    return Promise.all([getJSON('data/axes.json'), getJSON('data/books.json')]).then(function (r) {
      AXES = r[0].axes;
      BOOKS = r[1];
      BOOKS.forEach(function (b) { BKC[b.id] = b; BKN[b.name] = b.id; });
      AXES.forEach(function (a) { AX[a.id] = a; a.n0 = a.n || 0; });
      mergeCounts(CNT);
    }).then(function () { backgroundAdd(); });
  }
  function backgroundAdd() {
    if (ADD) return Promise.resolve(ADD);
    if (ADD_P) return ADD_P;
    ADD_P = getJSON('data/add1.json').then(function (j) {
      ADD = j;
      var cnt = { axes: {}, chapter_total: j.chapter_total || null };
      (AXES || []).forEach(function (a) {
        var x = (j.counts && j.counts[String(a.id)]) || 0;
        cnt.axes[String(a.id)] = x;
        a.n = (a.n0 || 0) + x;
      });
      try { localStorage.setItem(K_CNT, JSON.stringify(cnt)); } catch (e) { }
      CNT = cnt; COUNTS_KNOWN = true;
      /* إعادة رسم الشاشة اللي فيها أرقام — الأعداد الحقيقية بتحل مكان المحفوظة.
         ٢٥ ديسمبر ٢٠٢٦: أول رسم مستني الأعداد دي أصلًا (route بيعمل await لـbackgroundAdd)،
         فإعادة الرسم هنا بتعمل إزاحة مزدوجة — بنسيبها لبعد أول رسم بس. */
      try {
        if (CU_FIRST_PAINT) return j;
        if (typeof route === 'function') {
          var y = window.scrollY || 0;
          route();
          window.scrollTo(0, y);   /* ما نزحلقش الصفحة من تحت إيد القارئ */
        }
      } catch (e) { }
      return j;
    }).catch(function () {
      ADD = { items: {}, chapters: {}, axes: {}, verses: {}, search: [], counts: {} };
      return ADD;
    });
    return ADD_P;
  }
  function axisData(id) {
    if (AX[id]._items) return Promise.resolve(AX[id]._items);
    return Promise.all([getJSON('data/axis/' + id + '.json'), loadAdd()]).then(function (r) {
      var items = (r[0].items || []).slice();
      (r[1].axes[String(id)] || []).forEach(function (x) { items.push(x); });
      AX[id]._items = items;
      return items;
    });
  }
  function bookData(bid) {
    if (BKC[bid]._items) return Promise.resolve(BKC[bid]);
    return Promise.all([getJSON('data/b/' + bid + '.json'), loadAdd()]).then(function (r) {
      var j = r[0], extra = r[1];
      var addItems = (extra.items || {})[bid] || {};
      Object.keys(addItems).forEach(function (k) { j.items[k] = addItems[k]; });
      var addCh = (extra.chapters || {})[bid] || {};
      Object.keys(addCh).forEach(function (cn) {
        var hit = (j.chapters || []).filter(function (c) { return String(c.n) === String(cn); })[0];
        if (hit) { addCh[cn].forEach(function (i) { if (hit.items.indexOf(i) < 0) hit.items.push(i); }); }
        else { j.chapters = j.chapters || []; j.chapters.push({ n: String(cn), items: addCh[cn].slice() }); }
      });
      BKC[bid]._items = j.items; BKC[bid]._chapters = j.chapters;
      return BKC[bid];
    });
  }

  /* ---------- chrome ---------- */
  var I_SUN = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg>';
  var I_MOON = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/></svg>';
  var I_BACK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  var I_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 21 21"/></svg>';
  var I_BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5.5C10.4 4.3 8.3 3.8 5 3.9v14.3c3.3-.1 5.4.4 7 1.6 1.6-1.2 3.7-1.7 7-1.6V3.9c-3.3-.1-5.4.4-7 1.6Z"/><path d="M12 5.5v14.3"/></svg>';
  var I_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4"/><circle cx="12" cy="8" r=".9" fill="currentColor" stroke="none"/></svg>';

  function curtain(sub) {
    var s = settings();
    return '<div class="df-toprow bargrid">' +
      '<span class="bargrid-whl" id="bawWheelRow" role="group" aria-label="ضبط الكتابة">' + (window.BAWWhl ? BAWWhl.html('fs', Math.round((s.fs || 100) * 1.4)) : '') + '</span>' +
      '<a class="df-bk" href="/" aria-label="رجوع إلى بيت أبويا">رجوع' + I_BACK + '</a>' +
      '<img class="df-flaticon" src="icons/icon-192-flat.png" alt="" width="26" height="26">' +
      '<span class="df-cur">الدفاعيات</span>' +
      '<div class="df-tools">' +
      
      '<button class="tbtn df-tb" type="button" data-act="night" aria-label="تغيير الوضع">' + (document.documentElement.getAttribute('data-theme')==='night' ? I_SUN : I_MOON) + '</button>' +
      '</div></div>' +
      '<header class="top df-top">' +
      '<h1>الدفاعيات</h1>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') +
      '</header>';
  }
  function appbar(title, sub, backHref, extra, h1) {
    /* ٢٤ ديسمبر ٢٠٢٦ (فحص العناوين): عنوان البند كان <b> فالصفحة كانت بلا h1 خالص.
       لما h1 تتطلب، بنكتب <h1> بنفس الكلاس والمقاس — النص والمنظر زي ما هما. */
    var tt = h1 ? ('<h1>' + esc(title) + '</h1>') : ('<b>' + esc(title) + '</b>');
    return '<div class="appbar df-bar">' +
      '<a class="bk" href="' + (backHref || '#/') + '" aria-label="رجوع">›</a>' +
      '<div class="tt">' + tt + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>' +
      (extra || '') +
      '</div>';
  }
  function toolsRow() {
    var s = settings();
    return '<div class="df-tools df-tools-in">' +
      
      '<button class="tbtn df-tb" type="button" data-act="night" aria-label="تغيير الوضع">' + (document.documentElement.getAttribute('data-theme')==='night' ? I_SUN : I_MOON) + '</button>' +
      '</div>';
  }

  /* ---------- home ---------- */
  function homeView() {
    var h = curtain('شبهات وردود على اعتراضات الإيمان المسيحي والكتاب المقدس');
    /* ٢٢ ديسمبر ٢٠٢٦: نستخدم n0 (عدد بنود المحور وقت التحميل من axes.json) مش a.n،
       لأن a.n بيتزوّد بعد كده بمداخل تانية فكان بيعطي ٨٠٩ بدل ٧٣٠. */
    var axn = AXES ? AXES.reduce(function (n, a) { return n + (a.n0 != null ? a.n0 : (a.n || 0)); }, 0) : 0;
    var ctn = (ADD && ADD.chapter_total) ? ADD.chapter_total : 4692;
    /* ٢٢ ديسمبر ٢٠٢٦: الرقم بقى محسوب من البيانات وقت الرسم (كان 1315/5015 مكتوبين بالإيد ومش مطابقين).
       axn = مجموع بنود المحاور من data/axis/*.json · ctn = مداخل add1.json المرتبطة بالإصحاحات. */
    /* ٢٩ ديسمبر ٢٠٢٦ (أبونا): السطر بيتقسم على «·» بنصّين ما يتقطعوش، عشان ما يدخلش تحت دايرة «...» العائمة */
    var lead = (axn || ctn) ? '<p class="df-lead"><span class="df-lead-a">' + axn + ' بندًا في المحاور</span><span class="df-lead-dot"> · </span><span class="df-lead-b">' + ctn + ' مدخل مرتبط بالإصحاحات</span></p>' : '';
    var last = null;
    try { last = JSON.parse(localStorage.getItem('dfa.last') || 'null'); } catch (e) { }
    if (last && last.id && BKC[last.b]) {
      h += '<a class="df-last" href="#/i/' + esc(last.b) + '/' + esc(last.id) + '">' +
        '<span class="df-last-k">متابعة القراءة</span>' +
        '<span class="df-last-t">' + esc(last.t || '') + '</span>' +
        '<span class="df-last-m">' + esc(last.bn || '') + '</span></a>';
    }
    /* ٢٩ ديسمبر ٢٠٢٦ (طلب أبونا — لقطة صفحة البداية):
       «بحث في الشبهات» بقى شريط عرضي بعرض الصفحة،
       و«الآيات بحسب الأسفار» اتشال من هنا لأنه مكرر في كروت المحاور تحت (المسار #/v شغال زي ما هو)،
       و«عن التطبيق» بقى كبسولة بنهايات بيضاوية في آخر الصفحة في الوسط. */
    h += '<div class="df-quick df-quick-solo">' +
      '<button class="df-qb df-qb-strip" type="button" data-go="#/s"><span class="df-qi">' + I_SEARCH + '</span><span>بحث في الشبهات</span></button>' +
      '</div>';
    h += '<div class="df-axes" id="dfaxes">';
    AXES.forEach(function (a) {
      var badge = !COUNTS_KNOWN ? ''
        : (a.n > 0 ? '<span class="df-axn">' + a.n + '</span>'
          : '<span class="df-axn df-axn-soon">قيد الكتابة</span>');
      h += '<button class="df-ax' + (OPEN_AXIS === a.id ? ' on' : '') + '" type="button" data-axis="' + a.id + '">' +
        badge +
        '<span class="df-axt">' + esc(a.title) + '</span></button>';
    });
    h += '<button class="df-ax df-ax-v" type="button" data-verse="1">' +
      '<span class="df-axn">' + BOOKS.length + ' سفر</span><span class="df-axt">الآيات بحسب الأسفار</span></button>';
    /* ٢٠ ديسمبر ٢٠٢٦ (قرار أبونا): قسم منفصل «آر سي سبرول» */
    h += '<button class="df-ax df-ax-sp" type="button" data-sproul="1">' +
      '<span class="df-axn">33</span><span class="df-axt">آر سي سبرول</span></button>';
    /* ٢١ ديسمبر ٢٠٢٦: قسم «العقيدة» — ٥٨٥ بندًا في ١٥ بابًا (منقولة من تاب العقيدة) */
    h += '<button class="df-ax df-ax-aq" type="button" data-aq="1">' +
      '<span class="df-axn">585</span><span class="df-axt">العقيدة · ١٥ بابًا</span></button>';
    /* ٣١ ديسمبر ٢٠٢٦ (قرار أبونا): قسم رابع «بدع وهرطقات» — مداخل الموسوعة القديمة بمحتواها كما هو */
    h += '<button class="df-ax df-ax-bd" type="button" data-bd="1">' +
      '<span class="df-axn">165</span><span class="df-axt">بدع وهرطقات</span></button>';
    h += '</div>';
    /* ٢٤ ديسمبر ٢٠٢٦ (M6): البحث والتصفّح فوق، والأعداد بقت بيانات ثانوية تحتهما */
    h += lead;
    h += '<div id="dfpanel" class="df-panel"' + (OPEN_AXIS ? '' : ' hidden') + '></div>';
    /* ٢٩ ديسمبر ٢٠٢٦ (طلب أبونا): «عن التطبيق» كبسولة في آخر الصفحة، متوسّطة أفقيًا */
    h += '<div class="df-about">' +
      '<button class="df-qb df-qb-pill" type="button" data-go="#/about"><span class="df-qi">' + I_INFO + '</span><span>عن التطبيق</span></button>' +
      '</div>';
    h += '<div class="df-foot">تحت إشراف <span class="credit-name">القس تاوضروس ويصا</span></div>';
    VIEW.innerHTML = h;
    bindChrome();
    var axesEl = document.getElementById('dfaxes');
    axesEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-axis]');
      if (b) {
        var id = +b.getAttribute('data-axis');
        /* المحور بقى له مدخل في التاريخ، عشان رجوع المتصفح من المحور يرجّع للرئيسية */
        if (OPEN_AXIS === id) { location.hash = '#/'; return; }
        OPEN_BOOK = null;
        AX_Y = Math.round(window.scrollY || 0);
        location.hash = '#/a/' + id;
        histMerge({ dfaAxis: { y: AX_Y } });
        return;
      }
      var sp = e.target.closest('[data-sproul]');
      if (sp) { location.hash = '#/sproul'; return; }
      var aq = e.target.closest('[data-aq]');
      if (aq) { location.hash = '#/aq'; return; }
      var bd = e.target.closest('[data-bd]');
      if (bd) { location.hash = '#/bd'; return; }
      var v = e.target.closest('[data-verse]');
      if (v) location.hash = '#/v';
    });
    if (OPEN_AXIS) openAxisPanel();
  }

  function openAxisPanel() {
    var panel = document.getElementById('dfpanel');
    if (!panel) return;
    panel.hidden = false;
    panel.innerHTML = '<div class="df-load">جارٍ التحميل…</div>';
    axisData(OPEN_AXIS).then(function (items) {
      if (!items.length) {
        panel.innerHTML = '<div class="df-box">بنود هذا المحور قيد الكتابة. البنود التفسيرية الموجودة في الإصحاحات موصولة من مدخل «آيات».</div>';
        return;
      }
      var ax = AX[OPEN_AXIS] || {};
      var h = '<div class="df-panel-back"><button class="df-axback" type="button" data-axhome="1" aria-label="رجوع إلى الرئيسية">› رجوع</button></div>' +
        '<div class="df-panel-h"><span>' + esc(ax.title || '') + '</span> · <span>' + items.length + ' بندًا</span></div>';
      if (items.some(function (it) { return it.new; })) h += '<div class="df-newline">★ البنود المعلَّمة «جديد» أُضيفت في آخر مراجعات التطبيق</div>';
      h += '<div class="df-btn-grid">';
      items.forEach(function (it) {
        h += '<a class="df-bbtn" href="#/i/' + it.b + '/' + it.id + '">' +
          '<span class="df-bbtn-t">' + esc(it.t) + (it.new ? '<span class="df-new">جديد</span>' : '') + '</span>' +
          '<span class="df-bbtn-m">' + esc(it.bn) + (it.c ? ' · الإصحاح ' + it.c : '') + '</span></a>';
      });
      h += '</div>';
      panel.innerHTML = h;
      /* ٢١ ديسمبر ٢٠٢٦: نتذكّر المحور اللي اتفتح منه البند، عشان زر «التالي في المحور» */
      panel.onclick = function (e) {
        if (e.target.closest && e.target.closest('a.df-bbtn')) {
          try { sessionStorage.setItem('dfa.ax', String(OPEN_AXIS)); } catch (err) { }
          /* أصل البند = المحور ده، وبموضعه الحالي */
          DF_ORIGIN = { route: '#/a/' + OPEN_AXIS, y: Math.round(window.scrollY || 0), label: (AX[OPEN_AXIS] || {}).title || 'المحور' };
        }
      };
      var ab = panel.querySelector('[data-axhome]');
      if (ab) ab.onclick = function () {
        /* الرجوع من المحور للرئيسية — نفس سلوك زر المتصفح */
        if (curState().dfaAxis && history.length > 1) history.back();
        else location.hash = '#/';
      };
    }).catch(function () {
      panel.innerHTML = '<div class="df-box">تعذّر تحميل البنود. تأكد من الاتصال في أول فتح.</div>';
    });
  }

  /* ---------- item ---------- */
  /* ٢١ ديسمبر ٢٠٢٦ — «الملف المفهرس» (اختيار أبونا ٢١ ديسمبر ٢٠٢٦):
     فهرس البند في الأول، وعناوين أقسام مرقّمة ٢١px، وفاصل نبيتي رفيع بين نقاط الرد،
     وزر «التالي في المحور» في الآخر. المحتوى ونصوصه زي ما هي — عرض بس. */
  function arCount(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    return n + ' ' + (n >= 3 && n <= 10 ? few : many);
  }
  function dfSech(n, title, note) {
    return '<div class="df-sech"><span class="df-secn">' + n + '</span><h2 class="df-sect">' + esc(title) + '</h2>' +
      (note ? '<em class="df-secm">' + esc(note) + '</em>' : '') + '</div>';
  }
  /* خريطة «البند ← محوره» للتنقّل: من سياق المحور اللي جيت منه، وإلا خريطة محفوظة، وإلا بتُبنى مرة واحدة */
  var AXI = null;
  function axIndex() {
    if (AXI) return Promise.resolve(AXI);
    var saved = load('dfa.axidx', null);
    if (saved) { AXI = saved; return Promise.resolve(AXI); }
    var ids = (AXES || []).map(function (a) { return a.id; });
    return Promise.all(ids.map(function (aid) {
      return axisData(aid).catch(function () { return []; });
    })).then(function (lists) {
      var map = {};
      lists.forEach(function (items, k) {
        (items || []).forEach(function (x, i) { if (x && x.id && !map[x.id]) map[x.id] = [ids[k], i]; });
      });
      AXI = map; save('dfa.axidx', map); return map;
    });
  }
  function nextInAxis(id, cb) {
    function find(items) {
      var i = -1;
      (items || []).forEach(function (x, k) { if (x.id === id) i = k; });
      return i;
    }
    var hint = null;
    try { hint = sessionStorage.getItem('dfa.ax'); } catch (e) { }
    var fromHint = hint ? axisData(+hint).then(function (items) {
      var i = find(items);
      if (i < 0) return undefined; /* المحور مش بتاع البند — نجيب الخريطة */
      return items[i + 1] || null;
    }).catch(function () { return undefined; }) : Promise.resolve(undefined);
    fromHint.then(function (res) {
      if (res !== undefined) { cb(res); return; }
      axIndex().then(function (map) {
        var e = map[id];
        if (!e) { cb(null); return; }
        axisData(e[0]).then(function (items) {
          var i = find(items);
          cb(i >= 0 && items[i + 1] ? items[i + 1] : null);
        }).catch(function () { cb(null); });
      }).catch(function () { cb(null); });
    });
  }
  function itemView(bid, id) {
    VIEW.innerHTML = appbar('البند', '', '#/', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    bookData(bid).then(function (b) {
      var it = b._items[id];
      if (!it) throw new Error('missing');
      try { localStorage.setItem('dfa.last', JSON.stringify({ b: bid, id: id, t: it.title, bn: b.name })); } catch (e) { }
      var ref = b.name + (String(it.chapter) === '0' ? ' · مقدمة السفر' : (it.chapter ? ' · الإصحاح ' + it.chapter : ''));
      var org = DF_ORIGIN;
      if (!org) {
        try { org = JSON.parse(sessionStorage.getItem('dfa.from') || 'null'); } catch (e) { org = null; }
        if (org && org.item && org.item !== location.hash) org = null;
      }
      var h = appbar(it.title, ref, (org && org.route) ? org.route : '#/', '<button class="tbtn df-tb df-mk' + (isMarked(id) ? ' on' : '') + '" type="button" data-mark="' + esc(id) + '" aria-label="علامة">★</button>', true);
      h += '<article class="df-art">';
      if (it.new) h += '<div class="df-newline">★ بند جديد — أُضيف في مراجعة ' + esc(it.added || '17 ديسمبر 2026') + '</div>';

      var fathers = it.fathers || [], srcs = it.srcs || [], refs = it.refs || [];
      var srcQuotes = (it.source && it.source.quotes) || [];
      var secs = [];
      if (it.objection) secs.push({ k: 'obj', t: 'الشبهة', n: 1, note: it.who ? 'مَن يثيرها: ' + it.who : '' });
      if ((it.reply || []).length) secs.push({ k: 'reply', t: 'الرد', n: it.reply.length, note: arCount(it.reply.length, 'نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة') });
      if ((it.verses || []).length) secs.push({ k: 'verses', t: 'الآيات', n: it.verses.length, note: arCount(it.verses.length, 'آية واحدة', 'آيتان', 'آيات', 'آية') });
      var sanadN = fathers.length + srcs.length + (it.quote ? 1 : 0) + srcQuotes.length;
      if (sanadN || refs.length) {
        var np = [];
        if (fathers.length) np.push(arCount(fathers.length, 'أب واحد', 'أبوان', 'آباء', 'أبًا'));
        if (srcs.length) np.push(arCount(srcs.length, 'مصدر واحد', 'مصدران', 'مصادر', 'مصدرًا'));
        secs.push({ k: 'sanad', t: 'السند', n: sanadN, note: np.join(' · ') });
      }
      var byk = {}, seq = 0;
      secs.forEach(function (s) { seq++; s.i = seq; byk[s.k] = s; });

      /* فهرس البند */
      if (secs.length > 1) {
        h += '<nav class="df-idx" aria-label="فهرس البند"><span class="df-idx-h">فهرس البند</span>' +
          '<div class="df-idx-row" style="grid-template-columns:repeat(' + secs.length + ',1fr)">';
        secs.forEach(function (s) {
          h += '<button class="df-idxb" type="button" data-goto="df-s' + s.i + '">' +
            '<span>' + esc(s.t) + '</span><span class="df-idxb-n">' + s.n + '</span></button>';
        });
        h += '</div></nav>';
      }
      function openSec(s) { return '<section class="df-sec" id="df-s' + s.i + '">' + dfSech(s.i, s.t, s.note); }

      if (byk.obj) {
        h += openSec(byk.obj) + '<div class="df-qlbl">نص الاعتراض كما يطرحه صاحبه</div><p>' + bdi(esc(it.objection)) + '</p></section>';
      } else if (it.who) {
        h += '<div class="df-who">مَن يثيرها: ' + esc(it.who) + '</div>';
      }
      if (byk.reply) {
        h += openSec(byk.reply) + '<div class="df-qlbl">الجواب عليه</div>';
        it.reply.forEach(function (p) { h += '<p class="df-pt">' + bdi(esc(p)) + '</p>'; });
        h += '</section>';
      }
      if (byk.verses) {
        h += openSec(byk.verses) + '<div class="df-vs">';
        it.verses.forEach(function (v) {
          var ref2 = v.ref || '';
          h += '<div class="df-v"><span class="df-vref">' + esc(ref2) + '</span><span class="df-vt">' + esc(v.text || '') + '</span>' +
            (v.note ? '<span class="df-vn">' + esc(v.note) + '</span>' : '') + '</div>';
        });
        h += '</div>';
        if (it.chapter && String(it.chapter) !== '0') {
          h += '<a class="df-open" target="_blank" rel="noopener" aria-label="افتح الإصحاح في «إصحاح × دقيقة» — يفتح في تبويب جديد" title="يفتح في تبويب جديد" href="' + CHAP + bid + '/' + it.chapter + '">افتح الإصحاح في «إصحاح × دقيقة»' + DF_EXT + '</a>';
        }
        h += '</section>';
      }
      if (byk.sanad) {
        h += openSec(byk.sanad);
        if (it.quote) {
          h += '<div class="df-lbl">اقتباس مسند</div>' +
            '<blockquote class="df-fq"><p>' + esc(it.quote) + '</p></blockquote>';
        }
        if (srcs.length) {
          h += '<div class="df-lbl">المصادر</div><div class="df-srcs">';
          srcs.forEach(function (s) {
            h += '<a class="df-src" target="_blank" rel="noopener" title="يفتح في تبويب جديد" aria-label="' + esc(s.name || '') + ' — يفتح في تبويب جديد" href="' + esc(s.url || '#') + '">' +
              '<span class="df-src-n">' + esc(s.name || '') + '</span>' +
              (s.type ? '<span class="df-src-t">' + esc(s.type) + '</span>' : '') + DF_EXT + '</a>';
          });
          h += '</div>';
        }
        if (it.note) h += '<div class="df-note">ملاحظة التحرير: ' + esc(it.note) + '</div>';
        if (fathers.length) {
          var fgroups = [['fathers', 'من الآباء'], ['coptic', 'من كتّاب كنيستنا'], ['other', 'من كنائس أخرى — للاستئناس']];
          fgroups.forEach(function (g) {
            var sel = fathers.filter(function (f) { return (f.tier || 'fathers') === g[0]; });
            if (!sel.length) return;
            h += '<div class="df-sec-fq"><div class="df-lbl">' + g[1] + '</div>';
            sel.forEach(function (f) {
              /* وسم «غير متحقَّق» (قرار أبونا ١٩ ديسمبر ٢٠٢٦): بيتفعّل من البيانات بحقل verify:"unverified" أو unverified:true، ومفيش أي تغيير في نص الاقتباس */
              /* حالتان (قرار أبونا ٢٠ ديسمبر ٢٠٢٦): unverified = النص مش موجود في مصدره · no-source = المصدر نفسه مش متاح للفحص */
              var vs = f.verify || (f.unverified === true ? 'unverified' : '');
              var unv = (vs === 'unverified' || vs === 'no-source');
              var unvNote = (vs === 'no-source')
                ? 'لم يُتحقَّق من مصدره، فلم يُثبت نصّه.'
                : 'النص منسوب لهذا الأب ولم يُعثر عليه في مصدره، فلم يُتحقَّق منه.';
              h += '<blockquote class="df-fq' + (g[0] === 'other' ? ' df-fq-other' : '') + (unv ? ' df-fq-unv' : '') + '"><p>' + esc(f.q || f.quote || '') + '</p><cite>' + esc(f.who || '') + (f.ref ? ' — ' + esc(f.ref) : '') + (unv ? ' <span class="df-unv">غير متحقَّق</span>' : '') + '</cite>'
                + (unv ? '<p class="df-unvnote">' + unvNote + '</p>' : '')
                + (f.note ? '<p class="df-fnote">' + esc(f.note) + '</p>' : '')
                + (f.url ? '<a class="df-fsrc" target="_blank" rel="noopener" title="يفتح في تبويب جديد" aria-label="النص في مصدره — يفتح في تبويب جديد" href="' + esc(f.url) + '">النص في مصدره' + DF_EXT + '</a>' : (f.ref ? '<p class="df-fnote">مرجع كامل — النص غير منشور على الإنترنت</p>' : ''))
                + '</blockquote>';
            });
            h += '</div>';
          });
        }
        if (refs.length) {
          h += '<div class="df-refsec"><div class="df-lbl">مصدر للاستزادة</div><ul class="df-refs">';
          refs.forEach(function (r) { h += '<li>' + esc(r) + '</li>'; });
          h += '</ul></div>';
        }
        if (srcQuotes.length) {
          h += '<div class="df-lbl">المصدر</div>' +
            '<p class="df-src-h">' + esc(it.source.author) + '، «' + esc(it.source.title) + '»، ' + esc(it.source.date) + ':</p>';
          srcQuotes.forEach(function (q) { h += '<blockquote class="df-fq df-src-q"><p>' + esc(q) + '</p></blockquote>'; });
        }
        h += '</section>';
      }
      if (it.doctrine) h += '<div class="df-box">هذا بند عقيدة، وليس شبهة.</div>';
      h += '<div class="df-cross">العقيدة الموجبة الكاملة في تطبيق «بدع وهرطقات» ← قسم العقيدة.</div>';
      h += '<div id="df-bd-slot"></div>';
      h += '<div id="df-next-slot"></div>';
      h += '</article>';
      VIEW.innerHTML = h;
      bindChrome();
      if (org && org.route) {
        /* البند شايل أصله، فزر الرجوع (وكذلك زر المتصفح) بيرجّع للمحور/القائمة */
        histMerge({ dfaFrom: org });
        var bk = VIEW.querySelector('.df-bar a.bk');
        if (bk) {
          bk.setAttribute('data-back', '1');
          bk.setAttribute('aria-label', 'رجوع إلى ' + (org.label || 'القائمة'));
          bk.setAttribute('title', 'رجوع إلى ' + (org.label || 'القائمة'));
          bk.onclick = function (e) {
            e.preventDefault();
            if (history.length > 1) history.back();
            else location.hash = org.route;
          };
        }
      }
      if (it.bd) {
        loadBdMerged().then(function (M) {
          var d = M && (M[id] || M[it.bd]), slotBd = document.getElementById('df-bd-slot');
          if (!d || !slotBd) return;
          slotBd.innerHTML = '<section class="df-sec"><div class="df-sech">من موسوعة «بدع وهرطقات»</div>' + bdItemHtml(d) + '</section>';
        }).catch(function () { });
      }
      var mk = VIEW.querySelector('[data-mark]');
      if (mk) mk.onclick = function () { toggleMark(id); mk.classList.toggle('on'); };
      Array.prototype.forEach.call(VIEW.querySelectorAll('[data-goto]'), function (btn) {
        btn.onclick = function () {
          var t = document.getElementById(btn.getAttribute('data-goto'));
          if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
      });
      var slot = document.getElementById('df-next-slot');
      nextInAxis(id, function (n) {
        if (!n || !slot) return;
        slot.innerHTML = '<a class="df-next" href="#/i/' + esc(n.b) + '/' + esc(n.id) + '">' +
          '<span class="df-next-l">التالي في المحور</span>' +
          '<span class="df-next-t">' + esc(n.t || '') + '</span></a>';
      });
    }).catch(function () {
      VIEW.innerHTML = appbar('البند', '', '#/', '') + '<div class="df-box">تعذّر تحميل البند.</div>';
      bindChrome();
    });
  }

  /* ---------- «بدع وهرطقات»: قسم رابع (٣١ ديسمبر ٢٠٢٦) ----------
     محتوى تطبيق بدع وهرطقات القديم انتقل هنا بمحتواه كما هو:
     head · lead · sections/tiles · med · goal · sermon · sourceNote.
     البيانات: data/bd/index.json + data/bd/<ملف>.json بتتحمّل عند الحاجة. */
  var BD_IX = null, BD_F = {}, BD_M = null;
  function loadBdIndex() {
    if (BD_IX) return Promise.resolve(BD_IX);
    return getJSON('data/bd/index.json').then(function (j) { BD_IX = j; return j; });
  }
  function loadBdFile(f) {
    if (BD_F[f]) return Promise.resolve(BD_F[f]);
    return getJSON('data/bd/' + f).then(function (j) { BD_F[f] = j; return j; });
  }
  function loadBdMerged() {
    if (BD_M) return Promise.resolve(BD_M);
    return getJSON('data/bd/merged.json').then(function (j) { BD_M = j; return j; });
  }
  function bdBranchName(id) {
    var bs = (BD_IX && BD_IX.branches) || [], i;
    for (i = 0; i < bs.length; i++) if (bs[i].id === id) return bs[i].name || bs[i].title || id;
    return id;
  }
  function bdTopicName(id) {
    var ts = (BD_IX && BD_IX.topics) || [], i;
    for (i = 0; i < ts.length; i++) if (ts[i].id === id) return ts[i].title || '';
    return '';
  }
  /* ٣١ ديسمبر ٢٠٢٦: بعض بلاطات الموسوعة `body` فيها نص واحد مش مصفوفة — بنوحّد الشكل هنا
     عشان المدخل ما يقعش (كان بيمنع فتح مدخل «اللوثرية»). */
  function bdArr(x) { return Array.isArray(x) ? x : (x == null ? [] : [x]); }
  function bdItemHtml(d) {
    var h = '', hd = d.head || {};
    if ((hd.boxes || []).length) {
      h += '<div class="df-bdboxes">';
      bdArr(hd.boxes).forEach(function (b) { h += '<div class="df-bdbox"><b>' + esc(b.k || '') + '</b><span>' + esc(b.v || '') + '</span></div>'; });
      h += '</div>';
    }
    var meta = [d.era, d.group].filter(Boolean).join(' · ');
    if (meta) h += '<div class="df-bdmeta">' + esc(meta) + '</div>';
    if (hd.summary) h += '<div class="df-bdsum">' + esc(hd.summary) + '</div>';
    if (d.lead) h += '<p class="df-pt">' + esc(d.lead) + '</p>';
    bdArr(d.sections).forEach(function (s) {
      h += '<section class="df-sec"><div class="df-sech">' + esc(s.title || '') + '</div>';
      bdArr(s.tiles).forEach(function (t) {
        h += '<div class="df-bdt">';
        if (t.k) h += '<div class="df-bdt-k">' + esc(t.k) + '</div>';
        if (t.ref) h += '<div class="df-bdt-ref">' + esc(t.ref) + '</div>';
        bdArr(t.body).forEach(function (p) { h += '<p class="df-pt">' + esc(p) + '</p>'; });
        bdArr(t.verses).forEach(function (v) {
          var txt = bdArr(v.lines).map(function (l) { return (l.n ? '<sup>' + esc(l.n) + '</sup>' : '') + esc(l.t || ''); }).join(' ');
          h += '<div class="df-v"><span class="df-vref">' + esc(v.ref || v.k || '') + '</span><span class="df-vt">' + txt + '</span></div>';
        });
        if (t.quote) {
          h += '<blockquote class="df-fq"><p>' + esc(t.quote) + '</p>';
          var at = [t.father || t.who, t.work || t.book, t.range || t.loc].filter(Boolean).join(' · ');
          if (at) h += '<div class="df-attr">' + esc(at) + '</div>';
          h += '</blockquote>';
        }
        if (t.note) h += '<div class="df-vn">' + esc(t.note) + '</div>';
        if (t.orig) h += '<details class="df-orig"><summary>النص الأصلي كما نُشر</summary><p>' + esc(t.orig) + '</p></details>';
        if (t.src) h += '<p class="df-bdsrc">المصدر: <a href="' + esc(t.src) + '" target="_blank" rel="noopener noreferrer">' + esc(t.srcName || t.src) + '</a></p>';
        h += '</div>';
      });
      h += '</section>';
    });
    if ((d.med || []).length) {
      h += '<section class="df-sec"><div class="df-sech">تأمل</div>';
      bdArr(d.med).forEach(function (m) {
        if (m.h) h += '<div class="df-bdt-k">' + esc(m.h) + '</div>';
        bdArr(m.p).forEach(function (p) { h += '<p class="df-pt">' + esc(p) + '</p>'; });
      });
      h += '</section>';
    }
    if (d.goal && (d.goal.text || d.goal.direction)) {
      h += '<section class="df-sec"><div class="df-sech">الهدف العملي</div>';
      if (d.goal.text) h += '<p class="df-pt">' + esc(d.goal.text) + '</p>';
      if (d.goal.direction) h += '<p class="df-pt">' + esc(d.goal.direction) + '</p>';
      h += '</section>';
    }
    if (d.sermon) {
      h += '<section class="df-sec"><div class="df-sech">' + esc(d.sermon.title || 'عظة') + '</div>';
      if (d.sermon.m) h += '<p class="df-pt">' + esc(d.sermon.m) + '</p>';
      bdArr(d.sermon.items).forEach(function (x) {
        if (x.h) h += '<div class="df-bdt-k">' + esc(x.h) + '</div>';
        bdArr(x.p).forEach(function (p) { h += '<p class="df-pt">' + esc(p) + '</p>'; });
      });
      h += '</section>';
    }
    if (d.sourceNote) h += '<div class="df-note">السند: ' + esc(d.sourceNote) + '</div>';
    return h;
  }
  /* ٣١ ديسمبر ٢٠٢٦: صفحتا القديم — «مقدمة» و«دليل» — بنصهما كما هو (intro.json · guide.json) */
  function bdDocHtml(doc) {
    var h = '';
    if (doc.sub) h += '<div class="df-bdmeta">' + esc(doc.sub) + '</div>';
    if (doc.lead) h += '<p class="df-pt">' + esc(doc.lead) + '</p>';
    bdArr(doc.sections).forEach(function (s) {
      h += '<section class="df-sec"><div class="df-sech">' + esc(s.k || '') + '</div>';
      if (s.intro) h += '<p class="df-pt">' + esc(s.intro) + '</p>';
      bdArr(s.body).forEach(function (p) { h += '<p class="df-pt">' + esc(p) + '</p>'; });
      if (bdArr(s.table).length) {
        h += '<div class="df-bdtbl"><table>';
        bdArr(s.table).forEach(function (row, ri) {
          h += '<tr>' + bdArr(row).map(function (c) { return (ri ? '<td>' : '<th>') + esc(c) + (ri ? '</td>' : '</th>'); }).join('') + '</tr>';
        });
        h += '</table></div>';
      }
      bdArr(s.verses).forEach(function (v) {
        var txt = bdArr(v.lines).map(function (l) { return (l.n ? '<sup>' + esc(l.n) + '</sup>' : '') + esc(l.t || ''); }).join(' ');
        h += '<div class="df-v"><span class="df-vref">' + esc(v.k || v.ref || '') + '</span><span class="df-vt">' + txt + '</span></div>';
      });
      bdArr(s.after).forEach(function (p) { h += '<p class="df-pt">' + esc(p) + '</p>'; });
      bdArr(s.entries).forEach(function (e) {
        h += '<div class="df-bdt"><div class="df-bdt-k">' + esc((e.n ? e.n + '. ' : '') + (e.name || '')) + '</div>';
        if (e.era || e.founder) h += '<div class="df-bdt-ref">' + esc([e.era, e.founder].filter(Boolean).join(' · ')) + '</div>';
        if (e.content) h += '<p class="df-pt">' + esc(e.content) + '</p>';
        if (e.why) h += '<p class="df-pt">' + esc(e.why) + '</p>';
        h += '</div>';
      });
      bdArr(s.levels).forEach(function (l) {
        h += '<div class="df-bdt"><div class="df-bdt-k">' + esc(l.k || '') + '</div><p class="df-pt">' + esc(l.d || '') + '</p></div>';
      });
      bdArr(s.quotes).forEach(function (q) {
        h += '<blockquote class="df-fq"><p>' + esc(q.quote || q.ar || '') + '</p>';
        var at = [q.k, q.ref].filter(Boolean).join(' · ');
        if (at) h += '<div class="df-attr">' + esc(at) + '</div>';
        h += '</blockquote>';
      });
      bdArr(s.refs).concat(bdArr(s.sources)).forEach(function (r) {
        h += '<p class="df-pt">• <b>' + esc(r.k || '') + '</b> — ' + esc(r.d || '') +
          (r.src ? ' <a href="' + esc(r.src) + '" target="_blank" rel="noopener noreferrer">المصدر</a>' : '') + '</p>';
      });
      if (s.warn) h += '<div class="df-bdsum">' + esc(s.warn) + '</div>';
      bdArr(s.notes).forEach(function (n) { h += '<div class="df-bdt-k">' + esc(n.h || '') + '</div><p class="df-pt">' + esc(n.p || '') + '</p>'; });
      bdArr(s.alerts).forEach(function (n) { h += '<div class="df-bdsum">' + esc(n.h || '') + '</div><p class="df-pt">' + esc(n.p || '') + '</p>'; });
      h += '</section>';
    });
    if (doc.closing) h += '<div class="df-bdsum">' + esc(doc.closing) + '</div>';
    if (doc.note) h += '<div class="df-note">' + esc(doc.note) + '</div>';
    return h;
  }
  function bdDocView(kind) {
    var file = kind === 'guide' ? 'guide.json' : 'intro.json';
    var ttl = kind === 'guide' ? 'دليل البدع والهرطقات' : 'البدعة والهرطقة والانشقاق';
    VIEW.innerHTML = appbar(ttl, 'جارٍ التحميل…', '#/bd', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    getJSON('data/bd/' + file).then(function (doc) {
      var h = appbar(doc.title || ttl, doc.sub || '', '#/bd', toolsRow());
      h += '<article class="df-art">' + bdDocHtml(doc) + '</article>';
      VIEW.innerHTML = h;
      bindChrome();
      window.scrollTo(0, 0);
    }).catch(function () {
      VIEW.innerHTML = appbar(ttl, '', '#/bd', '') + '<div class="df-box">تعذّر التحميل.</div>';
      bindChrome();
    });
  }
  function bdHomeView() {
    VIEW.innerHTML = appbar('بدع وهرطقات', 'قسم موسوعي', '#/', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    loadBdIndex().then(function (ix) {
      var counts = {};
      (ix.items || []).forEach(function (i) { counts[i.branch] = (counts[i.branch] || 0) + 1; });
      var h = appbar('بدع وهرطقات', (ix.items || []).length + ' مدخلًا', '#/', toolsRow());
      h += '<div class="df-bdbrs">';
      (ix.branches || []).forEach(function (b) {
        var n = counts[b.id] || 0;
        if (!n) return;
        h += '<a class="df-ax df-ax-bd" href="#/bd/' + esc(b.id) + '"><span class="df-axn">' + n + '</span><span class="df-axt">' + esc(b.name || b.title || b.id) + '</span></a>';
      });
      h += '</div>';
      h += '<div class="df-quick">' +
        '<a class="df-qb" href="#/bd/about"><span>المقدمة: البدعة والهرطقة والانشقاق</span></a>' +
        '<a class="df-qb" href="#/bd/guide"><span>دليل البدع والهرطقات</span></a>' +
        '</div>';
      h += '<div class="df-box">المحتوى منقول من تطبيق «بدع وهرطقات» بمحتواه كما هو. المداخل اللي ليها مقابل في الشبهات اتدمجت جوه بندها وما اتكررتش.</div>';
      h += '<div class="df-box">الشروح الكاملة والمحاور في تطبيق <a href="https://chapter-in-a-minute.github.io/bida3/">العقيدة والبدع والهرطقات</a>.</div>';
      VIEW.innerHTML = h;
      bindChrome();
    }).catch(function () {
      VIEW.innerHTML = appbar('بدع وهرطقات', '', '#/', '') + '<div class="df-box">تعذّر التحميل.</div>';
      bindChrome();
    });
  }
  function bdBranchView(br) {
    VIEW.innerHTML = appbar('بدع وهرطقات', 'جارٍ التحميل…', '#/bd', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    loadBdIndex().then(function (ix) {
      var list = (ix.items || []).filter(function (i) { return i.branch === br; });
      var h = appbar(bdBranchName(br), list.length + ' مدخلًا', '#/bd', toolsRow());
      var groups = {}, order = [];
      list.forEach(function (i) {
        var g = i.topic ? bdTopicName(i.topic) : (i.group || '');
        if (!groups[g]) { groups[g] = []; order.push(g); }
        groups[g].push(i);
      });
      order.forEach(function (g) {
        if (g) h += '<div class="df-sech">' + esc(g) + '</div>';
        h += '<div class="df-btn-grid">';
        groups[g].forEach(function (i) {
          h += '<a class="df-bbtn" href="#/bd/i/' + esc(i.id) + '"><span class="df-bbtn-t">' + esc(i.short || i.title) + '</span>' +
            (i.era ? '<span class="df-bbtn-m">' + esc(i.era) + '</span>' : '') + '</a>';
        });
        h += '</div>';
      });
      VIEW.innerHTML = h;
      bindChrome();
    }).catch(function () {
      VIEW.innerHTML = appbar('بدع وهرطقات', '', '#/bd', '') + '<div class="df-box">تعذّر التحميل.</div>';
      bindChrome();
    });
  }
  function bdItemView(id) {
    VIEW.innerHTML = appbar('مدخل', 'جارٍ التحميل…', '#/bd', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    loadBdIndex().then(function (ix) {
      var meta = null, i;
      for (i = 0; i < ix.items.length; i++) if (ix.items[i].id === id) { meta = ix.items[i]; break; }
      if (!meta) throw new Error('missing');
      return loadBdFile(meta.f).then(function (f) {
        var d = null;
        (f.items || []).forEach(function (it) { if (it.id === id) d = it; });
        if (!d) throw new Error('missing');
        var h = appbar(d.title || '', bdBranchName(meta.branch) + (d.era ? ' · ' + d.era : ''), '#/bd/' + meta.branch, toolsRow());
        h += '<article class="df-art">' + bdItemHtml(d) + '</article>';
        VIEW.innerHTML = h;
        bindChrome();
        window.scrollTo(0, 0);
      });
    }).catch(function () {
      VIEW.innerHTML = appbar('بدع وهرطقات', '', '#/bd', '') + '<div class="df-box">تعذّر تحميل المدخل.</div>';
      bindChrome();
    });
  }

  /* ---------- verse index ---------- */
  function verseBooksView() {
    var h = appbar('آيات', 'بحسب أسفار الكتاب المقدس', '#/', toolsRow());
    h += '<div class="df-books">';
    BOOKS.forEach(function (b) {
      h += '<a class="df-book" href="#/v/' + b.id + '"><span class="df-bn">' + esc(b.name) + '</span><span class="df-bc">' + b.ap_chapters.length + ' إصحاحًا</span></a>';
    });
    h += '</div>';
    VIEW.innerHTML = h;
    bindChrome();
  }
  function verseChaptersView(bid) {
    var b = BKC[bid];
    if (!b) { location.hash = '#/v'; return; }
    VIEW.innerHTML = appbar(b.name, 'اختر الإصحاح', '#/v', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    Promise.all([bookData(bid), VERSES ? Promise.resolve(VERSES) : getJSON('data/verses.json')]).then(function (r) {
      VERSES = r[1]; mergeVerses();
      var map = VERSES[bid] || {};
      var have = {};
      b.ap_chapters.forEach(function (c) { have[String(c)] = 1; });
      var all = [], seen = {};
      (b.chapters || b.ap_chapters).forEach(function (c) {
        var k = String(c);
        if (seen[k]) return;
        seen[k] = 1; all.push(k);
      });
      /* ٣١ ديسمبر ٢٠٢٦: إصحاحات التتمة المرقّمة بحرف (10b · 3b) موجودة في ap_chapters
         وفي بيانات السفر، لكن b.chapters أرقام بس — كانت بتختفي من القايمة. */
      (b.ap_chapters || []).forEach(function (c) {
        var k = String(c);
        if (seen[k]) return;
        seen[k] = 1;
        var bs = k.replace(/[^0-9].*$/, ''), at = -1, i;
        for (i = 0; i < all.length; i++) { if (all[i] === bs) { at = i; break; } }
        if (at >= 0) all.splice(at + 1, 0, k); else all.push(k);
      });
      /* ٣١ ديسمبر ٢٠٢٦: بنود «مقدمة السفر» (الإصحاح ٠) كانت في البيانات وفي البحث بس،
         ومفيش طريق ليها من صفحة السفر. بقت أول كارت في قايمة الإصحاحات. */
      if (((map['0'] || []).length) && !seen['0']) { seen['0'] = 1; have['0'] = 1; all.unshift('0'); }
      var h = appbar(b.name, 'اختر الإصحاح', '#/v', toolsRow()) + '<div class="df-chs">';
      all.forEach(function (c) {
        var lbl = (c === '0') ? 'مقدمة' : c;   /* ٣١ ديسمبر ٢٠٢٦: الإصحاح ٠ = مقدمة السفر */
        if (!have[c]) {
          h += '<span class="df-ch df-ch-off"><b>' + lbl + '</b><span>قيد الإعداد</span></span>';
          return;
        }
        var n = (map[c] || []).length;
        h += '<a class="df-ch" href="#/v/' + bid + '/' + c + '"><b>' + lbl + '</b><span>' + n + '</span></a>';
      });
      h += '</div>';
      var missing = all.filter(function (c) { return !have[c]; });
      if (missing.length) {
        h += '<div class="df-box df-miss">' + missing.length + ' إصحاحًا من هذا السفر بنودها قيد الإعداد: ' + missing.join(' · ') + '</div>';
      }
      VIEW.innerHTML = h;
      bindChrome();
    }).catch(function () {
      VIEW.innerHTML = appbar(b.name, '', '#/v', '') + '<div class="df-box">تعذّر التحميل.</div>';
      bindChrome();
    });
  }
  function verseChapterView(bid, ch) {
    var b = BKC[bid];
    if (!b) { location.hash = '#/v'; return; }
    /* ٣١ ديسمبر ٢٠٢٦: الإصحاح ٠ بيتعرض باسم «مقدمة السفر» مش «الإصحاح 0» */
    var chLbl = (String(ch) === '0') ? 'مقدمة السفر' : 'الإصحاح ' + ch;
    VIEW.innerHTML = appbar(b.name, chLbl, '#/v/' + bid, toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    Promise.all([bookData(bid), VERSES ? Promise.resolve(VERSES) : getJSON('data/verses.json')]).then(function (r) {
      VERSES = r[1]; mergeVerses();
      var ids = (VERSES[bid] || {})[ch] || [];
      var h = appbar(b.name, chLbl, '#/v/' + bid, toolsRow());
      var chE = (b._chapters || []).filter(function (c) { return String(c.n) === String(ch); })[0];
      if (chE && chE.notice) h += '<div class="df-box">' + esc(chE.notice) + '</div>';
      h += '<div class="df-chap"><div class="df-btn-grid">';
      ids.forEach(function (id) {
        var it = b._items[id];
        if (!it) return;
        h += '<a class="df-bbtn' + (it.doctrine ? ' df-bbtn-doc' : '') + '" href="#/i/' + bid + '/' + id + '">' +
          '<span class="df-bbtn-t">' + esc(it.title) + (it.doctrine ? '<span class="df-bbtn-k">درس</span>' : '') + '</span></a>';
      });
      if (!ids.length) h += '<div class="df-box">لا بنود مسجّلة في هذا الإصحاح.</div>';
      h += '</div></div>';
      if (String(ch) !== '0') h += '<a class="df-open" target="_blank" rel="noopener" aria-label="افتح الإصحاح في «إصحاح × دقيقة» — يفتح في تبويب جديد" title="يفتح في تبويب جديد" href="' + CHAP + bid + '/' + ch + '">افتح الإصحاح في «إصحاح × دقيقة»' + DF_EXT + '</a>';
      VIEW.innerHTML = h;
      bindChrome();
    }).catch(function () {
      VIEW.innerHTML = appbar(b.name, '', '#/v', '') + '<div class="df-box">تعذّر التحميل.</div>';
      bindChrome();
    });
  }


  function mergeVerses() {
    if (!VERSES || !ADD || !ADD.verses) return;
    Object.keys(ADD.verses).forEach(function (b) {
      VERSES[b] = VERSES[b] || {};
      Object.keys(ADD.verses[b]).forEach(function (c) {
        var cur = VERSES[b][c] || [];
        ADD.verses[b][c].forEach(function (i) { if (cur.indexOf(i) < 0) cur.push(i); });
        VERSES[b][c] = cur;
      });
    });
  }

  /* ---------- search ---------- */
  /* ٢٤ ديسمبر ٢٠٢٦ (بند M6/١): حد الـ٨٠ كان في الرسم مش في الفهرس.
     المطابقة الكاملة على ٨٩١٣ صفًّا (search.json + add1.search) بتخلص في الرندر
     قبل `hits.slice(0, 80)` — فالنتايج كانت بتتقص بعد ما تتطابق كلها، مش الاستعلام.
     اتشال الحد، والمجموعة بقت مرتبة ترتيبًا ثابتًا: عنوان أولًا، ثم معرّف البند. */
  var DF_PAGE = 40, DF_SKEY = 'dfa.search';
  var DF_SCOPES = [['all', 'الكل'], ['topic', 'المحاور'], ['book', 'الأسفار']];
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[ؤئ]/g, 'ء').replace(/\s+/g, ' ')
      .toLowerCase();
  }
  /* فهرس البحث: التحميل والفشل منفصلين — فشل الطلب مش «لا نتيجة» */
  var S_IDX = null, S_ERR = null, S_P = null;
  function loadSearch() {
    if (S_IDX) return Promise.resolve(S_IDX);
    if (S_P) return S_P;
    S_P = Promise.all([getJSON('data/search.json'), loadAdd()]).then(function (r) {
      S_IDX = r[0].concat((r[1] && r[1].search) || []);
      S_ERR = null;
      return S_IDX;
    }).catch(function (e) {
      S_ERR = e || new Error('index');
      S_P = null;
      throw S_ERR;
    });
    return S_P;
  }
  /* حالة القائمة: الاستعلام والنطاق والعدد المعروض والبند المفتوح والموضع */
  var SQ = { q: '', scope: 'all', shown: 0, sel: '', off: 0, hits: [], tok: 0 };
  function savedSearch() {
    var s = null;
    try { s = (history.state && history.state.dfaSearch) || null; } catch (e) { }
    if (!s) { try { s = JSON.parse(sessionStorage.getItem(DF_SKEY) || 'null'); } catch (e) { } }
    return (s && typeof s === 'object') ? s : null;
  }
  /* بنحفظ الحالة في مدخل التاريخ الحالي (replaceState) قبل ما نفتح البند،
     عشان الرجوع يرجّع القائمة زي ما هي من غير ما نزود مدخل جديد. */
  function rememberSearch() {
    var s = { q: SQ.q, scope: SQ.scope, shown: SQ.shown, sel: SQ.sel, off: Math.max(0, Math.round(window.scrollY || 0)) };
    try {
      var base = {};
      var st = history.state;
      if (st && typeof st === 'object') { for (var k in st) if (Object.prototype.hasOwnProperty.call(st, k)) base[k] = st[k]; }
      base.dfaSearch = s;
      history.replaceState(base, '', location.hash || '#/');
    } catch (e) { }
    try { sessionStorage.setItem(DF_SKEY, JSON.stringify(s)); } catch (e) { }
    return s;
  }
  function dfMatch(q, scope) {
    var toks = q.split(' ').filter(Boolean), out = [], i, row, th, hay, ok, k;
    for (i = 0; i < S_IDX.length; i++) {
      row = S_IDX[i];
      if (scope === 'topic' && !(row[4] && String(row[4]).trim())) continue;
      if (scope === 'book' && !(row[2] && String(row[2]).trim())) continue;
      th = norm(row[1]);
      hay = th + ' ' + norm(row[2]) + ' ' + norm(row[4] || '') + ' ' + norm(row[5] || '') + ' ' + (row[3] == null ? '' : String(row[3]));
      ok = true;
      for (k = 0; k < toks.length; k++) { if (hay.indexOf(toks[k]) < 0) { ok = false; break; } }
      if (!ok) continue;
      out.push({ id: String(row[0]), t: th.indexOf(toks[0]) >= 0 ? 0 : 1, i: i, row: row });
    }
    /* ترتيب ثابت: مطابقة العنوان الأول، ثم المعرّف، ثم موضع الصف في الفهرس */
    out.sort(function (a, b) {
      if (a.t !== b.t) return a.t - b.t;
      if (a.id < b.id) return -1;
      if (a.id > b.id) return 1;
      return a.i - b.i;
    });
    return out;
  }
  function dfScopeChips() {
    var h = '<div class="df-scope" role="group" aria-label="نطاق البحث">';
    DF_SCOPES.forEach(function (s) {
      h += '<button class="df-scp' + (SQ.scope === s[0] ? ' on' : '') + '" type="button" data-scope="' + s[0] + '"' +
        ' aria-pressed="' + (SQ.scope === s[0] ? 'true' : 'false') + '">' + s[1] + '</button>';
    });
    return h + '</div>';
  }
  function dfRowHtml(x) {
    var r = x.row, id = String(r[0]);
    if (id.indexOf('bd:') === 0) {
      return '<a class="df-sr" href="#/bd/i/' + esc(id.slice(3)) + '" data-sel="' + esc(id) + '"><b>' + esc(r[1]) + '</b><span>' +
        esc(r[5] || 'بدع وهرطقات') + '</span></a>';
    }
    var bid = BKN[r[2]];
    if (!bid) return '';
    return '<a class="df-sr" href="#/i/' + bid + '/' + r[0] + '" data-sel="' + esc(r[0]) + '"><b>' + esc(r[1]) + '</b><span>' +
      esc(r[2]) + (r[3] ? ' · الإصحاح ' + esc(r[3]) : '') + (r[4] ? ' · ' + esc(r[4]) : '') + '</span></a>';
  }
  function searchView() {
    var h = appbar('بحث', 'في الشبهات والردود', '#/', toolsRow());
    h += '<div class="df-sbox"><input id="dfq" type="search" inputmode="search" autocomplete="off" ' +
      'placeholder="اكتب كلمة: الثالوث · القيامة · أيقونة · الطوفان" aria-label="بحث في الشبهات">' +
      '<button class="df-sclr" type="button" id="dfqclr" aria-label="مسح">×</button></div>';
    h += dfScopeChips();
    h += '<p id="dfsn" class="df-sn" role="status" aria-live="polite"></p>' +
      '<div id="dfres" class="df-sres" role="list" tabindex="-1" aria-label="نتائج البحث"></div>' +
      '<div id="dfmore" class="df-morewrap"></div>';
    VIEW.innerHTML = h;
    bindChrome();
    var inp = document.getElementById('dfq'), res = document.getElementById('dfres'),
      sn = document.getElementById('dfsn'), more = document.getElementById('dfmore');

    function setSnap() {
      if (!SQ.hits.length) { sn.textContent = ''; return; }
      sn.textContent = SQ.hits.length > DF_PAGE
        ? 'المعروض ' + Math.min(SQ.shown, SQ.hits.length) + ' من ' + SQ.hits.length + ' نتيجة'
        : SQ.hits.length + ' نتيجة';
    }
    function paintMore() {
      var left = SQ.hits.length - SQ.shown;
      if (left <= 0) { more.innerHTML = ''; return; }
      var lbl = 'عرض المزيد (' + Math.min(DF_PAGE, left) + ' من ' + left + ')';
      var b = more.querySelector('button.df-more');
      if (!b) {
        more.innerHTML = '<button class="df-more" type="button">' + lbl + '</button>';
        b = more.querySelector('button.df-more');
        b.onclick = function () { showMore(); };
      } else {
        b.textContent = lbl;
      }
      b.setAttribute('aria-label', 'عرض ' + Math.min(DF_PAGE, left) + ' نتيجة أخرى، فاضل ' + left + ' من ' + SQ.hits.length);
    }
    function paintRows(from) {
      var end = Math.min(SQ.shown, SQ.hits.length), html = '', i;
      for (i = from; i < end; i++) html += dfRowHtml(SQ.hits[i]);
      if (html) res.insertAdjacentHTML('beforeend', html);
    }
    function showMore() {
      if (SQ.shown >= SQ.hits.length) return;
      var from = SQ.shown;
      SQ.shown = Math.min(SQ.hits.length, SQ.shown + DF_PAGE);
      paintRows(from);
      setSnap();
      paintMore();
      rememberSearch();
      /* لو الزر خلص، الفوكس يروح على آخر صف جديد — مش يقع من الصفحة */
      if (SQ.shown >= SQ.hits.length) {
        var last = res.querySelectorAll('a.df-sr');
        if (last.length) last[last.length - 1].focus();
      }
    }
    function showEmpty(msg, retry) {
      res.innerHTML = '<div class="df-box">' + esc(msg) + (retry ? ' <button class="df-retry" type="button">إعادة المحاولة</button>' : '') + '</div>';
      var rb = res.querySelector('button.df-retry');
      if (rb) rb.onclick = function () { S_IDX = null; S_ERR = null; S_P = null; res.innerHTML = '<div class="df-box">جارٍ تحميل الفهرس…</div>'; run(true); };
    }
    /* run: مطابقة كاملة + إعادة ضبط العرض. token بيمنع نتيجة قديمة تغلب أحدث اختيار */
    function run(reset, restore) {
      var q = norm(inp.value).trim();
      SQ.q = inp.value;
      SQ.tok++;
      var tok = SQ.tok;
      if (reset) { SQ.shown = 0; SQ.sel = ''; }
      if (q.length < 2) {
        SQ.hits = []; SQ.shown = 0;
        res.innerHTML = '<div class="df-box">اكتب حرفين على الأقل. البحث يشمل عناوين الشبهات في 73 سفرًا وفي المحاور.</div>';
        sn.textContent = ''; more.innerHTML = '';
        rememberSearch();
        return;
      }
      loadSearch().then(function () {
        if (tok !== SQ.tok) return;            /* نتيجة قديمة — تتجاهل */
        SQ.hits = dfMatch(q, SQ.scope);
        SQ.shown = restore ? Math.min(SQ.hits.length, Math.max(DF_PAGE, (savedSearch() || {}).shown || DF_PAGE)) : Math.min(SQ.hits.length, DF_PAGE);
        res.innerHTML = '';
        if (!SQ.hits.length) {
          showEmpty('لا نتيجة لهذه الكلمة. جرّب كلمة واحدة أقصر، أو تصفّح المحاور من الرئيسية.', false);
          setSnap(); paintMore(); rememberSearch();
          return;
        }
        paintRows(0);
        setSnap();
        paintMore();
        if (restore) {
          var st = savedSearch() || {};
          var row = st.sel ? res.querySelector('a[data-sel="' + String(st.sel).replace(/"/g, '\\"') + '"]') : null;
          if (row) row.focus();
          if (st.off) { try { window.scrollTo(0, st.off); } catch (e) { } }
        }
        /* في الاسترجاع مش بنكتب فوق المدخل المحفوظ — الموضع اللي رجعنا عليه يفضل محفوظ */
        if (!restore) rememberSearch();
      }).catch(function () {
        if (tok !== SQ.tok) return;
        SQ.hits = []; SQ.shown = 0;
        sn.textContent = ''; more.innerHTML = '';
        showEmpty('تعذّر تحميل فهرس البحث. تأكد من الاتصال في أول فتح.', true);
      });
    }
    /* فتح بند: نحفظ الحالة في مدخل التاريخ الحالي الأول */
    res.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.df-sr');
      if (!a) return;
      clearTimeout(inp.__t);   /* تشغيل مؤجل من الكتابة ما يمسحش الاختيار بعد الفتح */
      SQ.sel = a.getAttribute('data-sel') || '';
      rememberSearch();
      DF_ORIGIN = { route: '#/s', y: Math.round(window.scrollY || 0), label: 'نتائج البحث' };
    });
    inp.addEventListener('input', function () { clearTimeout(inp.__t); inp.__t = setTimeout(function () { run(true); }, 140); });
    inp.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      clearTimeout(inp.__t);
      run(true);
      /* النتيجة تبقى هي محطّ الفوكس بعد البحث بالكيبورد */
      setTimeout(function () {
        var first = res.querySelector('a.df-sr');
        if (first) first.focus();
      }, 0);
    });
    document.getElementById('dfqclr').onclick = function () { inp.value = ''; run(true); inp.focus(); };
    VIEW.querySelectorAll('[data-scope]').forEach(function (b) {
      b.onclick = function () {
        var s = b.getAttribute('data-scope');
        if (s === SQ.scope) return;
        SQ.scope = s;
        VIEW.querySelectorAll('[data-scope]').forEach(function (x) {
          var on = x.getAttribute('data-scope') === s;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        run(true);
      };
    });
    var saved = savedSearch();
    if (saved && saved.q) {
      inp.value = saved.q;
      if (saved.scope) SQ.scope = saved.scope;
      VIEW.querySelectorAll('[data-scope]').forEach(function (x) {
        var on = x.getAttribute('data-scope') === SQ.scope;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      SQ.sel = saved.sel || '';
      loadSearch().then(function () { inp.focus(); run(false, true); }).catch(function () { inp.focus(); run(true); });
    } else {
      loadSearch().then(function () { inp.focus(); run(true); }).catch(function () { inp.focus(); run(true); });
    }
  }

  /* ---------- about ---------- */
  var SRC_LIST = [
    ['موقع دفاعيات — فريق اللاهوت الدفاعي', 'https://www.difa3iat.com/', 'أبحاث وشبهات وردود'],
    ['موقع الأنبا تكلا هيمانوت', 'https://st-takla.org/', 'قسم الإيمان الأرثوذكسي والأسئلة والكتب'],
    ['مشروع الكنوز القبطية', 'https://coptic-treasures.com/', 'نصوص الكتب العقيدية القبطية'],
    ['موقع الكتاب المقدس للدكتور غالي', 'https://drghaly.com/', 'العلم وسلامة النص والرؤيا'],
    ['موقع نيافة الأنبا بيشوي', 'https://www.metropolitan-bishoy.org/arabic/responses.htm', 'ردود هادئة رسمية'],
    ['copticocc.org', 'https://copticocc.org/', 'مقالات مختصرة'],
    ['arabchurch.com — الدفاعيات', 'https://arabchurch.com/apologetics', 'فهرس اعتراضات بحسب السفر']
  ];
  /* ---------- آر سي سبرول (قسم منفصل) ---------- */
  var SPROUL = null;
  function sproulView() {
    var h = appbar('سبرول', '', '#/', toolsRow());
    h += '<article class="df-art df-sproul"><div class="df-load">جارٍ التحميل…</div></article>';
    VIEW.innerHTML = h;
    bindChrome();
    (SPROUL ? Promise.resolve(SPROUL) : fetch('data/sproul.json').then(function (r) { return r.json(); }).then(function (j) { SPROUL = j; return j; }))
      .then(function (d) {
        var n = 0; (d.axes || []).forEach(function (a) { n += (a.quotes || []).length; });
        var x = '<article class="df-art df-sproul">';
        x += '<div class="df-sp-head"><h1 class="df-sp-name">' + esc(d.author_ar || 'آر سي سبرول') + '</h1>' +
             '<span class="df-sp-badge">reformed</span></div>';
        x += '<p class="df-sp-note">قسم منفصل باسمه ومصدره، مكتوب فيه أنه reformed؛ غير مدموج مع الآباء ولا مع القمص تادرس يعقوب ملطي.</p>';
        x += '<p class="df-sp-meta">' + n + ' اقتباسًا في ' + (d.axes || []).length + ' محاور · النص الإنجليزي حرفي من المصدر، والعربية للعرض.</p>';
        (d.axes || []).forEach(function (a) {
          x += '<div class="df-sec df-sp-sec"><div class="df-lbl">' + esc(a.title || '') + '</div>';
          (a.quotes || []).forEach(function (q) {
            x += '<article class="df-sp-q">';
            x += '<p class="df-sp-t">' + esc(q.title || '') + '</p>';
            x += '<p class="df-sp-ar">' + esc(q.ar || '') + '</p>';
            if (q.en) x += '<p class="df-sp-en" dir="ltr" lang="en">' + esc(q.en) + '</p>';
            x += '<p class="df-sp-ref" dir="ltr">' + esc(q.ref_book || '') + (q.ref_locator ? ' · ' + esc(q.ref_locator) : '') + '</p>';
            if (q.why) x += '<p class="df-sp-why">' + esc(q.why) + '</p>';
            x += '</article>';
          });
          x += '</div>';
        });
        x += '</article>';
        VIEW.innerHTML = appbar('سبرول', '', '#/', toolsRow()) + x;
        bindChrome();
      })
      .catch(function () {
        VIEW.innerHTML = appbar('سبرول', '', '#/', toolsRow()) + '<div class="df-box">تعذّر تحميل القسم. تأكد من الاتصال في أول فتح.</div>';
        bindChrome();
      });
  }

  function aboutView() {
    var h = appbar('عن التطبيق', '', '#/', toolsRow());
    h += '<article class="df-art df-about">';
    h += '<p class="df-sup">تم تصميم وتطوير هذا التطبيق تحت إشراف القس تاوضروس ويصا وهدفه مساعدة الكاهن والخادم في خدمتهم</p>';
    h += '<div class="df-sec"><div class="df-lbl">ما هذا التطبيق</div>' +
      '<p>الدفاعيات تطبيق شبهات وردود: كل اعتراض على الإيمان المسيحي أو على الكتاب المقدس يُعرض في صيغته كما يطرحها صاحبه، ثم يُردّ عليه ردًّا مسندًا، ثم تُذكر الآيات بنصها ومرجعها، وأقوال الآباء بنصها الحرفي ومصدرها.</p>' +
      '<p>البنود مرتبة على محاور عقيدية، ومرتبة أيضًا على أسفار الكتاب المقدس وإصحاحاته، فتُقرأ الشبهة بجوار نصّها. ويعمل التطبيق كاملًا بدون إنترنت بعد أول فتح.</p></div>';
    h += '<div class="df-sec"><div class="df-lbl">المصادر</div><div class="df-srcs">';
    SRC_LIST.forEach(function (s) {
      h += '<a class="df-src" target="_blank" rel="noopener" title="يفتح في تبويب جديد" aria-label="' + esc(s[0]) + ' — يفتح في تبويب جديد" href="' + esc(s[1]) + '"><span class="df-src-n">' + esc(s[0]) + '</span><span class="df-src-t">' + esc(s[2]) + '</span>' + DF_EXT + '</a>';
    });
    h += '</div></div>';
    h += '<div class="df-sec"><div class="df-lbl">قواعد التحرير</div><ul class="df-refs">' +
      '<li>لا سند ملفَّق: كل اقتباس آبائي بنصه الحرفي ومرجعه، وما لا سند له يبقى بلا سند.</li>' +
      '<li>اسم «القمص تادرس يعقوب ملطي» كاملًا في كل موضع.</li>' +
      '<li>أي أب قبل سنة 451 م يُحتجّ به للكنيسة كلها.</li>' +
      '<li>نصوص الآيات بحسب ترجمة فان دايك، مع الحفاظ على تتمة أستير ودانيال كما هي.</li>' +
      '<li>ما يُضاف يُعلَّم بعلامة ظاهرة تفصله عن نص المستخدم.</li></ul></div>';
    h += '<div class="df-sec"><div class="df-lbl">العدد</div><p>' + ((ADD && ADD.chapter_total) ? ADD.chapter_total : 4692) + ' بندًا على الإصحاحات، و' + (AXES ? AXES.reduce(function (n, a) { return n + (a.n || 0); }, 0) : '407') + ' بندًا في المحاور.</p></div>';
    h += '</article>';
    VIEW.innerHTML = h;
    bindChrome();
  }

  /* ---------- chrome binding ---------- */
  function bindChrome() {
    VIEW.querySelectorAll('[data-go]').forEach(function (b) {
      b.onclick = function () { location.hash = b.getAttribute('data-go'); };
    });
    var tr = VIEW.querySelector('.df-toprow');
    if (tr) {
      var onScroll = function () { tr.classList.toggle('is-stuck', (window.scrollY || 0) > 8); };
      window.removeEventListener('scroll', window.__dfScroll || function () { });
      window.__dfScroll = onScroll;
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    VIEW.querySelectorAll('[data-act]').forEach(function (b) {
      b.onclick = function () {
        var s = settings(), a = b.getAttribute('data-act');
        if (a === 'night') { /* ١٧ ديسمبر ٢٠٢٦: العكس من الوضع المعروض */ s.night = document.documentElement.getAttribute('data-theme')!=='night'; setSettings(s); redraw(); }
        else if (a === 'fsp') { s.fs = Math.min(160, (s.fs || 100) + 8); setSettings(s); zvalSync(s.fs); }
        else if (a === 'fsm') { s.fs = Math.max(80, (s.fs || 100) - 8); setSettings(s); zvalSync(s.fs); }
        /* ٢٠٢٦-١٢-٢٠: الضغط على النسبة يرجّع ١٠٠٪ */
        else if (a === 'fsz') { s.fs = 100; setSettings(s); zvalSync(s.fs); }
      };
    });
  }
  var lastRoute = '';
  function redraw() { route(); }


  /* ---------- قسم «العقيدة» (٢١ ديسمبر ٢٠٢٦) ----------
     الـ٥٨٥ بندًا انتقلوا من تاب العقيدة في «بدع وهرطقات» إلى هنا: ١٥ بابًا كما هي،
     وكل باب فوقه زر «المحور العقيدي» يفتح المحور المقابل في تطبيق بدع وهرطقات (رابط مطلق). */
  var AQ = null, AQ_LOAD = null, BIDA3 = 'https://chapter-in-a-minute.github.io/bida3/';
  function loadAq() {
    if (AQ) return Promise.resolve(AQ);
    if (AQ_LOAD) return AQ_LOAD;
    AQ_LOAD = getJSON('data/aq1.json').then(function (j) { AQ = j; return j; });
    return AQ_LOAD;
  }
  function aqBook(b) {
    if (!AQ) return null;
    for (var i = 0; i < AQ.books.length; i++) { if (String(AQ.books[i].b) === String(b)) return AQ.books[i]; }
    return null;
  }
  function aqFail(back, msg) {
    VIEW.innerHTML = appbar('العقيدة', '', back, toolsRow()) + '<div class="df-box">' + esc(msg) + '</div>';
    bindChrome();
  }
  function aqHomeView() {
    VIEW.innerHTML = appbar('العقيدة', '', '#/', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    loadAq().then(function (j) {
      var h = appbar('العقيدة', j.books.length + ' بابًا · ' + j.total + ' بندًا', '#/', toolsRow());
      h += '<div class="df-panel-h"><span>أبواب العقيدة</span> · <span>' + j.total + ' بندًا</span></div>';
      h += '<div class="df-btn-grid">';
      j.books.forEach(function (bk) {
        h += '<a class="df-bbtn" href="#/aq/' + bk.b + '">' +
          '<span class="df-bbtn-t">' + esc(bk.title) + '</span>' +
          '<span class="df-bbtn-m">' + bk.count + ' بندًا · الدفعة ' + bk.batch + '</span></a>';
      });
      h += '</div>';
      VIEW.innerHTML = h; bindChrome();
    }).catch(function () { aqFail('#/', 'تعذّر تحميل أبواب العقيدة. تأكد من الاتصال في أول فتح.'); });
  }
  function aqChapterView(b) {
    VIEW.innerHTML = appbar('العقيدة', '', '#/aq', toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    loadAq().then(function () {
      var bk = aqBook(b);
      if (!bk) { aqFail('#/aq', 'الباب غير موجود.'); return; }
      var h = appbar(bk.title, bk.count + ' بندًا', '#/aq', toolsRow());
      var axes = bk.doctrineAxis || [], routes = bk.doctrineRoute || [];
      if (axes.length) {
        h += '<div class="df-quick">';
        axes.forEach(function (ax, i) {
          var route = routes[i] || ('#/aq/h/' + ax);
          h += '<a class="df-qb" target="_blank" rel="noopener" href="' + BIDA3 + route + '">' +
            '<span class="df-qi">' + I_BOOK + '</span><span>المحور العقيدي</span></a>';
        });
        h += '</div>';
      }
      if (bk.desc) h += '<p class="df-lead">' + esc(bk.desc) + '</p>';
      h += '<div class="df-btn-grid">';
      Object.keys(bk.items).forEach(function (k) {
        var it = bk.items[k];
        h += '<a class="df-bbtn" href="#/aq/' + bk.b + '/' + esc(k) + '">' +
          '<span class="df-bbtn-t">' + esc(it.t) + '</span>' +
          (it.k ? '<span class="df-bbtn-m">' + esc(it.k) + '</span>' : '') + '</a>';
      });
      h += '</div>';
      VIEW.innerHTML = h; bindChrome();
    }).catch(function () { aqFail('#/aq', 'تعذّر تحميل الباب.'); });
  }
  function aqItemView(b, k) {
    VIEW.innerHTML = appbar('البند', '', '#/aq/' + b, toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    loadAq().then(function () {
      var bk = aqBook(b), it = bk && bk.items[k];
      if (!it) { aqFail('#/aq', 'البند غير موجود.'); return; }
      var h = appbar(it.t, bk.title + (it.k ? ' · ' + it.k : ''), '#/aq/' + b, toolsRow());
      h += '<article class="df-art">';
      var secs = [];
      if (it.objection) secs.push({ k: 'obj', t: 'الشبهة', n: 1 });
      if ((it.reply || []).length) secs.push({ k: 'reply', t: 'الرد', n: it.reply.length });
      if ((it.verses || []).length) secs.push({ k: 'verses', t: 'الآيات', n: it.verses.length });
      var sanad = [];
      if (it.fathers) sanad.push(it.fathers);
      if (it.coptic) sanad.push(it.coptic);
      if (sanad.length) secs.push({ k: 'sanad', t: 'السند', n: sanad.length });
      if ((it.more || []).length || (it.other || []).length) secs.push({ k: 'more', t: 'مزيد', n: (it.more || []).length + (it.other || []).length });
      var seq = 0;
      secs.forEach(function (x) { seq++; x.i = seq; });
      if (secs.length > 1) {
        h += '<nav class="df-idx" aria-label="فهرس البند"><span class="df-idx-h">فهرس البند</span>' +
          '<div class="df-idx-row" style="grid-template-columns:repeat(' + secs.length + ',1fr)">';
        secs.forEach(function (x) {
          h += '<button class="df-idxb" type="button" data-goto="df-s' + x.i + '">' +
            '<span>' + esc(x.t) + '</span><span class="df-idxb-n">' + x.n + '</span></button>';
        });
        h += '</div></nav>';
      }
      secs.forEach(function (x) {
        h += '<section class="df-sec" id="df-s' + x.i + '">' + dfSech(x.i, x.t, '');
        if (x.k === 'obj') {
          h += '<p>' + bdi(esc(it.objection)) + '</p>';
        } else if (x.k === 'reply') {
          (it.reply || []).forEach(function (par) { h += '<p class="df-pt">' + bdi(esc(par)) + '</p>'; });
        } else if (x.k === 'verses') {
          h += '<div class="df-vs">';
          (it.verses || []).forEach(function (v) {
            h += '<div class="df-v"><span class="df-vref">' + esc(v.ref || '') + '</span><span class="df-vt">' + esc(v.text || '') + '</span>' +
              (v.note ? '<span class="df-vn">' + esc(v.note) + '</span>' : '') + '</div>';
          });
          h += '</div>';
        } else if (x.k === 'sanad') {
          sanad.forEach(function (f) {
            h += '<div class="df-father"><div class="df-fh">' + esc(f.who || '') +
              (f.book ? ' — ' + esc(f.book) : '') + (f.loc ? ' · ' + esc(f.loc) : '') + '</div>';
            if (f.quote) h += '<blockquote class="df-fq">' + esc(f.quote) + '</blockquote>';
            if (f.src) h += '<a class="df-open" target="_blank" rel="noopener" href="' + esc(f.src) + '">المصدر</a>';
            h += '</div>';
          });
        } else if (x.k === 'more') {
          var mm = (it.more || []).concat(it.other || []);
          h += '<ul class="df-more">';
          mm.forEach(function (m) { h += '<li>' + esc(typeof m === 'string' ? m : (m.t || m.title || '')) + '</li>'; });
          h += '</ul>';
        }
        h += '</section>';
      });
      h += '</article>';
      VIEW.innerHTML = h; bindChrome();
      Array.prototype.forEach.call(VIEW.querySelectorAll('[data-goto]'), function (btn) {
        btn.onclick = function () {
          var t = document.getElementById(btn.getAttribute('data-goto'));
          if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
      });
    }).catch(function () { aqFail('#/aq', 'تعذّر تحميل البند.'); });
  }

  /* ---------- router ---------- */
  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var p = h.split('/').filter(Boolean);
    lastRoute = h;
    loadCore().then(function () {
      return CU_FIRST_PAINT ? backgroundAdd().then(function () { CU_FIRST_PAINT = false; }) : null;
    }).then(function () {
      /* ٣١ ديسمبر ٢٠٢٦: لو المستخدم غيّر الصفحة قبل ما loadCore يخلص، السلسلة القديمة
         كانت بترسم الرئيسية فوق الصفحة الجديدة (العيب: #/bd بيفضل فيه محتوى الرئيسية).
         بنتأكد إن المسار لسه هو نفسه قبل أي رسم. */
      if ((location.hash || '#/').replace(/^#\/?/, '') !== h) return;
      if (!p.length) { OPEN_AXIS = null; homeView(); return; }
      if (p[0] === 'a' && p[1]) {
        OPEN_AXIS = +p[1]; OPEN_BOOK = null; homeView();
        var axy = curState().dfaAxis;
        if (axy && typeof axy.y === 'number') { try { window.scrollTo(0, axy.y); } catch (e) { } }
        else { var pn = document.getElementById('dfpanel'); if (pn && pn.scrollIntoView) pn.scrollIntoView({ block: 'start' }); }
        return;
      }
      if (p[0] === 'i' && p[1] && p[2]) { itemView(p[1], p[2]); return; }
      if (p[0] === 's') { searchView(); return; }
      if (p[0] === 'about') { aboutView(); return; }
      if (p[0] === 'sproul') { sproulView(); return; }
      if (p[0] === 'aq') {
        if (p.length === 1) { aqHomeView(); return; }
        if (p.length === 2) { aqChapterView(p[1]); return; }
        aqItemView(p[1], p[2]); return;
      }
      if (p[0] === 'bd') {
        if (p.length === 1) { bdHomeView(); return; }
        if (p[1] === 'about') { bdDocView('intro'); return; }
        if (p[1] === 'guide') { bdDocView('guide'); return; }
        if (p[1] === 'i' && p[2]) { bdItemView(p[2]); return; }
        bdBranchView(p[1]); return;
      }
      if (p[0] === 'v') {
        if (p.length === 1) verseBooksView();
        else if (p.length === 2) verseChaptersView(p[1]);
        else verseChapterView(p[1], p[2]);
        return;
      }
      homeView();
    }).catch(function () {
      VIEW.innerHTML = '<div class="df-box">تعذّر تحميل التطبيق. تأكد من الاتصال في أول فتح.</div>';
    });
  }
  window.addEventListener('hashchange', function () { window.scrollTo(0, 0); route(); });
  /* ٢٤ ديسمبر ٢٠٢٦ (D-03): رجوع المتصفح (أو زر الواجهة) من بند لصفحة الرئيسية
     بيفتح نفس المحور تاني — بنقرا أصل البند من الشاشة اللي لسه معروضة. */
  window.addEventListener('popstate', function () {
    var h = location.hash || '#/';
    var o = DF_ORIGIN;
    if (!o) { try { o = JSON.parse(sessionStorage.getItem('dfa.from') || 'null'); } catch (e) { o = null; } }
    if (o && o.axisId && (h === '#/' || h === '')) {
      try { sessionStorage.setItem('dfa.axrestore', JSON.stringify({ axisId: String(o.axisId), y: o.y || 0 })); } catch (e) { }
    }
  });
  applySettings();

  /* ١٧ ديسمبر ٢٠٢٦: لو المستخدم غيّر وضع النظام والتطبيق مفتوح، نعيد التطبيق فورًا
     (applySettings بيقرا إعداد النظام لو مفيش اختيار متخزّن). */
  try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',function(){applySettings();});}catch(e){}
  route();
})();

/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر) */
(function () {
  var SEL = '.df-vt';
  function mark() {
    var els = document.querySelectorAll(SEL), i, j, el, r, rects, tops, n, t;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      if (el.classList.contains('p-none')) continue;
      if (el.hasAttribute('data-vlong')) el.removeAttribute('data-vlong');
      r = document.createRange(); r.selectNodeContents(el);
      rects = r.getClientRects(); tops = {}; n = 0;
      for (j = 0; j < rects.length; j++) {
        if (rects[j].height > 0) { t = Math.round(rects[j].top); if (!tops[t]) { tops[t] = 1; n++; } }
      }
      if (n > 3) el.setAttribute('data-vlong', '');
    }
  }
  var timer;
  function later() { clearTimeout(timer); timer = setTimeout(mark, 80); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
  window.addEventListener('resize', later);
  window.addEventListener('hashchange', later);
  document.addEventListener('click', later, true);
  try { new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
/* أبونا ٢٤ ديسمبر ٢٠٢٦: البكرة بدل أزرار + و− (بكرة مشتركة shared/ui/wheel.js) */
(function(){ if(!window.BAWWhl) return; var t=null;
  function run(){ if(t) return; t=setTimeout(function(){ t=null; BAWWhl.init(document, function(k,v){ if(window.__bawApply) window.__bawApply(k,v); }); }, 60); }
  try{ new MutationObserver(run).observe(document.body,{childList:true,subtree:true}); }catch(e){}
  run();
})();
})();