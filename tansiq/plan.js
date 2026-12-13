/* محرك «تنسيق» للتخطيط: يفهم المقال جملة جملة، ويختار لكل جملة آية أو قول آبائي
   يكمّل معناها، ويحدد مكانه جوّه النص — من غير ما يتغيّر حرف من كلام صاحبه.

   المصادر كلها من عندنا وبتشتغل أوفلاين:
   - themes.json : ٤٢ موضوع بكلمات دالة وأوزان + آيات مختارة بنص فان دايك.
   - pairs.json  : جمل حقيقية من عظات التطبيق، كل جملة مربوطة بآيتها (١٠٠٠+ زوج).
   - sayings.json: أقوال آبائية لكل آية، باسم الأب ومرجعه.
   المحرك بيقيس تشابه الجملة بأقرب جملة متخزّنة، وبيتحقق من الموضوع، وبيعدّ
   أدلة ملموسة قبل ما يحط أي إضافة. مفيش إضافة من غير دليل. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TansiqPlan = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TASHKEEL = /[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g;
  var STOP = ('في من علي الي عن ان انه انها اني انا انت انتي هو هي هم هما نحن انتم كان كانت كانوا يكون تكون يكونوا '
    + 'هذا هذه ذلك تلك هؤلاء الذي التي الذين اللذين اللواتي ما لا لم لن لو كي كيما حتي لكن بل ثم او و ف ب ل ك يا '
    + 'ايضا كل بعض بين عند قبل بعد منذ خلال ضد نحو حول دون سوي غير مثل كما حيث اذ اذا اذن قد لقد هنا هناك الان '
    + 'اليوم دائما ابدا جدا فقط اي ايها ايه نعم وان لان لانه لانها لكنه لكنها وهي وهو وهم به بها بهم له لها لهم '
    + 'منه منها منهم عليه عليها عليهم اليه اليها اليهم مع فيه فيها فيهم هكذا كذلك عليه الا انما فان كان '
    + 'انهم انك انا لك لنا لكم وله ولها ونحن وهذه وهذا شيء شيئا شيئان كون يكون قدير قادر').split(' ');

  var STOP_SET = Object.create(null);
  for (var si = 0; si < STOP.length; si++) if (STOP[si]) STOP_SET[STOP[si]] = 1;

  function norm(s) {
    s = String(s || '').replace(TASHKEEL, '');
    s = s.replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A')
      .replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A').replace(/\u0629/g, '\u0647');
    s = s.replace(/[^\u0621-\u064Aa-zA-Z0-9]+/g, ' ');
    return s.toLowerCase();
  }

  /* جذر خفيف: نشيل السوابق واللواحق الشائعة، وبعدين نرجع أول ٤ حروف —
     كده «الصلاة» و«يصلّون» و«صلوات» يبقوا نفس المفتاح. */
  var PREF = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ف', 'ب', 'ك', 'ل', 'ي', 'ت', 'ن', 'ا', 'م', 'س'];
  var SUFF = ['هما', 'هم', 'هن', 'ها', 'كم', 'كن', 'نا', 'ات', 'ون', 'ين', 'ان', 'وا', 'تم', 'تن', 'يه', 'ه', 'ي', 'ا'];
  function key(t) {
    if (t.length > 4) {
      for (var p = 0; p < PREF.length; p++) {
        if (t.length - PREF[p].length >= 3 && t.indexOf(PREF[p]) === 0) { t = t.slice(PREF[p].length); break; }
      }
    }
    if (t.length > 5) {
      for (var s = 0; s < SUFF.length; s++) {
        if (t.length - SUFF[s].length >= 3 && t.slice(-SUFF[s].length) === SUFF[s]) { t = t.slice(0, -SUFF[s].length); break; }
      }
    }
    if (t.length > 4) t = t.slice(0, 4);
    return t;
  }

  function tokens(text) {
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

  function uniq(tk) {
    var o = Object.create(null), out = [];
    for (var i = 0; i < tk.length; i++) if (!o[tk[i]]) { o[tk[i]] = 1; out.push(tk[i]); }
    return out;
  }

  /* ===== تقطيع المقال لجمل: بنقط النص نفسه، من غير أي تعديل ===== */
  var ENDERS = '.!?\u061F\u2026\u061B:';
  function segment(text) {
    var t = String(text || ''), out = [], start = 0, i, n = t.length;
    function push(endAt) {
      var raw = t.slice(start, endAt);
      if (!raw.trim()) { start = endAt; return; }
      out.push({ s: start, e: endAt, t: raw });
      start = endAt;
    }
    for (i = 0; i < n; i++) {
      var ch = t[i];
      if (ch === '\n') { push(i + 1); continue; }
      if (ENDERS.indexOf(ch) >= 0) {
        var j = i + 1;
        while (j < n && '"\u00BB\u201D\u2026.!?'.indexOf(t[j]) >= 0) j++;
        push(j);
        i = j - 1;
      }
    }
    if (start < n) push(n);
    var merged = [];
    for (var k = 0; k < out.length; k++) {
      var cur = out[k];
      if (merged.length && tokens(cur.t).length < 3) {
        var prev = merged[merged.length - 1];
        prev.e = cur.e; prev.t = t.slice(prev.s, prev.e);
      } else merged.push({ s: cur.s, e: cur.e, t: cur.t });
    }
    for (var m = 0; m < merged.length; m++) merged[m].i = m;
    return merged;
  }

  /* مطابقة كلمة دالة: مساواة، أو جذر مشترك من ٤ حروف، أو كلمة من ٣ حروف
     جوّه كلمة أطول شوية (محب ← محبه). ممنوع المطابقة على ٣ حروف لكلمتين طويلتين
     (بيت ≠ بيت لحم)، وممنوع الكلمات المركّبة. */
  function cueHit(tok, cue) {
    if (!tok || !cue || tok.length < 3 || cue.length < 3) return false;
    if (cue.indexOf(' ') >= 0) return false;
    if (tok === cue) return true;
    if (tok.length >= 4 && cue.length >= 4) return tok.slice(0, 4) === cue.slice(0, 4);
    if (cue.length === 3 && tok.length <= 5 && tok.indexOf(cue) === 0) return true;
    if (tok.length === 3 && cue.length <= 5 && cue.indexOf(tok) === 0) return true;
    return false;
  }

  function Planner(themesDoc, sayingsDoc, pairsDoc) {
    var T = (themesDoc && themesDoc.themes) || themesDoc || [], i;
    this.themes = [];
    this.themeById = Object.create(null);
    this.verseById = Object.create(null);
    this.sayings = Object.create(null);
    this.exclSet = Object.create(null);
    var df = Object.create(null), N = 0;
    for (i = 0; i < T.length; i++) {
      var th = T[i], cues = [], vlist = [];
      for (var c = 0; c < (th.cues || []).length; c++) cues.push([norm(th.cues[c][0]).trim(), +th.cues[c][1] || 1]);
      for (var r = 0; r < (th.refs || []).length; r++) {
        var v = th.refs[r], id = v.b + ':' + v.c + ':' + v.v;
        var u = uniq(tokens(v.t)), kk;
        for (kk = 0; kk < u.length; kk++) df[u[kk]] = (df[u[kk]] || 0) + 1;
        N++;
        var rec = { id: id, b: v.b, c: v.c, v: v.v, t: v.t, theme: th.id, themeName: th.name,
          tok: u, len: v.t.length, p: v.p || 0 };
        vlist.push(rec);
        if (!this.verseById[id]) this.verseById[id] = rec;
      }
      var threc = { id: th.id, name: th.name, cues: cues, verses: vlist, excl: th.excl || [] };
      for (var xe = 0; xe < (th.excl || []).length; xe++) this.exclSet[th.excl[xe]] = 1;
      this.themes.push(threc);
      this.themeById[th.id] = threc;
    }
    this.N = N || 1;
    this.df = df;

    var S = (sayingsDoc && sayingsDoc.sayings) || [];
    for (i = 0; i < S.length; i++) {
      var y = S[i], vid = y.b + ':' + y.c + ':' + y.v;
      (this.sayings[vid] || (this.sayings[vid] = [])).push(y);
    }

    /* فهرس أزواج (جملة حقيقية → آية) */
    var PA = (pairsDoc && pairsDoc.pairs) || [];
    this.pairs = [];
    var pdf = Object.create(null), pN = 0, post = Object.create(null);
    for (i = 0; i < PA.length; i++) {
      var pr = PA[i];
      var ps = Array.isArray(pr) ? pr[0] : pr.s;      /* الملف المضغوط بيخزّن [جملة,سفر,إصحاح,آية] */
      var pb = Array.isArray(pr) ? pr[1] : pr.b;
      var pc = Array.isArray(pr) ? pr[2] : pr.c;
      var pv = Array.isArray(pr) ? pr[3] : pr.v;
      var pu = uniq(tokens(ps));
      if (pu.length < 3) continue;
      var idx = this.pairs.length;
      this.pairs.push({ s: ps, b: pb, c: pc, v: pv, tok: pu });
      for (var q = 0; q < pu.length; q++) {
        pdf[pu[q]] = (pdf[pu[q]] || 0) + 1;
        (post[pu[q]] || (post[pu[q]] = [])).push(idx);
      }
      pN++;
    }
    this.pN = pN || 1;
    this.pdf = pdf;
    this.post = post;
    /* نص آيات الأزواج اللي مش في المعجم */
    var PV = (pairsDoc && pairsDoc.verses) || {};
    for (var vk in PV) {
      if (this.verseById[vk]) continue;
      var parts = vk.split(':');
      this.verseById[vk] = { id: vk, b: +parts[0], c: +parts[1], v: +parts[2], t: PV[vk],
        theme: '', themeName: '', tok: uniq(tokens(PV[vk])), len: PV[vk].length, p: 1 };
    }
  }

  Planner.prototype.idf = function (k) { var d = this.df[k] || 0; return d ? Math.log(1 + this.N / d) : 0; };
  Planner.prototype.pidf = function (k) { var d = this.pdf[k] || 0; return d ? Math.log(1 + this.pN / d) : 0; };

  /* تشابه جملة بجمل مخزّنة: مجموع أوزان الكلمات المشتركة ÷ جذر الطولين */
  Planner.prototype.retrieve = function (sTok, topN) {
    var u = uniq(sTok), hits = Object.create(null), hitsN = Object.create(null), i, k;
    var sw = 0;
    for (i = 0; i < u.length; i++) {
      var w = this.pidf(u[i]);
      sw += w;
      var list = this.post[u[i]];
      if (!list) continue;
      for (var j = 0; j < list.length; j++) {
        hits[list[j]] = (hits[list[j]] || 0) + w;
        (hitsN[list[j]] || (hitsN[list[j]] = 0));
        hitsN[list[j]]++;
      }
    }
    if (!sw) return [];
    var out = [];
    for (k in hits) {
      if ((hitsN[k] || 0) < 2) continue;
      var p = this.pairs[+k], pw = 0;
      for (i = 0; i < p.tok.length; i++) pw += this.pidf(p.tok[i]);
      var sim = hits[k] / Math.sqrt(sw * (pw || 1));
      out.push({ pair: p, sim: sim });
    }
    out.sort(function (a, b) { return b.sim - a.sim; });
    return out.slice(0, topN || 6);
  };

  Planner.prototype.themeScores = function (sTok) {
    var out = [], seen = Object.create(null), i, k;
    for (i = 0; i < sTok.length; i++) seen[sTok[i]] = 1;
    for (var ti = 0; ti < this.themes.length; ti++) {
      var th = this.themes[ti], sum = 0, hits = 0, strong = 0, names = [];
      for (var ci = 0; ci < th.cues.length; ci++) {
        var cue = th.cues[ci][0], w = th.cues[ci][1];
        for (k in seen) {
          if (cueHit(k, cue)) { sum += w; hits++; if (w >= 3) strong++; names.push(cue); break; }
        }
      }
      if (!hits) continue;
      out.push({ id: th.id, name: th.name, score: sum + (hits - 1) * 1.2 + strong * 0.6, hits: hits, cues: names });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  };

  Planner.prototype.verseThemeMatch = function (vr, theme) {
    for (var ci = 0; ci < theme.cues.length; ci++)
      for (var k in vr.tok) if (cueHit(k, theme.cues[ci][0])) return true;
    return false;
  };

  /* ===== الخطة ===== */
  Planner.prototype.plan = function (text, opts) {
    var self0 = this;
    opts = opts || {};
    var sents = segment(text);
    var want = opts.verses || 3, wantSay = opts.sayings == null ? 1 : opts.sayings;
    var MIN_RET = opts.minRet == null ? 0.42 : opts.minRet;
    var MIN_THEME = opts.minTheme == null ? 3.0 : opts.minTheme;
    var MIN_SCORE = opts.minScore == null ? 7.0 : opts.minScore;
    var i, k;

    var cands = [], thBestMap = Object.create(null);
    for (i = 0; i < sents.length; i++) {
      var sTok = uniq(tokens(sents[i].t));
      if (sTok.length < 3) continue;
      var th = this.themeScores(sTok);
      for (var tb = 0; tb < th.length; tb++) {
        if (!thBestMap[th[tb].id] || thBestMap[th[tb].id].score < th[tb].score) thBestMap[th[tb].id] = th[tb];
      }
      var best = th.length ? th[0] : null;
      var seen = Object.create(null);

      /* (١) أقرب جملة حقيقية من عظاتنا — دليل قوي إن الآية دي على المعنى ده */
      var ret = this.retrieve(sTok, 8).filter(function (x) {
        return !self0.exclSet[x.pair.b + ':' + x.pair.c + ':' + x.pair.v];
      });
      for (var r1 = 0; r1 < ret.length; r1++) {
        var hit = ret[r1];
        if (hit.sim < MIN_RET) break;
        var vid = hit.pair.b + ':' + hit.pair.c + ':' + hit.pair.v;
        if (seen[vid]) continue;
        seen[vid] = 1;
        var vr1 = this.verseById[vid];
        var score1 = hit.sim * 14 + (vr1 && vr1.p ? 1.0 : 0);
        if (best && this.themeById[best.id] && vr1 && this.verseThemeMatch(vr1, this.themeById[best.id])) score1 += 1.0;
        cands.push({ si: i, id: vid, b: hit.pair.b, c: hit.pair.c, v: hit.pair.v, score: score1,
          via: 'pair', sim: Math.round(hit.sim * 100) / 100, theme: best ? best.id : '', themeName: best ? best.name : '',
          text: vr1 ? vr1.t : '' });
      }

      /* (٢) آيات الموضوع: بشرط دليل من نص الجملة أو من نص الآية نفسها */
      for (var t1 = 0; t1 < Math.min(2, th.length); t1++) {
        var thm = th[t1];
        if (thm.score < MIN_THEME) continue;
        var theme = this.themeById[thm.id];
        if (!theme) continue;
        for (var vv = 0; vv < theme.verses.length; vv++) {
          var vr = theme.verses[vv];
          if (seen[vr.id]) continue;
          var ov = 0, ovN = 0;
          for (k in vr.tok) if (sTok.indexOf(vr.tok[k]) >= 0) { ov += this.idf(vr.tok[k]); ovN++; }
          var self = this.verseThemeMatch(vr, theme);
          if (ov <= 0 && !self) continue;
          /* الدليل: كلمتين مشتركتين مع الجملة، أو كلمة واحدة + موضوع قوي جدًا */
          /* لازم دليل مميّز: كلمة مشتركة نادرة في الآيات، مش كلمة عامة زي «الحق» */
          var ovD = 0;
          for (k in vr.tok) if (sTok.indexOf(vr.tok[k]) >= 0 && this.idf(vr.tok[k]) >= 2.0) ovD++;
          if (ovD < 1) continue;
          if (ovN < 2 && thm.score < 9) continue;
          var lenB = (vr.len >= 45 && vr.len <= 200) ? 1.2 : (vr.len <= 260 ? 0.4 : -1.0);
          var sc = thm.score * 1.1 + ov * 1.5 + (self ? 1.6 : 0) + (vr.p ? 1.0 : 0) + lenB;
          seen[vr.id] = 1;
          cands.push({ si: i, id: vr.id, b: vr.b, c: vr.c, v: vr.v, score: sc, via: 'theme',
            sim: 0, theme: thm.id, themeName: thm.name, text: vr.t });
        }
      }
    }

    /* الآية اللي عليها قول آبائي بتسبق، عشان القول يبقى على آية مختارة فعلاً */
    for (var cq = 0; cq < cands.length; cq++) {
      if (this.sayings[cands[cq].id] && this.sayings[cands[cq].id].length) cands[cq].score += 1.2;
    }
    cands.sort(function (a, b) { return b.score - a.score; });
    var slots = [], usedSent = Object.create(null), usedVerse = Object.create(null), usedTheme = Object.create(null);
    var perSent = opts.perSent == null ? 2 : opts.perSent;      /* أقصى عدد إضافات بعد الجملة الواحدة */
    var secondMin = MIN_SCORE + 2.5;                            /* التانية لازم تكون أوثق */
    for (var c2 = 0; c2 < cands.length && slots.length < want; c2++) {
      var cd = cands[c2];
      var used = usedSent[cd.si] || 0;
      if (used >= perSent || usedVerse[cd.id]) continue;
      if (cd.score < MIN_SCORE) continue;
      if (used >= 1 && cd.score < secondMin) continue;
      if (cd.theme && usedTheme[cd.theme]) continue;
      usedSent[cd.si] = used + 1; usedVerse[cd.id] = 1;
      if (cd.theme) usedTheme[cd.theme] = 1;
      slots.push({
        si: cd.si, kind: 'v', id: cd.id, b: cd.b, c: cd.c, v: cd.v, text: cd.text || (this.verseById[cd.id] || {}).t || '',
        theme: cd.theme, themeName: cd.themeName, score: Math.round(cd.score * 10) / 10,
        via: cd.via, sim: cd.sim
      });
    }

    /* القول الآبائي: لازم يكون على الآية نفسها (كلمات مشتركة مع نصها) وعلى معنى الجملة.
       القول في sayings.json مربوط بالآية من التفسير نفسه (نقطة التفسير ← قول الأب المنقول فيها)،
       فلو مفيش قول بيشترك في كلمتين مع نص الآية، بناخد قول التفسير المربوط بالآية طول ما هو
       بيشترك في كلمة واحدة مع الجملة اللي هينزل بعدها — وإلا نسيبه فاضي. */
    if (wantSay > 0 && slots.length) {
      var bestQ = null, fallbackQ = null;
      for (var sl = 0; sl < slots.length; sl++) {
        var list = this.sayings[slots[sl].id] || [];
        var vTok = uniq(tokens(slots[sl].text));
        var sTok2 = uniq(tokens(sents[slots[sl].si].t));
        for (var q2 = 0; q2 < list.length; q2++) {
          var y = list[q2], yTok = uniq(tokens(y.t)), vHit = 0, sHit = 0;
          for (var a = 0; a < yTok.length; a++) {
            if (vTok.indexOf(yTok[a]) >= 0) vHit++;
            if (sTok2.indexOf(yTok[a]) >= 0) sHit++;
          }
          if (vHit >= 2 && sHit >= 1) {                 /* قول على الآية وعلى كلامه */
            var qsc = vHit * 2 + sHit * 1.5 + (y.r ? 1 : 0);
            if (!bestQ || qsc > bestQ.qsc) bestQ = { qsc: qsc, slot: sl, y: y };
          } else if (sHit >= 1 && (y.t || '').length >= 70) {
            /* مربوط بالآية من التفسير، وبيوافق الجملة في كلمة على الأقل */
            if (!fallbackQ) fallbackQ = { qsc: sHit, slot: sl, y: y, weak: true };
          }
        }
      }
      if (!bestQ) bestQ = fallbackQ;
      if (bestQ) {
        slots[bestQ.slot].saying = {
          text: bestQ.y.t, father: fatherName(bestQ.y.f), fatherRaw: bestQ.y.f,
          source: bestQ.y.r || '', link: bestQ.y.l || '', weak: !!bestQ.weak
        };
      }
    }

    /* بدائل لكل إضافة (لزرار «تغيير») */
    for (var s3 = 0; s3 < slots.length; s3++) {
      var alts = [];
      for (var c3 = 0; c3 < cands.length && alts.length < 8; c3++) {
        var a2 = cands[c3];
        if (a2.si !== slots[s3].si || a2.id === slots[s3].id || usedVerse[a2.id]) continue;
        if (a2.score < MIN_SCORE - 1.5) continue;
        var altQ = null;
        var alist = this.sayings[a2.id] || [];
        for (var aq = 0; aq < alist.length; aq++) {
          var yy = alist[aq], yt = uniq(tokens(yy.t)), vh = 0, sh = 0, avt = uniq(tokens(a2.text || '')), ast = uniq(tokens(sents[a2.si].t));
          for (var ai = 0; ai < yt.length; ai++) { if (avt.indexOf(yt[ai]) >= 0) vh++; if (ast.indexOf(yt[ai]) >= 0) sh++; }
          if (vh >= 2 && sh >= 1) { altQ = { text: yy.t, father: fatherName(yy.f), fatherRaw: yy.f, source: yy.r || '', link: yy.l || '' }; break; }
        }
        alts.push({ id: a2.id, b: a2.b, c: a2.c, v: a2.v, text: a2.text, theme: a2.theme, score: Math.round(a2.score * 10) / 10, saying: altQ });
      }
      slots[s3].alts = alts;
    }

    slots.sort(function (a, b) { return a.si - b.si; });

    /* سلة المرشحين: بنوسّع الدايرة شوية (نفس الأدلة بعتبة أخف) عشان اللوحة تقدم له
       ٥-٦ اختيارات مرتبة بالأولوية، وهو يضيف اللي ناقص بضغطة. */
    var basket = [], bseen = Object.create(null);
    for (var bi3 = 0; bi3 < cands.length && basket.length < 24; bi3++) {
      var bc = cands[bi3];
      if (bseen[bc.id] || usedVerse[bc.id]) continue;
      bseen[bc.id] = 1;
      basket.push(bc);
    }
    /* كمان من الأزواج القريبة اللي سيميليتي أقل، عشان السلة ما تبقاش فاضية */
    for (var ii = 0; ii < sents.length; ii++) {
      var st2 = uniq(tokens(sents[ii].t));
      if (st2.length < 3) continue;
      var rr = this.retrieve(st2, 4);
      for (var r2 = 0; r2 < rr.length; r2++) {
        if (rr[r2].sim < 0.28) break;
        var pid = rr[r2].pair.b + ':' + rr[r2].pair.c + ':' + rr[r2].pair.v;
        if (bseen[pid] || usedVerse[pid]) continue;
        var pv = this.verseById[pid];
        if (!pv) continue;
        bseen[pid] = 1;
        basket.push({ si: ii, id: pid, b: pv.b, c: pv.c, v: pv.v, text: pv.t, theme: '', themeName: '', score: Math.round(rr[r2].sim * 10 * 10) / 10, via: 'pair' });
        if (basket.length >= 30) break;
      }
    }
    /* آيات مختارة بخط اليد لموضوع اتطابق بوضوح (p>=5): بتنزل السلة بدليل الموضوع */
    var themeScores = [];
    for (var tk in thBestMap) themeScores.push(thBestMap[tk]);
    themeScores.sort(function (a, b) { return b.score - a.score; });
    for (var tq = 0; tq < themeScores.length && themeScores[tq].score >= MIN_THEME; tq++) {
      var thq = null;
      for (var tz = 0; tz < this.themes.length; tz++) if (this.themes[tz].id === themeScores[tq].id) { thq = this.themes[tz]; break; }
      if (!thq) continue;
      var addedQ = 0;
      for (var rq = 0; rq < thq.verses.length && addedQ < 3; rq++) {
        var vq = thq.verses[rq];
        if (!vq || (vq.p || 1) < 5) continue;
        if (bseen[vq.id] || usedVerse[vq.id]) continue;
        bseen[vq.id] = 1; addedQ++;
        basket.push({ si: slots.length ? slots[0].si : 0, id: vq.id, b: vq.b, c: vq.c, v: vq.v, text: vq.t,
          theme: thq.id, themeName: thq.name, score: Math.round(themeScores[tq].score * 10) / 10, via: 'theme-pick' });
      }
      if (addedQ) break;
    }
    basket.sort(function (a, b) { return b.score - a.score; });

    /* اقتراحات إضافية: مش بتتحط لوحدها، بتتعرض في اللوحة بره النص عشان يراجعها ويضيفها بنفسه */
    var sug = [];
    for (var c4 = 0; c4 < cands.length && sug.length < 12; c4++) {
      var d4 = cands[c4];
      if (usedVerse[d4.id]) continue;
      var dup = false;
      for (var z = 0; z < sug.length; z++) if (sug[z].id === d4.id || sug[z].si === d4.si) { dup = true; break; }
      if (dup) continue;
      var sq = null, sqList = this.sayings[d4.id] || [];
      for (var qi = 0; qi < sqList.length && !sq; qi++) {
        var qy = sqList[qi], qyt = uniq(tokens(qy.t)), qvh = 0, qsh = 0;
        var qvt = uniq(tokens(d4.text || '')), qst = uniq(tokens(sents[d4.si].t));
        for (var qk = 0; qk < qyt.length; qk++) { if (qvt.indexOf(qyt[qk]) >= 0) qvh++; if (qst.indexOf(qyt[qk]) >= 0) qsh++; }
        if (qvh >= 2 && qsh >= 1) sq = { text: qy.t, father: fatherName(qy.f), source: qy.r || '', link: qy.l || '' };
      }
      sug.push({ si: d4.si, id: d4.id, b: d4.b, c: d4.c, v: d4.v, text: d4.text, theme: d4.theme,
        score: Math.round(d4.score * 10) / 10, saying: sq });
    }
    var bas = [];
    for (var bb = 0; bb < basket.length && bas.length < 8; bb++) {
      var b2 = basket[bb];
      if (usedVerse[b2.id]) continue;
      var bq = null, bl = this.sayings[b2.id] || [];
      for (var bqi = 0; bqi < bl.length && !bq; bqi++) {
        var by = bl[bqi], byt = uniq(tokens(by.t)), bvh = 0, bvt = uniq(tokens(b2.text || ''));
        for (var bk = 0; bk < byt.length; bk++) if (bvt.indexOf(byt[bk]) >= 0) bvh++;
        if (bvh >= 2) bq = { text: by.t, father: fatherName(by.f), source: by.r || '', link: by.l || '' };
      }
      /* شرط مخفف: القول مسنود على الآية من التفسير نفسه، مش من تشابه كلمات —
         بناخده وبنعلّمه weak عشان يطلع بشارة «راجعها» في السلة. */
      if (!bq) {
        for (var bq2 = 0; bq2 < bl.length && !bq; bq2++) {
          var by2 = bl[bq2];
          if ((by2.t || '').length < 70) continue;
          bq = { text: by2.t, father: fatherName(by2.f), source: by2.r || '', link: by2.l || '', weak: true };
        }
      }
      bas.push({ si: b2.si, id: b2.id, b: b2.b, c: b2.c, v: b2.v, text: b2.text, themeName: b2.themeName || '',
        score: Math.round(b2.score * 10) / 10, saying: bq });
    }
    return { sents: sents, slots: slots, suggests: sug, basket: bas, text: this.compose(text, sents, slots),
      stats: { sentences: sents.length, cands: cands.length } };
  };

  Planner.prototype.compose = function (text, sents, slots) {
    var out = '', last = 0;
    for (var i = 0; i < sents.length; i++) {
      out += text.slice(last, sents[i].e);
      last = sents[i].e;
      var mine = [];
      for (var s = 0; s < slots.length; s++) if (slots[s].si === i) mine.push(slots[s]);
      for (var m = 0; m < mine.length; m++) {
        var sl = mine[m];
        out = out.replace(/[ \t]+$/, '');
        out += '\n\n' + verseLine(sl);
        if (sl.saying) out += '\n' + sayingLine(sl);
        out += '\n';
        var rest = text.slice(last), sp = /^\s*/.exec(rest);
        if (sp && sp[0].indexOf('\n') >= 0) last += sp[0].length;
      }
    }
    out += text.slice(last);
    return out;
  };

  function verseLine(sl) {
    return '\u0643\u0645\u0627 \u064A\u0642\u0648\u0644 \u0627\u0644\u0643\u062A\u0627\u0628: \u00AB' + sl.text + '\u00BB (' + bookName(sl.b) + ' ' + sl.c + ':' + sl.v + ')';
  }
  function sayingLine(sl) {
    var y = sl.saying, tail = '';
    if (y.source) tail = ' \u2014 \u062a\u0641\u0633\u064a\u0631 \u0627\u0644\u0642\u0645\u0635 \u062a\u0627\u062f\u0631\u0633 \u064A\u0639\u0642\u0648\u0628 \u0645\u0644\u0637\u064A \u0639\u0644\u0649 ' + y.source;
    return '\u064A\u0642\u0648\u0644 ' + y.father + ': \u00AB' + y.text + '\u00BB' + tail;
  }
  function fatherName(f) {
    f = String(f || '').trim();
    if (!f) return '';
    if (/^(\u0627\u0644\u0642\u062F\u064A\u0633|\u0645\u0627\u0631|\u0623\u0646\u0628\u0627|\u0627\u0644\u0623\u0646\u0628\u0627|\u0627\u0644\u0628\u0627\u0628\u0627|\u0627\u0644\u0645\u0639\u0644\u0645|\u0627\u0644\u0639\u0644\u0627\u0645\u0629|\u0627\u0644\u0642\u062F\u064A\u0633\u0629)\s/.test(f)) return f;
    return '\u0627\u0644\u0642\u062F\u064A\u0633 ' + f;
  }

  var BOOKS = null;
  function bookName(b) { return BOOKS ? (BOOKS[b - 1] || String(b)) : String(b); }

  return {
    Planner: Planner, segment: segment, tokens: tokens, norm: norm, key: key,
    setBooks: function (names) { BOOKS = names; },
    verseLine: verseLine, sayingLine: sayingLine, fatherName: fatherName
  };
});
