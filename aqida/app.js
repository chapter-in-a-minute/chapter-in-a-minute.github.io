/* العقيدة — تطبيق العقيدة القبطية الأرثوذكسية على بناء البصخة (نفس بناء الدفاعيات وبدع وهرطقات) */
(function () {
  'use strict';
  var VIEW = document.getElementById('view');
  var K_SET = 'aq.settings', K_MARK = 'aq.marks';
  var AXES = null, AX = {}, OPEN_BAB = null;

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function settings() { return load(K_SET, { night: false, fs: 100 }); }
  function applySettings() {
    var s = settings();
    var forced = /[?&]night/.test(location.search);
    /* ١٧ ديسمبر ٢٠٢٦: لو ما فيش اختيار متخزّن، نقرا إعداد النظام */
    try{if(JSON.parse(localStorage.getItem('aq.settings')||'{}').night==null) s.night=!!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches);}catch(e){}
    document.documentElement.setAttribute('data-theme', (forced || s.night) ? 'night' : 'day');
    document.documentElement.style.setProperty('--fs', String(s.fs));
  }
  function setSettings(s) { save(K_SET, s); applySettings(); }
  function marks() { return load(K_MARK, {}); }
  function isMarked(id) { return !!marks()[id]; }
  function toggleMark(id) { var m = marks(); if (m[id]) delete m[id]; else m[id] = 1; save(K_MARK, m); }

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function loadCore() {
    if (AXES) return Promise.resolve();
    return getJSON('data/axes.json').then(function (j) {
      AXES = j.axes;
      AXES.forEach(function (a) { AX[a.id] = a; });
    });
  }
  function babData(id) {
    if (AX[id] && AX[id]._items) return Promise.resolve(AX[id]._items);
    return getJSON('data/bab/' + id + '.json').then(function (j) {
      AX[id]._items = j.items || {};
      AX[id]._groups = Array.isArray(j.groups) && j.groups.length ? j.groups : null;
      AX[id]._draft = j.draft === true;
      if (j.title) AX[id].title = j.title;
      if (j.desc) AX[id].desc = j.desc;
      return AX[id]._items;
    });
  }

  /* ---------- جديد: شارة المسودة والمصادر والبلوك الحر ---------- */
  function draftBadge() { return '<span class="aq-draft">مسودة للمراجعة</span>'; }
  function srcLink(s) {
    if (s == null) return '';
    if (typeof s === 'string') return esc(s);
    var name = s.name || s.title || s.label || s.url || '';
    if (!s.url) return esc(name);
    return '<a class="aq-slink" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(name) + '</a>';
  }
  function linkList(list) {
    var out = '';
    (list || []).forEach(function (s) { var t = srcLink(s); if (t) out += '<li>' + t + '</li>'; });
    return out ? '<ul class="aq-links">' + out + '</ul>' : '';
  }
  function otherBlock(o) {
    if (o == null) return '';
    var parts = [];
    function push(x) {
      if (x == null) return;
      if (typeof x === 'string') { if (x.trim()) parts.push('<p>' + esc(x) + '</p>'); return; }
      if (Array.isArray(x)) { x.forEach(push); return; }
      if (typeof x === 'object') {
        var head = x.title || x.name || x.who || '';
        var body = x.text || x.body || x.quote || x.content || '';
        if (head) parts.push('<div class="aq-oh">' + esc(head) + '</div>');
        if (body) parts.push('<p>' + esc(body) + '</p>');
        if (x.url) parts.push('<a class="aq-slink" href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.src || x.name || 'المصدر') + '</a>');
        if (x.items) push(x.items);
      }
    }
    push(o);
    if (!parts.length) return '';
    return '<div class="df-sec aq-other"><div class="df-lbl">' + degreeChip('من جهات أخرى') + '</div>' + parts.join('') + '</div>';
  }

  /* ---------- chrome ---------- */
  var I_SUN = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg>';
  var I_MOON = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/></svg>';
  var I_BACK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>';

  function curtain(sub) {
    var s = settings();
    return '<div class="df-toprow">' +
      '<a class="df-bk" href="' + (OPEN_BAB ? '#/' : '/') + '" aria-label="' + (OPEN_BAB ? 'رجوع إلى فهرس الأبواب' : 'رجوع إلى بيت أبويا') + '">' + I_BACK + '</a>' +
      '<div class="df-tools">' +
      '<button class="tbtn df-tb" type="button" data-act="fsm" aria-label="تصغير الخط">A−</button>' +
      '<button class="tbtn df-tb" type="button" data-act="fsp" aria-label="تكبير الخط">A+</button>' +
      '<button class="tbtn df-tb" type="button" data-act="night" aria-label="تغيير الوضع">' + (document.documentElement.getAttribute('data-theme')==='night' ? I_SUN : I_MOON) + '</button>' +
      '</div></div>' +
      '<header class="top df-top">' +
      '<img src="icons/icon-192.png" alt="" width="84" height="84">' +
      '<h1>العقيدة</h1>' +
      (sub ? '<p>' + esc(sub) + '</p>' : '') +
      '</header>';
  }
  function appbar(title, sub, backHref, extra) {
    return '<div class="appbar df-bar">' +
      '<a class="bk" href="' + (backHref || '#/') + '" aria-label="رجوع">›</a>' +
      '<div class="tt"><b>' + esc(title) + '</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</div>' +
      (extra || '') +
      '</div>';
  }
  function toolsRow() {
    var s = settings();
    return '<div class="df-tools df-tools-in">' +
      '<button class="tbtn df-tb" type="button" data-act="fsm" aria-label="تصغير الخط">A−</button>' +
      '<button class="tbtn df-tb" type="button" data-act="fsp" aria-label="تكبير الخط">A+</button>' +
      '<button class="tbtn df-tb" type="button" data-act="night" aria-label="تغيير الوضع">' + (document.documentElement.getAttribute('data-theme')==='night' ? I_SUN : I_MOON) + '</button>' +
      '</div>';
  }

  /* ---------- home ---------- */
  function homeView() {
    var h = curtain('العقيدة القبطية الأرثوذكسية في عشرة أبواب — من الكتاب والآباء وكتّاب كنيستنا');
    h += '<p class="df-lead">اختر بابًا، ثم بندًا: لكل بند سؤاله أو اعتراضه، والرد، وآياته، وشاهد حرفي.</p>';
    h += '<div class="df-axes aq-axes" id="aqaxes">';
    AXES.forEach(function (a) {
      h += '<button class="df-ax aq-ax' + (OPEN_BAB === a.id ? ' on' : '') + '" type="button" data-bab="' + a.id + '">' +
        '<span class="df-axt">' + esc(a.title) + '</span>' +
        (a.desc ? '<span class="aq-axd">' + esc(a.desc) + '</span>' : '') +
        '</button>';
    });
    h += '</div>';
    h += '<div id="aqpanel" class="df-panel"' + (OPEN_BAB ? '' : ' hidden') + '></div>';
    h += '<div class="df-foot aq-about">تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم</div>';
    VIEW.innerHTML = h;
    bindChrome();
    var axesEl = document.getElementById('aqaxes');
    axesEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-bab]');
      if (!b) return;
      var id = +b.getAttribute('data-bab');
      OPEN_BAB = (OPEN_BAB === id) ? null : id;
      homeView();
      if (OPEN_BAB) openBabPanel();
    });
    if (OPEN_BAB) openBabPanel();
  }

  function cardHTML(bid, key, it) {
    var meta = '';
    if (it.k) meta += '<span class="aq-k">' + esc(it.k) + '</span>';
    if (it.notice) meta += '<span class="aq-flag">' + esc(it.notice) + '</span>';
    return '<a class="aq-card" href="#/i/' + bid + '/' + key + '">' +
      '<span class="aq-card-t">' + esc(it.t) + '</span>' +
      (meta ? '<span class="aq-card-m">' + meta + '</span>' : '') +
      '</a>';
  }

  function openBabPanel() {
    var panel = document.getElementById('aqpanel');
    if (!panel) return;
    panel.hidden = false;
    panel.innerHTML = '<div class="df-load">جارٍ التحميل…</div>';
    babData(OPEN_BAB).then(function (items) {
      var ax = AX[OPEN_BAB] || {};
      var keys = Object.keys(items);
      if (!keys.length) {
        panel.innerHTML = '<div class="df-box">بنود هذا الباب قيد الكتابة. سيراجعها أبونا بابًا بابًا.</div>';
        return;
      }
      var groups = ax._groups;
      var h = '<div class="df-panel-h"><span>' + esc(ax.title || '') + '</span>' + (ax._draft ? draftBadge() : '') + '</div>';
      if (ax.desc) h += '<p class="aq-panel-desc">' + esc(ax.desc) + '</p>';
      h += '<p class="aq-count">' + keys.length + (groups ? ' بندًا في ' + groups.length + ' مجموعة' : ' بندًا') + '</p>';
      if (groups) {
        var buckets = {}, loose = [];
        groups.forEach(function (g, i) { buckets[i + 1] = []; });
        keys.forEach(function (k) {
          var g = +items[k].group || 0;
          if (buckets[g]) buckets[g].push(k); else loose.push(k);
        });
        h += '<div class="aq-groups">';
        groups.forEach(function (name, i) {
          var n = i + 1, list = buckets[n];
          if (!list.length) return;
          h += '<section class="aq-grp open">' +
            '<button class="aq-grp-h" type="button" aria-expanded="true">' +
            '<span class="aq-grp-n">' + n + '</span>' +
            '<span class="aq-grp-t">' + esc(name) + '</span>' +
            '<span class="aq-grp-c">' + list.length + '</span>' +
            '<span class="aq-chev">›</span></button>' +
            '<div class="aq-cards">';
          list.forEach(function (k) { h += cardHTML(OPEN_BAB, k, items[k]); });
          h += '</div></section>';
        });
        if (loose.length) {
          h += '<section class="aq-grp open"><div class="aq-grp-h aq-grp-static">' +
            '<span class="aq-grp-t">بنود أخرى</span><span class="aq-grp-c">' + loose.length + '</span></div><div class="aq-cards">';
          loose.forEach(function (k) { h += cardHTML(OPEN_BAB, k, items[k]); });
          h += '</div></section>';
        }
        h += '</div>';
      } else {
        h += '<div class="df-btn-grid">';
        keys.forEach(function (k) {
          var it = items[k];
          h += '<a class="df-bbtn" href="#/i/' + OPEN_BAB + '/' + k + '">' +
            '<span class="df-bbtn-t">' + esc(it.t) + '</span>' +
            (it.k ? '<span class="df-bbtn-m">' + esc(it.k) + '</span>' : '') + '</a>';
        });
        h += '</div>';
      }
      panel.innerHTML = h;
      if (/^#\/a\//.test(location.hash) && panel.scrollIntoView) panel.scrollIntoView({ block: 'start' });
      panel.querySelectorAll('.aq-grp-h').forEach(function (b) {
        if (b.classList.contains('aq-grp-static')) return;
        b.addEventListener('click', function () {
          var sec = b.parentNode;
          var open = sec.classList.toggle('open');
          b.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
      });
    }).catch(function () {
      panel.innerHTML = '<div class="df-box">تعذّر تحميل البنود. تأكد من الاتصال في أول فتح.</div>';
    });
  }

  /* ---------- degree blocks ---------- */
  function degreeChip(name) {
    return '<span class="aq-deg">' + esc(name) + '</span>';
  }
  function witnessBlock(name, w) {
    if (!w || !w.quote) return '';
    var h = '<div class="df-sec aq-wit"><div class="df-lbl">' + degreeChip(name) + '</div>';
    h += '<blockquote class="df-fq"><p>' + esc(w.quote) + '</p><cite>' + esc(w.who || '') +
      (w.book ? '، «' + esc(w.book) + '»' : '') + (w.loc ? '، ' + esc(w.loc) : '') + '</cite></blockquote>';
    if (w.src) h += '<a class="aq-srclink" target="_blank" rel="noopener" href="' + esc(w.src) + '">النص في مصدره</a>';
    if (w.note) h += '<div class="df-note">' + esc(w.note) + '</div>';
    h += '</div>';
    return h;
  }

  /* ---------- item ---------- */
  function itemView(bid, id) {
    VIEW.innerHTML = appbar('البند', '', '#/a/' + bid, toolsRow()) + '<div class="df-load">جارٍ التحميل…</div>';
    bindChrome();
    babData(bid).then(function (items) {
      var it = items[id];
      if (!it) throw new Error('missing');
      var ax = AX[bid] || {};
      var keys = Object.keys(items);
      var pos = keys.indexOf(id) + 1;
      var sub = (ax.title || '') + (pos ? ' · ' + pos + ' / ' + keys.length : '');
      var h = appbar(it.t, sub, '#/a/' + bid, '<button class="tbtn df-tb df-mk' + (isMarked(id) ? ' on' : '') + '" type="button" data-mark="' + esc(id) + '" aria-label="علامة">★</button>');
      h += '<article class="df-art">';
      if (ax._draft) h += '<div class="aq-draftbar">' + draftBadge() + '<span>محتاج مراجعة أبونا قبل ما يُعتمد.</span></div>';
      if (it.k) h += '<div class="df-who">' + esc(it.k) + '</div>';
      if (it.notice) h += '<div class="aq-notice"><b>ملاحظة المراجعة</b>' + esc(it.notice) + '</div>';
      if (it.origin) h += '<div class="aq-origin">' + (typeof it.origin === 'string' ? esc(it.origin) : srcLink(it.origin)) + '</div>';
      if (it.objection) {
        h += '<div class="df-obj"><div class="df-lbl">' + (it.q ? 'السؤال' : 'الاعتراض') + '</div><p>' + esc(it.objection) + '</p></div>';
      }
      if ((it.reply || []).length) {
        h += '<div class="df-sec"><div class="df-lbl">الرد</div>';
        it.reply.forEach(function (p) { h += '<p>' + esc(p) + '</p>'; });
        h += '</div>';
      }
      if ((it.verses || []).length) {
        h += '<div class="df-sec"><div class="df-lbl">الآيات</div>';
        if (it.edition) h += '<div class="aq-edline">الطبعة: ' + esc(it.edition) + '</div>';
        h += '<div class="df-vs">';
        it.verses.forEach(function (v) {
          h += '<div class="df-v"><span class="df-vref">' + esc(v.ref || '') + '</span><span class="df-vt">' + esc(v.text || '') + '</span>' +
            (v.note ? '<span class="df-vn">' + esc(v.note) + '</span>' : '') +
            ((v.edition || v.url) ? '<span class="aq-vfoot">' +
              (v.edition ? '<span class="aq-ed">' + esc(v.edition) + '</span>' : '') +
              (v.url ? '<a class="aq-vlink" href="' + esc(v.url) + '" target="_blank" rel="noopener">افتح في إصحاح ›</a>' : '') +
              '</span>' : '') +
            '</div>';
        });
        h += '</div></div>';
      }
      if ((it.origins || []).length) {
        h += '<div class="df-sec aq-srcs"><div class="df-lbl">' + degreeChip('مأخوذ من') + '</div>' + linkList(it.origins) + '</div>';
      }
      h += witnessBlock('من الآباء', it.fathers);
      h += witnessBlock('من كتّاب كنيستنا', it.coptic);
      h += otherBlock(it.other);
      if ((it.more || []).length) {
        h += '<div class="df-sec df-refsec"><div class="df-lbl">' + degreeChip('للاستزادة') + '</div><ul class="df-refs">';
        it.more.forEach(function (m) { h += '<li>' + esc(m) + '</li>'; });
        h += '</ul></div>';
      }
      if ((it.notesources || []).length) {
        h += '<div class="df-sec aq-srcs"><div class="df-lbl">' + degreeChip('مصادر الملاحظة') + '</div>' + linkList(it.notesources) + '</div>';
      }
      if (!(it.fathers && it.fathers.quote) && !(it.coptic && it.coptic.quote)) {
        h += '<div class="df-box aq-none">هذا البند معلَّم: لم يُعثر له بعد على نص آبائي أو قبطي محقَّق يُنقل حرفيًا، فلم يُسند بأي اقتباس.</div>';
      }
      if (it.note) h += '<div class="df-note">' + esc(it.note) + '</div>';
      h += '</article>';
      VIEW.innerHTML = h;
      bindChrome();
      var mk = VIEW.querySelector('[data-mark]');
      if (mk) mk.onclick = function () { toggleMark(id); mk.classList.toggle('on'); };
    }).catch(function () {
      VIEW.innerHTML = appbar('البند', '', '#/a/' + bid, '') + '<div class="df-box">تعذّر تحميل البند.</div>';
      bindChrome();
    });
  }

  /* ---------- chrome binding ---------- */
  function bindChrome() {
    VIEW.querySelectorAll('[data-act]').forEach(function (b) {
      b.onclick = function () {
        var s = settings(), a = b.getAttribute('data-act');
        if (a === 'night') { /* ١٧ ديسمبر ٢٠٢٦: العكس من الوضع المعروض مش من التفضيل المتخزّن */ s.night = document.documentElement.getAttribute('data-theme')!=='night'; setSettings(s); route(); }
        else if (a === 'fsp') { s.fs = Math.min(160, (s.fs || 100) + 8); setSettings(s); }
        else if (a === 'fsm') { s.fs = Math.max(80, (s.fs || 100) - 8); setSettings(s); }
      };
    });
  }

  /* ---------- router ---------- */
  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var p = h.split('/').filter(Boolean);
    loadCore().then(function () {
      if (!p.length) { OPEN_BAB = null; homeView(); return; }
      if (p[0] === 'a' && p[1]) {
        OPEN_BAB = +p[1];
        homeView();
        return;
      }
      if (p[0] === 'i' && p[1] && p[2]) { itemView(p[1], p[2]); return; }
      homeView();
    }).catch(function () {
      VIEW.innerHTML = '<div class="df-box">تعذّر تحميل التطبيق. تأكد من الاتصال في أول فتح.</div>';
    });
  }
  window.addEventListener('hashchange', function () { window.scrollTo(0, 0); route(); });
  applySettings();

  /* ١٧ ديسمبر ٢٠٢٦: لو المستخدم غيّر وضع النظام والتطبيق مفتوح، نعيد التطبيق فورًا
     (applySettings بيقرا إعداد النظام لو مفيش اختيار متخزّن). */
  try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',function(){applySettings();});}catch(e){}
  route();
})();

/* آيات نبيتي موحّدة — وسم الآية اللي أكتر من ٣ أسطر مرسومة بـ data-vlong (١٧ ديسمبر ٢٠٢٦) */
(function () {
  var SEL = '.df-vt';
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

