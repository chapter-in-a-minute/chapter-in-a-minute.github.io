/* عامل خلفي: بيحمّل نص فان دايك ومكتبة الأقوال، وبيبني الفهرس، وبيرد بالاقتراحات والبحث.
   تلات مراحل: (١) نص خفيف يكفي للاقتراح بسرعة، (٢) أقوال الآباء في الخلفية، (٣) النص الكامل للبحث. */
'use strict';
importScripts('engine.js');

var T = null;                                  /* المحرّك الشغّال */
var QL = null;                                 /* أقوال الآباء */
var loading = false, qLoading = false, loadingFull = false, FULL = false;

function prog(p, msg) { postMessage({ t: 'progress', p: p, msg: msg }); }
function progFull(p, msg) { postMessage({ t: 'fprogress', p: p, msg: msg }); }

function fetchJson(url, onProgress) {
  return fetch(url, { credentials: 'same-origin' }).then(function (r) {
    if (!r.ok) throw new Error('تعذّر تحميل ' + url + ' (' + r.status + ')');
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
  fetchJson('data/suggest-quotes.json', function (f) {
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
  var m = e.data || {};

  if (m.cmd === 'init') {
    if (loading || T) return;
    loading = true;
    prog(0.05, 'بجيب نص الكتاب المقدس…');
    fetchJson('data/suggest-bible.json', function (f) {
      prog(0.05 + f * 0.85, 'بجيب نص الكتاب المقدس… ' + Math.round(f * 100) + '٪');
    })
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
        loadQuotes();
      })
      .catch(function (err) {
        loading = false;
        postMessage({ t: 'error', msg: String((err && err.message) || err) });
      });
    return;
  }

  if (m.cmd === 'quotes') { loadQuotes(); return; }

  if (m.cmd === 'full') {
    if (FULL) { postMessage({ t: 'full' }); return; }
    if (loadingFull) return;
    loadingFull = true;
    progFull(0.03, 'بجيب النص الكامل…');
    fetchJson('data/bible.json', function (f) {
      progFull(0.03 + f * 0.87, 'بجيب النص الكامل… ' + Math.round(f * 100) + '٪');
    })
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
        postMessage({ t: 'fullerr', msg: String((err && err.message) || err) });
      });
    return;
  }

  if (m.cmd === 'suggest' && T) {
    try { postMessage({ t: 'suggest', data: T.suggest(m.text || '', m.n || 4), q: m.text }); }
    catch (err) { postMessage({ t: 'suggest', data: { verses: [], sayings: [], topics: [] }, q: m.text }); }
    return;
  }

  if (m.cmd === 'search') {
    if (!FULL || !T) { postMessage({ t: 'needfull' }); return; }
    try { postMessage({ t: 'search', data: T.search(m.q || '', 60) }); }
    catch (err) { postMessage({ t: 'search', data: [] }); }
    return;
  }
};
