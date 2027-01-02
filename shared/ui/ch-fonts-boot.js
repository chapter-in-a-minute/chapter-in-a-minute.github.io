/* ===== خطوط إصحاح — تشغيل الخط المحفوظ على أي صفحة (٢ يناير ٢٠٢٧) =====
   ch-more.js بيتشال من صفحة القراءة (dropShell)، فكان applyFonts() ما بيشتغلش
   هناك: الاختيار بيتحفظ في localStorage لكن الخط ما بيتغيّرش ولا بيفضل بعد reload.
   الملف ده بسيط ومستقل: بيقرأ الاختيار، ويحقن @font-face + قواعد الأدوار،
   وبيشتغل على أي صفحة من غير ما يعتمد على شل «مزيد». */
(function () {
  'use strict';
  var KEY = 'ch.fonts';
  var FONTS = {
    cairo: { fam: 'CHF Cairo', file: '/chapter/fonts/cairo-arabic-700.woff2', w: '700' },
    almarai: { fam: 'CHF Almarai', file: '/chapter/fonts/almarai-700.woff2', w: '700' },
    amiri: { fam: 'CHF Amiri', file: '/chapter/fonts/amiri-arabic-400.woff2', w: '400' },
    naskh: { fam: 'CHF Naskh', file: '/chapter/fonts/naskh.woff2', w: '400 700' }
  };
  var CSS_ID = 'chf-boot-css';
  function sel() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function face(id) {
    var f = FONTS[id]; if (!f) return;
    if (document.getElementById('chf-b-' + id)) return;
    var st = document.createElement('style'); st.id = 'chf-b-' + id;
    st.textContent = "@font-face{font-family:'" + f.fam + "';font-style:normal;font-weight:" + f.w + ";font-display:swap;src:url('" + f.file + "') format('woff2')}";
    (document.head || document.documentElement).appendChild(st);
  }
  function rules() {
    if (document.getElementById(CSS_ID)) return;
    var st = document.createElement('style'); st.id = CSS_ID;
    st.textContent =
      'html[data-chf-text="1"] [data-reader] p:not(.hy-vt),html[data-chf-text="1"] #vlist p:not(.hy-vt),html[data-chf-text="1"] .hy-wrap p:not(.hy-vt),html[data-chf-text="1"] .reading p:not(.hy-vt),html[data-chf-text="1"] .vprow{font-family:var(--chf-text),"Noto Naskh Arabic",serif!important}' +
      'html[data-chf-verse="1"] #vlist .hy-vt,html[data-chf-verse="1"] .hy-v p,html[data-chf-verse="1"] .vstext{font-family:var(--chf-verse),"Noto Naskh Arabic",serif!important}' +
      'html[data-chf-head="1"] #vlist .hy-sech,html[data-chf-head="1"] h1,html[data-chf-head="1"] h2,html[data-chf-head="1"] h3,html[data-chf-head="1"] h4{font-family:var(--chf-head),"Almarai700",serif!important}';
    (document.head || document.documentElement).appendChild(st);
  }
  function apply() {
    var v = sel(), r = document.documentElement, any = false;
    ['text', 'verse', 'head'].forEach(function (k) {
      var f = FONTS[v[k]];
      if (f) { any = true; face(v[k]); r.style.setProperty('--chf-' + k, "'" + f.fam + "'"); r.setAttribute('data-chf-' + k, '1'); }
      else { r.style.removeProperty('--chf-' + k); r.removeAttribute('data-chf-' + k); }
    });
    if (any) rules();
  }
  apply();
  /* ٢ يناير ٢٠٢٧: apply() وقت التحميل بيلاقي localStorage لسه مش جاهز في بعض الفتحات
     (بيترجع فاضي)، فبنعيد التطبيق بعد ما الصفحة تجهز. */
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
    else apply();
    window.addEventListener('load', apply);
    /* ٢ يناير ٢٠٢٧: على صفحة القراءة في إصحاح، القراءة الأولى لـlocalStorage وقت التحميل
       بترجع فاضي (اتقاس ٣ مرات). بنعيد المحاولة كام مرة قصيرة، وأول ما الصفحة تلمس
       أو تتغيّر حالتها، لحد ما الاختيار يتقرا. */
    var n = 0, iv = setInterval(function () { apply(); if (++n > 15) clearInterval(iv); }, 700);
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, apply, { passive: true, once: true });
    });
  } catch (e) { }
  /* لو الاختيار اتغيّر من شل «مزيد» أو من تبويب تاني */
  window.addEventListener('storage', function (e) { if (!e || e.key === KEY) apply(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) apply(); });
  window.__chfApply = apply;
})();
