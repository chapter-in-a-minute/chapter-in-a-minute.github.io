/* آيات — مولّد خلفيات مجاني
   بيعتمد على image.pollinations.ai: من غير مفتاح ومن غير حساب ومن غير كارت.
   حدود الخدمة على الطبقة المجانية: صورة واحدة كل 45 ثانية لكل IP، وأقصى مساحة 768×768 بكسل،
   وفيها لوجو صغير تحت — بنقصّه قبل ما الصورة تدخل التصميم. */
(function () {
  'use strict';
  var EP = 'https://image.pollinations.ai/prompt/';
  var GW = 576, GH = 1024;      // أطول مقاس مسموح (576×1024 = 589,824 = مساحة 768×768 بالظبط)
  var CROP = 0.09;              // نقص آخر 9% من تحت: شريط اللوجو
  var COOL = 45;                // ثانية بين كل طلب والتاني (حد الخدمة نفسه)
  var TIMEOUT = 70000;          // أقصى انتظار لصورة واحدة
  var LS = 'ayat-gen-v1';

  var $ = function (i) { return document.getElementById(i); };
  var btn = $('genBtn'), inp = $('genPrompt'), box = $('genStatus');
  if (!btn || !inp || !box) return;

  var busy = false, readyAt = 0, timer = 0, t0 = 0, last = null, tries = 0;

  try { var sv = JSON.parse(localStorage.getItem(LS) || '{}'); if (sv.readyAt > Date.now()) readyAt = sv.readyAt; if (sv.prompt) inp.value = sv.prompt; } catch (e) {}

  /* بنك الأفكار — إنجليزي لأن المولّد بيفهمه أدق، والفكرة تتغير كل مرة */
  var IDEAS = {
    water: ['a quiet river at dawn, soft mist over still water', 'a calm stream between green banks, early morning light', 'soft water reflections at sunrise, gentle ripples'],
    sea: ['a calm sea at sunrise, gentle waves, wide empty sky', 'a quiet shore at golden hour, soft haze over the water', 'still sea under a warm pastel sky'],
    mountain: ['soft mountain ridges in morning haze, layered depth', 'misty hills at first light, warm glow on the peaks', 'a quiet valley between soft mountains'],
    desert: ['quiet desert dunes at sunset, warm sand tones, empty sky', 'soft desert light at dusk, gentle curves of sand', 'a still desert horizon under a wide sky'],
    field: ['a green field at golden hour, soft bokeh', 'wheat field in warm evening light, gentle breeze', 'open meadow at sunrise, soft light'],
    pasture: ['a green pasture with soft hills at sunrise, gentle mist', 'sheep pasture at dawn, warm light, blurred', 'quiet green hills under a soft sky'],
    forest: ['sunlight through a quiet forest, soft rays, warm green tones', 'a still forest path in morning mist', 'olive trees in soft afternoon light'],
    space: ['a deep night sky full of soft stars, gentle glow, dark blue', 'a quiet starry sky over a dark horizon', 'soft moonlight through thin clouds at night'],
    architecture: ['the interior of an old stone church, warm candlelight, soft arches', 'a quiet monastery courtyard at dawn, warm stone', 'soft light through a church window, blurred stone walls'],
    garden: ['a quiet garden with soft flowers at dawn, warm light', 'blooming garden in gentle morning haze', 'soft flowers in warm backlight, blurred'],
    craft: ['an open old book on a wooden table, warm lamp light, soft focus', 'a quiet desk with an old book and candle light', 'soft warm light over an open book'],
    ornament: ['soft golden ornamental light patterns on a dark warm background', 'gentle gold arabesque glow, blurred, warm dark', 'soft candle glow with faint golden ornament']
  };
  var MOOD = ['', ', early morning', ', golden hour', ', blue hour', ', candlelight', ', soft overcast light'];
  var TAIL = ', photographic, soft focus, shallow depth of field, gentle warm tones, vertical composition, empty space in the middle, no people, no lettering, no text, no watermark';

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function theme() {
    try {
      var v = ($('verse') && $('verse').value) || '';
      var s = (window.AYAT && window.AYAT.mulberry32) ? window.AYAT.mulberry32(Date.now() % 99991) : Math.random;
      return window.AYAT.pickTheme(v, s);
    } catch (e) { return 'water'; }
  }
  function ideaFor(t) { var b = IDEAS[t] || IDEAS.water; return pick(b) + pick(MOOD); }

  function say(kind, html) {
    box.hidden = false;
    box.className = 'genstatus' + (kind === 'err' ? ' err' : '');
    box.innerHTML = html;
    try { box.scrollIntoView({ block: 'nearest' }); } catch (e) {}
  }
  function clearSay() { box.hidden = true; box.innerHTML = ''; }
  function save() { try { localStorage.setItem(LS, JSON.stringify({ readyAt: readyAt, prompt: inp.value })); } catch (e) {} }

  function lockLeft() { return Math.max(0, Math.ceil((readyAt - Date.now()) / 1000)); }

  function showLock() {
    var s = lockLeft(); if (s <= 0) return false;
    say('wait', '<span>الخدمة المجانية بتسمح بصورة كل 45 ثانية. فاضل <b>' + s + '</b></span>');
    btn.disabled = true;
    clearInterval(timer);
    timer = setInterval(function () {
      var n = lockLeft();
      if (n <= 0) { clearInterval(timer); btn.disabled = false; say('ok', '<span>تقدر تولّد تاني دلوقتي</span>'); return; }
      var b = box.querySelector('b'); if (b) b.textContent = n;
    }, 1000);
    return true;
  }

  function crop(img) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var keep = Math.round(h * (1 - CROP));
    var c = document.createElement('canvas');
    c.width = w; c.height = keep;
    c.getContext('2d').drawImage(img, 0, 0, w, keep, 0, 0, w, keep);
    return c;
  }

  function apply(canvas, prompt) {
    try {
      window.state.userImg = canvas;
      window.state.plain = false;
      window.draw();
    } catch (e) {}
    last = { prompt: prompt, at: Date.now() };
  }

  function run(auto) {
    if (busy) return;
    if (!auto) tries = 0;
    if (navigator.onLine === false) { say('err', '<span>مفيش اتصال بالإنترنت — المولّد محتاج نت</span>'); return; }
    if (showLock()) return;

    var typed = (inp.value || '').trim();
    var prompt = typed || ideaFor(theme());
    var full = prompt + TAIL;
    var url = EP + encodeURIComponent(full) + '?width=' + GW + '&height=' + GH + '&seed=' + (Math.floor(Math.random() * 999999) + 1) + '&safe=true';

    busy = true; btn.disabled = true; btn.classList.add('busybtn');
    t0 = Date.now();
    say('wait', '<i class="gspin"></i><span>بيولّد الخلفية… <b class="gsec">0</b> ثانية</span>');
    clearInterval(timer);
    timer = setInterval(function () {
      var s = box.querySelector('.gsec'); if (s) s.textContent = Math.round((Date.now() - t0) / 1000);
    }, 500);

    var ctl = new AbortController();
    var to = setTimeout(function () { ctl.abort(); }, TIMEOUT);

    fetch(url, { signal: ctl.signal, mode: 'cors', cache: 'no-store' })
      .then(function (r) {
        if (r.status === 402) {
          var ra = parseInt(r.headers.get('Retry-After') || '45', 10);
          readyAt = Date.now() + (isFinite(ra) ? ra : 45) * 1000; save();
          var e = new Error('limit'); e.kind = 'limit'; throw e;
        }
        if (r.status === 503) { var e2 = new Error('busy'); e2.kind = 'busy'; throw e2; }
        if (!r.ok) { var e3 = new Error('http'); e3.kind = 'http'; e3.code = r.status; throw e3; }
        var ct = r.headers.get('content-type') || '';
        if (ct.indexOf('image/') !== 0) { var e4 = new Error('notimage'); e4.kind = 'notimage'; throw e4; }
        return r.blob();
      })
      .then(function (b) {
        var o = URL.createObjectURL(b);
        var im = new Image();
        im.onload = function () {
          URL.revokeObjectURL(o);
          apply(crop(im), prompt);
          done('<span>خلصت — الخلفية اتغيرت</span>');
        };
        im.onerror = function () { URL.revokeObjectURL(o); fail(new Error('decode')); };
        im.src = o;
      })
      .catch(fail)
      .then(function () { clearTimeout(to); });
  }

  function done(html) {
    busy = false; btn.disabled = false; btn.classList.remove('busybtn');
    clearInterval(timer);
    say('ok', html);
    setTimeout(function () { if (!busy && !lockLeft()) clearSay(); }, 2600);
  }

  function fail(err) {
    busy = false; btn.classList.remove('busybtn');
    clearInterval(timer);
    var k = (err && err.kind) || (err && err.name === 'AbortError' ? 'timeout' : 'net');
    if (k === 'limit') {
      btn.disabled = true; showLock();
      return;
    }
    btn.disabled = false;
    if (k === 'busy' && tries < 2) {
      tries++;
      btn.disabled = true;
      say('wait', '<i class="gspin"></i><span>الخدمة مزنوقة — بحاول تاني لوحدي…</span>');
      setTimeout(function () { btn.disabled = false; run(true); }, 6000);
      return;
    }
    if (k === 'busy') say('err', '<span>الخدمة مزنوقة دلوقتي. جرّب تاني بعد لحظات</span><button class="gretry" type="button">حاول تاني</button>');
    else if (k === 'timeout') say('err', '<span>خد وقت أطول من المعتاد. جرّب تاني</span><button class="gretry" type="button">حاول تاني</button>');
    else if (k === 'notimage') say('err', '<span>المولّد رجّع ردّ مش صورة. جرّب تاني</span><button class="gretry" type="button">حاول تاني</button>');
    else if (k === 'http') say('err', '<span>المولّد رفض الطلب (كود ' + (err.code || '?') + ')</span><button class="gretry" type="button">حاول تاني</button>');
    else say('err', '<span>مفيش اتصال بالمولّد. اتأكد من النت وجرّب</span><button class="gretry" type="button">حاول تاني</button>');
    var r = box.querySelector('.gretry');
    if (r) r.onclick = function () { clearSay(); run(); };
  }

  btn.addEventListener('click', run);
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
  inp.addEventListener('change', save);

  window.AYAT_GEN = { run: run, last: function () { return last; }, state: function () { return { busy: busy, readyAt: readyAt }; } };
})();
