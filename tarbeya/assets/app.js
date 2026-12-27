/* ===== التربية الدينية المسيحية — الصف الثالث الثانوي =====
   تطبيق صفحة واحدة، تنقّل بالهاش، رجوع خطوة واحدة، بحث كامل، تكبير نص فعلي. */
(function(){
  'use strict';
  var D = window.TD3 || {units:[]};
  var BOOK = D.book || {title:'التربية الدينية المسيحية',grade:'',sub:''};
  var BUILD = (((document.querySelector('meta[name="app-build"]')||{}).content) || BOOK.build || 'td3');
  var root = document.documentElement;
  var main = document.getElementById('main');
  var bar  = document.getElementById('bar');
  var foot = document.getElementById('foot');
  var chip = document.getElementById('chip');
  var chipBack = document.getElementById('chipBack');
  var chipT = document.getElementById('chipT');
  var toTop = document.getElementById('toTop');
  var PORTAL = '/';

  /* ---------- أدوات ---------- */
  function el(tag, cls, html){ var n=document.createElement(tag); if(cls)n.className=cls; if(html!=null)n.innerHTML=html; return n; }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  /* ---------- الشواهد جوه الدرس: كل شاهد بنصّه مكانه ---------- */
  var VV = window.TD3V || {};          /* نص الشاهد من الشاهد نفسه */
  var XS = window.TD3X || {};          /* شواهد المطبوع اللي نص الدرس ما ذكرها */
  var REFRX = /\(([^()]{2,60}?)\)/g;
  function refKey(s){ return String(s||'').replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }).replace(/\s+/g,' ').trim(); }
  var AQ_RE = /«([^«»]{2,4000})([«»])/g;
  function aqWrap(t){ return String(t).replace(AQ_RE, '<span class="aq">«$1$2</span>'); }
  function paraHTML(p, ei, pi){
    var out='', last=0, m, n=0; REFRX.lastIndex=0;
    while((m=REFRX.exec(p))){
      var inner = m[1];
      if(!/[\u0660-\u0669\d]/.test(inner) || inner.indexOf(':')<0) continue;
      var k = refKey(inner);
      if(!VV[k]) continue;
      out += aqWrap(esc(p.slice(last, m.index)));
      out += '<span class="vcit">(<button type="button" class="vref" data-r="'+esc(k)+'" data-i="'+(n++)+'" aria-expanded="false" aria-label="آية '+esc(k)+'">'+esc('\u2066'+inner+'\u2069')+'</button>)</span>';
      last = m.index + m[0].length;
    }
    out += aqWrap(esc(p.slice(last)));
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
  var AR = {'0':'٠','1':'١','2':'٢','3':'٣','4':'٤','5':'٥','6':'٦','7':'٧','8':'٨','9':'٩'};
  function toAr(s){ return String(s||''); } /* أرقام إنجليزية (قرار أبونا) */
  function norm(s){
    return String(s||'')
      .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/ة/g,'ه')
      .replace(/[٠-٩]/g, function(d){ for(var k in AR) if(AR[k]===d) return k; return d; })
      .replace(/\s+/g,' ').trim().toLowerCase();
  }
  function store(k,v){ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){ return null; } }
  function jget(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } }
  function jset(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }

  /* ---------- فهرس ---------- */
  var UNITS = D.units || [];
  var LESSONS = [];
  UNITS.forEach(function(u){
    (u.lessons||[]).forEach(function(l){
      LESSONS.push({u:u,l:l,key:'u'+u.n+'l'+l.n});
    });
  });
  function unitOf(n){ for(var i=0;i<UNITS.length;i++) if(UNITS[i].n===n) return UNITS[i]; return null; }
  function lessonOf(un,ln){ var u=unitOf(un); if(!u) return null; var ls=u.lessons||[]; for(var i=0;i<ls.length;i++) if(ls[i].n===ln) return {u:u,l:ls[i]}; return null; }
  var TOTAL_EL = LESSONS.reduce(function(a,x){ return a + (x.l.elements||[]).length; },0);
  var TOTAL_V  = LESSONS.reduce(function(a,x){ return a + (x.l.verses||[]).length; },0);
  var TOTAL_VID= LESSONS.filter(function(x){ return x.l.video && x.l.video.id; }).length;

  /* فهرس البحث */
  var IDX = LESSONS.map(function(x){
    var parts = [x.l.title];
    (x.l.elements||[]).forEach(function(e){ parts.push(e.h||''); (e.p||[]).forEach(function(p){ parts.push(p); }); });
    (x.l.verses||[]).forEach(function(v){ parts.push(v.text||''); parts.push(v.ref||''); });
    return {x:x, hay: norm(parts.join(' ')), raw: parts};
  });

  /* ---------- التنقل والرجوع ---------- */
  var HIST = jget('td3-hist', []);
  var SUPPRESS = false;
  function curRoute(){ var h = location.hash || '#/'; return h; }
  function nav(h){
    if(location.hash === h){ route(); return; }
    location.hash = h;
  }
  function backStep(){
    if(HIST.length > 1){ HIST.pop(); var prev = HIST[HIST.length-1]; jset('td3-hist',HIST); SUPPRESS = true; location.hash = prev; }
    else { location.href = PORTAL; }
  }
  function pushHist(h){
    if(HIST[HIST.length-1] !== h) HIST.push(h);
    if(HIST.length > 40) HIST = HIST.slice(-40);
    jset('td3-hist', HIST);
  }

  /* ---------- الهيدر ---------- */
  var SUN='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="i-sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></g><path class="i-moon" d="M20.6 14.8A8.8 8.8 0 0 1 9.2 3.4 8.9 8.9 0 1 0 20.6 14.8z"/></svg>';
  var MOON_CSS = '<style>.i-moon{display:none}html[data-theme="dark"] .i-sun{display:none}html[data-theme="dark"] .i-moon{display:block}</style>';
  var HOME_ICO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.6 12 3.5l9 7.1"/><path d="M5.4 9.6V20h13.2V9.6"/><path d="M9.8 20v-5.6h4.4V20"/></svg>';
  var MAG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.6" cy="10.6" r="6.4"/><path d="m15.4 15.4 4.1 4.1"/></svg>';

  function renderBar(opts){
    var isHome = !!opts.home;
    var h = '';
    h += '<div class="brow">';
    h += '<div class="trow bawwhlrow" id="bawWheelRow" role="group" aria-label="ضبط الكتابة"></div>';
    if(!isHome){ h += '<a class="bkpill" id="backBtn" href="#/">رجوع<span class="arr">›</span></a>'; }
    else { h += '<a class="bkpill" id="backBtn" href="/" aria-label="رجوع إلى بيت أبويا">رجوع<span class="arr">›</span></a>'; }
    h += '<button class="ico" id="searchBtn" type="button" aria-label="بحث في الكتاب" title="بحث">'+MAG+'</button>';
    h += '<span class="sp"></span>';
    h += '<button class="ico" id="themeBtn" type="button" aria-label="تغيير الوضع">'+SUN+'</button>';
    h += '</div>';
    if(opts.search){
      h += '<div class="srow"><span class="mag">'+MAG+'</span>'
        +  '<input id="q" type="search" enterkeyhint="search" autocomplete="off" '
        +  'placeholder="ابحث في كل الكتاب: درس، عنوان، آية…" aria-label="ابحث في كل الكتاب" value="'+esc(opts.q||'')+'"></div>';
    }
    bar.innerHTML = MOON_CSS + h;
    mountWheel();
    document.getElementById('themeBtn').addEventListener('click', toggleTheme);
    document.getElementById('searchBtn').addEventListener('click', function(){
      if(location.hash === '#/' ){ var q=document.getElementById('q'); if(q){ q.focus(); q.select(); } }
      else { nav('#/'); setTimeout(function(){ var q=document.getElementById('q'); if(q) q.focus(); }, 60); }
    });
    var zIn=document.getElementById('zIn'), zOut=document.getElementById('zOut'), zPct=document.getElementById('zPct'), lhB=document.getElementById('lhBtn');
    if(zIn && zOut){
    zIn.addEventListener('click', function(){ setZoom(zoom()+0.1); });
    zOut.addEventListener('click', function(){ setZoom(zoom()-0.1); });
    zPct.addEventListener('click', function(){ setZoom(1.3); });
    }
    if(lhB) lhB.addEventListener('click', cycleLH);
    syncTools();
    var q = document.getElementById('q');
    if(q){ q.addEventListener('input', function(){ onSearch(q.value); }); }
    chipT.textContent = opts.chip || '';
    if(chipBack) chipBack.setAttribute('href', '#/');   /* الزرار المخفي اتشال (١٧ ديسمبر ٢٠٢٦) */
    chip.classList.toggle('has-back', !isHome);
  }

  /* ---------- الوضع الليلي ---------- */
  function toggleTheme(){
    var next = root.getAttribute('data-theme')==='dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    store('td3-theme', next);
    var m = document.querySelector('meta[name="theme-color"]');
    if(m) m.setAttribute('content', next==='dark' ? '#171310' : '#f5efe3');
  }

  /* ---------- تكبير النص ---------- */
  function zoom(){ var v = parseFloat(getComputedStyle(root).getPropertyValue('--z')); return (v && v>0.5 && v<2.5) ? v : 1.3; }
  function setZoom(z){
    z = Math.round(Math.min(1.8, Math.max(0.85, z))*100)/100;
    root.style.setProperty('--z', z);
    store('td3-z', String(z));
    syncTools();
  }
  /* 21 Dec 2026 (أبونا): /v7.css بيحط --lh: var(--v7-lh)!important فالكتابة على --lh بتضيع،
     وlh() كانت بتقرا 1.45 المحسوبة فـindexOf بترجّع -1 → الزر بيلف على نفس الرقم.
     الحل: نقرا ونكتب --v7-lh (اللي بيكسب) وكمان --lh احتياطي. */
  function lh(){
    var v = parseFloat(getComputedStyle(root).getPropertyValue('--v7-lh'));
    if (!(v && v > 1 && v < 3)) v = parseFloat(getComputedStyle(root).getPropertyValue('--lh'));
    return (v && v > 1 && v < 3) ? v : 1.4;
  }
  var LHS = [1.4, 1.7, 2.0];
  function applyLH(n){
    root.style.setProperty('--v7-lh', n);
    root.style.setProperty('--lh', n);
  }
  try { var _slh = parseFloat(localStorage.getItem('td3-lh')); if (_slh > 1 && _slh < 3) applyLH(_slh); } catch (e) { }
  function cycleLH(){
    var cur = lh(), i = LHS.indexOf(cur);
    if (i < 0) { var best = 0; LHS.forEach(function (x, k) { if (Math.abs(x - cur) < Math.abs(LHS[best] - cur)) best = k; }); i = best; }
    var n = LHS[(i + 1) % LHS.length];
    applyLH(n);
    store('td3-lh', String(n));
    syncTools();
  }
  window.__bawApply = function(k,v){
    if (k === 'fs') setZoom(v / 140 * 1.3);
    else { var n = Math.round(v / 1.4 * 10) / 10; applyLH(n); store('td3-lh', String(n)); syncTools(); }
  };
  /* ---------- البكرة: عنصر واحد ثابت، init مرة واحدة ---------- */
  var __wheelNode = null, __wsync = false;
  function mountWheel(){
    var row = document.getElementById('bawWheelRow');
    if (!row || !window.BAWWhl) return;
    if (!__wheelNode){
      __wheelNode = document.createElement('div');
      __wheelNode.className = 'bawwhlpair';
      __wheelNode.innerHTML = BAWWhl.html('fs', Math.round(zoom() / 1.3 * 140)) + BAWWhl.html('lh', Math.round(lh() * 1.4 * 10) / 10);
      window.__tw = (window.__tw || 0) + 1;
      try { BAWWhl.init(__wheelNode, function(k,v){ if (window.__bawApply) window.__bawApply(k,v); }); }
      catch (e) { window.__terr = e.message; }
      var w0 = __wheelNode.querySelector('.whl'); window.__tst = w0 ? w0.scrollTop : -1;
    }
    row.appendChild(__wheelNode);
    syncWheel();
  }
  function syncWheel(){
    if (!__wheelNode || __wsync) return;
    __wsync = true;
    try {
      putW('fs', Math.round(zoom() / 1.3 * 140));
      putW('lh', Math.round(lh() * 1.4 * 10) / 10);
    } finally { __wsync = false; }
  }
  function putW(kind, real){
    var b = __wheelNode.querySelector('.whl[data-whl="' + kind + '"]');
    if (!b) return;
    var inner = b.querySelector('.whl-in');
    if (!inner || !inner.children.length) return;
    var H = inner.children[0].offsetHeight;
    if (!H) return;
    var shown = kind === 'lh' ? Math.round((real / 1.4) * 10) / 10 : Math.round(real / 1.4);
    var min = kind === 'lh' ? 0.8 : 50, step = kind === 'lh' ? 0.1 : 1;
    var idx = Math.max(0, Math.min(inner.children.length - 1, Math.round((shown - min) / step)));
    b.setAttribute('aria-valuenow', String(real));
    if (Math.abs(b.scrollTop - idx * H) > 1) b.scrollTop = idx * H;
  }
  function syncTools(){
    var p = document.getElementById('zPct'); if(p) p.textContent = Math.round(zoom()*100)+'%';
    var b = document.getElementById('lhBtn'); if(b) b.textContent = '↕ ' + lh().toFixed(2).replace(/0$/,'').replace(/\.$/,'');
    syncWheel();
  }

  /* ---------- رسم الشاشات ---------- */
  function statsBar(){
    return '<div class="stats">'
      + '<span class="stat"><b>'+UNITS.length+'</b> وحدات</span>'
      + '<span class="stat"><b>'+LESSONS.length+'</b> درس</span>'
      + '<span class="stat"><b>'+TOTAL_VID+'</b> شرح مصوّر</span>'
      + '<span class="stat"><b>'+TOTAL_V+'</b> آية</span>'
      + '</div>';
  }

  function renderHome(q){
    renderBar({home:true, search:true, q:q||'', chip:BOOK.title});
    var h = '';
    h += '<section class="banner"><div class="btx">'
      +  '<p class="kick">'+esc(BOOK.sub||'')+'</p>'
      +  '<h1>'+esc(BOOK.title)+'</h1>'
      +  '<p>'+esc(BOOK.grade||'')+'</p>'
      +  statsBar()
      +  (D.demo ? '<div class="demo">نسخة تجريبية — النصوص مؤقتة لعرض الشكل</div>' : '')
      +  '</div><img class="bicon" src="icons/icon-192.png" alt="" width="78" height="78"></section>';
    h += '<h2 class="sech" id="resH" hidden>نتيجة البحث <span class="cnt" id="resCnt"></span></h2>';
    h += '<div class="res" id="res" hidden></div>';
    h += '<div id="homeGrid">';
    h += '<h2 class="sech">الوحدات <span class="cnt">'+UNITS.length+' وحدات</span></h2><div class="grid">';
    UNITS.forEach(function(u){
      h += '<a class="card u-card" href="#/u/'+u.n+'">'
        +  '<span class="badge">'+u.n+'</span>'
        +  '<span class="nm">'+esc(u.title)+'</span>'
        +  '<span class="sd">'+(u.lessons||[]).length+' دروس</span>'
        +  '<span class="arw">افتح الوحدة ‹</span>'
        +  '</a>';
    });
    if(window.QA3UI && window.QA3UI.counts){
      var QC = window.QA3UI.counts;
      h += '<a class="card u-card" href="#/q">'
        +  '<span class="badge">؟</span>'
        +  '<span class="nm">بنك الأسئلة</span>'
        +  '<span class="sd">'+QC.n+' سؤال · '+QC.a+' بإجابة</span>'
        +  '<span class="arw">افتح بنك الأسئلة ‹</span>'
        +  '</a>';
    }
    h += '</div></div>';
    main.innerHTML = h;
    onSearch(q || '');
    renderFoot();
  }

  function renderUnit(un){
    var u = unitOf(un);
    if(!u){ renderHome(''); return; }
    renderBar({chip:'الوحدة '+u.n+' · '+u.title});
    var h = '<section class="banner"><div class="btx">'
      + '<p class="kick">الوحدة '+u.n+'</p>'
      + '<h1>'+esc(u.title)+'</h1>'
      + '<p>'+(u.lessons||[]).length+' دروس</p>'
      + '</div><span class="bignum" aria-hidden="true">'+u.n+'</span></section>';
    h += '<h2 class="sech">الدروس <span class="cnt">'+(u.lessons||[]).length+'</span></h2><div class="grid">';
    (u.lessons||[]).forEach(function(l){
      h += '<a class="card l-card" href="#/l/'+u.n+'/'+l.n+'">'
        +  '<span class="badge">'+l.n+'</span>'
        +  '<span class="tx"><span class="nm">'+esc(l.title)+'</span>'
        +  '<span class="sd">'+((l.elements||[]).length)+' عناصر · '+((l.verses||[]).length)+' آيات</span></span>'
        +  '</a>';
    });
    h += '</div>';
    main.innerHTML = h;
    renderFoot();
  }

  function renderLesson(un, ln){
    var f = lessonOf(un, ln);
    if(!f){ renderHome(''); return; }
    var u = f.u, l = f.l;
    var key = 'u'+u.n+'l'+l.n;
    var read = jget('td3-read', {})[key] || {};
    renderBar({chip:'الوحدة '+u.n+' · '+esc(l.title)});

    var h = '<section class="banner"><div class="btx">'
      + '<p class="kick">الوحدة '+u.n+' · '+esc(u.title)+'</p>'
      + '<h1>'+esc(l.title)+'</h1>';
    if(l.video && l.video.id){
      var mmss = fmtTime(l.video.t);
      h += '<a class="ytbtn" href="https://www.youtube.com/watch?v='+encodeURIComponent(l.video.id)+'&amp;t='+(parseInt(l.video.t,10)||0)+'" target="_blank" rel="noopener">'
        +  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>'
        +  '<span class="lb">اسمع الشرح<small>من الدقيقة '+mmss+'</small></span>'
        +  '</a>';
    }
    h += '</div><img class="bicon" src="icons/icon-192.png" alt="" width="78" height="78"></section>';

    if(D.demo) h += '<div class="demo">نسخة تجريبية — النصوص مؤقتة</div>';
    if(window.QA3UI){ var _qb = window.QA3UI.lessonBtn(u.n, l.n); if(_qb) h += _qb; }

    var FIG = {'u1l2':'cross','u1l3':'names'};
    var figKind = FIG[key] || '';
    if(figKind === 'cross') h += '<div class="tfig" data-tfig="cross"></div>';

    var lx = looseHTML(key);
    h += '<h2 class="sech">محتوى الدرس <span class="cnt">'+((l.elements||[]).length)+' عناصر</span></h2>';
    if(lx) h += '<div class="vbox vloose">'+lx+'</div>';
    (l.elements||[]).forEach(function(e, i){
      var on = !!read[i];
      h += '<article class="el'+(on?' read':'')+'" data-el="'+i+'" role="button" tabindex="0" aria-pressed="'+(on?'true':'false')+'">'
        +  '<h3>'+esc(e.h)+'<span class="tick" aria-hidden="true">✓</span></h3>';
      (e.p||[]).forEach(function(p, pi){
        var ph = paraHTML(p, i, pi);
        h += '<p>'+ph+'</p>';
        var ex = extrasHTML(key, i, pi);
        if(ex || ph.indexOf('class="vref"') > -1) h += '<div class="vbox" data-el="'+i+'" data-p="'+pi+'">'+ex+'</div>';
        if(figKind === 'names' && i === 0 && pi === 0) h += '<div class="tfig" data-tfig="names"></div>';
      });
      h += '</article>';
    });

    var ls = u.lessons||[], i = ls.findIndex(function(x){ return x.n===l.n; });
    h += '<div class="pnav">';
    if(i>0){ var pv=ls[i-1]; h += '<a class="pbtn" href="#/l/'+u.n+'/'+pv.n+'">‹ السابق<span>'+esc(pv.title)+'</span></a>'; }
    if(i<ls.length-1){ var nx=ls[i+1]; h += '<a class="pbtn" href="#/l/'+u.n+'/'+nx.n+'">التالي ›<span>'+esc(nx.title)+'</span></a>'; }
    h += '</div>';

    main.innerHTML = h;
    if(figKind && window.TFIG){ window.TFIG.boot(); }

    Array.prototype.forEach.call(main.querySelectorAll('.el'), function(node){
      function toggle(){
        var k = node.getAttribute('data-el');
        var all = jget('td3-read', {}); all[key] = all[key] || {};
        if(all[key][k]) delete all[key][k]; else all[key][k] = 1;
        jset('td3-read', all);
        node.classList.toggle('read');
        node.setAttribute('aria-pressed', node.classList.contains('read') ? 'true' : 'false');
      }
      function inside(ev){
        var t = ev.target;
        return !!(t && t.closest && t.closest('.vref,.vbox,.tfig'));
      }
      node.addEventListener('click', function(ev){ if(inside(ev)) return; toggle(); });
      node.addEventListener('keydown', function(ev){ if(inside(ev)) return; if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); toggle(); } });
    });
    Array.prototype.forEach.call(main.querySelectorAll('.vref'), function(btn){
      btn.addEventListener('click', function(ev){ ev.stopPropagation(); toggleRef(btn); });
      btn.addEventListener('keydown', function(ev){ ev.stopPropagation(); });
    });
    Array.prototype.forEach.call(main.querySelectorAll('.vbox'), function(b){
      b.addEventListener('click', function(ev){ ev.stopPropagation(); });
    });
    renderFoot();
  }

  function fmtTime(t){
    t = parseInt(t,10)||0;
    var m = Math.floor(t/60), s = t%60;
    if(m >= 60){ var hh = Math.floor(m/60), mm = m%60; return hh+':'+String(mm).padStart(2,'0')+':'+String(s).padStart(2,'0'); }
    return m+':'+String(s).padStart(2,'0');
  }

  function renderAbout(){
    renderBar({chip:'عن التطبيق'});
    var h = '<section class="banner"><div class="btx"><p class="kick">'+esc(BOOK.sub||'')+'</p><h1>'+esc(BOOK.title)+'</h1><p>'+esc(BOOK.grade||'')+'</p>'+statsBar()+'</div><img class="bicon" src="icons/icon-192.png" alt="" width="78" height="78"></section>';
    h += '<div class="about-card">'
      + '<h2>عن التطبيق</h2>'
      + '<img class="about-logo" src="assets/logo.webp" alt="شعار التربية الدينية المسيحية" width="240" height="240">'
      + '<p>تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span> وهدفه مساعدة أبناءنا وبناتنا في الصف الثالث الثانوي لفهم محتوى مادة الدين المسيحي، ويحتوي على '+UNITS.length+' وحدات، و'+LESSONS.length+' فصلًا، و'+TOTAL_EL+' درسًا، و'+TOTAL_V+' آية'+(window.QA3UI && window.QA3UI.counts ? '، و'+window.QA3UI.counts.n+' سؤالًا تفاعليا' : '')+'</p>'
      + '<p>الشرح الصوتي لكل درس من قناة «إصحاح في دقيقة» على يوتيوب، ويفتح على الدقيقة الخاصة بالدرس.</p>'
      + '<p class="meta">'+UNITS.length+' وحدات · '+LESSONS.length+' درس · '+TOTAL_EL+' عنصر · '+TOTAL_V+' آية<br>إصدار البناء: '+esc(BUILD)+'</p>'
      + '</div>';
    main.innerHTML = h;
    renderFoot();
  }

  function renderFoot(){
    if(location.hash === '#/about'){ foot.innerHTML = ''; return; }
    foot.innerHTML = '<a class="aboutlink" href="#/about">عن التطبيق</a>'
      + '<p class="credit">تم تصميم وتطوير هذا التطبيق تحت إشراف <span class="credit-name">القس تاوضروس ربيع ويصا</span> وهدفه مساعدة أبناءنا وبناتنا في الصف الثالث الثانوي لفهم محتوى مادة الدين المسيحي</p>';
  }

  /* ---------- البحث ---------- */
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
  function onSearch(q){
    var box = document.getElementById('res');
    var cnt = document.getElementById('resCnt');
    var rh  = document.getElementById('resH');
    var grid= document.getElementById('homeGrid');
    if(!box || !grid) return;
    var nq = norm(q);
    if(!nq){
      box.hidden = true; box.innerHTML=''; if(rh) rh.hidden = true;
      grid.hidden = false; return;
    }
    grid.hidden = true; box.hidden = false; if(rh) rh.hidden = false;
    var hits = [];
    IDX.forEach(function(rec){ if(rec.hay.indexOf(nq) >= 0) hits.push(rec); });
    if(cnt) cnt.textContent = hits.length + ' نتيجة';
    if(!hits.length){
      box.innerHTML = '<div class="empty">مفيش نتيجة لـ «'+esc(q)+'». جرّب كلمة أقصر أو اسم الدرس.</div>';
      return;
    }
    var h = '';
    hits.slice(0, 60).forEach(function(rec){
      var l = rec.x.l, u = rec.x.u;
      h += '<a class="card r-item" href="#/l/'+u.n+'/'+l.n+'">'
        +  '<span class="rh"><span class="rt">'+markInline(l.title, q)+'</span><span class="ru">'+esc(u.title)+'</span></span>'
        +  '<span class="rs">'+snippet(rec.raw, q)+'</span>'
        +  '</a>';
    });
    box.innerHTML = h;
  }
  /* تمييز أول ظهور للكلمة داخل نص واحد */
  function markInline(text, q){
    text = String(text||'');
    var rx = rxFor(q), m = rx ? rx.exec(text) : null;
    if(!m) return esc(text);
    return esc(text.slice(0, m.index)) + '<mark>' + esc(m[0]) + '</mark>' + esc(text.slice(m.index + m[0].length));
  }
  /* مقتطف: من المحتوى لا من العنوان، ولو الكلمة في العنوان بس نعرض أول فقرة كسياق */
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

  /* ---------- الموجّه ---------- */
  function route(){
    var h = location.hash || '#/';
    var m;
    if((m = h.match(/^#\/u\/(\d+)/))){ renderUnit(parseInt(m[1],10)); }
    else if((m = h.match(/^#\/l\/(\d+)\/(\d+)/))){ renderLesson(parseInt(m[1],10), parseInt(m[2],10)); }
    else if(h === '#/about'){ renderAbout(); }
    else if(h.indexOf('#/q') === 0 && window.QA3UI){ window.QA3UI.route(h); }
    else { renderHome(''); }
    window.scrollTo(0,0);
    measureBar();
  }

  window.addEventListener('hashchange', function(){
    var h = curRoute();
    if(SUPPRESS){ SUPPRESS = false; }
    else { pushHist(h); }
    route();
  });

  /* ---------- الستارة والرجوع ---------- */
  var lastY = 0, ticking = false, hiddenBar = false;
  /* حارس ضد حلقة MutationObserver (١٧ ديسمبر ٢٠٢٦): الكتابة على نفس القيمة بترجّع
     attribute mutation على <html>، فالمراقب بيلفّ. مفيش كتابة إلا لو الرقم اتغيّر فعلًا. */
  function measureBar(){
    var h = bar.offsetHeight + 'px';
    if (root.__hdr === h) return;
    root.__hdr = h;
    root.style.setProperty('--hdr', h);
  }
  function onScroll(){
    if(ticking) return;
    ticking = true;
    requestAnimationFrame(function(){
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var dy = y - lastY;
      if(y > 8) bar.classList.add('scrolled'); else bar.classList.remove('scrolled');
      if(y <= 6){ showBar(); }
      else if(dy > 6 && y > bar.offsetHeight*0.8){ hideBar(); }
      else if(dy < -6){ showBar(); }
      lastY = y;
      toTop.hidden = y < 500;
    });
  }
  function hideBar(){ if(hiddenBar) return; hiddenBar = true; root.classList.add('appbar-hidden'); }
  function showBar(){ if(!hiddenBar) return; hiddenBar = false; root.classList.remove('appbar-hidden'); }

  /* ---------- أحداث عامة ---------- */
  document.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('#backBtn') : null;
    if(b){ e.preventDefault(); backStep(); return; }
  }, true);

  toTop.addEventListener('click', function(){ window.scrollTo({top:0, behavior:'smooth'}); });
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', function(){ measureBar(); showBar(); });

  /* ---------- service worker + «حدث الآن» ---------- */
  var upd = document.getElementById('upd');
  var waitingWorker = null;
  function showUpd(w){ waitingWorker = w; upd.hidden = false; }
  document.getElementById('updBtn').addEventListener('click', function(){
    if(waitingWorker){ waitingWorker.postMessage({type:'SKIP_WAITING'}); }
    else location.reload();
  });
  if('serviceWorker' in navigator){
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
      /* ٢٧ ديسمبر ٢٠٢٦ (أداء): أول تثبيت للـSW مابيحتاجش reload — مفيش نسخة قديمة بنحدّثها. */
      var hadCtl = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function(){
        if(!hadCtl || reloaded) return; reloaded = true; location.reload();
      });
    });
  }

  window.TD3HOST = {render:route, renderBar:renderBar, renderFoot:renderFoot, main:main, nav:nav, esc:esc, toAr:toAr, norm:norm, UNITS:UNITS, LESSONS:LESSONS, BOOK:BOOK, measureBar:measureBar};

  /* ---------- البداية ---------- */
  pushHist(curRoute());
  route();
  setTimeout(measureBar, 300);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) syncTools(); });
})();


