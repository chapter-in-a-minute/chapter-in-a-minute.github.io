/* v7 — زر «رجوع للفهرس» بدل «رجوع خطوة واحدة» (زر مستقل بدل تعديل زر التطبيق) */
(function(){
  var IDX='#/index';
  function ensure(){
    var h=location.hash||'';
    var inside=(h.indexOf('#/p/')===0||h.indexOf('#/s/')===0);
    var back=document.getElementById('btnBack');
    var mine=document.getElementById('i7idx');
    /* ٢١ ديسمبر ٢٠٢٦: «الفهرس» (i7idx) كان بيعمل نفس شغل #btnIndex وبيتراكب مع #btnNight.
       اتشال خالص، وزر الرجوع الحقيقي (#btnBack) بقى هو اللي بيظهر في صفحات القراءة على اليمين. */
    if(mine){ mine.style.setProperty('display','none','important'); }
    if(!back) return;
    if(!inside){ back.style.removeProperty('display'); return; }
    back.style.setProperty('display','inline-flex','important');
    back.style.setProperty('right','8px','important');
    back.style.setProperty('left','auto','important');
    back.style.setProperty('transform','translateY(-50%)','important');
  }
  document.addEventListener('DOMContentLoaded',ensure);
  try{new MutationObserver(ensure).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
  window.addEventListener('hashchange',ensure);
  setInterval(ensure,900);
})();
