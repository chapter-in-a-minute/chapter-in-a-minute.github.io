'use strict';
/* ══════════════════════════════════════════════════════════════════
   «تنسيق» — يقترح آيات بنص فان دايك وأقوال آبائية على مقال قصير،
   وينزلها جوه المقال بعلامة واضحة، من غير ما يتغيّر حرف من كلام صاحبه.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  var $app = document.getElementById('app');
  var LS_SET = 'tansiq-set.v1', LS_ART = 'tansiq-art.v1';
  var DEF = { theme: 'light', fs: 1, lh: 3, fmt: 'siyagha', refs: true, gap: true, bookSay: true };
  var SET = load(LS_SET, DEF), ST = load(LS_ART, { orig: '', text: '', blocks: [], undo: [] });
  var W = null, READY = false, PROG = 0, BOOKS = null, LOADMSG = 'بجهّز النص…';
  var BUSY = false, SUG = null, RES = null, Q = '', CUR = null, SUG_WAIT = false;
  /* الأقوال الآبائية مقفولة في الدفعة دي: البيانات متخزنة بس مش بتظهر للمستخدم
     لحد ما يخلص فحص «عربي سليم» بالقراءة. */
  var SHOW_SAYINGS = true;
  /* نص الزرار بيتغيّر مع المفتاح: مفيش وعد بأقوال وهي مقفولة */
  var SUG_LABEL = SHOW_SAYINGS ? 'اقترح آيات وأقوال' : 'اقترح آيات';
  var SAY = false, SUG_NOQ = false, QERR = false;
  var KWRES = null, KWQ = '', KWNEED = false, KWTOT = 0, KWNM = false;            /* نتيجة صندوق «ابحث بكلمة» اللي جوّه كارت الاقتراحات */                       /* الأقوال وصلت؟ / اقتراح اتحسب قبلها */
  var FULL = false, FPROG = 0, FMSG = 'بجيب النص الكامل…', FERR = null, ERR = null;
  /* ===== علامة الثقة: قاعدة واحدة لكل الاقتراحات (جوّه النص وفي السلة) =====
     عتبة المحرك MIN_SCORE = 7.0؛ أي اقتراح أقل من 9 أو جاي من مطابقة كلمات
     بيتعلّم «راجعها»، واللي جوّه النص بيفضل متعلّم لحد ما أبونا يدوس «موافق». */
  var CONF_MIN = 7.0;
  function plLow(s) {
    if (!s) return true;
    if (s.via === 'words') return true;
    return typeof s.score !== 'number' || s.score < CONF_MIN + 2;
  }
  function plBadge(s) { return plLow(s) ? '<span class="tag warn">راجعها</span>' : ''; }

  var AUTO_RETRY = 0, PEND_SUG = false;   /* دُس على الاقتراح قبل ما النص يجهز — ننفّذه أول ما يجهز */
  var PONG = false, SUG_MORE = false, SUG_START = 0, SUG_RESTARTS = 0;  /* مراقب العامل الخلفي */
  var PRESSED = false;    /* دُس على «اقترح» — لازم يفضل فيه رد ظاهر، مش توست بيختفي */
  var NEEDTXT = false;    /* دُس والكلام أقل من فقرة */
  var AUTODEMO = /[?&]demo=1/.test(location.search), AUTODONE = false;
  var PLANDEMO = /[?&]demo=plan/.test(location.search);   /* مثال جاهز للمعاينة */

  function load(k, d) { try { var v = localStorage.getItem(k); if (!v) return clone(d); var o = JSON.parse(v); return Object.assign(clone(d), o); } catch (e) { return clone(d); } }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  /* مرجع لاتيني جوّه نص عربي: بيتلفّ في span بـdir=ltr وisolate عشان الترقيم ما يتقلبش،
     وبنشيل النقطة الزايدة اللي بتبدأ بيها بعض المراجع. */
  function refHtml(s) {
    var str = String(s == null ? '' : s).replace(/^[\s.\u00b7\u2022]+/, '');
    var re = /[A-Za-z][A-Za-z0-9 .,:;'\u2019()\/&+-]*/g, out = '', last = 0, m;
    while ((m = re.exec(str))) {
      var latin = m[0].replace(/\s+([.,;:])/g, '$1').replace(/\s+$/, '');
      out += esc(str.slice(last, m.index)) + '<span class="ltr" dir="ltr">' + esc(latin) + '</span>';
      last = m.index + m[0].length;
    }
    return out + esc(str.slice(last));
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ar(n) { return String(n); } /* أرقام إنجليزية زي باقي التطبيقات */
  function route() { var h = (location.hash || '#/').replace(/^#\/?/, ''); return h.split('/')[0] || ''; }

  /* ===== الوضع الليلي وحجم الخط ===== */
  function applyLook() {
    document.documentElement.setAttribute('data-theme', SET.theme === 'dark' ? 'dark' : 'light');
    document.documentElement.style.setProperty('--fs', SET.fs);
    document.documentElement.style.setProperty('--lm', (1.35 + SET.lh * 0.16).toFixed(2));
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', SET.theme === 'dark' ? '#171310' : '#f5efe3');
  }
  function toast(msg) {
    var t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }

  /* ===== العامل الخلفي (فهرسة النص) ===== */
  function startWorker() {
    try { W = new Worker('worker.js'); } catch (e) { ERR = 'المتصفح ما قدرش يشغّل التطبيق. اقفله وافتحه تاني.'; return; }
    clearTimeout(startWorker._t);
    startWorker._t = setTimeout(onStall, 30000);
    W.onerror = function (ev) {
      try { console.error('[tansiq] worker', ev && ev.message); } catch (x) { }
      if (BUSY && SUG_RESTARTS < 2) { SUG_RESTARTS++; restart(true); return; }
      BUSY = false;
      ERR = 'المتصفح وقف العامل الخلفي' + (ev && ev.message ? ': ' + ev.message : '') + '. جرّب تاني.';
      render();
    };
    W.onmessage = function (e) {
      var m = e.data || {};
      if (m.t === 'progress') { PROG = m.p; LOADMSG = m.msg || LOADMSG; petWorker(); renderSoft(); }
      else if (m.t === 'ready') { clearTimeout(startWorker._t); READY = true; ERR = null; AUTO_RETRY = 0; BOOKS = m.books || []; window.__tansiq = { ready: true }; render(); setTimeout(askWarmData, 25000); if (route() === 's') needFull(); if (PEND_SUG) { PEND_SUG = false; setTimeout(askSuggest, 80); } if (BUSY && PRESSED) { setTimeout(sendSuggest, 120); } if (AUTODEMO && !AUTODONE) { AUTODONE = true; demo(); setTimeout(askSuggest, 120); } }
      else if (m.t === 'pong') { PONG = true; }
      else if (m.t === 'notready') { BUSY = false; PEND_SUG = true; render(); }
      else if (m.t === 'sayings') { SAY = true; clearTimeout(askWarmData._t); askWarmData._t = setTimeout(askWarmData, 3000); if (SUG && SUG_NOQ) { SUG_NOQ = false; askSuggest(); } else render(); }
      else if (m.t === 'qprogress') { QERR = false; var qe = document.getElementById('qmsg'); if (qe) qe.textContent = 'بجيب أقوال الآباء… ' + Math.round((m.p || 0) * 100) + '٪'; }
      else if (m.t === 'qerr') { QERR = true; if (route() === 'e') render(); }
      else if (m.t === 'fprogress') { FPROG = m.p || 0; FMSG = m.msg || FMSG; if (route() === 's') render(); }
      else if (m.t === 'full') { FULL = true; FERR = null; if (KWQ.trim().length >= 2 && KWNEED) doKw(); else if (route() === 's') render(); }
      else if (m.t === 'fullerr') { FERR = m.msg || 'حصل خطأ'; if (route() === 's') render(); }
      else if (m.t === 'needfull') { needFull(); }
      else if (m.t === 'plan' && SUG_WAIT) {
        SUG_WAIT = false;
        /* نتيجة الاقتراح من محرك التخطيط: نحوّلها لنفس شكل كارت الاقتراحات */
        clearTimeout(askSuggest._t); BUSY = false;
        var bb2 = (m.data && m.data.basket) || [];
        var sl2 = (m.data && m.data.slots) || [];
        var seenRef = {}, list = [];
        var weakN = 0;
        var addItem = function (x, weakOnly) {
          var ref = ((BOOKS && BOOKS[x.b - 1]) || '') + ' ' + x.c + ':' + x.v;
          if (seenRef[ref] || list.length >= 5) return;
          /* الآيات اللي ملهاش موضوع واضح وملهاش دليل قوي: اتنين بالكتير، ومعلَّمين «راجعها» */
          var weak = !x.themeName && !(typeof x.score === 'number' && x.score >= 8);
          if (weak) { if (weakOnly === false || weakN >= 2) return; weakN++; }
          seenRef[ref] = 1;
          list.push({
            ref: ref, text: x.text, score: x.score,
            why: x.themeName ? ('الموضوع: ' + x.themeName) : (x.saying ? 'عليها قول آبائي' : ''),
            weak: weak || !!(x.saying && x.saying.weak),
            saying: x.saying ? { father: x.saying.father, text: x.saying.text, ref: x.saying.source, link: x.saying.link || '', weak: !!x.saying.weak } : null
          });
        };
        sl2.forEach(function (x) { addItem(x, false); });
        bb2.filter(function (x) { return x.themeName || x.score >= 8; }).forEach(function (x) { addItem(x, false); });
        /* بوابة ثقة: مفيش موضوع واضح = مفيش اقتراحات */
        var strong = list.filter(function (x) { return !x.weak; });
        if (!strong.length) {
          SUG = { verses: [], sayings: [], topics: [], via: 'plan', reason: 'low-confidence' };
        } else {
          SUG = { verses: strong.slice(0, 5), sayings: [], topics: [], via: 'plan' };
        }
        if (!SHOW_SAYINGS) SUG.verses.forEach(function (v) { v.saying = null; });
        POS = Object.create(null); SUG.hidden = {}; CUR = m.q;
        if (!SUG.verses.length) { PRESSED = true; }
        render();
      }
      else if (m.t === 'planerr') { clearTimeout(askSuggest._t); BUSY = false; toast(m.msg || 'تعذّر تجهيز الاقتراحات'); render(); }
      else if (m.t === 'suggest') { clearTimeout(askSuggest._t); BUSY = false; SUG = m.data; POS = Object.create(null); SUG.hidden = {}; CUR = m.q;
        (SUG.verses || []).forEach(function (v) { SHOWN_V[v.b + '.' + v.c + '.' + v.v] = 1; });
        (SUG.sayings || []).forEach(function (q) { if (q.qi != null) SHOWN_Q[q.qi] = 1; }); if (window.__tansiq) window.__tansiq.sug = (m.data.verses || []).length; render(); scrollToSug(); }
      else if (m.t === 'search') { RES = m.data; render(); }
      else if (m.t === 'kw') {
        KWQ = m.q || '';
        if (m.need) { KWNEED = true; KWRES = null; if (route() === 'p') PLKWNEED = true; needFull(); }
        else { KWNEED = false; KWRES = m.data || []; KWTOT = m.total || KWRES.length; KWNM = !!m.named; if (route() === 'p') { PLKWNEED = false; PLKWR = KWRES; } }
        render();
      }
      else if (m.t === 'planprogress') { PLMSG = m.msg || PLMSG; PLPCT = m.p || 0; if (route() === 'p') renderSoftPlan(); }
      else if (m.t === 'plan') { PLBUSY = false; PLERR = null; PL = { data: m.data, txt: m.q || '', ui: load(LS_PLUI, { chg: {}, rm: {}, add: [], appr: {} }) }; PL.ui.add = PL.ui.add || []; PL.ui.appr = PL.ui.appr || {}; window.__tansiq = window.__tansiq || {}; window.__tansiq.plan = (m.data.slots || []).length; render(); window.scrollTo(0, 0); }
      else if (m.t === 'planerr') { PLBUSY = false; PLERR = m.msg || 'حصل خطأ'; if (route() === 'p') render(); else toast('تعذّر تجهيز الإضافات'); }
      else if (m.t === 'error') {
        /* أول فتحة بعد بناء جديد: بنحاول تاني لوحدنا مرة قبل ما نعلن فشل */
        BUSY = false;
        if (!AUTO_RETRY) {
          AUTO_RETRY = 1; READY = false; ERR = null; PROG = 0;
          LOADMSG = 'بيحاول تاني…';
          toast('النت اتعثر — بحاول تاني');
          render();
          setTimeout(function () { restart(false); }, 1200);
        } else {
          READY = false; ERR = m.msg || 'حصل خطأ في تحميل النص'; PROG = 0;
          toast('تعذّر تحميل النص — دوس «حاول تاني»'); render();
        }
      }
    };
    W.postMessage({ cmd: 'init' });
  }
  /* الحارس بيراقب «مفيش تقدّم» مش الوقت الكلي: نص الاقتراح ١.٥ ميجا على نت موبايل
     ممكن ياخد دقيقة، والمهم إنه بيمشي. لو وقف خالص، المستخدم يشوف وقف عند كام. */
  function onStall() {
    if (READY || ERR) return;
    ERR = 'التحميل وقف عند ' + ar(Math.round(PROG * 100)) + '٪. اتأكد من النت ودوس «حاول تاني».';
    render();
  }
  function petWorker() {
    if (READY || ERR) return;
    clearTimeout(startWorker._t);
    startWorker._t = setTimeout(onStall, 30000);
  }

  /* ===== شاشة الخطأ ===== */
  function errCard(what, msg, action) {
    return '<div class="card"><h2><span class="dot"></span>تعذّر ' + what + '</h2>' +
      '<p class="hint">' + esc(msg || 'حصل خطأ') + '</p>' +
      '<p class="hint">اتأكد إن فيه نت وجرّب تاني. التطبيق محتاج النت مرة واحدة بس، وبعدها يشتغل أوفلاين.</p>' +
      '<div class="row"><button class="btn" data-a="' + action + '">حاول تاني</button></div></div>';
  }
  function restart(keepBusy) {
    ERR = null; READY = false; PROG = 0; LOADMSG = 'بجيب نص الكتاب المقدس…';
    try { if (W) W.terminate(); } catch (e) { }
    W = null;
    if (!keepBusy) { BUSY = false; SUG = null; }
    startWorker(); render();
  }
  function needFull() {
    if (!FULL && !FERR && !ERR && W) { W.postMessage({ cmd: 'full' }); }
  }

  var THM_SVG = '<svg class="thmico" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="i-sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></g><path class="i-moon" d="M20.6 14.8A8.8 8.8 0 0 1 9.2 3.4 8.9 8.9 0 1 0 20.6 14.8z"/></svg>';
  /* ===== الهيدر ===== */
  function header(title, sub) {
    return '<header class="top">' +
      '<button class="moon" id="tb" type="button" aria-label="تغيير الوضع">' + THM_SVG + '</button>' +
      '<h1' + (title.length > 14 ? ' class="lg"' : (title.indexOf(' ') < 0 && title.length >= 8 ? ' class="sm"' : '')) + '>' + esc(title) + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</header>';
  }
  /* تنقّل جوّه التطبيق بس: مفيش سهم رجوع في الهيدر ولا أي رابط لبرّه */
  function navrow(extra) {
    return '<div class="navrow">' +
      '<button class="btn ghost small" data-a="go-home">الرئيسية</button>' + (extra || '') + '</div>';
  }

  /* ===== شريط الأدوات ===== */
  function tools() {
    return '<div class="tools">' +
      '<span class="zb" role="group" aria-label="حجم الخط">' +
      '<button class="ib" data-a="fs-">أ−</button>' +
      '<button class="ib zv" data-a="fs0">' + Math.round(SET.fs * 100) + '٪</button>' +
      '<button class="ib" data-a="fs+">أ+</button></span>' +
      '<button class="ib" data-a="lh" title="تباعد الأسطر">↕ التباعد</button>' +
      '<button class="ib" data-a="undo">↶ تراجع</button>' +
      '<button class="ib" data-a="copy">نسخ الناتج</button>' +
      '</div>';
  }

  /* ===== تنسيق السطر اللي هينزل في المقال ===== */
  /* علامات التنصيص جوّه الآية بتتحول لعلامات إنجليزية " " عشان «صياغة» تلوّن الآية كلها
     مرة واحدة (المحرّك بتاعها بيمسك من أول « لأول »). الكلمات نفسها ما بتتغيّرش. */
  function innerSafe(t) { return String(t).replace(/«/g, '"').replace(/»/g, '"'); }
  function mark() { return SET.fmt === 'diamond' ? '❖ ' : (SET.fmt === 'star' ? '✦ ' : ''); }
  function verseLine(v) {
    var line = mark() + (SET.bookSay === false ? '' : 'يقول الكتاب: ') + '«' + innerSafe(v.text) + '»';
    if (SET.refs) line += ' (' + v.ref + ')';
    return line;
  }
  function sayingLine(s) {
    var ref = 'من تفسير القمص تادرس يعقوب ملطي على ' + s.verse + (s.ref ? ' · ' + s.ref : '');
    var who = /^(مار|أنبا|الأنبا|البابا|المعلم|العلامة)\s/.test(s.father) ? s.father : ('الأب ' + s.father);
    var line = mark() + 'يقول ' + who + ': «' + innerSafe(s.text) + '»';
    if (SET.refs) line += ' (' + ref + ')';
    return line;
  }

  /* ===== الإدخال في المقال ===== */
  function isSubseq(a, b) { /* كل حروف a موجودة في b بنفس الترتيب = مفيش حرف اتشال ولا اتغيّر */
    var i = 0, j = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; } else j++; }
    return i === a.length;
  }
  /* ===== فقرات المقال: عشان كل إضافة يبان مكانها ===== */
  function paras() {
    var t = ST.text || '', out = [], re = /\n\s*\n/g, m, start = 0;
    while ((m = re.exec(t))) {
      out.push({ start: start, end: m.index, text: t.slice(start, m.index) });
      start = m.index + m[0].length;
    }
    out.push({ start: start, end: t.length, text: t.slice(start) });
    if (out.length <= 1 && (t.match(/\n/g) || []).length >= 1) {
      out = []; var ls = t.split('\n'), off = 0;
      for (var i = 0; i < ls.length; i++) { out.push({ start: off, end: off + ls[i].length, text: ls[i] }); off += ls[i].length + 1; }
    }
    return out;
  }
  /* الفقرة كلها زي ما هي: صندوق «مكان الإضافة» كان بيقصّها على ٤٦ حرف،
     فاليوم مش عارف هو بينزل الآية فين بالظبط. مفيش قص دلوقتي. */
  function paraFull(p) {
    return (p.text || '').replace(/\s+/g, ' ').trim();
  }
  var POS = Object.create(null);
  function posKey(kind, i) { return kind + i; }
  function bestParaFor(text) {
    var ps = paras();
    if (ps.length <= 1) return 0;
    try { return TansiqEngine.bestParagraph(ps.map(function (p) { return p.text; }), text).para; }
    catch (e) { return 0; }
  }
  function pkey(kind, i) { return kind === 'q' ? 'q*' : posKey(kind, i); }
  function posOf(kind, i, text) {
    var k = pkey(kind, i);
    if (POS[k] === undefined) {
      var txt = text;
      if (kind === 'q' && SUG && SUG.sayings && SUG.sayings.length) {
        txt = SUG.sayings.map(function (x) { return x.text; }).join(' ');
      }
      POS[k] = bestParaFor(txt);
    }
    return POS[k];
  }
  function lineOf(kind, i) {
    var it = kind === 'q' ? (SUG.sayings || [])[i] : (SUG.verses || [])[i];
    if (!it) return '';
    return kind === 'q' ? sayingLine(it) : verseLine(it);
  }
  function isAdded(line) {
    return !!line && (ST.blocks || []).indexOf(line) >= 0 && (ST.text || '').indexOf(line) >= 0;
  }
  function removeLine(line) {
    var t = ST.text || '';
    var at = t.indexOf(line);
    if (at < 0 || (ST.blocks || []).indexOf(line) < 0) { toast('مش لاقي السطر في المقال'); return; }
    var before = t.slice(0, at).replace(/\n+$/, '');
    var after = t.slice(at + line.length).replace(/^\n+/, '');
    var out = before + (before && after ? '\n\n' : '') + after;
    pushUndo(t);
    ST.text = out;
    ST.blocks = (ST.blocks || []).filter(function (x) { return x !== line; });
    save(LS_ART, ST); render();
    toast('شلتها من المقال');
  }
  function insertBlock(block, paraIdx) {
    var ps = paras(), t = ST.text || '';
    if (paraIdx != null && paraIdx >= 0 && ps.length > 1 && ps[paraIdx]) {
      var at = ps[paraIdx].end;
      // لو إضافات تانية نزلت بعد نفس الفقرة، الجديد يتحط بعدهم بالترتيب
      for (var g = 0; g < 80; g++) {
        var tail = t.slice(at), rest = tail.replace(/^\s+/, ''), hit = null;
        for (var bi = 0; bi < ST.blocks.length; bi++) {
          var bk = ST.blocks[bi];
          if (bk && rest.indexOf(bk) === 0) { hit = bk; break; }
        }
        if (!hit) break;
        at = at + (tail.length - rest.length) + hit.length;
      }
      var head = t.slice(0, at).replace(/\s+$/, '');
      var gap = head ? '\n\n' : '';
      var tailSep = /^\s*/.exec(t.slice(at))[0];
      var sepAfter = tailSep.indexOf('\n') >= 0 ? tailSep : '\n';
      var out = head + gap + block + sepAfter + t.slice(at + tailSep.length);
      var insStart = head.length + gap.length;
      var keepY = window.scrollY;
      ST.note = { key: block, txt: 'نزلت بعد الفقرة ' + (paraIdx + 1) };
      pushUndo(t); ST.text = out; ST.blocks.push(block); save(LS_ART, ST); render();
      var ta2 = document.getElementById('art');
      if (ta2) { try { ta2.focus({ preventScroll: true }); } catch (e0) { ta2.focus(); } try { ta2.setSelectionRange(insStart + block.length, insStart + block.length); } catch (e) { } }
      window.scrollTo(0, keepY);
      return;
    }
    insertBlockEnd(block);
  }
  function insertBlockEnd(block) {
    var ta = document.getElementById('art');
    var t = ST.text || '';
    var pos = (ta && document.activeElement === ta) ? ta.selectionStart : t.length;
    if (pos == null || pos < 0 || pos > t.length) pos = t.length;
    var s = t.lastIndexOf('\n', pos - 1) + 1;
    var e = t.indexOf('\n', pos); if (e < 0) e = t.length;
    var lineEmpty = t.slice(s, e).trim() === '';
    var out;
    if (lineEmpty && s > 0) out = t.slice(0, s) + block + '\n' + t.slice(e);
    else if (e >= t.length) out = t.replace(/\s*$/, '') + (SET.gap ? '\n\n' : '\n') + block + '\n';
    else out = t.slice(0, e) + (SET.gap ? '\n\n' : '\n') + block + '\n' + t.slice(e);
    var keepY2 = window.scrollY;
    ST.note = { key: block, txt: 'نزلت في آخر المقال' };
    pushUndo(t);
    ST.text = out;
    ST.blocks.push(block);
    save(LS_ART, ST);
    render();
    var ta2 = document.getElementById('art');
    if (ta2) {
      var at = out.indexOf(block);
      try { ta2.focus({ preventScroll: true }); } catch (e0) { ta2.focus(); }
      try { ta2.setSelectionRange(at + block.length, at + block.length); } catch (e2) { }
    }
    window.scrollTo(0, keepY2);
  }
  function pushUndo(t) { ST.undo = (ST.undo || []).concat([t]).slice(-40); }

  /* ===== الصفحة الرئيسية ===== */
  function viewHome() {
    var has = (ST.text || '').trim().length > 0;
    var h = header('تنسيق', SHOW_SAYINGS ? 'آيات بنص فان دايك وأقوال آبائية لمقالك' : 'آيات بنص فان دايك لمقالك');
    h += '<div class="card">' +
      '<h2><span class="dot"></span>الصق مقالك هنا</h2>' +
      '<textarea id="art" placeholder="اكتب أو الصق المقال…" spellcheck="false">' + esc(ST.text) + '</textarea>' +
      '<p class="hint">كلامك بيفضل زي ما هو حرف بحرف. التطبيق بيضيف سطور ' + (SHOW_SAYINGS ? 'الآيات والأقوال' : 'الآيات') + ' <b>في سطر لوحدها</b>، وما بيلمسش سطر من سطورك.</p>' +
      '<div class="row">' + (ERR ? '<button class="btn" data-a="retry">حاول تاني</button>'
        : '<button class="btn" data-a="go-plan">جهّز المقال — آيات جوّه النص</button>') +
      '<button class="btn ghost" data-a="go-sug">' + SUG_LABEL + '</button>' +
      '<button class="btn ghost" data-a="go-search">بحث في الكتاب المقدس</button></div>' +
      (has ? '<div class="row"><button class="btn ghost" data-a="go-edit">افتح المقال المحفوظ</button><button class="btn ghost" data-a="reset">ابدأ مقال جديد</button></div>' : '') +
      (READY ? '' : (ERR ? errCard('تجهيز النص', ERR, 'retry')
        : '<div class="bar"><i style="width:' + Math.round(PROG * 100) + '%"></i></div><p class="hint" id="loadmsg">' + esc(LOADMSG) + ' — مرة واحدة بس، وبعد كده التطبيق يشتغل أوفلاين.</p>')) +
      '</div>';
    h += '<div class="card"><h2><span class="dot"></span>إزاي بيشتغل</h2>' +
      '<p class="hint">1) تلزق المقال. 2) تدوس «' + SUG_LABEL + '» فيطلعلك ' + (SHOW_SAYINGS ? '٤ آيات، ومعاها قول آبائي على آيات كتير منها' : 'آيات مناسبة لكلامك') + '. 3) تدوس «أضف» فينزل السطر جوه المقال في مكانه، بعلامة واضحة تفرّقه عن كلامك.</p>' +
      '<p class="hint">النص اللي بيطلع جاهز للّزق في تطبيق <b>صياغة</b>: ' + (SHOW_SAYINGS ? 'كل آية بين «» في سطر لوحدها، وكل قول آبائي في سطر لوحده — فيتلوّنوا هناك على طول.' : 'كل آية بين «» في سطر لوحدها — فتتلوّن هناك على طول.') + '</p>' +
      (SHOW_SAYINGS ? '<p class="hint">الأقوال من مكتبة أقوال الآباء (مأخوذة من تفسير القمص تادرس يعقوب ملطي)، وكل قول باسم الأب ومرجعه.</p>' : '') +
      '<p class="hint"><button class="btn ghost small" data-a="demo">جرّب بمقال نموذجي</button> <button class="btn ghost small" data-a="go-set">الإعدادات</button></p>' +
      '</div>';
    return h;
  }

  /* ===== صفحة المقال والاقتراحات ===== */
  function viewEditor() {
    var t = ST.text || '', words = (t.trim().match(/\S+/g) || []).length;
    var h = header('تنسيق المقال', words ? (ar(words) + ' كلمة · ' + ar((ST.blocks || []).length) + ' إضافة') : 'الصق مقالك');
    h += navrow('<button class="btn ghost small" data-a="go-set">الإعدادات</button>');
    h += '<div class="card">' + tools() +
      '<textarea id="art" placeholder="اكتب أو الصق المقال…" spellcheck="false">' + esc(t) + '</textarea>' +
      '<div class="meta"><span>' + (words ? (ar(words) + ' كلمة') : 'لسه فاضي') + '</span><span id="guard">' + guard() + '</span></div>' +
      '<div class="row">' + (ERR && !BUSY ? '<button class="btn" data-a="retry">حاول تاني</button>'
        : '<button class="btn' + ((BUSY || !READY) ? ' busy' : '') + '" data-a="sug">' + (BUSY ? 'بجهّز الاقتراحات…' : (READY ? SUG_LABEL : (PROG > 0.02 ? 'بيحمّل… ' + Math.round(PROG * 100) + '٪' : 'بيجهّز…'))) + '</button>') +
      '<button class="btn ghost" data-a="go-search">بحث في الكتاب المقدس</button></div>' +
      (READY ? '' : (ERR ? errCard('تجهيز النص', ERR, 'retry')
        : '<div class="bar"><i style="width:' + Math.round(PROG * 100) + '%"></i></div><p class="hint">' + esc(LOADMSG) + '</p>')) +
      '</div>';
    h += '<div id="sugbox">' + viewSuggestions() + '</div>';
    return h;
  }
  function guard() {
    if (!ST.orig) return '<span class="chipstate">مفيش إضافات لسه</span>';
    var ok = isSubseq(ST.orig, ST.text || '');
    return ok ? '<span class="chipstate">كلامك زي ما هو ✓</span>'
      : '<span class="chipstate bad">فيه تعديل في كلامك</span>';
  }
  function viewSuggestions() {
    if (BUSY) return '<div class="card"><p class="loading">بدوّر على آيات على قد كلامك…</p></div>';
    if (!SUG && PRESSED && !READY && !ERR) {
      var wp = Math.round(PROG * 100);
      return '<div class="card"><h2><span class="dot"></span>بجهّز النص للاقتراح</h2>' +
        '<p class="hint" id="sugwait">' + esc(LOADMSG) + ' — أول ما يخلص هجيب الاقتراح لوحده.</p>' +
        '<div class="bar"><i id="sugbar" style="width:' + wp + '%"></i></div></div>';
    }
    if (!SUG && PRESSED && READY && NEEDTXT) {
      return '<div class="card"><h2><span class="dot"></span>اكتب أو الصق المقال الأول</h2>' +
        '<p class="hint">الاقتراح بيشتغل على كلامك: الصق فقرة على الأقل (جملتين تلاتة) وبعد كده دوس «' + SUG_LABEL + '».</p></div>';
    }
    if (!SUG) return '';
    var nV0 = (SUG.verses || []).length;
    var h = '<div class="card">' + (nV0 ? '<h2><span class="dot"></span>آيات مقترحة على كلامك (' + esc(String(nV0)) + ')</h2>' : '');
    if (SUG.via === 'words') h += '<p class="hint">مفيش موضوع من مواضيع التطبيق واضح في كلامك، فالآيات دي اللي نصها فيه كلمات من مقالك — راجعها قبل ما تضيفها.</p>';
    if (SHOW_SAYINGS && !SAY && QERR) h += '<p class="hint" id="qmsg">أقوال الآباء ما وصلتش. <button class="btn ghost small" data-a="retry-q">حاول تاني</button></p>';
    else if (SHOW_SAYINGS && !SAY) h += '<p class="hint" id="qmsg">بجيب أقوال الآباء…</p>';
    if (SUG.topics && SUG.topics.length) {
      var names = { love: 'المحبة', repent: 'التوبة', faith: 'الإيمان', hope: 'الرجاء', pray: 'الصلاة', humility: 'الاتضاع', service: 'الخدمة', peace: 'السلام', trial: 'الضيق', thanks: 'الشكر', joy: 'الفرح', patience: 'الصبر', salvation: 'الخلاص', sin: 'الخطية', heal: 'الشفاء', shepherd: 'الراعي', light: 'النور', mary: 'العذراء', cross: 'الصليب', resurrect: 'القيامة', grace: 'النعمة', giving: 'العطاء', feargod: 'مخافة الله', word: 'الكلمة', church: 'الكنيسة', family: 'الأسرة', death: 'الرحيل', nativity: 'الميلاد', youth: 'الشباب' };
      h += '<div class="chips">' + SUG.topics.map(function (x) { return '<span class="chip">' + esc(x.name || names[x.id] || x.id) + '</span>'; }).join('') + '</div>';
    }
    if (!SUG.verses.length) {
      /* التطبيق بيقول السبب بنفسه بدل ما يسيب شاشة فاضية */
      var why = SUG.reason === 'low-confidence'
        ? 'مفيش اقتراحات واثق فيها للنص ده — مفيش موضوع واضح ولا دليل كفاية. ابحث في الكتاب المقدس بنفسك.'
        : (SUG.reason === 'no-words'
          ? 'مفيش كلام كفاية في المقال — اكتب جملتين تلاتة على الأقل وأنا أقترح.'
          : (SUG.reason === 'topic-no-verses'
            ? 'لقيت الموضوع في كلامك، بس مفيش آيات مكتوبة عليه في التطبيق.'
            : 'مفيش آية نصها فيه كلماتك. اكتب كلمة وأنا أجيب من الكتاب.'));
      h += '<p class="hint">' + esc(why) + '</p>' +
        kwBox(true) + '</div>';
      return h;
    }
    function whereRow(kind, i, text, reason) {
      var ps = paras(), pi = posOf(kind, i, text), atEnd = pi < 0 || !ps[pi];
      var who = kind === 'q' ? 'الأقوال التلاتة هتتحط مع بعض بعد الفقرة' : 'هيتحط بعد الفقرة';
      /* مفيش تكرار للفقرة تحت كل اقتراح: سطر قصير بمكان الإضافة وسببها */
      var label = (kind === 'q' ? 'الأقوال التلاتة بعد ' : 'بعد ')
        + (atEnd ? 'آخر المقال' : 'الفقرة <b>' + (pi + 1) + '</b> من ' + ps.length)
        + (reason ? ' — ' + esc(reason) : '');
      var btns = (!atEnd && ps.length > 1)
        ? '<span class="mvp"><button class="mv" data-a="pos-up" data-k="' + kind + '" data-i="' + i + '" aria-label="فقرة أعلى">▲</button>' +
          '<button class="mv" data-a="pos-dn" data-k="' + kind + '" data-i="' + i + '" aria-label="فقرة أسفل">▼</button></span>'
        : '';
      return '<div class="where">' + btns + '<span class="wl">' + label + '</span>' +
        '<button class="lnk" data-a="pos-cur" data-k="' + kind + '" data-i="' + i + '">حدّد من النص</button></div>';
    }
    var HID = SUG.hidden || (SUG.hidden = {});
    var shown = 0;
    SUG.verses.forEach(function (v, i) {
      if (HID['v' + i]) return;
      shown++;
      var added = isAdded(lineOf('v', i));
      h += '<div class="sug' + (added ? ' on' : '') + '">' +
        '<div class="sh"><span class="ref">' + esc(v.ref) + '</span><span class="shx">' +
        (added ? '<span class="onchip">مضافة ✓</span>' : '') +
        '<span class="num">' + shown + '</span>' +
        '<button class="x" data-a="dismiss" data-k="v" data-i="' + i + '" aria-label="إلغاء الاقتراح">×</button></span></div>' +
        '<p class="vt">' + (SET.bookSay === false ? '' : '<span class="lead">يقول الكتاب: </span>') + esc(v.text) + '</p>' +
        (added ? '<div class="where done"><span class="wl">✓ ' + esc((ST.note && ST.note.key === lineOf('v', i)) ? ST.note.txt : 'مضافة في المقال') + '</span></div>' : whereRow('v', i, v.text, v.why)) +
        '<div class="acts">' + (added
          ? '<button class="btn ghost small" data-a="del-line" data-k="v" data-i="' + i + '">شيلها من المقال</button>'
          : '<button class="btn small" data-a="add-v" data-i="' + i + '">أضف الآية هنا</button>') +
        (v.saying ? '<button class="btn ghost small" data-a="add-s" data-i="' + i + '">أضف القول</button>' : '') + '</div>' +
        (v.saying ? '<div class="say"><div class="fa">' + esc(v.saying.father) + '</div>' +
          '<p class="st">' + esc(v.saying.text) + '</p>' +
          '<span class="sr">' + esc('من تفسير القمص تادرس يعقوب ملطي على ' + v.ref) + (v.saying.ref ? ' · ' + refHtml(v.saying.ref) : '') +
          (v.saying.link ? ' · <a href="' + esc(v.saying.link) + '" target="_blank" rel="noopener noreferrer">صفحة المصدر</a>' : '') + '</span></div>' : '') +
        '</div>';
    });
    if (SHOW_SAYINGS && (!SUG.sayings || !SUG.sayings.length)) h += '<p class="hint">مفيش أقوال آبائية متاحة على آيات الموضوع ده.</p>';
    if (SUG.sayings && SUG.sayings.length) {
      h += '<h2 style="margin-top:16px"><span class="dot"></span>أقوال الآباء (' + esc(String(SUG.sayings.length)) + ')</h2>';
      var shownQ = 0;
      SUG.sayings.forEach(function (s, i) {
        if (HID['q' + i]) return;
        shownQ++;
        var addedQ = isAdded(lineOf('q', i));
        h += '<div class="sug saycard' + (addedQ ? ' on' : '') + '"><div class="sh"><span class="ref">' + esc(s.verse) + '</span><span class="shx">' +
          (addedQ ? '<span class="onchip">مضاف ✓</span>' : '') +
          '<span class="num">' + shownQ + '</span>' +
          '<button class="x" data-a="dismiss" data-k="q" data-i="' + i + '" aria-label="إلغاء الاقتراح">×</button></span></div>' +
          '<div class="fa">' + esc(s.father) + '</div>' +
          '<p class="st">' + esc(s.text) + '</p>' +
          '<span class="sr">' + 'من تفسير القمص تادرس يعقوب ملطي على ' + esc(s.verse) + (s.ref ? ' · ' + refHtml(s.ref) : '') +
          (s.link ? ' · <a href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer">صفحة المصدر</a>' : '') + '</span>' +
          whereRow('q', i, s.text) +
          '<div class="acts">' + (addedQ
            ? '<button class="btn ghost small" data-a="del-line" data-k="q" data-i="' + i + '">شيله من المقال</button>'
            : '<button class="btn small" data-a="add-q" data-i="' + i + '">أضف القول هنا</button>') + '</div></div>';
      });
    }
    h += kwBox(false);
    h += '<div class="row" style="margin-top:12px"><button class="btn ghost" data-a="sug-more">اقترح غيرها</button>' +
      '<button class="btn ghost" data-a="copy">انسخ الناتج كله</button></div></div>';
    return h;
  }

  function doKw() {
    var q = String(KWQ || '').trim();
    if (q.length < 2) { KWRES = null; render(); return; }
    if (!W) return;
    W.postMessage({ cmd: 'kw', q: q });
  }

  /* صندوق «ابحث بكلمة» جوّه كارت الاقتراحات: أبونا يكتب الكلمة اللي في باله ويجيله الآيات اللي فيها */
  function kwBox(open) {
    var h = '<div class="kwbox">';
    if (!open) h += '<div class="kwl">مش لاقي اللي أنت عايزه؟ اكتب كلمة وأنا أجيب من الكتاب</div>';
    h += '<div class="searchbar"><input id="kw" type="search" placeholder="اكتب كلمة… مثال: الصوم" value="' + esc(KWQ) + '" autocomplete="off" enterkeyhint="search"></div>';
    if (SUG && SUG.hot && SUG.hot.length) {
      h += '<div class="chips">' + SUG.hot.map(function (w) {
        return '<button class="chip kwchip" data-a="kw" data-w="' + esc(w) + '">' + esc(w) + '</button>';
      }).join('') + '</div>';
    }
    if (KWNEED) {
      h += '<p class="hint">بجهّز البحث في الكتاب كله… ' + Math.round(FPROG * 100) + '٪ — أول مرة بس، وبعد كده البحث شغال أوفلاين.</p>' +
        '<div class="bar"><i style="width:' + Math.round(FPROG * 100) + '%"></i></div>';
    }
    if (KWRES) {
      if (KWRES.length) h += '<p class="hint">' + (KWNM ? 'المقطع كامل، ومعاه ' + ar(KWTOT) + ' آية فيها كلمات البحث' : ar(KWTOT || KWRES.length) + ' آية فيها «' + esc(KWQ.trim()) + '» بنص فان دايك' + (KWTOT > KWRES.length ? ' — دي أول ' + ar(KWRES.length) : '')) + '</p>';
      h += '<div class="res">' + (KWRES.length ? KWRES.map(function (r) {
        return '<div class="r"><span class="rr">' + esc(r.ref) + '</span><div class="rt">' + esc(r.text) + '</div>' +
          '<div class="acts"><button class="btn small" data-a="kw-add" data-r="' + esc(r.ref) + '">أضف الآية</button></div></div>';
      }).join('') : '<p class="hint">مفيش آية بالكلمة دي. جرّب كلمة أقصر.</p>') + '</div>';
    }
    h += '</div>';
    return h;
  }

  /* ===== صفحة البحث ===== */
  function viewSearch() {
    var h = header('بحث في الكتاب المقدس', 'نص فان دايك كله — 66 سفر');
    h += navrow('<button class="btn ghost small" data-a="go-edit">المقال</button>');
    if (!FULL) {
      if (ERR) return h + errCard('تجهيز النص', ERR, 'retry');
      if (FERR) return h + errCard('تجهيز البحث', FERR, 'retry-full');
      return h + '<div class="card"><p class="loading">بجهّز البحث في نص الكتاب المقدس… ' + Math.round(FPROG * 100) + '٪</p>' +
        '<div class="bar"><i style="width:' + Math.round(FPROG * 100) + '%"></i></div>' +
        '<p class="hint">' + esc(FMSG) + ' — مرة واحدة بس، وبعد كده البحث شغال أوفلاين.</p>' +
        '<p class="hint">تقدر ترجع للمقال وتكمّل شغلك، والتحميل بيكمّل لوحده.</p>' +
        '<div class="row"><button class="btn ghost" data-a="go-edit">رجع للمقال</button></div></div>';
    }
    h += '<div class="card"><div class="searchbar"><input id="q" type="search" placeholder="اكتب كلمة أو عبارة… مثال: النعمة والحق" value="' + esc(Q) + '" autocomplete="off" enterkeyhint="search"></div>' +
      '<p class="hint">بتدور على كلمة أو جملة، والنتيجة تظهر بالآية ومرجعها. دوس على أي نتيجة تنزل في المقال.</p>';
    if (RES) {
      h += '<div class="res">' + (RES.length ? RES.map(function (r, i) {
        return '<div class="r" data-a="pick" data-i="' + i + '"><span class="rr">' + esc(r.ref) + '</span><div class="rt">' + esc(r.text) + '</div></div>';
      }).join('') : '<p class="hint">مفيش نتيجة بالكلمات دي. جرّب كلمة أقصر.</p>') + '</div>';
    }
    h += '</div>';
    return h;
  }

  /* ===== الإعدادات ===== */
  function viewSet() {
    var h = header('الإعدادات', 'شكل السطر اللي بينزل في المقال');
    h += navrow();
    function seg(name, val, opts) {
      return '<div class="seg">' + opts.map(function (o) {
        return '<button data-a="set" data-k="' + name + '" data-v="' + o[0] + '" class="' + (String(SET[name]) === o[0] ? 'on' : '') + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    }
    h += '<div class="card">' +
      '<div class="opt"><div><div class="ol">شكل العلامة</div><div class="od">«صياغة» معناها: الآية بين «» والقول بيبدأ بـ«يقول الأب …» — فيتلوّنوا في تطبيق صياغة على طول.</div></div>' +
      seg('fmt', SET.fmt, [['siyagha', 'صياغة'], ['diamond', '❖'], ['star', '✦']]) + '</div>' +
      '<div class="opt"><div><div class="ol">«يقول الكتاب» قبل الآية</div><div class="od">لما تضيف آية للمقال، السطر يبدأ بـ«يقول الكتاب: ». تقدر تشيلها من هنا.</div></div>' +
      seg('bookSay', SET.bookSay, [['true', 'مكتوبة'], ['false', 'مخفية']]) + '</div>' +
      '<div class="opt"><div><div class="ol">المراجع</div><div class="od">مرجع الآية، ومرجع القول الآبائي بعد كل سطر.</div></div>' +
      seg('refs', SET.refs, [['true', 'ظاهرة'], ['false', 'مخفية']]) + '</div>' +
      '<div class="opt"><div><div class="ol">سطر فاضي بين كل إضافة</div><div class="od">يخلي الشكل أهدى في الطباعة.</div></div>' +
      seg('gap', SET.gap, [['true', 'نعم'], ['false', 'لا']]) + '</div>' +
      '<div class="opt"><div><div class="ol">الوضع</div><div class="od">نهاري أو ليلي.</div></div>' +
      seg('theme', SET.theme, [['light', 'نهاري'], ['dark', 'ليلي']]) + '</div>' +
      '<p class="hint">ملاحظة: لو الآية فيها تنصيص جوّاها، بيتحول لعلامات " " عشان صياغة تلوّن الآية كلها مرة واحدة. الكلمات ما بتتغيّرش.</p>' +
      '</div>';
    return h;
  }

  var LS_PLUI = 'tansiq-plui.v1';
  var PL = null, PLBUSY = false, PLERR = null, PLPCT = 0, PLMSG = 'بجهّز الإضافات…';
  var PLKWR = null, PLKWQ = '', PLKWNEED = false, PLSI = -1;   /* PL.ui.appr: الإضافات اللي أبونا وافق عليها */   /* بحث فان دايك اليدوي جوّه المعاينة */

  /* ===== الإضافة جوّه النص: الخطة والمعاينة ===== */
  function askPlan() {
    var txt = (ST.text || '').trim();
    if (txt.length < 60) { NEEDTXT = true; toast('اكتب أو الصق المقال الأول'); render(); return; }
    if (!W) { toast('التطبيق لسه بيجهز — جرّب بعد لحظة'); return; }
    PLBUSY = true; PLERR = null; PLPCT = 0; PLMSG = 'بجهّز الإضافات…'; PL = null;
    W.postMessage({ cmd: 'plan', text: txt, verses: 3, sayings: 1 });
    if (route() !== 'p') location.hash = '#/p';
    render();
  }
  function plSlots() { return (PL && PL.data && PL.data.slots) || []; }
  function plChanged(i) {
    var s = plSlots()[i]; if (!s) return null;
    var n = (PL.ui.chg || {})[i] || 0;
    var alts = s.alts || [];
    if (n > 0 && alts[(n - 1) % Math.max(alts.length, 1)]) {
      var a = alts[(n - 1) % alts.length];
      return { si: s.si, b: a.b, c: a.c, v: a.v, text: a.text, saying: a.saying || null, changed: true };
    }
    return s;
  }
  function plBook(b) { return (BOOKS && BOOKS[b - 1]) || String(b); }
  function plRef(it) { return plBook(it.b) + ' ' + it.c + ':' + it.v; }
  function plVerseLine(it) {
    return 'كما يقول الكتاب: «' + innerSafe(it.text) + '» (' + plRef(it) + ')';
  }
  function plSayingLine(it) {
    var y = it.saying; if (!y) return '';
    var tail = y.source ? (' — تفسير القمص تادرس يعقوب ملطي على ' + y.source) : '';
    return 'يقول ' + y.father + ': «' + innerSafe(y.text) + '»' + tail;
  }
  /* النص النهائي: كلام صاحبه زي ما هو + الإضافات في مكانها */
  function plText() {
    if (!PL || !PL.data) return '';
    var d = PL.data, txt = PL.txt || '', out = '', last = 0, i;
    var rm = PL.ui.rm || {}, add = PL.ui.add || [];
    for (i = 0; i < d.sents.length; i++) {
      out += txt.slice(last, d.sents[i].e);
      last = d.sents[i].e;
      var mine = [];
      plSlots().forEach(function (s, si) {
        if (s.si === i && !rm[si] && (PL.ui.appr || {})[si]) { var it = plChanged(si); if (it) mine.push(it); }
      });
      add.forEach(function (a) { if (a.si === i) mine.push(a); });
      for (var m = 0; m < mine.length; m++) {
        out = out.replace(/[ \t]+$/, '');
        out += '\n\n' + plVerseLine(mine[m]);
        if (mine[m].saying) out += '\n' + plSayingLine(mine[m]);
        out += '\n';
        var rest = txt.slice(last), sp = /^\s*/.exec(rest);
        if (sp && sp[0].indexOf('\n') >= 0) last += sp[0].length;
      }
    }
    return out + txt.slice(last);
  }
  function nOk() {
    var n = 0, rm = (PL && PL.ui && PL.ui.rm) || {};
    plSlots().forEach(function (s, i) { if (!rm[i] && (PL.ui.appr || {})[i]) n++; });
    return n + ((PL.ui && PL.ui.add) || []).length;
  }
  /* أقوال الآباء على الإصحاح كله (من مكتبة الإصحاح) — قسم منفصل عن «أقوال على الآية» */
  var CHSAY = null, PLCHQ = [];
  function loadChSay() {
    if (CHSAY || loadChSay.busy) return;
    loadChSay.busy = true;
    try {
      fetch('data/chapter-sayings.json').then(function (r) { return r.json(); }).then(function (d) {
        CHSAY = (d && d.ch) || {};
        if (route() === 'p') render();
      }).catch(function () { loadChSay.busy = false; });
    } catch (e) { loadChSay.busy = false; }
  }
  function plChSayFor(r) {
    if (!r || !r.ref || !CHSAY || !BOOKS) return null;
    var m = /^(.*?)\s+(\d+)\s*:\s*(\d+)$/.exec(String(r.ref).trim());
    if (!m) return null;
    var bi = BOOKS.indexOf(m[1].trim()) + 1;
    if (!bi) return null;
    var key = bi + ':' + (+m[2]);
    var list = CHSAY[key];
    if (!list || !list.length) return null;
    PLCHQ = list;
    return { list: list, label: m[1].trim() + ' ' + m[2] };
  }

  function plSayingFor(id, si) {
    var list = (PL && PL.data && PL.data.suggests) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id && list[i].saying) return list[i].saying;
    return null;
  }
  function plAddVerse(b, c, v, text, saying, si) {
    PL.ui.add = (PL.ui.add || []).concat([{ si: si, b: b, c: c, v: v, text: text, saying: saying || null }]);
    save(LS_PLUI, PL.ui); render();
  }
  function plCount() {
    var rm = PL.ui.rm || {}, n = 0;
    plSlots().forEach(function (s, i) { if (!rm[i]) n++; });
    return n + (PL.ui.add || []).length;
  }
  function plBlock(it, num, state) {
    var cls = 'ins v' + (state === 'pend' ? ' pend' : '');
    var h = '<div class="' + cls + '">';
    if (state === 'pend') h += '<span class="pbadge">اقتراح</span>';
    if (num) h += '<span class="inum">' + ar(num) + '</span>';
    h += '<div class="ilbl">كما يقول الكتاب</div>' +
      '<div class="itx">«' + esc(it.text) + '»</div>' +
      '<div class="iref">' + esc(plRef(it)) + '</div></div>';
    if (it.saying) {
      var y = it.saying;
      h += '<div class="ins q' + (state === 'pend' ? ' pend' : '') + '">' +
        '<div class="ilbl">' + esc(y.father) + '</div>' +
        '<div class="itx">«' + esc(y.text) + '»</div>' +
        '<div class="iref">' + esc(y.source ? ('تفسير القمص تادرس يعقوب ملطي على ' + y.source) : 'من أقوال الآباء') + '</div></div>';
    }
    return h;
  }
  function renderSoftPlan() {
    var b = document.querySelector('#plbar i'); if (b) b.style.width = Math.round(PLPCT * 100) + '%';
    var t = document.getElementById('plmsg'); if (t) t.textContent = PLMSG;
  }
  function viewPlan() {
    var h = header('المعاينة', PL && PL.data ? (ar(plCount()) + ' إضافة جوّه النص') : 'بنفهم الجمل ونحط الإضافة في مكانها');
    h += navrow('<button class="btn ghost small" data-a="go-edit">عدّل المقال</button>');
    if (PLBUSY) {
      return h + '<div class="card"><h2><span class="dot"></span>بجهّز الإضافات</h2>' +
        '<p class="hint" id="plmsg">' + esc(PLMSG) + '</p>' +
        '<div class="bar" id="plbar"><i style="width:' + Math.round(PLPCT * 100) + '%"></i></div></div>';
    }
    if (PLERR) return h + '<div class="card"><h2><span class="dot"></span>الإضافات ما جاتش</h2><p class="hint">' + esc(PLERR) + '</p>' +
      '<div class="row"><button class="btn" data-a="pl-retry">حاول تاني</button><button class="btn ghost" data-a="go-edit">عدّل المقال</button></div></div>';
    if (!PL || !PL.data) {
      return h + '<div class="card"><p class="hint">مفيش مقال محفوظ.</p>' +
        '<div class="row"><button class="btn" data-a="go-edit">اكتب المقال</button></div></div>';
    }
    var d = PL.data, txt = PL.txt || '', rm = PL.ui.rm || {}, add = PL.ui.add || [], i, num = 0;
    /* المقال زي ما هو + الإضافات بعد الجملة اللي تخصها */
    var art = '', last = 0;
    for (i = 0; i < d.sents.length; i++) {
      art += esc(txt.slice(last, d.sents[i].e)).replace(/\n/g, '<br>');
      last = d.sents[i].e;
      var mine = [];
      plSlots().forEach(function (s, si) {
        if (s.si === i && !rm[si]) { var it = plChanged(si); if (it) { it._ok = !!(PL.ui.appr || {})[si]; it._si = si; mine.push(it); } }
      });
      add.forEach(function (a) { a._ok = true; mine.push(a); });
      for (var m = 0; m < mine.length; m++) { num++; art += plBlock(mine[m], num, mine[m]._ok ? 'ok' : 'pend'); }
    }
    art += esc(txt.slice(last)).replace(/\n/g, '<br>');
    h += '<div class="card artcard"><div class="artp">' + art + '</div></div>';

    /* اللوحة بره النص: تغيير أو إلغاء أي إضافة */
    var nV = 0, nQ = 0;
    plSlots().forEach(function (s, si) { if (rm[si]) return; var it = plChanged(si); if (!it) return; nV++; if (it.saying) nQ++; });
    add.forEach(function () { nV++; });
    h += '<div class="card panel"><h2><span class="dot"></span>الإضافات (' + ar(plCount()) + ')</h2>' +
      '<div class="counter"><span class="cv">آيات ' + ar(nV) + '/3</span>' +
      (nQ ? '<span class="cq">قول آبائي (اختياري) ' + ar(nQ) + '</span>' : '<span class="cq opt">قول آبائي (اختياري) — مش موجود</span>') +
      '<span class="ca">مؤكَّد ' + ar(nOk()) + '</span></div>' +
      (nV >= 3 ? '<p class="hint ok">المقال مكتمل: ٣ آيات جوّه النص. القول الآبائي اختياري — لو موجود خده، ولو مش موجود المقال مش ناقص.</p>'
        : '<p class="hint">ناقص ' + ar(Math.max(0, 3 - nV)) + ' آية عشان المقال يبقى مكتمل (٣ آيات). القول الآبائي اختياري مش شرط.</p>') +
      '<p class="hint">الإضافات اللي فوق لسه <b>اقتراحات</b>: راجعها واضغط «موافق» على اللي تقبله، والباقي غيّره أو الغيه.</p>';
    if (!plSlots().length && !add.length) {
      h += '<p class="hint">مفيش آية متأكد منها لكلامك. شوف الاقتراحات اللي تحت، أو دوّر بكلمة في الكتاب المقدس.</p>';
    }
    plSlots().forEach(function (s, si) {
      var it = plChanged(si), dead = !!rm[si];
      h += '<div class="plrow' + (dead ? ' dead' : '') + '">' +
        '<span class="pnum">' + ar(si + 1) + '</span>' +
        '<div class="pbody">' +
        '<div class="psent">بعد: «' + esc((d.sents[s.si] ? d.sents[s.si].t : '').trim().slice(0, 90)) + '…»</div>' +
        '<div class="pitem">' + ((!(PL.ui.appr || {})[si] || plLow(s)) ? '<span class="tag warn">راجعها</span>' : '') +
        esc(it ? ('«' + it.text.slice(0, 110) + '…» — ' + plRef(it)) : '') + '</div>' +
        (it && it.saying ? '<div class="pq">' + esc(it.saying.father) + '</div>' : '') +
        '<div class="pacts">' +
        (dead ? '<button class="btn ghost small" data-a="pl-undel" data-i="' + si + '">رجّعها</button>'
          : ((PL.ui.appr || {})[si]
            ? '<button class="btn small" data-a="pl-unappr" data-i="' + si + '">مؤكَّدة ✓</button>'
            : '<button class="btn small" data-a="pl-appr" data-i="' + si + '">موافق</button>') +
          '<button class="btn ghost small" data-a="pl-chg" data-i="' + si + '">تغيير</button>' +
          '<button class="btn ghost small" data-a="pl-del" data-i="' + si + '">إلغاء</button>') +
        '</div></div></div>';
    });
    add.forEach(function (a, ai) {
      var isQ = a.kind === 'q';
      h += '<div class="plrow"><span class="pnum">+</span><div class="pbody">' +
        '<div class="psent">أضفتها بنفسك بعد: «' + esc((d.sents[a.si] ? d.sents[a.si].t : '').trim().slice(0, 70)) + '…»</div>' +
        (isQ
          ? '<div class="pitem"><span class="tag q">قول</span> «' + esc((a.saying.text || '').slice(0, 110)) + '…» — ' + esc(a.saying.father || '') + '</div>'
          : '<div class="pitem">«' + esc((a.text || '').slice(0, 110)) + '…» — ' + esc(plRef(a)) + '</div>') +
        '<div class="pacts"><button class="btn ghost small" data-a="pl-deladd" data-i="' + ai + '">شيلها</button></div></div></div>';
    });
    /* مسار يدوي: آية من بحث فان دايك تتحط بعد الجملة اللي يختارها */
    h += '<div class="kwp"><h3>آية من بحث الكتاب المقدس</h3>' +
      '<div class="krow"><input id="plkw" type="text" placeholder="اكتب كلمة أو اسم…" value="' + esc(PLKWQ) + '">' +
      '<button class="btn ghost small" data-a="pl-kw">ابحث</button></div>' +
      '<div class="krow2"><label for="plsent">تتحط بعد:</label><select id="plsent">';
    d.sents.forEach(function (sn, k) {
      h += '<option value="' + k + '"' + (((PLSI >= 0 ? PLSI : d.sents.length - 1) === k) ? ' selected' : '') + '>جملة ' + ar(k + 1) + ': ' + esc(sn.t.trim().slice(0, 40)) + '…</option>';
    });
    h += '</select></div>';
    if (PLKWNEED) h += '<p class="hint">بجيب نص الكتاب الكامل للبحث…</p>';
    if (PLKWR && PLKWR.length) {
      h += '<p class="hint">' + ar(PLKWR.length) + ' آية فيها «' + esc(PLKWQ) + '» — دوس «أضف» تتنزل بعد الجملة اللي اخترتها فوق.</p>';
      h += '<h4 class="sect">آيات فيها كلمتك</h4>';
      PLKWR.slice(0, 10).forEach(function (r, k) {
        h += '<div class="srow"><div class="sbody"><div class="pitem"><span class="tag">آية</span> «' + esc(String(r.text).slice(0, 110)) + '…» — ' + esc(r.ref) + '</div></div>' +
          '<button class="btn ghost small" data-a="pl-addkw" data-i="' + k + '">أضف</button></div>';
      });
      /* أقوال الآباء على الإصحاح كله — منفصلة عن «أقوال على الآية»، وأبونا هو اللي يقرر */
      var chq = SHOW_SAYINGS ? plChSayFor(PLKWR[0]) : null;
      if (chq && chq.list.length) {
        h += '<h4 class="sect">أقوال على الإصحاح</h4>' +
          '<p class="hint">أقوال آباء في تفسير ' + esc(chq.label) + ' — مش مربوطة بالآية بعينها، فشوفها واحكم بنفسك.</p>';
        chq.list.slice(0, 6).forEach(function (q, k) {
          h += '<div class="srow"><div class="sbody">' +
            '<div class="pitem"><span class="tag q">قول</span> «' + esc(q[1].slice(0, 120)) + '…»</div>' +
            '<div class="pq">' + esc(q[0]) + ' <span class="tag warn">راجعها</span></div></div>' +
            '<button class="btn ghost small" data-a="pl-addq" data-i="' + k + '">أضف القول</button></div>';
        });
      }
    } else if (PLKWQ && !PLKWNEED) h += '<p class="hint">مفيش نتيجة بالكلمة دي.</p>';
    h += '</div>';
    h += '<div class="row"><button class="btn" data-a="pl-copy">انسخ النص</button>' +
      '<button class="btn ghost" data-a="pl-again">جهّز من جديد</button>' +
      '<button class="btn ghost" data-a="go-edit">عدّل المقال</button></div></div>';

    /* زر المربع السفلي: الإضافة والحذف والأقوال في مكان واحد */
    h += '<div class="sheetbar"><button class="btn" data-a="pl-sheet">الإضافات (' + ar(plCount()) + ') — افتح المربع</button></div>';
    h += plSheetHTML(d, add);

    /* اقتراحات إضافية: مش بتنزل لوحدها */
    var sug = ((d.basket && d.basket.length) ? d.basket : (d.suggests || [])).filter(function (s) {
      var used = false;
      plSlots().forEach(function (x, si) { if (x.id === s.id) used = true; });
      add.forEach(function (x) { if (x.b === s.b && x.c === s.c && x.v === s.v) used = true; });
      return !used;
    });
    if (sug.length) {
      h += '<div class="card"><h2><span class="dot"></span>سلة المرشحين — ضيف اللي ناقص بضغطة</h2>' +
        '<p class="hint">مرتبة بالأولوية. اللي دليله أقل عليه علامة «راجعها»، فشوفه قبل ما تضيفه.</p>';
      sug.slice(0, 6).forEach(function (s, k) {
        var say = SHOW_SAYINGS ? plSayingFor(s.id, s.si) : null;
        h += '<div class="srow"><div class="sbody">' +
          '<div class="psent">بعد: «' + esc((d.sents[s.si] ? d.sents[s.si].t : '').trim().slice(0, 70)) + '…»</div>' +
          '<div class="pitem">' + (plBadge(s) || (say && say.weak ? '<span class="tag warn">راجعها</span>' : '')) +
          '<span class="tag">آية</span> «' + esc(s.text.slice(0, 100)) + '…» — ' + esc(plRef(s)) + '</div>' +
          (say ? '<div class="pq"><span class="tag q">قول</span> ' + esc(say.father) + (say.weak ? ' <span class="tag warn">راجعها</span>' : '') + '</div>' : '') +
          '</div>' +
          '<button class="btn ghost small" data-a="pl-add" data-i="' + k + '">أضف</button></div>';
      });
      h += '</div>';
    }
    return h;
  }

  /* ===== المربع الحواري السفلي: الإضافة والحذف والأقوال التلاتة في مكان واحد ===== */
  var PLSAY = [];
  function plSheetHTML(d, add) {
    if (!PL.ui.sheet) return '';
    var h = '<div class="sheetwrap"><div class="sheetmask" data-a="pl-sheet-close"></div><div class="sheet">' +
      '<div class="sheeth"><b>الإضافات في مكان واحد</b><button class="sx" data-a="pl-sheet-close" aria-label="اقفل">×</button></div>' +
      '<div class="sheetb">';
    h += '<h4 class="sect">الآيات (' + ar(plCount()) + ')</h4>';
    plSlots().forEach(function (s, si) {
      var it = plChanged(si), dead = !!(PL.ui.rm || {})[si];
      h += '<div class="sitem' + (dead ? ' off' : '') + '">' +
        '<div class="sref">' + esc(it ? plRef(it) : '') + (dead ? ' — ملغية' : '') + '</div>' +
        '<div class="stxt">«' + esc(it ? it.text.slice(0, 80) : '') + '…»</div>' +
        '<div class="sacts">' +
        (dead ? '<button class="btn ghost small" data-a="pl-undel" data-i="' + si + '">رجّعها</button>'
          : ((PL.ui.appr || {})[si]
            ? '<button class="btn small" data-a="pl-unappr" data-i="' + si + '">مؤكَّدة ✓</button>'
            : '<button class="btn small" data-a="pl-appr" data-i="' + si + '">موافق</button>') +
            '<button class="btn ghost small" data-a="pl-del" data-i="' + si + '">إلغاء</button>') +
        '</div></div>';
    });
    add.forEach(function (a, ai) {
      h += '<div class="sitem"><div class="sref">' + (a.kind === 'q' ? 'قول آبائي' : esc(plRef(a))) + '</div>' +
        '<div class="stxt">«' + esc(((a.kind === 'q' ? (a.saying && a.saying.text) : a.text) || '').slice(0, 80)) + '…»</div>' +
        '<div class="sacts"><button class="btn ghost small" data-a="pl-deladd" data-i="' + ai + '">شيلها من المقال</button></div></div>';
    });
    PLSAY = [];
    var seenT = {};
    var pushSay = function (father, text, src, si) {
      var k = String(text || '').slice(0, 30);
      if (!text || seenT[k] || PLSAY.length >= 3) return;
      seenT[k] = 1; PLSAY.push({ father: father, text: text, src: src, si: si });
    };
    plSlots().forEach(function (s, si) { if ((PL.ui.rm || {})[si]) return; var it = plChanged(si); if (it && it.saying) pushSay(it.saying.father, it.saying.text, 'slot', si); });
    add.forEach(function (a) { if (a.kind === 'q' && a.saying) pushSay(a.saying.father, a.saying.text, 'added', a.si); });
    ((d.basket || []).slice(0, 6)).forEach(function (b) { var q = plSayingFor(b.id, b.si); if (q) pushSay(q.father, q.text, 'basket', b.si); });
    if (SHOW_SAYINGS) h += '<h4 class="sect">الأقوال التلاتة في مكان واحد</h4>';
    if (!PLSAY.length) h += '<p class="hint">مفيش أقوال متاحة على آيات المقال ده — القول اختياري، والمقال مكتمل بالآيات.</p>';
    (SHOW_SAYINGS ? PLSAY : []).forEach(function (q, k) {
      h += '<div class="sitem"><div class="sref">' + esc(q.father) + '</div>' +
        '<div class="stxt">«' + esc(q.text.slice(0, 110)) + '…»</div>' +
        '<div class="sacts">' + (q.src === 'added'
          ? '<span class="tag ok">مضاف ✓</span>'
          : '<button class="btn ghost small" data-a="sheet-addq" data-i="' + k + '">أضف القول</button>') + '</div></div>';
    });
    h += '</div><div class="sheetf"><button class="btn" data-a="pl-sheet-close">تم</button></div></div></div>';
    return h;
  }

  /* ===== الرسم ===== */
  function grow(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    var h = ta.scrollHeight + 4, max = Math.round(window.innerHeight * 0.72);
    ta.style.height = Math.min(Math.max(h, 230), Math.max(max, 230)) + 'px';
    ta.style.overflowY = h > max ? 'auto' : 'hidden';
  }

  function render() {
    try { render2(); } catch (e) {
      try { console.error('render', e); } catch (e2) { }
      $app.innerHTML = '<div class="wrap"><div class="card"><h2><span class="dot"></span>حصل خطأ في العرض</h2>' +
        '<p class="hint">حصل خطأ في العرض. جرّب تاني.</p>' +
        '<p class="hint">اضغط «حاول تاني». كلامك محفوظ زي ما هو.</p>' +
        '<div class="row"><button class="btn" data-a="hard-retry">حاول تاني</button></div></div></div>';
      applyLook();
    }
  }
  function render2() {
    var r = route(), h;
    if (r === '') h = viewHome();
    else if (r === 'e') h = viewEditor();
    else if (r === 'p') h = viewPlan();
    else if (r === 's') h = viewSearch();
    else if (r === 'set') h = viewSet();
    else h = viewHome();
    $app.innerHTML = '<div class="wrap">' + h + '</div>' +
      '<footer class="credit"><p>تم تصميم وتطوير هذا التطبيق تحت إشراف <span style="color:var(--acc)">القس تاوضروس ربيع ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم<br>نص الكتاب المقدس: ترجمة فان دايك' + (SHOW_SAYINGS ? ' · الأقوال: مكتبة أقوال الآباء من تفسير القمص تادرس يعقوب ملطي' : '') + '</p></footer>';
    applyLook();
    bind();
    grow(document.getElementById('art'));
  }
  function renderSoft() { /* تحديث شريط التحميل بدون ما نفقد المؤشر */
    var pc = Math.round(PROG * 100);
    var b = document.querySelector('.bar i'); if (b) b.style.width = pc + '%';
    var m = document.getElementById('loadmsg'); if (m) m.textContent = LOADMSG + ' — مرة واحدة بس، وبعد كده التطبيق يشتغل أوفلاين.';
    var w = document.getElementById('sugwait');
    if (w) w.textContent = LOADMSG + ' — أول ما يخلص هجيب الاقتراح لوحده.';
    var sb = document.getElementById('sugbar'); if (sb) sb.style.width = pc + '%';
  }
  function scrollToSug() {
    var b = document.getElementById('sugbox');
    if (b && b.scrollIntoView) setTimeout(function () { b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }

  /* ===== الأحداث ===== */
  function bind() {
    var tb = document.getElementById('tb');
    if (tb) tb.onclick = function () { SET.theme = SET.theme === 'dark' ? 'light' : 'dark'; save(LS_SET, SET); render(); };
    var ta = document.getElementById('art');
    if (ta) {
      ta.addEventListener('input', function () {
        ST.text = ta.value;
        grow(ta);
        if (!(ST.blocks || []).length) ST.orig = ST.text; /* الأساس بيتثبت قبل أول إضافة، وبعدها مايتغيّرش */
        save(LS_ART, ST);
        if (NEEDTXT && ST.text.trim().length >= 60) { NEEDTXT = false; var sbx = document.getElementById('sugbox'); if (sbx) sbx.innerHTML = viewSuggestions(); }
        var g = document.getElementById('guard'); if (g) g.innerHTML = guard();
        var m = ta.closest('.card').querySelector('.meta span'); if (m) { var w = (ST.text.trim().match(/\S+/g) || []).length; m.textContent = w ? (ar(w) + ' كلمة') : 'لسه فاضي'; }
      });
      ta.addEventListener('paste', function () {
        setTimeout(function () {
          ST.text = ta.value;
        grow(ta); ST.orig = ta.value; ST.blocks = []; ST.undo = [];
          save(LS_ART, ST); render();
          /* المعاينة من أول مرة: أول ما يلزق مقاله، الإضافات تتنزل لوحدها */
          if ((ST.text || '').trim().length >= 80) setTimeout(function () { if (route() !== 'p') askPlan(); }, 300);
        }, 30);
      });
    }
    var kw = document.getElementById('kw');
    if (kw) {
      var kt = null;
      kw.addEventListener('input', function () {
        KWQ = kw.value;
        clearTimeout(kt);
        kt = setTimeout(function () { if (KWQ.trim().length >= 2) doKw(); else { KWRES = null; } }, 320);
      });
      if (!kw.value && SUG && !SUG.verses.length) { try { kw.focus(); } catch (e) { } }
    }
    var q = document.getElementById('q');
    if (q) {
      var tm = null;
      q.addEventListener('input', function () {
        Q = q.value;
        clearTimeout(tm);
        tm = setTimeout(function () {
          if (!READY) return;
          if (Q.trim().length < 2) { RES = null; return; }
          W.postMessage({ cmd: 'search', q: Q });
        }, 260);
      });
    }
  }
  /* إنتر في صندوق بحث الآية اليدوي = دوسة «ابحث» (البحث أسرع في الإدخال اليدوي) */
  document.addEventListener('keydown', function (e) {
    if (!e || e.key !== 'Enter' || !e.target || e.target.id !== 'plkw') return;
    e.preventDefault();
    var b = document.querySelector('[data-a="pl-kw"]');
    if (b) b.click();
  });

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-a]') : null;
    if (!t) return;
    var a = t.getAttribute('data-a'), i = +t.getAttribute('data-i');
    if (a === 'fs+') { SET.fs = Math.min(1.6, +(SET.fs + 0.1).toFixed(2)); save(LS_SET, SET); render(); }
    else if (a === 'fs-') { SET.fs = Math.max(0.8, +(SET.fs - 0.1).toFixed(2)); save(LS_SET, SET); render(); }
    else if (a === 'fs0') { SET.fs = 1; save(LS_SET, SET); render(); }
    else if (a === 'lh') { SET.lh = (SET.lh + 1) % 6; save(LS_SET, SET); render(); }
    else if (a === 'undo') {
      if (ST.undo && ST.undo.length) { ST.text = ST.undo.pop(); ST.blocks = (ST.blocks || []).slice(0, -1); save(LS_ART, ST); render(); toast('اتشال آخر إضافة'); }
      else toast('مفيش حاجة أترجع');
    }
    else if (a === 'copy') { copyText(ST.text || ''); }
    else if (a === 'retry') restart();
    else if (a === 'hard-retry') { var f = document.getElementById('fatal'); if (f && f.parentNode) f.parentNode.removeChild(f); restart(); }
    else if (a === 'retry-q') { QERR = false; if (W) W.postMessage({ cmd: 'quotes' }); render(); }
    else if (a === 'retry-full') { FERR = null; FPROG = 0; needFull(); render(); }
    else if (a === 'go-home') location.hash = '#/';
    else if (a === 'go-edit') location.hash = '#/e';
    else if (a === 'go-search') location.hash = '#/s';
    else if (a === 'go-set') location.hash = '#/set';
    else if (a === 'go-sug') { location.hash = '#/e'; setTimeout(function () { askSuggest(); }, 60); }
    else if (a === 'go-plan') askPlan();
    else if (a === 'pl-retry') askPlan();
    else if (a === 'pl-again') { if (PL) { PL.ui = { chg: {}, rm: {}, add: [], appr: {} }; save(LS_PLUI, PL.ui); } askPlan(); }
    else if (a === 'pl-chg') {
      var pci = +t.getAttribute('data-i');
      PL.ui.chg = PL.ui.chg || {}; PL.ui.chg[pci] = (PL.ui.chg[pci] || 0) + 1;
      var pal = (plSlots()[pci] || {}).alts || [];
      if (pal.length) PL.ui.chg[pci] = PL.ui.chg[pci] % (pal.length + 1);
      save(LS_PLUI, PL.ui); render(); toast('غيّرتها');
    }
    else if (a === 'pl-del') { var pdi = +t.getAttribute('data-i'); PL.ui.rm = PL.ui.rm || {}; PL.ui.rm[pdi] = 1; save(LS_PLUI, PL.ui); render(); toast('شلتها من النص'); }
    else if (a === 'pl-undel') { var pui = +t.getAttribute('data-i'); PL.ui.rm = PL.ui.rm || {}; delete PL.ui.rm[pui]; save(LS_PLUI, PL.ui); render(); }
    else if (a === 'pl-add') {
      var pai = +t.getAttribute('data-i');
      var sug2 = (PL.data.suggests || []).filter(function (s) {
        var used = false;
        plSlots().forEach(function (x) { if (x.id === s.id) used = true; });
        (PL.ui.add || []).forEach(function (x) { if (x.b === s.b && x.c === s.c && x.v === s.v) used = true; });
        return !used;
      });
      var pick = sug2[pai];
      if (pick) { PL.ui.add = (PL.ui.add || []).concat([{ si: pick.si, b: pick.b, c: pick.c, v: pick.v, text: pick.text }]); save(LS_PLUI, PL.ui); render(); toast('نزلت في النص'); }
    }
    else if (a === 'pl-deladd') { var pzi = +t.getAttribute('data-i'); PL.ui.add = (PL.ui.add || []).filter(function (x, k) { return k !== pzi; }); save(LS_PLUI, PL.ui); render(); }
    else if (a === 'pl-appr') { var api = +t.getAttribute('data-i'); PL.ui.appr = PL.ui.appr || {}; PL.ui.appr[api] = 1; save(LS_PLUI, PL.ui); render(); }
    else if (a === 'pl-unappr') { var upi = +t.getAttribute('data-i'); PL.ui.appr = PL.ui.appr || {}; delete PL.ui.appr[upi]; save(LS_PLUI, PL.ui); render(); }
    else if (a === 'pl-copy') { copyText(plText()); }
    else if (a === 'pl-kw') {
      var kwi = document.getElementById('plkw');
      PLKWQ = kwi ? kwi.value.trim() : '';
      var sl = document.getElementById('plsent');
      PLSI = sl ? +sl.value : -1;
      if (PLKWQ.length < 2) { toast('اكتب كلمة الأول'); return; }
      PLKWR = null;
      loadChSay();
      if (!W) return;
      W.postMessage({ cmd: 'kw', q: PLKWQ });
      render();
    }
    else if (a === 'pl-sheet') { PL.ui.sheet = 1; save(LS_PLUI, PL.ui); render(); }
    else if (a === 'pl-sheet-close') { PL.ui.sheet = 0; save(LS_PLUI, PL.ui); render(); }
    else if (a === 'sheet-addq') {
      var sq2 = PLSAY[+t.getAttribute('data-i')];
      if (!sq2) return;
      PL.ui.add = (PL.ui.add || []).concat([{ si: sq2.si, kind: 'q', saying: { text: sq2.text, father: sq2.father, source: 'تفسير القمص تادرس يعقوب ملطي', weak: true } }]);
      save(LS_PLUI, PL.ui); render(); toast('نزل القول في النص — راجعه');
    }
    else if (a === 'pl-addq') {
      var qq = PLCHQ[+t.getAttribute('data-i')];
      if (!qq) return;
      var sl3 = document.getElementById('plsent');
      var si3 = sl3 ? +sl3.value : (PL.data.sents.length - 1);
      PL.ui.add = (PL.ui.add || []).concat([{ si: si3, kind: 'q', saying: { text: qq[1], father: qq[0], source: 'تفسير القمص تادرس يعقوب ملطي', weak: true } }]);
      save(LS_PLUI, PL.ui); render(); toast('نزل القول في النص — راجعه');
    }
    else if (a === 'pl-addkw') {
      var kres = PLKWR || [], pickK = kres[+t.getAttribute('data-i')];
      if (!pickK) return;
      var mref = /^(.*?)\s*(\d+)\s*:\s*(\d+)$/.exec(pickK.ref || '');
      var bb = BOOKS ? BOOKS.indexOf(mref ? mref[1].trim() : '') + 1 : 0;
      var sl2 = document.getElementById('plsent');
      var si2 = sl2 ? +sl2.value : (PL.data.sents.length - 1);
      if (!bb && BOOKS) {
        for (var bi2 = 0; bi2 < BOOKS.length; bi2++) if ((pickK.ref || '').indexOf(BOOKS[bi2]) === 0) { bb = bi2 + 1; break; }
      }
      if (!bb) { toast('ما قدرتش أقرا المرجع — جرّب تاني'); return; }
      plAddVerse(bb, +mref[2], +mref[3], pickK.text, null, si2);
      toast('نزلت في النص');
    }
    else if (a === 'pl-sent') { PLSI = +t.value; }
    else if (a === 'sug') askSuggest(false);
    else if (a === 'sug-more') askSuggest(true);
    else if (a === 'kw') { KWQ = t.getAttribute('data-w') || ''; doKw(); }
    else if (a === 'kw-add') {
      var rf = t.getAttribute('data-r') || '', tx = '';
      (KWRES || []).forEach(function (r) { if (r.ref === rf) tx = r.text; });
      if (tx) { insertBlockEnd(verseLine({ ref: rf, text: tx })); render(); }
    }
    else if (a === 'reset') { if (confirm('تبدأ مقال جديد؟ المقال المحفوظ هيتشال.')) { ST = { orig: '', text: '', blocks: [], undo: [] }; SUG = null; PRESSED = false; NEEDTXT = false; save(LS_ART, ST); render(); } }
    else if (a === 'demo') { demo(); }
    else if (a === 'add-v') { var v0 = SUG.verses[i]; if (v0) insertBlock(verseLine(v0), posOf('v', i, v0.text)); }
    else if (a === 'add-s') { var v1 = SUG.verses[i]; if (v1 && v1.saying) insertBlock(sayingLine(v1.saying), posOf('v', i, v1.text)); }
    else if (a === 'add-q') { var s0 = SUG.sayings[i]; if (s0) insertBlock(sayingLine(s0), posOf('q', i, s0.text)); }
    else if (a === 'pos-up' || a === 'pos-dn') {
      var kind = t.getAttribute('data-k'), idx = +t.getAttribute('data-i');
      var items = kind === 'q' ? (SUG.sayings || []) : (SUG.verses || []);
      var it = items[idx]; if (!it) return;
      var ps = paras(), cur = posOf(kind, idx, it.text);
      var np = a === 'pos-up' ? Math.max(0, cur - 1) : Math.min(ps.length - 1, cur + 1);
      var ky2 = window.scrollY; POS[pkey(kind, idx)] = np; render(); window.scrollTo(0, ky2);
    }
    else if (a === 'dismiss') {
      var dk = t.getAttribute('data-k'), di = t.getAttribute('data-i');
      var ky1 = window.scrollY; SUG.hidden = SUG.hidden || {}; SUG.hidden[dk + di] = 1; render(); window.scrollTo(0, ky1);
      toast('شلت الاقتراح من القايمة');
    }
    else if (a === 'del-line') {
      var gk = t.getAttribute('data-k'), gi = +t.getAttribute('data-i');
      var gl = lineOf(gk, gi);
      if (gl) removeLine(gl);
    }
    else if (a === 'pos-cur') {
      var k2 = t.getAttribute('data-k'), i2 = +t.getAttribute('data-i');
      POS[posKey(k2, i2)] = 'cursor';
      render(); toast('حط المؤشر في المكان اللي تحبه جوّه النص، وبعدين اضغط «أضف»');
    }
    else if (a === 'pick') { var r = RES[i]; if (r) { insertBlock(verseLine(r)); location.hash = '#/e'; } }
    else if (a === 'set') {
      var k = t.getAttribute('data-k'), raw = t.getAttribute('data-v');
      var v = raw === 'true' ? true : (raw === 'false' ? false : raw);
      SET[k] = v;
      save(LS_SET, SET); render();
    }
  }, true);

  function copyText(txt) {
    if (!txt) { toast('مفيش نص ينسخ'); return; }
    var done = function () { toast('اتنسخ — الصقه في صياغة'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('ما قدرتش أنسخ — حدّد النص وانسخه'); }
      document.body.removeChild(ta);
    }
  }

  var SHOWN_V = Object.create(null), SHOWN_Q = Object.create(null), SUG_TXT = '';
  function askSuggest(more) {
    PRESSED = true;
    if (!READY) { PEND_SUG = true; toast('لسه بجهّز النص… ' + Math.round(PROG * 100) + '٪ — هيبدأ الاقتراح لوحده أول ما يخلص'); render(); return; }
    if (ERR) { toast('النص ما اتحمّلش — دوس «حاول تاني»'); render(); return; }
    var txt = (ST.text || '').trim();
    if (txt.length < 60) { NEEDTXT = true; toast('اكتب فقرة على الأقل'); render(); return; }
    NEEDTXT = false;
    var keyTxt = txt;
    (ST.blocks || []).forEach(function (bk) { if (bk) keyTxt = keyTxt.split(bk).join(''); });
    if (keyTxt !== SUG_TXT) { SUG_TXT = keyTxt; SHOWN_V = Object.create(null); SHOWN_Q = Object.create(null); more = false; }
    BUSY = true; SUG_NOQ = !SAY; SUG_MORE = !!more; SUG_START = Date.now(); SUG_RESTARTS = 0; render();
    sendSuggest();
  }
  /* بنبعت الطلب، وبعدها بنسأل العامل الخلفي «إنت شغّال؟» كل ٦ ثواني.
     لو مردّش خالص يبقى المتصفح قتله (بيحصل على الآيفون لما التطبيق يروح للخلفية)،
     فبنعيد إنشاءه ونبعت نفس الطلب تاني لوحده — بدل ما الزر يفضل يلف بلا نهاية. */
  function sendSuggest() {
    var txt = (ST.text || '').trim();
    /* الاقتراح بقى من محرك التخطيط نفسه (نفس اللي بيشتغل في المعاينة):
       آيات مع أقوالها و«راجعها» على اللي دليله أقل. */
    SUG_WAIT = true;
    try { W.postMessage({ cmd: 'plan', text: txt, verses: 6, sayings: 3 }); }
    catch (e) { BUSY = false; ERR = 'حصل خطأ في الإرسال للعامل الخلفي: ' + ((e && e.message) || e) + '. جرّب تاني.'; render(); return; }
    watchWorker();
  }
  function watchWorker() {
    clearTimeout(askSuggest._t);
    askSuggest._t = setTimeout(function () {
      if (!BUSY) return;
      if (Date.now() - SUG_START > 180000) {
        BUSY = false; SUG = null;
        ERR = 'الاقتراح خد أكتر من ٣ دقايق من غير نتيجة. جرّب تاني، ولو تكرر ابعتلي كده.';
        render(); return;
      }
      PONG = false;
      try { W.postMessage({ cmd: 'ping' }); } catch (e) { }
      askSuggest._t = setTimeout(function () {
        if (!BUSY) return;
        if (PONG) { watchWorker(); return; }   /* عايش بس مشغول — نستنى ونعيد السؤال */
        SUG_RESTARTS++;
        if (SUG_RESTARTS > 2) {
          BUSY = false; SUG = null;
          ERR = 'المتصفح وقف العامل الخلفي أكتر من مرة ومش راضي يرجع. اقفل التطبيق وافتحه تاني.';
          render(); return;
        }
        restart(true);   /* نعيد إنشاء العامل ونكرّر نفس الطلب */
      }, 4000);
    }, 6000);
  }

  var DEMO = 'المحبة هي الوصية العظمى التي أوصانا بها السيد المسيح. قال إن محبة الله من كل القلب ومحبة القريب كالنفس هي أعظم وصية في الناموس. والمحبة ليست شعوراً عابراً، بل بذل وعطاء وتأنٍّ ورفق. ومن لا يحب لم يعرف الله، لأن الله محبة. وبالمحبة يعرف العالم أننا تلاميذ المسيح، لأنها العلامة التي تميّز أولاده. فلتكن محبتنا بلا رياء، تخدم ولا تنتظر مقابل، وتغفر كما غفر لنا.';
  function demo() { ST = { orig: DEMO, text: DEMO, blocks: [], undo: [] }; save(LS_ART, ST); location.hash = '#/e'; }

  /* ===== شريط علوي يختفي مع النزول ===== */
  var lastY = 0;
  window.addEventListener('scroll', function () {
    var hd = document.querySelector('header.top'); if (!hd) return;
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (y <= 8) hd.classList.remove('hide');
    else if (y > lastY + 8 && y > 90) hd.classList.add('hide');
    else if (y < lastY - 8) hd.classList.remove('hide');
    lastY = y;
  }, { passive: true });

  window.addEventListener('hashchange', function () { RES = null; if (route() === 's') needFull(); render(); window.scrollTo(0, 0); });

  /* ===== شريط «فيه نسخة جديدة» ===== */
  /* الـSW بيستنى إذن المستخدم قبل ما ياخد مكان القديم، فمن غير الشريط ده
     التطبيق المثبّت على الموبايل يفضل على النسخة القديمة للأبد. */
  function showPill() {
    if (document.querySelector('.upd')) return;
    var d = document.createElement('button');
    d.type = 'button'; d.className = 'upd';
    d.textContent = 'فيه نسخة جديدة — اضغط للتحديث';
    d.onclick = function () {
      d.textContent = 'بحدّث…';
      try {
        navigator.serviceWorker.getRegistration().then(function (r) {
          if (r && r.waiting) r.waiting.postMessage('skip'); else location.reload();
        }, function () { location.reload(); });
      } catch (e) { location.reload(); }
      setTimeout(function () { location.reload(); }, 5000);
    };
    document.body.appendChild(d);
  }
  function watchUpdate() {
    if (!('serviceWorker' in navigator)) return;
    try {
      navigator.serviceWorker.getRegistration().then(function (reg) {
        if (!reg) return;
        var check = function () { if (reg.waiting) showPill(); };
        check();
        reg.addEventListener('updatefound', function () {
          var w = reg.installing;
          if (w) w.addEventListener('statechange', check);
        });
        if (navigator.serviceWorker.addEventListener) navigator.serviceWorker.addEventListener('controllerchange', function () { location.reload(); });
      }, function () { });
    } catch (e) { }
  }

  /* ===== شبكة أمان: أي استثناء يظهر كرسالة، مش شاشة سودا ===== */
  function fatal(msg) {
    try {
      if (!document.getElementById('fatal')) {
        var d = document.createElement('div');
        d.id = 'fatal'; d.className = 'card fatal';
        try { console.error('[tansiq]', msg); } catch (e3) { }
        d.innerHTML = '<h2><span class="dot"></span>حصل خطأ</h2><p class="hint">حصل خطأ غير متوقع في التطبيق.</p>' +
          '<p class="hint">كلامك محفوظ. اضغط «حاول تاني».</p>' +
          '<div class="row"><button class="btn" data-a="hard-retry">حاول تاني</button></div>';
        document.body.appendChild(d);
      }
    } catch (e) { }
  }
  window.addEventListener('error', function (e) { fatal((e && e.message) || 'خطأ'); });
  window.addEventListener('unhandledrejection', function (e) { fatal((e && e.reason && (e.reason.message || e.reason)) || 'خطأ'); });

  /* ===== تخزين ملفات البحث للأوفلاين ===== */
  /* الـservice worker بيخزّن ملفات البحث (نص الكتاب والأقوال) في الخلفية أول ما يتفتح
     التطبيق وفيه نت. من غير كده كاش البيانات بيبدأ فاضي مع كل بناء جديد، والبحث
     أوفلاين بيرجع صفر نتيجة لحد ما حد يفتح صفحة البحث وهو متصل. */
  function askWarmData() {
    try {
      if (!('serviceWorker' in navigator)) return;
      if (navigator.onLine === false) return;
      navigator.serviceWorker.ready.then(function (reg) {
        var w = reg.active || navigator.serviceWorker.controller;
        if (w) w.postMessage({ type: 'warmdata' });
      }).catch(function () { });
    } catch (e) { }
  }
  window.addEventListener('online', askWarmData);

  /* ===== البداية ===== */
  applyLook(); render(); startWorker(); watchUpdate();
  if (PLANDEMO && !(ST.text || '').trim()) {
    ST = { orig: DEMO, text: DEMO, blocks: [], undo: [] }; save(LS_ART, ST);
    setTimeout(function () { askPlan(); }, 120);
  }
  if (route() === '' && (ST.text || '').trim()) { /* كمّل من حيث وقفت */ }
})();
