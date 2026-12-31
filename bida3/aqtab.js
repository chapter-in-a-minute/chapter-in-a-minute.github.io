/* ═══ تاب «العقيدة» داخل «بدع وهرطقات» — شاشة بنفس شكل الدفاعيات ═══
   ١٩ ديسمبر ٢٠٢٦ · دمج تطبيق العقيدة داخل التاب: عشرة أبواب بنفس الترتيب والروابط.
   كل المسارات تحت #/aq، وكل التنسيق محصور تحت .aqt */
(function () {
  'use strict';
  var VIEW = document.getElementById('view');
  var K_SET = 'bida3.settings', K_LAST = 'bida3.aq.last';
  var AQ = null, AQ_LOAD = null, BAB = {}, B3 = null, B3_LOAD = null, B3T = [], ADD = null;

  function ea(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function sysDark() { try { return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; } }
  function settings() {
    var s = load(K_SET, null) || {};
    if (s.night == null) s.night = sysDark();
    if (!s.fs) s.fs = 100;
    return s;
  }
  function applySettings(s) {
    document.documentElement.setAttribute('data-theme', s.night ? 'night' : 'day');
    document.documentElement.style.setProperty('--fs', String(s.fs || 100));
  }
  function setSettings(s) { save(K_SET, s); applySettings(s); }

  /* B5: بلوك خطأ موحّد — إعادة المحاولة تخصّ البند الفاشل وحده */
  function errBox() {
    return '<div class="empty bd-err">'
      + '<p class="bd-err-t">تعذّر تحميل الموضوع</p>'
      + '<div class="bd-err-btns">'
      + '<button type="button" class="bd-retry">إعادة المحاولة</button>'
      + '<a class="bd-err-idx" href="#/aq">العودة للفهرس</a>'
      + '</div></div>';
  }
  function wireErr(retry) {
    var rb = VIEW.querySelector('.bd-retry');
    if (!rb) return;
    rb.onclick = function () {
      if (rb.disabled) return;
      rb.disabled = true; rb.textContent = 'جارٍ المحاولة…';
      retry();
    };
  }

  function getJSON(url) {
    return fetch(url, { cache: 'default' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
    });
  }

  /* توزيع بنود «بدع وهرطقات» على أبواب العقيدة — عشان مفيش بند يضيع */
  var TOPIC_BAB = {
    't-god': 1, 't-trinity': 1, 't-incarnation': 2, 't-spirit': 3, 't-creation': 4,
    't-redemption': 5, 't-scripture': 6, 't-church': 6, 't-sacraments': 7,
    't-mary': 8, 't-saints': 8, 't-resurrection': 9, 't-eschata': 9
  };
  function b3Bab(it) { var b = TOPIC_BAB[it.topic]; return b ? b : 10; }

  function loadAQ() {
    if (AQ) return Promise.resolve(AQ);
    if (AQ_LOAD) return AQ_LOAD;
    AQ_LOAD = getJSON('data/aq/index.json').then(function (j) { AQ = j; return j; });
    return AQ_LOAD;
  }
  function loadB3() {
    if (B3) return Promise.resolve(B3);
    if (B3_LOAD) return B3_LOAD;
    B3_LOAD = getJSON('data/index.json').then(function (j) {
      B3 = (j.items || []).filter(function (x) { return x.branch === 'aqida'; });
      B3T = (j.topics || []).slice();
      return B3;
    }).catch(function () { B3 = []; return B3; });
    return B3_LOAD;
  }
  function loadAdd() {
    if (ADD) return Promise.resolve(ADD);
    return fetch('data/aqtab-add.json', { cache: 'reload' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (a) { ADD = a || {}; return ADD; });
  }
  function babData(n) {
    if (BAB[n]) return Promise.resolve(BAB[n]);
    return getJSON('data/aq/bab/' + n + '.json').then(function (j) { BAB[n] = j; return j; });
  }

  var I_BACK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';
  var I_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.6"/><path d="M16 16l4.4 4.4"/></svg>';
  var I_BOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5.5C10.4 4.3 8.3 3.8 5 3.9v14.3c3.3-.1 5.4.4 7 1.6 1.6-1.2 3.7-1.7 7-1.6V3.9c-3.3-.1-5.4.4-7 1.6Z"/><path d="M12 5.5v14.3"/></svg>';
  var I_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4"/><circle cx="12" cy="8" r=".9" fill="currentColor" stroke="none"/></svg>';
  /* ٢٦ ديسمبر ٢٠٢٦: زر الوضع بقى SVG (شمس/قمر) زي الإصحاح والأجبية بدل الحرف ☾ —
     والحرف ماكانش بيتغيّر مع الوضع. التبديل بقى بالـCSS على data-theme. */
  var I_SUN_AQ = '<svg class="i-sun" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"></circle><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"></path></svg>';
  var I_MOON_AQ = '<svg class="i-moon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"></path></svg>';

  function curtain(back) {
    var s = settings();
    return '<div class="aqt-cur">' +
      '<a class="aqt-bk" href="' + (back || '#/') + '" aria-label="رجوع">' + I_BACK + '</a>' +
      '<span class="aqt-name">عقيدتنا الأرثوذكسية</span>' +
      '<div class="aqt-tools">' +
      '<button class="aqt-tb" type="button" data-aq="fsm" aria-label="تصغير الخط">A−</button>' +
      '<button class="aqt-tb" type="button" data-aq="fsp" aria-label="تكبير الخط">A+</button>' +
      '<button class="aqt-tb aqt-thm" type="button" data-aq="night" aria-label="تغيير الوضع">' + I_SUN_AQ + I_MOON_AQ + '</button>' +
      '</div></div>';
  }
  function bindChrome(root) {
    var r = root || VIEW;
    [].forEach.call(r.querySelectorAll('[data-aq]'), function (b) {
      b.onclick = function () {
        var s = settings(), a = b.getAttribute('data-aq');
        if (a === 'night') s.night = !s.night;
        else if (a === 'fsp') s.fs = Math.min(160, (s.fs || 100) + 8);
        else if (a === 'fsm') s.fs = Math.max(80, (s.fs || 100) - 8);
        setSettings(s);
        /* الأيقونة بتتبدّل من CSS مع data-theme — ما نلمسش الـSVG بالـtextContent */
        if (a === 'night' && !b.querySelector('svg')) b.textContent = (s.night ? '☀' : '☾');
      };
    });
    [].forEach.call(r.querySelectorAll('[data-aqgo]'), function (b) {
      b.onclick = function () { location.hash = b.getAttribute('data-aqgo'); };
    });
  }

  /* ---------------- الرئيسية: عشرة أبواب ---------------- */
  /* ١٩ ديسمبر ٢٠٢٦: شبكة الأبواب كانت بتقرا AQ.bab وده مش موجود في data/aq/index.json
     (الملف شكله {items})، فالشبكة كانت بتطلع فاضية. الأبواب الـ١٥ بقت من ملفات data/aq/bab. */
  var BABS = [{"id": 1, "title": "الثالوث القدوس", "n": 14}, {"id": 2, "title": "المسيح", "n": 14}, {"id": 3, "title": "الروح القدس", "n": 14}, {"id": 4, "title": "الخلق والسقوط", "n": 70}, {"id": 5, "title": "الخلاص", "n": 13}, {"id": 6, "title": "الكنيسة", "n": 50}, {"id": 7, "title": "الأسرار السبعة", "n": 50}, {"id": 8, "title": "العذراء والقديسون", "n": 66}, {"id": 9, "title": "الحياة الأبدية", "n": 40}, {"id": 10, "title": "الدفاع العقائدي", "n": 85}, {"id": 11, "title": "الآب", "n": 16}, {"id": 12, "title": "الطقوس والليتورجيا", "n": 43}, {"id": 13, "title": "الكتاب المقدس والتقليد", "n": 35}, {"id": 14, "title": "علم النفس الأرثوذكسي والجهاد الروحي", "n": 35}, {"id": 15, "title": "الأخلاق والحياة المسيحية", "n": 40}];

  function home() {
    var last = load(K_LAST, null);
    var h = curtain('#/');
    h += '<div class="aqt-head">' +
      '<img src="icons/icon-192.png" alt="" width="72" height="72">' +
      '<h1>عقيدتنا الأرثوذكسية</h1>' +
      '<p>محاور العقيدة القبطية الأرثوذكسية — من الكتاب والآباء وكتّاب كنيستنا، وأبواب العقيدة الـ15 (585 بندًا) تحتها.</p>' +
      '</div>';
    if (last && last.t && (last.b || last.id)) {
      var href = last.b ? ('#/aq/i/' + last.b + '/' + ea(last.k)) : ('#/aq/h/' + ea(last.id));
      h += '<a class="aqt-last" href="' + href + '"><b>متابعة القراءة</b><span>' + ea(last.t) + '</span>' +
        (last.bn ? '<small>' + ea(last.bn) + '</small>' : '') + '</a>';
    }
    h += '<div class="aqt-quick">' +
      '<button class="aqt-qb" type="button" data-aqgo="#/aq/s">' + I_SEARCH + '<span>بحث في العقيدة</span></button>' +
      '<button class="aqt-qb" type="button" data-aqgo="#/aq/v">' + I_BOOK + '<span>الآيات بحسب الأسفار</span></button>' +
      '<button class="aqt-qb" type="button" data-aqgo="#/aq/about">' + I_INFO + '<span>عن التطبيق</span></button>' +
      '</div>';
    /* ٣١ ديسمبر ٢٠٢٦ (قرار أبونا): الـ٥٨٥ بندًا رجعوا هنا — التاب بتاعهم. الأبواب الـ١٥
       بتفتح من #/aq/b/<n>، والبنود من #/aq/i/<n>/<key> (نفس البيانات data/aq/bab). */
    h += '<div class="aqt-grid" id="aqgrid">';
    var byT = {}, order = [];
    (B3 || []).forEach(function (x) {
      var t = x.topic || '';
      if (!byT[t]) { byT[t] = []; order.push(t); }
      byT[t].push(x);
    });
    var tName = {};
    (B3T || []).forEach(function (t) { tName[t.id] = t.title || t.name || t.id; });
    order.forEach(function (t) {
      var list = byT[t];
      h += '<div class="aqt-th">' + ea(tName[t] || 'محاور') + ' · ' + list.length + '</div>';
      list.forEach(function (it, i) {
        h += '<a class="aqt-card" href="#/aq/h/' + ea(it.id) + '">' +
          '<span class="aqt-num">' + (i + 1) + '</span>' +
          '<span class="aqt-ct">' + ea(it.short || it.title) + '</span>' +
          (it.title && it.short && it.title !== it.short ? '<span class="aqt-cm">' + ea(it.title) + '</span>' : '') +
          '</a>';
      });
    });
    h += '</div>';
    h += '<div class="aqt-th">أبواب العقيدة · ١٥ بابًا · 585 بندًا</div>';
    h += '<div class="aqt-grid">';
    BABS.forEach(function (b) {
      h += '<a class="aqt-card" href="#/aq/b/' + b.id + '"><span class="aqt-num">' + b.n + '</span>' +
        '<span class="aqt-ct">' + ea(b.title) + '</span></a>';
    });
    h += '</div>';
    h += '<a class="aqt-card aqt-spcard" href="#/aq/sproul"><span class="aqt-num">RC</span><span class="aqt-ct">آر سي سبرول</span><span class="aqt-cm">18 اقتباسًا مشتركة</span></a>';
    h += '<div class="aqt-foot">تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم</div>';
    VIEW.classList.add('aqt');
    VIEW.innerHTML = h;
    bindChrome();
  }

  /* ---------------- الباب: بنوده ---------------- */
  function babView(n) {
    var h = curtain('#/aq');
    VIEW.classList.add('aqt');
    VIEW.innerHTML = h + '<div class="aqt-empty">جارٍ التحميل…</div>';
    bindChrome();
    Promise.all([loadB3(), babData(n)]).then(function (r) {
      var d = r[1], items = d.items || {};
      var keys = Object.keys(items);
      var extra = (B3 || []).filter(function (x) { return b3Bab(x) === +n; });
      var info = null;
      (AQ.bab || []).forEach(function (b) { if (+b.id === +n) info = b; });
      var out = curtain('#/aq');
      out += '<div class="aqt-head"><h1>' + ea(d.title || (info && info.title) || '') + '</h1>' +
        (d.desc || (info && info.desc) ? '<p>' + ea(d.desc || info.desc) + '</p>' : '') + '</div>';
      out += '<div class="aqt-panel"><div class="aqt-ph">' + keys.length + ' بندًا' + (extra.length ? ' · ' + extra.length + ' بندًا من التطبيق' : '') + '</div>';
      out += '<div class="aqt-grid">';
      keys.forEach(function (k, i) {
        var it = items[k];
        out += '<a class="aqt-card" href="#/aq/i/' + n + '/' + encodeURIComponent(k) + '">' +
          '<span class="aqt-num">' + (i + 1) + '</span>' +
          '<span class="aqt-ct">' + ea(it.t || '') + '</span>' +
          (it.k ? '<span class="aqt-cm">' + ea(it.k) + '</span>' : '') + '</a>';
      });
      extra.forEach(function (it, i) {
        out += '<a class="aqt-card" href="#/aq/h/' + ea(it.id) + '">' +
          '<span class="aqt-num">' + (keys.length + i + 1) + '</span>' +
          '<span class="aqt-ct">' + ea(it.short || it.title) + '<span class="aqt-new">من التطبيق</span></span>' +
          (it.era ? '<span class="aqt-cm">' + ea(it.era) + '</span>' : '') + '</a>';
      });
      out += '</div></div>';
      VIEW.innerHTML = out;
      bindChrome();
    }).catch(function () {
      VIEW.innerHTML = curtain('#/aq') + '<div class="aqt-empty">تعذّر تحميل الباب. أعد المحاولة.</div>';
      bindChrome();
    });
  }

  /* ---------------- صفحة بند العقيدة ---------------- */
  function longText(t) { return String(t || '').length > 170; }
  function verseCard(v) {
    return '<div class="aqt-vs"><span class="aqt-vref">' + ea(v.ref || '') + '</span>' +
      '<span class="aqt-vt' + (longText(v.text) ? ' vlong' : '') + '">' + ea(v.text || '') + '</span>' +
      (v.note ? '<span class="aqt-vnote">' + ea(v.note) + '</span>' : '') + '</div>';
  }
  function witness(deg, w) {
    if (!w || !w.quote) return '';
    var names = { fathers: 'من الآباء', coptic: 'من كتّاب كنيستنا' };
    var h = '<div class="aqt-q"><span class="aqt-tier">' + names[deg] + '</span>';
    h += '<div class="aqt-qh"><b>' + ea(w.who || '') + '</b></div>';
    h += '<blockquote><p>«' + ea(w.quote) + '»</p></blockquote>';
    var attr = [w.book ? '«' + w.book + '»' : '', w.loc || ''].filter(Boolean).join('، ');
    if (attr) h += '<p class="aqt-attr">' + ea(attr) + '</p>';
    if (w.src) h += '<p class="aqt-src">المصدر: <a href="' + ea(w.src) + '" target="_blank" rel="noopener noreferrer">النص في مصدره</a></p>';
    if (w.note) h += '<p class="aqt-attr">' + ea(w.note) + '</p>';
    return h + '</div>';
  }
  function aqItemView(n, key) {
    VIEW.classList.add('aqt');
    VIEW.innerHTML = curtain('#/aq/b/' + n) + '<div class="aqt-empty">جارٍ التحميل…</div>';
    bindChrome();
    babData(n).then(function (d) {
      var it = (d.items || {})[key];
      if (!it) throw new Error('missing');
      var info = null;
      (AQ.bab || []).forEach(function (b) { if (+b.id === +n) info = b; });
      var h = '<div class="aqt-bar"><a class="aqt-bk" href="#/aq/b/' + n + '" aria-label="رجوع">›</a>' +
        '<span class="aqt-bt">' + ea(info ? info.title : '') + '</span></div>';
      h += '<article class="aqt-art"><h2>' + ea(it.t || '') + '</h2>';
      if (it.k) h += '<div class="aqt-chips"><span class="aqt-chip"><b>' + ea(it.k) + '</b></span></div>';
      if (it.objection) h += '<div class="aqt-blk"><h4>الاعتراض</h4><p>' + ea(it.objection) + '</p></div>';
      if ((it.reply || []).length) {
        h += '<div class="aqt-sec">الرد</div><div class="aqt-blk">';
        it.reply.forEach(function (p) { h += '<p>' + ea(p) + '</p>'; });
        h += '</div>';
      }
      if ((it.verses || []).length) {
        h += '<div class="aqt-sec">الآيات</div>';
        it.verses.forEach(function (v) { h += verseCard(v); });
      }
      h += witness('fathers', it.fathers);
      h += witness('coptic', it.coptic);
      if ((it.more || []).length) {
        h += '<div class="aqt-sec">للاستزادة</div><div class="aqt-blk"><ul class="aqt-more">';
        it.more.forEach(function (m) { h += '<li>' + ea(m) + '</li>'; });
        h += '</ul></div>';
      }
      if (it.note) h += '<div class="aqt-blk"><small>' + ea(it.note) + '</small></div>';
      h += '</article>';
      VIEW.innerHTML = h;
      bindChrome();
      save(K_LAST, { b: n, k: key, t: it.t, bn: info ? info.title : '' });
    }).catch(function () {
      VIEW.innerHTML = curtain('#/aq') + errBox();
      wireErr(function () { aqItemView(n, key); });
      bindChrome();
    });
  }

  /* ---------------- صفحة بند «بدع وهرطقات» ---------------- */
  function quoteCard(t) {
    var tiers = { fathers: 'من الآباء', coptic: 'من كتّاب كنيستنا', other: 'من كنائس أخرى — للاستئناس' };
    var h = '<div class="aqt-q">';
    if (t.tier && tiers[t.tier]) h += '<span class="aqt-tier">' + ea(tiers[t.tier]) + '</span>';
    h += '<div class="aqt-qh"><b>' + ea(t.k || '') + '</b>' + (t.ref ? '<span>' + ea(t.ref) + '</span>' : '') + '</div>';
    h += '<blockquote><p>«' + ea(t.quote) + '»</p></blockquote>';
    var attr = [t.father, t.work, t.range].filter(Boolean).join(' · ');
    if (attr) h += '<p class="aqt-attr">' + ea(attr) + '</p>';
    if (t.src) h += '<p class="aqt-src">المصدر: <a href="' + ea(t.src) + '" target="_blank" rel="noopener noreferrer">' + ea(t.srcName || 'النص في مصدره') + '</a></p>';
    return h + '</div>';
  }

  /* فهرس محتويات المقال — على الشاشات الواسعة بس، وبيتابع القسم الظاهر */
  function tocBuild(root){
    var art = root.querySelector('.aqt-art');
    if (!art) return;
    var secs = [].slice.call(art.querySelectorAll('.aqt-sec'));
    if (secs.length < 2) return;
    var nav = document.createElement('nav');
    nav.className = 'aqt-toc';
    nav.setAttribute('aria-label', 'محتويات المقال');
    var h = '<b>المحتويات</b>';
    secs.forEach(function (s, i) {
      var id = 'aqsec-' + i;
      s.id = id;
      var t = (s.textContent || '').trim();
      if (!t) return;
      h += '<a href="#" data-sec="' + id + '">' + ea(t) + '</a>';
    });
    nav.innerHTML = h;
    art.parentNode.insertBefore(nav, art);
    nav.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a') : null;
      if (!a) return;
      e.preventDefault();
      var el = document.getElementById(a.getAttribute('data-sec'));
      if (!el) return;
      el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
      el.scrollIntoView({ behavior: (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'auto' : 'smooth', block: 'start' });
    });
    if ('IntersectionObserver' in window) {
      var links = [].slice.call(nav.querySelectorAll('a'));
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('data-sec') === en.target.id ? 'true' : 'false'); });
        });
      }, { rootMargin: '-90px 0px -60% 0px', threshold: 0 });
      secs.forEach(function (s) { io.observe(s); });
    }
  }

  function b3ItemView(id) {
    VIEW.classList.add('aqt');
    VIEW.innerHTML = curtain('#/aq') + '<div class="aqt-empty">جارٍ التحميل…</div>';
    bindChrome();
    getJSON('data/items/' + id + '.json').then(function (d) {
      var patch = (ADD && ADD.patches && ADD.patches[id]) || null;
      if (patch) { for (var pk in patch) d[pk] = patch[pk]; }
      var h = '<div class="aqt-bar"><a class="aqt-bk" href="#/aq/b/' + b3Bab(d) + '" aria-label="رجوع">›</a>' +
        '<span class="aqt-bt">' + ea(d.short || d.title || '') + '</span></div>';
      h += '<article class="aqt-art"><h2>' + ea(d.title || '') + '</h2>';
      var boxes = (d.head && d.head.boxes) || [];
      if (boxes.length) {
        h += '<div class="aqt-chips">';
        boxes.forEach(function (b) { h += '<span class="aqt-chip"><b>' + ea(b.k) + '</b> ' + ea(b.v) + '</span>'; });
        h += '</div>';
      }
      if (d.lead) h += '<p class="aqt-lead">' + ea(d.lead) + '</p>';
      (d.sections || []).forEach(function (s) {
        h += '<div class="aqt-sec">' + ea(s.title || '') + '</div>';
        (s.tiles || []).forEach(function (t) {
          if (t.verses && t.verses.length) { t.verses.forEach(function (v) { h += verseCard(v); }); return; }
          if (t.quote) { h += quoteCard(t); return; }
          h += '<div class="aqt-blk">' + (t.k ? '<h4>' + ea(t.k) + '</h4>' : '');
          var body = t.body; if (typeof body === 'string') body = [body];
          (body || []).forEach(function (p) { h += '<p>' + ea(p) + '</p>'; });
          if (t.note) h += '<small>' + ea(t.note) + '</small>';
          h += '</div>';
        });
      });
      if (d.med && d.med.length) {
        h += '<div class="aqt-sec">تأملات</div>';
        d.med.forEach(function (x) {
          h += '<div class="aqt-blk"><h4>' + ea(x.h) + '</h4>';
          var xp = x.p; if (typeof xp === 'string') xp = [xp]; (xp || []).forEach(function (p) { h += '<p>' + ea(p) + '</p>'; });
          h += '</div>';
        });
      }
      if (d.goal && (d.goal.text || d.goal.direction)) {
        h += '<div class="aqt-sec">الهدف</div><div class="aqt-blk">';
        if (d.goal.text) h += '<p>' + ea(d.goal.text) + '</p>';
        if (d.goal.direction) h += '<small>' + ea(d.goal.direction) + '</small>';
        h += '</div>';
      }
      if (d.sermon && d.sermon.items && d.sermon.items.length) {
        h += '<div class="aqt-sec">العظة' + (d.sermon.title ? ': ' + ea(d.sermon.title) : '') + '</div>';
        d.sermon.items.forEach(function (x) {
          h += '<div class="aqt-blk"><h4>' + ea(x.h) + '</h4>';
          var xp = x.p; if (typeof xp === 'string') xp = [xp]; (xp || []).forEach(function (p) { h += '<p>' + ea(p) + '</p>'; });
          h += '</div>';
        });
      }
      if (d.sourceNote) h += '<div class="aqt-blk"><h4>المصادر</h4><small>' + ea(d.sourceNote) + '</small></div>';
      h += '</article>';
      VIEW.innerHTML = h;
      bindChrome();
      tocBuild(VIEW);
      save(K_LAST, { id: id, t: d.short || d.title });
    }).catch(function () {
      VIEW.innerHTML = curtain('#/aq') + errBox();
      wireErr(function () { b3ItemView(id); });
      bindChrome();
    });
  }

  /* ---------------- البحث ---------------- */
  function norm(s) {
    return String(s == null ? '' : s).replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  }
  function searchView() {
    VIEW.classList.add('aqt');
    VIEW.innerHTML = curtain('#/aq') +
      '<div class="aqt-head"><h1>بحث في العقيدة</h1><p>ابحث في عناوين كل بنود الأبواب الخمسة عشر.</p></div>' +
      '<div class="aqt-sbox">' + I_SEARCH +
      '<input id="aqq" type="search" inputmode="search" autocomplete="off" placeholder="اكتب كلمة من عنوان البند" aria-label="بحث">' +
      '</div><div class="aqt-panel" id="aqres"><div class="aqt-empty">اكتب كلمة للبحث.</div></div>';
    bindChrome();
    var inp = document.getElementById('aqq'), res = document.getElementById('aqres');
    function run() {
      var q = norm(inp.value).trim();
      if (!q) { res.innerHTML = '<div class="aqt-empty">اكتب كلمة للبحث.</div>'; return; }
      var hits = [];
      (AQ.items || []).forEach(function (x) {
        if (norm(x.t).indexOf(q) >= 0) hits.push({ h: '#/aq/i/' + x.b + '/' + encodeURIComponent(x.k), t: x.t });
      });
      (B3 || []).forEach(function (x) {
        if (norm((x.title || '') + ' ' + (x.short || '')).indexOf(q) >= 0) hits.push({ h: '#/aq/h/' + x.id, t: x.short || x.title });
      });
      if (!hits.length) { res.innerHTML = '<div class="aqt-empty">لا نتيجة. جرّب كلمة أقصر.</div>'; return; }
      var out = '<div class="aqt-ph">' + hits.length + ' نتيجة</div><div class="aqt-grid">';
      hits.slice(0, 90).forEach(function (x, i) {
        out += '<a class="aqt-card" href="' + x.h + '"><span class="aqt-num">' + (i + 1) + '</span>' +
          '<span class="aqt-ct">' + ea(x.t) + '</span></a>';
      });
      res.innerHTML = out + '</div>';
    }
    inp.addEventListener('input', run);
    setTimeout(function () { try { inp.focus(); } catch (e) { } }, 60);
  }

  /* ---------------- الآيات بحسب الأسفار / عن التطبيق ---------------- */
  function versesView() {
    var h = curtain('#/aq');
    h += '<div class="aqt-head"><h1>الآيات بحسب الأسفار</h1><p>اختر بابًا لترى بنوده وآياته.</p></div>';
    h += '<div class="aqt-panel"><div class="aqt-grid">';
    (AQ.bab || []).forEach(function (b, i) {
      h += '<a class="aqt-card" href="#/aq/b/' + b.id + '"><span class="aqt-num">' + (i + 1) + '</span>' +
        '<span class="aqt-ct">' + ea(b.title) + '</span><span class="aqt-cm">' + b.n + ' بندًا</span></a>';
    });
    h += '</div></div>';
    VIEW.classList.add('aqt');
    VIEW.innerHTML = h;
    bindChrome();
  }
  /* ٢٠٢٦-١٢-٢٠ (قرار أبونا ٢): قسم «آر سي سبرول» — المشترك فقط، reformed، منفصل عن الآباء وعن القمص تادرس */
  var SP = null;
  function sproulView() {
    VIEW.classList.add('aqt');
    VIEW.innerHTML = curtain('#/aq') + '<div class="aqt-empty">جارٍ التحميل…</div>';
    bindChrome();
    (SP ? Promise.resolve(SP) : getJSON('data/aq/sproul.json').then(function (j) { SP = j; return j; }))
      .then(function (d) {
        var n = 0; (d.axes || []).forEach(function (a) { n += (a.quotes || []).length; });
        var h = '<div class="aqt-bar"><a class="aqt-bk" href="#/aq" aria-label="رجوع">›</a><span class="aqt-bt">آر سي سبرول</span></div>';
        h += '<div class="aqt-head"><h1>آر سي سبرول</h1><span class="aqt-spb">reformed</span>' +
             '<p class="aqt-spn">قسم منفصل باسمه ومصدره، مكتوب فيه أنه reformed؛ غير مدموج مع الآباء ولا مع القمص تادرس يعقوب ملطي.</p>' +
             '<p class="aqt-spn">المشترك فقط — النقاط المتفق عليها مع التعليم الأرثوذكسي · ' + n + ' اقتباسًا في ' + (d.axes || []).length + ' نقاط.</p></div>';
        (d.axes || []).forEach(function (a) {
          h += '<div class="aqt-blk"><div class="aqt-lbl">' + ea(a.title || '') + '</div>';
          (a.quotes || []).forEach(function (q) {
            h += '<article class="aqt-spq"><p class="aqt-spt">' + ea(q.title || '') + '</p>' +
                 '<p class="aqt-spa">' + ea(q.ar || '') + '</p>' +
                 (q.en ? '<p class="aqt-spe" dir="ltr" lang="en">' + ea(q.en) + '</p>' : '') +
                 '<p class="aqt-spr" dir="ltr">' + ea(q.ref_book || '') + (q.ref_locator ? ' · ' + ea(q.ref_locator) : '') + '</p>' +
                 (q.why ? '<p class="aqt-spw">' + ea(q.why) + '</p>' : '') + '</article>';
          });
          h += '</div>';
        });
        if ((d.excluded || []).length) {
          h += '<div class="aqt-blk"><div class="aqt-lbl">نقاط خلافية عند الأرثوذكسية — مسجّلة بالاسم، بلا اقتباس</div><ul class="aqt-exc">';
          d.excluded.forEach(function (x) { h += '<li>' + ea(typeof x === 'string' ? x : (x.title || x.name || '')) + '</li>'; });
          h += '</ul></div>';
        }
        VIEW.innerHTML = curtain('#/aq') + h;
        bindChrome();
      })
      .catch(function () {
        VIEW.innerHTML = curtain('#/aq') + '<div class="aqt-empty">تعذّر تحميل القسم.</div>';
        bindChrome();
      });
  }

  function aboutView() {
    VIEW.classList.add('aqt');
    VIEW.innerHTML = curtain('#/aq') +
      '<div class="aqt-head"><h1>عن التطبيق</h1></div>' +
      '<div class="aqt-art"><div class="aqt-blk">' +
      '<p>تاب «العقيدة»: العقيدة القبطية الأرثوذكسية في خمسة عشر بابًا — الثالوث، والمسيح، والروح القدس، والخلق والسقوط، والخلاص، والكنيسة، والأسرار السبعة، والعذراء والقديسون، والحياة الأبدية، والدفاع العقائدي، والآب، والطقوس والليتورجيا، والكتاب المقدس والتقليد، وعلم النفس الأرثوذكسي والجهاد الروحي، والأخلاق والحياة المسيحية.</p>' +
      '<p>لكل بند سؤاله أو اعتراضه، والرد، وآيات فان دايك، وشاهد حرفي من الآباء بمرجعه، وشاهد من كتّاب كنيستنا. والنصوص منقولة حرفيًا بمراجعها من st-takla.org وcoptic-treasures.com وnewadvent.org وochorus.com، ولم يُكتب اقتباس من الذاكرة.</p>' +
      '<p>تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم.</p>' +
      '</div></div>';
    bindChrome();
  }

  window.addEventListener('scroll', function () {
    var el = VIEW && VIEW.querySelector('.aqt');
    if (!el) return;
    el.classList.toggle('aqt-scrolled', (window.pageYOffset || 0) > 24);
  }, { passive: true });

  function take(hash) {
    var h = String(hash || '').replace(/^#\/?/, '');
    if (h.indexOf('aq') !== 0) return false;
    var p = h.split('/').filter(Boolean);
    applySettings(settings());
    Promise.all([loadAQ(), loadB3(), loadAdd()]).then(function () {
      if (p[1] === 'i' && p[2] && p[3]) { aqItemView(p[2], decodeURIComponent(p[3])); return; }
      if (p[1] === 'h' && p[2]) { b3ItemView(decodeURIComponent(p[2])); return; }
      if (p[1] === 'b' && p[2]) { babView(p[2]); return; }
      if (p[1] === 's') { searchView(); return; }
      if (p[1] === 'v') { versesView(); return; }
      if (p[1] === 'about') { aboutView(); return; }
      if (p[1] === 'sproul') { sproulView(); return; }
      home();
    }).catch(function () {
      VIEW.classList.add('aqt');
      VIEW.innerHTML = '<div class="aqt-empty">تعذّر تحميل تاب العقيدة. تأكد من الاتصال في أول فتح.</div>';
    });
    return true;
  }
  window.AQTAB = { take: take, clear: function () { try { VIEW.classList.remove('aqt'); VIEW.classList.remove('aqt-scrolled'); } catch (e) { } } };
})();
