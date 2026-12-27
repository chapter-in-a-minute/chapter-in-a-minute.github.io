/* ===== فصل الأسئلة داخل «كتاب الدين» =====
   الأسئلة متجمّعة بالفصل، وكل سؤال في صفحة مستقلة بنفس إخراج الدروس:
   السؤال + الاختيارات + «اعرض الإجابة» + الشرح المسموع. */
(function(){
  'use strict';
  var H = window.TD3HOST;
  if(!H) return;
  var esc = H.esc, norm = H.norm;
  var QD = window.QA3 || {source:[], questions:[]};
  var RAW = (QD.questions||[]).slice();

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

  /* ---------- مطابقة السؤال بفصل الكتاب ---------- */
  var BOOKL = [];
  (H.UNITS||[]).forEach(function(u){
    (u.lessons||[]).forEach(function(l){
      BOOKL.push({key:'u'+u.n+'l'+l.n, u:u.n, l:l.n, nt:norm(l.title), nu:norm(u.title), title:l.title, utitle:u.title});
    });
  });
  function matchLesson(ql, qu){
    var nq = norm(ql), nu = norm(qu), best = null, bestScore = 0;
    if(!nq || nq === 'غير محدد') return null;
    BOOKL.forEach(function(b){
      var sc = 0;
      if(b.nt === nq) sc = 4;
      else if(b.nt.indexOf(nq) >= 0 || nq.indexOf(b.nt) >= 0) sc = 3;
      if(sc && nu && (b.nu === nu || b.nu.indexOf(nu) >= 0 || nu.indexOf(b.nu) >= 0)) sc += 2;
      if(sc > bestScore){ bestScore = sc; best = b; }
    });
    return bestScore >= 3 ? best : null;
  }

  /* ---------- المجموعات: فصل الكتاب ← أسئلته، ومجموعة أخيرة لغير المحدد ---------- */
  var BYKEY = {}, OTHER = [];
  LIST.forEach(function(x){
    var hit = matchLesson(x.lesson, x.unit);
    x.gkey = hit ? hit.key : 'gen';
    if(hit){ (BYKEY[hit.key] = BYKEY[hit.key] || []).push(x); } else { OTHER.push(x); }
  });
  var GROUPS = BOOKL.map(function(b){
    return {key:b.key, u:b.u, l:b.l, title:b.title, utitle:b.utitle, items:(BYKEY[b.key]||[]).slice()};
  }).filter(function(g){ return g.items.length; });
  if(OTHER.length){
    GROUPS.push({key:'gen', u:0, l:0, title:'أسئلة عامة', utitle:'', items:OTHER.slice()});
  }
  var QPAGES = [];
  GROUPS.forEach(function(g){
    g.items.forEach(function(x, k){ x.g = g; x.pos = k; QPAGES.push(x); x.qidx = QPAGES.length - 1; });
  });
  function groupOf(key){ for(var i=0;i<GROUPS.length;i++) if(GROUPS[i].key===key) return GROUPS[i]; return null; }

  var NQ = LIST.length;
  var NA = LIST.filter(function(x){ return x.hasA; }).length;
  var NREV = LIST.filter(function(x){ return x.rev || !x.hasA || x.inc; }).length;

  /* ---------- أدوات ---------- */
  var AYAH_REF = /\([^()]{1,42}?[\u0660-\u0669\d]{1,3}\s*:\s*[\u0660-\u0669\d]{1,3}[^()]{0,12}\)/g;
  var AYAH_Q = /«([^«»]{2,4000})([«»])/g;
  var REF_TEST = /\([^()]{1,42}?[\u0660-\u0669\d]{1,3}\s*:\s*[\u0660-\u0669\d]{1,3}[^()]{0,12}\)/;
  function ayahHTML(s){
    s = String(s).replace(AYAH_REF, '<span class="ayahref">$&</span>');
    s = s.replace(AYAH_Q, function(m, inner, close, off, full){
      var after = full.slice(off + m.length, off + m.length + 70);
      var before = full.slice(Math.max(0, off - 70), off);
      var isV = REF_TEST.test(after) || REF_TEST.test(before) || (H.isVerse && H.isVerse(inner));
      return isV ? '<span class="ayah">«' + inner + close + '</span>' : m;
    });
    return s;
  }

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
    if(x.dup) o += '<span class="qflag dup">متكرر</span>';
    if(x.rev) o += '<span class="qflag rev">تحتاج مراجعة</span>';
    return o;
  }
  function qText(x){
    var t = ayahHTML(esc(x.q));
    if(!x.mem) return t;
    var parts = String(x.q).split(/\.{3,}/);
    if(parts.length < 2) return t;
    var words = String(x.a||'').split('/').map(function(w){ return w.trim(); }).filter(Boolean);
    var out = ayahHTML(esc(parts[0]));
    for(var i=1;i<parts.length;i++){
      var w = words[i-1];
      out += '<span class="blank'+(w?' filled':'')+'">' + (w ? esc(w) : '..........') + '</span>' + ayahHTML(esc(parts[i]));
    }
    return out;
  }
  function qHref(x){
    var g = x.g;
    return '#/q/s/' + (g.key==='gen' ? '0/0' : g.u + '/' + g.l) + '/' + x.i;
  }
  function qItem(x){
    return '<a class="scard qrow" href="'+qHref(x)+'">'
      + '<span class="snum">'+esc(String(x.n))+'</span>'
      + '<span class="stx"><span class="qrow-t">'+esc(x.q)+'</span>'
      + '<span class="smeta">'+flags(x)+'</span></span></a>';
  }
  function groupHref(g){ return '#/q/l/' + (g.key==='gen' ? '0/0' : g.u + '/' + g.l); }

  /* ---------- كارت الرئيسية / زرار الفصل ---------- */
  function homeCard(){
    return '<a class="pcard" href="#/q"><span class="medal sm">؟</span>'
      + '<span class="ptx"><span class="ptitle">الأسئلة</span>'
      + '<span class="pmeta">'+NQ+' سؤال · '+NA+' بإجابة</span></span></a>';
  }
  function lessonBtn(u, l){
    var arr = BYKEY['u'+u+'l'+l] || [];
    if(!arr.length) return '';
    return '<a class="ytbtn qbtn" href="#/q/l/'+u+'/'+l+'">'
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v13H4z" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8 9.5h8M8 13h5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
      + '<span class="lb">أسئلة الفصل<small>'+arr.length+' سؤال</small></span></a>';
  }

  /* ---------- صفحة فصل الأسئلة (البوابة) ---------- */
  var F = {q:''};
  function renderBank(){
    H.renderBar({kicker:'فصل الأسئلة', title:'الأسئلة'});
    var h = '<div class="reader">';
    h += '<h1 class="sechead">الأسئلة</h1><div class="rule"></div>';
    h += '<div class="qstats">'
      +  '<span class="qstat"><b>'+NQ+'</b> سؤال</span>'
      +  '<span class="qstat"><b>'+NA+'</b> بإجابة</span>'
      +  '<span class="qstat"><b>'+NREV+'</b> تحتاج مراجعة</span>'
      +  '</div>';
    h += '<div class="qfilter">'
      +  '<input id="qsearch" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث في الأسئلة…" aria-label="ابحث في الأسئلة" value="'+esc(F.q)+'">'
      + '</div>';
    h += '<div id="qlist"></div>';
    h += '</div>';
    H.main.innerHTML = h;
    H.renderFoot();
    var inp = document.getElementById('qsearch');
    inp.addEventListener('input', function(){ F.q = inp.value; drawList(); });
    drawList();
    H.measureBar();
  }

  function drawList(){
    var box = document.getElementById('qlist');
    if(!box) return;
    var nq = norm(F.q);
    var h = '';
    if(!nq){
      h += '<div class="h2line"><h2>الأسئلة بالفصل</h2><span>'+GROUPS.length+' مجموعة</span></div>';
      h += '<div class="slist">';
      GROUPS.forEach(function(g){
        h += '<a class="scard" href="'+groupHref(g)+'">'
          + '<span class="snum">'+g.items.length+'</span>'
          + '<span class="stx"><span class="stitle">'+esc(g.title)+'</span>'
          + '<span class="smeta">'+esc(g.utitle || 'من غير فصل محدد')+'</span></span></a>';
      });
      h += '</div>';
      box.innerHTML = h;
      return;
    }
    var hits = LIST.filter(function(x){
      return norm(x.q + ' ' + x.choices.join(' ') + ' ' + x.a + ' ' + x.lesson + ' ' + x.unit).indexOf(nq) >= 0;
    });
    if(!hits.length){ box.innerHTML = '<div class="empty">مفيش أسئلة مطابقة. جرّب كلمة أقصر.</div>'; return; }
    h += '<div class="h2line"><h2>النتيجة</h2><span>'+hits.length+' سؤال</span></div>';
    h += '<div class="slist">';
    hits.slice(0,80).forEach(function(x){ h += qItem(x); });
    h += '</div>';
    box.innerHTML = h;
  }

  /* ---------- صفحة أسئلة فصل ---------- */
  function renderGroup(u, l){
    var g = groupOf(u==='0' ? 'gen' : 'u'+u+'l'+l);
    if(!g){ renderBank(); return; }
    H.renderBar({kicker:(g.utitle ? 'الوحدة '+g.u+' · '+g.utitle : 'فصل الأسئلة'), title:g.title});
    var h = '<div class="reader">';
    h += '<p class="crumb">'+(g.utitle ? '<a href="#/c/'+g.u+'/'+g.l+'">'+esc(g.utitle)+'</a> · ' : '')+'الأسئلة</p>';
    h += '<h1 class="sechead">'+esc(g.title)+'</h1><div class="rule"></div>';
    h += '<p class="idxsum">'+g.items.length+' سؤالًا</p>';
    h += '<div class="slist">';
    g.items.forEach(function(x){ h += qItem(x); });
    h += '</div>';
    h += '<div class="pnav">';
    var gi = GROUPS.indexOf(g);
    if(gi > 0) h += '<a class="pbtn" href="'+groupHref(GROUPS[gi-1])+'">‹ المجموعة السابقة<span>'+esc(GROUPS[gi-1].title)+'</span></a>';
    if(gi < GROUPS.length-1) h += '<a class="pbtn" href="'+groupHref(GROUPS[gi+1])+'">المجموعة التالية ›<span>'+esc(GROUPS[gi+1].title)+'</span></a>';
    h += '</div>';
    h += '<a class="backchap" href="#/q">رجوع لفصل الأسئلة</a>';
    h += '</div>';
    H.main.innerHTML = h;
    H.renderFoot();
    H.measureBar();
  }

  /* ---------- صفحة سؤال ---------- */
  function renderQ(part){
    var seg = part.split('/');
    var u = seg[0], l = seg[1], idx = parseInt(seg[2],10);
    var x = null;
    for(var i=0;i<LIST.length;i++) if(LIST[i].i === idx) x = LIST[i];
    if(!x){ H.renderBar({kicker:'فصل الأسئلة', title:'الأسئلة'}); H.main.innerHTML = '<div class="empty">السؤال مش موجود.</div>'; H.renderFoot(); return; }
    var g = x.g;
    H.renderBar({kicker:(g.utitle ? 'الوحدة '+g.u+' · '+g.utitle : 'فصل الأسئلة'), title:'سؤال ' + x.n});

    var h = '<div class="reader">';
    h += '<p class="crumb"><a href="'+groupHref(g)+'">'+esc(g.title)+'</a> · السؤال '+(x.pos+1)+' من '+g.items.length+'</p>';
    h += '<h1 class="sechead">سؤال '+esc(String(x.n))+'</h1>';
    h += '<div class="rule"></div>';
    if(flags(x)) h += '<div class="qflags">'+flags(x)+'</div>';
    h += '<article class="el single">';
    h += '<div class="qtext">'+qText(x)+'</div>';
    if(x.choices.length){
      h += '<ul class="choices">';
      x.choices.forEach(function(c, i){
        h += '<li class="choice"><span class="ltr">'+esc(LETTERS[i]||String(i+1))+'</span><span>'+ayahHTML(esc(c))+'</span></li>';
      });
      h += '</ul>';
    }
    h += '</article>';
    h += '<div class="anszone" id="anszone">'+answerZone(x)+'</div>';

    var prev = QPAGES[x.qidx-1], next = QPAGES[x.qidx+1];
    h += '<div class="pnav">';
    if(prev) h += '<a class="pbtn" href="'+qHref(prev)+'">‹ السؤال السابق<span>سؤال '+esc(String(prev.n))+'</span></a>';
    if(next) h += '<a class="pbtn" href="'+qHref(next)+'">السؤال التالي ›<span>سؤال '+esc(String(next.n))+'</span></a>';
    h += '</div>';
    h += '<a class="backchap" href="'+groupHref(g)+'">رجوع لأسئلة '+esc(g.title)+'</a>';
    h += '</div>';
    H.main.innerHTML = h;
    H.renderFoot();
    bindAns(x);
    H.measureBar();
  }
  function bindAns(x){
    var rv = document.getElementById('revealBtn');
    if(rv) rv.addEventListener('click', function(){
      var z = document.getElementById('anszone');
      if(z){ z.innerHTML = answerZone(x, true); bindAns(x); }
    });
    var hd = document.getElementById('hideBtn');
    if(hd) hd.addEventListener('click', function(){
      var z = document.getElementById('anszone');
      if(z){ z.innerHTML = answerZone(x, false); bindAns(x); }
    });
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
    if((m = h.match(/^#\/q\/l\/(\d+)\/(\d+)$/))){ renderGroup(m[1], m[2]); return; }
    renderBank();
  }

  window.QA3UI = {homeCard:homeCard, lessonBtn:lessonBtn, route:route, counts:{n:NQ, a:NA, rev:NREV},
    groups:GROUPS.map(function(g){ return {key:g.key, u:g.u, l:g.l, title:g.title, utitle:g.utitle, n:g.items.length}; })};
  try{ H.render(); }catch(e){}
})();
