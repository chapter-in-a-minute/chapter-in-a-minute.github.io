/* ==========================================================================
   occ-chapter.js — «ملاحظاتي» + صوت الورق لعظات مناسبات (بصمة إصحاح)
   قرار أبونا ٢١ ديسمبر ٢٠٢٦ ٧:٤٣ م.
   - ملاحظات: نفس نمط دِراسات/إصحاح بالحرف — مخزن واحد خريطة مفتاح→مصفوفة {id,txt,ts}
     المفتاح: v7.notes.khalas (نفس نمط v7.fs بتاع المفضلة، من غير أي لمس له).
   - صوت الورق: chapter/sfx/turn.mp3 عند التنقل — مقفول افتراضيًا زي إصحاح نفسه،
     وفيه زرار في صف الأدوات يفتحه/يقفله (occ-ch-snd.v1).
   - مفيش أي تغيير في المحتوى ولا في الوظائف الموجودة.
   ========================================================================== */
(function () {
  'use strict';
  var K_NOTES = 'v7.notes.khalas';
  var K_SND = 'occ-ch-snd.v1';

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function ar(n) { return String(n); }
  var NOTES = load(K_NOTES, {}) || {};
  function notesOf(k) { return NOTES[k] || []; }
  function addNote(k, txt) { if (!NOTES[k]) NOTES[k] = []; NOTES[k].unshift({ id: 'n' + Date.now() + Math.floor(Math.random() * 999), txt: txt, ts: Date.now() }); save(K_NOTES, NOTES); }
  function delNote(k, id) { if (!NOTES[k]) return; NOTES[k] = NOTES[k].filter(function (n) { return n.id !== id; }); if (!NOTES[k].length) delete NOTES[k]; save(K_NOTES, NOTES); }

  function boxHTML(k) {
    var arr = notesOf(k);
    var h = '<div class="notesbox" id="notesBox"><div class="nb-h">ملاحظاتي على القسم</div>';
    h += '<textarea id="noteIn" rows="2" placeholder="اكتب ملاحظتك هنا…"></textarea>';
    h += '<button class="btn" id="noteAdd" type="button">أضف ملاحظة</button>';
    h += '<div id="noteList">';
    if (!arr.length) h += '<div class="nb-empty">مفيش ملاحظات على القسم ده لسه.</div>';
    arr.forEach(function (n) {
      var dt = new Date(n.ts);
      h += '<div class="noteitem"><div class="nh"><span>' + ar(dt.getDate()) + '/' + ar(dt.getMonth() + 1) + '/' + ar(dt.getFullYear()) + '</span>' +
        '<button class="xbtn" data-del="' + n.id + '" type="button" aria-label="حذف">✕</button></div>' +
        '<div class="nx">' + esc(n.txt) + '</div></div>';
    });
    return h + '</div></div>';
  }

  /* مفتاح العظة من الهاش: #/d/<sec>/<ti>/<i> */
  function key() {
    var m = String(location.hash || '').match(/^#\/p\/([A-Za-z0-9_-]+)\/s\/([A-Za-z0-9_-]+)/);
    return m ? m[1] + '/' + m[2] : null;
  }

  function wire(k) {
    var box = document.getElementById('notesBox');
    if (!box || box.__wired === k) return;
    box.__wired = k;
    box.addEventListener('click', function (e) {
      var t = e.target;
      var add = t && t.closest ? t.closest('#noteAdd') : null;
      if (add) {
        var ta = document.getElementById('noteIn');
        var v = (ta && ta.value || '').trim();
        if (!v) { if (ta) ta.focus(); return; }
        addNote(k, v);
        repaint(k); if (ta) ta.value = '';
        return;
      }
      var del = t && t.closest ? t.closest('[data-del]') : null;
      if (del) { delNote(k, del.getAttribute('data-del')); repaint(k); }
    });
  }
  function repaint(k) {
    var list = document.getElementById('noteList');
    if (!list) return;
    var tmp = document.createElement('div'); tmp.innerHTML = boxHTML(k);
    var nb = tmp.querySelector('#noteList');
    if (nb) list.innerHTML = nb.innerHTML;
  }

  /* ---------- صوت الورق ---------- */
  var sndOn = !!load(K_SND, false), au = null, lastPlay = 0;
  function leaf() {
    if (window.SFX_TURN !== true) return;   /* مفتاح صوت التقليب — shared/sfx-flag.js */
    if (!sndOn) return;
    var now = Date.now(); if (now - lastPlay < 400) return; lastPlay = now;
    try {
      if (!au) { au = new Audio('/chapter/sfx/turn.mp3'); au.preload = 'auto'; au.volume = 0.5; }
      au.currentTime = 0;
      var p = au.play(); if (p && p.catch) p.catch(function () { });
    } catch (e) { }
  }
  function sndBtn() {
    var b = document.createElement('button');
    b.className = 'ib'; b.type = 'button'; b.setAttribute('data-ch-snd', '');
    b.textContent = sndOn ? '🔊 صوت الورق' : '🔈 صوت الورق';
    b.setAttribute('aria-pressed', sndOn ? 'true' : 'false');
    if (sndOn) b.classList.add('on');
    b.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      sndOn = !sndOn; save(K_SND, sndOn);
      b.textContent = sndOn ? '🔊 صوت الورق' : '🔈 صوت الورق';
      b.setAttribute('aria-pressed', sndOn ? 'true' : 'false');
      b.classList.toggle('on', sndOn);
      if (sndOn) leaf();
    });
    return b;
  }

  /* ---------- التركيب على شاشة البند ---------- */
  function mount() {
    var art = document.querySelector('#view .reader') || document.querySelector('.reader');
    var k = key();
    if (!art || !k) return;
    var old = art.querySelector('#notesBox');
    if (old && old.__wired !== k) { old.parentNode.removeChild(old); }
    if (!art.querySelector('#notesBox')) {
      var box = document.createElement('div');
      box.innerHTML = boxHTML(k);
      art.appendChild(box.firstChild);
    }
    wire(k);
    var hd = document.querySelector('#notesBox .nb-h');
    if (hd && !hd.querySelector('[data-ch-snd]')) hd.appendChild(sndBtn());
  }

  var t = null;
  function schedule() { clearTimeout(t); t = setTimeout(mount, 60); }
  document.addEventListener('DOMContentLoaded', schedule);
  addEventListener('load', schedule);
  addEventListener('hashchange', function () { leaf(); schedule(); });
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#/"], .tools .ib, .nav .ib') : null;
    if (a && !a.hasAttribute('data-ch-snd')) leaf();
  }, true);
  try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
  setTimeout(schedule, 400); setTimeout(schedule, 1500); setTimeout(schedule, 3000); setTimeout(schedule, 6000);
  /* شبكة أمان: التطبيق بيرسم بعد تحميل الداتا، فبنحاول كل ٧٠٠ms أول ٢٥ ثانية */
  var tries = 0, iv = setInterval(function () { tries++; mount(); if (tries > 36) clearInterval(iv); }, 700);
})();
