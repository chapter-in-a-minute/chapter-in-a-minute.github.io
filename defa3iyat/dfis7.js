/* v7 — «رجوع للفهرس» بدل «رجوع خطوة» في صفحات البند */
(function(){
  function styleBtn(b){
    var s=b.style;
    s.setProperty('width','auto','important');
    s.setProperty('min-width','44px','important');
    s.setProperty('height','44px','important');
    s.setProperty('padding','0 13px','important');
    s.setProperty('display','inline-flex','important');
    s.setProperty('align-items','center','important');
    s.setProperty('justify-content','center','important');
    s.setProperty('gap','7px','important');
    s.setProperty('border-radius','999px','important');
    s.setProperty('border','1px solid rgba(242,223,180,.55)','important');
    s.setProperty('background','rgba(255,255,255,.10)','important');
    s.setProperty('color','#FFF9F2','important');
    s.setProperty('font-size','0px','important');
    s.setProperty('text-decoration','none','important');
    var svg=b.querySelector('svg');
    if(svg){svg.style.setProperty('width','18px','important');svg.style.setProperty('height','18px','important');svg.style.setProperty('stroke','#FFF9F2','important');}
    [].slice.call(b.childNodes).forEach(function(n){ if(n.nodeType===3 && n.nodeValue.trim()) b.removeChild(n); });
    var sp=b.querySelector('.i7bk');
    if(sp){sp.style.cssText='font-size:13.2px!important;line-height:1!important;font-weight:700!important;color:#FFF9F2!important;-webkit-text-fill-color:#FFF9F2!important;white-space:nowrap';}
  }
  function paint(){
    var h=location.hash||'';
    var inside=(h.indexOf('#/i/')===0||h.indexOf('#/a/')===0);
    var bk=document.querySelector('#view .df-bar a.bk, #view .df-bar .bk');
    if(!bk||!inside) return;
    bk.classList.add('df-idx');
    /* ٢٤ ديسمبر ٢٠٢٦ (D-03): لو البند شايل أصله (محور/بحث) الزر بيرجّع له — مانلمسش رابطه */
    var back = bk.getAttribute('data-back')==='1';
    if(!back){
      if(bk.getAttribute('href')!=='#/') bk.setAttribute('href','#/');
      bk.setAttribute('aria-label','رجوع للفهرس');
      bk.setAttribute('title','رجوع للفهرس');
    }
    var sp=bk.querySelector('.i7bk');
    if(!sp){sp=document.createElement('span');sp.className='i7bk';bk.appendChild(sp);}
    var want= back ? 'رجوع' : 'الفهرس';
    if(sp.textContent!==want) sp.textContent=want;
    styleBtn(bk);
  }
  document.addEventListener('DOMContentLoaded',paint);
  try{new MutationObserver(paint).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}
  window.addEventListener('hashchange',paint);
  setInterval(paint,900);
})();