/* ===== قاعدة أبونا: آية ٥ سطور أو أقل نصها أحمر، وأكتر من ٥ أسود. المرجع أحمر دايمًا ===== */
(function(){
  var BLOCK  = '.verse .vt, .verse.vgrp .vi, .tfig .tfig-vt';
  var INLINE = '.aq, .ayah';
  function blockLines(e){
    var cs = getComputedStyle(e);
    var lh = parseFloat(cs.lineHeight);
    if(!lh || isNaN(lh)) lh = (parseFloat(cs.fontSize)||16) * 1.4;
    var h = e.getBoundingClientRect().height;
    return h ? h / lh : 0;
  }
  function inlineLines(e){
    try{
      var r = document.createRange();
      r.selectNodeContents(e);
      var rects = r.getClientRects(), tops = {}, n = 0;
      for(var i=0;i<rects.length;i++){
        if(!rects[i].height) continue;
        var t = Math.round(rects[i].top);
        if(!tops[t]){ tops[t] = 1; n++; }
      }
      return n;
    }catch(x){ return 0; }
  }
  function measure(){
    var b = document.querySelectorAll(BLOCK), i, e, n;
    for(i=0;i<b.length;i++){ e=b[i]; n=blockLines(e); if(n) e.classList.toggle('vlong', n>3); }
    var s = document.querySelectorAll(INLINE);
    for(i=0;i<s.length;i++){ e=s[i]; n=inlineLines(e); if(n) e.classList.toggle('aq-long', n>3); }
  }
  var t = null;
  function schedule(){ if(t) clearTimeout(t); t = setTimeout(measure, 80); }
  window.addEventListener('load', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', schedule);
  if(document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(schedule);
  try{ new MutationObserver(schedule).observe(document.documentElement, {attributes:true, attributeFilter:['style','data-theme']}); }catch(e){}
  try{ new MutationObserver(schedule).observe(document.body, {childList:true, subtree:true}); }catch(e){}
  window.measureVerses = schedule;
  schedule();
})();
