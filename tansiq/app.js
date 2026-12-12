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
  var BUSY = false, SUG = null, RES = null, Q = '', CUR = null;
  var SAY = false, SUG_NOQ = false, QERR = false;
  var KWRES = null, KWQ = '', KWNEED = false, KWTOT = 0, KWNM = false;            /* نتيجة صندوق «ابحث بكلمة» اللي جوّه كارت الاقتراحات */                       /* الأقوال وصلت؟ / اقتراح اتحسب قبلها */
  var FULL = false, FPROG = 0, FMSG = 'بجيب النص الكامل…', FERR = null, ERR = null;
  var PEND_SUG = false;   /* دُس على الاقتراح قبل ما النص يجهز — ننفّذه أول ما يجهز */
  var PONG = false, SUG_MORE = false, SUG_START = 0, SUG_RESTARTS = 0;  /* مراقب العامل الخلفي */
  var PRESSED = false;    /* دُس على «اقترح» — لازم يفضل فيه رد ظاهر، مش توست بيختفي */
  var NEEDTXT = false;    /* دُس والكلام أقل من فقرة */
  var AUTODEMO = /[?&]demo=1/.test(location.search), AUTODONE = false;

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
      else if (m.t === 'ready') { clearTimeout(startWorker._t); READY = true; ERR = null; BOOKS = m.books || []; window.__tansiq = { ready: true }; render(); setTimeout(askWarmData, 25000); if (route() === 's') needFull(); if (PEND_SUG) { PEND_SUG = false; setTimeout(askSuggest, 80); } if (BUSY && PRESSED) { setTimeout(sendSuggest, 120); } if (AUTODEMO && !AUTODONE) { AUTODONE = true; demo(); setTimeout(askSuggest, 120); } }
      else if (m.t === 'pong') { PONG = true; }
      else if (m.t === 'notready') { BUSY = false; PEND_SUG = true; render(); }
      else if (m.t === 'sayings') { SAY = true; clearTimeout(askWarmData._t); askWarmData._t = setTimeout(askWarmData, 3000); if (SUG && SUG_NOQ) { SUG_NOQ = false; askSuggest(); } else render(); }
      else if (m.t === 'qprogress') { QERR = false; var qe = document.getElementById('qmsg'); if (qe) qe.textContent = 'بجيب أقوال الآباء… ' + Math.round((m.p || 0) * 100) + '٪'; }
      else if (m.t === 'qerr') { QERR = true; if (route() === 'e') render(); }
      else if (m.t === 'fprogress') { FPROG = m.p || 0; FMSG = m.msg || FMSG; if (route() === 's') render(); }
      else if (m.t === 'full') { FULL = true; FERR = null; if (KWQ.trim().length >= 2 && KWNEED) doKw(); else if (route() === 's') render(); }
      else if (m.t === 'fullerr') { FERR = m.msg || 'حصل خطأ'; if (route() === 's') render(); }
      else if (m.t === 'needfull') { needFull(); }
      else if (m.t === 'suggest') { clearTimeout(askSuggest._t); BUSY = false; SUG = m.data; POS = Object.create(null); SUG.hidden = {}; CUR = m.q;
        (SUG.verses || []).forEach(function (v) { SHOWN_V[v.b + '.' + v.c + '.' + v.v] = 1; });
        (SUG.sayings || []).forEach(function (q) { if (q.qi != null) SHOWN_Q[q.qi] = 1; }); if (window.__tansiq) window.__tansiq.sug = (m.data.verses || []).length; render(); scrollToSug(); }
      else if (m.t === 'search') { RES = m.data; render(); }
      else if (m.t === 'kw') {
        KWQ = m.q || '';
        if (m.need) { KWNEED = true; KWRES = null; needFull(); }
        else { KWNEED = false; KWRES = m.data || []; KWTOT = m.total || KWRES.length; KWNM = !!m.named; }
        render();
      }
      else if (m.t === 'error') { BUSY = false; READY = false; ERR = m.msg || 'حصل خطأ في تحميل النص'; PROG = 0; toast('تعذّر تحميل النص'); render(); }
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
      '<a class="back" href="/" aria-label="رجوع" title="رجوع">\u2039</a>' +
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
    var h = header('تنسيق', 'آيات بنص فان دايك وأقوال آبائية لمقالك');
    h += '<div class="card">' +
      '<h2><span class="dot"></span>الصق مقالك هنا</h2>' +
      '<textarea id="art" placeholder="اكتب أو الصق المقال…" spellcheck="false">' + esc(ST.text) + '</textarea>' +
      '<p class="hint">كلامك بيفضل زي ما هو حرف بحرف. التطبيق بيضيف سطور الآيات والأقوال <b>في سطر لوحدها</b>، وما بيلمسش سطر من سطورك.</p>' +
      '<div class="row">' + (ERR ? '<button class="btn" data-a="retry">حاول تاني</button>'
        : '<button class="btn' + (READY ? '' : ' busy') + '" data-a="go-sug">' + (READY ? 'اقترح آيات وأقوال' : (PROG > 0.02 ? 'بيحمّل… ' + Math.round(PROG * 100) + '٪' : 'بيجهّز…')) + '</button>') +
      '<button class="btn ghost" data-a="go-search">بحث في الكتاب المقدس</button></div>' +
      (has ? '<div class="row"><button class="btn ghost" data-a="go-edit">افتح المقال المحفوظ</button><button class="btn ghost" data-a="reset">ابدأ مقال جديد</button></div>' : '') +
      (READY ? '' : (ERR ? errCard('تجهيز النص', ERR, 'retry')
        : '<div class="bar"><i style="width:' + Math.round(PROG * 100) + '%"></i></div><p class="hint" id="loadmsg">' + esc(LOADMSG) + ' — مرة واحدة بس، وبعد كده التطبيق يشتغل أوفلاين.</p>')) +
      '</div>';
    h += '<div class="card"><h2><span class="dot"></span>إزاي بيشتغل</h2>' +
      '<p class="hint">1) تلزق المقال. 2) تدوس «اقترح آيات وأقوال» فيطلعلك ٤ آيات، ومعاها قول آبائي على كل آية. 3) تدوس «أضف» فينزل السطر جوه المقال في مكانه، بعلامة واضحة تفرّقه عن كلامك.</p>' +
      '<p class="hint">النص اللي بيطلع جاهز للّزق في تطبيق <b>صياغة</b>: كل آية بين «» في سطر لوحدها، وكل قول آبائي في سطر لوحده — فيتلوّنوا هناك على طول.</p>' +
      '<p class="hint">الأقوال من مكتبة أقوال الآباء (مأخوذة من تفسير القمص تادرس يعقوب ملطي)، وكل قول باسم الأب ومرجعه.</p>' +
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
        : '<button class="btn' + ((BUSY || !READY) ? ' busy' : '') + '" data-a="sug">' + (BUSY ? 'بجهّز الاقتراحات…' : (READY ? 'اقترح آيات وأقوال' : (PROG > 0.02 ? 'بيحمّل… ' + Math.round(PROG * 100) + '٪' : 'بيجهّز…'))) + '</button>') +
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
        '<p class="hint">الاقتراح بيشتغل على كلامك: الصق فقرة على الأقل (جملتين تلاتة) وبعد كده دوس «اقترح آيات وأقوال».</p></div>';
    }
    if (!SUG) return '';
    var h = '<div class="card"><h2><span class="dot"></span>آيات مقترحة على كلامك (' + esc(String((SUG.verses || []).length)) + ')</h2>';
    if (SUG.via === 'words') h += '<p class="hint">مفيش موضوع من مواضيع التطبيق واضح في كلامك، فالآيات دي اللي نصها فيه كلمات من مقالك — راجعها قبل ما تضيفها.</p>';
    if (!SAY && QERR) h += '<p class="hint" id="qmsg">أقوال الآباء ما وصلتش. <button class="btn ghost small" data-a="retry-q">حاول تاني</button></p>';
    else if (!SAY) h += '<p class="hint" id="qmsg">بجيب أقوال الآباء…</p>';
    if (SUG.topics && SUG.topics.length) {
      var names = { love: 'المحبة', repent: 'التوبة', faith: 'الإيمان', hope: 'الرجاء', pray: 'الصلاة', humility: 'الاتضاع', service: 'الخدمة', peace: 'السلام', trial: 'الضيق', thanks: 'الشكر', joy: 'الفرح', patience: 'الصبر', salvation: 'الخلاص', sin: 'الخطية', heal: 'الشفاء', shepherd: 'الراعي', light: 'النور', mary: 'العذراء', cross: 'الصليب', resurrect: 'القيامة', grace: 'النعمة', giving: 'العطاء', feargod: 'مخافة الله', word: 'الكلمة', church: 'الكنيسة', family: 'الأسرة', death: 'الرحيل', nativity: 'الميلاد', youth: 'الشباب' };
      h += '<div class="chips">' + SUG.topics.map(function (x) { return '<span class="chip">' + esc(x.name || names[x.id] || x.id) + '</span>'; }).join('') + '</div>';
    }
    if (!SUG.verses.length) {
      /* التطبيق بيقول السبب بنفسه بدل ما يسيب شاشة فاضية */
      var why = SUG.reason === 'no-words'
        ? 'مفيش كلام كفاية في المقال — اكتب جملتين تلاتة على الأقل وأنا أقترح.'
        : (SUG.reason === 'topic-no-verses'
          ? 'لقيت الموضوع في كلامك، بس مفيش آيات مكتوبة عليه في التطبيق.'
          : 'مفيش آية نصها فيه كلماتك. اكتب كلمة وأنا أجيب من الكتاب.');
      h += '<p class="hint">' + esc(why) + '</p>' +
        kwBox(true) + '</div>';
      return h;
    }
    function whereRow(kind, i, text) {
      var ps = paras(), pi = posOf(kind, i, text), atEnd = pi < 0 || !ps[pi];
      var who = kind === 'q' ? 'الأقوال التلاتة هتتحط مع بعض بعد الفقرة' : 'هيتحط بعد الفقرة';
      var label = !atEnd
        ? who + ' <b>' + (pi + 1) + '</b> من ' + ps.length + ': «' + esc(paraFull(ps[pi])) + '»'
        : (kind === 'q' ? 'الأقوال التلاتة هتتحط مع بعض في آخر المقال' : 'هيتحط في آخر المقال');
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
        (added ? '<div class="where done"><span class="wl">✓ ' + esc((ST.note && ST.note.key === lineOf('v', i)) ? ST.note.txt : 'مضافة في المقال') + '</span></div>' : whereRow('v', i, v.text)) +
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
    if (!SUG.sayings || !SUG.sayings.length) h += '<p class="hint">مفيش أقوال آبائية متاحة على آيات الموضوع ده.</p>';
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
    else if (r === 's') h = viewSearch();
    else if (r === 'set') h = viewSet();
    else h = viewHome();
    $app.innerHTML = '<div class="wrap">' + h + '</div>' +
      '<footer class="credit"><p>تم تصميم وتطوير هذا التطبيق تحت إشراف <span style="color:var(--acc)">القس تاوضروس ربيع ويصا</span> وهدفه مساعدة الكاهن والخادم في خدمتهم<br>نص الكتاب المقدس: ترجمة فان دايك · الأقوال: مكتبة أقوال الآباء من تفسير القمص تادرس يعقوب ملطي</p></footer>';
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
    var ex = SUG_MORE ? { v: SHOWN_V, q: SHOWN_Q } : null;
    try { W.postMessage({ cmd: 'suggest', text: txt, n: 10, more: SUG_MORE, exclude: ex, seed: Math.random() }); }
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
  if (route() === '' && (ST.text || '').trim()) { /* كمّل من حيث وقفت */ }
})();
