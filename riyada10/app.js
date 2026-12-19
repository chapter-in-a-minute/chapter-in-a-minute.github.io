/* «رياضة 10 دقائق» — منطق التطبيق */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var LS = {
    log: 'riyada10.log', pf: 'riyada10.pf', zoom: 'riyada10.zoom',
    night: 'riyada10.night', seen: 'riyada10.seen', mute: 'riyada10.mute'
  };
  function get(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function todayKey(d) {
    var x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function fmt(d) {
    var days = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var m = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return days[d.getDay()] + ' ' + d.getDate() + ' ' + m[d.getMonth()];
  }

  var log = get(LS.log, {});
  var pfLog = get(LS.pf, {});

  /* ---------- المستوى ---------- */
  function level() {
    var n = Object.keys(log).length;
    if (n >= 30) return 3;
    if (n >= 14) return 2;
    return 1;
  }

  /* ---------- التنقل ---------- */
  var stack = ['home'];
  var TITLES = {
    home: ['رياضة 10 دقائق', 'حركة كل يوم'], session: ['التمرين', '10 دقائق'],
    done: ['خلصت', 'سجل النهاردة'], pelvic: ['قاع الحوض', 'كيجل'],
    level: ['التدرّج', 'خطة الأسابيع'], tips: ['نصائح', 'قصيرة وعملية'],
    safety: ['قبل ما تبدأ', 'تنبيه طبي'], log: ['السجل', 'أيام التمرين'],
    about: ['عن التطبيق', 'المصادر']
  };
  function go(name, push) {
    if (!TITLES[name]) return;
    $$('.screen').forEach(function (s) { s.classList.toggle('on', s.id === name); });
    if (push !== false && stack[stack.length - 1] !== name) stack.push(name);
    var t = TITLES[name];
    $('.brand-txt b').textContent = t[0];
    $('.brand-txt span').textContent = t[1];
    $('#btnBack').hidden = name === 'home';
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    if (name === 'home') renderHome();
    if (name === 'log') renderLog();
    if (name === 'level') renderLevel();
  }
  $('#btnBack').addEventListener('click', function () {
    if (stack.length > 1) { stack.pop(); go(stack[stack.length - 1], false); }
  });
  $('#brand').addEventListener('click', function () { stack = ['home']; go('home', false); });
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-go]');
    if (g) { go(g.getAttribute('data-go')); }
  });

  /* ---------- الليل والتكبير ---------- */
  var zoom = get(LS.zoom, 1);
  function applyZoom() {
    document.documentElement.style.setProperty('--zoom', zoom);
    $('#zVal').textContent = Math.round(zoom * 100) + '%';
    set(LS.zoom, zoom);
  }
  applyZoom();
  function syncCurtain() {
    var h = $('#curtain').offsetHeight;
    document.body.style.paddingTop = h + 'px';
  }
  window.addEventListener('resize', syncCurtain);
  $('#btnZoom').addEventListener('click', function () {
    $('#zoomRow').hidden = !$('#zoomRow').hidden;
    syncCurtain();
  });
  $('#zPlus').addEventListener('click', function () { zoom = Math.min(1.7, Math.round((zoom + 0.1) * 100) / 100); applyZoom(); });
  $('#zMinus').addEventListener('click', function () { zoom = Math.max(0.85, Math.round((zoom - 0.1) * 100) / 100); applyZoom(); });
  $('#zVal').addEventListener('click', function () { zoom = 1; applyZoom(); });
  if (get(LS.night, false)) document.body.classList.add('night');
  $('#btnNight').addEventListener('click', function () {
    document.body.classList.toggle('night');
    set(LS.night, document.body.classList.contains('night'));
  });

  /* ---------- صوت ---------- */
  var AC = null;
  function beep(freq, ms, vol) {
    if (get(LS.mute, false)) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = freq || 700;
      g.gain.value = vol || 0.14;
      o.connect(g); g.connect(AC.destination);
      o.start(); o.stop(AC.currentTime + (ms || 140) / 1000);
    } catch (e) {}
  }
  function flash() {
    var f = $('#flash'); f.classList.add('on');
    setTimeout(function () { f.classList.remove('on'); }, 260);
    if (navigator.vibrate) { try { navigator.vibrate(120); } catch (e) {} }
  }

  /* ---------- الرئيسية ---------- */
  var ICO = {
    play: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.2"/><path d="M10 8.4 L15.6 12 L10 15.6 Z" class="fill"/></svg>',
    pelvic: '<svg viewBox="0 0 24 24"><path d="M4 7.5 C4 15 7.6 19 12 19 C16.4 19 20 15 20 7.5"/><path d="M8 9.5 C8 13.6 9.8 15.8 12 15.8 C14.2 15.8 16 13.6 16 9.5" class="thin"/></svg>',
    level: '<svg viewBox="0 0 24 24"><path d="M4 19 L9 19 L9 13 L14 13 L14 8 L20 8"/><path d="M20 8 L20 4.5" class="thin"/></svg>',
    tips: '<svg viewBox="0 0 24 24"><path d="M12 20 C12 13 14 8 19 5 C19.6 12 17 17.4 12 20 Z"/><path d="M12 20 C12 15 10.4 11.4 7 9.4" class="thin"/></svg>',
    safety: '<svg viewBox="0 0 24 24"><path d="M12 3.4 L19 6 L19 12.2 C19 16.4 16 19.2 12 20.6 C8 19.2 5 16.4 5 12.2 L5 6 Z"/><path d="M12 8.6 L12 13.2" class="thin"/><circle cx="12" cy="15.9" r=".9" class="fill"/></svg>',
    about: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.2"/><path d="M12 10.6 L12 16.4" class="thin"/><circle cx="12" cy="7.9" r=".9" class="fill"/></svg>'
  };
  var TILES = [
    { go: 'session', i: 'play', n: 'التمرين', s: '10 دقائق' },
    { go: 'pelvic', i: 'pelvic', n: 'قاع الحوض', s: '3 دقائق' },
    { go: 'level', i: 'level', n: 'التدرّج', s: 'خطة الأسابيع' },
    { go: 'tips', i: 'tips', n: 'نصائح', s: 'وزن وسكر' },
    { go: 'safety', i: 'safety', n: 'قبل ما تبدأ', s: 'تنبيه طبي' },
    { go: 'about', i: 'about', n: 'عن التطبيق', s: 'المصادر' }
  ];
  function renderHome() {
    var t = todayKey();
    var doneToday = !!log[t];
    $('#heroState').textContent = doneToday
      ? 'عملت تمرين النهاردة ✓، ولو عايز تعيده عادي'
      : 'لسه ما عملتش تمرين النهاردة';
    $('#heroState').classList.toggle('ok', doneToday);
    $('#btnStart').textContent = doneToday ? 'أعد التمرين' : 'ابدأ التمرين';
    $('#todayLine').textContent = fmt(new Date()) + ' · إحماء 2 + تمرين 6 + تهدئة 2';

    var strip = $('#weekStrip'); strip.innerHTML = '';
    var names = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
    for (var i = 0; i <= 6; i++) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var k = todayKey(d);
      var el = document.createElement('div');
      el.className = 'day' + (log[k] ? ' done' : '') + (i === 0 ? ' today' : '');
      el.innerHTML = '<i>' + (log[k] ? '✓' : d.getDate()) + '</i><span>' + names[d.getDay()] + '</span>';
      strip.appendChild(el);
    }
    var streak = 0, dd = new Date();
    if (!log[todayKey(dd)]) dd.setDate(dd.getDate() - 1);
    while (log[todayKey(dd)]) { streak++; dd.setDate(dd.getDate() - 1); }
    $('#streakTxt').textContent = streak + ' يوم متصل';
    $('#totalTxt').textContent = Object.keys(log).length + ' تمرين';

    var g = $('#homeGrid'); g.innerHTML = '';
    TILES.forEach(function (tile) {
      var b = document.createElement('button');
      b.className = 'tile'; b.setAttribute('data-go', tile.go);
      b.innerHTML = '<span class="ti">' + ICO[tile.i] + '</span><span class="tn">' + tile.n + '</span><span class="ts">' + tile.s + '</span>';
      g.appendChild(b);
    });
  }
  $('#btnStart').addEventListener('click', function () { startSession(); });

  /* ---------- التمرين ---------- */
  var seq = [], idx = 0, left = 0, timer = null, playing = false, total = 0, elapsed = 0;
  function buildSeq() {
    var L = level();
    seq = [];
    DATA.warm.forEach(function (e) { seq.push({ e: e, stage: 'إحماء' }); });
    DATA.main.forEach(function (e) { seq.push({ e: e, stage: 'تمرين' }); });
    DATA.cool.forEach(function (e) { seq.push({ e: e, stage: 'تهدئة' }); });
    total = seq.reduce(function (a, s) { return a + s.e.secs; }, 0);
    return L;
  }
  function startSession() {
    buildSeq();
    idx = 0; elapsed = 0;
    go('session');
    showStation();
  }
  function repsOf(e) {
    if (typeof e.reps === 'string') return e.reps;
    return e.reps['l' + level()] || e.reps.l1;
  }
  function showStation() {
    var s = seq[idx], e = s.e;
    left = e.secs; playing = false; clearInterval(timer);
    $('#stageTag').textContent = s.stage + ' · ' + (idx + 1) + ' / ' + seq.length;
    $('#exName').textContent = e.name;
    $('#exReps').textContent = repsOf(e);
    $('#exSteps').innerHTML = e.steps.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    $('#exBreathe').textContent = e.breathe;
    $('#fig').innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true">' + e.fig + '</svg>';
    var wc = $('#weightCue');
    if (e.db) {
      wc.hidden = false;
      wc.innerHTML = '<b>الدامبل</b><span>بالدامبل: ' + e.db + ' · من غيره: ' + (e.noDb || 'بدون وزن') + '</span>';
    } else { wc.hidden = true; }
    $('#exTip').hidden = true;
    $('#exTip').innerHTML = '<b>ليه؟</b><span>' + (e.tip || '') + '</span>';
    $('#variantBox').hidden = true;
    $('#btnPlay').textContent = 'ابدأ';
    paint();
    updateProgress();
  }
  function paint() {
    var e = seq[idx].e;
    $('#count').textContent = left;
    $('#countLbl').textContent = 'ثانية';
    var frac = 1 - (left / e.secs);
    $('#ringFg').style.strokeDashoffset = String(339.3 * (1 - frac));
  }
  function updateProgress() {
    var before = 0;
    for (var i = 0; i < idx; i++) before += seq[i].e.secs;
    var pct = ((before + (seq[idx].e.secs - left)) / total) * 100;
    $('#sbarFill').style.width = Math.max(0, Math.min(100, pct)) + '%';
  }
  function tick() {
    left--;
    if (left <= 0) {
      clearInterval(timer); playing = false;
      beep(880, 220, 0.18); flash();
      if (idx < seq.length - 1) { idx++; showStation(); autoPlay(); }
      else { finishSession(); }
      return;
    }
    if (left <= 3) beep(620, 70, 0.1);
    paint(); updateProgress();
  }
  function autoPlay() {
    // يبدأ التمرين التالي تلقائيًا
    playing = true; $('#btnPlay').textContent = 'إيقاف مؤقت';
    clearInterval(timer); timer = setInterval(tick, 1000);
  }
  $('#btnPlay').addEventListener('click', function () {
    if (playing) {
      clearInterval(timer); playing = false; $('#btnPlay').textContent = 'كمّل';
    } else {
      playing = true; $('#btnPlay').textContent = 'إيقاف مؤقت';
      clearInterval(timer); timer = setInterval(tick, 1000);
    }
  });
  $('#btnNext').addEventListener('click', function () {
    if (idx < seq.length - 1) { idx++; showStation(); } else { finishSession(); }
  });
  $('#btnPrev').addEventListener('click', function () {
    if (idx > 0) { idx--; showStation(); }
  });
  $('#btnQuit').addEventListener('click', function () {
    clearInterval(timer); playing = false;
    if (elapsed > 120 || idx >= 4) { finishSession(true); } else { go('home'); }
  });
  function variant(kind) {
    var e = seq[idx].e;
    var box = $('#variantBox');
    box.hidden = false;
    box.innerHTML = '<b>' + (kind === 'e' ? 'أسهل' : 'أصعب') + '</b><span>' + (kind === 'e' ? e.easier : e.harder) + '</span>';
    $('#btnEasier').classList.toggle('on', kind === 'e');
    $('#btnHarder').classList.toggle('on', kind === 'h');
  }
  $('#btnEasier').addEventListener('click', function () { variant('e'); });
  $('#btnHarder').addEventListener('click', function () { variant('h'); });

  function finishSession(partial) {
    clearInterval(timer); playing = false;
    var t = todayKey();
    if (!log[t]) log[t] = { ts: Date.now(), level: level(), partial: !!partial };
    set(LS.log, log);
    var totalDone = Object.keys(log).length;
    $('#doneTxt').textContent = partial ? 'اتسجل اللي عملته النهاردة. المهم إنك بدأت.' : 'اتسجل التمرين في السجل. كده النهاردة محسوب.';
    $('#doneStats').innerHTML =
      '<div><b>' + totalDone + '</b><span>مرة في السجل</span></div>' +
      '<div><b>' + level() + '</b><span>مستواك دلوقتي</span></div>' +
      '<div><b>10</b><span>دقائق في اليوم</span></div>';
    go('done');
  }

  /* ---------- قاع الحوض ---------- */
  function renderPelvic() {
    var p = DATA.pelvic;
    $('#pelvIntro').textContent = p.intro;
    $('#pelvFind').innerHTML = p.find.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    $('#pelvWarn').textContent = p.warn;
    $('#pelvPlan').innerHTML = p.plan.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    $('#pelvWhen').textContent = p.when;
    $('#pfName').textContent = p.slow.name;
    paintPf();
  }
  function paintPf() {
    var t = todayKey();
    var n = pfLog[t] || 0;
    $('#pfToday').textContent = n + ' من 3';
  }
  var pfTimer = null, pfState = null;
  function stopPf() { clearInterval(pfTimer); pfTimer = null; pfState = null; }
  function runPf(kind) {
    stopPf();
    var p = DATA.pelvic;
    var conf = kind === 'slow' ? p.slow : p.fast;
    var reps = kind === 'slow' ? (level() >= 3 ? 10 : level() === 2 ? 8 : conf.reps) : conf.reps;
    var hold = kind === 'slow' ? (level() >= 3 ? 10 : level() === 2 ? 6 : conf.hold) : conf.hold;
    var rest = conf.rest;
    var i = 0, phase = 'hold', sec = hold;
    $('#pfName').textContent = conf.name;
    pfState = { kind: kind };
    function draw() {
      $('#pfCount').textContent = (i + 1) + ' / ' + reps;
      $('#pfPhase').textContent = phase === 'hold' ? 'شدّ وارفع، ومتنفسش' : 'ارتخي وسيب';
      $('#pfCount2').textContent = sec;
      var frac = phase === 'hold' ? 1 - sec / hold : 1 - sec / rest;
      $('#pfRing').style.strokeDashoffset = String(339.3 * (1 - Math.max(0, Math.min(1, frac))));
    }
    draw();
    pfTimer = setInterval(function () {
      sec--;
      if (sec <= 0) {
        if (phase === 'hold') { phase = 'rest'; sec = rest; beep(560, 90, 0.1); }
        else {
          i++;
          if (i >= reps) {
            stopPf(); beep(880, 240, 0.18); flash();
            $('#pfPhase').textContent = 'خلصت ' + conf.name + '، سجّل مرة تحت';
            $('#pfRing').style.strokeDashoffset = '339.3';
            return;
          }
          phase = 'hold'; sec = hold; beep(760, 90, 0.1);
        }
        flash();
      }
      draw();
    }, 1000);
  }
  $('#pfSlow').addEventListener('click', function () { runPf('slow'); });
  $('#pfFast').addEventListener('click', function () { runPf('fast'); });
  $('#pfDone').addEventListener('click', function () {
    var t = todayKey(); pfLog[t] = Math.min(3, (pfLog[t] || 0) + 1); set(LS.pf, pfLog); paintPf();
  });

  /* ---------- التدرّج ---------- */
  function renderLevel() {
    var L = level();
    var cards = [
      { n: 1, t: 'أسبوع 1–2 · سهل جدًا', d: 'أقل عدد تكرارات، بدون أي دامبل، وإيدك على الكرسي في كل تمرين واقف. الهدف تتعوّد على الحركة اليومية مش التعب.' },
      { n: 2, t: 'أسبوع 3–4 · بناء', d: 'زوّد تكرارين في كل تمرين، وابدأ الدامبل الأخف (نص أو كيلو) في السحب والبايسبس. لسه بتستند على الكرسي.' },
      { n: 3, t: 'أسبوع 5 وطالع · أقوى', d: 'النسخ الأصعب: نزول أبطأ (3 ثواني)، ثبات أطول، ووزن أكبر نص كيلو كل أسبوعين لو التمرين بقى سهل.' }
    ];
    $('#lvList').innerHTML = cards.map(function (c) {
      return '<div class="lv-card' + (c.n === L ? ' now' : '') + '">' +
        (c.n === L ? '<span class="lv-tag">مستواك</span>' : '') +
        '<b>' + c.t + '</b><p>' + c.d + '</p></div>';
    }).join('');
  }

  /* ---------- نصائح ---------- */
  function renderTips() {
    $('#tipsList').innerHTML = DATA.tips.map(function (t) {
      return '<div class="tipc"><b>' + t.t + '</b><p>' + t.d + '</p></div>';
    }).join('');
  }

  /* ---------- السجل ---------- */
  function renderLog() {
    var keys = Object.keys(log).sort().reverse();
    $('#logLead').textContent = keys.length
      ? 'عملت ' + keys.length + ' تمرين من أول ما بدأت. الاستمرار أهم من الشدة.'
      : 'لسه مفيش تمرين مسجل. أول تمرين النهاردة يفتح السجل.';
    var cal = $('#cal'); cal.innerHTML = '';
    for (var i = 27; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      var k = todayKey(d);
      var el = document.createElement('i');
      el.className = (log[k] ? 'done' : '') + (i === 0 ? ' today' : '');
      el.textContent = d.getDate();
      cal.appendChild(el);
    }
    $('#logList').innerHTML = keys.slice(0, 40).map(function (k) {
      var d = new Date(k + 'T12:00:00');
      var lv = log[k].level || 1;
      return '<div><span>' + fmt(d) + '</span><span>مستوى ' + lv + (log[k].partial ? ' · جزئي' : '') + '</span></div>';
    }).join('');
  }

  /* ---------- عن التطبيق ---------- */
  function renderSources() {
    $('#sources').innerHTML = DATA.sources.map(function (s) {
      return '<a href="' + s.u + '" target="_blank" rel="noopener"><b>' + s.n + '</b><span>' + s.d + '</span></a>';
    }).join('');
  }
  $('#btnReset').addEventListener('click', function () {
    if (confirm('هتمسح سجل التمارين كله من الجهاز. متأكد؟')) {
      log = {}; pfLog = {}; set(LS.log, log); set(LS.pf, pfLog);
      renderHome(); renderLog(); paintPf();
      alert('اتمسح السجل.');
    }
  });

  /* ---------- init ---------- */
  var HASH = (location.hash || '').replace('#', '');
  if (HASH && TITLES[HASH]) {
    if (HASH === 'session') { buildSeq(); idx = 0; go('session', false); showStation(); }
    else { go(HASH, false); }
  }
  renderHome(); renderPelvic(); renderLevel(); renderTips(); renderSources(); renderLog(); syncCurtain();
  if (!get(LS.seen, false)) {
    $('#gate').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  $('#gateOk').addEventListener('click', function () {
    set(LS.seen, true);
    $('#gate').hidden = true;
    document.body.style.overflow = '';
  });
  $('#gateMore').addEventListener('click', function () {
    set(LS.seen, true);
    $('#gate').hidden = true;
    document.body.style.overflow = '';
    go('safety');
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
