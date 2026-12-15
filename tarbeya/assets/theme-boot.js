/* تثبيت الوضع الليلي وحجم النص قبل الرسم لمنع الوميض */
(function(){
  try{
    var t = localStorage.getItem('td3-theme');
    if(!t) t = (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    var z = parseFloat(localStorage.getItem('td3-z'));
    if(z === 1){ localStorage.removeItem('td3-z'); z = NaN; }
    if(z && z > 0.5 && z < 2.5) document.documentElement.style.setProperty('--z', z);
    var lh = parseFloat(localStorage.getItem('td3-lh'));
    if(lh === 1.7){ localStorage.removeItem('td3-lh'); lh = NaN; }
    if(lh && lh > 1 && lh < 3) document.documentElement.style.setProperty('--lh', lh);
  }catch(e){}
})();
