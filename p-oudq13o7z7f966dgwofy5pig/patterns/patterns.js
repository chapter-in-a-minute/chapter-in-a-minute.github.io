'use strict';
/* «أنماط الشخصية» — يُرسم من anmat.json بنفس نظام تصميم «افهم النفسية» */
(function () {
  var app = document.getElementById('app'), D = null, ans = {};
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:16px;height:16px"><path d="M15 5l-7 7 7 7"/></svg>';

  function crumbs(items) {
    return '<nav class="crumbs" aria-label="مسار">' + items.map(function (it, i) {
      var last = i === items.length - 1;
      return (i ? '<span aria-hidden="true">/</span>' : '') + (last ? '<span>' + esc(it.t) + '</span>' : '<a href="' + it.h + '">' + esc(it.t) + '</a>');
    }).join('') + '</nav>';
  }

  function block(b) {
    var t = b.type;
    if (t === 'h') return '<h2>' + esc(b.text || b.title || '') + '</h2>';
    if (t === 'sub') return '<h3>' + esc(b.text || b.title || '') + '</h3>';
    if (t === 'p') return '<p>' + esc(b.text || '') + '</p>';
    if (t === 'key') {
      var inner = b.lines && b.lines.length ? b.lines.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') : '<p>' + esc(b.text || '') + '</p>';
      return '<div class="key">' + inner + '</div>';
    }
    if (t === 'list') return '<ul>' + (b.items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (t === 'verse') return '<div class="quote">' + esc(b.text || '') + (b.ref ? '<div class="cap">' + esc(b.ref) + '</div>' : '') + '</div>';
    if (t === 'callout') return '<div class="callout note"><p>' + esc(b.text || '') + '</p></div>';
    if (t === 'dataRef') {
      var lbl = b.label || b.text || 'افتح القسم';
      var href = b.target ? '#/' + b.target : '#/tables';
      return '<p><a class="chip" href="' + esc(href) + '">' + esc(lbl) + '</a></p>';
    }
    if (t === 'rows') {
      var cols = b.columns || [], rows = b.rows || [];
      return '<div class="tblwrap"><table><thead><tr>' + cols.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr>' + (r.values || []).map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    }
    return b.text ? '<p>' + esc(b.text) + '</p>' : '';
  }
  function prose(blocks) { return '<div class="prose">' + blocks.map(block).join('') + '</div>'; }

  function navPager(prev, next, mkHref) {
    return '<nav class="pager" aria-label="التنقل">' +
      (prev ? '<a href="' + mkHref(prev) + '"><span class="lb">السابق</span><b>' + esc(prev.label) + '</b></a>' : '<a class="ghost-link" href="#" aria-hidden="true" tabindex="-1"></a>') +
      (next ? '<a class="next" href="' + mkHref(next) + '"><span class="lb">التالي</span><b>' + esc(next.label) + '</b></a>' : '<a class="ghost-link" href="#" aria-hidden="true" tabindex="-1"></a>') +
      '</nav>';
  }

  function home() {
    var cards = D.patterns.map(function (p) {
      return '<a class="card" href="#/p/' + p.id + '">' +
        '<div class="card-top"><span class="ico" style="font-weight:700;font-variant-numeric:tabular-nums">' + p.n + '</span><h3>' + esc(p.name) + '</h3></div>' +
        '<p>' + esc(p.short) + '</p>' +
        '<div class="card-foot"><span class="tag">نمط ' + p.n + '</span><span class="go">افتح <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></span></div></a>';
    }).join('');
    var secChips = D.sections.map(function (s) { return '<a class="chip" href="#/s/' + s.id + '">' + esc(s.nav) + '</a>'; }).join('');
    return crumbs([{ t: 'بيت أبويا', h: '/' }, { t: 'افهم النفسية', h: '/p-oudq13o7z7f966dgwofy5pig/' }, { t: 'أنماط الشخصية' }]) +
      '<section class="hero"><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M3.5 19.5c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2"/><path d="M16 5.4a3 3 0 0 1 0 5.2"/><path d="M17.4 14.6c2 .6 3.4 2.4 3.4 4.9"/></svg></span><div><h1>' + esc(D.meta.title) + '</h1><p class="lead">' + esc(D.meta.intro) + '</p></div></section>' +
      '<div class="disc">' + esc(D.meta.disclaimer) + '</div>' +
      '<div class="chips"><a class="chip" href="#/t">الأمزجة الأربعة</a><a class="chip" href="#/bf">الخمسة الكبار</a><a class="chip" href="#/tables">الجداول</a><a class="chip" href="#/quiz">اختبار سريع</a><a class="chip" href="#/refs">المراجع</a></div>' +
      '<div class="sec-h"><h2>الأنماط الاثنا عشر</h2><span class="cnt">' + D.patterns.length + ' نمطًا</span></div>' +
      '<div class="grid">' + cards + '</div>' +
      '<div class="sec-h"><h2>فصول الدراسة</h2><span class="cnt">' + D.sections.length + ' فصلًا</span></div>' +
      '<div class="chips">' + secChips + '</div>';
  }

  function section(id) {
    var i = -1; D.sections.forEach(function (x, k) { if (x.id === id) i = k; });
    if (i < 0) return home();
    var s = D.sections[i];
    var prev = D.sections[i - 1] ? { label: D.sections[i - 1].nav, id: D.sections[i - 1].id } : null;
    var next = D.sections[i + 1] ? { label: D.sections[i + 1].nav, id: D.sections[i + 1].id } : null;
    return crumbs([{ t: 'بيت أبويا', h: '/' }, { t: 'افهم النفسية', h: '/p-oudq13o7z7f966dgwofy5pig/' }, { t: 'أنماط الشخصية', h: '#/' }, { t: s.nav }]) +
      '<section class="hero"><span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 5.5A2 2 0 0 1 6.5 3.5h5v17h-5a2 2 0 0 1-2-2v-13Z"/><path d="M19.5 5.5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 0 2-2v-13Z"/></svg></span><div><h1>' + esc(s.title) + '</h1><p>' + esc(s.nav) + '</p></div></section>' +
      '<section class="blk">' + prose(s.blocks) + '</section>' +
      navPager(prev, next, function (x) { return '#/s/' + x.id; });
  }

  function pattern(id, tab) {
    var i = -1; D.patterns.forEach(function (x, k) { if (x.id === id) i = k; });
    if (i < 0) return home();
    var p = D.patterns[i];
    var T = [['signs', 'العلامات'], ['deal', 'أسلوب التعامل'], ['ex', 'مثال حواري'], ['verse', 'آية ومثال'], ['fathers', 'من التراث']];
    tab = tab || 'signs';
    var body = '';
    if (tab === 'signs') body = '<div class="secblock"><h3>علامات تُلاحَظ</h3><ul>' + p.signs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p><b>الاحتياج الأساسي:</b> ' + esc(p.need) + '</p></div>';
    else if (tab === 'deal') body = '<div class="secblock"><h3>اعمل</h3><ul>' + (p.dealing.do || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div><div class="secblock"><h3>تجنّب</h3><ul>' + (p.dealing.avoid || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    else if (tab === 'ex') body = '<div class="secblock"><h3>' + esc(p.example.scene) + '</h3><p><b>الطريقة الخطأ:</b> ' + esc(p.example.bad) + '</p><p><b>الطريقة الأفضل:</b> ' + esc(p.example.good) + '</p></div>';
    else if (tab === 'verse') body = '<div class="quote">' + esc(p.verse.text) + '<div class="cap">' + esc(p.verse.ref) + '</div></div><div class="secblock"><h3>' + esc(p.biblicalExample.name) + '</h3><p>' + esc(p.biblicalExample.note) + '</p></div>';
    else body = '<div class="secblock"><p>' + esc(p.fatherQuote) + '</p></div>';

    var prev = D.patterns[i - 1] ? { label: D.patterns[i - 1].name, id: D.patterns[i - 1].id } : null;
    var next = D.patterns[i + 1] ? { label: D.patterns[i + 1].name, id: D.patterns[i + 1].id } : null;

    return crumbs([{ t: 'بيت أبويا', h: '/' }, { t: 'افهم النفسية', h: '/p-oudq13o7z7f966dgwofy5pig/' }, { t: 'أنماط الشخصية', h: '#/' }, { t: p.name }]) +
      '<section class="hero"><span class="ico" style="font-weight:700;font-size:1.05em">' + p.n + '</span><div><div class="pat-h"><h1>' + esc(p.name) + '</h1></div><p>' + esc(p.short) + '</p></div></section>' +
      '<div class="tabs" role="tablist">' + T.map(function (t) {
        return '<a role="tab" class="' + (t[0] === tab ? 'on' : '') + '" aria-selected="' + (t[0] === tab) + '" href="#/p/' + p.id + '/' + t[0] + '">' + t[1] + '</a>';
      }).join('') + '</div>' +
      '<section class="blk">' + body + '</section>' +
      navPager(prev, next, function (x) { return '#/p/' + x.id; });
  }

  function temps() {
    var cards = D.temperaments.map(function (t) {
      return '<section class="blk"><div class="blk-eyebrow">' + t.n + '</div><h2>' + esc(t.name) + ' <span class="cnt">' + esc(t.en) + '</span></h2>' +
        '<div class="prose"><p><b>ملامح:</b> ' + esc(t.traits) + '</p><p><b>قوة:</b> ' + esc(t.strength) + '</p><p><b>ضعف:</b> ' + esc(t.weakness) + '</p>' +
        '<h3>التعامل</h3><ul>' + t.dealing.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<div class="quote">' + esc(t.holiness.text) + (t.holiness.ref ? '<div class="cap">' + esc(t.holiness.ref) + '</div>' : '') + '</div></div></section>';
    }).join('');
    return crumbs([{ t: 'بيت أبويا', h: '/' }, { t: 'افهم النفسية', h: '/p-oudq13o7z7f966dgwofy5pig/' }, { t: 'أنماط الشخصية', h: '#/' }, { t: 'الأمزجة الأربعة' }]) +
      '<section class="hero"><div><h1>الأمزجة الأربعة</h1><p>' + D.temperaments.length + ' أمزجة</p></div></section>' + cards;
  }

  function bf() {
    var cards = D.bigFive.map(function (b) {
      return '<section class="blk"><div class="blk-eyebrow">' + b.n + '</div><h2>' + esc(b.name) + ' <span class="cnt">' + esc(b.en) + '</span></h2>' +
        '<div class="prose"><p><b>الطرف المرتفع:</b> ' + esc(b.high) + '</p><p><b>الطرف المنخفض:</b> ' + esc(b.low) + '</p><p><b>السؤال العملي:</b> ' + esc(b.ask) + '</p></div></section>';
    }).join('');
    return crumbs([{ t: 'بيت أبويا', h: '/' }, { t: 'افهم النفسية', h: '/p-oudq13o7z7f966dgwofy5pig/' }, { t: 'أنماط الشخصية', h: '#/' }, { t: 'الخمسة الكبار' }]) +
      '<section class="hero"><div><h1>الخمسة الكبار</h1><p>' + D.bigFive.length + ' أبعاد</p></div></section>' + cards;
  }

  function tables() {
    var t = D.tables.map(function (x) {
      return '<section class="blk"><h2>' + esc(x.caption) + '</h2><div class="tblwrap"><table><thead><tr><th></th>' +
        x.columns.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        x.rows.map(function (r) { return '<tr><th scope="row">' + esc(r.label) + '</th>' + (r.values || []).map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div></section>';
    }).join('');
    return crumbs([{ t: 'بيت أبويا', h: '/' }, { t: 'افهم النفسية', h: '/p-oudq13o7z7f966dgwofy5pig/' }, { t: 'أنماط الشخصية', h: '#/' }, { t: 'الجداول' }]) +
      '<section class="hero"><div><h1>الجداول</h1><p>' + D.tables.length + ' جداول</p></div></section>' + t;
  }

  function refs() {
    var r = D.references.map(function (x, i) { return '<p class="ref">' + (i + 1) + '. ' + esc(x) + '</p>'; }).join('');
    return crumbs([{ t: 'بيت أبويا', h: '/' }, { t: 'افهم النفسية', h: '/p-oudq13o7z7f966dgwofy5pig/' }, { t: 'أنماط الشخصية', h: '#/' }, { t: 'المراجع' }]) +
      '<section class="hero"><div><h1>المراجع</h1><p>' + D.references.length + ' مرجعًا</p></div></section><section class="blk">' + r + '</section>';
  }

  function quiz() {
    var q = D.quiz;
    var h = crumbs([{ t: 'بيت أبويا', h: '/' }, { t: 'افهم النفسية', h: '/p-oudq13o7z7f966dgwofy5pig/' }, { t: 'أنماط الشخصية', h: '#/' }, { t: 'اختبار سريع' }]) +
      '<section class="hero"><div><h1>اختبار سريع</h1><p class="lead">' + esc(q.intro) + '</p></div></section>' +
      '<div class="disc">' + esc(q.note) + '</div>';
    h += q.questions.map(function (x, i) {
      return '<div class="qrow" data-q="' + x.id + '"><div class="t">' + (i + 1) + '. ' + esc(x.text) + '</div><div class="scale">' +
        q.scale.map(function (s) { return '<button type="button" data-v="' + s.value + '">' + esc(s.label) + '</button>'; }).join('') + '</div></div>';
    }).join('');
    h += '<button id="qdone" type="button">اعرض النتيجة</button><div id="qres"></div>';
    return h;
  }

  function showResult() {
    var sc = {}; D.patterns.forEach(function (p) { sc[p.id] = 0; });
    D.quiz.questions.forEach(function (q) { if (ans[q.id]) sc[q.patternId] = (sc[q.patternId] || 0) + ans[q.id]; });
    var arr = Object.keys(sc).map(function (k) { return { id: k, v: sc[k] }; }).sort(function (a, b) { return b.v - a.v; });
    var max = arr[0].v || 1;
    var out = '<section class="blk"><h2>النتيجة</h2><p class="lead">' + esc(D.quiz.scoring) + '</p>';
    arr.slice(0, 3).forEach(function (a, i) {
      var p = D.patterns.filter(function (x) { return x.id === a.id; })[0];
      out += '<div class="card" style="margin:10px 0;cursor:default"><div class="card-top"><span class="ico" style="font-weight:700">' + p.n + '</span><h3>' + (i + 1) + '. ' + esc(p.name) + '</h3></div><p>' + esc(p.short) + '</p><div class="bar"><i style="width:' + Math.round(a.v / max * 100) + '%"></i></div></div>';
    });
    out += '</section>';
    var box = document.getElementById('qres');
    if (box) box.innerHTML = out;
  }

  function route() {
    var h = (location.hash || '#/').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    if (!parts.length) return home();
    if (parts[0] === 's') return section(parts[1]);
    if (parts[0] === 'p') return pattern(parts[1], parts[2]);
    if (parts[0] === 't') return temps();
    if (parts[0] === 'bf') return bf();
    if (parts[0] === 'tables') return tables();
    if (parts[0] === 'quiz') return quiz();
    if (parts[0] === 'refs') return refs();
    return home();
  }

  app.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.scale button') : null;
    if (b) {
      var q = b.closest('.qrow');
      ans[q.getAttribute('data-q')] = parseInt(b.getAttribute('data-v'), 10);
      [].forEach.call(q.querySelectorAll('.scale button'), function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    }
    if (e.target.id === 'qdone') { showResult(); var r = document.getElementById('qres'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });

  function render() {
    app.innerHTML = route();
    if (location.hash.indexOf('#/p/') !== 0 || !/\/[a-z]+\/?$/.test(location.hash)) scrollTo(0, 0);
    addEventListener('scroll', function () { }, { passive: true });
  }
  addEventListener('hashchange', render);
  fetch('anmat.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) { D = d; render(); })
    .catch(function () { app.innerHTML = '<p class="empty">تعذّر تحميل البيانات.</p>'; });
})();
