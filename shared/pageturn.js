/* ══════════════════════════════════════════════════════════════════════
   ورقة التقليب — v28 (١٧ ديسمبر ٢٠٢٦)

   بتشتغل في: إصحاح × دقيقة · الأجبية (تسبيح) · الجزء الرابع · كتاب الدين

   الفكرة: الورقة اللي بتتقلب هي صورة الشاشة كلها — الشريط العلوي
   والتبويبات والفوتر وكل بكسل ظاهر. مفيش أي عنصر بيفضل ثابت فوقها.

   الاستخدام (٣ أسطر في كل تطبيق):
       PageTurn.capture();        // قبل ما الصفحة تتغير
       ...ترسم الصفحة الجديدة...
       PageTurn.play(dir);        // dir > 0 = الصفحة الجاية، < 0 = اللي فاتت

   الورقة بتلف ٠ → ١٨٠° حوالين محور رأسي في نصها: الوش (الصفحة القديمة)
   بيبان لحد ٩٠°، وبعدها الضهر بيبان. الضهر بيتصوّر من الصفحة الجديدة
   بعد أول إطار، فآخر الحركة بيطابق اللي تحت الورقة بالظبط — الورقة
   تتشال من غير أي نقلة أو فلاش.

   مفيش أي لمس للنص ولا للاتجاه ولا للتمرير ولا للأوفلاين.
   ══════════════════════════════════════════════════════════════════════ */
