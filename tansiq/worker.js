/* عامل خلفي: بيحمّل نص فان دايك ومكتبة الأقوال، وبيبني الفهرس، وبيرد بالاقتراحات والبحث.
   تلات مراحل: (١) نص خفيف يكفي للاقتراح بسرعة، (٢) أقوال الآباء في الخلفية، (٣) النص الكامل للبحث. */
'use strict';
importScripts('engine.js');
/* محرك التخطيط الجديد: جملة جملة، وكل إضافة لها دليل. */
try { importScripts('plan.js'); } catch (e) { }
/* بحث «اكتب بكلمة»: كلمة → آيات بنص فان دايك. لو الملف مش موجود (كاش قديم)، العامل بيكمّل
   بالاقتراحات والمحرّك القديم بدل ما يقف خالص. */
var SC = null;
try { importScripts('search-core.js'); SC = self.SC || null; } catch (e) { SC = null; }

var T = null;                                  /* المحرّك الشغّال */
var PLANNER = null, plLoading = false, plQ = [];   /* محرك التخطيط (plan.js) */

function loadPlanner(cb) {
  if (PLANNER) { cb(null, PLANNER); return; }
  if (plLoading) { plQ.push(cb); return; }
  if (!self.TansiqPlan) { cb(new Error('plan.js مش متحمّل')); return; }
  plLoading = true;
  postMessage({ t: 'planprogress', p: 0.1, msg: 'بجيب معجم الآيات والأقوال…' });
  Promise.all([
    fetchJson('data/themes.json'),
    fetchJson('data/pairs.json'),
    fetchJson('data/sayings.json')
  ]).then(function (r) {
    try { self.TansiqPlan.setBooks((r[1] && r[1].books) || []); } catch (e) { }
    PLANNER = new self.TansiqPlan.Planner(r[0], r[2], r[1]);
    plLoading = false;
    var q = plQ; plQ = [];
    q.forEach(function (f) { try { f(null, PLANNER); } catch (e) { } });
    cb(null, PLANNER);
  }).catch(function (e) {
    plLoading = false;
    var q2 = plQ; plQ = [];
    q2.forEach(function (f) { try { f(e); } catch (e2) { } });
    cb(e);
  });
}
var SIX = null, SBIBLE = null, SNAMES = [], NAMESREADY = false;   /* فهرس البحث + نص الكتاب + الأسماء المعروفة */
var LASTQ = null;                                                  /* آخر بحث، عشان نعيده لو الأسماء وصلت بعده */

fetch('data/search-names.json', { credentials: 'same-origin' })
  .then(function (r) { return r.json(); })
  .then(function (d) {
    SNAMES = d.names || []; NAMESREADY = true;
    if (LASTQ) {
      var again = verseSearch(LASTQ.q, LASTQ.limit);
      if (again.named) postMessage({ t: LASTQ.cmd, data: again.list, q: LASTQ.q, total: again.total, named: true });
    }
  })
  .catch(function () { NAMESREADY = true; });
var QL = null;                                 /* أقوال الآباء */
var loading = false, qLoading = false, loadingFull = false, FULL = false;

function prog(p, msg) { postMessage({ t: 'progress', p: p, msg: msg }); }
function progFull(p, msg) { postMessage({ t: 'fprogress', p: p, msg: msg }); }

function friendly(err) {
  try { console.error('[tansiq]', err && (err.stack || err.message || err)); } catch (e) { }
  var m = String((err && err.message) || err || '');
  if (/abort/i.test(m)) return 'التحميل وقف — النت بطيء أو قطع. جرّب تاني.';
  if (/cache-miss/.test(m)) return 'ملف البحث مش متخزّن على الجهاز. افتح التطبيق من النت مرة واحدة وبعد كده يشتغل أوفلاين.';
  if (/http-|fetch|network|Failed|Load failed|timeout/i.test(m)) return 'النت قطع والملف ما وصلش. جرّب تاني.';
  if (/Unexpected|JSON\.parse|is not valid JSON|position/i.test(m)) return 'الملف ما وصلش كامل. جرّب تاني.';
  return 'حصل خطأ في التحميل. جرّب تاني.';
}

function withTimeout(p, ms, what) {
  return new Promise(function (res, rej) {
    var t = setTimeout(function () { rej(new Error('timeout ' + what)); }, ms);
    p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
  });
}

/* أوفلاين: لو الطلب فشل أو رجع ٥٠٤ من الـservice worker، نقرا نفس الملف من كاش
   التطبيق على الجهاز. كده البحث بيفضل شغال حتى لو الـservice worker مش بيعدّي
   طلبات الـworker عليه (ده اللي بيحصل في WebKit). */
