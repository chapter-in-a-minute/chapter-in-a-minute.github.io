/* قسم السنكسار داخل «كل القديسين» — ٥٨٩ قديسًا مفلترين، فهرس + أجزاء */
(function(){
  'use strict';
  var ROOT=null, IDX=null, CACHE={}, PER=45, CUR={q:'',m:0};
  var STYLE = `
  :host{display:block;background:#f5efe3;min-height:100dvh;font-family:system-ui,Tahoma,Arial,sans-serif}
  *{box-sizing:border-box}
  .wrap{max-width:1080px;margin:0 auto;padding:14px}
  h1{font-size:26px;margin:6px 0 2px;color:#7a1f2b}
  .sub{color:#6b5d4d;font-size:15px;margin:0 0 14px}
  .box{background:#fff;border:1px solid #e4dbc7;border-radius:16px;padding:14px;margin-bottom:12px}
  .q{width:100%;padding:11px 12px;border:1px solid #d9cbb0;border-radius:12px;font-size:16px;font-family:inherit}
  .chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
  .chip{padding:7px 12px;border-radius:999px;border:1px solid #d9cbb0;background:#fff;color:#7a1f2b;font-size:14px;cursor:pointer;font-family:inherit}
  .chip[aria-pressed="true"]{background:#7a1f2b;color:#fff;border-color:#7a1f2b}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
  a.card{display:block;text-decoration:none;background:#fff;border:1px solid #e4dbc7;border-radius:14px;padding:11px;color:#2b2118}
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
  .empty{padding:24px;text-align:center;color:#6b5d4d}
  body.dark,:host([data-theme="dark"]){background:#161616}

  /* ===== الوضع الليلي (٢٣ ديسمبر ٢٠٢٦) — نفس درجات saints الليلية ===== */
  #synroot[data-theme="dark"],#synroot[data-theme="night"]{color:#ece8dc}
  #synroot[data-theme="dark"] h1,#synroot[data-theme="night"] h1{color:#e07f93}
  #synroot[data-theme="dark"] .sub,#synroot[data-theme="night"] .sub{color:#9fb1b6}
  #synroot[data-theme="dark"] .box,#synroot[data-theme="night"] .box{background:#13242b;border-color:#243e48}
  #synroot[data-theme="dark"] .q,#synroot[data-theme="night"] .q{background:#0f1f26;border-color:#2f4a55;color:#ece8dc}
  #synroot[data-theme="dark"] .q::placeholder,#synroot[data-theme="night"] .q::placeholder{color:#7d9299}
  #synroot[data-theme="dark"] .chip,#synroot[data-theme="night"] .chip{background:#13242b;border-color:#2f4a55;color:#ece8dc}
  #synroot[data-theme="dark"] .chip[aria-pressed="true"],#synroot[data-theme="night"] .chip[aria-pressed="true"]{background:#8d2434;border-color:#8d2434;color:#fff}
  #synroot[data-theme="dark"] a.card,#synroot[data-theme="night"] a.card{background:#13242b;border-color:#243e48;color:#ece8dc}
  #synroot[data-theme="dark"] a.card .nm,#synroot[data-theme="night"] a.card .nm{color:#e07f93}
  #synroot[data-theme="dark"] a.card .dy,#synroot[data-theme="night"] a.card .dy{color:#9fb1b6}
  #synroot[data-theme="dark"] a.card .ct,#synroot[data-theme="night"] a.card .ct{color:#7d9299}
  #synroot[data-theme="dark"] .more,#synroot[data-theme="night"] .more{background:#13242b;border-color:#8d2434;color:#f0c9d1}
  #synroot[data-theme="dark"] .back,#synroot[data-theme="night"] .back{color:#7fc1d3}
  #synroot[data-theme="dark"] .body p,#synroot[data-theme="night"] .body p{color:#ece8dc}
  #synroot[data-theme="dark"] .src,#synroot[data-theme="night"] .src{color:#9fb1b6;border-top-color:#243e48}
  #synroot[data-theme="dark"] .empty,#synroot[data-theme="night"] .empty{color:#9fb1b6}
  #synroot[data-theme="dark"] .hero,#synroot[data-theme="night"] .hero{background:#123039}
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
    if (h) h.style.background = (t === 'dark' || t === 'night') ? '#0c171c' : '#f5efe3';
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
  function renderSaint(i){
    var b = box(); if (!b) return;
    b.innerHTML = '<div class="wrap"><a class="back" href="#/s/">→ كل السنكسار</a><div class="box">… جارٍ التحميل</div></div>';
    var itm = BYI[i];
    loadChunk((itm && itm.ch) ? itm.ch : (Math.floor(i/PER)+1)).then(function(j){
      var s = j[String(i)];
      if (!s) { b.innerHTML = '<div class="wrap"><a class="back" href="#/s/">→ كل السنكسار</a><div class="empty">القديس مش موجود.</div></div>'; return; }
      var paras = String(s.text||'').split(/\n+/).filter(Boolean).map(function(p){ return '<p>'+esc(p)+'</p>'; }).join('');
      /* ٢٤ ديسمبر ٢٠٢٦: كان بيكتب مسار ملف داخلي (saints/4-d-syn.json#m4_8_4) */
      var srcName = (s.source && s.source.name) || (IDX && IDX.source && IDX.source.name) || '';
      var srcUrl = (s.source && s.source.url) || (IDX && IDX.source && IDX.source.url) || '';
      var noSrc = IDX && IDX.noSource && IDX.noSource.indexOf(i) >= 0;   /* نص المدخل مش في الطبعة المنشورة */
      var src = (srcName && !noSrc) ? '<div class="src">المصدر: '+esc(srcName)+(srcUrl ? ' — <a href="'+esc(srcUrl)+'" target="_blank" rel="noopener">الطبعة المنشورة</a>' : '')+'</div>' : '';
      b.innerHTML = '<div class="wrap"><a class="back" href="#/s/">→ كل السنكسار</a>'
        +'<div class="hero"><div class="day">'+esc((s.day&&s.day.label)||'')+'</div><h2>'+esc(s.name||s.title)+'</h2>'
        +(s.kind?'<span class="kind">'+esc(s.kind)+'</span>':'')+'</div>'
        +'<div class="box body">'+(paras||'<p class="empty">المصدر الرسمي لا يذكر نصًا لهذا التذكار.</p>')+src+'</div></div>';
      window.scrollTo(0,0);
    }).catch(function(){ b.innerHTML = '<div class="wrap"><div class="empty">تعذّر تحميل النص. جرّب تاني.</div></div>'; });
  }
  function show(){
    syncTheme();
    var h = location.hash || '';
    if (!/^#\/s/.test(h)) return false;
    index().then(function(){
      var m = h.match(/^#\/s\/c\/(\d+)$/);
      if (m) renderSaint(parseInt(m[1],10)); else renderList();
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
