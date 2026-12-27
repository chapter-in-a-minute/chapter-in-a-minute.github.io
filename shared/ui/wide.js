/* shared/ui/wide.js — ٢٤ ديسمبر ٢٠٢٦
   بوابة واحدة لتخطيط العرض الواسع في تطبيقات البيت.

   القاعدة اللي أبونا طلبها: الآيباد يفضل على تخطيط الموبايل في كل الأحوال —
   باللمس، وبكيبورد الماجيك/التراكباد كمان. عشان كده التخطيط الواسع (عمود
   تنقل على اليمين، ٣ أعمدة أقسام، ترويسة الديسكتوب) بيتفعّل بس على جهاز
   مفيهوش لمس خالص. أي جهاز عنده شاشة لمس (any-pointer: coarse) بيفضل على
   تخطيط الموبايل، مهما كان عرض شاشته.

   قبل كده كانت القواعد معلّقة على (hover: hover) و(pointer: fine)، وiPadOS
   لما بيتوصل بماوس أو تراكباد بيبلّغ الخاصيتين دول — فالتخطيط الواسع كان
   بيرجع تاني على الآيباد.

   الاستخدام في CSS:
     @media (min-width: 64em) { html[data-wide] [data-ui="v2"] … { … } }
*/
(function () {
  if (window.__wideGateInit) return; /* الملف ممكن يتحمّل مرتين (وسم في الصفحة + boot-guard) — مرة واحدة كفاية */
  window.__wideGateInit = true;
  var d = document.documentElement;
  if (!d) return;

  function hasTouch() {
    try {
      if (window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches) return true;
    } catch (e) { }
    try {
      if (navigator.maxTouchPoints > 1 && /iPad|Tablet|Android/i.test(navigator.userAgent || '')) return true;
    } catch (e) { }
    return false;
  }

  function apply() {
    if (hasTouch()) d.removeAttribute('data-wide');
    else d.setAttribute('data-wide', '1');
  }

  apply();

  try {
    var mq = window.matchMedia('(any-pointer: coarse)');
    if (mq.addEventListener) mq.addEventListener('change', apply);
    else if (mq.addListener) mq.addListener(apply);
  } catch (e) { }

  try { window.addEventListener('resize', apply, { passive: true }); } catch (e) { }
  try { window.addEventListener('orientationchange', apply, { passive: true }); } catch (e) { }
})();
