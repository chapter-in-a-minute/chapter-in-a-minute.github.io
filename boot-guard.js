/* boot-guard — شبكة أمان لفتح التطبيقات.
   لو التطبيق خلّص تحميل الصفحة وما رسمش محتوى، أو حصل خطأ قبل الرسم:
   محاولة إصلاح تلقائية واحدة (تفكيك الـSW + مسح الكاش + إعادة تحميل)،
   ولو رجعت تاني بتظهر كارت عربي فيه زر «حدّث». مفيش شاشة بيضا ومفيش خطأ صامت. */
(function () {
  if (window.__bootGuard) return;
  window.__bootGuard = true;
  var KEY = 'bootguard:' + location.pathname.replace(/[?#].*$/, '');
  var fired = false;

  function hasContent() {
    var el = document.getElementById('app') || document.querySelector('main') || document.body;
    if (!el) return false;
    var t = (el.innerText || '').replace(/[\s…·.\u200f\u200e]/g, '');
    if (t.length > 40) return true;
    /* نص قليل بس فيه عناصر مرسومة = التطبيق فتح وبيعرض حاجة، مش شاشة بيضا */
    try { if (el.querySelectorAll('*').length >= 6) return true; } catch (e) { }
    return false;
  }

  /* الإصلاح مقصور على التطبيق الحالي: كاشات التطبيق ده بس، وعامله هو بس.
     (قبل كده كان بيمسح كاشات كل التطبيقات، فتطبيق واحد بايظ يوقّع الباقي.) */
  var APPS = [
    ['/', ['hub-shell-']],
    ['/aerf2/', ['aerf2-']],
    ['/katamares/', ['kat-']],
    ['/bible-characters/men/', ['bcm-']],
    ['/bible-characters/women/', ['bcw-']],
    ['/bible-characters/', ['bcx-']],
    ['/chapter/', ['ekhah-']],
    ['/occasions/', ['occ-']],
    ['/psychopathy/', ['psy-']],
    ['/part4/', ['part4-']],
    ['/kapsulat/', ['kaps-']],
    ['/ayat/', ['ayat-']]
  ];
  var here = location.pathname.replace(/[^/]*$/, '') || '/';
  var pref = [];
  for (var i = 0; i < APPS.length; i++) if (APPS[i][0] === here) { pref = APPS[i][1]; break; }

  function clearAll() {
    var jobs = [];
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
        jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) {
          return Promise.all(rs.filter(function (r) {
            try { return new URL(r.scope).pathname === here; } catch (e) { return false; }
          }).map(function (r) { return r.unregister(); }));
        }).catch(function () { }));
      }
      if (window.caches && pref.length) {
        jobs.push(caches.keys().then(function (ks) {
          return Promise.all(ks.filter(function (k) {
            return pref.some(function (p) { return k.indexOf(p) === 0; });
          }).map(function (k) { return caches.delete(k); }));
        }).catch(function () { }));
      }
    } catch (e) { }
    return Promise.all(jobs);
  }

  function reload() {
    var go = function () { location.reload(); };
    clearAll().then(go, go);
  }

  function card() {
    if (document.getElementById('bootguard-card')) return;
    var wrap = document.createElement('div');
    wrap.id = 'bootguard-card';
    wrap.setAttribute('dir', 'rtl');
    wrap.innerHTML = '<div style="position:fixed;inset:0;z-index:2147483647;background:#f5efe3;color:#2b2118;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,\'Segoe UI\',Tahoma,Arial,sans-serif">'
      + '<div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px;box-shadow:0 6px 24px rgba(0,0,0,.08)">'
      + '<div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div>'
      + '<p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">غالبًا نسخة قديمة عالقة على الجهاز. دوس «حدّث» وهيتنضّف الكاش ويتحمّل من جديد.</p>'
      + '<button id="bootguard-btn" type="button" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff;cursor:pointer">حدّث</button>'
      + '</div></div>';
    (document.body || document.documentElement).appendChild(wrap);
    var b = document.getElementById('bootguard-btn');
    if (b) b.addEventListener('click', function () { b.disabled = true; reload(); });
  }

  function fail() {
    if (fired || hasContent()) return;
    fired = true;
    var seen = false;
    try { seen = sessionStorage.getItem(KEY) === '1'; } catch (e) { }
    if (!seen) {
      try { sessionStorage.setItem(KEY, '1'); } catch (e) { }
      reload();
      return;
    }
    card();
  }

  var started = Date.now();
  function tick() {
    if (hasContent() || fired) return;
    var ready = document.readyState === 'complete';
    var waited = Date.now() - started;
    if ((ready && waited > 10000) || waited > 25000) { fail(); return; }
    setTimeout(tick, 1500);
  }
  setTimeout(tick, 3000);

  addEventListener('error', function (e) {
    if (e && e.target && e.target.tagName && e.target !== window) return; /* أخطاء تحميل الأصول مش أخطاء تشغيل */
    setTimeout(fail, 1500);
  }, true);
  addEventListener('unhandledrejection', function () { setTimeout(fail, 1500); });
})();
