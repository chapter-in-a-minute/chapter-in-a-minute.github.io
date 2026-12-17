/* ===== كتاب الدين — التربية الدينية المسيحية · الصف الثالث الثانوي =====
   نفس محتوى تطبيق «التربية الدينية المسيحية»، بإخراج «الجزء الرابع» الفني.
   الفهرس هرمي: وحدة ← فصل ← درس (كل درس = عنصر في صفحة مستقلة). */
(function(){
  'use strict';

  var D = window.TD3 || {units:[]};
  var BOOK = D.book || {title:'كتاب الدين',grade:'',sub:''};
  var BUILD = (((document.querySelector('meta[name="app-build"]')||{}).content) || BOOK.build || 'kd');
  var root = document.documentElement;
  var main = document.getElementById('main');
  var bar  = document.getElementById('bar');
  var foot = document.getElementById('foot');
  var toTop = document.getElementById('toTop');

  var K_SET = 'kd.v1.settings', K_HIST = 'kd.v1.hist';
  var FLIP_VOLUME = 0.55;          /* نفس مستوى صوت التقليب في «تسبيح» */
  var FLIP_DURATION = 984;         /* نفس مدة الحركة/الصوت في «تسبيح» (ms) */
  try{ document.documentElement.style.setProperty('--fold', FLIP_DURATION + 'ms'); }catch(e){}
  var APPNAME = 'كتاب الدين';
  var INTRO = 'مقدمة الفصل';

  /* ---------- أدوات ---------- */
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function jget(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } }
  function jset(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }

  /* ---------- الشواهد جوه الدرس ---------- */
  var VV = window.TD3V || {};
  var XS = window.TD3X || {};
  var REFRX = /\(([^()]{2,60}?)\)/g;
  function refKey(s){ return String(s||'').replace(/\s+/g,' ').trim(); }
  /* الآية الحمرا = نص آية كتابية أو مرجعها. الاقتباس اللي مش آية يفضل بلون النص. */
  var AYAH_Q = /«([^«»]{2,4000})([«»])/g;
  var REF_NEAR = /\([^()]{1,42}?[\u0660-\u0669\d]{1,3}\s*:\s*[\u0660-\u0669\d]{1,3}[^()]{0,12}\)/;
  var VSET = null;
  function buildVSET(){
    VSET = [];
    var seen = {};
    function add(t){
      var n = norm(t);
      if(!n || n.length < 12) return;
      var k = n.slice(0, 36);
      if(seen[k]) return;
      seen[k] = 1; VSET.push(k);
    }
    try{ Object.keys(VV).forEach(function(k){ add(VV[k]); }); }catch(e){}
    try{
      UNITS.forEach(function(u){
        (u.lessons||[]).forEach(function(c){
          (c.verses||[]).forEach(function(v){ add(v.text || ''); });
        });
      });
    }catch(e){}
  }
  function isVerseText(t){
    if(!VSET) buildVSET();
    var n = norm(t);
    if(!n || n.length < 12) return false;
    var head = n.slice(0, 36);
    for(var i = 0; i < VSET.length; i++){
      if(VSET[i] === head || n.indexOf(VSET[i]) === 0 || VSET[i].indexOf(head) === 0) return true;
    }
    return false;
  }
  function isVerseQuote(inner, before, after){
    if(REF_NEAR.test(after) || REF_NEAR.test(before)) return true;
    return isVerseText(inner);
  }
  function ayahHTML(t){
    return String(t).replace(AYAH_Q, function(m, inner, close, off, full){
      var after = full.slice(off + m.length, off + m.length + 70);
      var before = full.slice(Math.max(0, off - 70), off);
      return isVerseQuote(inner, before, after) ? '<span class="ayah">«' + inner + close + '</span>' : m;
    });
  }
  function paraHTML(p){
    var toks = [], m, n = 0;
    var re = /\(([^()]{2,60}?)\)/g;
    while((m = re.exec(p))){
      var inner = m[1];
      if(!/[\u0660-\u0669]/.test(inner) || inner.indexOf(':') < 0) continue;
      var k = refKey(inner);
      if(!VV[k]) continue;
      toks.push({s:m.index, e:m.index + m[0].length, type:'ref', key:k, text:inner, i:n++});
    }
    var rq = new RegExp(AYAH_Q.source, 'g');
    while((m = rq.exec(p))){
      var s0 = m.index, e0 = m.index + m[0].length;
      var clash = false;
      for(var j = 0; j < toks.length; j++){ if(s0 < toks[j].e && e0 > toks[j].s){ clash = true; break; } }
      if(clash) continue;
      var after = p.slice(e0, e0 + 70), before = p.slice(Math.max(0, s0 - 70), s0);
      if(!isVerseQuote(m[1], before, after)) continue;
      toks.push({s:s0, e:e0, type:'quote'});
    }
    toks.sort(function(a, b){ return a.s - b.s; });
    var out = '', last = 0;
    toks.forEach(function(t){
      out += esc(p.slice(last, t.s));
      if(t.type === 'ref'){
        out += '<span class="vcit">(<button type="button" class="vref" data-r="' + esc(t.key) + '" data-i="' + t.i + '" aria-expanded="false" aria-label="آية ' + esc(t.key) + '">' + esc(t.text) + '</button>)</span>';
      } else {
        out += '<span class="ayah">' + esc(p.slice(t.s, t.e)) + '</span>';
      }
      last = t.e;
    });
    out += esc(p.slice(last));
    return out;
  }
  function verseCard(c){
    var s = '<div class="verse vgrp"><div class="vghead"><span class="vtag">من المطبوع</span><span class="vr">'+esc(c.t)+'</span></div>';
    for(var i=0;i<c.v.length;i++){
      s += '<div class="vi"><span class="vn">'+esc(c.v[i].n)+'</span><span class="vt">'+esc(c.v[i].x)+'</span></div>';
    }
    return s+'</div>';
  }
  function extrasHTML(key, ei, pi){
    var a = XS[key] || [], s = '';
    for(var i=0;i<a.length;i++) if(a[i].e===ei && a[i].p===pi) s += verseCard(a[i]);
    return s;
  }
  function looseHTML(key){
    var a = XS[key] || [], s = '';
    for(var i=0;i<a.length;i++) if(a[i].e===-1) s += verseCard(a[i]);
    return s;
  }
  function toggleRef(btn){
    var r = btn.getAttribute('data-r'), i = parseInt(btn.getAttribute('data-i')||'0',10);
    if(!btn._card){
      var box = btn.closest ? btn.closest('.vbox') : null;
      if(!box){
        var par = btn.closest('p');
        var nx = par && par.nextElementSibling;
        if(nx && nx.classList.contains('vbox')) box = nx;
      }
      if(!box || !VV[r]) return;
      var d = document.createElement('div');
      d.className = 'verse vcard';
      d.setAttribute('data-i', i);
      d.innerHTML = '<div class="vt">'+esc(VV[r])+'</div><span class="vr">'+esc(r)+'</span>';
      d.addEventListener('click', function(ev){ ev.stopPropagation(); });
      btn._card = d;
      var placed = false;
      for(var n = box.firstChild; n; n = n.nextSibling){
        if(n.nodeType===1 && n.classList.contains('vcard') && (parseInt(n.getAttribute('data-i'),10)||0) > i){ box.insertBefore(d,n); placed = true; break; }
      }
      if(!placed) box.appendChild(d);
      btn.setAttribute('aria-expanded','true'); btn.classList.add('on');
      return;
    }
    var open = btn.getAttribute('aria-expanded') === 'true';
    btn._card.style.display = open ? 'none' : '';
    btn.setAttribute('aria-expanded', open ? 'false' : 'true');
    btn.classList.toggle('on', !open);
  }

  /* ---------- الفهرس الهرمي ---------- */
  var UNITS = D.units || [];
  var CHAPTERS = [];      /* كل الفصول بالترتيب: {u, c, key, idx} */
  var LESSONS = [];       /* كل الدروس بالترتيب: {u, c, e, ei, key, title, idx} */
  UNITS.forEach(function(u){
    (u.lessons||[]).forEach(function(c){
      var ch = {u:u, c:c, key:'u'+u.n+'l'+c.n, idx:CHAPTERS.length, lessons:[]};
      CHAPTERS.push(ch);
      (c.elements||[]).forEach(function(e, i){
        var ls = {u:u, c:c, e:e, ei:i, key:ch.key, idx:LESSONS.length,
                  title:(e.h && e.h.trim()) ? e.h : INTRO, ch:ch};
        ch.lessons.push(ls);
        LESSONS.push(ls);
      });
    });
  });
  function unitOf(n){ for(var i=0;i<UNITS.length;i++) if(UNITS[i].n===n) return UNITS[i]; return null; }
  function chapterOf(un, cn){
    var u = unitOf(un); if(!u) return null;
    var ls = u.lessons||[];
    for(var i=0;i<ls.length;i++) if(ls[i].n===cn){
      for(var j=0;j<CHAPTERS.length;j++) if(CHAPTERS[j].u===u && CHAPTERS[j].c===ls[i]) return CHAPTERS[j];
    }
    return null;
  }
  function lessonOf(un, cn, kn){
    var ch = chapterOf(un, cn); if(!ch) return null;
    for(var i=0;i<ch.lessons.length;i++) if(ch.lessons[i].ei === kn) return ch.lessons[i];
    return null;
  }
  var TOTAL_EL = LESSONS.length;
  var TOTAL_V  = CHAPTERS.reduce(function(a,x){ return a + ((x.c.verses||[]).length); },0);
  var TOTAL_VID= CHAPTERS.filter(function(x){ return x.c.video && x.c.video.id; }).length;
  function totalQ(){ return (window.QA3UI && window.QA3UI.counts) ? window.QA3UI.counts.n : 0; }
  function lessonTitle(ls){ return (ls.e.h && ls.e.h.trim()) ? ls.e.h : INTRO; }

  /* فهرس البحث: كل درس على حدة */
  var IDX = LESSONS.map(function(ls){
    var parts = [lessonTitle(ls), ls.c.title];
    (ls.e.p||[]).forEach(function(p){ parts.push(p); });
    return {ls:ls, hay: norm(parts.join(' ')), raw: parts};
  });

  var AR = {'0':'٠','1':'١','2':'٢','3':'٣','4':'٤','5':'٥','6':'٦','7':'٧','8':'٨','9':'٩'};
  function toAr(s){ return String(s||'').replace(/[0-9]/g, function(d){ return AR[d]; }); }
  function norm(s){
    return String(s||'')
      .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ة/g,'ه')
      .replace(/[٠-٩]/g, function(d){ for(var k in AR) if(AR[k]===d) return k; return d; })
      .replace(/\s+/g,' ').trim().toLowerCase();
  }

  /* ---------- الإعدادات ---------- */
  var BASE_Z = 1.3;
  var st = jget(K_SET, null);
  /* ١٧ ديسمبر ٢٠٢٦: أول تشغيل = إعداد النظام (ليلي/نهاري) بدل النهاري دايمًا */
  if(!st || typeof st!=='object') st = {z:BASE_Z, lh:1.7, night:!!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches), snd:true};
  if(typeof st.z!=='number' || !isFinite(st.z)) st.z = BASE_Z;
  if(typeof st.lh!=='number' || !isFinite(st.lh)) st.lh = 1.7;
  if(typeof st.night!=='boolean') st.night = !!(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches); /* ١٧ ديسمبر ٢٠٢٦: تفضيل خط بدون ثيم */
  if(typeof st.snd!=='boolean') st.snd = true;
  function saveSt(){ jset(K_SET, st); }
  function applySettings(){
    root.style.setProperty('--z', String(st.z));
    root.style.setProperty('--lh', String(st.lh));
    /* ١٨ ديسمبر ٢٠٢٦: لو مفيش اختيار ثيم متخزّن، نقرا إعداد النظام كل مرة — عشان
       التطبيق يتقلب لو النظام اتغيّر وهو مفتوح، والاختيار اليدوي يفضل هو الأول. */
    try{if(JSON.parse(localStorage.getItem(K_SET)||'{}').night==null) st.night = !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);}catch(e){}
    root.setAttribute('data-theme', st.night ? 'dark' : 'light');
    var m = document.querySelector('meta[name="theme-color"]');
    if(m) m.setAttribute('content', st.night ? '#151210' : '#f6efe0');
    var p = document.getElementById('zPct');
    if(p) p.textContent = Math.round(st.z / BASE_Z * 100) + '%';
    var s = document.getElementById('sndBtn');
    if(s) s.setAttribute('aria-pressed', st.snd ? 'true' : 'false');
    var s2 = document.getElementById('sndTop');
    if(s2) s2.setAttribute('aria-pressed', st.snd ? 'true' : 'false');
    var mb = document.getElementById('themeBtn');
    if(mb) mb.setAttribute('aria-label', st.night ? 'الوضع النهاري' : 'الوضع الليلي');
    scheduleAyahFit();
  }
  function setZ(v){ st.z = Math.round(Math.min(1.95, Math.max(0.9, v))*100)/100; saveSt(); applySettings(); }
  function setLH(v){ st.lh = Math.round(Math.min(2.4, Math.max(1.35, v))*100)/100; saveSt(); applySettings(); }

  /* ---------- قاعدة أبونا: الآية ≤ ٥ سطور حمرا، وأكتر من ٥ سطور سودة ---------- */
  function ayahLines(el){
    try{
      var r = document.createRange();
      r.selectNodeContents(el);
      var rects = r.getClientRects();
      var tops = {}, n = 0, i;
      for(i = 0; i < rects.length; i++){
        if(rects[i].height < 1 || rects[i].width < 1) continue;
        var t = Math.round(rects[i].top);
        if(!tops[t]){ tops[t] = 1; n++; }
      }
      if(n) return n;
    }catch(e){}
    var cs = getComputedStyle(el);
    var lh = parseFloat(cs.lineHeight);
    if(!lh || isNaN(lh)) lh = parseFloat(cs.fontSize) * 1.6 || 1;
    return el.getBoundingClientRect().height / lh;
  }
  function applyAyahFit(root){
    var box = root || document;
    var els = box.querySelectorAll('.ayah, .verse .vt, .verse.vgrp .vi, .tfig-vt');
    for(var i = 0; i < els.length; i++){
      var el = els[i];
      if(!el.getClientRects().length) continue;
      var n = ayahLines(el);
      el.classList.toggle('long', n > 5.05);
    }
  }
  var ayahTimer = null;
  function scheduleAyahFit(){
    if(ayahTimer) clearTimeout(ayahTimer);
    ayahTimer = setTimeout(function(){ ayahTimer = null; applyAyahFit(document); }, 70);
  }
  function watchAyahs(){
    if(window.ResizeObserver){
      try{ new ResizeObserver(scheduleAyahFit).observe(main); }catch(e){}
    }
    if(window.MutationObserver){
      try{ new MutationObserver(scheduleAyahFit).observe(main, {childList:true, subtree:true}); }catch(e){}
    }
    window.addEventListener('resize', scheduleAyahFit);
    window.addEventListener('orientationchange', scheduleAyahFit);
    if(document.fonts && document.fonts.ready){ document.fonts.ready.then(scheduleAyahFit); }
  }

  /* ---------- صوت تقليب الورق ---------- */
  var sfxEl = null, sfxLast = 0;
  function turnSound(){
    if(!st.snd) return;
    if(!sfxEl) sfxEl = document.getElementById('sfxTurn');
    if(!sfxEl) return;
    var now = Date.now();
    if(now - sfxLast < 170) return;
    sfxLast = now;
    try{ sfxEl.pause(); sfxEl.currentTime = 0; }catch(e){}
    sfxEl.volume = FLIP_VOLUME;
    var pr = sfxEl.play();
    if(pr && pr.catch) pr.catch(function(){});
  }

  /* ---------- التنقّل والرجوع ---------- */
  var HIST = jget(K_HIST, []);
  var SUPPRESS = false;
  function curRoute(){ return location.hash || '#/'; }
  function nav(h){ if(location.hash === h){ route(); return; } location.hash = h; }
  function pushHist(h){
    if(HIST[HIST.length-1] !== h) HIST.push(h);
    if(HIST.length > 60) HIST = HIST.slice(-60);
    jset(K_HIST, HIST);
  }
  function backStep(){
    if(!document.getElementById('sov').hidden){ closeSearch(); return; }
    if(HIST.length > 1){ HIST.pop(); var prev = HIST[HIST.length-1]; jset(K_HIST,HIST); SUPPRESS = true; location.hash = prev; }
    else nav('#/');
  }

  /* ---------- الهيدر ---------- */
  var SUN='<svg viewBox="0 0 24 24" aria-hidden="true"><g class="i-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></g><path class="i-moon" d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5 8.7 8.7 0 1 0 20.5 14.6z"/></svg>';
  var IDXICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3M4 12h3M4 17h3M10 7h10M10 12h10M10 17h10"/></svg>';
  var SNDICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="sp" d="M4.3 9.4h3L12 5.4v13.2l-4.7-4H4.3z"/><path class="wv" d="M15.1 9.5a4.1 4.1 0 0 1 0 5"/><path class="wv" d="M17.8 7.3a7.9 7.9 0 0 1 0 9.4"/><path class="sl" d="M5 19 19 5"/></svg>';
  var MOON_CSS = '<style>.i-moon{display:none}html[data-theme="dark"] .i-sun{display:none}html[data-theme="dark"] .i-moon{display:block}.snd .wv{opacity:1}.snd[aria-pressed="false"] .wv{opacity:0}.snd[aria-pressed="false"] .sl{display:block}</style>';

  function renderBar(o){
    o = o || {};
    var home = !!o.home;
    var kicker = o.kicker || o.chip || '';
    var title = o.title || o.chip || APPNAME;
    var h = '';
    h += '<div class="bar">';
    h += '<button class="bkhub'+(home?' off':'')+'" id="backBtn" type="button"'+(home?' aria-hidden="true" tabindex="-1"':'')+'>رجوع</button>';
    h += '<button class="tbtn modebtn" id="themeBtn" type="button" aria-label="الوضع">'+SUN+'</button>';
    h += '<button class="tbtn snd top" id="sndTop" type="button" aria-label="صوت تقليب الورق" aria-pressed="true">'+SNDICO+'</button>';
    h += '<button class="ico idx" id="indexBtn" type="button" aria-label="الفهرس" title="الفهرس">'+IDXICO+'<span class="idxword">الفهرس</span></button>';
    h += '<div class="titles"><div class="kicker">'+esc(kicker)+'</div><div class="ttl">'+esc(title)+'</div></div>';
    h += '<button class="tbtn aabtn" id="aaBtn" type="button" aria-label="أدوات العرض" aria-expanded="false">⚙</button>';
    h += '</div>';
    h += '<div class="tools" id="barTools">';
    h += '<div class="toolgroup" role="group" aria-label="حجم الخط">'
      +  '<button class="tbtn" id="zOut" type="button" aria-label="تصغير النص">A−</button>'
      +  '<button class="tbtn pct" id="zPct" type="button" title="إعادة الحجم">130%</button>'
      +  '<button class="tbtn" id="zIn" type="button" aria-label="تكبير النص">A+</button></div>';
    h += '<div class="toolgroup" role="group" aria-label="تباعد الأسطر">'
      +  '<button class="tbtn" id="lhMinus" type="button" aria-label="تقليل التباعد">↕−</button>'
      +  '<button class="tbtn" id="lhPlus" type="button" aria-label="زيادة التباعد">↕+</button></div>';
    h += '<div class="toolgroup">'
      +  '<button class="tbtn" id="searchBtn" type="button">بحث</button>'
      +  '<button class="tbtn snd" id="sndBtn" type="button" aria-label="صوت تقليب الورق" aria-pressed="true">'+SNDICO+'</button>'
      +  '<button class="tbtn" id="topBtn" type="button" aria-label="أعلى الصفحة">↑</button></div>';
    h += '</div>';
    h += '<div class="scroller" id="barProgress"></div>';
    bar.innerHTML = MOON_CSS + h;

    document.getElementById('backBtn').addEventListener('click', function(e){ e.preventDefault(); backStep(); });
    document.getElementById('themeBtn').addEventListener('click', function(){ st.night = document.documentElement.getAttribute('data-theme')!=='dark'; /* ١٧ ديسمبر ٢٠٢٦: العكس من المعروض */ saveSt(); applySettings(); });
    /* ١٨ ديسمبر ٢٠٢٦: متابعة تغيير إعداد النظام والتطبيق مفتوح */
    try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function(){ applySettings(); });}catch(e){}
    document.getElementById('indexBtn').addEventListener('click', function(){ turnSound(); nav('#/index'); });
    document.getElementById('zIn').addEventListener('click', function(){ setZ(st.z + 0.08); });
    document.getElementById('zOut').addEventListener('click', function(){ setZ(st.z - 0.08); });
    document.getElementById('zPct').addEventListener('click', function(){ setZ(BASE_Z); });
    document.getElementById('lhPlus').addEventListener('click', function(){ setLH(st.lh + 0.12); });
    document.getElementById('lhMinus').addEventListener('click', function(){ setLH(st.lh - 0.12); });
    document.getElementById('searchBtn').addEventListener('click', function(){ openSearch(); });
    function toggleSnd(){
      st.snd = !st.snd; saveSt(); applySettings();
      if(st.snd){ sfxLast = 0; turnSound(); }
    }
    document.getElementById('sndBtn').addEventListener('click', toggleSnd);
    var stp = document.getElementById('sndTop');
    if(stp) stp.addEventListener('click', toggleSnd);
    document.getElementById('topBtn').addEventListener('click', function(){ window.scrollTo({top:0, behavior:'smooth'}); });
    var aa = document.getElementById('aaBtn');
    aa.addEventListener('click', function(e){
      e.preventDefault(); e.stopPropagation();
      var on = bar.classList.toggle('tools-open');
      aa.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    applySettings();
    measureBar();
  }

  /* ---------- البحث ---------- */
  var sov = document.getElementById('sov');
  var sovq = document.getElementById('sovq');
  var sovres = document.getElementById('sovres');
  function openSearch(){
    sov.hidden = false;
    document.body.classList.add('sov-open');
    setTimeout(function(){ sovq.focus(); sovq.select(); }, 40);
    if(!sovq.value) drawSearch('');
  }
  function closeSearch(){ sov.hidden = true; document.body.classList.remove('sov-open'); }
  function rxFor(q){
    var map={'ا':'[اأإآٱ]','أ':'[اأإآٱ]','إ':'[اأإآٱ]','آ':'[اأإآٱ]','ٱ':'[اأإآٱ]',
             'ي':'[يى]','ى':'[يى]','ه':'[هة]','ة':'[هة]','و':'[وؤ]','ؤ':'[وؤ]','ئ':'[يئ]'};
    var chars = String(q||'').replace(/[\u064B-\u0652\u0670\u0640]/g,'').split('');
    var body = chars.map(function(c){
      if(map[c]) return map[c];
      return c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    }).join('[\u064B-\u0652\u0670\u0640]*');
    try{ return new RegExp(body,'i'); }catch(e){ return null; }
  }
  function markInline(text, q){
    text = String(text||'');
    var rx = rxFor(q), m = rx ? rx.exec(text) : null;
    if(!m) return esc(text);
    return esc(text.slice(0, m.index)) + '<mark>' + esc(m[0]) + '</mark>' + esc(text.slice(m.index + m[0].length));
  }
  function snippet(parts, q){
    var rx = rxFor(q);
    for(var i = 1; i < (parts||[]).length; i++){
      var t = String(parts[i]||'');
      var m = rx ? rx.exec(t) : null;
      if(!m) continue;
      var a = Math.max(0, m.index - 40), b = Math.min(t.length, m.index + m[0].length + 90);
      return (a > 0 ? '… ' : '') + esc(t.slice(a, m.index)) + '<mark>' + esc(m[0]) + '</mark>'
        + esc(t.slice(m.index + m[0].length, b)) + (b < t.length ? ' …' : '');
    }
    var first = String((parts||[])[1] || (parts||[])[0] || '');
    return esc(first.slice(0, 150)) + (first.length > 150 ? ' …' : '');
  }
  function drawSearch(q){
    var nq = norm(q);
    if(!nq){ sovres.innerHTML = '<p class="sov-hint">اكتب كلمة أو اسم درس. البحث بيغطي كل الدروس والعناوين والشواهد.</p>'; return; }
    var hits = [];
    IDX.forEach(function(rec){ if(rec.hay.indexOf(nq) >= 0) hits.push(rec); });
    if(!hits.length){ sovres.innerHTML = '<div class="empty">مفيش نتيجة لـ «'+esc(q)+'». جرّب كلمة أقصر أو اسم الدرس.</div>'; return; }
    var h = '<p class="sov-cnt">'+hits.length+' نتيجة</p>';
    hits.slice(0, 60).forEach(function(rec){
      var ls = rec.ls;
      h += '<a class="pcard rcard" href="#/d/'+ls.u.n+'/'+ls.c.n+'/'+ls.ei+'">'
        +  '<span class="rtx"><span class="rt">'+markInline(lessonTitle(ls), q)+'</span>'
        +  '<span class="ru">الوحدة '+ls.u.n+' · '+esc(ls.c.title)+'</span>'
        +  '<span class="rs">'+snippet(rec.raw, q)+'</span></span></a>';
    });
    sovres.innerHTML = h;
  }
  sovq.addEventListener('input', function(){ drawSearch(sovq.value); });
  document.getElementById('sovx').addEventListener('click', function(){ closeSearch(); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !sov.hidden) closeSearch(); });

  /* ---------- عناوين ---------- */
  function h2line(txt, sub){
    return '<div class="h2line"><h2>'+esc(txt)+'</h2>'+(sub?'<span>'+esc(sub)+'</span>':'')+'</div>';
  }
  function fmtTime(t){
    t = parseInt(t,10)||0;
    var m = Math.floor(t/60), s = t%60;
    if(m >= 60){ var hh = Math.floor(m/60), mm = m%60; return hh+':'+String(mm).padStart(2,'0')+':'+String(s).padStart(2,'0'); }
    return m+':'+String(s).padStart(2,'0');
  }

  /* ---------- الرئيسية ---------- */
  function renderHome(){
    renderBar({home:true, kicker:'التربية الدينية المسيحية', title:APPNAME});
    var first = LESSONS[0];
    var h = '';
    h += '<section class="cover">'
      +  '<div class="plate"><div class="frame">'
      +    '<p class="kick">التربية الدينية المسيحية · الصف الثالث الثانوي</p>'
      +    '<h1>'+esc(APPNAME)+'</h1>'
      +    '<div class="orn"><i></i><b>◆</b><i></i></div>'
      +    '<p class="sub">'+esc(BOOK.sub||'منهج وزارة التربية والتعليم')+'</p>'
      +    '<div class="stats">'+UNITS.length+' وحدات · '+CHAPTERS.length+' فصلًا · '+TOTAL_EL+' درسًا · '+TOTAL_V+' آية'+(totalQ()?' · '+totalQ()+' سؤال':'')+'</div>'
      +  '</div></div>'
      +  '<div class="cta">'
      +    '<a class="btn primary" href="#/d/'+first.u.n+'/'+first.c.n+'/'+first.ei+'"><span class="stack">ابدأ القراءة<small>الوحدة '+first.u.n+' · '+esc(first.c.title)+'</small></span></a>'
      +    '<div class="btnrow"><a class="btn" href="#/index">فهرس الكتاب</a>'
      +    (totalQ() ? '<a class="btn" href="#/q">بنك الأسئلة</a>' : '')+'</div>'
      +  '</div>'
      + '</section>';
    h += '<div class="wrap">';
    h += h2line('الوحدات', UNITS.length+' وحدات · '+CHAPTERS.length+' فصلًا · '+TOTAL_EL+' درسًا');
    h += '<div class="plist">';
    UNITS.forEach(function(u){
      var chs = (u.lessons||[]).length;
      var lsn = 0; (u.lessons||[]).forEach(function(c){ lsn += (c.elements||[]).length; });
      h += '<a class="pcard" href="#/u/'+u.n+'">'
        +  '<span class="medal">'+u.n+'</span>'
        +  '<span class="ptx"><span class="ptitle">'+esc(u.title)+'</span>'
        +  '<span class="pmeta">'+chs+' فصول · '+lsn+' درسًا</span></span>'
        +  '</a>';
    });
    h += '</div>';
    h += h2line('كمان', 'بنك الأسئلة والمصادر');
    h += '<div class="plist two">'
      + '<a class="pcard" href="#/q"><span class="medal sm">؟</span><span class="ptx"><span class="ptitle">بنك الأسئلة</span><span class="pmeta">'+(totalQ()||240)+' سؤال بإجابات</span></span></a>'
      + '<a class="pcard" href="#/about"><span class="medal sm">i</span><span class="ptx"><span class="ptitle">عن التطبيق</span><span class="pmeta">المحتوى والمصادر</span></span></a>'
      + '</div>';
    h += '</div>';
    main.innerHTML = h;
    renderFoot();
  }

  /* ---------- الفهرس الهرمي ---------- */
  function renderIndex(){
    renderBar({kicker:'وحدة · فصل · درس', title:'فهرس الكتاب'});
    var h = '<div class="reader">';
    h += '<h1 class="sechead">فهرس الكتاب</h1><div class="rule"></div>';
    h += '<p class="idxsum">'+UNITS.length+' وحدات · '+CHAPTERS.length+' فصلًا · '+TOTAL_EL+' درسًا</p>';
    h += '<div class="idxbook">';
    UNITS.forEach(function(u){
      var chs = u.lessons||[];
      var lsn = 0; chs.forEach(function(c){ lsn += (c.elements||[]).length; });
      h += '<section class="idxunit">';
      h += '<div class="idxuh"><span class="medal sm">'+u.n+'</span><h2>'+esc(u.title)+'</h2>'
        +  '<span class="idxcount">'+chs.length+' فصول · '+lsn+' درسًا</span></div>';
      h += '<div class="idxchaps">';
      chs.forEach(function(c, ci){
        var ch = chapterOf(u.n, c.n);
        h += '<details class="chapbox">'
          +  '<summary><span class="snum">'+(ci+1)+'</span>'
          +  '<span class="stx"><span class="stitle">'+esc(c.title)+'</span>'
          +  '<span class="smeta">'+((c.elements||[]).length)+' درسًا</span></span>'
          +  '<span class="chev" aria-hidden="true"></span></summary>'
          +  '<div class="chaplinks">'
          +  '<a class="openchap" href="#/c/'+u.n+'/'+c.n+'">افتح الفصل</a>'
          +  '<ol class="lessonlist">';
        (ch ? ch.lessons : []).forEach(function(ls, li){
          h += '<li><a href="#/d/'+u.n+'/'+c.n+'/'+ls.ei+'"><span class="lnum">'+(li+1)+'</span>'
            +  '<span class="ltx">'+esc(lessonTitle(ls))+'</span></a></li>';
        });
        h += '</ol></div></details>';
      });
      h += '</div></section>';
    });
    h += '</div>';

    /* فصل الأسئلة — مدخل مستقل في الفهرس */
    if(window.QA3UI && window.QA3UI.counts && window.QA3UI.counts.n){
      var qg = window.QA3UI.groups || [];
      h += '<section class="idxunit idxq">';
      h += '<div class="idxuh"><span class="medal sm">؟</span><h2>الأسئلة</h2>'
        +  '<span class="idxcount">'+window.QA3UI.counts.n+' سؤالًا</span></div>';
      h += '<div class="idxchaps">';
      qg.forEach(function(g){
        h += '<a class="scard" href="#/q/l/'+(g.key==='gen'?'0/0':g.u+'/'+g.l)+'">'
          +  '<span class="snum">'+g.n+'</span>'
          +  '<span class="stx"><span class="stitle">'+esc(g.title)+'</span>'
          +  '<span class="smeta">'+esc(g.utitle||'من غير فصل محدد')+'</span></span>'
          +  '</a>';
      });
      h += '</div></section>';
    }

    h += '<div class="slist idxlinks">'
      +  '<a class="scard" href="#/about"><span class="snum">i</span><span class="stx"><span class="stitle">عن التطبيق</span><span class="smeta">المحتوى والمصادر والإشراف</span></span></a>'
      + '</div>';
    h += '</div>';
    main.innerHTML = h;
    renderFoot();
  }

  /* ---------- الوحدة ---------- */
  function renderUnit(un){
    var u = unitOf(un);
    if(!u){ renderHome(); return; }
    var chs = u.lessons||[];
    renderBar({kicker:'الوحدة '+u.n, title:u.title});
    var h = '<div class="reader">';
    h += '<div class="unithead"><span class="medal big">'+u.n+'</span>'
      +  '<div class="uhtx"><p class="crumb">الوحدة '+u.n+'</p>'
      +  '<h1 class="sechead">'+esc(u.title)+'</h1></div></div>';
    h += '<div class="rule"></div>';
    h += '<div class="slist">';
    chs.forEach(function(c, ci){
      h += '<a class="scard" href="#/c/'+u.n+'/'+c.n+'">'
        +  '<span class="snum">'+(ci+1)+'</span>'
        +  '<span class="stx"><span class="stitle">'+esc(c.title)+'</span>'
        +  '<span class="smeta">'+((c.elements||[]).length)+' درسًا · '+((c.verses||[]).length)+' آية</span></span>'
        +  '</a>';
    });
    h += '</div></div>';
    main.innerHTML = h;
    renderFoot();
  }

  /* ---------- الفصل ---------- */
  function renderChapter(un, cn){
    var ch = chapterOf(un, cn);
    if(!ch){ renderHome(); return; }
    var u = ch.u, c = ch.c;
    renderBar({kicker:'الوحدة '+u.n+' · '+u.title, title:c.title});
    var h = '<div class="reader">';
    h += '<p class="crumb"><a href="#/u/'+u.n+'">الوحدة '+u.n+' · '+esc(u.title)+'</a></p>';
    h += '<h1 class="sechead">'+esc(c.title)+'</h1>';
    h += '<div class="rule"></div>';

    var hasYt = !!(c.video && c.video.id);
    var qbtn = '';
    if(window.QA3UI && window.QA3UI.lessonBtn){
      try{ qbtn = window.QA3UI.lessonBtn(u.n, c.n) || ''; }catch(e){ qbtn = ''; }
    }
    if(hasYt || qbtn){
      h += '<div class="actrow">';
      if(hasYt){
        var mmss = fmtTime(c.video.t);
        h += '<a class="ytbtn" href="https://www.youtube.com/watch?v='+encodeURIComponent(c.video.id)+'&amp;t='+(parseInt(c.video.t,10)||0)+'" target="_blank" rel="noopener">'
          +  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>'
          +  '<span class="lb">اسمع الشرح<small>من الدقيقة '+mmss+'</small></span>'
          +  '</a>';
      }
      h += qbtn;
      h += '</div>';
    }

    var FIG = {'u1l2':'cross','u1l3':'names'};
    var figKind = FIG[ch.key] || '';
    if(figKind) h += '<div class="figplate"><div class="tfig" data-tfig="'+figKind+'"></div></div>';

    var lx = looseHTML(ch.key);
    if(lx) h += '<div class="vbox vloose">'+lx+'</div>';

    h += h2line('دروس الفصل', ch.lessons.length+' درسًا · '+(c.verses||[]).length+' آية');
    h += '<div class="slist">';
    ch.lessons.forEach(function(ls, li){
      h += '<a class="scard" href="#/d/'+u.n+'/'+c.n+'/'+ls.ei+'">'
        +  '<span class="snum">'+(li+1)+'</span>'
        +  '<span class="stx"><span class="stitle">'+esc(lessonTitle(ls))+'</span>'
        +  '<span class="smeta">'+((ls.e.p||[]).length)+' فقرة</span></span>'
        +  '</a>';
    });
    h += '</div>';

    var prevCh = CHAPTERS[ch.idx-1], nextCh = CHAPTERS[ch.idx+1];
    h += '<div class="pnav">';
    if(prevCh) h += '<a class="pbtn" href="#/c/'+prevCh.u.n+'/'+prevCh.c.n+'">‹ الفصل السابق<span>'+esc(prevCh.c.title)+'</span></a>';
    if(nextCh) h += '<a class="pbtn" href="#/c/'+nextCh.u.n+'/'+nextCh.c.n+'">الفصل التالي ›<span>'+esc(nextCh.c.title)+'</span></a>';
    h += '</div>';
    h += '</div>';

    main.innerHTML = h;
    if(figKind && window.TFIG){ try{ window.TFIG.boot(); }catch(e){} }
    renderFoot();
  }

  /* ---------- الدرس (صفحة مستقلة) ---------- */
  function renderLesson(un, cn, kn){
    var ls = lessonOf(un, cn, kn);
    if(!ls){ renderHome(); return; }
    var u = ls.u, c = ls.c, e = ls.e, ch = ls.ch;
    var posInCh = -1;
    for(var i=0;i<ch.lessons.length;i++) if(ch.lessons[i].ei === ls.ei) posInCh = i;
    renderBar({kicker:'الوحدة '+u.n+' · '+c.title, title:lessonTitle(ls)});

    var h = '<div class="reader">';
    h += '<p class="crumb"><a href="#/c/'+u.n+'/'+c.n+'">'+esc(c.title)+'</a> · الدرس '+(posInCh+1)+' من '+ch.lessons.length+'</p>';
    h += '<h1 class="sechead">'+esc(lessonTitle(ls))+'</h1>';
    h += '<div class="rule"></div>';
    h += '<article class="el single">';
    if(!(e.p||[]).length){
      h += '<p class="secnote">عنوان قسم — مفيش نص تحته مباشرة، والدروس اللي بعده جوه نفس الفصل.</p>';
    }
    (e.p||[]).forEach(function(p, pi){
      var ph = paraHTML(p);
      h += '<p>'+ph+'</p>';
      var ex = extrasHTML(ch.key, ls.ei, pi);
      if(ex || ph.indexOf('class="vref"') > -1) h += '<div class="vbox" data-el="'+ls.ei+'" data-p="'+pi+'">'+ex+'</div>';
    });
    h += '</article>';

    if(!(e.p||[]).length){
      var subs = ch.lessons.slice(posInCh+1, posInCh+6);
      if(subs.length){
        h += h2line('الدروس اللي بعده', 'جوه فصل '+c.title);
        h += '<div class="slist">';
        subs.forEach(function(sb){
          h += '<a class="scard" href="#/d/'+u.n+'/'+c.n+'/'+sb.ei+'">'
            +  '<span class="snum">'+(sb.ei+1)+'</span>'
            +  '<span class="stx"><span class="stitle">'+esc(lessonTitle(sb))+'</span></span></a>';
        });
        h += '</div>';
      }
    }

    var prev = LESSONS[ls.idx-1], next = LESSONS[ls.idx+1];
    h += '<div class="pnav">';
    if(prev) h += '<a class="pbtn" href="#/d/'+prev.u.n+'/'+prev.c.n+'/'+prev.ei+'">‹ الدرس السابق<span>'+esc(lessonTitle(prev))+'</span></a>';
    if(next) h += '<a class="pbtn" href="#/d/'+next.u.n+'/'+next.c.n+'/'+next.ei+'">الدرس التالي ›<span>'+esc(lessonTitle(next))+'</span></a>';
    h += '</div>';
    h += '<a class="backchap" href="#/c/'+u.n+'/'+c.n+'">رجوع لفصل '+esc(c.title)+'</a>';
    h += '</div>';
    h += '<div class="pgzone pz-next" aria-hidden="true"><span>‹</span></div>'
      +  '<div class="pgzone pz-prev" aria-hidden="true"><span>›</span></div>';

    main.innerHTML = h;
    Array.prototype.forEach.call(main.querySelectorAll('.vref'), function(btn){
      btn.addEventListener('click', function(ev){ ev.stopPropagation(); toggleRef(btn); });
    });
    Array.prototype.forEach.call(main.querySelectorAll('.vbox'), function(b){
      b.addEventListener('click', function(ev){ ev.stopPropagation(); });
    });
    renderFoot();
  }

  /* ---------- عن التطبيق ---------- */
  function renderAbout(){
    renderBar({kicker:'المحتوى والمصادر', title:'عن التطبيق'});
    var h = '<div class="reader">';
    h += '<h1 class="sechead">عن التطبيق</h1><div class="rule"></div>';
    h += '<div class="about-card">'
      +  '<img class="about-logo" src="icons/icon-512.png" alt="شعار كتاب الدين" width="220" height="220">'
      +  '<p>تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span> وهدفه مساعدة أبناءنا وبناتنا في الصف الثالث الثانوي لفهم محتوى مادة الدين المسيحي، ويحتوي على '+UNITS.length+' وحدات، و'+CHAPTERS.length+' فصلًا، و'+TOTAL_EL+' درسًا، و'+TOTAL_V+' آية'+(totalQ()?'، و'+totalQ()+' سؤالًا تفاعليا':'')+'</p>'
      +  '<p>الشرح المسموع لكل فصل من قناة «إصحاح في دقيقة» على يوتيوب، ويفتح على الدقيقة الخاصة بالفصل.</p>'
      +  '<p class="meta">إصدار البناء: '+esc(BUILD)+'</p>'
      + '</div></div>';
    main.innerHTML = h;
    renderFoot();
  }

  function renderFoot(){
    foot.innerHTML = '<a class="aboutlink" href="#/about">عن التطبيق</a>'
      + '<p class="credit">تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span> وهدفه مساعدة أبناءنا وبناتنا في الصف الثالث الثانوي لفهم محتوى مادة الدين المسيحي</p>';
  }

  /* ---------- تقليب الورق: نفس حركة «تسبيح» (ورقة بتتقلب + حافة مدوّرة) ---------- */
  var OUT = null;
  function reducedMotion(){ try{ return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  function captureOut(fwd){
    try{
      var r = main.querySelector('.reader');
      if(!r) { OUT = null; return; }
      var rc = r.getBoundingClientRect();
      OUT = {node:r.cloneNode(true), fwd:!!fwd, top:rc.top, left:rc.left, w:rc.width, h:rc.height};
    }catch(e){ OUT = null; }
  }
  /* لون الورقة: خلفية الصفحة على body مش على الصندوق اللي بيتنسخ */
  function pageBG(){
    var c = '';
    try{ c = getComputedStyle(document.body).backgroundColor; }catch(e){}
    if(!c || /rgba\(0, 0, 0, 0\)|transparent/.test(c)){ try{ c = getComputedStyle(document.documentElement).backgroundColor; }catch(e){} }
    return (c && !/rgba\(0, 0, 0, 0\)/.test(c)) ? c : '#f6efe2';
  }
  /* ورقة التقليب = الصفحة المعروضة كلها (قرار أبونا ١٧ ديسمبر ٢٠٢٦):
     عرض الشاشة كله، من تحت الشريط الثابت لآخر الشاشة — مفيش شرايط
     ثابتة على الجنب ولا تحت. نفس الحساب في التطبيقات اللي بتقلب. */
  /* قرار أبونا: الورقة بتقلب من تحت الهيدر (false) ولا من أول بكسل (true) — سطر واحد */
  var PT_FULL_PAGE = true;
  function pageFrame(){
    var top = 0, bottom = window.innerHeight;
    var hd = document.querySelector('.appbar');
    if(!PT_FULL_PAGE && hd){
      var cs = getComputedStyle(hd);
      if(cs.position === 'fixed' || cs.position === 'sticky'){
        var hb = hd.getBoundingClientRect().bottom;
        if(hb > 0 && hb < bottom) top = Math.round(hb);
      }
    }
    return { top: top, left: 0, w: window.innerWidth, h: Math.max(160, bottom - top) };
  }
  function playGhost(){
    var gh = OUT; OUT = null;
    if(!gh || !gh.node || reducedMotion()) return;
    var fr = pageFrame();
    var wrap = document.createElement('div');
    wrap.className = 'foldwrap';
    wrap.style.zIndex = '9000';
    /* الورقة بتاخد الشاشة كلها، والصفحة اللي بتخرج بتفضل في مكانها جواها */
    var paper = document.createElement('div');
    paper.className = 'rdghost ' + (gh.fwd ? 'outL' : 'outR');
    paper.style.position = 'absolute';
    paper.style.top = fr.top + 'px';
    paper.style.left = '0';
    paper.style.width = fr.w + 'px';
    paper.style.height = fr.h + 'px';
    paper.style.background = pageBG();
    var node = gh.node;
    node.className = 'reader';
    node.removeAttribute('style');
    node.style.position = 'absolute';
    node.style.top = (gh.top - fr.top) + 'px';
    node.style.left = gh.left + 'px';
    node.style.width = gh.w + 'px';
    node.style.height = gh.h + 'px';
    node.style.overflow = 'hidden';
    node.style.margin = '0';
    paper.appendChild(node);
    var roll = document.createElement('i');
    roll.className = 'curlroll';
    roll.style.top = '0';
    roll.style.height = fr.h + 'px';
    roll.style.left = (gh.fwd ? -19 : (fr.w - 19)) + 'px';
    paper.appendChild(roll);
    wrap.appendChild(paper);
    document.body.appendChild(wrap);
    wrap.classList.add(gh.fwd ? 'outF' : 'outB');
    var foldMs = FLIP_DURATION + 60;
    try{
      var ad = getComputedStyle(wrap).animationDuration || '';
      var sec = parseFloat(ad);
      if(!isNaN(sec) && sec > 0) foldMs = Math.round(sec * 1000) + 60;
    }catch(e){}
    setTimeout(function(){ if(wrap.parentNode) wrap.parentNode.removeChild(wrap); }, foldMs);
  }
  function turnIn(dir){
    var rd = main.querySelector('.reader');
    if(!rd || reducedMotion()) return;
    rd.classList.remove('turninR','turninL');
    void rd.offsetWidth;
    rd.classList.add(dir > 0 ? 'turninR' : 'turninL');
    setTimeout(function(){ rd.classList.remove('turninR','turninL'); }, FLIP_DURATION + 80);
  }

  document.addEventListener('keydown', function(e){
    if(!isLessonPage()) return;
    if(e.target && e.target.closest && e.target.closest('input,textarea,select')) return;
    if(e.key === 'ArrowLeft'){ if(navPage(1)) flashZone(1); }
    else if(e.key === 'ArrowRight'){ if(navPage(-1)) flashZone(-1); }
  });

  /* ---------- تقليب الصفحات: ضغط على جنب الشاشة + سحب + أسهم الكيبورد ---------- */
  function pageIndex(h){
    var m = h.match(/^#\/d\/(\d+)\/(\d+)\/(\d+)/);
    if(m){
      var ls = lessonOf(parseInt(m[1],10), parseInt(m[2],10), parseInt(m[3],10));
      return ls ? ls.idx : -1;
    }
    m = h.match(/^#\/c\/(\d+)\/(\d+)/);
    if(m){
      var ch = chapterOf(parseInt(m[1],10), parseInt(m[2],10));
      return ch ? 100000 + ch.idx : -1;
    }
    return -1;
  }
  function isLessonPage(){ return /^#\/d\//.test(location.hash || ''); }
  function currentLesson(){
    var m = (location.hash || '').match(/^#\/d\/(\d+)\/(\d+)\/(\d+)/);
    if(!m) return null;
    return lessonOf(parseInt(m[1],10), parseInt(m[2],10), parseInt(m[3],10));
  }
  function navPage(dir){
    var ls = currentLesson();
    if(!ls) return false;
    var target = LESSONS[ls.idx + dir];
    if(!target) return false;
    nav('#/d/' + target.u.n + '/' + target.c.n + '/' + target.ei);
    return true;
  }
  function flashZone(side){
    var z = document.querySelector(side > 0 ? '.pgzone.pz-next' : '.pgzone.pz-prev');
    if(!z) return;
    z.classList.remove('hit'); void z.offsetWidth; z.classList.add('hit');
    setTimeout(function(){ z.classList.remove('hit'); }, 260);
  }
  function interactiveTarget(t){
    if(!t || !t.closest) return true;
    return !!t.closest('a,button,input,select,textarea,summary,label,.vref,.vbox,.verse,.tfig,.choice,.choices,.reveal,.ansbox,.pbtn,.backchap,.scard,.qitem,.qtext,.appbar,.sov,.foot,.updpill,.totop,.tools');
  }
  document.addEventListener('click', function(e){
    if(!isLessonPage()) return;
    if(e.defaultPrevented || e.button) return;
    if(interactiveTarget(e.target)) return;
    try{ if(window.getSelection && String(window.getSelection()).length > 1) return; }catch(err){}
    var w = window.innerWidth, x = e.clientX;
    if(!w || x == null) return;
    if(x < w * 0.5){ if(navPage(1)) flashZone(1); }
    else { if(navPage(-1)) flashZone(-1); }
  }, false);

  var tX = 0, tY = 0, tT = 0, tOn = false;
  document.addEventListener('touchstart', function(e){
    if(!isLessonPage() || e.touches.length !== 1){ tOn = false; return; }
    if(interactiveTarget(e.target)){ tOn = false; return; }
    tX = e.touches[0].clientX; tY = e.touches[0].clientY; tT = Date.now(); tOn = true;
  }, {passive:true});
  document.addEventListener('touchend', function(e){
    if(!tOn) return;
    tOn = false;
    var t = e.changedTouches && e.changedTouches[0];
    if(!t) return;
    var dx = t.clientX - tX, dy = t.clientY - tY, dt = Date.now() - tT;
    if(dt > 700 || Math.abs(dy) > 60) return;
    if(dx <= -45){ if(navPage(1)) flashZone(1); }
    else if(dx >= 45){ if(navPage(-1)) flashZone(-1); }
  }, {passive:true});

  document.addEventListener('keydown', function(e){
    if(!isLessonPage()) return;
    if(e.target && e.target.closest && e.target.closest('input,textarea,select')) return;
    if(e.key === 'ArrowLeft'){ if(navPage(1)) flashZone(1); }
    else if(e.key === 'ArrowRight'){ if(navPage(-1)) flashZone(-1); }
  });

  /* ---------- الموجّه ---------- */
  var lastRoute = null;
  function route(){
    var h = location.hash || '#/';
    var m;
    /* التقليب: بنصوّر الصفحة القديمة قبل ما الرسم يستبدلها */
    var dir = 0;
    if(lastRoute && lastRoute !== h){
      var pa = pageIndex(lastRoute), pb = pageIndex(h);
      if(pa >= 0 && pb >= 0 && pa !== pb) dir = pb > pa ? 1 : -1;
      if(dir) captureOut(dir > 0);
    }
    lastRoute = h;
    if((m = h.match(/^#\/d\/(\d+)\/(\d+)\/(\d+)/))){ renderLesson(parseInt(m[1],10), parseInt(m[2],10), parseInt(m[3],10)); }
    else if((m = h.match(/^#\/c\/(\d+)\/(\d+)/))){ renderChapter(parseInt(m[1],10), parseInt(m[2],10)); }
    else if((m = h.match(/^#\/u\/(\d+)/))){ renderUnit(parseInt(m[1],10)); }
    else if(h === '#/index'){ renderIndex(); }
    else if(h === '#/about'){ renderAbout(); }
    else if(h.indexOf('#/q') === 0 && window.QA3UI){ window.QA3UI.route(h); }
    else { renderHome(); }
    if(!sov.hidden) closeSearch();
    window.scrollTo(0,0);
    bar.classList.remove('tools-open');
    var aa = document.getElementById('aaBtn'); if(aa) aa.setAttribute('aria-expanded','false');
    if(dir){ playGhost(); turnIn(dir); }
    measureBar();
    onScroll();
    scheduleAyahFit();
  }
  window.addEventListener('hashchange', function(){
    var h = curRoute();
    if(SUPPRESS){ SUPPRESS = false; } else { pushHist(h); }
    route();
  });

  /* ---------- شريط التقدّم ---------- */
  var ticking = false;
  function measureBar(){ root.style.setProperty('--hdr', bar.offsetHeight+'px'); }
  function onScroll(){
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(function(){
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var max = Math.max(1, (document.documentElement.scrollHeight || 0) - window.innerHeight);
      var sc = document.getElementById('barProgress');
      if(sc) sc.style.width = Math.min(100, Math.max(0, y/max*100)) + '%';
      bar.classList.toggle('scrolled', y > 8);
      if(toTop) toTop.hidden = y < 500;
    });
  }
  document.addEventListener('click', function(e){
    if(!bar.contains(e.target)) bar.classList.remove('tools-open');
  }, true);
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', function(){ measureBar(); onScroll(); });
  toTop.addEventListener('click', function(){ window.scrollTo({top:0, behavior:'smooth'}); });

  document.addEventListener('click', function(e){
    var t = e.target;
    if(!t || !t.closest) return;
    if(t.closest('#sndBtn,#zIn,#zOut,#zPct,#lhPlus,#lhMinus,#aaBtn,#themeBtn,#searchBtn')) return;
    if(t.closest('a[href^="#"], #backBtn, #indexBtn, summary')) turnSound();
  }, true);

  /* ---------- service worker ---------- */
  var upd = document.getElementById('upd');
  var waitingWorker = null;
  function showUpd(w){ waitingWorker = w; upd.hidden = false; }
  document.getElementById('updBtn').addEventListener('click', function(){
    if(waitingWorker){ waitingWorker.postMessage({type:'SKIP_WAITING'}); } else location.reload();
  });
  if('serviceWorker' in navigator && location.protocol !== 'file:'){
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(function(reg){
        if(reg.waiting) showUpd(reg.waiting);
        reg.addEventListener('updatefound', function(){
          var nw = reg.installing;
          if(!nw) return;
          nw.addEventListener('statechange', function(){
            if(nw.state === 'installed' && navigator.serviceWorker.controller) showUpd(nw);
          });
        });
        setInterval(function(){ reg.update().catch(function(){}); }, 60*60*1000);
      }).catch(function(){});
      var reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', function(){
        if(reloaded) return; reloaded = true; location.reload();
      });
    });
  }

  window.TD3HOST = {
    render:route, renderBar:renderBar, renderFoot:renderFoot, main:main, nav:nav,
    esc:esc, toAr:toAr, norm:norm, UNITS:UNITS, LESSONS:LESSONS, BOOK:BOOK, isVerse:isVerseText,
    measureBar:measureBar, turnSound:turnSound
  };

  /* ---------- البداية ---------- */
  watchAyahs();
  pushHist(curRoute());
  route();
  setTimeout(measureBar, 300);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) applySettings(); });
})();
