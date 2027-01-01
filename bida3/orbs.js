/* ===== بدع وهرطقات — «المزيد» أزرار دائرية (٢٧ ديسمبر ٢٠٢٦) =====
   قرار أبونا: نفس سلوك إصحاح حرفيًا — الزر العائم على شمال الشاشة، والضغط عليه بيطلّع
   أوامر التطبيق نفسه كأزرار دائرية فوقه، كل واحد بينفّذ أمره على طول من غير ورقة.
   أوامر التطبيق هنا ٧ بس: ٤ تابات (العقيدة · البدع · الهرطقات · اختلافات وطائف) + بحث
   + حجم الخط + الوضع. مفيش تباعد في التطبيق ده، فمفيش دايرة له، ومفيش أمر اتزاد أو اتشال.
   كل دايرة بتنادي نفس الزر الحقيقي اللي في الصفحة (أو نفس مسار التطبيق) — مفيش منطق مكرّر.
   مفيش لمس لأي محتوى أو نص أو ترجمة أو مسار أو كاش. */
(function () {
  'use strict';

  var STEPS = [130, 140, 150];   /* البكرة بتعرض fs×١٫٤ — يعني ١٣٠→١٥٠ على الشاشة */

  function E(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function SVG24(d) {
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  }
  var IC = {
    find: SVG24('<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>'),
    sun: SVG24('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/>'),
    moon: SVG24('<path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7Z"/>')
  };

  var CMDS = [
    { k: 'tab:aqida',   lb: 'العقيدة',        ic: 'ع' },
    { k: 'tab:bida3',   lb: 'البدع',          ic: 'ب' },
    { k: 'tab:haraqat', lb: 'الهرطقات',       ic: 'ه' },
    { k: 'tab:tawaif',  lb: 'اختلافات وطائف', ic: 'ط' },
    { k: 'search',      lb: 'بحث',            ic: IC.find },
    { k: 'fs',          lb: 'حجم الخط',       ic: SVG24('<path d="M2.6 18.2 5.4 12.2 8.2 18.2"/><path d="M3.6 15.9h3.6"/><path d="M10.6 18.4 15.8 5.6 21 18.4"/><path d="M12.5 14.7h6.6"/>') },
    { k: 'night',       lb: 'الوضع',          ic: IC.moon }
  ];

  /* ---------------- CSS ---------------- */
  function ensureCSS() {
    var s = document.getElementById('bdm-css');
    if (s && s.getAttribute('data-v') === '4') return;
    if (!s) {
      s = document.createElement('style');
      s.id = 'bdm-css';
      (document.head || document.documentElement).appendChild(s);
    }
    s.textContent = [
      '.bdm-fab{position:fixed;z-index:60;bottom:calc(160px + env(safe-area-inset-bottom,0px));inset-inline-end:12px;display:flex;flex-direction:column;align-items:flex-end;gap:9px}',
      '.bdm-fab[hidden]{display:none!important}',
      '.bdm-scrim{position:fixed;inset:0;padding:0;margin:0;border:0;background:transparent;-webkit-tap-highlight-color:transparent}',
      '.bdm-scrim[hidden]{display:none!important}',
      /* ٢٧ ديسمبر ٢٠٢٦ (طلب أبونا): الدواير صف واحد، مش شبكة — سبعة في صف، الأسماء تحت كل دايرة. */
      '.bdm-orbs{display:flex;flex-direction:row;align-items:flex-start;gap:6px;padding:8px 8px 7px;border-radius:20px;background:var(--card);border:1px solid var(--gold);box-shadow:0 14px 34px -18px rgba(110,26,36,.5)}',
      '.bdm-orbs[hidden]{display:none!important}',
      '.bdm-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:0;margin:0;width:var(--bdm-orb,44px);min-width:0;flex:0 0 auto;background:none;border:0;font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
      '.bdm-orb{width:var(--bdm-orb,44px);height:var(--bdm-orb,44px);border-radius:50%;display:grid;place-items:center;padding:0;margin:0;font-family:inherit;font-size:17px;font-weight:700;line-height:1;color:var(--acc);background:var(--bg);border:1px solid var(--gold);box-shadow:0 6px 14px -12px rgba(110,26,36,.7);-webkit-tap-highlight-color:transparent}',
      '.bdm-orb svg{width:21px;height:21px;display:block}',
      '.bdm-c:active .bdm-orb{transform:scale(.94)}',
      '.bdm-lb{font-size:9.5px;font-weight:700;line-height:1.15;color:var(--acc);white-space:normal;text-align:center;max-width:100%;overflow-wrap:anywhere;text-shadow:0 0 3px var(--card),0 0 4px var(--card)}',
      '.bdm-f{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-family:inherit;font-size:23px;line-height:1;color:#f7efe1;background:#6E1A24;border:1px solid #C8A24A;box-shadow:0 12px 26px -14px rgba(110,26,36,.6),0 2px 6px rgba(110,26,36,.07);transition:transform .22s ease;-webkit-tap-highlight-color:transparent}',
      '.bdm-fab.open .bdm-f{transform:rotate(45deg);box-shadow:0 0 0 3px rgba(200,162,74,.42),0 12px 26px -14px rgba(110,26,36,.6)}',
      '.bdm-toast{position:fixed;z-index:70;bottom:84px;inset-inline-end:14px;padding:9px 14px;border-radius:999px;background:#6E1A24;color:#f7efe1;border:1px solid #C8A24A;font-family:inherit;font-size:12.5px;font-weight:700;box-shadow:0 10px 24px -14px rgba(0,0,0,.5)}',
      /* على ٣٢٠ سبع دواير × ٤٤px = ٣٠٨px، فالمساحة كلها بتتاخد: الفراغات بتختفي والحشو يقلّ
         عشان الدايرة تفضل ٤٤px بالظبط من غير فيض أفقي ولا قص. */
      '@media (max-width:344px){.bdm-orbs{gap:0;padding:6px 2px 5px}.bdm-lb{font-size:7.9px;line-height:1.12;letter-spacing:-.15px;overflow-wrap:anywhere;padding:0;box-sizing:border-box}}',
      /* ٢٧ ديسمبر ٢٠٢٦ (عطل قديم في الستارة، مش من الدوائر): زر الوضع في الهيدر كان بيعرض
         الأيقونتين مع بعض، ولونهما نبيتي على خلفية نبيتي في الوضع النهاري — فيبقى المستطيل فاضي.
         الإصلاح: أيقونة واحدة حسب الوضع، ولون ذهبي زي باقي أدوات الستارة. */
      'html body #view#view#view#view#view#view#view .bd-cur .hthm .i-sun{display:none!important}',
      'html body #view#view#view#view#view#view#view .bd-cur .hthm .i-moon{display:block!important}',
      'html[data-theme="night"] body #view#view#view#view#view#view#view .bd-cur .hthm .i-sun{display:block!important}',
      'html[data-theme="night"] body #view#view#view#view#view#view#view .bd-cur .hthm .i-moon{display:none!important}'
    ].join('');
    s.setAttribute('data-v', '4');
  }

  /* ---------------- الأدوات ---------------- */
  function toast(msg) {
    var old = document.querySelectorAll('.bdm-toast');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    var t = document.createElement('div');
    t.className = 'bdm-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 1700);
  }

  /* حجم الخط: بنحرّك نفس البكرة اللي في الستارة (نفس المخزّن ونفس متغيّر --fs)،
     فاللي على الشاشة هو اللي في البكرة بالظبط — ١٣٠ ← ١٤٠ ← ١٥٠ ← ١٣٠ */
  function curShown() {
    var fs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs'));
    if (!isFinite(fs) || !fs) fs = 100;
    return Math.round(fs * 1.4);
  }
  /* wheel.js بيعيد تموضع البكرة لوحده أكتر من مرة بعد التحميل (٧٠٠/١٥٠٠/٤٠٠٠ms)، ولو
     إحداها وقعت والبكرة لسه بتتقاس، الـscrollTop بيرجع صفر فتظهر ٥٠٪ والرقم المخزّن
     حاجة تانية. بنعيد تأكيد نفس القيمة بعد ما تستقر — بشرط إن محدش لفّ البكرة بنفسه. */
  function reassert(v) {
    var x = document.querySelector('.whl');
    if (!x || typeof x.__bawSet !== 'function') return;
    if (String(x.getAttribute('aria-valuenow')) !== String(v)) return;
    x.__bawSet(v);
  }
  function setShown(v) {
    var w = document.querySelector('.whl');
    if (w && typeof w.__bawSet === 'function') w.__bawSet(v);
    if (window.__bawApply) {
      window.__bawApply('fs', v);
      /* أول ٤٫٥ ثانية بعد أي تغيير: نأكّد الموضع كل ١٠٠ms (٤٥ محاولة رخيصة) لحد ما يستقر */
      var n = 0, iv = setInterval(function () {
        n++;
        var x = document.querySelector('.whl');
        if (n > 45 || !x || String(x.getAttribute('aria-valuenow')) !== String(v)) { clearInterval(iv); return; }
        x.__bawSet(v);
      }, 100);
      return;
    }
    var fs = Math.max(50, Math.min(200, Math.round(v / 1.4)));
    document.documentElement.style.setProperty('--fs', String(fs));
    document.documentElement.style.setProperty('--fsn', String(fs));
    try { localStorage.setItem('v7.fs', String(fs)); } catch (e) { }
  }
  function stepFont() {
    var cur = curShown(), next = null;
    for (var i = 0; i < STEPS.length; i++) if (STEPS[i] > cur + 2) { next = STEPS[i]; break; }
    if (next == null) next = STEPS[0];
    setShown(next);
    toast('حجم الخط ' + next + '٪');
    return next;
  }

  function realTab(id) {
    return document.querySelector('.bd-tab[data-b="' + id + '"]');
  }
  function doAct(k) {
    if (k.indexOf('tab:') === 0) {
      var id = k.slice(4);
      if (id === 'aqida' && window.AQTAB) { location.hash = '#/aq'; return; }
      var t = realTab(id);
      if (t) {
        if (t.getAttribute('aria-expanded') === 'true') {
          var pn = document.getElementById('bpanel');
          if (pn && !pn.hidden) { try { pn.scrollIntoView({ block: 'start' }); } catch (e) { } return; }
        }
        t.click();
        return;
      }
      location.hash = '#/b/' + id;
      return;
    }
    if (k === 'search') {
      var q = document.getElementById('q');
      if (q) { try { q.scrollIntoView({ block: 'center' }); } catch (e) { } try { q.focus({ preventScroll: true }); } catch (e) { q.focus(); } return; }
      location.hash = '#/';
      setTimeout(function () {
        var q2 = document.getElementById('q');
        if (q2) { try { q2.scrollIntoView({ block: 'center' }); } catch (e) { } q2.focus(); }
      }, 280);
      return;
    }
    if (k === 'fs') { stepFont(); return; }
    if (k === 'night') {
      /* شاشة العقيدة (#/aq) ليها زر وضع خاص بيها بـdata-aq */
      var b = document.querySelector('[data-act="night"]') || document.querySelector('[data-aq="night"]');
      if (b) b.click();
      setTimeout(function () { try { syncHeaderIcons(); } catch (e) { } }, 30);
      return;
    }
  }

  /* ---------------- البناء ---------------- */
  function build() {
    if (!document.body) return null;
    var fab = document.querySelector('[data-bdm="fab"]');
    if (!fab) {
      ensureCSS();
      var box = document.createElement('div');
      box.innerHTML =
        '<div class="bdm-fab" data-bdm="fab" hidden>' +
          '<button type="button" class="bdm-scrim" data-bdm="scrim" aria-label="إغلاق الأدوات" hidden></button>' +
          '<div class="bdm-orbs" data-bdm="orbs" role="dialog" aria-label="أوامر التطبيق" hidden></div>' +
          '<button type="button" class="bdm-f" data-bdm="toggle" aria-label="المزيد" aria-expanded="false"><i aria-hidden="true">⋯</i></button>' +
        '</div>';
      while (box.firstChild) document.body.appendChild(box.firstChild);
      fab = document.querySelector('[data-bdm="fab"]');
      bind(fab);
    }
    fab.hidden = false;
    return fab;
  }

  function paint(fab) {
    var panel = fab.querySelector('[data-bdm="orbs"]');
    if (!panel || panel.getAttribute('data-built') === '1') return;
    CMDS.forEach(function (it) {
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'bdm-c';
      c.setAttribute('data-bdm-cmd', it.k);
      c.setAttribute('aria-label', it.lb);
      var ic = it.ic;
      if (it.k === 'night') ic = (document.documentElement.getAttribute('data-theme') === 'night') ? IC.sun : IC.moon;
      c.innerHTML = '<span class="bdm-orb">' + (ic.charAt(0) === '<' ? ic : '<span>' + E(ic) + '</span>') + '</span>' +
        '<span class="bdm-lb" aria-hidden="true">' + E(it.lb) + '</span>';
      c.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        closePanel(fab);
        doAct(it.k);
      });
      panel.appendChild(c);
    });
    panel.setAttribute('data-built', '1');
  }

  function closePanel(fab) {
    fab = fab || document.querySelector('[data-bdm="fab"]');
    if (!fab) return;
    var p = fab.querySelector('[data-bdm="orbs"]');
    var sc = fab.querySelector('[data-bdm="scrim"]');
    var tg = fab.querySelector('[data-bdm="toggle"]');
    if (p) p.hidden = true;
    if (sc) sc.hidden = true;
    fab.classList.remove('open');
    if (tg) tg.setAttribute('aria-expanded', 'false');
  }
  function syncNight(fab) {
    var c = fab.querySelector('[data-bdm-cmd="night"] .bdm-orb');
    if (!c) return;
    c.innerHTML = (document.documentElement.getAttribute('data-theme') === 'night') ? IC.sun : IC.moon;
  }
  /* ٢٧ ديسمبر ٢٠٢٦: الصف الواحد بيتحطّ بالبكسل من الشاشة: العرض الطبيعي للصف، ولو مش داخل
     بيتقصّر على عرض الشاشة ناقص ٨px، والحد الشمال بيتظبّط جوّه الشاشة. القياس بالبكسل مش
     بخصائص منطقية — نفس اللي بنقيس بيه بعد كده. */
  function placeOrbs(fab) {
    var p = fab.querySelector('[data-bdm="orbs"]');
    var tg = fab.querySelector('[data-bdm="toggle"]');
    if (!p || p.hidden || !tg) return;
    /* ٢٧ ديسمبر ٢٠٢٦ (ملاحظة الناشر): على ويندوز/كروم شريط التمرير بياخد ١٥px من العرض،
       فـinnerWidth=٣٢٠ لكن العرض المتاح فعليًا ٣٠٥ — والصف كان بيتقصّ من اليمين.
       بنقيس على العرض المتاح (clientWidth)، ولو ٧×٤٤ مش داخلة بنقص قطر الدايرة
       بالقدر اللازم بس (مش الحشو ولا الصف) — من غير قص ومن غير فيض. */
    var avail = document.documentElement.clientWidth || window.innerWidth;
    p.style.position = 'fixed';
    p.style.top = 'auto';
    p.style.right = 'auto';
    p.style.setProperty('--bdm-orb', '44px');
    p.style.width = 'max-content';
    p.style.left = '0px';
    var nat = Math.ceil(p.getBoundingClientRect().width) || 0;
    var maxW = Math.max(160, avail - 8);
    if (nat > maxW) {
      /* الحشو بيتشال الأول (٤px)، وبعد كده القطر ينقص أقل حاجة لازمة — الصف يفضل صف واحد
         والدواير تفضل أكبر ما يمكن. على تليفون حقيقي clientWidth=٣٢٠ فالدواير تفضل ٤٤. */
      var size = Math.max(38, Math.floor((avail - 4) / 7));
      p.style.setProperty('--bdm-orb', size + 'px');
      p.style.padding = '6px 0 5px';
      p.style.width = 'max-content';
      nat = Math.ceil(p.getBoundingClientRect().width) || 0;
      maxW = Math.max(160, avail - 2);   /* مساحة ١px على كل جنب بدل ٤ */
    }
    var w = Math.min(nat, maxW);
    p.style.width = w + 'px';
    var fr = fab.getBoundingClientRect();
    var left = Math.min(Math.max(1, fr.left), Math.max(1, avail - w - 1));
    p.style.left = Math.round(left) + 'px';
    var tr = tg.getBoundingClientRect();
    p.style.bottom = Math.round(window.innerHeight - tr.top + 10) + 'px';
  }
  function openPanel(fab) {
    paint(fab);
    syncNight(fab);
    var p = fab.querySelector('[data-bdm="orbs"]');
    var sc = fab.querySelector('[data-bdm="scrim"]');
    var tg = fab.querySelector('[data-bdm="toggle"]');
    if (sc) sc.hidden = false;
    if (p) p.hidden = false;
    fab.classList.add('open');
    if (tg) tg.setAttribute('aria-expanded', 'true');
    placeOrbs(fab);
  }

  function bind(fab) {
    if (window.__bdmBound) return;
    window.__bdmBound = 1;
    document.addEventListener('click', function (ev) {
      var f = document.querySelector('[data-bdm="fab"]');
      if (!f || f.hidden) return;
      var tg = ev.target && ev.target.closest ? ev.target.closest('[data-bdm="toggle"]') : null;
      if (tg) {
        ev.preventDefault(); ev.stopPropagation();
        var p = f.querySelector('[data-bdm="orbs"]');
        if (p && p.hidden) openPanel(f); else closePanel(f);
        return;
      }
      var sc = ev.target && ev.target.closest ? ev.target.closest('[data-bdm="scrim"]') : null;
      if (sc) { ev.preventDefault(); ev.stopPropagation(); closePanel(f); return; }
      var p2 = f.querySelector('[data-bdm="orbs"]');
      if (p2 && !p2.hidden && !(ev.target.closest && ev.target.closest('[data-bdm="fab"]'))) closePanel(f);
    }, true);
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var f = document.querySelector('[data-bdm="fab"]');
      if (f) closePanel(f);
    }, true);
  }

  /* ٢٧ ديسمبر ٢٠٢٦: bd8.js بينقل بكرة الحجم جوّه الستارة مع كل رسم للصفحة، والنقل بيرجّع
     scrollTop صفر — فالبكرة تفضل بتوري ٥٠٪ لحد ما حد يلمسها. بنرجّعها لقيمتها المخزّنة
     (--fs) بعد كل تنقّل، وبنسيبها في حالها لو المستخدم هو اللي لفّها. */
  function healWheel() {
    var w = document.querySelector('.whl');
    if (!w || typeof w.__bawSet !== 'function') return;
    if (Math.abs(w.scrollTop) > 2) return;
    var fs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs'));
    if (!isFinite(fs) || !fs) fs = 100;
    var v = Math.round(fs * 1.4);
    if (v > 52) w.__bawSet(v);
  }
  /* لون أيقونة الوضع: bd9.css بيحطّ نبيتي على النبيتي بقاعدة فيها :not(#id) كتير، فـCSS عادي
     ما بيكسبهاش. بنكتب اللون inline بـimportant — ده بيكسب أي ورقة. */
  function syncHeaderIcons() {
    var b = document.querySelector('.bd-cur .hthm');
    if (!b) return;
    [].forEach.call(b.querySelectorAll('svg, svg *'), function (sv) {
      sv.style.setProperty('color', '#E8C98A', 'important');
      sv.style.setProperty('stroke', 'currentColor', 'important');
      sv.style.setProperty('fill', 'none', 'important');
    });
  }
  function boot() {
    try { build(); healWheel(); syncHeaderIcons(); } catch (e) { }
    /* أول ٦ ثواني بعد التحميل التطبيق بيعيد الرسم أكتر من مرة (البيانات بتوصل متأخرة)،
       وكل رسم بيرجّع البكرة لصفر — فبنفحص بسرعة في الفترة دي، وبعدها كل نص ثانية. */
    var n = 0;
    var iv = setInterval(function () {
      try { healWheel(); syncHeaderIcons(); } catch (e) { }
      if (++n > 60) clearInterval(iv);
    }, 100);
  }
  window.addEventListener('resize', function () {
    var f = document.querySelector('[data-bdm="fab"]');
    if (f && f.classList.contains('open')) { try { placeOrbs(f); } catch (e) { } }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('hashchange', function () {
    setTimeout(boot, 60); setTimeout(boot, 400);
    setTimeout(function () { healWheel(); syncHeaderIcons(); }, 60);
  });
  setTimeout(boot, 500);
  setTimeout(boot, 1500);
  try {
    new MutationObserver(function () { boot(); }).observe(document.body, { childList: true });
  } catch (e) { }

  /* للاختبار والتشخيص بس */
  /* حارس دائم: التطبيق بيعيد رسم #view كمان لما البيانات تخلص تحميل (مش hashchange)،
     وكل رسم بينقل البكرة لصفر. الفحص رخيص (قراءتين) وبيتصرّف بس لو القيمة المخزّنة
     مش هي الظاهرة ومحدش لفّ البكرة بنفسه. */
  setInterval(function () { try { healWheel(); syncHeaderIcons(); } catch (e) { } }, 500);
  /* أي إعادة رسم للصفحة (زي ما البيانات تخلص تحميل) بتنقل البكرة وترجّعها لصفر —
     بنصلّحها في نفس اللحظة، مش بعد ثانية. */
  try {
    var moT = 0;
    new MutationObserver(function () {
      if (moT) return; moT = 1;
      setTimeout(function () { moT = 0; try { healWheel(); syncHeaderIcons(); } catch (e) { } }, 120);
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) { }

  window.__bdmOpen = function () { var f = document.querySelector('[data-bdm="fab"]'); if (f) { f.hidden = false; openPanel(f); } };
  window.__bdmCmd = function (k) { doAct(k); };
})();

/* ١ يناير ٢٠٢٧ (قرار أبونا: «أقصى اليسار مع أقصى نقطة بالأسفل»): الزر العائم بيتحسب
   من ارتفاع أي شريط سفلي ثابت ظاهر — الزر يقعد فوقه بـ١٠px بالظبط، ولو مفيش شريط
   يبقى ١٠px من تحت. وبيتحرك مع الشريط لو ظهر/اختفى. */
(function () {
  var SEL = '.bdm-fab', PANEL = '.bdm-orbs';
  function barH() {
    var H = window.innerHeight, best = 0;
    var els = document.querySelectorAll('body *');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (e.nodeType !== 1 || (e.matches && e.matches(SEL))) continue;
      var cn = '' + (e.className && e.className.baseVal === undefined ? e.className : '');
      if (/-orbs|-pop$|-scrim|ch-orbs|ch-pop|ch-scrim/.test(cn)) continue;
      var cs; try { cs = getComputedStyle(e); } catch (er) { continue; }
      if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      var r = e.getBoundingClientRect();
      if (r.height < 18 || r.width < window.innerWidth * 0.6) continue;
      if (r.bottom < H - 6) continue;
      var t = Math.round(H - r.top);
      if (t > best) best = t;
    }
    return best;
  }
  function place() {
    var f = document.querySelector(SEL); if (!f) return;
    var b = barH(); window.__fabB = b;
    f.style.setProperty('bottom', (b ? b + 10 : 10) + 'px', 'important');
    f.style.setProperty('left', '10px', 'important');
    var p = document.querySelector(PANEL);
    if (p) p.style.setProperty('bottom', (b + 72) + 'px', 'important');
  }
  function boot() { place(); setInterval(place, 600); addEventListener('resize', function () { setTimeout(place, 120); }, { passive: true }); addEventListener('scroll', place, { passive: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
