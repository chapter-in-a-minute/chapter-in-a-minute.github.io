(function(){
  var nativeScroll = window.scrollTo.bind(window);
  function goTop(){ try{ nativeScroll({top:0,behavior:'smooth'}) }catch(e){ nativeScroll(0,0) }
    document.documentElement.scrollTop=0; if(document.body) document.body.scrollTop=0; }
  function bind(){
    var b=document.getElementById('top');
    if(b && !b.__kTop){ b.__kTop=1;
      b.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); goTop(); }, true);
      b.onclick = goTop;
    }
  }
  bind();
  new MutationObserver(bind).observe(document.documentElement,{childList:true,subtree:true});
})();
