/* عامل خلفي: بيحمّل نص فان دايك ومكتبة الأقوال، وبيبني الفهرس، وبيرد بالاقتراحات والبحث.
   تلات مراحل: (١) نص خفيف يكفي للاقتراح بسرعة، (٢) أقوال الآباء في الخلفية، (٣) النص الكامل للبحث. */
'use strict';
importScripts('engine.js');

var T = null;                                  /* المحرّك الشغّال */
var QL = null;                                 /* أقوال الآباء */
var loading = false, qLoading = false, loadingFull = false, FULL = false;

function prog(p, msg) { postMessage({ t: 'progress', p: p, msg: msg }); }
function progFull(p, msg) { postMessage({ t: 'fprogress', p: p, msg: msg }); }

function friendly(err) {
  try { console.error('[tansiq]', err && (err.stack || err.message || err)); } catch (e) { }
  var m = String((err && err.message) || err || '');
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

function fetchJson(url, onProgress) {
  return fetch(url, { credentials: 'same-origin' }).then(function (r) {
    if (!r.ok) throw new Error('http-' + r.status + ' ' + url);
    var total = +(r.headers.get('Content-Length') || 0);
    if (!r.body || !r.body.getReader || !total) return r.json();
    var reader = r.body.getReader(), chunks = [], got = 0;
    return (function pump() {
      return reader.read().then(function (res) {
        if (res.done) {
          var buf = new Uint8Array(got), off = 0;
          chunks.forEach(function (c) { buf.set(c, off); off += c.length; });
          return JSON.parse(new TextDecoder('utf-8').decode(buf));
        }
        chunks.push(res.value); got += res.value.length;
        if (onProgress) onProgress(Math.min(1, got / total));
        return pump();
      });
    })();
  });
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

function handle(e) {
  var m = e.data || {};

  if (m.cmd === 'init') {
    if (loading || T) return;
    loading = true;
    prog(0.05, 'بجيب نص الكتاب المقدس…');
    withTimeout(fetchJson('data/sug-bible.json', function (f) {
      prog(0.05 + f * 0.85, 'بجيب نص الكتاب المقدس… ' + Math.round(f * 100) + '٪');
    }), 25000, 'نص الاقتراح')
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
    }), 60000, 'النص الكامل')
      .then(function (bible) {
        progFull(0.95, 'بفهرس البحث…');
        return new Promise(function (res) { setTimeout(res, 20); }).then(function () { return bible; });
      })
      .then(function (bible) {
        T = new TansiqEngine.Tansiq(bible, QL);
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

  if (m.cmd === 'suggest' && T) {
    if (!QL && !qLoading) loadQuotes();
    try { postMessage({ t: 'suggest', data: T.suggest(m.text || '', m.n || 4, m.exclude || null), q: m.text, more: !!m.more }); }
    catch (err) { postMessage({ t: 'suggest', data: { verses: [], sayings: [], topics: [] }, q: m.text }); }
    return;
  }

  if (m.cmd === 'kw') {
    /* البحث بالكلمة لازم النص الكامل؛ لو لسه، نطلب تحميله والتطبيق يستنى */
    if (!FULL || !T) { postMessage({ t: 'kw', data: null, q: m.q, need: true }); return; }
    try { postMessage({ t: 'kw', data: T.search(m.q || '', 12), q: m.q }); }
    catch (err) { postMessage({ t: 'kw', data: [], q: m.q }); }
    return;
  }

  if (m.cmd === 'search') {
    if (!FULL || !T) { postMessage({ t: 'needfull' }); return; }
    try { postMessage({ t: 'search', data: T.search(m.q || '', 60) }); }
    catch (err) { postMessage({ t: 'search', data: [] }); }
    return;
  }
}