function cacheJson(url) {
  if (!self.caches || !caches.keys) return Promise.reject(new Error('cache-miss ' + url));
  var abs;
  try { abs = new URL(url, self.location.href).href; } catch (e) { return Promise.reject(e); }
  return caches.keys().then(function (keys) {
    var mine = keys.filter(function (k) { return k.indexOf('tansiq-') === 0; });
    return Promise.all(mine.map(function (k) {
      return caches.open(k).then(function (c) { return c.match(abs, { ignoreSearch: true }); }).catch(function () { return null; });
    }));
  }).then(function (list) {
    for (var i = 0; i < list.length; i++) if (list[i]) return list[i].json();
    throw new Error('cache-miss ' + url);
  });
}

/* التحميل بيسيب أثر: لو الشبكة سكتت ٢٠ ثانية من غير ولا بايت، بنلغي الطلب
   بـAbortController. من غير كده الطلب بيفضل معلّق للأبد والواجهة تفضل بتلف. */
var IDLE_MS = 45000;
function netJson(url, onProgress) {
  var ac = null;
  try { ac = new AbortController(); } catch (e) { ac = null; }
  var idle = null, fin = false;
  function stop() { fin = true; clearTimeout(idle); }
  function bump() {
    if (fin || !ac) return;
    clearTimeout(idle);
    idle = setTimeout(function () { try { ac.abort(); } catch (e) { } }, IDLE_MS);
  }
  var opt = { credentials: 'same-origin' };
  if (ac) opt.signal = ac.signal;
  bump();
  return fetch(url, opt).then(function (r) {
    bump();
    if (!r.ok) throw new Error('http-' + r.status + ' ' + url);
    var total = +(r.headers.get('Content-Length') || 0);
    if (!r.body || !r.body.getReader || !total) {
      return r.json().then(function (j) { stop(); return j; }, function (e) { stop(); throw e; });
    }
    var reader = r.body.getReader(), chunks = [], got = 0;
    return (function pump() {
      return reader.read().then(function (res) {
        if (res.done) {
          stop();
          var buf = new Uint8Array(got), off = 0;
          chunks.forEach(function (c) { buf.set(c, off); off += c.length; });
          return JSON.parse(new TextDecoder('utf-8').decode(buf));
        }
        bump();
        chunks.push(res.value); got += res.value.length;
        if (onProgress) onProgress(Math.min(1, got / total));
        return pump();
      }, function (e) { stop(); throw e; });
    })();
  }, function (e) { stop(); throw e; }).catch(function (e) { stop(); throw e; });
}

function fetchJson(url, onProgress) {
  /* أوفلاين: الكاش الأول على طول، ومفيش داعي نستنى الشبكة */
  if (navigator.onLine === false) return cacheJson(url).catch(function () { return netJson(url, onProgress); });
  /* أول فتحة بعد بناء جديد: الملف ممكن يبقى لسه بيوصل أو النت يقطع لحظة.
     بنحاول تاني مرتين بهدوء قبل ما نعلن فشل. */
  function attempt(n) {
    return netJson(url, onProgress).catch(function (err) {
      return cacheJson(url).catch(function () {
        if (n < 2) {
          return new Promise(function (res) { setTimeout(res, 700 * (n + 1)); }).then(function () { return attempt(n + 1); });
        }
        throw err;
      });
    });
  }
  return attempt(0);
}

/* الأقوال: مرحلة مستقلة، ولو فشلت الاقتراح بيكمّل من غيرها */
function loadQuotes() {
  if (QL || qLoading) return;
  qLoading = true;
  postMessage({ t: 'qprogress', p: 0, msg: 'بجيب أقوال الآباء…' });
  fetchJson('data/sug-quotes.json', function (f) {
    postMessage({ t: 'qprogress', p: f, msg: 'بجيب أقوال الآباء… ' + Math.round(f * 100) + '٪' });
  })
    .then(function (q) {
      QL = q; qLoading = false;
      if (T) T.setQuotes(QL);
      postMessage({ t: 'sayings' });
    })
    .catch(function () { qLoading = false; postMessage({ t: 'qerr' }); });
}

self.onmessage = function (e) {
  try { handle(e); } catch (err) { postMessage({ t: 'error', msg: String((err && err.message) || err) }); }
};

/* بحث «اكتب بكلمة»: كلمة أو عبارة → آيات بنص فان دايك.
   لو اللي كتبه اسم معروف (الابن الضال، الجمرة…) بيبدأ بالمقطع الكامل، وبعده نتايج النص. */
function verseSearch(q, limit) {
  var query = String(q || '').trim();
  if (query.length < 2) return { list: [], total: 0 };
  var list = [], seen = {}, total = 0, named = false;

  function push(ref, text) {
    if (seen[ref]) return;
    seen[ref] = 1;
    list.push({ ref: ref, text: text });
  }

  if (SIX && SC) {
    try {
      var hits = SC.names(SNAMES, query);
      named = hits.length > 0;
      for (var h = 0; h < hits.length && h < 2; h++) {
        var e = hits[h];
        for (var p = 0; p < e.e.passages.length; p++) {
          var vs = SC.passage(SBIBLE, e.e.passages[p]);
          for (var v = 0; v < vs.length; v++) push(vs[v].ref, vs[v].text);
        }
      }
      var r = SC.search(SIX, query, { limit: limit, bible: SBIBLE });
      total = r.total;
      for (var i = 0; i < r.items.length; i++) push(r.items[i].ref, r.items[i].text);
    } catch (err) { /* نكمل بالمحرّك القديم */ }
  }

  if (!list.length && T) {
    try {
      var old = T.search(query, limit) || [];
      for (var j = 0; j < old.length; j++) push(old[j].ref, old[j].text);
      total = old.length;
    } catch (err2) { }
  }
  return { list: list.slice(0, limit), total: total || list.length, named: named };
}

