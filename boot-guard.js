/* boot-guard v2 — شبكة أمان فتح التطبيقات + فصل التخزين بين التطبيقات.
   (١) لو الصفحة خلّصت تحميل وما رسمتش محتوى: محاولة إصلاح واحدة، وبعدها كارت عربي.
   (٢) الإصلاح مقصور على التطبيق الحالي: كاشاته هو، والـSW بتاعه هو، ومفاتيح تخزينه هو.
   (٣) window.__shield واجهة صغيرة لأي زرار «إعادة ضبط» جوه أي تطبيق.
   تحميله: <script src="/boot-guard.js" defer> في كل صفحة. */
(function () {
  if (window.__bootGuard) return;
  window.__bootGuard = true;

  var here = location.pathname.replace(/[^/]*$/, '') || '/';
  if (here.length > 1 && here.slice(-1) !== '/') here += '/';

  var APPS = [
    ['/', ['hub-shell-'], ['hub:', 'hub.']],
    ['/katamares/', ['kat-'], ['kat:', 'kat.']],
    ['/bible-characters/men/', ['bcm-', 'bcx-'], ['bc:', 'bcm:']],
    ['/bible-characters/women/', ['bcw-', 'bcx-'], ['bc:', 'bcw:']],
    ['/bible-characters/', ['bcx-', 'bcm-', 'bcw-'], ['bc:', 'bc.']],
    ['/chapter/', ['ekhah-'], ['ekhah:', 'ekhah-']],
    ['/occasions/', ['occ-'], ['occ:', 'occ.']],
    ['/p-oudq13o7z7f966dgwofy5pig/', ['psy-'], ['psy:', 'psy.']],
    ['/part4/', ['part4-'], ['part4:', 'part4.']],
    ['/drasat/', ['drasat-'], ['drasat:', 'drasat.']],
    ['/kapsulat/', ['kapsulat-', 'kaps-'], ['kaps:', 'kaps.']],
    ['/defa3iyat/', ['dfa-'], ['dfa:', 'dfa.']],
    ['/privacy/', ['hub-shell-'], ['hub:', 'hub.']]
  ];
  var pref = [], storePref = [];
  for (var i = 0; i < APPS.length; i++) {
    if (APPS[i][0] === here) { pref = APPS[i][1]; storePref = APPS[i][2]; break; }
  }
  if (!pref.length) { var m = here.match(/^\/([a-z0-9-]+)\/$/); if (m) { pref = [m[1] + '-']; storePref = [m[1] + ':', m[1] + '.']; } }

  function ownName(n) { n = String(n);
    if (n.indexOf('data') !== -1) return false;   /* كاش محتوى — مايتمسحش أبدًا */
    for (var i = 0; i < pref.length; i++) if (n.indexOf(pref[i]) === 0) return true; return false; }
  function ownKey(k) { k = String(k); for (var i = 0; i < storePref.length; i++) if (k.indexOf(storePref[i]) === 0) return true; return false; }

  /* clear() في أي تطبيق مايمسحش بيانات تطبيق تاني */
  try {
    ['localStorage', 'sessionStorage'].forEach(function (name) {
      var s;
      try { s = window[name]; } catch (e) { return; }
      if (!s || !s.clear) return;
      try {
        Object.defineProperty(s, 'clear', {
          configurable: true, writable: true,
          value: function () {
            if (!storePref.length) return;
            var dead = [];
            for (var i = 0; i < s.length; i++) { var k = s.key(i); if (k !== null && ownKey(k)) dead.push(k); }
            for (var j = 0; j < dead.length; j++) { try { s.removeItem(dead[j]); } catch (e) { } }
          }
        });
      } catch (e) { }
    });
  } catch (e) { }

  function resetApp() {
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
          return Promise.all(ks.filter(ownName).map(function (k) { return caches.delete(k); }));
        }).catch(function () { }));
      }
    } catch (e) { }
    return Promise.all(jobs);
  }
  window.__shield = { app: here, cachePrefixes: pref, storagePrefixes: storePref, reset: resetApp, version: 2 };

  /* ٣١ ديسمبر ٢٠٢٦: بنسجّل نتيجة persist() عشان تتقاس (localStorage: bg.persisted / bg.persistedNow).
     سفاري بتمسح كل التخزين بعد ٧ أيام من غير تفاعل إلا لو التطبيق مضاف للشاشة — وpersist() بيسأل المتصفح
     يحتفظ. بنسجّل بس، مفيش أي تغيير في الشاشة أو أي رسالة. */
  try {
    if (navigator.storage && navigator.storage.persist) {
      try {
        navigator.storage.persist().then(function (ok) {
          try { localStorage.setItem('bg.persisted', ok ? '1' : '0'); } catch (e) { }
        }, function () { try { localStorage.setItem('bg.persisted', 'err'); } catch (e) { } });
      } catch (e) { }
      try {
        if (navigator.storage.persisted) navigator.storage.persisted().then(function (p) {
          try { localStorage.setItem('bg.persistedNow', p ? '1' : '0'); } catch (e) { }
        }, function () { });
      } catch (e) { }
    }
  } catch (e) { }

  var KEY = 'bootguard:' + here;
  var fired = false;

  /* ٢٥ ديسمبر ٢٠٢٦: في كبسولات كان innerText بيعدّ نص بكرات مخفية (لوحة التاريخ)، فالصفحة الفاضية
     كانت بتعدّي «فيها محتوى» وماكانش بيحصل أي إصلاح. للكبسولات بنعدّ النص المرئي بس. */
  function visibleText(el) {
    var out = '';
    (function walk(n) {
      if (!n) return;
      if (n.nodeType === 3) { out += n.nodeValue; return; }
      if (n.nodeType !== 1) return;
      var st = null; try { st = getComputedStyle(n); } catch (e) { }
      if (st && (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0')) return;
      if (n.getAttribute && n.getAttribute('aria-hidden') === 'true') return;
      if (n.id === 'splash') return;
      for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
    })(el);
    return out.replace(/[\s…·.\u200f\u200e]/g, '');
  }
  function hasContent() {
    /* ٢٧ ديسمبر ٢٠٢٦ (أداء): سكلتون الإقلاع المكتوب في الـHTML مش «محتوى» —
       لو الـJS وقع والسكلتون فضل، الحارس لازم يعرف إن الصفحة لسه فاضية. */
    try { if (document.querySelector('[data-boot-skel]')) return false; } catch (e) { }
    var el = document.getElementById('app') || document.querySelector('main') || document.body;
    if (!el) return false;
    if (here === '/kapsulat/') {
      if (document.getElementById('kaps-data-err')) return true;
      if (visibleText(el).length > 40) return true;
      try { if (document.querySelector('#m .card, #m .khero, #m .kcover')) return true; } catch (e) { }
      return false;
    }
    var t = (el.innerText || '').replace(/[\s…·.\u200f\u200e]/g, '');
    if (t.length > 40) return true;
    /* ٣١ ديسمبر ٢٠٢٦: عدد العناصر لوحده مش دليل — هيكل الصفحة الثابت (السكلتون/الفوتر)
       بيعدّي العدّاد، فالحارس كان بيسكت والتطبيق يفضل فاضي أوفلاين من غير أي رسالة.
       بنعدّ بس العناصر اللي بره [data-boot-skel]. */
    try {
      var all = el.querySelectorAll('*'), n = 0;
      for (var i = 0; i < all.length; i++) {
        if (all[i].closest && all[i].closest('[data-boot-skel]')) continue;
        n++;
      }
      if (n >= 6) return true;
    } catch (e) { }
    return false;
  }

  function reload() { resetApp().then(function () { location.reload(); }, function () { location.reload(); }); }

  /* ٣١ ديسمبر ٢٠٢٦ (أوفلاين): كارت النت. مفيش أي مسح هنا — «حدّث» أوفلاين كان بيشيل
     الـSW والكاش ويحوّل عطل لحظي لتطبيق مش بيفتح خالص. ولما النت يرجع بنعيد التحميل لوحدنا. */
  var NET_TRIES = 'bootguard-net-tries';
  function offlineCard() {
    if (document.getElementById('bootguard-card')) return;
    var wrap = document.createElement('div');
    wrap.id = 'bootguard-card';
    wrap.setAttribute('dir', 'rtl');
    wrap.innerHTML = '<div style="position:fixed;inset:0;z-index:2147483647;background:#f5efe3;color:#2b2118;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,\'Segoe UI\',Tahoma,Arial,sans-serif">'
      + '<div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px;box-shadow:0 6px 24px rgba(0,0,0,.08)">'
      + '<div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">مفيش نت دلوقتي</div>'
      + '<p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">التطبيق محتاج يتفتح مرة واحدة وهو على النت عشان ينزّل نسخته، وبعد كده يشتغل أوفلاين. افتح النت وسيب الصفحة، وهترجع لوحدها.</p>'
      + '<button id="bootguard-retry" type="button" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff;cursor:pointer">حاول تاني</button>'
      + '</div></div>';
    (document.body || document.documentElement).appendChild(wrap);
    var b = document.getElementById('bootguard-retry');
    if (b) b.addEventListener('click', function () { b.disabled = true; location.reload(); });
  }
  try {
    addEventListener('online', function () {
      if (!document.getElementById('bootguard-card')) return;
      var n = 0; try { n = +(sessionStorage.getItem(NET_TRIES) || 0); } catch (e) { }
      if (n >= 2) return;
      try { sessionStorage.setItem(NET_TRIES, String(n + 1)); } catch (e) { }
      location.reload();
    });
  } catch (e) { }

  function card() {
    if (document.getElementById('bootguard-card')) return;
    var wrap = document.createElement('div');
    wrap.id = 'bootguard-card';
    wrap.setAttribute('dir', 'rtl');
    wrap.innerHTML = '<div style="position:fixed;inset:0;z-index:2147483647;background:#f5efe3;color:#2b2118;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,\'Segoe UI\',Tahoma,Arial,sans-serif">'
      + '<div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e2d6c3;border-radius:16px;padding:22px 18px;box-shadow:0 6px 24px rgba(0,0,0,.08)">'
      + '<div style="font-size:1.05rem;font-weight:700;margin-bottom:8px">التطبيق ما فتحش صح</div>'
      + '<p style="margin:0 0 16px;font-size:.9rem;line-height:1.7;color:#6b5d4d">غالبًا نسخة قديمة عالقة على الجهاز. دوس «حدّث» وهيتنضّف كاش التطبيق ده لوحده ويتحمّل من جديد.</p>'
      + '<button id="bootguard-btn" type="button" style="font:inherit;font-weight:700;padding:12px 28px;border:0;border-radius:12px;background:#0e3440;color:#fff;cursor:pointer">حدّث</button>'
      + '<button id="bootguard-cancel" type="button" style="font:inherit;font-weight:700;padding:12px 20px;border:1px solid #cbbfa8;border-radius:12px;background:transparent;color:#6b5d4d;cursor:pointer;margin-inline-start:10px">إلغاء</button>'
      + '</div></div>';
    (document.body || document.documentElement).appendChild(wrap);
    var b = document.getElementById('bootguard-btn');
    if (b) b.addEventListener('click', function () {
      /* ٣١ ديسمبر ٢٠٢٦: أوفلاين ممنوع أي مسح — بنعرض كارت النت بدل ما نضيّع النسخة الأوفلاين */
      try { if (navigator.onLine === false) { offlineCard(); return; } } catch (e) { }
      b.disabled = true; reload();
    });
    /* «إلغاء»: نشيل الكارت ونسيب التطبيق زي ما هو — من غير أي مسح */
    var c = document.getElementById('bootguard-cancel');
    if (c) c.addEventListener('click', function () {
      try { wrap.parentNode ? wrap.parentNode.removeChild(wrap) : wrap.remove(); } catch (e) { }
    });
  }

  function fail() {
    if (fired || hasContent()) return;
    /* أونلاين ولسه بيحمّل؟ ده مش فشل — نستنى بدل ما نمسح ونعمل ريلود. */
    try { if (navigator.onLine !== false && document.readyState !== 'complete') return; } catch (e) { }
    fired = true;
    /* أوفلاين: إعادة الضبط بتشيل الـSW والكاش ومبتجيبش حاجة من النت،
       فبتحوّل عطل لحظي لتطبيق مش بيفتح خالص. الكارت بس. */
    try { if (navigator.onLine === false) { offlineCard(); return; } } catch (e) { }
    /* ٢٧ ديسمبر ٢٠٢٦ (أداء): مفيش مسح كاش تلقائي. الأول كان بيمسح كاش التطبيق ويسجّل خروج
       من الـSW ويعمل reload من نفسه أول ما يعدّي ١٥ ثانية — على نت بطيء سليم ده كان بيضيّع
       الكاش الأوفلاين ويخلي التطبيق يفتح مرتين. دلوقتي: كارت عربي، والمسح بس لما أبونا يدوس «حدّث». */
    card();
  }

  var started = Date.now();
  /* نت بطيء معروف؟ نستنى أطول بدل ما نعلن فشل. */
  var slow = false;
  try { var cn = navigator.connection; slow = !!(cn && /(^|\b)(slow-2g|2g|3g)$/.test(String(cn.effectiveType || ''))); } catch (e) { }
  function tick() {
    if (hasContent() || fired) return;
    var ready = document.readyState === 'complete';
    var waited = Date.now() - started;
    /* ٢٧ ديسمبر ٢٠٢٦: «الصفحة خلصت تحميل وباقية فاضية» = عطل حقيقي مش نت بطيء، فمفيش مضاعفة هنا (٢٠ ث).
       والمهلة النهائية (الصفحة لسه بتحميل) فاضلة ٣٥ ث زي الأول، و٥٥ على 2g/3g — عشان تطبيق مكسور
       ما يقعدش شاشة سودا دقيقة كاملة. */
    /* ١ يناير ٢٠٢٧ (أوفلاين): لو النت مقطوع والصفحة فاضية، ما نستناش ٢٠ ثانية على «بيحمّل». */
    try { if (navigator.onLine === false && waited > 6000 && !hasContent()) { fail(); return; } } catch (e) { }
    if ((ready && waited > 20000) || waited > (slow ? 55000 : 35000)) { fail(); return; }
    setTimeout(tick, 1500);
  }
  setTimeout(tick, 3000);

  addEventListener('error', function (e) {
    if (e && e.target && e.target.tagName && e.target !== window) return;
    setTimeout(fail, 1500);
  }, true);
  addEventListener('unhandledrejection', function () { setTimeout(fail, 1500); });
})();

/* ---- بوابة التخطيط الواسع (٢٤ ديسمبر ٢٠٢٦) ----
   كل تطبيقات البيت بتحمّل الملف ده، فبنستخدمه يحمّل /shared/ui/wide.js مرة واحدة.
   الملف ده بيحط data-wide على <html> للأجهزة اللي مفيهاش لمس خالص بس، فالتخطيط
   الواسع (عمود تنقل، ٣ أعمدة) بيتفعّل على الديسكتوب، والآيباد — باللمس أو بكيبورد
   ماجيك/تراكباد — بيفضل على تخطيط الموبايل. لو الملف ما اتحمّلش، مفيش data-wide،
   والتخطيط بيفضل تخطيط الموبايل — أأمن ناحية اللي أبونا طلبه. */
(function () {
  try {
    if (window.__wideGate) return;
    window.__wideGate = true;
    var s = document.createElement('script');
    s.src = '/shared/ui/wide.js';
    s.async = false;
    (document.head || document.documentElement).appendChild(s);
  } catch (e) { }
})();