(function (w, d) {
  'use strict';
  if (w.PageTurn) return;

  var DUR = 984;                       /* = مدة صوت التقليب بالظبط */
  var STAT = { cloneMs: 0, pinMs: 0, backMs: 0, turns: 0 };
  var shot = null, wrap = null, backDone = 0;

  function tnow() { return (w.performance && w.performance.now) ? w.performance.now() : Date.now(); }
  function reduced() { try { return w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function paper() {
    var c = '';
    try { c = getComputedStyle(d.body).backgroundColor; } catch (e) { }
    if (!c || /rgba\(0, 0, 0, 0\)|transparent/.test(c)) { try { c = getComputedStyle(d.documentElement).backgroundColor; } catch (e) { } }
    return (c && !/rgba\(0, 0, 0, 0\)/.test(c)) ? c : '#f5efe3';
  }
  function skip(el) {
    var t = el.tagName;
    if (t === 'SCRIPT' || t === 'STYLE' || t === 'LINK' || t === 'META' || t === 'AUDIO' ||
      t === 'VIDEO' || t === 'SOURCE' || t === 'NOSCRIPT' || t === 'TEMPLATE') return true;
    var c = el.classList;
    return !!(c && (c.contains('pt-wrap') || c.contains('pt-snap')));
  }

  /* العناصر الثابتة (fixed/sticky) بتتحوّل لمطلق في مكانها اللي كانت فيه
     على الشاشة بالظبط — عشان الشريط العلوي يبقى جوه الورقة في مكانه. */
  function pin(s, c, sx, sy) {
    var cs;
    try { cs = getComputedStyle(s); } catch (e) { return; }
    if (cs.position === 'fixed' || cs.position === 'sticky') {
      var r = s.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        if (cs.position === 'sticky') {
          /* الـsticky واخد مكان في التخطيط. بنسيب مكانه زي ما هو في الورقة
             وبنزحزحه هو نفسه لمكانه اللي كان باين فيه على الشاشة —
             كده الشريط العلوي بيدخل جوه الورقة من غير ما يزحزح اللي تحته. */
          var dy = 0, dx = 0;
          if (sy > 0) {
            /* قياس مكانه الأصلي بيتطلب إعادة تخطيط — بنعمله بس لو الصفحة متزحزحة */
            var sp = s.style.position, stp = s.style.top, sb = s.style.bottom;
            s.style.position = 'relative'; s.style.top = '0'; s.style.bottom = 'auto';
            var st = s.getBoundingClientRect();
            s.style.position = sp; s.style.top = stp; s.style.bottom = sb;
            dy = r.top - st.top; dx = r.left - st.left;
          }
          c.style.position = 'relative';
          c.style.top = '0'; c.style.bottom = 'auto';
          c.style.left = '0'; c.style.right = 'auto';
          if (dy || dx) c.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        } else {
          /* fixed جوه صورة الورقة بياخد مكانه بالنسبة للصورة نفسها (فيها
             transform) فقياسه هو نفسه قياس الشاشة — من غير أي حساب */
          c.style.position = 'fixed';
          c.style.left = r.left + 'px';
          c.style.top = r.top + 'px';
          c.style.right = 'auto';
          c.style.bottom = 'auto';
          c.style.width = r.width + 'px';
          c.style.height = r.height + 'px';
          c.style.margin = '0';
          c.style.transform = 'none';
        }
      }
    }
    var sc = s.children, dc = c.children;
    if (!sc.length || sc.length !== dc.length) return;
    for (var i = 0; i < sc.length; i++) pin(sc[i], dc[i], sx, sy);
  }

  /* صورة الشاشة الظاهرة كلها */
  function snap() {
    var de = d.documentElement;
    var vw = de.clientWidth, vh = w.innerHeight;
    var sx = w.pageXOffset || de.scrollLeft || 0;
    var sy = w.pageYOffset || de.scrollTop || 0;
    var bcs;
    try { bcs = getComputedStyle(d.body); } catch (e) { bcs = null; }

    var host = d.createElement('div');
    host.className = 'pt-snap';
    var inner = d.createElement('div');
    inner.className = d.body.className || '';
    inner.setAttribute('dir', de.getAttribute('dir') || 'rtl');
    inner.style.cssText = 'position:absolute;left:' + (-sx) + 'px;top:' + (-sy) + 'px;' +
      'width:' + Math.max(vw, de.scrollWidth) + 'px;' +
      'min-height:' + Math.max(vh, de.scrollHeight) + 'px;' +
      'background:' + ((bcs && bcs.backgroundColor) || 'transparent') + ';' +
      'color:' + ((bcs && bcs.color) || 'inherit') + ';';

    var t0 = tnow();
    var kids = d.body.children, made = [];
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (skip(el)) continue;
      var c;
      try { c = el.cloneNode(true); } catch (e) { continue; }
      inner.appendChild(c);
      made.push([el, c]);
    }
    var t1 = tnow();
    for (var j = 0; j < made.length; j++) pin(made[j][0], made[j][1], sx, sy);
    var t2 = tnow();
    STAT.cloneMs = Math.round(t1 - t0);
    STAT.pinMs = Math.round(t2 - t1);
    host.appendChild(inner);
    return host;
  }

  function capture() {
    if (wrap && wrap.parentNode) return;      /* تقليبة شغّالة — مفيش تقليب مزدوج */
    if (shot) return;
    try { shot = snap(); } catch (e) { shot = null; }
  }

  function remove() {
    if (wrap && wrap.parentNode) wrap.parentNode.removeChild(wrap);
    wrap = null;
  }

  function play(dir) {
    var front = shot; shot = null;
    if (reduced() || !front) return;
    if (wrap && wrap.parentNode) return;      /* مفيش تقليب مزدوج */
    var dirn = (dir < 0) ? -1 : 1;

    wrap = d.createElement('div');
    wrap.className = 'pt-wrap ' + (dirn > 0 ? 'pt-dir-f' : 'pt-dir-b');
    wrap.style.setProperty('--pt-dur', DUR + 'ms');
    wrap.style.setProperty('--pt-paper', paper());

    var under = d.createElement('div'); under.className = 'pt-under';
    var bl = d.createElement('i'); bl.className = 'pt-band pt-band-l';
    var br = d.createElement('i'); br.className = 'pt-band pt-band-r';
    var veil = d.createElement('i'); veil.className = 'pt-veil';
    under.appendChild(bl); under.appendChild(br); under.appendChild(veil);

    var leaf = d.createElement('div'); leaf.className = 'pt-leaf';
    var faceF = d.createElement('div'); faceF.className = 'pt-face pt-face-f';
    var shF = d.createElement('i'); shF.className = 'pt-sheen pt-sheen-f';
    faceF.appendChild(front); faceF.appendChild(shF);
    var faceB = d.createElement('div'); faceB.className = 'pt-face pt-face-b';
    var shB = d.createElement('i'); shB.className = 'pt-sheen pt-sheen-b';
    faceB.appendChild(shB);
    leaf.appendChild(faceF); leaf.appendChild(faceB);
    wrap.appendChild(under); wrap.appendChild(leaf);
    d.body.appendChild(wrap);
    STAT.turns++;

    /* الضهر = الصفحة الجديدة. بيتصوّر بعد أول إطار عشان التقليبة تبدأ فورًا
       ومش بيبان قبل ٩٠° فالتكلفة مخفية. */
    var mine = wrap, t0 = tnow();
    w.requestAnimationFrame(function () {
      if (wrap !== mine) return;
      try {
        var back = snap();
        faceB.insertBefore(back, shB);
        backDone = 1;
      } catch (e) { backDone = 0; }
      STAT.backMs = Math.round(tnow() - t0);
    });

    if (!w.__PT_HOLD) setTimeout(remove, DUR + 140);
  }

  /* للفحص البصري بس: تثبيت الحركة عند نسبة معيّنة بدقة.
     لازم الأنيميشن يبدأ من جديد بديل سالب — مجرد تغيير الـdelay على
     أنيميشن شغّال مش بيرجّعه لأول الحركة. */
  var ANIM = '.pt-leaf,.pt-veil,.pt-band,.pt-sheen';
  function frame(p) {
    if (!wrap) return 0;
    var els = [].slice.call(wrap.querySelectorAll(ANIM));
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.dataset.ptAnim) {
        var nm = '';
        try { nm = getComputedStyle(el).animationName || ''; } catch (e) { }
        if (!nm || nm === 'none') continue;
        el.dataset.ptAnim = nm;
      }
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
      el.style.animationDelay = (-(p * DUR)) + 'ms';
      el.style.animationPlayState = 'paused';
    }
    return els.length;
  }

  w.PageTurn = {
    capture: capture,
    play: play,
    frame: frame,
    remove: remove,
    stats: function () { return { cloneMs: STAT.cloneMs, pinMs: STAT.pinMs, backMs: STAT.backMs, turns: STAT.turns, backDone: backDone }; },
    duration: DUR
  };
})(window, document);
