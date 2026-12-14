/* نواة البحث «اكتب بكلمة» — نص فان دايك. تشتغل في المتصفح وفي نود.
   الفهرس: جدول مسطّح واحد (مفاتيح مرتّبة + أرقام آيات في Int32Array)، مش مصفوفة لكل كلمة.
   الذاكرة صغيرة، والبحث بيلمس الآيات المطابقة بس. */
(function (root) {
  const STOP = new Set(('في من علي على الي عن ان انه انها اني انا انت هو هي هم هما نحن كان كانت يكون هذا هذه ذلك تلك هؤلاء الذي التي الذين ما لا لم لن لو ثم او و ف ب ل ك يا ايضا كل بعض بين عند قبل بعد منذ خلال ضد نحو حول دون غير مثل كما حيث اذ اذا اذن قد لقد هنا هناك الان دائما ابدا جدا فقط اي ايها ايه نعم له لها لهم به بها منه منها اليه عليها عليه').split(' '));

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[^\u0600-\u06FF\s]/g, ' ');
  }
  function toks(s) {
    return norm(s).split(/\s+/)
      .map(w => w.replace(/^(وال|بال|كال|فال|لل|ال|و|ب|ك|ف|ل)/, ''))
      .filter(w => w.length >= 2 && !STOP.has(w));
  }
  function rootOf(w) { return w.replace(/[\u0627\u0648\u064A]/g, '').replace(/(.)\1+/g, '$1'); }
  const rkey = (w) => rootOf(w) + ':' + w.length;

  function lowerBound(K, key) {
    let lo = 0, hi = K.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, k = K[mid];
      if (k === key) return mid;
      if (k < key) lo = mid + 1; else hi = mid - 1;
    }
    return -1;
  }

  function build(bible, onProgress) {
    const V = [];
    const df = new Map();      // مفتاح → عدد الآيات
    const add = (k) => df.set(k, (df.get(k) || 0) + 1);

    /* المرور الأول: نجمع الآيات ونعدّ كل مفتاح */
    for (let b = 0; b < bible.length; b++) {
      const bk = bible[b];
      for (let c = 0; c < bk.c.length; c++) {
        const ch = bk.c[c] || [];
        for (let v = 0; v < ch.length; v++) {
          const t = ch[v];
          if (!t || t.length < 8) continue;
          V.push({ b: b, c: c, v: v, text: t });
          const seen = new Set(), seenR = new Set();
          for (const w of toks(t)) {
            if (!seen.has(w)) { seen.add(w); add(w); }
            const k = rkey(w);
            if (!seenR.has(k)) { seenR.add(k); add('\u0001' + k); }
          }
        }
      }
    }

    /* جدول مسطّح: مفاتيح مرتّبة + إزاحات + أرقام الآيات */
    const K = Array.from(df.keys()).sort();
    const off = new Int32Array(K.length + 1);
    for (let i = 0; i < K.length; i++) off[i + 1] = off[i] + df.get(K[i]);
    const ids = new Int32Array(off[K.length]);
    const cur = Int32Array.from(off.subarray(0, K.length));
    const slotMap = new Map();
    for (let i = 0; i < K.length; i++) slotMap.set(K[i], i);
    df.clear();

    /* المرور التاني: نملأ الأرقام */
    for (let id = 0; id < V.length; id++) {
      const seen = new Set(), seenR = new Set();
      for (const w of toks(V[id].text)) {
        if (!seen.has(w)) {
          seen.add(w);
          const s = slotMap.get(w);
          if (s !== undefined) ids[cur[s]++] = id;
        }
        const k = '\u0001' + rkey(w);
        if (!seenR.has(k)) {
          seenR.add(k);
          const s2 = slotMap.get(k);
          if (s2 !== undefined) ids[cur[s2]++] = id;
        }
      }
      if (onProgress && (id & 8191) === 0) onProgress(id / V.length);
    }
    slotMap.clear();
    return { V: V, K: K, off: off, ids: ids, NT: null, N: V.length };
  }

  function slice(ix, key) {
    const s = lowerBound(ix.K, key);
    if (s < 0) return null;
    return ix.ids.subarray(ix.off[s], ix.off[s + 1]);
  }
  function dfOf(ix, key) { const s = lowerBound(ix.K, key); return s < 0 ? 0 : ix.off[s + 1] - ix.off[s]; }

  function refOf(ix, id, bible) {
    const v = ix.V[id];
    const name = bible ? bible[v.b].n : '';
    return name + ' ' + (v.c + 1) + ':' + (v.v + 1);
  }
  function ensureNT(ix) { if (!ix.NT) ix.NT = ix.V.map(v => norm(v.text)); return ix.NT; }

  function search(ix, q, opt) {
    opt = opt || {};
    const cap = opt.limit || 300;
    const bible = opt.bible || null;
    const normq = String(q || '').trim();
    if (normq.length < 2) return { items: [], books: [], total: 0, relaxed: false };
    const qw = [...new Set(toks(normq))];
    if (!qw.length) return { items: [], books: [], total: 0, relaxed: false };
    const N = ix.N;
    const multi = normq.split(/\s+/).filter(w => w.length > 1).length > 1;

    const sc = new Map();
    const bump = (id, field, addv) => {
      let e = sc.get(id);
      if (!e) { e = { ex: 0, ap: 0, s: 0 }; sc.set(id, e); }
      e[field]++; e.s += addv;
    };
    for (const w of qw) {
      const exact = slice(ix, w);
      const exactSet = exact ? new Set(exact) : null;
      if (exact) { const idf = Math.log(N / (1 + exact.length)); for (const id of exact) bump(id, 'ex', idf); }
      const keys = [...new Set([rkey(w), rootOf(w) + ':' + (w.length + 1), rootOf(w) + ':' + (w.length - 1)])];
      for (const k of keys) {
        const ids = slice(ix, '\u0001' + k);
        if (!ids || !ids.length) continue;
        const ridf = 0.55 * Math.log(N / (1 + ids.length));
        for (const id of ids) if (!exactSet || !exactSet.has(id)) bump(id, 'ap', ridf);
      }
    }

    const out = [];
    for (const [id, e] of sc) {
      const n = e.ex + e.ap;
      const allIn = n === qw.length;
      const text = ix.V[id].text;
      const phrase = multi && text.indexOf(normq) >= 0;
      const len = text.length;
      const short = len < 150 ? 1 : (len < 260 ? 0.5 : 0);
      out.push({ i: id, sc: e.s + short * 0.8 + (allIn ? 0.4 : 0) + (phrase ? 3 : 0), allIn, phrase, ex: e.ex });
    }
    out.sort((a, b) => (b.phrase - a.phrase) || (b.allIn - a.allIn) || (b.sc - a.sc));

    let list = out, relaxed = false;
    if (qw.length > 1) {
      const strict = out.filter(o => o.allIn);
      if (strict.length) list = strict; else relaxed = true;
    }
    /* الخط الأخير بالنص (بيبني ٦.٥ ميجا) — مقفول افتراضيًا: «مفيش» أصدق وأرخص */
    if (!list.length && opt.substringFallback === true) {
      const NT = ensureNT(ix);
      const needle = norm(normq).trim();
      const sub = [];
      if (needle.length >= 3) for (let i = 0; i < NT.length; i++) if (NT[i].indexOf(needle) >= 0) sub.push({ i, sc: 1, allIn: true, phrase: true, ex: 1 });
      if (sub.length) { list = sub; relaxed = true; }
    }
    const final = list.slice();
    const books = {};
    for (const o of final) { const r = refOf(ix, o.i, bible); const bn = r.replace(/ \d+:\d+$/, ''); books[bn] = (books[bn] || 0) + 1; }
    return {
      total: final.length,
      relaxed,
      books: Object.entries(books).sort((a, b) => b[1] - a[1]),
      items: final.slice(0, cap).map(o => ({ ref: refOf(ix, o.i, bible), text: ix.V[o.i].text, score: +o.sc.toFixed(2), phrase: o.phrase, exact: o.ex }))
    };
  }

  function names(namesData, q) {
    const nq = norm(q).trim();
    if (nq.length < 3) return [];
    const hits = [];
    for (const e of namesData) {
      for (const a of [e.name].concat(e.aliases || [])) {
        const na = norm(a).trim();
        if (na === nq) hits.push({ e, how: 'exact', alias: a });
        else if (na.length >= 4 && (nq.indexOf(na) >= 0 || na.indexOf(nq) >= 0)) hits.push({ e, how: 'near', alias: a });
      }
    }
    const seen = new Set();
    return hits.filter(h => { const k = h.e.name; if (seen.has(k)) return false; seen.add(k); return true; });
  }

  function passage(bible, range) {
    const b = range[0], c1 = range[1], v1 = range[2], v2 = range[3];
    const bk = bible[b], ch = bk.c[c1 - 1] || [], out = [];
    for (let v = v1; v <= Math.min(v2, ch.length); v++) if (ch[v - 1]) out.push({ ref: bk.n + ' ' + c1 + ':' + v, text: ch[v - 1] });
    return out;
  }

  const api = { norm, toks, rootOf, build, search, names, passage, refOf, dfOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SC = api;
})(typeof window !== 'undefined' ? window : globalThis);
