/* اعرف — الهيدر الموحد: مكوّن واحد بيرسم نفس الهيدر في كل الصفحات */
(function(){
  var KEY='aerf-nav-v1';
  function read(){try{return JSON.parse(sessionStorage.getItem(KEY)||'[]')}catch(e){return []}}
  function write(s){try{sessionStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
  function track(){
    var cur=location.pathname+location.hash, s=read();
    if(s[s.length-1]===cur) return;
    if(s.length>1 && s[s.length-2]===cur){ s.pop(); }
    else { s.push(cur); if(s.length>40) s=s.slice(-40); }
    write(s);
  }
  function back(to){
    /* رجوع داخلي بالكامل: مفيش history.back() ولا خروج برة التطبيق */
    var t = to || '#/';
    try{
      var u = new URL(t, location.href);
      if(u.origin === location.origin && /^\/aerf2\//.test(u.pathname)){ location.href = t; return; }
    }catch(e){}
    location.href = '/aerf2/';
  }
  function theme(){
    var cur=document.documentElement.getAttribute('data-theme');
    var next = cur==='dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme',next);
    try{localStorage.setItem('aerf-theme',next)}catch(e){}
  }
  try{
    var saved=localStorage.getItem('aerf-theme');
    if(saved) document.documentElement.setAttribute('data-theme',saved);
    else if(window.matchMedia && matchMedia('(prefers-color-scheme:dark)').matches) document.documentElement.setAttribute('data-theme','dark');
  }catch(e){}
  window.AERF = window.AERF || {};
  window.AERF.hdr = function(o){
    o=o||{};
    var icon=o.icon||'/aerf2/icons/aerf2-icon-192-v3.png';
    var ib = o.back
      ? '<a class="ib bk" href="'+o.back+'" data-aerf-back aria-label="رجوع"><img src="'+icon+'" alt="" width="84" height="84"><span class="bl">رجوع</span></a>'
      : '<a class="ib plain" aria-disabled="true" aria-label="'+(o.title||'')+'" hidden style="display:none!important"><img src="'+icon+'" alt="" width="84" height="84"><span class="bl" aria-hidden="true">رجوع</span></a>';
    return '<header class="aerf-hdr"><div class="hwrap">'
      + '<button class="thm" type="button" data-aerf-theme aria-label="الوضع الليلي"></button>'
      + ib
      + '<h1>'+(o.title||'')+'</h1>'
      + (o.sub?'<p>'+o.sub+'</p>':'')
      + '<span class="rule"></span>'
      + '</div></header>';
  };
  document.addEventListener('click', function(e){
    var t=e.target.closest ? e.target.closest('[data-aerf-back]') : null;
    if(t){ e.preventDefault(); back(t.getAttribute('href')); return; }
    var th=e.target.closest ? e.target.closest('[data-aerf-theme]') : null;
    if(th){ e.preventDefault(); theme(); }
  }, true);
  addEventListener('hashchange', track);
  addEventListener('popstate', track);
  track();
})();
