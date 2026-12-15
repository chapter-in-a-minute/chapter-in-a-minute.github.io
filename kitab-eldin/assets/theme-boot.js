/* تثبيت الوضع الليلي وحجم النص قبل الرسم لمنع الوميض */
(function(){
  try{
    var st = JSON.parse(localStorage.getItem('kd.v1.settings') || 'null') || {};
    var night = (typeof st.night === 'boolean') ? st.night
      : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', night ? 'dark' : 'light');
    var z = parseFloat(st.z);
    if(z && z > 0.8 && z < 2) document.documentElement.style.setProperty('--z', z);
    var lh = parseFloat(st.lh);
    if(lh && lh > 1.2 && lh < 2.5) document.documentElement.style.setProperty('--lh', lh);
  }catch(e){}
})();
