/* update-toast — إشعار تحديث علوي، بسيط وآمن.
   مفيش زرار ومفيش انتظار: التحديث بيتم لوحده (skipWaiting + clients.claim).
   الإشعار بيظهر لحظة ما الصفحة تتحوّل للنسخة الجديدة، بيختفي لوحده بعد ثانيتين،
   ومابيمسكش أي دوس (pointer-events:none) ومابيقعدش فوق أي صف أزرار.
   مفيش أي reload من هنا. */
(function () {
  if (window.__updatePill) return;
  window.__updatePill = true;
  var sw = navigator.serviceWorker;
  if (!sw || !sw.addEventListener) return;

  var SHOW_MS = 2000;
  var CHECK_EVERY = 10 * 60 * 1000;
  var lastCheck = 0;
  var el = null, timer = null;

  function css() {
    if (document.getElementById('up-style')) return;
    var s = document.createElement('style');
    s.id = 'up-style';
    s.textContent =
      /* ٢٦ ديسمبر ٢٠٢٦ (CLS): كان بيتحرّك بـtransform في القياس فتتحسب قفزات تخطيط
         (٠٫٠٧٣٥ × ٤ = ٠٫٢٩ على القارئ). بقى ثابت مكانه (fixed + transform ثابت)
         وبيظهر بالشفافية بس — مفيش أي حركة تخطيط. */
      /* ٢٦ ديسمبر ٢٠٢٦ — الملف ده مشترك مع ٨ تطبيقات. الرفع لـ140px مطلوب في إصحاح بس
         (شريط سفلي صفّين)، فبنحطه متغيّر على :root هناك وبنسيب 14px للباقي. */
      (location.pathname.indexOf('/chapter') === 0 ? ':root{--up-toast-base:140px}' : '') +
      '#up-toast{position:fixed;z-index:2147482000;left:50%;bottom:calc(var(--up-toast-base,14px) + var(--up-toast-lift,0px) + env(safe-area-inset-bottom,0px));' +
      'transform:translate(-50%,0);opacity:0;visibility:hidden;will-change:opacity;contain:layout style;pointer-events:none;' +
      'background:#0e3440;color:#f5efe3;border:1px solid rgba(176,141,63,.55);border-radius:999px;' +
      'padding:8px 16px;font-size:.84rem;font-weight:700;line-height:1.2;white-space:nowrap;' +
      "font-family:system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;direction:rtl;" +
      'box-shadow:0 8px 22px rgba(14,52,64,.28);transition:transform .25s ease,opacity .25s ease;' +
      'max-width:calc(100vw - 24px);overflow:hidden;text-overflow:ellipsis}' +
      '#up-toast.on{opacity:1;visibility:visible}' +
      '@media (prefers-reduced-motion:reduce){#up-toast{transition:none}}';
    (document.head || document.documentElement).appendChild(s);
  }

  function show(msg) {
    if (window.__updGoing) return;
    css();
    if (!el) {
      el = document.createElement('div');
      el.id = 'up-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      /* ٢٦ ديسمبر ٢٠٢٦: ستايل مضمّن احتياطي — لو الورقة اتأخرت أو اتمنعت، الإشعار يفضل
         ثابت تحت ومش بيدخل في تخطيط الصفحة ولا بيعمل فوق أي عنوان. */
      el.style.cssText = 'position:fixed;z-index:2147482000;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));' +
        'transform:translate(-50%,0);opacity:0;visibility:hidden;pointer-events:none;max-width:calc(100vw - 24px)';
      (document.body || document.documentElement).appendChild(el);
    }
    el.textContent = msg || 'تم تحديث التطبيق';
    el.classList.add('on');
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      if (el) el.classList.remove('on');
    }, SHOW_MS);
  }

  /* ٢٥ ديسمبر ٢٠٢٦: كان مفيش reload خالص — الـSW الجديد ياخد التحكم، الإشعار يقول
     «تم تحديث التطبيق»، والصفحة تكمّل على الـJS/CSS القديمين في الذاكرة للأبد.
     بقى reload واحد محمي: مرة لكل تحديث، ومن غير reload في أول تثبيت. */
  var hadController = !!sw.controller;
  var didReload = false;
  sw.addEventListener('controllerchange', function () {
    show('تم تحديث التطبيق');
    /* ٢٦ ديسمبر ٢٠٢٦ (وقوع): أول تثبيت بياخد التحكم مرتين (تسجيلين لـsw.js)، والمرة
       التانية كانت بتتقرا كأنها «تحديث» فالصفحة تعيد التحميل أول كل فتحة.
       القاعدة: صفحة فتحت من غير عامل ما تعيدش التحميل أبدًا، وأقصى reload واحد للصفحة. */
    if (!hadController || didReload) return;
    didReload = true;
    try {
      if (sessionStorage.getItem('up-rl')) return;
      sessionStorage.setItem('up-rl', '1');
    } catch (e) { }
    location.reload();
  });
  /* الصفحة ثبتت خلاص تحت تحكم الـSW — نفتح الباب للتحديث الجاي بعد ٣٠ ثانية استقرار. */
  try { if (sw.controller) setTimeout(function () { try { sessionStorage.removeItem('up-rl'); } catch (e) { } }, 30000); } catch (e) { }

  /* فحص هادي للتحديث عند الرجوع للتطبيق — من غير أي واجهة. */
  function check() {
    var now = Date.now();
    if (now - lastCheck < CHECK_EVERY) return;
    lastCheck = now;
    try {
      sw.getRegistration().then(function (r) { if (r && r.update) r.update().catch(function () { }); }).catch(function () { });
    } catch (e) { }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') check();
  });
  setTimeout(check, 8000);
})();
