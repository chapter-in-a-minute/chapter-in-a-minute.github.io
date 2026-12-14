/* الهيدر الموحد: مكوّن واحد بيرسم نفس الهيدر في كل الصفحات */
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
    /* رجوع داخلي بالكامل: مفيش history.back() ولا خروج برة الموقع */
    var t = to || '/';
    try{
      var u = new URL(t, location.href);
      if(u.origin === location.origin){ location.href = t; return; }
    }catch(e){}
    location.href = '/';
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
  /* aerf-theme-reapply: ثبّت الاختيار المحفوظ بعد ما باقي السكربتات تخلص */
  try{
    var _reapply=function(){ try{ var s2=localStorage.getItem('aerf-theme'); if(s2) document.documentElement.setAttribute('data-theme',s2); }catch(e){} };
    document.addEventListener('DOMContentLoaded',_reapply);
    addEventListener('load',_reapply);
    setTimeout(_reapply,300);
  }catch(e){}
  var THM_SVG = '<svg class="thmico" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g class="i-sun"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/></g><path class="i-moon" d="M20.6 14.8A8.8 8.8 0 0 1 9.2 3.4 8.9 8.9 0 1 0 20.6 14.8z"/></svg>';
  window.AERF = window.AERF || {};
  window.AERF.hdr = function(o){
    o=o||{};
    var icon=o.icon||'/icons/hub-mark-v2.png';
    var ib = o.back
      ? '<a class="ib bk" href="'+o.back+'" data-aerf-back aria-label="رجوع"><img src="'+icon+'" alt="" width="84" height="84"><span class="bl">رجوع</span></a>'
      : '<span class="ib plain" aria-hidden="true" style="pointer-events:none"><img src="'+icon+'" alt="" width="84" height="84"></span>';
    return '<header class="aerf-hdr"><div class="hwrap">'
      + '<button class="thm" type="button" data-aerf-theme aria-label="الوضع الليلي">' + THM_SVG + '</button>'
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