function handle(e) {
  var m = e.data || {};

  if (m.cmd === 'ping') { postMessage({ t: 'pong' }); return; }

  if (m.cmd === 'init') {
    if (loading || T) return;
    loading = true;
    prog(0.05, 'بجيب نص الكتاب المقدس…');
    withTimeout(fetchJson('data/sug-bible.json', function (f) {
      prog(0.05 + f * 0.85, 'بجيب نص الكتاب المقدس… ' + Math.round(f * 100) + '٪');
    }), 120000, 'نص الاقتراح')
      .then(function (bible) {
        prog(0.93, 'بفهرس النص…');
        return new Promise(function (res) { setTimeout(res, 20); }).then(function () { return bible; });
      })
      .then(function (bible) {
        T = new TansiqEngine.Tansiq(bible, null);
        bible = null;
        prog(1, 'جاهز');
        postMessage({ t: 'ready', books: T.idx.books.map(function (b) { return b.n; }) });
        loading = false;
      })
      .catch(function (err) {
        loading = false;
        postMessage({ t: 'error', msg: friendly(err) });
      });
    return;
  }

  if (m.cmd === 'quotes') { loadQuotes(); return; }

  if (m.cmd === 'full') {
    if (FULL) { postMessage({ t: 'full' }); return; }
    if (loadingFull) return;
    loadingFull = true;
    progFull(0.03, 'بجيب النص الكامل…');
    withTimeout(fetchJson('data/bible.json', function (f) {
      progFull(0.03 + f * 0.87, 'بجيب النص الكامل… ' + Math.round(f * 100) + '٪');
    }), 300000, 'النص الكامل')
      .then(function (bible) {
        progFull(0.95, 'بفهرس البحث…');
        return new Promise(function (res) { setTimeout(res, 20); }).then(function () { return bible; });
      })
      .then(function (bible) {
        T = new TansiqEngine.Tansiq(bible, QL);
        try { if (SC) { SBIBLE = bible.books; SIX = SC.build(SBIBLE); } } catch (err) { SIX = null; }
        FULL = true; loadingFull = false;
        progFull(1, 'جاهز');
        postMessage({ t: 'full' });
      })
      .catch(function (err) {
        loadingFull = false;
        postMessage({ t: 'fullerr', msg: friendly(err) });
      });
    return;
  }

  if (m.cmd === 'suggest' && !T) { postMessage({ t: 'notready' }); return; }

  if (m.cmd === 'plan') {
    /* خطة الإضافة جوّه النص: معجم المواضيع + جمل عظات مربوطة بآياتها + الأقوال */
    loadPlanner(function (err, P) {
      if (err || !P) { postMessage({ t: 'planerr', msg: friendly(err || new Error('no planner')) }); return; }
      try {
        var pl = P.plan(String(m.text || ''), { verses: m.verses || 3, sayings: m.sayings == null ? 1 : m.sayings });
        postMessage({ t: 'plan', data: pl, q: m.text });
      } catch (e2) {
        postMessage({ t: 'planerr', msg: 'حصل خطأ في تجهيز الإضافات. جرّب تاني.' });
      }
    });
    return;
  }

  if (m.cmd === 'suggest' && T) {
    if (!QL && !qLoading) loadQuotes();
    try { postMessage({ t: 'suggest', data: T.suggest(m.text || '', m.n || 4, m.exclude || null), q: m.text, more: !!m.more }); }
    catch (err) { postMessage({ t: 'suggest', data: { verses: [], sayings: [], topics: [] }, q: m.text }); }
    return;
  }

  if (m.cmd === 'kw') {
    /* البحث بالكلمة لازم النص الكامل؛ لو لسه، نطلب تحميله والتطبيق يستنى */
    if (!FULL || !T) { postMessage({ t: 'kw', data: null, q: m.q, need: true }); return; }
    LASTQ = { cmd: 'kw', q: m.q, limit: 12 };
    var kw = verseSearch(m.q, 12);
    postMessage({ t: 'kw', data: kw.list, q: m.q, total: kw.total, named: kw.named });
    return;
  }

  if (m.cmd === 'search') {
    if (!FULL || !T) { postMessage({ t: 'needfull' }); return; }
    LASTQ = { cmd: 'search', q: m.q, limit: 60 };
    var sr = verseSearch(m.q, 60);
    postMessage({ t: 'search', data: sr.list, total: sr.total, named: sr.named });
    return;
  }
}
