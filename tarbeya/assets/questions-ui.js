/* ===== قسم الأسئلة داخل تطبيق التربية الدينية =====
   بنك أسئلة الفيديوهين: بحث، فلتر بالوحدة/الدرس، «تحتاج مراجعة»، عرض السؤال
   والاختيارات، «اعرض الإجابة»، «اسمع الشرح»، المحفوظات بالفراغات، صح/خطأ. */
(function(){
  'use strict';
  var H = window.TD3HOST;
  if(!H) return;
  var esc = H.esc, norm = H.norm;
  /* الأعداد في قسم الأسئلة إنجليزي — زي باقي التطبيق (الشواهد بس هي العربي-هندي) */
  function num(v){ return String(v==null?'':v); }
  var QD = window.QA3 || {source:[], questions:[]};
  var RAW = (QD.questions||[]).slice();
  var SRC = (QD.source||[]);

  /* ---------- تجهيز ---------- */
  var LETTERS = ['أ','ب','ج','د','هـ','و'];
  var LIST = RAW.map(function(r, i){
    var a = String(r.a==null?'':r.a).trim();
    var hasA = (r.a_state ? r.a_state === 'present' : !!a) && a !== '' && a !== '؟';
    var tf = !!r.tf || r.kind === 'tf';
    var mem = r.kind === 'mem';
    var inc = !tf && (r.choices_state ? r.choices_state === 'incomplete' : ((r.choices||[]).length < 2));
    return {
      i:i, n:r.n, q:String(r.q||''), choices:(r.choices||[]).slice(), a:a,
      hasA:hasA, tf:tf, mem:mem, inc:inc, dup:!!r.dup, rev:!!r.needs_review,
      unit:String(r.unit||''), lesson:String(r.lesson||''),
      video:r.video||'', t:parseInt(r.t,10)||0
    };
  });

  /* مفتاح الدرس في الكتاب: u{n}l{n} — المطابقة باسم الدرس */
  var BYKEY = {};   /* 'u1l2' -> [questions] */
  var BOOKL = [];   /* [{key, nt, nu}] عناوين دروس الكتاب */
  (H.UNITS||[]).forEach(function(u){
    (u.lessons||[]).forEach(function(l){
      BOOKL.push({key:'u'+u.n+'l'+l.n, nt:norm(l.title), nu:norm(u.title), title:l.title});
    });
  });
  /* مطابقة اسم درس السؤال بعنوان درس في الكتاب: تطابق تام، وبعدها احتواء الاسم */
  function matchLesson(ql, qu){
    var nq = norm(ql), nu = norm(qu), best = null, bestScore = 0;
    if(!nq) return null;
    BOOKL.forEach(function(b){
      var sc = 0;
      if(b.nt === nq) sc = 4;
      else if(b.nt.indexOf(nq) >= 0 || nq.indexOf(b.nt) >= 0) sc = 3;
      if(sc && nu && (b.nu === nu || b.nu.indexOf(nu) >= 0 || nu.indexOf(b.nu) >= 0)) sc += 2;
      if(sc > bestScore){ bestScore = sc; best = b; }
    });
    return bestScore >= 3 ? best : null;
  }
  var OTHER = [];   /* أسئلة من غير درس مطابق */
  LIST.forEach(function(x){
    var hit = matchLesson(x.lesson, x.unit);
    x.lkey = hit ? hit.key : '';
    if(hit){ (BYKEY[hit.key] = BYKEY[hit.key] || []).push(x); } else { OTHER.push(x); }
  });
  function lessonQs(u, l){ return BYKEY['u'+u+'l'+l] || []; }

  var NQ = LIST.length;
  var NA = LIST.filter(function(x){ return x.hasA; }).length;
  var NREV = LIST.filter(function(x){ return x.rev || !x.hasA || x.inc || x.dup; }).length;

  /* ---------- أدوات ---------- */
  function srcIdx(v){ for(var i=0;i<SRC.length;i++) if(SRC[i].video===v) return i; return -1; }
  function ytUrl(v, t){
    if(!v) return '';
    return 'https://www.youtube.com/watch?v=' + encodeURIComponent(v) + '&t=' + (parseInt(t,10)||0);
  }
  function flags(x){
    var o = '';
    if(!x.hasA) o += '<span class="qflag miss">الإجابة غير متاحة</span>';
    if(x.inc) o += '<span class="qflag miss">الاختيارات غير مكتملة</span>';
    if(x.tf) o += '<span class="qflag tf">صح / خطأ</span>';
    if(x.mem) o += '<span class="qflag mem">محفوظات</span>';
    if(x.dup) o += '<span class="qflag dup">متكرر بين الفيديوين</span>';
    if(x.rev) o += '<span class="qflag rev">تحتاج مراجعة</span>';
    return o;
  }
  function qText(x){
    var t = esc(x.q);
    if(!x.mem) return t;
    var parts = String(x.q).split(/\.{3,}/);
    if(parts.length < 2) return t;
    var words = String(x.a||'').split('/').map(function(w){ return w.trim(); }).filter(Boolean);
    var out = esc(parts[0]);
    for(var i=1;i<parts.length;i++){
      var w = words[i-1];
      out += '<span class="blank'+(w?' filled':'')+'">' + (w ? esc(w) : '..........') + '</span>' + esc(parts[i]);
    }
    return out;
  }
  function listItem(x, href){
    return '<a class="qitem" href="'+href+'">'
      + '<span class="qnum">'+esc(num(x.n))+'</span>'
      + '<span class="qbody"><span class="qt">'+esc(x.q)+'</span>'
      + '<span class="qmeta">'+esc(x.unit||'غير محدد')+(x.lesson?' · '+esc(x.lesson):'')+flags(x)+'</span></span>'
      + '</a>';
  }

  /* ---------- كارت الرئيسية ---------- */
  function homeCard(){
    return '<h2 class="sech">الأسئلة <span class="cnt">'+esc(num(NQ))+' سؤال</span></h2>'
      + '<a class="card qhome" href="#/q">'
      +   '<span class="badge qb">؟</span>'
      +   '<span class="tx"><span class="nm">الأسئلة</span>'
      +   '<span class="sd">'+esc(num(NQ))+' سؤال · '+esc(num(NA))+' بإجابة</span></span>'
      +   '<span class="arw">افتح بنك الأسئلة ‹</span>'
      + '</a>';
  }

  /* ---------- زرار الدرس ---------- */
  function lessonBtn(u, l){
    var arr = lessonQs(u, l);
    if(!arr.length) return '';
    return '<a class="ytbtn qbtn" href="#/q/l/'+u+'/'+l+'">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v13H4z" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8 9.5h8M8 13h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
      + '<span class="lb">أسئلة الدرس<small>'+esc(num(arr.length))+' سؤال</small></span></a>';
  }

  /* ---------- بنك الأسئلة ---------- */
  var F = {q:'', unit:'', lesson:'', rev:false};

  function renderBank(){
    H.renderBar({chip:'الأسئلة'});
    var h = '<section class="banner"><div class="btx">'
      + '<p class="kick">بنك الأسئلة</p><h1>الأسئلة</h1>'
      + '<p>'+esc(num(NQ))+' سؤال · '+esc(num(NA))+' بإجابة</p>'
      + '<div class="stats"><span class="stat"><b>'+esc(num(NQ))+'</b> سؤال</span>'
      + '<span class="stat"><b>'+esc(num(NA))+'</b> بإجابة</span>'
      + '<span class="stat"><b>'+esc(num(NREV))+'</b> تحتاج مراجعة</span></div>'
      + '</div><img class="bicon" src="icons/icon-192.png" alt="" width="78" height="78"></section>';

    h += '<div class="qfilter">'
      + '<input id="qsearch" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في الأسئلة…" aria-label="ابحث في الأسئلة" value="'+esc(F.q)+'">'
      + '<div class="qchips">'
      + '<button class="qchip'+(F.rev?' on':'')+'" id="qRev" type="button">تحتاج مراجعة ('+esc(num(NREV))+')</button>'
      + '<select id="qUnit" aria-label="فلتر بالوحدة"><option value="">كل الوحدات</option>'
      + (H.UNITS||[]).map(function(u){ return '<option value="'+u.n+'"'+(String(F.unit)===String(u.n)?' selected':'')+'>'+esc(u.title)+'</option>'; }).join('')
      + '</select>'
      + '<select id="qLesson" aria-label="فلتر بالدرس"><option value="">كل الدروس</option></select>'
      + '</div></div>';

    h += '<div id="qlist" class="qlist"></div>';
    H.main.innerHTML = h;
    H.renderFoot();

    var sel = document.getElementById('qUnit');
    var selL = document.getElementById('qLesson');
    function fillLessons(){
      var un = sel.value;
      var u = null;
      (H.UNITS||[]).forEach(function(x){ if(String(x.n)===String(un)) u = x; });
      var opts = '<option value="">كل الدروس</option>';
      if(u){ (u.lessons||[]).forEach(function(l){ opts += '<option value="u'+u.n+'l'+l.n+'"'+(F.lesson==='u'+u.n+'l'+l.n?' selected':'')+'>'+esc(l.title)+'</option>'; }); }
      selL.innerHTML = opts;
    }
    fillLessons();
    sel.addEventListener('change', function(){ F.unit = sel.value; F.lesson=''; fillLessons(); drawList(); });
    selL.addEventListener('change', function(){ F.lesson = selL.value; drawList(); });
    document.getElementById('qRev').addEventListener('click', function(){
      F.rev = !F.rev; this.classList.toggle('on', F.rev); drawList();
    });
    var inp = document.getElementById('qsearch');
    inp.addEventListener('input', function(){ F.q = inp.value; drawList(); });
    drawList();
    H.measureBar();
  }

  function match(x){
    if(F.rev && !(x.rev || !x.hasA || x.inc || x.dup)) return false;
    if(F.unit && !x.lkey) return false;
    if(F.unit && x.lkey.indexOf('u'+F.unit+'l') !== 0) return false;
    if(F.lesson && x.lkey !== F.lesson) return false;
    var nq = norm(F.q);
    if(nq){
      var hay = norm(x.q + ' ' + x.choices.join(' ') + ' ' + x.a + ' ' + x.lesson + ' ' + x.unit);
      if(hay.indexOf(nq) < 0) return false;
    }
    return true;
  }

  function drawList(){
    var box = document.getElementById('qlist');
    if(!box) return;
    var hits = LIST.filter(match);
    if(!hits.length){ box.innerHTML = '<div class="empty">مفيش أسئلة مطابقة. جرّب كلمة أقصر أو شيل الفلتر.</div>'; return; }
    var h = '<h2 class="sech">النتيجة <span class="cnt">'+esc(num(hits.length))+' سؤال</span></h2>';
    hits.forEach(function(x){
      h += listItem(x, '#/q/s/'+(x.lkey ? x.lkey.replace('u','').replace('l','/') : '0/0')+'/'+x.i);
    });
    box.innerHTML = h;
  }

  /* ---------- شاشة السؤال ---------- */
  function renderQ(part){
    var seg = part.split('/');   /* [u, l, idx] */
    var u = seg[0], l = seg[1], idx = parseInt(seg[2],10);
    var arr = (u==='0') ? OTHER : lessonQs(u, l);
    var pos = -1;
    for(var i=0;i<arr.length;i++) if(arr[i].i === idx) pos = i;
    var x = pos >= 0 ? arr[pos] : null;
    if(!x){ H.renderBar({chip:'الأسئلة'}); H.main.innerHTML = '<div class="empty">السؤال مش موجود.</div>'; H.renderFoot(); return; }

    H.renderBar({chip:(x.unit||'غير محدد')});
    var h = '<section class="qbanner"><div class="btx">'
      + '<p class="kick">'+esc(x.unit||'غير محدد')+(x.lesson?' · '+esc(x.lesson):'')+'</p>'
      + '<h1 class="qh1"><span class="qnum big">'+esc(num(x.n))+'</span> سؤال</h1>'
      + '<div class="qflags">'+flags(x)+'</div>'
      + '</div></section>';

    h += '<article class="el qcard-view"><div class="qtext">'+qText(x)+'</div>';
    if(x.choices.length){
      h += '<ul class="choices">';
      x.choices.forEach(function(c, i){
        h += '<li class="choice"><span class="ltr">'+esc(LETTERS[i]||num(i+1))+'</span><span>'+esc(c)+'</span></li>';
      });
      h += '</ul>';
    }
    h += '</article>';

    h += '<div class="anszone" id="anszone">'+answerZone(x)+'</div>';

    if(arr.length > 1){
      h += '<div class="pnav">';
      if(pos > 0){ var p = arr[pos-1]; h += '<a class="pbtn" href="#/q/s/'+(u==='0'?'0/0':u+'/'+l)+'/'+p.i+'">‹ السابق<span>سؤال '+esc(num(p.n))+'</span></a>'; }
      if(pos < arr.length-1){ var nx = arr[pos+1]; h += '<a class="pbtn" href="#/q/s/'+(u==='0'?'0/0':u+'/'+l)+'/'+nx.i+'">التالي ›<span>سؤال '+esc(num(nx.n))+'</span></a>'; }
      h += '</div>';
    }
    H.main.innerHTML = h;
    H.renderFoot();

    var rv = document.getElementById('revealBtn');
    if(rv) rv.addEventListener('click', function(){
      var z = document.getElementById('anszone');
      if(z){ z.innerHTML = answerZone(x, true); }
      var hd = document.getElementById('hideBtn');
      if(hd) hd.addEventListener('click', function(){ var zz = document.getElementById('anszone'); if(zz) zz.innerHTML = answerZone(x, false); });
    });
    var hd0 = document.getElementById('hideBtn');
    if(hd0) hd0.addEventListener('click', function(){ var zz = document.getElementById('anszone'); if(zz) zz.innerHTML = answerZone(x, false); });
    H.measureBar();
  }

  function answerZone(x, shown){
    var u = ytUrl(x.video, x.t);
    if(!x.hasA){
      return '<div class="ansbox missing">'
        + '<div class="ah">الإجابة غير متاحة</div>'
        + '<p class="at">السؤال ده مش معاه إجابة في المصدر — نص السؤال زي ما هو، ومحتاج مراجعة.</p>'
        + (u ? '<a class="ytbtn sm" href="'+esc(u)+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg><span class="lb">اسمع الشرح</span></a>' : '')
        + '</div>';
    }
    if(!shown){
      return '<button class="reveal" id="revealBtn" type="button">اعرض الإجابة</button>';
    }
    var body;
    if(x.mem){
      var ws = x.a.split('/').map(function(w){ return w.trim(); }).filter(Boolean);
      body = '<p class="at">الكلمات اللي في الفراغات: <b>'+ws.map(esc).join(' — ')+'</b></p>';
    } else {
      body = '<div class="letterans"><span class="la">'+esc(x.a)+'</span></div>';
    }
    return '<div class="ansbox"><div class="ah">الإجابة</div>' + body
      + '<div class="acts">'
      + (u ? '<a class="ytbtn sm" href="'+esc(u)+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg><span class="lb">اسمع الشرح</span></a>' : '')
      + '<button class="hide-ans" id="hideBtn" type="button">أخفِ الإجابة</button>'
      + '</div></div>';
  }

  /* ---------- الموجّه ---------- */
  function route(h){
    var m;
    if((m = h.match(/^#\/q\/s\/(.+)$/))){ renderQ(m[1]); return; }
    if((m = h.match(/^#\/q\/l\/(\d+)\/(\d+)$/))){
      var u = parseInt(m[1],10), l = parseInt(m[2],10);
      var arr = lessonQs(u, l);
      var title = '';
      (H.UNITS||[]).forEach(function(uu){ if(uu.n===u) (uu.lessons||[]).forEach(function(ll){ if(ll.n===l) title = ll.title; }); });
      H.renderBar({chip:'أسئلة الدرس'});
      var hh = '<section class="banner"><div class="btx"><p class="kick">أسئلة الدرس</p><h1>'+esc(title)+'</h1>'
        + '<p>'+esc(num(arr.length))+' سؤال</p></div><img class="bicon" src="icons/icon-192.png" alt="" width="78" height="78"></section>';
      hh += '<h2 class="sech">الأسئلة <span class="cnt">'+esc(num(arr.length))+'</span></h2><div class="qlist">';
      arr.forEach(function(x){ hh += listItem(x, '#/q/s/'+u+'/'+l+'/'+x.i); });
      hh += '</div>';
      if(!arr.length) hh = '<div class="empty">مفيش أسئلة لهذا الدرس.</div>';
      H.main.innerHTML = hh;
      H.renderFoot();
      H.measureBar();
      return;
    }
    renderBank();
  }

  window.QA3UI = {homeCard:homeCard, lessonBtn:lessonBtn, route:route, counts:{n:NQ, a:NA, rev:NREV}};
  /* app.js بيرسم قبل ما الملف ده يتحمّل — نعيد رسم الشاشة الحالية عشان كارت الأسئلة وزرار الدرس يظهروا */
  try{ H.render(); }catch(e){}
})();
