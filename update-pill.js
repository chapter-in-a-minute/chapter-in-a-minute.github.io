/* update-pill — زرار «حدّث الآن» لكل التطبيقات.
   هادي طول الوقت، وبيضوي لما يبقى فيه نسخة جديدة جاهزة على الجهاز.
   الدوسة بتفعّل النسخة الجديدة وتعيد التحميل مرة واحدة، على نفس الشاشة اللي هو فيها. */
(function () {
  if (window.__updatePill) return;
  window.__updatePill = true;
  var sw = navigator.serviceWorker;
  if (!sw || !sw.getRegistration || !sw.addEventListener) return;

  var CHECK_EVERY = 10 * 60 * 1000;      /* فحص التحديث عند الرجوع للتطبيق، مش أكتر من كل ١٠ دقايق */
  var lastCheck = 0;
  var reg = null;
  var el = null, btn = null, dot = null;
  var updating = false;
  var dismissed = false;
  try { dismissed = sessionStorage.getItem('up-dismiss') === '1'; } catch (e) { }

  function css() {
    if (document.getElementById('up-style')) return;
    var s = document.createElement('style');
    s.id = 'up-style';
    s.textContent =
      '#up-pill{position:fixed;z-index:2147482000;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom,0px));' +
      'display:flex;justify-content:center;pointer-events:none;transform:translateY(140%);opacity:0;' +
      'transition:transform .32s cubic-bezier(.2,.8,.25,1),opacity .24s ease;padding:0 12px;' +
      "font-family:system-ui,-apple-system,'Segoe UI',Tahoma,Arial,sans-serif;direction:rtl}" +
      '#up-pill.on{transform:translateY(0);opacity:1}' +
      '#up-pill .up-in{pointer-events:auto;display:flex;align-items:center;gap:10px;max-width:100%;' +
      'background:#0e3440;color:#f5efe3;border:1px solid rgba(176,141,63,.55);border-radius:999px;' +
      'padding:9px 10px 9px 16px;box-shadow:0 10px 28px rgba(14,52,64,.28),0 0 0 0 rgba(176,141,63,.5);' +
      'animation:up-glow 2.6s ease-in-out infinite}' +
      '@keyframes up-glow{0%,100%{box-shadow:0 10px 28px rgba(14,52,64,.28),0 0 0 0 rgba(176,141,63,.45)}' +
      '50%{box-shadow:0 10px 28px rgba(14,52,64,.32),0 0 0 6px rgba(176,141,63,.16)}}' +
      '#up-pill .up-dot{width:9px;height:9px;border-radius:50%;background:#b08d3f;flex:0 0 auto;' +
      'animation:up-dot 2.6s ease-in-out infinite}' +
      '@keyframes up-dot{0%,100%{opacity:.55;transform:scale(.9)}50%{opacity:1;transform:scale(1.15)}}' +
      '#up-pill .up-tx{font-size:.86rem;font-weight:600;line-height:1.2;white-space:nowrap}' +
      '#up-pill .up-go{font:inherit;font-size:.86rem;font-weight:700;padding:8px 16px;border:0;border-radius:999px;' +
      'background:#b08d3f;color:#22303a;cursor:pointer;flex:0 0 auto}' +
      '#up-pill .up-go[disabled]{opacity:.65;cursor:default}' +
      '#up-pill .up-x{font:inherit;font-size:1rem;line-height:1;background:transparent;border:0;color:#f5efe3;' +
      'opacity:.55;padding:6px;cursor:pointer;flex:0 0 auto}' +
      '#up-pill .up-x:hover{opacity:.9}' +
      '@media (prefers-reduced-motion:reduce){#up-pill .up-in,#up-pill .up-dot{animation:none}' +
      '#up-pill{transition:none}}';
    (document.head || document.documentElement).appendChild(s);
  }

  function build() {
    if (el) return;
    css();
    el = document.createElement('div');
    el.id = 'up-pill';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="up-in"><span class="up-dot" aria-hidden="true"></span>' +
      '<span class="up-tx">نسخة جديدة جاهزة</span>' +
      '<button class="up-go" type="button">حدّث الآن</button>' +
      '<button class="up-x" type="button" aria-label="بعدين">✕</button></div>';
    (document.body || document.documentElement).appendChild(el);
    btn = el.querySelector('.up-go');
    dot = el.querySelector('.up-dot');
    btn.addEventListener('click', go);
    el.querySelector('.up-x').addEventListener('click', function () {
      dismissed = true;
      try { sessionStorage.setItem('up-dismiss', '1'); } catch (e) { }
      hide();
    });
  }

  function show() {
    if (updating || dismissed) return;
    build();
    el.classList.add('on');
  }
  function hide() { if (el) el.classList.remove('on'); }

  function busy() {
    if (!el) return;
    if (dot) dot.style.display = 'none';
    var tx = el.querySelector('.up-tx');
    if (tx) tx.textContent = 'بيتحدّث…';
    if (btn) { btn.disabled = true; btn.textContent = 'لحظة'; }
    var x = el.querySelector('.up-x');
    if (x) x.style.display = 'none';
  }

  function go() {
    if (updating) return;
    updating = true;
    busy();
    var gone = false;
    var reload = function () {
      if (gone) return;
      gone = true;
      try { sessionStorage.removeItem('up-dismiss'); } catch (e) { }
      location.reload();
    };
    /* النسخة الجديدة بتاخد التحكم → إعادة تحميل واحدة. ولو ماردّتش في ٥ ثواني، منعّلش المستخدم */
    sw.addEventListener('controllerchange', reload);
    try {
      try { window.__updGoing = true; } catch (e) { }
      if (reg && reg.waiting) {
        /* الشكلين: النص 'skip' اللي كل الـSWs الحالية بتفهمه، والكائن لو طبقة الدرع غيّرت العقد */
        reg.waiting.postMessage('skip');
        try { reg.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (e) { }
      } else reload();
    } catch (e) { reload(); }
    setTimeout(reload, 5000);
  }

  function watch(worker) {
    if (!worker || worker.__upWatched) return;
    worker.__upWatched = true;
    /* نسخة أحدث: نلغي «بعدين» القديم، التحديث الجديد يستاهل يبان */
    dismissed = false;
    try { sessionStorage.removeItem('up-dismiss'); } catch (e) { }
    worker.addEventListener('statechange', function () {
      if (worker.state === 'installed' && sw.controller) show();
      if (worker.state === 'redundant') hide();
    });
  }

  function wire(r) {
    if (!r) return;
    reg = r;
    /* فيه نسخة مستنية من فتحة سابقة؟ نستنى ثانية ونص لحد ما الصفحة تهدى وبعدها نضوي */
    if (r.waiting && sw.controller) setTimeout(show, 1500);
    watch(r.installing);
    r.addEventListener('updatefound', function () { watch(r.installing); });
  }

  function check(force) {
    if (!navigator.onLine) return;
    if (!reg) { sw.getRegistration().then(wire); return; }
    var now = Date.now();
    if (!force && now - lastCheck < CHECK_EVERY) return;
    lastCheck = now;
    try { reg.update(); } catch (e) { }
    if (reg.waiting && sw.controller) show();
  }

  /* أول ما الصفحة تخلص تحميل، وبعد كده عند الرجوع للتطبيق أو رجوع التركيز عليه */
  function boot() {
    sw.getRegistration().then(function (r) { wire(r); }, function () { });
    setTimeout(function () { check(true); }, 4000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
    window.addEventListener('focus', function () { check(); });
    window.addEventListener('online', function () { check(true); });
  }

  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);
})();
