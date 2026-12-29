/* قسم السنكسار داخل «كل القديسين» — ٥٨٩ قديسًا مفلترين، فهرس + أجزاء */
(function(){
  'use strict';
  var ROOT=null, IDX=null, CACHE={}, PER=45, CUR={q:'',m:0};
  var LINKS=null, RDC={};   /* ٢٥ ديسمبر ٢٠٢٦: خريطة الربط بالكتاب المقدس + كاش قراءات القداس */
  var STYLE = `
  :host{display:block;background:#f5efe3;min-height:100dvh;font-family:"SaintsMarkazi","Geeza Pro","Noto Naskh Arabic","Segoe UI",Tahoma,serif}
  #synroot{--z:1}   /* ٢٥ ديسمبر ٢٠٢٦: زي #bcsec — من غيرها بكر التكبير العام (--z=0.5) كان بيصغّر الاسم لـ24px */
  *{box-sizing:border-box}
  .wrap{max-width:1080px;margin:0 auto;padding:14px}
  h1{font-size:26px;margin:6px 0 2px;color:#7a1f2b}
  .sub{color:#6b5d4d;font-size:15px;margin:0 0 14px}
  .box{background:#fff;border:1px solid #e4dbc7;border-radius:16px;padding:14px;margin-bottom:12px}
  .q{width:100%;padding:11px 12px;border:1px solid #d9cbb0;border-radius:12px;font-size:16px;font-family:inherit}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
  .chip{padding:7px 12px;border-radius:999px;border:1px solid #d9cbb0;background:#fff;color:#7a1f2b;font-size:14px;cursor:pointer;font-family:inherit}
  .chip[aria-pressed="true"]{background:#7a1f2b;color:#fff;border-color:#7a1f2b}
  .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
  @media(min-width:760px){.grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}}
  a.card{display:block;text-decoration:none;background:#fff;border:1px solid rgba(176,141,63,.55);border-radius:14px;padding:11px;color:#2b2118}
  a.card .nm{display:block;font-weight:700;font-size:16px;color:#7a1f2b;margin-bottom:4px}
  a.card .dy{display:block;font-size:13px;color:#6b5d4d}
  a.card .ct{display:block;font-size:12px;color:#7a6a52;margin-top:3px}   /* ٢٥ ديسمبر: كان #8a7a63 = ٤.١٦:١ على الأبيض؛ بقى ٥.٢٤:١ */
  .more{display:block;width:100%;margin-top:12px;padding:12px;border-radius:12px;border:1px solid #7a1f2b;background:#fff;color:#7a1f2b;font-size:16px;font-family:inherit;cursor:pointer}
  .back{display:inline-block;margin-bottom:10px;color:#7a1f2b;text-decoration:none;font-size:15px}
  .hero{background:#0e3440;color:#fff;border-radius:16px;padding:16px;margin-bottom:12px}
  .hero .day{font-size:14px;opacity:.85;margin-bottom:6px}
  .hero h2{margin:0;font-size:24px;color:#fff}
  .hero .kind{display:inline-block;margin-top:8px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.15);font-size:13px}
  .body p{font-size:17px;line-height:1.9;margin:0 0 12px;color:#2b2118}
  .src{font-size:13px;color:#7a6a52;border-top:1px solid #e4dbc7;padding-top:10px;margin-top:14px}   /* ٢٥ ديسمبر: كان #8a7a63 = ٤.١٦:١ على الأبيض؛ بقى ٥.٢٤:١ */
  /* ===== ٢٥ ديسمبر ٢٠٢٦: هيئة صفحة القديس بقت هيئة صفحة الشخصية في الكتاب المقدس ===== */
  .ch-hero{position:relative;overflow:hidden;margin-top:14px;border-radius:26px;padding:26px 22px 24px;color:#fff;background:linear-gradient(140deg,hsl(var(--h,168) 48% 40%),hsl(var(--h,168) 46% 30%));box-shadow:0 10px 30px rgba(0,0,0,.18)}
  .ch-hero .era-tag{position:relative;font-family:var(--head,"BCX Markazi","Geeza Pro",Tahoma,sans-serif);font-size:calc(16.2px*var(--z,1));color:rgba(255,255,255,.82);font-weight:600;line-height:1.4}
  .ch-hero h1{position:relative;font-family:var(--head,"BCX Markazi","Geeza Pro",Tahoma,sans-serif);font-size:calc(48px*var(--z,1));margin:2px 0 10px;line-height:1.35;font-weight:800;color:#fff}
  .cbl{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .cbchip{display:inline-block;background:var(--chip,#f7ecd6);color:var(--ink,#2b2118);border:1px solid var(--line,#e4dbc7);border-radius:999px;padding:3px 12px;font-family:var(--head,"BCX Markazi","Geeza Pro",Tahoma,sans-serif);font-size:calc(15px*var(--z,1));font-weight:600;text-decoration:none;line-height:1.6}
  a.cbchip{color:var(--brand,#7a1f2b)}
  .tabs{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:16px 0 0;padding:0 0 4px}
  .tabs::-webkit-scrollbar{display:none}
  .tab{flex:none;min-height:46px;padding:0 18px;border-radius:999px;border:1.5px solid var(--line,#e4dbc7);background:var(--surface,#fff);color:var(--ink,#2b2118);font-family:var(--head,"BCX Markazi","Geeza Pro",Tahoma,sans-serif);font-weight:700;font-size:calc(17.4px*var(--z,1));cursor:pointer}
  .tab[aria-current="true"]{background:linear-gradient(120deg,hsl(var(--h,168) 40% 24%),hsl(var(--h,168) 42% 32%));border-color:transparent;color:#fff}
  .sec{margin-top:26px}
  .sec h2{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-family:var(--head,"BCX Markazi","Geeza Pro",Tahoma,sans-serif);font-size:calc(24px*var(--z,1));margin:0 0 14px;font-weight:800;color:var(--brand,#7a1f2b)}
  .sec h2::after{content:"";flex:1;height:1px;background:linear-gradient(to left,transparent,var(--line,#e4dbc7))}
  .sec h2 .si{font-size:calc(14.4px*var(--z,1));font-weight:600;color:#7a6a52;font-family:inherit}
  .facts{background:var(--surface,#fff);border:1px solid var(--line,#e4dbc7);border-radius:18px;box-shadow:0 2px 10px rgba(0,0,0,.06);overflow:hidden}
  .fact{padding:12px 18px;border-top:1px solid var(--line,#e4dbc7)}
  .fact:first-child{border-top:0}
  .fact .l{font-family:var(--head,"BCX Markazi","Geeza Pro",Tahoma,sans-serif);font-size:calc(15.6px*var(--z,1));font-weight:700;color:var(--brand,#7a1f2b);line-height:1.5}
  .fact .v{font-size:calc(21px*var(--z,1));line-height:1.7}
  .fact .v p{margin:0 0 10px}
  .fact .v p:last-child{margin-bottom:0}
  .vn{font-size:.7em;color:#7a6a52;font-weight:700;margin-inline-end:6px;vertical-align:.15em}
  .story p{font-size:calc(21px*var(--z,1));line-height:1.75;margin:0 0 18px;color:var(--ink,#2b2118)}
  .story p:last-child{margin-bottom:0}
  .rdsrc{font-size:calc(13.8px*var(--z,1));color:#7a6a52;margin:10px 0 0}
  .empty{padding:24px;text-align:center;color:#6b5d4d}
  body.dark,:host([data-theme="dark"]){background:#161616}

  /* ===== الوضع الليلي (٢٣ ديسمبر ٢٠٢٦) — نفس درجات saints الليلية ===== */
  #synroot[data-theme="dark"],#synroot[data-theme="night"]{color:#ece8dc}
  #synroot[data-theme="dark"] h1,#synroot[data-theme="night"] h1{color:#F2E7D8}
  #synroot[data-theme="dark"] .sub,#synroot[data-theme="night"] .sub{color:#9fb1b6}
  #synroot[data-theme="dark"] .box,#synroot[data-theme="night"] .box{background:#13242b;border-color:#243e48}
  #synroot[data-theme="dark"] .q,#synroot[data-theme="night"] .q{background:#0f1f26;border-color:#2f4a55;color:#ece8dc}
  #synroot[data-theme="dark"] .q::placeholder,#synroot[data-theme="night"] .q::placeholder{color:#7d9299}
  #synroot[data-theme="dark"] .chip,#synroot[data-theme="night"] .chip{background:#13242b;border-color:#2f4a55;color:#ece8dc}
  #synroot[data-theme="dark"] .chip[aria-pressed="true"],#synroot[data-theme="night"] .chip[aria-pressed="true"]{background:#8d2434;border-color:#8d2434;color:#fff}
  #synroot[data-theme="dark"] a.card,#synroot[data-theme="night"] a.card{background:#13242b;border-color:rgba(217,179,106,.45);color:#ece8dc}
  #synroot[data-theme="dark"] a.card .nm,#synroot[data-theme="night"] a.card .nm{color:#F2E7D8}
  #synroot[data-theme="dark"] a.card .dy,#synroot[data-theme="night"] a.card .dy{color:#9fb1b6}
  #synroot[data-theme="dark"] a.card .ct,#synroot[data-theme="night"] a.card .ct{color:#7d9299}
  #synroot[data-theme="dark"] .more,#synroot[data-theme="night"] .more{background:#13242b;border-color:rgba(232,201,138,.55);color:#FFF9F2}
  #synroot[data-theme="dark"] .back,#synroot[data-theme="night"] .back{color:#7fc1d3}
  #synroot[data-theme="dark"] .body p,#synroot[data-theme="night"] .body p{color:#ece8dc}
  #synroot[data-theme="dark"] .src,#synroot[data-theme="night"] .src{color:#9fb1b6;border-top-color:#243e48}
  #synroot[data-theme="dark"] .empty,#synroot[data-theme="night"] .empty{color:#9fb1b6}
  #synroot[data-theme="dark"] .hero,#synroot[data-theme="night"] .hero{background:#123039}
  #synroot[data-theme="dark"] .tab,#synroot[data-theme="night"] .tab{background:#13242b;border-color:#2f4a55;color:#ece8dc}
  #synroot[data-theme="dark"] .tab[aria-current="true"],#synroot[data-theme="night"] .tab[aria-current="true"]{color:#fff}
  #synroot[data-theme="dark"] .facts,#synroot[data-theme="night"] .facts{background:#13242b;border-color:#243e48;box-shadow:none}
  #synroot[data-theme="dark"] .fact,#synroot[data-theme="night"] .fact{border-top-color:#243e48}
  #synroot[data-theme="dark"] .fact .v,#synroot[data-theme="dark"] .story p,#synroot[data-theme="night"] .fact .v,#synroot[data-theme="night"] .story p{color:#ece8dc}
  #synroot[data-theme="dark"] .fact .l,#synroot[data-theme="dark"] .sec h2,#synroot[data-theme="night"] .fact .l,#synroot[data-theme="night"] .sec h2{color:#EAC77D}
  #synroot[data-theme="dark"] .cbchip,#synroot[data-theme="night"] .cbchip{background:#1d343d;color:#ece8dc;border-color:#2f4a55}
  #synroot[data-theme="dark"] a.cbchip,#synroot[data-theme="night"] a.cbchip{color:#7fc1d3}
  #synroot[data-theme="dark"] .sec h2 .si,#synroot[data-theme="dark"] .vn,#synroot[data-theme="dark"] .rdsrc,#synroot[data-theme="night"] .sec h2 .si,#synroot[data-theme="night"] .vn,#synroot[data-theme="night"] .rdsrc{color:#9fb1b6}

  /* ═══ طبقة القالب الجديد (v2) — المرحلة ٥ · M3 · ٢٩ ديسمبر ٢٠٢٦ ═══
     الشكل بس. التوكنز بترث من /shared/ui/tokens.css جوه الشادو:
     كانفس #FAF7F1 · نص #241C1A · إجراء #76263A · حد #E5DBD2،
     وليلي #171514 / #24201E / #FAF4E9 / #FFB5C4. */
  :host{background:var(--c-canvas,#FAF7F1)}
  #synroot{color:var(--c-text,#241C1A)}
  #synroot h1{color:var(--c-text,#241C1A);font-size:26px;line-height:1.5;font-weight:700}
  #synroot .sub{color:var(--c-secondary,#655852);font-size:16px}
  #synroot .box{background:var(--c-surface,#fff);border:1px solid var(--c-divider,#E5DBD2);border-radius:12px;box-shadow:none}
  #synroot .q{background:var(--c-surface,#fff);border:1px solid var(--c-divider,#E5DBD2);color:var(--c-text,#241C1A);font-size:16px;min-height:44px}
  #synroot .q::placeholder{color:var(--c-secondary,#655852)}
  #synroot .chip{background:var(--c-surface,#fff);border:1px solid var(--c-divider,#E5DBD2);color:var(--c-text,#241C1A);font-size:16px;font-weight:600;min-height:44px}
  #synroot .chip[aria-pressed="true"]{background:var(--c-action,#76263A);border-color:var(--c-action,#76263A);color:#fff}
  #synroot a.card{background:var(--c-surface,#fff);border:1px solid var(--c-divider,#E5DBD2);border-radius:12px;box-shadow:none;color:var(--c-text,#241C1A)}
  #synroot a.card .nm{color:var(--c-text,#241C1A);font-size:17px;font-weight:600;line-height:1.6}
  #synroot a.card .dy{color:var(--c-secondary,#655852);font-size:14px}
  #synroot a.card .ct{color:var(--c-secondary,#655852);font-size:14px}
  #synroot .more{background:transparent;border:1px solid var(--c-divider,#E5DBD2);color:var(--c-action,#76263A);font-weight:600}
  #synroot .back{color:var(--c-action,#76263A);border:1px solid var(--c-divider,#E5DBD2);border-radius:999px;min-height:44px;display:inline-flex;align-items:center;padding:0 16px;text-decoration:none;font-size:16px;font-weight:600}
  #synroot .hero{background:var(--c-surface,#fff);color:var(--c-text,#241C1A);border:1px solid var(--c-divider,#E5DBD2);border-radius:12px;box-shadow:none}
  #synroot .hero h2{color:var(--c-text,#241C1A);font-size:21px}
  #synroot .hero .day,#synroot .hero .kind{color:var(--c-secondary,#655852);background:transparent;border:1px solid var(--c-divider,#E5DBD2)}
  #synroot .body p{color:var(--c-text,#241C1A);font-size:22px;line-height:1.9}
  #synroot .src{color:var(--c-secondary,#655852);border-top:1px solid var(--c-divider,#E5DBD2);font-size:14px}
  #synroot .ch-hero{background:var(--c-surface,#fff);color:var(--c-text,#241C1A);border:1px solid var(--c-divider,#E5DBD2);border-radius:12px;box-shadow:none;padding:18px 16px;overflow:visible}
  #synroot .ch-hero .era-tag{color:var(--c-secondary,#655852);font-size:14px;font-weight:600}
  #synroot .ch-hero h1{color:var(--c-text,#241C1A);font-size:26px;line-height:1.5;font-weight:700;margin:2px 0 10px}
  #synroot .cbchip{background:transparent;border:1px solid var(--c-divider,#E5DBD2);color:var(--c-secondary,#655852);font-size:14px;font-weight:500;min-height:32px;display:inline-flex;align-items:center;padding:2px 12px}
  #synroot a.cbchip{color:var(--c-action,#76263A);border-color:var(--c-action,#76263A)}
  #synroot .tab{background:var(--c-surface,#fff);border:1px solid var(--c-divider,#E5DBD2);color:var(--c-text,#241C1A);font-size:16px;font-weight:600;min-height:44px}
  #synroot .tab[aria-current="true"]{background:var(--c-selected,#F4E6E9);border-color:var(--c-action,#76263A);color:var(--c-action,#76263A)}
  #synroot .sec h2{color:var(--c-text,#241C1A);font-size:21px;font-weight:700}
  #synroot .sec h2 .si{color:var(--c-secondary,#655852);font-size:14px;font-weight:500}
  #synroot .sec h2::after{background:var(--c-divider,#E5DBD2)}
  #synroot .facts{background:var(--c-surface,#fff);border:1px solid var(--c-divider,#E5DBD2);border-radius:12px;box-shadow:none}
  #synroot .fact{border-top:1px solid var(--c-divider,#E5DBD2)}
  #synroot .fact .l{color:var(--c-secondary,#655852);font-size:14px;font-weight:600}
  #synroot .fact .v{color:var(--c-text,#241C1A);font-size:22px;line-height:1.9}
  #synroot .story p{color:var(--c-text,#241C1A);font-size:22px;line-height:1.9}
  #synroot .vn,#synroot .rdsrc{color:var(--c-secondary,#655852)}
  #synroot .empty{color:var(--c-secondary,#655852)}
  #synroot :focus-visible{outline:3px solid var(--c-focus,#005D89);outline-offset:2px;border-radius:8px}
  @media (prefers-reduced-motion:reduce){#synroot *{transition-duration:0s!important}}
  `;
  function host(){
    if (ROOT) return ROOT;
    var h = document.getElementById('synsec');
    if (!h) return null;
    ROOT = h.shadowRoot || h.attachShadow({mode:'open'});
    if (!ROOT.querySelector('#synroot')) ROOT.innerHTML = '<style>'+STYLE+'</style><div id="synroot"></div>';
    return ROOT;
  }
  function box(){ var r = host(); return r ? r.getElementById('synroot') : null; }
  /* الثيم على html مش body — أي قاعدة على body[data-theme] ميتة */
  function syncTheme(){
    var r = host(); if (!r) return;
    var el = r.getElementById('synroot');
    var t = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || '';
    if (el) { if (t) el.setAttribute('data-theme', t); else el.removeAttribute('data-theme'); }
    var h = document.getElementById('synsec');
    if (h) h.style.background = (t === 'dark' || t === 'night') ? 'var(--c-canvas,#171514)' : 'var(--c-canvas,#FAF7F1)';
  }
  if (window.MutationObserver) {
    new MutationObserver(syncTheme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme','class']});
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  /* ٢٤ ديسمبر ٢٠٢٦: تطبيع عربي للبحث المحلي — «انطونيوس» تلاقي «أنطونيوس»، و«شنوده» تلاقي «شنودة» */
  var DIA = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  function normAr(s){
    s = String(s==null?'':s).replace(DIA,'');
    s = s.replace(/[أإآٱٲٳ]/g,'ا').replace(/[ىيئ]/g,'ي').replace(/[ؤ]/g,'و').replace(/[ة]/g,'ه');
    s = s.replace(/([\u0621-\u064A])\1+/g,'$1');
    return s.replace(/[^\u0600-\u06FF\w\s]/g,' ').replace(/\s+/g,' ').trim();
  }
  function keyAr(s){
    var w = normAr(s).split(' '), o = [], i, x;
    for (i=0;i<w.length;i++){ x = w[i]; if (x.length>3 && x.slice(0,2)==='ال') x = x.slice(2); o.push(x); }
    return o.join(' ');
  }
  /* ٢٨ ديسمبر ٢٠٢٦ (مراجعة الخريطة): مصدر واحد للربط هو 1-d-links2.json.
     الخريطة القديمة 1-d-links.json كانت بتحوّل لمسار #/c/<c###> اللي مبقاش له راوت
     في التطبيق (الراوت الحالي #/b/c/<key>)، فالشيب بتاعها كان بيرجع لقسم الكتاب
     المقدس بدل صفحة الشخص — اتشال هو والملف. المدخل الجماعي (أكتر من شخصية) بقى
     له شيب لكل شخصية باسمها. */
  function links(){
    if (LINKS) return Promise.resolve(LINKS);
    return fetch('1-d-links2.json', {cache:'no-cache'}).then(function(r){ return r.ok ? r.json() : {}; }).then(function(j){
      var rev = {};
      Object.keys(j||{}).forEach(function(k){ (j[k]||[]).forEach(function(x){
        var id = String(x.i);
        if (!rev[id]) rev[id] = [];
        for (var q=0;q<rev[id].length;q++) if (rev[id][q].k === k) return;
        rev[id].push({k:k, n:x.kn||''});
      }); });
      LINKS = rev; return rev;
    }).catch(function(){ LINKS = {}; return LINKS; });
  }
  function loadReadings(m){
    if (RDC[m]) return Promise.resolve(RDC[m]);
    return fetch('syn-r'+String(m).padStart(2,'0')+'.json', {cache:'no-cache'}).then(function(r){ if (!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ RDC[m]=j; return j; });
  }
  function loadChunk(c){
    if (CACHE[c]) return Promise.resolve(CACHE[c]);
    return fetch('syn-c'+String(c).padStart(2,'0')+'.json').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ CACHE[c]=j; return j; });
  }
  function index(){
    if (IDX) return Promise.resolve(IDX);
    return fetch('syn-index.json').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ IDX=j; PER=j.per||45; BYI={}; (j.items||[]).forEach(function(it){ BYI[it.i]=it; }); return j; });
  }
  function filtered(){
    var q = keyAr(CUR.q.trim());
    return IDX.items.filter(function(it){
      if (CUR.m && it.d.month !== CUR.m) return false;
      if (q && keyAr(it.n).indexOf(q) < 0 && keyAr(it.p||'').indexOf(q) < 0) return false;
      return true;
    });
  }
  var BYI = {};
  var shown = 0;
  function cards(list){
    return list.map(function(it){
      return '<a class="card" href="#/s/c/'+it.i+'"><span class="nm">'+esc(it.n)+'</span>'
        +'<span class="dy">'+esc(it.d.label)+'</span>'+(it.c?'<span class="ct">'+esc(it.c)+'</span>':'')+'</a>';
    }).join('');
  }
  function renderList(){
    var b = box(); if (!b || !IDX) return;
    var list = filtered(); shown = Math.min(60, list.length);
    var months = [];
    for (var m=1;m<=13;m++){
      var f = IDX.items.filter(function(x){return x.d.month===m;})[0];
      if (!f) continue;
      months.push('<button class="chip" data-m="'+m+'" aria-pressed="'+(CUR.m===m)+'">'+esc(f.d.month_ar)+'</button>');
    }
    b.innerHTML = '<div class="wrap"><h1>السنكسار</h1>'
      +'<p class="sub">'+IDX.count+' ذكرى من السنكسار في السنة القبطية'+(IDX.linked?' · '+IDX.linked+' منها لقديسين لهم بطاقة في قسم الكتاب المقدس':'')+'</p>'
      +'<div class="box"><input class="q" id="q" type="search" placeholder="دوّر باسم القديس…" value="'+esc(CUR.q)+'">'
      +'<div class="chips"><button class="chip" data-m="0" aria-pressed="'+(CUR.m===0)+'">كل الشهور</button>'+months.join('')+'</div></div>'
      +'<div class="grid" id="g">'+cards(list.slice(0,shown))+'</div>'
      +(list.length>shown?'<button class="more" id="more">المزيد · '+list.length+' قديسًا</button>':'')
      +(list.length===0?'<div class="empty">مفيش نتايج بالاسم ده.</div>':'')+'</div>';
    var q = b.querySelector('#q');
    if (q) q.addEventListener('input', function(){ CUR.q = this.value; renderList(); var el=box().querySelector('#q'); if(el){el.focus(); el.selectionStart=el.value.length;} });
    Array.prototype.forEach.call(b.querySelectorAll('.chip'), function(c){
      c.addEventListener('click', function(){ CUR.m = parseInt(this.getAttribute('data-m'),10)||0; renderList(); });
    });
    var more = b.querySelector('#more');
    if (more) more.addEventListener('click', function(){
      var g = box().querySelector('#g'); var next = list.slice(shown, shown+60); shown += next.length;
      g.insertAdjacentHTML('beforeend', cards(next));
      if (shown >= list.length) this.remove(); else this.textContent = 'المزيد · '+list.length+' قديسًا';
    });
  }
  /* ===== ٢٥ ديسمبر ٢٠٢٦: صفحة القديس بهيئة صفحة الشخصية ===== */
  var HUE = 168;   /* نفس درجة هيرو بطاقة الشخصية */
  function parN(n){ return n===1?'فقرة واحدة':n===2?'فقرتان':(n>=3&&n<=10)?n+' فقرات':n+' فقرة'; }
  function cleanRef(r){
    return String(r||'').split(' \u00b7 ').map(function(part){
      var m = part.match(/^(.*?)\s*(\d+)\s*:\s*\2\s*:\s*(.+)$/);
      if (m) part = m[1].trim() + ' ' + m[2] + ': ' + m[3].trim();
      return part.replace(/,/g, '\u060c');
    }).join(' \u00b7 ');
  }
  function verseLines(vs){
    return (vs||[]).map(function(v){ return '<p><span class="vn">'+esc(v[0])+'</span> '+esc(v[1])+'</p>'; }).join('');
  }
  function readingFact(label, r){
    if (!r) return '';
    var body = verseLines(r.verses) || '<p>نص القراءة مش متاح.</p>';
    return '<div class="fact"><div class="l">'+esc(label)+' · '+esc(cleanRef(r.ref))+'</div><div class="v">'+body+'</div></div>';
  }
  function paintReadings(sec, month, dayNum){
    sec.innerHTML = '<div class="facts"><div class="fact"><div class="v">… جارٍ تحميل القراءات</div></div></div>';
    loadReadings(month).then(function(j){
      var e = (j.days||{})[String(dayNum)];
      if (!e) { sec.innerHTML = '<div class="facts"><div class="fact"><div class="v">قراءات اليوم ده مش متاحة.</div></div></div>'; return; }
      var others = (e.all||[]).filter(function(x){ return x.label !== 'المزمور' && x.label !== 'الإنجيل'; });
      var html = '<div class="facts">' + readingFact('المزمور', e.psalm) + readingFact('الإنجيل', e.gospel) + '</div>';
      if (others.length) html += '<p class="rdsrc">باقي قراءات القداس: ' + others.map(function(x){ return esc(x.label + ' — ' + cleanRef(x.ref)); }).join(' · ') + '</p>';
      html += '<p class="rdsrc">قراءات قداس يوم ' + esc(e.label || '') + '، سنة ' + esc(j.year_label || '') + ' — من قطمارس الكنيسة القبطية، والنص من ترجمة فان دايك.</p>';
      sec.innerHTML = html;
    }).catch(function(){
      sec.innerHTML = '<div class="facts"><div class="fact"><div class="v">القراءات مش محمّلة على الجهاز. اتصل بالإنترنت مرة واحدة وهتنزل.</div></div></div>';
    });
  }
  function renderSaint(i){
    var b = box(); if (!b) return;
    b.innerHTML = '<div class="wrap"><a class="back" href="#/s/">→ كل السنكسار</a><div class="box">… جارٍ التحميل</div></div>';
    var itm = BYI[i];
    Promise.all([loadChunk((itm && itm.ch) ? itm.ch : (Math.floor(i/PER)+1)), links()]).then(function(res){
      var j = res[0], rev = res[1] || {};
      var s = j[String(i)];
      if (!s) { b.innerHTML = '<div class="wrap"><a class="back" href="#/s/">→ كل السنكسار</a><div class="empty">القديس مش موجود.</div></div>'; return; }
      var parasArr = String(s.text||'').split(/\n+/).filter(Boolean);
      var story = parasArr.map(function(p){ return '<p>'+esc(p)+'</p>'; }).join('');
      var srcName = (s.source && s.source.name) || (IDX && IDX.source && IDX.source.name) || '';
      var srcUrl = (s.source && s.source.url) || (IDX && IDX.source && IDX.source.url) || '';
      var noSrc = IDX && IDX.noSource && IDX.noSource.indexOf(i) >= 0;
      var srcHtml = (srcName && !noSrc)
        ? 'المصدر: '+esc(srcName)+(srcUrl ? ' — <a href="'+esc(srcUrl)+'" target="_blank" rel="noopener">الطبعة المنشورة</a>' : '')
        : 'المصدر الرسمي لا يذكر نصًا لهذا التذكار.';
      var day = s.day || (itm && itm.d) || {};
      var month = day.month || 1, dayNum = day.day || 1;
      var bks = rev[String(i)] || [];
      var chips = '';
      if (s.kind) chips += '<span class="cbchip">'+esc(s.kind)+'</span>';
      chips += '<span class="cbchip">'+parN(parasArr.length||0)+'</span>';
      if (bks.length === 1) chips += '<a class="cbchip" href="#/b/c/'+esc(bks[0].k)+'">بطاقته في الكتاب المقدس</a>';
      else bks.forEach(function(x){ chips += '<a class="cbchip" href="#/b/c/'+esc(x.k)+'">في الكتاب المقدس · '+esc(x.n || x.k)+'</a>'; });
      b.innerHTML = '<div class="wrap"><a class="back" href="#/s/">→ كل السنكسار</a>'
        +'<div class="ch-hero" style="--h:'+HUE+'"><div class="era-tag">'+esc(day.label||'')+'</div>'
        +'<h1>'+esc(s.name||s.title||'')+'</h1><span class="cbl">'+chips+'</span></div>'
        +'<nav class="tabs" id="tabs" aria-label="أقسام الصفحة">'
        +'<button class="tab" type="button" data-t="text" aria-current="true">النص</button>'
        +'<button class="tab" type="button" data-t="read" aria-current="false">القراءات</button>'
        +'<button class="tab" type="button" data-t="src" aria-current="false">المصادر</button></nav>'
        +'<section class="sec" data-sec="text"><div class="story">'+(story||'<p>المصدر الرسمي لا يذكر نصًا لهذا التذكار.</p>')+'</div></section>'
        +'<section class="sec" data-sec="read" hidden><h2><span class="st">القراءات</span><small class="si">قراءات قداس يومه</small></h2><div id="rdbox"></div></section>'
        +'<section class="sec" data-sec="src" hidden><h2><span class="st">المصادر</span><small class="si">الطبعة والمرجع</small></h2><div class="facts"><div class="fact"><div class="v">'+srcHtml+'</div></div></div></section>'
        +'</div>';
      var tabs = b.querySelectorAll('.tab');
      Array.prototype.forEach.call(tabs, function(t){
        t.addEventListener('click', function(){
          var id = this.getAttribute('data-t');
          Array.prototype.forEach.call(tabs, function(x){ x.setAttribute('aria-current', x === this ? 'true' : 'false'); }, this);
          Array.prototype.forEach.call(b.querySelectorAll('section.sec'), function(sc){ sc.hidden = sc.getAttribute('data-sec') !== id; });
          var rb = b.querySelector('#rdbox');
          if (id === 'read' && rb && !rb.getAttribute('data-done')) { rb.setAttribute('data-done','1'); paintReadings(rb, month, dayNum); }
        });
      });
      window.scrollTo(0,0);
    }).catch(function(){ b.innerHTML = '<div class="wrap"><div class="empty">تعذّر تحميل النص. جرّب تاني.</div></div>'; });
  }
  function show(){
    syncTheme();
    var h = location.hash || '';
    if (!/^#\/s/.test(h)) return false;
    index().then(function(){
      var m = h.match(/^#\/s\/c\/(\d+)$/);
      if (m) { renderSaint(parseInt(m[1],10)); return; }
      /* ٢٥ ديسمبر ٢٠٢٦: #/s/<معرّف التذكار> (زي m1_1_2) كان بيرجع للفهرس — بقى يفتح التذكار نفسه */
      var m2 = h.match(/^#\/s\/([A-Za-z0-9_\-]+)$/);
      if (m2) {
        var hit = (IDX && IDX.items || []).filter(function(x){ return x.id === m2[1]; })[0];
        if (hit) { renderSaint(hit.i); return; }
      }
      renderList();
    });
    window.scrollTo(0,0);
    return true;
  }
  function sync(){
    var h = location.hash||'', isS = /^#\/s/.test(h), isB = /^#\/b/.test(h);
    var el = document.getElementById('synsec'), app = document.getElementById('app'), bc = document.getElementById('bcsec');
    if (!el) return false;
    el.hidden = !isS;
    if (bc) bc.hidden = !isB;
    if (app) app.hidden = isS || isB;
    document.body.classList.toggle('syn-mode', isS);
    document.body.classList.toggle('bc-mode', isB);
    document.body.classList.toggle('bc-page', isB && /^#\/b\/c\//.test(h));
    var sw = document.getElementById('secswitch');
    if (sw) Array.prototype.forEach.call(sw.querySelectorAll('a'), function(a){
      a.setAttribute('aria-current', a.getAttribute('data-s') === (isS ? 's' : 'b') ? 'true' : 'false');
    });
    return isS;
  }
  window.addEventListener('hashchange', function(){ if (sync()) show(); });
  window.addEventListener('load', function(){
    syncTheme();
    if (!location.hash) location.hash = '#/b/';
    if (sync()) show();
  });
  window.__SYN_SYNC__ = sync;
})();
