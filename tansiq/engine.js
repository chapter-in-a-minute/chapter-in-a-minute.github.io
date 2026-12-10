/* محرك «تنسيق»: تطبيع عربي، فهرسة نص فان دايك، اقتراح آيات وأقوال آبائية، وبحث.
   يشتغل في المتصفح وفي Node (للاختبار). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TansiqEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STOP = ('في من علي الي عن ان انه انها اني انا انت انتي هو هي هم هما نحن انتم كان كانت كانوا يكون تكون يكونوا هذا هذه ذلك تلك هؤلاء الذي التي الذين اللذين اللواتي ما لا لم لن لو كي كيما حتي لكن بل ثم او و ف ب ل ك يا ايضا كل بعض بين عند قبل بعد منذ خلال ضد نحو حول دون سوي غير مثل كما حيث اذ اذا اذن قد لقد هنا هناك الان اليوم دائما ابدا جدا فقط اي ايها ايه يا نعم لا وان لان لانه لانها لكنه لكنها وهي وهو وهي وهم به بها بهم له لها لهم منه منها منهم فيه فيها فيهم عليه عليها عليهم اليه اليها اليهم مع عنه عنها عنهم بيت').split(' ');
  var STOP_SET = {};
  for (var si = 0; si < STOP.length; si++) STOP_SET[STOP[si]] = 1;

  var TASHKEEL = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

  function norm(s) {
    s = String(s || '').replace(TASHKEEL, '');
    s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه');
    s = s.replace(/[^\u0621-\u064Aa-zA-Z0-9]+/g, ' ');
    return s.toLowerCase();
  }

  /* مفتاح مطابقة مبسّط: نشيل «ال» و«و/ف» في الأول، وبعض اللواحق */
  function key(t) {
    if (t.length > 4 && (t[0] === 'و' || t[0] === 'ف')) t = t.slice(1);
    if (t.length > 4 && t.slice(0, 2) === 'ال') t = t.slice(2);
    if (t.length > 5) {
      var sfx = ['هما', 'هم', 'ها', 'نا', 'كم', 'ات', 'ون', 'ين', 'ان', 'يه', 'ه'];
      for (var i = 0; i < sfx.length; i++) {
        if (t.length - sfx[i].length >= 3 && t.slice(-sfx[i].length) === sfx[i]) { t = t.slice(0, -sfx[i].length); break; }
      }
    }
    return t;
  }

  function tokenize(text) {
    var raw = norm(text).split(/\s+/), out = [];
    for (var i = 0; i < raw.length; i++) {
      var t = raw[i];
      if (!t || t.length < 3) continue;
      if (STOP_SET[t]) continue;
      var k = key(t);
      if (!k || k.length < 3 || STOP_SET[k]) continue;
      out.push(k);
    }
    return out;
  }

  /* ====== فهرس ====== */
  function Index(bible) {
    this.books = bible.books;
    this.bk = []; this.ch = []; this.vs = []; this.tx = [];
    var post = Object.create(null);
    for (var b = 0; b < this.books.length; b++) {
      var B = this.books[b];
      for (var c = 0; c < B.c.length; c++) {
        var C = B.c[c];
        for (var v = 0; v < C.length; v++) {
          var id = this.tx.length;
          this.bk.push(b); this.ch.push(c); this.vs.push(v); this.tx.push(C[v]);
          var tk = tokenize(C[v]), seen = Object.create(null);
          for (var i = 0; i < tk.length; i++) {
            if (seen[tk[i]]) continue; seen[tk[i]] = 1;
            (post[tk[i]] || (post[tk[i]] = [])).push(id);
          }
        }
      }
    }
    this.post = post;
    this.N = this.tx.length;
    this._norm = null;
  }

  Index.prototype.idf = function (k) {
    var p = this.post[k]; if (!p) return 0;
    return Math.log(1 + this.N / p.length);
  };

  Index.prototype.ref = function (b, c, v) {
    var B = this.books[b];
    var name = B.n;
    return name + ' ' + arNum(c + 1) + ':' + arNum(v + 1);   /* من غير مسافة بعد النقطتين: مع المسافة بيتقلب في العرض العربي (8:4 بدل 4:8) */
  };

  Index.prototype.text = function (b, c, v) {
    try { return this.books[b].c[c][v]; } catch (e) { return ''; }
  };

  function arNum(n) {
    return String(n);   /* أرقام إنجليزية زي باقي تطبيقات أبونا */
  }

  /* ====== مواضيع وأنكر آيات مختارة ====== */
  /* كل موضوع: كلمات مفتاحية + آيات مرجعية (b,c,v بإحصاء من 1) */
  var TOPICS = [
    { id: 'love', words: ['محبه', 'محب', 'حب', 'احب', 'يحب', 'تحب', 'المحبه', 'ود', 'مود'],
      refs: [[46,13,4],[62,4,8],[43,3,16],[43,13,34],[60,4,8],[40,22,37],[43,15,12]] },
    { id: 'repent', words: ['توبه', 'توب', 'تائب', 'ندم', 'يئس', 'رجوع', 'غفران', 'مغفره', 'يغفر', 'غفر'],
      refs: [[62,1,9],[42,15,7],[23,55,7],[19,51,10],[44,3,19],[40,11,28]] },
    { id: 'faith', words: ['ايمان', 'يؤمن', 'امن', 'مؤمن', 'ثق', 'ثقه', 'توكل'],
      refs: [[58,11,1],[41,9,23],[45,10,17],[59,2,17],[40,17,20]] },
    { id: 'hope', words: ['رجاء', 'ارجو', 'رجاءنا', 'امل', 'يأس', 'انتظار', 'منتظر'],
      refs: [[45,15,13],[45,8,25],[24,29,11],[19,42,11],[60,1,3]] },
    { id: 'pray', words: ['صلاه', 'صلاه', 'يصلي', 'نصلي', 'صلوات', 'صلاه', 'سجود', 'طلب', 'يطلب', 'دعاء'],
      refs: [[40,6,6],[52,5,17],[59,5,16],[42,18,1],[50,4,6],[40,7,7]] },
    { id: 'humility', words: ['اتضاع', 'متضع', 'تواضع', 'وداعه', 'كسره', 'انسحاق'],
      refs: [[60,5,5],[50,2,3],[40,11,29],[20,16,18],[59,4,6]] },
    { id: 'service', words: ['خدمه', 'خادم', 'خدام', 'يخدم', 'خدم', 'افتقاد', 'رعايه'],
      refs: [[40,20,28],[41,10,45],[60,4,10],[43,13,14],[40,25,40]] },
    { id: 'peace', words: ['سلام', 'طمانينه', 'هدوء', 'قلق', 'خوف', 'مطمئن'],
      refs: [[43,14,27],[50,4,7],[19,4,8],[23,26,3],[43,16,33]] },
    { id: 'trial', words: ['ضيق', 'تجربه', 'الم', 'وجع', 'مرض', 'شدائد', 'شدائد', 'حزن', 'الم'],
      refs: [[19,23,4],[23,41,10],[19,46,1],[47,4,17],[45,8,28]] },
    { id: 'thanks', words: ['شكر', 'اشكر', 'نشكر', 'شاكر', 'امتنان'],
      refs: [[52,5,18],[19,103,2],[51,3,15],[19,100,4]] },
    { id: 'joy', words: ['فرح', 'ابتهاج', 'سعاده', 'مفرح', 'بهجه'],
      refs: [[50,4,4],[43,15,11],[19,16,11],[45,12,12]] },
    { id: 'patience', words: ['صبر', 'صابر', 'احتمال', 'يحتمل', 'مطول', 'انتظار'],
      refs: [[59,1,3],[45,5,3],[58,10,36],[19,27,14]] },
    { id: 'salvation', words: ['خلاص', 'مخلص', 'فداء', 'فادي', 'ينجي', 'نجاه'],
      refs: [[43,3,16],[44,4,12],[45,10,9],[56,3,5],[49,2,8]] },
    { id: 'sin', words: ['خطيه', 'خطايا', 'اثم', 'ذنب', 'شر', 'فساد'],
      refs: [[45,3,23],[62,1,8],[45,6,23],[19,51,3]] },
    { id: 'heal', words: ['شفاء', 'يشفي', 'مرض', 'مريض', 'شفا', 'علاج'],
      refs: [[19,103,3],[23,53,5],[59,5,15],[40,8,17]] },
    { id: 'shepherd', words: ['راعي', 'الراعي', 'خراف', 'خروف', 'قطيع'],
      refs: [[19,23,1],[43,10,11],[23,40,11],[60,2,25]] },
    { id: 'light', words: ['نور', 'ضياء', 'ظلمه', 'استناره'],
      refs: [[43,8,12],[40,5,14],[19,119,105],[62,1,5]] },
    { id: 'mary', words: ['مريم', 'العذراء', 'ام النور', 'امنا'],
      refs: [[42,1,42],[42,1,38],[43,2,5],[42,1,48]] },
    { id: 'cross', words: ['صليب', 'صلب', 'فداء', 'دم', 'جراح'],
      refs: [[46,1,18],[48,6,14],[46,2,2],[23,53,5]] },
    { id: 'resurrect', words: ['قيامه', 'قام', 'القبر', 'قبر', 'حياة ابديه'],
      refs: [[46,15,20],[43,11,25],[40,28,6],[45,6,4]] },
    { id: 'grace', words: ['نعمه', 'نعم', 'احسان', 'عطيه'],
      refs: [[49,2,8],[47,12,9],[43,1,16],[56,2,11]] },
    { id: 'giving', words: ['عطاء', 'يعطي', 'عطيه', 'صدقه', 'بذل', 'عشور'],
      refs: [[47,9,7],[44,20,35],[20,11,25],[42,6,38]] },
    { id: 'feargod', words: ['مخافه', 'يخاف', 'خائف', 'تقوي'],
      refs: [[20,1,7],[21,12,13],[19,34,9],[58,12,28]] },
    { id: 'word', words: ['كلمه', 'الكتاب', 'الانجيل', 'وصيه', 'ناموس'],
      refs: [[58,4,12],[55,3,16],[19,119,105],[40,4,4]] },
    { id: 'church', words: ['كنيسه', 'جماعه', 'وحده', 'شركه', 'اجتماع'],
      refs: [[19,133,1],[46,12,12],[49,4,3],[40,18,20]] },
    { id: 'family', words: ['اسره', 'زواج', 'بيت', 'اولاد', 'ابناء', 'اب', 'ام', 'تربيه'],
      refs: [[49,5,25],[20,22,6],[6,24,15],[40,19,6]] },
    { id: 'death', words: ['موت', 'رحيل', 'نياحه', 'وداع', 'جنازه', 'فقد'],
      refs: [[19,116,15],[52,4,13],[43,11,25],[66,21,4]] },
    { id: 'nativity', words: ['ميلاد', 'الميلاد', 'مغاره', 'بيت لحم'],
      refs: [[42,2,11],[23,9,6],[40,2,1],[43,1,14]] },
    { id: 'youth', words: ['شباب', 'شاب', 'مراهق', 'جامعه', 'فتوه'],
      refs: [[54,4,12],[21,12,1],[19,119,9],[20,20,11]] }
  ];

  /* ====== أقوال آبائية ====== */
  /* كل قول مرتبط بمقطع (بداية–نهاية)، مش بعدد واحد، لأن المكتبة كده.
     فالقول يُعتبر مناسب لآية لو الآية جوّه مقطعه. */
  function QuoteBox(q) {
    this.f = q.f; this.r = q.r; this.l = q.l; this.q = q.q;
    this.by = Object.create(null);
    for (var i = 0; i < this.q.length; i++) {
      var x = this.q[i], k = x[0] + ':' + x[1];
      (this.by[k] || (this.by[k] = [])).push(i);
    }
  }
  QuoteBox.prototype.inVerse = function (b, c, v) {
    var list = this.by[b + ':' + c] || [], out = [];
    for (var i = 0; i < list.length; i++) {
      var x = this.q[list[i]];
      if (v >= x[2] && v <= x[3]) out.push(i);
    }
    return out;
  };

  var BIG_FATHERS = ['يوحنا الذهبي الفم', 'أغسطينوس', 'أثناسيوس الرسولي', 'كيرلس الكبير', 'باسيليوس الكبير',
    'غريغوريوس النيسي', 'غريغوريوس الكبير', 'أوريجينوس', 'جيروم', 'أمبروسيوس', 'مار أفرام السرياني',
    'مار يعقوب السروجي', 'أنطونيوس الكبير', 'مقاريوس الكبير', 'كيرلس الأورشليمي', 'إسحق السرياني',
    'غريغوريوس النزينزي', 'يوحنا كاسيان', 'ساويرس أسقف الاشمونين', 'أنبا شنودة رئيس المتوحدين',
    'إكليمنضس السكندري', 'ثيؤفلاكتيوس', 'ديديموس الضرير', 'هيسيخيوس الأورشليمي'];

  function quoteBase(x) {  /* ترتيب داخلي للقول نفسه، بغض النظر عن الموضوع */
    var s = 0;
    if (x[8]) s += 2;                 /* حرفي */
    if (x[5]) s += 2;                 /* له مرجع عمل */
    var L = x[6].length;
    if (L >= 110 && L <= 430) s += 2; else if (L > 620) s -= 3; else if (L < 70) s -= 2;
    var span = x[3] - x[2] + 1;
    if (span <= 3) s += 1.5; else if (span <= 10) s += 0.5; else if (span > 25) s -= 1;
    return s;
  }

  /* ====== مطابقة فقرة: أنسب مكان في مقال المستخدم لكل اقتراح ====== */
  function bestParagraph(paragraphs, text) {
    var tk = tokenize(text), want = Object.create(null);
    for (var i = 0; i < tk.length; i++) want[tk[i]] = 1;
    var best = -1, bestS = 0;
    for (var p = 0; p < paragraphs.length; p++) {
      var pt = tokenize(paragraphs[p]), uniq = Object.create(null), u = 0;
      for (var j = 0; j < pt.length; j++) if (want[pt[j]] && !uniq[pt[j]]) { uniq[pt[j]] = 1; u++; }
      if (u > bestS) { bestS = u; best = p; }
    }
    return { para: best, score: bestS };
  }

  /* ====== المحرك ====== */
  function Tansiq(bible, quotes) {
    this.idx = new Index(bible);
    this.qb = quotes ? new QuoteBox(quotes) : null;
    this.topicWords = [];
    for (var i = 0; i < TOPICS.length; i++) {
      var t = TOPICS[i], ks = {};
      for (var j = 0; j < t.words.length; j++) ks[key(norm(t.words[j]))] = 1;
      this.topicWords.push(ks);
    }
  }

  Tansiq.prototype.suggest = function (article, n, opts) {
    n = n || 4;
    var EXV = (opts && opts.v) || null;   /* آيات اتعرضت قبل كده: مانكرّرهاش */
    var EXQ = (opts && opts.q) || null;   /* أقوال اتعرضت قبل كده */
    var idx = this.idx, counts = Object.create(null), toks = tokenize(article), i;
    for (i = 0; i < toks.length; i++) counts[toks[i]] = (counts[toks[i]] || 0) + 1;
    var keys = Object.keys(counts);
    if (!keys.length) return { verses: [], sayings: [], topics: [] };

    var topKeys = Object.create(null);
    (function () {
      var arr = keys.map(function (k) { return [k, Math.min(counts[k], 3) * idx.idf(k)]; });
      arr.sort(function (a, b) { return b[1] - a[1]; });
      for (var q = 0; q < arr.length && q < 5; q++) if (arr[q][1] > 6) topKeys[arr[q][0]] = 1;
    })();

    var hasTop = Object.create(null);
    for (var tk0 in topKeys) {
      var pl0 = idx.post[tk0];
      if (pl0) for (var z0 = 0; z0 < pl0.length; z0++) hasTop[pl0[z0]] = 1;
    }

    var score = Object.create(null);
    for (i = 0; i < keys.length; i++) {
      var k = keys[i], w = Math.min(counts[k], 3), idf = idx.idf(k), p = idx.post[k];
      if (!p || !idf) continue;
      var add = idf * w;
      for (var j = 0; j < p.length; j++) score[p[j]] = (score[p[j]] || 0) + add;
    }

    /* المواضيع: تقوية آيات أنكر */
    var topicHit = [];
    for (i = 0; i < TOPICS.length; i++) {
      var words = this.topicWords[i], strength = 0;
      for (var kk in words) if (counts[kk]) strength += Math.min(counts[kk], 3);
      if (!strength) continue;
      topicHit.push({ id: TOPICS[i].id, strength: strength });
      var boost = 2.4 * strength;
      for (var r = 0; r < TOPICS[i].refs.length; r++) {
        var ref = TOPICS[i].refs[r], vid = this.vid(ref[0] - 1, ref[1] - 1, ref[2] - 1);
        if (vid >= 0) score[vid] = (score[vid] || 0) + boost;
      }
    }
    topicHit.sort(function (a, b) { return b.strength - a.strength; });

    /* دالة: قد إيه القول متصل بكلام المقال (كلمات مميزة مشتركة) */
    var self = this;
    /* قد إيه النص ده متصل بكلام المقال: عدد الكلمات المميزة المشتركة + وزنها */
    function overlap(text) {
      var tk = tokenize(text), seen = Object.create(null), wsum = 0, n = 0, hitTop = 0;
      for (var t = 0; t < tk.length; t++) {
        var w = tk[t];
        if (seen[w]) continue; seen[w] = 1;
        if (!counts[w]) continue;
        var idf = idx.idf(w);
        if (idf < 3.5) continue;          /* الكلمات الشائعة مش دليل صلة */
        wsum += Math.min(counts[w], 3) * idf; n++;
        if (topKeys[w]) hitTop++;
      }
      return { n: n, w: wsum, top: hitTop };
    }

    var cands = [];
    for (var id in score) {
      var s2 = score[id], t = idx.tx[id], L = t.length;
      var ntok = tokenize(t).length || 1;
      var ov = overlap(t);
      if (ov.n < 1) continue;
      s2 = (ov.w * 1.15 + s2 * 0.35) / Math.pow(ntok, 0.45);
      if (L > 340) s2 *= 0.82; else if (L < 45) s2 *= 0.8;
      if ((t.match(/ٱبْن|وَلَدَ/g) || []).length >= 3) s2 *= 0.55;
      cands.push([+id, s2, ov.n, ov.top]);
    }
    cands.sort(function (a, b) { return b[1] - a[1]; });

    var seenId = Object.create(null), ordered = [], self2 = this;
    function vkey(id) { return idx.bk[id] + '.' + idx.ch[id] + '.' + idx.vs[id]; }
    function skipV(id) { return !!(EXV && EXV[vkey(id)]); }
    function pushId(id) { if (id != null && id >= 0 && !seenId[id] && !skipV(id)) { seenId[id] = 1; ordered.push(id); } }
    for (var th1 = 0; th1 < topicHit.length; th1++) {
      var T0 = null;
      for (var q1 = 0; q1 < TOPICS.length; q1++) if (TOPICS[q1].id === topicHit[th1].id) { T0 = TOPICS[q1]; break; }
      if (!T0) continue;
      for (var r0 = 0; r0 < T0.refs.length; r0++) {
        var rf = T0.refs[r0];
        pushId(self2.vid(rf[0] - 1, rf[1] - 1, rf[2] - 1));
      }
    }
    for (i = 0; i < cands.length && ordered.length < n * 4; i++) if (cands[i][2] >= 2) pushId(cands[i][0]);
    for (i = 0; i < cands.length && ordered.length < n * 8; i++) pushId(cands[i][0]);

    var perBookMax = n >= 8 ? 3 : 2;
    var picked = [], perBook = Object.create(null), perChap = Object.create(null);
    for (i = 0; i < ordered.length && picked.length < n; i++) {
      var vid2 = ordered[i];
      if (!idx.tx[vid2] || skipV(vid2)) continue;
      var b = idx.bk[vid2], c = idx.ch[vid2], v = idx.vs[vid2];
      var ck = b + ':' + c;
      if (perChap[ck]) continue;
      if ((perBook[b] || 0) >= perBookMax) continue;
      perChap[ck] = 1; perBook[b] = (perBook[b] || 0) + 1;
      picked.push({ b: b, c: c, v: v, id: vid2 });
    }
    for (i = 0; i < ordered.length && picked.length < n; i++) {
      var vid3 = ordered[i];
      if (!idx.tx[vid3] || skipV(vid3)) continue;
      var dup2 = false;
      for (var pi = 0; pi < picked.length; pi++) if (picked[pi].id === vid3) { dup2 = true; break; }
      if (dup2) continue;
      picked.push({ b: idx.bk[vid3], c: idx.ch[vid3], v: idx.vs[vid3], id: vid3 });
    }

    /* القول الآبائي: لازم يكون جوّه مقطع الآية، وله صلة حقيقية بكلام المقال */
    function pickSaying(b, c, v) {
      if (!self.qb) return null;
      var list = self.qb.inVerse(b, c, v), best = null, bestS = -1e9;
      for (var q = 0; q < list.length; q++) {
        var x = self.qb.q[list[q]];
        var ov = overlap(x[6]);
        if (ov.n < 2 || ov.w < 9) continue;      /* لازم صلة حقيقية بكلامه */
        var sc = quoteBase(x) + ov.w * 0.6 + (BIG_FATHERS.indexOf(self.qb.f[x[4]]) >= 0 ? 1.5 : 0);
        if (sc > bestS) { bestS = sc; best = list[q]; }
      }
      if (best == null) return null;
      var y = self.qb.q[best];
      return { i: best, text: y[6], father: self.qb.f[y[4]], ref: self.qb.r[y[5]], link: self.qb.l[y[7]],
        literal: y[8], ov: bestS };
    }

    var out = picked.map(function (p) {
      return {
        b: p.b, c: p.c, v: p.v, text: idx.tx[p.id], ref: idx.ref(p.b, p.c, p.v),
        book: idx.books[p.b].n, saying: pickSaying(p.b, p.c, p.v)
      };
    });

    /* أقوال على الموضوع نفسه (مش مرتبطة بآية مقترحة) — بشرط صلة قوية */
    var sayings = [], used = {};
    for (i = 0; i < out.length; i++) if (out[i].saying) used[out[i].saying.i] = 1;
    if (this.qb) {
      var qs = this.qb.q, scored2 = [];
      for (i = 0; i < qs.length; i++) {
        if (used[i]) continue;
        var x2 = qs[i], L2 = x2[6].length;
        if (L2 < 90 || L2 > 560) continue;
        if (x2[3] - x2[2] > 14) continue;
        var ov2 = overlap(x2[6]);
        if (ov2.n < 1) continue;
        var sc2 = quoteBase(x2) + ov2.w * 0.6 + (BIG_FATHERS.indexOf(this.qb.f[x2[4]]) >= 0 ? 1.5 : 0) + ov2.top * 2;
        scored2.push([i, sc2, ov2]);
      }
      scored2.sort(function (a, b2) { return b2[1] - a[1]; });
      var seenTxt = {}, seenFather = {}, tiers = [
        function (o) { return o.n >= 3 && o.w >= 20 && o.top >= 1; },
        function (o) { return o.n >= 2 && o.w >= 10; },
        function (o) { return o.n >= 1; }
      ];
      var want = 3;
      for (var ti = 0; ti < tiers.length && sayings.length < want; ti++) {
        for (i = 0; i < scored2.length && sayings.length < want; i++) {
          var qi = scored2[i][0], x3 = qs[qi];
          if (used[qi]) continue;
          if (EXQ && EXQ[qi]) continue;
          if (!tiers[ti](scored2[i][2])) continue;
          var fa = this.qb.f[x3[4]];
          if (seenFather[fa]) continue;
          var sig = x3[6].slice(0, 40);
          if (seenTxt[sig]) continue;
          seenTxt[sig] = 1; seenFather[fa] = 1; used[qi] = 1;
          sayings.push({ text: x3[6], father: fa, ref: this.qb.r[x3[5]], link: this.qb.l[x3[7]],
            verse: idx.ref(x3[0] - 1, x3[1] - 1, x3[2] - 1), score: scored2[i][1], qi: qi });
        }
      }
    }
    return { verses: out, sayings: sayings, topics: topicHit.slice(0, 3) };
  };

  /* الأقوال بتوصل بعد النص، فبنركّبها على نفس المحرّك من غير ما نعيد الفهرسة */
  Tansiq.prototype.setQuotes = function (quotes) {
    this.qb = quotes ? new QuoteBox(quotes) : null;
  };

  Tansiq.prototype.vid = function (b, c, v) {
    var idx = this.idx;
    if (!idx.books[b] || !idx.books[b].c[c] || idx.books[b].c[c][v] === undefined) return -1;
    if (!idx._offsets) {
      idx._offsets = []; var n = 0;
      for (var i = 0; i < idx.books.length; i++) {
        idx._offsets.push(n);
        for (var j = 0; j < idx.books[i].c.length; j++) n += idx.books[i].c[j].length;
      }
    }
    var off = idx._offsets[b];
    for (var k = 0; k < c; k++) off += idx.books[b].c[k].length;
    return off + v;
  };

  /* ====== بحث ====== */
  Tansiq.prototype.search = function (query, limit) {
    limit = limit || 60;
    var idx = this.idx, toks = tokenize(query);
    if (!toks.length) return [];
    var uniq = [], seen = {};
    for (var i = 0; i < toks.length; i++) if (!seen[toks[i]]) { seen[toks[i]] = 1; uniq.push(toks[i]); }
    var lists = [];
    for (i = 0; i < uniq.length; i++) {
      var p = idx.post[uniq[i]];
      if (!p) return [];
      lists.push(p);
    }
    lists.sort(function (a, b) { return a.length - b.length; });
    var base = lists[0], res = [];
    var qn = norm(query).replace(/\s+/g, ' ').trim();
    outer:
    for (i = 0; i < base.length; i++) {
      var id = base[i];
      for (var j = 1; j < lists.length; j++) {
        var l = lists[j], ok = false;
        for (var z = 0; z < l.length; z++) { if (l[z] === id) { ok = true; break; } if (l[z] > id) break; }
        if (!ok) continue outer;
      }
      var t = idx.tx[id], sc = 0;
      if (qn.length > 3 && norm(t).indexOf(qn) >= 0) sc += 10;
      for (var u = 0; u < uniq.length; u++) if (norm(t).indexOf(uniq[u]) >= 0) sc += 1;
      res.push([id, sc]);
    }
    res.sort(function (a, b) { return b[1] - a[1] || a[0] - b[0]; });
    return res.slice(0, limit).map(function (r) {
      var id = r[0];
      return { b: idx.bk[id], c: idx.ch[id], v: idx.vs[id], text: idx.tx[id], ref: idx.ref(idx.bk[id], idx.ch[id], idx.vs[id]), book: idx.books[idx.bk[id]].n };
    });
  };

  return { Tansiq: Tansiq, tokenize: tokenize, norm: norm, arNum: arNum, TOPICS: TOPICS, bestParagraph: bestParagraph };
});
