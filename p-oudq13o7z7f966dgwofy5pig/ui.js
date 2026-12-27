/* «افهم النفسية» — سلوك الواجهة: الوضع الداكن، الخط، التباعد، الاختبارات، الخرافات، البكرة، البحث */
(function () {
  'use strict';
  var R = document.documentElement;
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  };

  /* ---------- theme ---------- */
  function applyTheme(t) {
    R.setAttribute('data-theme', t);
    store.set('psy.theme', t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'dark' ? '#171310' : '#f5efe3');
    var b = document.querySelector('[data-act="theme"]');
    if (b) {
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      b.setAttribute('aria-label', 'تغيير الوضع');
    }
  }
  var qtheme = null;
  try { qtheme = new URLSearchParams(location.search).get('theme'); } catch (e) { }
  applyTheme(qtheme === 'dark' || qtheme === 'light' ? qtheme : store.get('psy.theme', 'light'));

  /* ---------- font size + line spacing ---------- */
  var ZMIN = 0.85, ZMAX = 1.5, ZSTEP = 0.06;
  function zval() { return parseFloat(store.get('psy.z', '1')) || 1; }
  function applyZ(z) {
    z = Math.min(ZMAX, Math.max(ZMIN, Math.round(z * 100) / 100));
    R.style.setProperty('--z', z);
    store.set('psy.z', z);
    var p = document.querySelector('[data-act="pct"]');
    if (p) p.textContent = Math.round(z * 100) + '%';
  }
  var LHMIN = 1.5, LHMAX = 2.4, LHSTEP = 0.15;
  function lhval() { return parseFloat(store.get('psy.lh', '1.85')) || 1.85; }
  function applyLH(v) {
    v = Math.min(LHMAX, Math.max(LHMIN, Math.round(v * 100) / 100));
    R.style.setProperty('--lh', v);
    store.set('psy.lh', v);
  }
  applyZ(zval()); applyLH(lhval());

  /* ---------- delegated controls ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var a = t.getAttribute('data-act');
    if (a === 'theme') { applyTheme(R.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }
    else if (a === 'zin') { applyZ(zval() + ZSTEP); }
    else if (a === 'zout') { applyZ(zval() - ZSTEP); }
    else if (a === 'pct') { applyZ(1); }
    else if (a === 'lhin') { applyLH(lhval() + LHSTEP); }
    else if (a === 'lhout') { applyLH(lhval() - LHSTEP); }
    else if (a === 'top') { window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });

  /* أبونا ٢٤ ديسمبر ٢٠٢٦: البكرة بدل +A/−A */
  var bawBox = document.getElementById('bawTools');
  if (bawBox && window.BAWWhl) {
    bawBox.innerHTML = BAWWhl.html('fs', Math.round(zval() * 140)) + BAWWhl.html('lh', Math.round(lhval() * 1.4 * 10) / 10);
    BAWWhl.init(bawBox, function (k, v) {
      if (k === 'fs') applyZ(v / 140);
      else applyLH(Math.round(v / 1.4 * 10) / 10);
    });
  }

  /* فتح الصفحة عند موضع معيّن: ?y=1200 (مفيد للمشاركة والمراجعة) */
  try {
    var qy = +new URLSearchParams(location.search).get('y');
    if (qy > 0) addEventListener('load', function () { window.scrollTo(0, qy); });
  } catch (e) { }

  /* ---------- progress + back to top ---------- */
  var bar = document.querySelector('.prog');
  var top = document.querySelector('.totop');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ')';
    if (top) top.classList.toggle('on', h.scrollTop > 500);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll); onScroll();

  /* ---------- myths ---------- */
  document.querySelectorAll('.myth-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var w = b.closest('.myth');
      var open = w.getAttribute('data-open') === '1';
      w.setAttribute('data-open', open ? '0' : '1');
      b.setAttribute('aria-expanded', open ? 'false' : 'true');
      var tg = b.querySelector('.tg');
      if (tg) { if (!tg.dataset.v) tg.dataset.v = tg.textContent; tg.textContent = open ? 'اكشف' : tg.dataset.v; }
    });
  });

  /* ---------- quiz ---------- */
  document.querySelectorAll('[data-quiz]').forEach(function (qz) {
    var answers = {};
    var total = qz.querySelectorAll('.q').length;
    var score = qz.querySelector('.score');
    function render() {
      var done = Object.keys(answers).length, right = 0;
      qz.querySelectorAll('.q').forEach(function (q, qi) {
        var ans = +q.getAttribute('data-answer');
        if (answers[qi] !== undefined && answers[qi] === ans) right++;
      });
      if (score) score.textContent = done === total ? ('أجبت ' + done + ' من ' + total + '، والصواب ' + right + '.') : ('أجبت ' + done + ' من ' + total + '.');
      var re = qz.querySelector('.ghost');
      if (re) re.style.display = done > 0 ? '' : 'none';
    }
    qz.querySelectorAll('.q').forEach(function (q, qi) {
      q.querySelectorAll('.opt').forEach(function (opt, oi) {
        opt.addEventListener('click', function () {
          if (answers[qi] !== undefined) return;
          answers[qi] = oi;
          var ans = +q.getAttribute('data-answer');
          q.querySelectorAll('.opt').forEach(function (o, j) {
            o.disabled = true;
            if (j === ans) o.classList.add('right');
            else if (j === oi) o.classList.add('wrong');
          });
          var why = q.querySelector('.q-why');
          if (why) why.hidden = false;
          render();
        });
      });
    });
    var reset = qz.querySelector('.ghost');
    if (reset) reset.addEventListener('click', function () {
      answers = {};
      qz.querySelectorAll('.q').forEach(function (q) {
        q.querySelectorAll('.opt').forEach(function (o) { o.disabled = false; o.classList.remove('right', 'wrong'); });
        var why = q.querySelector('.q-why'); if (why) why.hidden = true;
      });
      render();
    });
    render();
  });

  /* ---------- wheel calculator (الأرقام بالبكرة) ---------- */
  document.querySelectorAll('[data-calc]').forEach(function (box) {
    var vals = JSON.parse(box.getAttribute('data-vals'));
    var rows = JSON.parse(box.getAttribute('data-rows'));
    var wheel = box.querySelector('.wheel');
    var list = wheel.querySelector('ul');
    var out = box.querySelector('.calc-out');
    var idx = vals.indexOf(100) >= 0 ? vals.indexOf(100) : 0;
    list.innerHTML = vals.map(function (v, i) { return '<li data-i="' + i + '">' + v.toLocaleString('en-US') + '</li>'; }).join('');
    var lis = [].slice.call(list.children);
    function paint() {
      lis.forEach(function (l, i) { l.classList.toggle('on', i === idx); });
      out.innerHTML = rows.map(function (r) {
        var n = vals[idx] * r.p;
        var shown = n < 1 ? (Math.round(n * 10) / 10).toFixed(1) : Math.round(n).toLocaleString('en-US');
        return '<div class="calc-row"><span>' + r.label + '</span><b>' + shown + '</b></div>';
      }).join('') + '<p class="cap">تقدير إحصائي لمجموعة عشوائية، لا يدل على أن أحداً بعينه مصاب.</p>';
    }
    function center(i, smooth) {
      wheel.scrollTo({ top: i * 40, behavior: smooth ? 'smooth' : 'auto' });
    }
    wheel.addEventListener('scroll', function () {
      var i = Math.round(wheel.scrollTop / 40);
      i = Math.max(0, Math.min(vals.length - 1, i));
      if (i !== idx) { idx = i; paint(); }
    }, { passive: true });
    lis.forEach(function (l, i) { l.addEventListener('click', function () { idx = i; center(i, true); paint(); }); });
    paint(); center(idx, false);
  });

  /* ---------- home: search + chips ---------- */
  var grid = document.querySelector('[data-grid]');
  if (grid) {
    var cards = [].slice.call(grid.querySelectorAll('.card'));
    var input = document.querySelector('[data-search]');
    var chips = [].slice.call(document.querySelectorAll('[data-filter]'));
    var empty = document.querySelector('[data-empty]');
    var curFilter = 'all';
    function norm(s) { return (s || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLowerCase(); }
    function apply() {
      var q = norm(input ? input.value : '');
      var shown = 0;
      cards.forEach(function (c) {
        var okF = curFilter === 'all' || c.getAttribute('data-id') === curFilter;
        var hay = norm(c.getAttribute('data-search-text') || c.textContent);
        var okQ = !q || hay.indexOf(q) >= 0;
        var vis = okF && okQ;
        c.style.display = vis ? '' : 'none';
        if (vis) shown++;
        var hit = c.querySelector('.card-hit');
        if (hit) {
          var topics = (c.getAttribute('data-topics') || '').split('|').filter(Boolean);
          var m = q ? topics.filter(function (t) { return norm(t).indexOf(q) >= 0; }) : [];
          hit.textContent = m.length ? m.join(' · ') : '';
          hit.style.display = m.length ? '' : 'none';
        }
      });
      if (empty) empty.style.display = shown ? 'none' : '';
    }
    if (input) input.addEventListener('input', apply);
    chips.forEach(function (ch) {
      ch.addEventListener('click', function () {
        curFilter = ch.getAttribute('data-filter');
        chips.forEach(function (o) { o.setAttribute('aria-pressed', o === ch ? 'true' : 'false'); });
        apply();
      });
    });
    apply();
  }
})();
