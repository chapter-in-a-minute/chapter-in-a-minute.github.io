/* v7 — زر «رجوع للفهرس» بدل «رجوع خطوة واحدة» (زر مستقل بدل تعديل زر التطبيق) */
(function(){
  var IDX='#/index';
  function ensure(){
    var h=location.hash||'';
    var inside=(h.indexOf('#/p/')===0||h.indexOf('#/s/')===0);
    var old=document.getElementById('btnBack');
    var mine=document.getElementById('i7idx');
    if(!inside){ if(mine) mine.style.setProperty('display','none','important'); if(old) old.style.removeProperty('display'); return; }
    if(old) old.style.setProperty('display','none','important');
    if(!mine){
      mine=document.createElement('a');
      mine.id='i7idx'; mine.href=IDX; mine.textContent='الفهرس';
      mine.setAttribute('aria-label','رجوع للفهرس');
      var host=old?old.parentNode:document.querySelector('#appbar .bar');
      if(!host) return;
      host.appendChild(mine);
    }
    mine.style.cssText='display:inline-flex!important;align-items:center!important;justify-content:center!important;'+
      'height:44px!important;min-width:44px!important;padding:0 14px!important;margin:0 6px 0 0!important;'+
      'border-radius:999px!important;border:1px solid rgba(242,223,180,.55)!important;'+
      'background:rgba(255,255,255,.10)!important;color:#F2DFB4!important;-webkit-text-fill-color:#F2DFB4!important;'+
      'font-size:13.2px!important;font-weight:700!important;line-height:1!important;text-decoration:none!important;'+
      'font-family:var(--font-ui,sans-serif)!important;white-space:nowrap!important;position:static!important;transform:none!important;'+
      'left:auto!important;right:auto!important;top:auto!important;visibility:visible!important;opacity:1!important;z-index:5!important';
  }
  document.addEventListener('DOMContentLoaded',ensure);
  try{new MutationObserver(ensure).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
  window.addEventListener('hashchange',ensure);
  setInterval(ensure,900);
})();
