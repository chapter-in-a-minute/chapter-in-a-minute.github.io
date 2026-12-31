/* قسم الكتاب المقدس داخل كل القديسين — ريندرر bible-characters متوصّل بالفهرس والأجزاء */
(function(){
  var D = {}, K = [], P = {}, HEAD = '', IX = {}, loaded = {}, BASE = '';
  var ALIAS = {};
  /* ٣١ ديسمبر ٢٠٢٦: بصمة النشر في كل طلب بيانات — الكاش مايفضلش يخدم فهرس قديم */
  var BUILD = (function(){ var m = document.querySelector('meta[name="app-build"]'); return m ? (m.getAttribute('content')||'') : ''; })();
  function vq(u){ return BUILD ? (u + (u.indexOf('?')<0?'?':'&') + 'v=' + encodeURIComponent(BUILD)) : u; }
  var LINKS_BY_K = {};   /* ٢٥ ديسمبر ٢٠٢٦: خريطة الربط بالسنكسار (شخصية ← تذكارات) */
  var DEPTH = {chars:{},syn:{}};   /* ٢٥ ديسمبر ٢٠٢٦: هدف الشخصية → الاتجاه → العناصر */
  var HOST = null, ROOT = null;
  function mount(){
    if (ROOT) return ROOT;
    var host = document.getElementById('bcsec');
    if (!host) return null;
    HOST = host;
    ROOT = host.shadowRoot || host.attachShadow({mode:'open'});
    if (!ROOT.querySelector('.bcroot')) {
      var V = (document.querySelector('meta[name="app-build"]') || {}).content || '';
      ROOT.innerHTML = '<link rel="stylesheet" href="' + BASE + 'bc.css?v=' + V + '">'
        + '<style>:host{display:block;background:#f5efe3;min-height:100dvh}</style>'
        + '<style>'
        + '#bcsec .gpts{margin:8px 0 0;padding-inline-start:20px}'
        + '#bcsec .gpts li{margin:0 0 6px;font-size:calc(21px*var(--z));line-height:1.6}'
        + '#bcsec .dwhy{opacity:.85}'
        + '#bcsec .ev{background:var(--es);border-inline-start:4px solid var(--gold);border-radius:12px;padding:10px 14px;font-size:calc(20px*var(--z));line-height:1.7;margin:0 0 10px}'
        + '#bcsec .evr{font-weight:700;white-space:nowrap}'
        + '#bcsec .fb{font-weight:800;margin:10px 0 0;font-family:var(--head);font-size:calc(18px*var(--z))}'
        + '#bcsec .fb::before{content:"—” "}'
        + '#bcsec .sec h2 .st{color:#1d5a4e}'
        + '#bcsec[data-theme="dark"] .sec h2 .st{color:#fff}'
        + '#bcsec .sec h2 .si{color:#5c4c3c}'
        + '#bcsec[data-theme="dark"] .sec h2 .si{color:#b9c9cf}'
        /* ٢٥ ديسمبر ٢٠٢٦: الليلي كان بيسيب الكروت كريمي والنص فاتح (تباين ١٫٠٣) */
        + ':host([data-theme="dark"]){background:#0c171c!important}'
        + '#bcsec[data-theme="dark"]{--bg:#0c171c;--surface:#13242b;--card:#13242b;--ink:#ece8dc;--ink2:#9fb1b6;--line:#243e48;--gold:#e5bd6a;--goldsoft:#2f2a18;--chip:#1d343d}'
        + '#bcsec[data-theme="dark"] .card{background:#13242b!important;border-color:#243e48!important;border-top-color:#2b4a55!important}'
        + '#bcsec[data-theme="dark"] .card .nm{color:#f3ece0!important}'
        + '#bcsec[data-theme="dark"] .card .bk{color:#e4c68b!important}'
        + '#bcsec[data-theme="dark"] .tn{--es:#16232a;--e:hsl(var(--h) 40% 24%);--e2:hsl(var(--h) 42% 32%);--et:hsl(var(--h) 62% 72%)}'
        + '#bcsec .back{background:#fff!important;border:1px solid rgba(176,141,63,.55)!important;color:#6d2230!important;border-radius:999px!important;min-height:44px!important;display:inline-flex!important;align-items:center!important;padding:0 16px!important;text-decoration:none!important;font-weight:700!important}'
        + '#bcsec[data-theme="dark"] .back{background:#13242b!important;border-color:rgba(217,179,106,.45)!important;color:#f3ece0!important}'
        + '</style>'
        + '<div class="bcroot" id="bcsec"></div>';
      syncTheme();
    }
    syncTheme();
    return ROOT;
  }
  function box(){ var r = mount(); return r ? r.getElementById('bcsec') : null; }
  function hideUp(){
    var all = document.querySelectorAll('body *');
    for (var i=0;i<all.length;i++){
      var e = all[i];
      if (e.children.length===0 && e.textContent && e.textContent.trim()==='\u2191') e.style.display='none';
    }
  }
  function syncTheme(){
    var r = ROOT; if (!r) return;
    var el = r.getElementById('bcsec'); if (!el) return;
    var t = document.documentElement.getAttribute('data-theme') || document.body.getAttribute('data-theme') || '';
    if (t) el.setAttribute('data-theme', t); else el.removeAttribute('data-theme');
    /* ٢٥ ديسمبر ٢٠٢٦: الثيم على الـhost كمان — :host([data-theme=dark]) بتحكم خلفية الشادو */
    if (HOST) { if (t) HOST.setAttribute('data-theme', t); else HOST.removeAttribute('data-theme'); }
    /* خلفية القسم: الـ:host مكتوب عليها #f5efe3 inline، فليل كانت بتفضل كريمي والنص الفاتح عليها مش مقروء */
    if (HOST) HOST.style.background = (t === 'dark' || t === 'night') ? '#0c171c' : '#f5efe3';
  }
  var ready = fetch(vq(BASE + 'bc-index.json'), {cache:'no-cache'}).then(function(r){ return r.json(); }).then(function(j){
    D = j.meta || {}; D.books_n = D.books_n; HEAD = D.head || '';
    K = j.keys || [];
    (j.items||[]).forEach(function(it){ IX[it.k] = it; });
    ALIAS = j.alias || {};
    (j.keys||[]).forEach(function(k){ var it = IX[k]; P[k] = { name: it.n, kick: it.k2, epi: it.e, g: it.g, __c: it.c }; });
    /* ٢٥ ديسمبر ٢٠٢٦: خريطة السنكسار — ١٠.٧KB، بتتحمّل مع الفهرس فالصفحة بتفتح بلينكاتها */
    return fetch(vq(BASE + '1-d-links2.json'), {cache:'no-cache'}).then(function(r){ return r.ok ? r.json() : {}; })
      .then(function(L){ LINKS_BY_K = L || {}; return j; })
      .catch(function(){ LINKS_BY_K = {}; return j; })
      .then(function(j){ return fetch(vq(BASE + '1-e-depth.json'), {cache:'no-cache'}).then(function(r){ return r.ok ? r.json() : null; })
        .then(function(d){ if (d && d.chars) DEPTH = d; return j; }).catch(function(){ return j; }); });
  });
  function chunkOf(k){ return IX[k] ? IX[k].c : 0; }
  function loadChunk(c){
    if (!c) return Promise.reject(new Error('no chunk'));
    if (loaded[c]) return loaded[c];
    var name = vq(BASE + 'bc-c' + String(c).padStart(2, '0') + '.json');
    var p = fetch(name, {cache:'no-cache'}).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
      .then(function(part){ Object.keys(part).forEach(function(k){ P[k] = part[k]; }); return part; });
    /* ٢٥ ديسمبر ٢٠٢٦: فشل التحميل كان بيفضل متكاش في loaded[] فالطلب التالي يرجع نفس الفشل */
    p.catch(function(){ try { delete loaded[c]; } catch(e) { loaded[c] = null; } });
    loaded[c] = p;
    return loaded[c];
  }
  /* ٢٥ ديسمبر ٢٠٢٦: إعادة محاولة تلقائية (مرتين، ٤٠٠ms بينهم) بدل رسالة «تعذّر تحميل الصفحة» */
  function full(k){
    if (P[k] && P[k].about) return Promise.resolve(P[k]);
    var tries = 0;
    function attempt(){
      return loadChunk(chunkOf(k)).then(function(){
        if (P[k] && P[k].about) return P[k];
        if (tries++ < 2) { try { delete loaded[chunkOf(k)]; } catch(e) {} return new Promise(function(res){ setTimeout(res, 400); }).then(attempt); }
        return P[k];
      }, function(err){
        if (tries++ < 2) { try { delete loaded[chunkOf(k)]; } catch(e) {} return new Promise(function(res){ setTimeout(res, 400); }).then(attempt); }
        throw err;
      });
    }
    return attempt();
  }
  var CHUNK = 120;
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  /* M3 (٢٤ ديسمبر): عنوان رأس القسم كان <h1> تاني جنب عنوان الصفحة — بقى عنصر
     عادي بنفس الشكل، فبقى في الصفحة h1 واحد بس (عنوان الشخصية أو القسم). */
  function head(chip, back){
    var h = HEAD.replace('data-chip=""','data-chip="'+esc(chip||'')+'"')
      .replace('<h1>','<div class="tph1">').replace('</h1>','</div>');
    /* ٢٤ ديسمبر ٢٠٢٦: زر «رجوع» كان بيوّدي لمسار التطبيق القديم (#/time) */
    if (back) h = h.replace('href="#/time"', 'href="'+back+'"');
    return h;
  }
  function fig(verse, epi){
    var t = verse || '';
    var m = t.match(/^«([\s\S]*)»\s*\((.*)\)\s*$/);
    var body = m ? m[1] : t, ref = m ? m[2] : '';
    var isVerse = !!m;
    if (!isVerse) { body = epi || ''; }
    /* ٢٤ ديسمبر ٢٠٢٦ (M3): كان aspect-ratio 2/1 — صندوق بارتفاع ثابت يقصّ الشواهد الطويلة.
       بقى ارتفاع تلقائي بحد أدنى، فالنص بياخد طوله كامل. */
    return '<figure class="pt"><div style="min-height:132px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:20px 22px;text-align:center;background:var(--es)">'
      +'<span style="color:var(--gold,#b08a3a);opacity:.85;line-height:0">'+D.orn.replace('width="92" height="92"','width="46" height="46"')+'</span>'
      +'<p style="margin:0;font-family:var(--head);font-size:16px;line-height:1.75;color:var(--ink);max-width:34em">'+(isVerse?'«'+esc(body)+'»':esc(body))+'</p>'
      +(ref?'<span style="font-family:var(--head);font-size:12.5px;color:var(--ink2)">'+esc(ref)+'</span>':'')
      +'</div></figure>';
  }

  function home(){
    var feat = (D.featured||[]).map(function(f){
      return '<a class="card" href="#/c/'+f[0]+'"><span class="av">'+esc(f[1].charAt(0))+'</span>'
        +'<span class="nm">'+esc(f[1])+'</span><span class="bk">'+esc(f[2])+'</span></a>';
    }).join('');
    return head('', '#/b/')+'<main class="wrap tn view" id="v-home" style="--h:40"><div class="col">'
    +'<div class="hero"><div class="wrap">'
    +'<h1 class="kick">دليل الكتاب المقدس</h1>'
    +'<p>سيرة كل شخصية بمراجعها: معنى الاسم، القصة، الأحداث، والدرس. اختر طريقة العرض:</p>'
    /* M3: الإحصاءات انتقلت إلى «عن الفهرس» فوق القسم — مفيش تكرار هنا */
    +'<p style="margin:12px 0 0;font-family:var(--head);font-size:13.5px;line-height:1.9;color:var(--ink2)">العهد القديم · العهد الجديد · الأسفار القانونية الثانية</p>'
    +'</div></div>'
    +'<div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr))!important;margin-top:18px">'
    +'<a class="card" href="#/b/time"><span class="av">'+D.clock+'</span><span class="nm">ترتيب زمني</span></a>'
    +'<a class="card" href="#/b/alpha"><span class="av">'+D.list+'</span><span class="nm">ترتيب أبجدي</span></a>'
    +'</div>'
    +'<p class="lead">يكبر الدليل مع استمرار البحث، وتُضاف الشخصيات الجديدة تلقائيًا عند التحديث.</p>'
    +(feat?'<section class="sec" data-open="1"><h2><button class="sech"><span class="st">شخصيات يبدأ بها</span>'
      +'<small class="si">'+D.featured.length+' صفحات مختارة</small><i class="chev" aria-hidden="true"></i></button></h2>'
      +'<div class="secb"><div class="grid" style="margin:12px 0 6px">'+feat+'</div></div></section>':'')
    +'</div></main>';
  }

  function order(mode){
    if (mode==='alpha') return K.slice().sort(function(a,b){return ((IX[a]&&IX[a].n)||'').localeCompare((IX[b]&&IX[b].n)||'','ar');});
    return K;
  }
  var shown = 0;
  function cards(ks){
    return ks.map(function(k){
      var p = IX[k] || {};
      return '<a class="card" href="#/b/c/'+k+'"><span class="av">'+esc((p.n||'?').charAt(0))+'</span>'
        +'<span class="nm">'+esc(p.n)+'</span><span class="bk">'+esc(p.k2)+'</span></a>';
    }).join('');
  }
  function privacy(){
    return head('الخصوصية','#/b/')+'<main class="wrap tn view" style="--h:40"><div class="col">'
    +'<a class="back" href="#/b/">→ الرئيسية</a>'
    +'<div class="hero"><div class="wrap"><div class="kick">الخصوصية</div>'
    +'<p>هذا الدليل يعمل كملف واحد على جهازك، ولا يجمع شيئًا عنك.</p></div></div>'
    +'<section class="sec" data-open="1"><h2><button class="sech"><span class="st">ما لا يفعله التطبيق</span>'
    +'<small class="si">بلا حساب · بلا تتبّع</small><i class="chev" aria-hidden="true"></i></button></h2>'
    +'<div class="secb"><div class="facts">'
    +'<div class="fact f-other"><div class="fl"><span>لا حساب ولا تسجيل</span></div><div class="v">لا يطلب التطبيق بريدًا ولا رقمًا ولا كلمة سر، ولا يرسل شيئًا إلى أي جهة.</div></div>'
    +'<div class="fact f-other"><div class="fl"><span>لا تتبّع ولا إعلانات</span></div><div class="v">لا تحليلات ولا إعلانات ولا مشاركة لأي معلومة مع طرف ثالث.</div></div>'
    +'<div class="fact f-other"><div class="fl"><span>يعمل بدون إنترنت</span></div><div class="v">كل النصوص والمراجع داخل الملف نفسه، ويُفتح دون اتصال.</div></div>'
    +'<div class="fact f-other"><div class="fl"><span>ما يُحفظ على جهازك</span></div><div class="v">تفضيل الوضع الليلي وحجم الخط فقط، ويبقى في متصفحك.</div></div>'
    +'</div></div></section>'
    +'</div></main>';
  }

  function list(mode){
    var ks = order(mode); shown = Math.min(CHUNK, ks.length);
    return head(mode==='alpha'?'ترتيب أبجدي':'ترتيب زمني', '#/b/')
      +'<main class="wrap tn view" id="v-list" style="--h:40"><div class="col">'
      +'<a class="back" href="#/b/">→ الرئيسية</a>'
      +'<div class="hero"><div class="wrap"><div class="kick">'+(mode==='alpha'?'ترتيب أبجدي':'ترتيب زمني')+'</div>'
      +'<p>'+ks.length+' شخصية · اضغط الاسم لصفحته</p></div></div>'
      +'<div class="grid" id="lg" style="margin-top:16px">'+cards(ks.slice(0,shown))+'</div>'
      +(ks.length>shown?'<div class="acts"><button class="act" id="more">المزيد · '+ks.length+' شخصية</button></div>':'')
      +'</div></main>';
  }
  function more(mode){
    var ks = order(mode), g = (ROOT||document).getElementById('lg'); if(!g) return;
    var next = ks.slice(shown, shown+CHUNK); shown += next.length;
    g.insertAdjacentHTML('beforeend', cards(next));
    if (shown >= ks.length){ var b = (ROOT||document).getElementById('more'); if(b) b.parentNode.remove(); }
    else { var b2 = (ROOT||document).getElementById('more'); if(b2) b2.textContent = 'المزيد · '+ks.length+' شخصية'; }
  }

  function ltrn(s){ return String(s).replace(/([0-9\u0660-\u0669]+)\s*:\s*([0-9\u0660-\u0669]+)/g,
      '<span dir="ltr" style="unicode-bidi:isolate">$1:$2</span>'); }
  function fact(cls, title, body, open){
    var h = title ? '<div class="fl"'+(open===false?' aria-expanded="false"':'')+'><span>'+esc(title)+'</span></div>' : '';
    return '<div class="fact '+cls+'">'+h+'<div class="v">'+body+'</div></div>';
  }
  function page(k){
    CMPK = null;
    var p = P[k]; if(!p || !p.about) return home();
    var idx = K.indexOf(k), nx = idx>=0 && idx+1<K.length ? K[idx+1] : null;
    var scr = (p.pills&&p.pills[1]) ? String(p.pills[1]).replace('أول ذكر: ','') : '';
    var mScr = scr.match(/^(.*?)\s*([0-9\u0660-\u0669]+\s*[\u2013\u2014\-]\s*[0-9\u0660-\u0669]+)$/);
    var scrBook = mScr ? mScr[1] : scr, scrRange = mScr ? mScr[2].replace(/\s*[\u2014\-]\s*/,'–') : '';
    /* ٢٤ ديسمبر ٢٠٢٦: رقم «N آية باسمه» بقى يتحسب من تاب الآيات نفسه، وعدد المواضع بيتقال لوحده */
    var vN = (p.verses||[]).length;
    var occN = 0;
    var firstPill = String((p.pills||[''])[0] || '');
    var m0 = firstPill.match(/^([0-9\u0660-\u0669]+)/);
    if (m0 && firstPill.indexOf('باسم') > 0) {
      occN = parseInt(m0[1].replace(/[\u0660-\u0669]/g, function(d){ return String(d.charCodeAt(0) - 0x0660); }), 10) || 0;
    }
    var pills = (p.pills||[]).map(function(x,i){
      var t = String(x);
      if (i === 0 && occN && vN) t = vN + ' آية' + (p.g==='f' ? ' باسمها' : ' باسمه');
      return t;
    }).filter(function(x){return x!==scr;}).map(function(x){var t=String(x); if(p.g==='f') t=t.replace('باسمه','باسمها');return '<span class="cbchip">'+esc(t)+'</span>';}).join('');
    var book = scr ? scr.split(' ')[0] : '';
    /* ٢٥ ديسمبر ٢٠٢٦: لينك السنكسار في نفس صف الشرائح */
    var synChips = (LINKS_BY_K[k] || []).map(function(x){
      return '<a class="cbchip" href="#/s/c/' + esc(String(x.i)) + '">في السنكسار · ' + esc(x.d || '') + '</a>';
    }).join('');
    /* آية مفتاح: لو البيانات مافيهاش آية، نستخدم أول آية من تاب الآيات بدل سطر فاضي */
    var kv = p.verse || ((p.verses&&p.verses[0]) ? ('«'+p.verses[0][1]+'» ('+p.verses[0][0]+')') : '');
    var intro = (p.note ? fact('f-other','ملاحظة', esc(p.note)) : '') + fact('f-name','هويته', esc(p.epi))
      + fact('f-time','موضعه في الكتاب', esc(p.kick))
      + fact('f-refs','الآية المفتاح', esc(kv));
    (p.about||[]).forEach(function(s,i){ intro += fact('f-other', i? 'من سيرته ('+(i+1)+')':'من سيرته', ltrn(esc(s))); });
    var voice = (p.voice||[]).map(function(s){return '<p style="margin:0 0 10px">'+esc(s)+'</p>';}).join('');
    var pts = (p.points||[]).map(function(x,i){
      return fact('f-other', (i+1)+'. '+x[0], ltrn(esc(x[1]))+' <button class="rv" dir="ltr">('+esc(x[2])+')</button>');
    }).join('');
    var kin = (p.family||[]).map(function(f){return fact('f-other', f[0], ltrn(esc(f[1])));}).join('');
    var qs = (p.quotes||[]).length
      ? p.quotes.map(function(q){return fact('f-other','', '«'+esc(q[0])+'»<br><b>'+esc(q[1])+'</b>، '+esc(q[2]));}).join('')
      : '<p class="kempty">لا يوجد قول لأب من الآباء في هذا الاسم؛ والكتاب نفسه سكت عنه بعد موضعه، فلم نُضف شيئًا من عندنا.</p>';
    var vs = (p.verses||[]).map(function(v){return fact('f-refs', v[0], ltrn(esc(v[1])));}).join('');
    var src = (p.sources||[]).map(function(s){return '<p style="margin:0 0 10px">'+ltrn(esc(s))+'</p>';}).join('');
    var DP = (DEPTH.chars||{})[k] || null;   /* ٢٥ ديسمبر ٢٠٢٦: العمق الجديد */
    var tabs = DP
      ? [['intro','التعريف'],['goal','هدف الشخصية'],['els','العناصر'],['voice','بكلماته'],['kin','العائلة'],['quotes','الأقوال'],['verses','الآيات'],['src','المصادر']]
      : [['intro','التعريف'],['voice','بكلماته'],['points','النقاط'],['kin','العائلة'],['quotes','الأقوال'],['verses','الآيات'],['src','المصادر']];
    var tabbar = tabs.map(function(t,i){return '<button class="tab" data-t="'+t[0]+'" aria-current="'+(i===0?'true':'false')+'">'+t[1]+'</button>';}).join('');
    function sec(id, title, sub, inner){
      return '<section class="sec" data-sec="'+id+'" data-open="1"'+(id==='intro'?'':' hidden')+'><h2><button class="sech">'
        +'<span class="st">'+title+'</span><small class="si">'+esc(sub)+'</small><i class="chev" aria-hidden="true"></i></button></h2>'
        +'<div class="secb">'+inner+'</div></section>';
    }
    var nv = (p.verses||[]).length;
    var nvt = nv===1?'آية واحدة':nv===2?'آيتان':nv<=10?nv+' آيات':nv+' آية';
    var pocc = (occN && vN && occN > vN) ? (occN + ' موضعًا') : '';
    var kcard = '<button class="kcard" id="kcard" type="button">'+D.kico
      +'<span class="ktx"><b>خريطة القراية</b><small>'+nvt+' كاملة بالنص'+(pocc?' · من '+pocc+(p.g==='f'?' باسمها':' باسمه'):'')+'</small></span>'
      +'<i class="chev" aria-hidden="true"></i></button>';
    /* M3: العنوان مرة واحدة — كان في شريط القسم وفي h1. الشريط بقى فاضي والh1 هو العنوان. */
    return head('', '#/b/time')+'<main class="wrap tn view" style="--h:'+(p.h||168)+'"><div class="col">'
      +'<a class="back" href="#/b/time">→ كل الشخصيات</a>'
      + fig(kv, p.epi)
      +'<div class="ch-hero"><div class="era-tag">'+esc(p.kick)+'</div><h1>'+esc(p.name)+'</h1>'
      +''
      +'<span class="cbl">'+(p.books?'<span class="cbchip">الأسفار: '+esc(p.books)+'</span>'+(p.other_books?'<span class="cbchip">مذكور في '+(p.other_books==1?'سفر آخر':p.other_books==2?'سفرين آخرين':p.other_books<=10?p.other_books+' أسفار أخرى':p.other_books+' سفرًا آخر')+'</span>':''):(book?'<a class="cbchip" href="#/b/time">'+esc(book)+'</a>':''))+pills+synChips+'</span>'
      +'</div>'
      +'<div class="acts"><button class="act" id="fv" aria-pressed="false">☆ مفضلة</button>'
      +'<button class="act" id="rd" aria-pressed="false">علّم كمقروءة</button>'
      +'<button class="act" id="cmpb" aria-pressed="false">⇄ قارن</button></div>'
      +'<div id="cmpbox"></div>'
      +'<nav class="tabs" id="tabs" aria-label="أقسام الصفحة" data-subbar="">'+tabbar+'</nav>'
      + kcard
      + sec('intro','التعريف','هويته · موضعه · آية مفتاحه','<div class="facts">'+intro+'</div>')
      + sec('voice','بكلماته','ما يقوله الكتاب عنه','<div class="secb" style="border:0;background:none;box-shadow:none;padding:0">'+voice+'</div>')
      + (DP
          ? sec('goal','هدف الشخصية','الهدف · الاتجاه','<div class="facts">'
              + '<div class="fact"><div class="l">هدف الشخصية</div><div class="v"><p>'+esc(DP.aim)+'</p><ul class="gpts">'+(DP.pts||[]).map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div></div>'
              + '<div class="fact"><div class="l">الاتجاه</div><div class="v"><p>'+esc(DP.dir)+'</p>'+(DP.why?'<p class="dwhy">'+esc(DP.why)+'</p>':'')+'</div></div>'
              + '</div>')
          + sec('els','العناصر',(DP.els||[]).length+' عنصرًا مجموعة على الاتجاه','<div class="facts">'
              + (DP.els||[]).map(function(el){
                  return '<div class="fact"><div class="l">'+esc(el.t)+'</div><div class="v">'
                    + '<p class="ev">«'+esc(el.v)+'» <b class="evr">('+esc(el.ref)+')</b></p>'
                    + '<p>'+esc(el.x)+'</p>'
                    + (el.f ? '<p class="fb">'+esc(el.f)+'</p>' : '')
                    + '</div></div>';
                }).join('')
              + '</div>')
          : sec('points','النقاط',(p.points||[]).length+' مقطعًا من النص','<div class="facts">'+pts+'</div>'))
      + sec('kin','العائلة','القرابة','<div class="facts">'+kin+'</div>')
      + sec('quotes','الأقوال','أقوال الآباء','<div class="facts">'+qs+'</div>')
      + sec('verses','الآيات',(p.verses||[]).length+' آية','<div class="facts">'+vs+'</div>')
      + sec('src','المصادر','النص والتفسير','<div class="secb" style="border:0;background:none;box-shadow:none;padding:0">'+src+'</div>')
      +(nx?'<nav class="pn" aria-label="التنقل"><span></span><a class="nx" href="#/b/c/'+nx+'"><small>التالي ←</small><b>'+esc((IX[nx]||{}).n||'')+'</b></a></nav>':'')
      +'</div></main>';
  }

  /* الحفظ على الجهاز للمفضلة والمقروءة */
  var FAV = 'saints.fav.v1', RD = 'saints.read.v1';
  function storeRead(k){ try { var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch(e){ return []; } }
  function storeHas(k, id){ return storeRead(k).indexOf(id) >= 0; }
  function storeToggle(k, id){ var a = storeRead(k), i = a.indexOf(id); if (i < 0) a.push(id); else a.splice(i, 1); try { localStorage.setItem(k, JSON.stringify(a)); } catch(e){} }

  /* ===== قارن: شخصيتان من نفس العصر، جنب بعض ===== */
  var CMPK = null;   /* مفتاح الشخصية اللي بنقارن معاها */
  function nrm(s){
    s = String(s==null?'':s).replace(/[\u064B-\u065F\u0670\u0640]/g,'');
    s = s.replace(/[أإآٱٲٳ]/g,'ا').replace(/[ىيئ]/g,'ي').replace(/[ؤ]/g,'و').replace(/[ة]/g,'ه');
    return s.replace(/\s+/g,' ').trim();
  }
  function eraOf(k){ var it = IX[k] || {}; return it.k2 || (P[k] && P[k].kick) || ''; }
  function testOf(k2){ var t = String(k2||''); return t.indexOf('العهد القديم') === 0 ? 'ot' : (t.indexOf('العهد الجديد') === 0 ? 'nt' : ''); }
  /* القايمة: نفس العصر الأول، وبعدهم نفس العهد؛ ولو مفيش عهد واضح أو مفيش حد، كل الشخصيات */
  function pickList(k){
    var era = eraOf(k), tst = testOf((IX[k]||{}).k2), a = [], b = [], all = [];
    for (var i=0;i<K.length;i++){
      var x = K[i]; if (x === k) continue;
      var it = IX[x] || {}, k2 = it.k2 || '';
      all.push(x);
      if (k2 === era) a.push(x);
      else if (tst && testOf(k2) === tst) b.push(x);
    }
    var list = a.concat(b);
    if (!list.length) list = all;
    return { a: a, b: b, list: list };
  }
  function cellText(p){
    var nv = (p.verses||[]).length, nf = (p.family||[]).length, np = (p.points||[]).length;
    var firstRef = (p.verses && p.verses[0]) ? p.verses[0][0] : '';
    var fam = nf ? (p.family||[]).slice(0,2).map(function(f){ return f[0] + ': ' + f[1]; }).join(' · ') : 'لم يُذكر له أهل';
    return {
      who: p.epi || '—',
      era: p.kick || '—',
      verses: (nv ? (nv + ' آية' + (firstRef ? ' · أولها ' + firstRef : '')) : 'لا آيات مسجّلة') + (np ? ' · ' + np + ' نقطة' : ''),
      family: fam
    };
  }
  function clearCompare(){
    CMPK = null;
    var host = box(); if (!host) return;
    var bx = host.querySelector('#cmpbox'); if (bx) bx.innerHTML = '';
    var cb = host.querySelector('#cmpb'); if (cb) cb.setAttribute('aria-pressed','false');
  }
  function paintCompare(){
    var host = box(); if (!host || !CMPK) return;
    var bx = host.querySelector('#cmpbox'); if (!bx) return;
    var b = P[CMPK];
    var keyA = host.getAttribute('data-cmpa');
    var pa = P[keyA] || {};
    if (!pa || !pa.epi || !b || !b.epi) return;
    var A = cellText(pa), B = cellText(b);
    function row(title, x, y){
      return '<div class="cmpRow"><h3>'+title+'</h3><div class="cmpPair">'
        + '<div class="cmpCell"><span class="cw">'+esc(pa.name)+'</span><p class="cl">'+esc(x)+'</p>'
        + (String(x).length > 90 ? '<button class="cmpMore" type="button">المزيد</button>' : '') + '</div>'
        + '<div class="cmpCell"><span class="cw">'+esc(b.name)+'</span><p class="cl">'+esc(y)+'</p>'
        + (String(y).length > 90 ? '<button class="cmpMore" type="button">المزيد</button>' : '') + '</div>'
        + '</div></div>';
    }
    bx.innerHTML = '<div class="cmpTop">'
      + '<a class="cmpWho" href="#/b/c/'+encodeURIComponent(keyA)+'"><b>'+esc(pa.name)+'</b><small>'+esc(pa.kick)+'</small></a>'
      + '<button class="cmpSwap" type="button" aria-label="عكس">⇄</button>'
      + '<a class="cmpWho" href="#/b/c/'+encodeURIComponent(CMPK)+'"><b>'+esc(b.name)+'</b><small>'+esc(b.kick)+'</small></a>'
      + '</div>'
      + row('الهوية', A.who, B.who)
      + row('موضعه في الكتاب', A.era, B.era)
      + row('الآيات', A.verses, B.verses)
      + row('العائلة', A.family, B.family);
    Array.prototype.forEach.call(bx.querySelectorAll('.cmpMore'), function(m){
      m.addEventListener('click', function(){
        var r = m.closest('.cmpRow'); if (!r) return;
        var open = r.classList.toggle('open');
        Array.prototype.forEach.call(r.querySelectorAll('.cmpMore'), function(x){ x.textContent = open ? 'أقل' : 'المزيد'; });
      });
    });
    var sw = bx.querySelector('.cmpSwap');
    if (sw) sw.addEventListener('click', function(){
      var old = host.getAttribute('data-cmpa');
      host.setAttribute('data-cmpa', CMPK);
      CMPK = old;
      paintCompare();
    });
    var cb = host.querySelector('#cmpb'); if (cb) cb.setAttribute('aria-pressed','true');
    try {
      var stick = 0, els = document.querySelectorAll('body *');
      for (var si = 0; si < els.length; si++) {
        var se = els[si], sp = window.getComputedStyle(se).position;
        if (sp !== 'sticky' && sp !== 'fixed') continue;
        var sr = se.getBoundingClientRect();
        if (sr.top <= stick + 2 && sr.bottom > stick) stick = sr.bottom;
      }
      bx.style.scrollMarginTop = (stick + 12) + 'px';
      bx.scrollIntoView({ block: 'start' });
    } catch(e){}
  }
  function openPick(k){
    var host = box(); if (!host) return;
    var old = host.querySelector('#cmpick'); if (old) old.parentNode.removeChild(old);
    host.setAttribute('data-cmpa', k);
    var groups = pickList(k), list = groups.list, eraN = groups.a.length;
    var el = document.createElement('div');
    el.className = 'cmpick'; el.id = 'cmpick';
    el.innerHTML = '<div class="cmpickIn"><div class="cmpickH"><b>قارن «'+esc((IX[k]||{}).n||'')+'» مع…</b>'
      + '<button class="x" type="button" aria-label="إغلاق">✕</button></div>'
      + '<input id="cpkQ" type="search" placeholder="ابحث باسم من نفس العصر…" autocomplete="off">'
      + '<div class="cmpickL" id="cpkL"></div></div>';
    host.appendChild(el);
    function paintList(q){
      var qq = nrm(q), rows = '', shown = 0, total = 0, marked = false;
      for (var i=0;i<list.length;i++){
        var x = list[i], it = IX[x] || {};
        if (qq && nrm(it.n).indexOf(qq) < 0) continue;
        total++;
        if (shown >= 80) continue;
        if (!qq && !marked && eraN && i >= eraN && groups.b.length) {
          rows += '<p class="cmpEmpty" style="margin:.5rem 0 .2rem">نفس العهد</p>';
          marked = true;
        }
        shown++;
        /* الاسم فوق والوصف تحته: bc.css بيحط small في سطر واحد (nowrap) فكان بيتقص على ٣٢٠ */
        rows += '<button class="cpk" type="button" data-k="'+esc(x)+'"><span class="av">'+esc((it.n||'?').charAt(0))+'</span>'
          + '<span><b>'+esc(it.n||'')+'</b><small style="display:block;white-space:normal;overflow-wrap:anywhere;text-align:start;line-height:1.35">'+esc(it.e||'')+'</small></span></button>';
      }
      if (rows && total > shown) rows += '<p class="cmpEmpty">و'+(total-shown)+' غيرهم — ابحث بالاسم.</p>';
      host.querySelector('#cpkL').innerHTML = rows || '<p class="cmpEmpty">مفيش نتيجة بالاسم ده في نفس العصر.</p>';
    }
    paintList('');
    el.querySelector('.x').addEventListener('click', function(){ el.parentNode.removeChild(el); });
    el.addEventListener('click', function(e){ if (e.target === el) el.parentNode.removeChild(el); });
    el.querySelector('#cpkQ').addEventListener('input', function(){ paintList(this.value); });
    el.addEventListener('click', function(e){
      var b = e.target.closest ? e.target.closest('.cpk') : null;
      if (!b) return;
      var key = b.getAttribute('data-k');
      el.parentNode.removeChild(el);
      CMPK = key;
      full(key).then(function(){ paintCompare(); }).catch(function(){});
    });
  }

  function bind(mode, key){
    var root = ROOT || document;
    var tabs = root.querySelectorAll('#tabs .tab');
    Array.prototype.forEach.call(tabs, function(t){ t.addEventListener('click', function(){
      Array.prototype.forEach.call(tabs, function(x){ x.setAttribute('aria-current', x===t?'true':'false'); });
      /* ٢٤ ديسمبر ٢٠٢٦: كان document.querySelectorAll — والأقسام جوه shadow root، فماكانش بيتغيّر حاجة */
      Array.prototype.forEach.call(root.querySelectorAll('section.sec'), function(s){
        var on = s.getAttribute('data-sec') === t.getAttribute('data-t');
        s.hidden = !on;
        if (on) s.setAttribute('data-open', '1');
      });
      try { t.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch(e){}
    });});
    /* فتح وقفل الأقسام */
    Array.prototype.forEach.call(root.querySelectorAll('section.sec > h2 > .sech'), function(b){
      var sec0 = b.closest('section.sec');
      if (sec0) b.setAttribute('aria-expanded', sec0.getAttribute('data-open') !== '0' ? 'true' : 'false');
      b.addEventListener('click', function(){
        var sec = b.closest('section.sec'); if (!sec) return;
        var open = sec.getAttribute('data-open') !== '0';
        sec.setAttribute('data-open', open ? '0' : '1');
        b.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
    });
    /* فتح وقفل السطور جوه التعريف */
    Array.prototype.forEach.call(root.querySelectorAll('.fact > .fl'), function(fl){
      fl.addEventListener('click', function(){
        var f = fl.parentElement; if (!f) return;
        var open = f.getAttribute('data-open') !== '0';
        f.setAttribute('data-open', open ? '0' : '1');
        fl.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
    });
    /* قارن */
    var cb = root.getElementById('cmpb');
    if (cb && key) cb.addEventListener('click', function(){
      if (CMPK) { clearCompare(); return; }
      openPick(key);
    });
    /* خريطة القراية: تفتح تاب الآيات */
    var kc = root.getElementById('kcard');
    if (kc) kc.addEventListener('click', function(){
      var t = root.querySelector('#tabs .tab[data-t="verses"]');
      if (t) t.click();
      var sec = root.querySelector('section.sec[data-sec="verses"]');
      if (sec) { try { sec.scrollIntoView({ block: 'start' }); } catch(e){} }
    });
    /* مفضلة ومقروءة */
    if (key) {
      var fv = root.getElementById('fv'), rd = root.getElementById('rd');
      if (fv) {
        var paintFv = function(){ var on = storeHas(FAV, key); fv.setAttribute('aria-pressed', on ? 'true' : 'false'); fv.textContent = (on ? '★' : '☆') + ' مفضلة'; };
        paintFv();
        fv.addEventListener('click', function(){ storeToggle(FAV, key); paintFv(); });
      }
      if (rd) {
        var paintRd = function(){ var on = storeHas(RD, key); rd.setAttribute('aria-pressed', on ? 'true' : 'false'); rd.textContent = on ? '✓ مقروءة' : 'علّم كمقروءة'; };
        paintRd();
        rd.addEventListener('click', function(){ storeToggle(RD, key); paintRd(); });
      }
    }
    var m = root.querySelector('.moon');
    if (m) m.addEventListener('click', function(){
      var d = document.documentElement;
      if (d.getAttribute('data-theme')==='dark') d.removeAttribute('data-theme'); else d.setAttribute('data-theme','dark');
    });
    var moreBtn = root.getElementById('more');
    if (moreBtn) moreBtn.addEventListener('click', function(){ more(mode); });
  }

  function show(){
    var h = location.hash || '#/b/', host = box();
    if (!host) return;
    var m = h.match(/^#\/b\/c\/(.+)$/);
    if (m) {
      var k;
      try { k = decodeURIComponent(m[1]); } catch (e) { k = m[1]; }
      host.innerHTML = '<div class="wrap" style="padding:24px 16px;font-family:var(--head)">… جارٍ التحميل</div>';
      ready.then(function(){
        if (!IX[k]) {
          var al = ALIAS[k];
          if (al) { location.replace('#/b/c/' + encodeURIComponent(al)); return; }
          host.innerHTML = '<div class="wrap" style="padding:24px 16px;font-family:var(--head)"><h1>الصفحة مش موجودة</h1><p>الاسم ده اتحوّل أو اتدمج مع صفحة تانية.</p><p><a class="back" href="#/b/alpha">→ كل الشخصيات</a></p></div>';
          return;
        }
        return full(k).then(function(p){
          if (!p) { host.innerHTML = '<div class="wrap" style="padding:24px 16px;font-family:var(--head)"><h1>تعذّر فتح الصفحة</h1><p><a class="back" href="#/b/alpha">→ كل الشخصيات</a></p></div>'; return; }
          host.innerHTML = page(k); bind(null, k);
        });
      }).catch(function(){ host.innerHTML = '<div class="wrap" style="padding:24px 16px">تعذّر تحميل الصفحة. جرّب تاني.</div>'; });
      window.scrollTo(0,0); return;
    }
    if (h==='#/b/time') { host.innerHTML = list('time'); bind('time'); }
    else if (h==='#/b/alpha') { host.innerHTML = list('alpha'); bind('alpha'); }
    else if (h==='#/b/privacy') { host.innerHTML = privacy(); }
    else { host.innerHTML = home(); }
    window.scrollTo(0,0);
  }

/* ===== مفتاح القسمين: يبدّل بين #app (السنكسار) و#bcsec (الكتاب المقدس) ===== */
function syncSections(){
  var isB = /^#\/b/.test(location.hash || '');
  var a = document.getElementById('app'), b = document.getElementById('bcsec'), sw = document.getElementById('secswitch');
  if (!a || !b) return isB;
  var isS = /^#\/s/.test(location.hash || '');
  a.hidden = isB || isS; b.hidden = !isB;
  var syn = document.getElementById('synsec'); if (syn) syn.hidden = !isS;
  document.body.classList.toggle('bc-mode', isB);
  var isPage = isB && /^#\/b\/c\//.test(location.hash||'');
  document.body.classList.toggle('bc-page', isPage);
  if (isPage) hideUp();
  if (sw) Array.prototype.forEach.call(sw.querySelectorAll('a'), function(x){
    x.setAttribute('aria-current', x.getAttribute('data-s') === (isB ? 'b' : 's') ? 'true' : 'false');
  });
  return isB;
}
window.addEventListener('hashchange', function(){
  var inB = syncSections();
  document.body.classList.toggle('bc-page', inB && /^#\/b\/c\//.test(location.hash||''));
  if (inB && /^#\/b/.test(location.hash||'')) { show(); syncTheme(); }
});
ready.then(function(){
  if (!location.hash) { location.hash = '#/b/'; }
  var isB = syncSections();
  syncTheme();
  try { new MutationObserver(syncTheme).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme','class']}); } catch(e){}
  try { new MutationObserver(syncTheme).observe(document.body, {attributes:true, attributeFilter:['data-theme','class']}); } catch(e){}
  try {
    var mo = new MutationObserver(function(){ if (document.body.classList.contains('bc-page')) hideUp(); });
    mo.observe(document.body, {childList:true, subtree:true});
    if (document.body.classList.contains('bc-page')) hideUp();
  } catch(e){}
  if (isB) { show(); setTimeout(function(){ if (document.body.classList.contains('bc-page')) hideUp(); }, 400); }
});

})();
