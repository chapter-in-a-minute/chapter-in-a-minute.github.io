/* عامل خلفي: بيحمّل نص فان دايك ومكتبة الأقوال، وبيبني الفهرس، وبيرد بالاقتراحات والبحث.
   كده الواجهة ما بتتجمّدش أثناء الفهرسة. */
'use strict';
importScripts('engine.js');

var T = null, loading = false;

function prog(p, msg) { postMessage({ t: 'progress', p: p, msg: msg }); }

function fetchJson(url, onProgress) {
  return fetch(url, { credentials: 'same-origin' }).then(function (r) {
    if (!r.ok) throw new Error('تعذّر تحميل ' + url);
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

self.onmessage = function (e) {
  var m = e.data || {};
  if (m.cmd === 'init' && !loading && !T) {
    loading = true;
    prog(0.02, 'بجيب نص الكتاب المقدس…');
    var bible, quotes;
    fetchJson('data/bible.json', function (f) { prog(0.02 + f * 0.5, 'بجيب نص الكتاب المقدس… ' + Math.round(f * 100) + '٪'); })
      .then(function (b) {
        bible = b;
        prog(0.54, 'بجيب أقوال الآباء…');
        return fetchJson('data/quotes.json', function (f) { prog(0.54 + f * 0.32, 'بجيب أقوال الآباء… ' + Math.round(f * 100) + '٪'); });
      })
      .then(function (q) {
        quotes = q;
        prog(0.9, 'بفهرس النص…');
        return new Promise(function (res) { setTimeout(res, 30); });
      })
      .then(function () {
        T = new TansiqEngine.Tansiq(bible, quotes);
        bible = quotes = null;
        prog(1, 'جاهز');
        postMessage({ t: 'ready', books: T.idx.books.map(function (b) { return b.n; }) });
        loading = false;
      })
      .catch(function (err) {
        loading = false;
        postMessage({ t: 'error', msg: String((err && err.message) || err) });
      });
  } else if (m.cmd === 'suggest' && T) {
    try { postMessage({ t: 'suggest', data: T.suggest(m.text || '', m.n || 4), q: m.text }); }
    catch (err) { postMessage({ t: 'suggest', data: { verses: [], sayings: [], topics: [] } }); }
  } else if (m.cmd === 'search' && T) {
    try { postMessage({ t: 'search', data: T.search(m.q || '', 60) }); }
    catch (err) { postMessage({ t: 'search', data: [] }); }
  }
};
