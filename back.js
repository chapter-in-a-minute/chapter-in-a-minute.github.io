/* رجوع خطوة واحدة — سكربت واحد لكل الصفحات
   - أي زر/رابط «رجوع» بيرجع خطوة واحدة لورا في تاريخ التصفح.
   - لو مفيش خطوة سابقة جوه الموقع (اتفتح من لينك مباشر أو من الشاشة الرئيسية)، بيروح للبيت "/".
   - لو الصفحة مفيهاش زر رجوع ظاهر خالص، بيعمل زر صغير فوق يمين.
   - مش بيمسك زر رجوع المتصفح نفسه ولا بيمنعه. */
(function () {
  'use strict';
  var K = 'site-nav-v2';
  var SEL = 'a.bk[href],a.tbk[href],a.bkhub[href],a[data-back][href],.appbar-back[href],a[aria-label="رجوع"][href],#backBtn';
  var here = location.pathname + location.search;

  function read() { try { return JSON.parse(sessionStorage.getItem(K) || '[]') || []; } catch (e) { return []; } }
  function write(s) { try { sessionStorage.setItem(K, JSON.stringify(s.slice(-40))); } catch (e) {} }

  var stack = read();
  if (stack[stack.length - 1] !== here) {
    if (stack.length > 1 && stack[stack.length - 2] === here) stack.pop();
    else stack.push(here);
    write(stack);
  }
  var hasStep = stack.length > 1;

  function goBack() {
    if (hasStep && history.length > 1) { history.back(); return; }
    location.href = '/';
  }

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!t) return;
    var h = t.getAttribute('href') || '';
    if (h && h.charAt(0) === '#') return;             // تنقّل داخلي: سيب التطبيق يتصرف
    var u;
    try { u = new URL(h || '/', location.href); } catch (x) { return; }
    if (u.origin !== location.origin) return;         // ممنوع الخروج بره الموقع
    e.preventDefault();
    e.stopPropagation();
    goBack();
  }, true);

  function shown(el) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || s.opacity === '0') return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    return r.top > -4 && r.bottom < innerHeight + 400;
  }
  function anyBack() {
    var list = document.querySelectorAll(SEL);
    for (var i = 0; i < list.length; i++) if (shown(list[i])) return true;
    return false;
  }
  function blocker(hit, self) {
    if (!hit || hit === self || self.contains(hit)) return false;
    var n = hit, i = 0;
    while (n && n !== document.body && i < 8) {
      var s = getComputedStyle(n);
      if (s.position === 'fixed' || s.position === 'sticky') return true;   // بانر تثبيت أو شريط سفلي
      var t = n.tagName;
      if (t === 'A' || t === 'BUTTON' || t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return true;
      n = n.parentElement; i++;
    }
    return false;
  }
  function make() {
    if (anyBack()) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'backBtn';
    b.textContent = 'رجوع';
    b.setAttribute('aria-label', 'رجوع خطوة واحدة');
    b.style.cssText = 'position:fixed;bottom:calc(14px + env(safe-area-inset-bottom));inset-inline-end:10px;z-index:2147483000;' +
      'min-height:44px;min-width:78px;padding:0 16px;border-radius:999px;border:1px solid rgba(169,123,34,.75);' +
      'background:#fffdf8;color:#7c2233;font:800 15px/1 "Almarai",system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;' +
      'box-shadow:0 6px 18px rgba(0,0,0,.18);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px';
    if (document.documentElement.getAttribute('data-theme') === 'dark' ||
        (!document.documentElement.getAttribute('data-theme') && matchMedia && matchMedia('(prefers-color-scheme:dark)').matches)) {
      b.style.background = '#241d17';
      b.style.color = '#f2e8d4';
    }
    document.body.appendChild(b);
    /* ما يغطّيش زر ولا بانر تثبيت: لو فيه حاجة تحته، يطلع لفوق */
    var step = 0;
    b.style.pointerEvents = 'none';          // عشان نقدر نبص على اللي تحته
    while (step < 4) {
      var r = b.getBoundingClientRect();
      var hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (!blocker(hit, b)) break;
      step++;
      b.style.bottom = 'calc(' + (14 + 56 * step) + 'px + env(safe-area-inset-bottom))';
    }
    b.style.pointerEvents = 'auto';
  }
  function boot() { try { make(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 400);
  setTimeout(boot, 1800);
})();
