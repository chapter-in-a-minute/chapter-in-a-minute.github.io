'use strict';
/* «أنماط الشخصية» — يُرسم داخل تطبيق افهم النفسية كطبقة كاملة.
   لا يعتمد على location.hash ولا يلمس الـbundle. */
(function () {
  var BASE = '/psychopathy/patterns/';
  var root = null, D = null, cur = 'home', ans = {}, wired = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  function block(b) {
    var t = b.type;
    if (t === 'h') return '<h2>' + esc(b.text || b.title || '') + '</h2>';
    if (t === 'sub') return '<h3>' + esc(b.text || b.title || '') + '</h3>';
    if (t === 'p') return '<p>' + esc(b.text || '') + '</p>';
    if (t === 'key') {
      var inner = b.lines && b.lines.length
        ? b.lines.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('')
        : '<p>' + esc(b.text || '') + '</p>';
      return '<div class="key">' + inner + '</div>';
    }
    if (t === 'list') return '<ul>' + (b.items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (t === 'verse') return '<div class="verse">' + esc(b.text || '') + (b.ref ? '<span class="ref">' + esc(b.ref) + '</span>' : '') + '</div>';
    if (t === 'callout') return '<div class="callout">' + esc(b.text || '') + '</div>';
    if (t === 'dataRef') {
      var lbl = b.label || b.text || 'افتح القسم';
      var to = b.target ? 's/' + b.target : 'tables';
      return '<p><a class="chip" href="#" data-go="' + esc(to) + '">' + esc(lbl) + ' ←</a></p>';
    }
    if (t === 'rows') {
      var cols = b.columns || [], rows = b.rows || [];
      return '<table><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr>' + (r.values || []).map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
    }
    return b.text ? '<p>' + esc(b.text) + '</p>' : '';
  }

  function home() {
    return '<h1>' + esc(D.meta.title) + '</h1><p class="lead">' + esc(D.meta.intro) + '</p>' +
      '<div class="disc">' + esc(D.meta.disclaimer) + '</div>' +
      '<div class="chips">' +
        '<a class="chip" href="#" data-go="t">الأمزجة الأربعة</a>' +
        '<a class="chip" href="#" data-go="bf">الخمسة الكبار</a>' +
        '<a class="chip" href="#" data-go="tables">الجداول</a>' +
        '<a class="chip" href="#" data-go="quiz">اختبار سريع</a>' +
        '<a class="chip" href="#" data-go="refs">المراجع</a>' +
      '</div>' +
      '<h2>الأنماط الاثنا عشر</h2><div class="grid">' +
        D.patterns.map(function (p) {
          return '<a class="card" href="#" data-go="p/' + p.id + '"><b><span class="n">' + p.n + '</span>' + esc(p.name) + '</b><span class="s">' + esc(p.short) + '</span></a>';
        }).join('') + '</div>' +
      '<h2>فصول الدراسة</h2><div class="chips">' +
        D.sections.map(function (s) { return '<a class="chip" href="#" data-go="s/' + s.id + '">' + esc(s.nav) + '</a>'; }).join('') + '</div>';
  }

  function section(id) {
    var s = D.sections.filter(function (x) { return x.id === id; })[0];
    if (!s) return home();
    return '<h1>' + esc(s.title) + '</h1>' + s.blocks.map(block).join('') +
      '<p><a class="chip" href="#" data-go="home">→ كل الأنماط</a></p>';
  }

  function pattern(id, tab) {
    var p = D.patterns.filter(function (x) { return x.id === id; })[0];
    if (!p) return home();
    var T = [['signs', 'العلامات'], ['deal', 'أسلوب التعامل'], ['ex', 'مثال حواري'], ['verse', 'آية ومثال'], ['fathers', 'من التراث']];
    tab = tab || 'signs';
    var body = '';
    if (tab === 'signs') body = '<div class="sec"><h3>علامات تُلاحَظ</h3><ul>' + p.signs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p><b>الاحتياج الأساسي:</b> ' + esc(p.need) + '</p></div>';
    else if (tab === 'deal') body = '<div class="sec"><h3>اعمل</h3><ul>' + (p.dealing.do || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div><div class="sec"><h3>تجنّب</h3><ul>' + (p.dealing.avoid || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    else if (tab === 'ex') body = '<div class="sec"><h3>' + esc(p.example.scene) + '</h3><p><b>الطريقة الخطأ:</b> ' + esc(p.example.bad) + '</p><p><b>الطريقة الأفضل:</b> ' + esc(p.example.good) + '</p></div>';
    else if (tab === 'verse') body = '<div class="verse">' + esc(p.verse.text) + '<span class="ref">' + esc(p.verse.ref) + '</span></div><div class="sec"><h3>' + esc(p.biblicalExample.name) + '</h3><p>' + esc(p.biblicalExample.note) + '</p></div>';
    else body = '<div class="sec"><p>' + esc(p.fatherQuote) + '</p></div>';
    return '<h1><span class="pn">' + p.n + '</span>' + esc(p.name) + '</h1>' +
      '<p class="lead">' + esc(p.short) + '</p><div class="tabs">' +
      T.map(function (t) {
        return '<a class="' + (t[0] === tab ? 'on' : '') + '" href="#" data-go="p/' + p.id + '/' + t[0] + '">' + t[1] + '</a>';
      }).join('') + '</div>' + body + '<p><a class="chip" href="#" data-go="home">→ كل الأنماط</a></p>';
  }

  function temps() {
    return '<h1>الأمزجة الأربعة</h1><div class="grid">' + D.temperaments.map(function (t) {
      return '<div class="card"><b>' + t.n + '. ' + esc(t.name) + '</b> <span class="s">' + esc(t.en) + '</span>' +
        '<p><b>ملامح:</b> ' + esc(t.traits) + '</p><p><b>قوة:</b> ' + esc(t.strength) + '</p>' +
        '<p><b>ضعف:</b> ' + esc(t.weakness) + '</p><p><b>التعامل:</b></p><ul>' +
        t.dealing.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<div class="verse">' + esc(t.holiness.text) + (t.holiness.ref ? '<span class="ref">' + esc(t.holiness.ref) + '</span>' : '') + '</div></div>';
    }).join('') + '</div><p><a class="chip" href="#" data-go="home">→ كل الأنماط</a></p>';
  }

  function bf() {
    return '<h1>الخمسة الكبار</h1><div class="grid">' + D.bigFive.map(function (b) {
      return '<div class="card"><b>' + b.n + '. ' + esc(b.name) + '</b> <span class="s">' + esc(b.en) + '</span>' +
        '<p><b>الطرف المرتفع:</b> ' + esc(b.high) + '</p><p><b>الطرف المنخفض:</b> ' + esc(b.low) + '</p>' +
        '<p><b>السؤال العملي:</b> ' + esc(b.ask) + '</p></div>';
    }).join('') + '</div><p><a class="chip" href="#" data-go="home">→ كل الأنماط</a></p>';
  }

  function tables() {
    return '<h1>الجداول</h1>' + D.tables.map(function (t) {
      return '<h2>' + esc(t.caption) + '</h2><table><thead><tr><th></th>' +
        t.columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        t.rows.map(function (r) {
          return '<tr><th>' + esc(r.label) + '</th>' + (r.values || []).map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
    }).join('') + '<p><a class="chip" href="#" data-go="home">→ كل الأنماط</a></p>';
  }

  function refs() {
    return '<h1>المراجع</h1>' + D.references.map(function (r, i) { return '<p class="ref">' + (i + 1) + '. ' + esc(r) + '</p>'; }).join('') +
      '<p><a class="chip" href="#" data-go="home">→ كل الأنماط</a></p>';
  }

  function quiz() {
    var q = D.quiz;
    var h = '<h1>اختبار سريع</h1><div class="disc">' + esc(q.note) + '</div><p class="lead">' + esc(q.intro) + '</p>';
    h += q.questions.map(function (x, i) {
      return '<div class="q" data-q="' + x.id + '"><div class="t">' + (i + 1) + '. ' + esc(x.text) + '</div><div class="scale">' +
        q.scale.map(function (s) { return '<button type="button" data-v="' + s.value + '">' + esc(s.label) + '</button>'; }).join('') +
        '</div></div>';
    }).join('');
    h += '<p class="qdone-wrap"><button type="button" id="qdone" class="qdone">اعرض النتيجة</button></p><div id="qres"></div>';
    return h;
  }

  function showResult() {
    var sc = {};
    D.patterns.forEach(function (p) { sc[p.id] = 0; });
    D.quiz.questions.forEach(function (q) { if (ans[q.id]) sc[q.patternId] = (sc[q.patternId] || 0) + ans[q.id]; });
    var arr = Object.keys(sc).map(function (k) { return { id: k, v: sc[k] }; }).sort(function (a, b) { return b.v - a.v; });
    var max = arr[0].v || 1;
    var out = '<h2>النتيجة</h2><p class="lead">' + esc(D.quiz.scoring) + '</p>';
    arr.slice(0, 3).forEach(function (a, i) {
      var p = D.patterns.filter(function (x) { return x.id === a.id; })[0];
      out += '<div class="card" style="margin:10px 0"><b>' + (i + 1) + '. ' + esc(p.name) + '</b> <span class="s">' + esc(p.short) + ' · ' + a.v + '</span>' +
        '<div class="bar"><i style="width:' + Math.round(a.v / max * 100) + '%"></i></div></div>';
    });
    var res = root.querySelector('#qres');
    if (res) res.innerHTML = out;
  }

  function view() {
    var parts = String(cur || 'home').split('/').filter(Boolean);
    if (!parts.length || parts[0] === 'home') return home();
    if (parts[0] === 's') return section(parts[1]);
    if (parts[0] === 'p') return pattern(parts[1], parts[2]);
    if (parts[0] === 't') return temps();
    if (parts[0] === 'bf') return bf();
    if (parts[0] === 'tables') return tables();
    if (parts[0] === 'quiz') return quiz();
    if (parts[0] === 'refs') return refs();
    return home();
  }

  function render() {
    root.innerHTML = view();
    root.scrollTop = 0;
  }

  function go(r) {
    cur = r || 'home';
    render();
    if (window.AnmatApp.onNavigate) window.AnmatApp.onNavigate(cur);
  }

  function onClick(e) {
    var a = e.target.closest ? e.target.closest('[data-go]') : null;
    if (a) { e.preventDefault(); go(a.getAttribute('data-go')); return; }
    var b = e.target.closest ? e.target.closest('.scale button') : null;
    if (b) {
      var q = b.closest('.q');
      ans[q.getAttribute('data-q')] = parseInt(b.getAttribute('data-v'), 10);
      [].forEach.call(q.querySelectorAll('.scale button'), function (x) { x.classList.toggle('on', x === b); });
      return;
    }
    if (e.target && e.target.id === 'qdone') { e.preventDefault(); showResult(); }
  }

  function load() {
    root.innerHTML = '<p class="load">…</p>';
    fetch(BASE + 'anmat.json', { cache: 'no-cache' })
      .then(function (r) { return r.json(); })
      .then(function (d) { D = d; render(); })
      .catch(function () { root.innerHTML = '<p class="load">تعذّر تحميل البيانات.</p>'; });
  }

  window.AnmatApp = {
    mount: function (el) {
      root = el;
      if (!wired) { root.addEventListener('click', onClick); wired = true; }
      if (D) render(); else load();
    },
    go: go,
    reset: function () { cur = 'home'; ans = {}; },
    get route() { return cur; }
  };
})();
