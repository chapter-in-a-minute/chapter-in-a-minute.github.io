/* =====================================================================
   aq.js — قسم «العقيدة والبدع» جوّه «إصحاح X دقيقة»
   ---------------------------------------------------------------------
   المادة واحدة مع تطبيق «بدع وهرطقات» — نفس الأبواب، ونفس العناصر،
   ونفس شواهد الآباء بمصادرها. مفيش نسخة تانية ولا تلخيص:

   ١) نسخة محفوظة مع التطبيق في bida3-data/ — تشتغل أوفلاين من أول فتحة.
   ٢) كل فتحة بتفحص المصدر الحيّ ../bida3/data/index.json: لو البيلد هناك
      أحدث، الفهرس بيتحدّث والعنصر بيتحمّل من الحيّ ويتخزّن على الجهاز،
      فأي إضافة في «بدع وهرطقات» توصل هنا من غير أي دوسة من أبونا.
   ٣) الانتقال في الاتجاهين: من أي بند لصفحة الباب كامل في «بدع وهرطقات»،
      ومن آية في البند للإصحاح والآية في «إصحاح».
   ===================================================================== */
(function () {
  'use strict';

  var SNAP = 'bida3-data/';          /* النسخة المحفوظة مع التطبيق */
  var LIVE = '../bida3/';            /* المصدر الحيّ على نفس الموقع */
  var K_IDX = 'ekhah-bida3-idx.v1';
  var K_IT = 'ekhah-bida3-it.v1.';
  var K_REFS = 'ekhah-bida3-refs.v1';

  var IDX = null, REFS = null, MEM = {}, syncing = false;

  /* ---------- أدوات ---------- */
  function bnum(b) {
    var m = String(b || '').match(/(\d{8})-(\d+)/);
    return m ? parseInt(m[1], 10) * 100000 + parseInt(m[2], 10) : 0;
  }
  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  function jget(url, ms) {
    if (typeof fetch !== 'function') return Promise.resolve(null);
    var ctl = null, t = null;
    try { ctl = new AbortController(); t = setTimeout(function () { ctl.abort(); }, ms || 5000); } catch (e) { }
    var opt = { cache: 'no-store' };
    if (ctl) opt.signal = ctl.signal;
    return fetch(url, opt).then(function (r) {
      if (!r || !r.ok) return null;
      return r.json();
    }).catch(function () { return null; }).then(function (j) {
      if (t) clearTimeout(t);
      return j;
    });
  }

  /* ---------- الفهرس: محفوظ أولًا، ثم فحص الحيّ ---------- */
  function aqIndex() {
    if (IDX) return Promise.resolve(IDX);
    var stored = lsGet(K_IDX);
    return jget(SNAP + 'index.json', 6000).then(function (snap) {
      var best = (snap && snap.items && snap.items.length) ? snap : null;
      if (stored && stored.data && stored.data.items && bnum(stored.data.build) > bnum(best && best.build)) best = stored.data;
      IDX = best || { build: '', branches: [], topics: [], items: [] };
      aqSync(false);
      return IDX;
    });
  }

  /* فحص المصدر الحيّ: بيحدّث الفهرس بس لو بيلد أحدث. مابيحجبش الصفحة. */
  function aqSync(force) {
    if (!navigator.onLine) return Promise.resolve(false);
    if (syncing) return Promise.resolve(false);
    syncing = true;
    return jget(LIVE + 'data/index.json', 6000).then(function (live) {
      syncing = false;
      if (!live || !live.items || !live.items.length) return false;
      if (bnum(live.build) < bnum(IDX && IDX.build)) return false;
      if (!force && bnum(live.build) === bnum(IDX && IDX.build)) return false;
      var changed = bnum(live.build) !== bnum(IDX && IDX.build);
      IDX = live;
      lsSet(K_IDX, { at: Date.now(), data: live });
      if (changed) aqRepaint();   /* التحديث يبان في نفس الفتحة، مش الفتحة اللي بعدها */
      return changed;
    }).catch(function () { syncing = false; return false; });
  }

  /* إعادة رسم الصفحة المفتوحة بعد ما نلقط بيلد أحدث من الحيّ */
  function aqRepaint() {
    var h = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (h[0] !== 'aq') return;
    if (!h[1]) { aqPaintHome(IDX); return; }
    var id = decodeURIComponent(h[1]);
    delete MEM[id];
    aqItem(id).then(function (it) { if (it && location.hash.indexOf('#/aq/' + id) === 0) aqPaintItem(it); });
  }

  /* ---------- عنصر واحد ---------- */
  function aqItem(id) {
    if (MEM[id]) return Promise.resolve(MEM[id]);
    return aqIndex().then(function (idx) {
      var cached = lsGet(K_IT + id);
      var cachedOk = cached && cached.data && cached.data.id === id && bnum(cached.build) >= bnum(idx.build);
      if (cachedOk) { MEM[id] = cached.data; aqItemSync(id); return cached.data; }
      /* ١٨ ديسمبر ٢٠٢٦: أول زيارة، عامل إصحاح بيبقى بيثبّت وبيحجز طلبات مساره، فنسخة
         bida3-data كانت بتاخد ١٨ ثانية (مقاسة) والبند يبان مكسور. بنطلب النسختين مع بعض
         وأول واحدة توصل سليمة هي اللي بترسم، والحيّ بيتخزّن عشان المرة الجاية. */
      var haveCached = !!(cached && cached.data && cached.data.id === id);
      return new Promise(function (resolve) {
        var settled = false;
        function take(j, from) {
          if (settled || !j || j.id !== id) return;
          settled = true;
          MEM[id] = j;
          if (from === 'live') lsSet(K_IT + id, { build: idx.build, data: j });
          resolve(j);
        }
        if (haveCached) { MEM[id] = cached.data; resolve(cached.data); return; }
        jget(SNAP + 'items/' + id + '.json', 20000).then(function (snap) {
          if (snap && snap.id === id) { aqItemSync(id); take(snap, 'snap'); }
        });
        jget(LIVE + 'data/items/' + id + '.json', 20000).then(function (live) {
          if (live && live.id === id) { take(live, 'live'); }
        });
        setTimeout(function () { if (!settled) { settled = true; resolve(null); } }, 20000);
      });
    });
  }

  /* تحديث العنصر من الحيّ في الخلفية: لو اتغيّر بيتخزّن، ولو الصفحة مفتوحة عليه بتترسم تاني */
  function aqItemSync(id) {
    if (!navigator.onLine) return;
    jget(LIVE + 'data/items/' + id + '.json', 15000).then(function (live) {
      if (!live || live.id !== id) return;
      var old = MEM[id];
      if (old && JSON.stringify(old) === JSON.stringify(live)) return;
      MEM[id] = live;
      lsSet(K_IT + id, { build: IDX && IDX.build, data: live });
      if (location.hash.indexOf('#/aq/' + id) === 0) aqPaintItem(live);
    });
  }

  /* ---------- خريطة الشواهد: أي بند بيستشهد بإصحاح إيه ---------- */
  function aqRefs() {
    if (REFS) return Promise.resolve(REFS);
    var stored = lsGet(K_REFS);
    return jget(SNAP + 'refs.json', 6000).then(function (r) {
      REFS = (r && r.items) ? r : (stored && stored.data) || { items: {}, byChapter: {} };
      return REFS;
    });
  }
  function aqItemRefs(id) {
    var it = (REFS && REFS.items && REFS.items[id]) || null;
    return (it && it.verses) || [];
  }
  function aqBookName(bid) {
    var b = (typeof BOOKS !== 'undefined' ? BOOKS : []).filter(function (x) { return x.id === bid; })[0];
    if (!b) return bid;
    return String(b.name).replace(/^سفر\s+/, '').replace(/^إنجيل\s+/, '');
  }
  /* ربط آية البند بالإصحاح: بنروح للفصل ونعلّم الآية.
     التعليم بيتم هنا كمان (مش بس بـ pending) عشان يثبت حتى لو الصفحة اترسمت تاني. */
  function aqMarkVerse(v) {
    var t0 = Date.now(), scrolled = false;
    var iv = setInterval(function () {
      var el = document.getElementById('v' + v);
      if (el && document.getElementById('vlist')) {
        if (!el.classList.contains('hi')) { el.classList.remove('hi'); void el.offsetWidth; el.classList.add('hi'); }
        if (!scrolled) { scrolled = true; try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { } }
      }
      if (Date.now() - t0 > 3500) clearInterval(iv);
    }, 150);
  }
  function aqGoChapter(bid, ch, v1) {
    try { if (typeof pending !== 'undefined') pending = { tab: 'text', v: v1 }; } catch (e) { }
    var target = '#/b/' + bid + '/' + ch;
    if (location.hash !== target) location.hash = target;
    aqMarkVerse(v1);
  }

  /* ---------- رسم نصوص ---------- */
  /* عزل الأرقام والمدى الزمني (431–451) في سياق RTL، وإلا المدى بيتقلب */
  function aqT(x) { return isoNums(esc(x == null ? '' : String(x))); }
  /* نفس الحاجة للمقاطع اللاتينية (اسم العمل، اسم الطبعة): بتتعزل LTR عشان الأقواس ما تتقلبش */
  function aqBidi(x) {
    var s = String(x == null ? '' : x);
    /* القوس اللي جوّاه لاتيني بيتعزل كوحدة واحدة، وإلا المقطعين بيتقلبوا حول «و» */
    return s.split(/(\([^()]*[A-Za-z][^()]*\))/).map(function (seg, i) {
      if (i % 2 === 1) return '<bdi dir="ltr">' + esc(seg) + '</bdi>';
      return seg.split(/([A-Za-z][A-Za-z0-9 .,'’\-()\/&]*[A-Za-z0-9.)])/).map(function (part, j) {
        if (j % 2 === 1) return '<bdi dir="ltr">' + esc(part) + '</bdi>';
        return isoNums(esc(part));
      }).join('');
    }).join('');
  }
  function aqParas(body) {
    return (body || []).map(function (t) {
      var s = String(t == null ? '' : t);
      if (/^\s*#/.test(s)) return '<h4 class="aqh4">' + esc(s.replace(/^\s*#+\s*/, '')) + '</h4>';
      return '<p>' + refsHTML(s) + '</p>';
    }).join('');
  }

  function aqTile(t, kind) {
    var h = '<section class="aqtile"><h4 class="aqh4">' + esc(t.k || '') + '</h4>';
    if (kind === 'verses') {
      (t.verses || []).forEach(function (v) {
        h += '<div class="aqv"><p class="aqvr">' + aqT(v.ref || '') + '</p>' +
          (v.lines || []).map(function (l) { return '<p class="v"><b>' + esc(l.n) + '</b>' + esc(l.t) + '</p>'; }).join('') + '</div>';
      });
      if (t.note) h += '<p class="cap">' + esc(t.note) + '</p>';
    } else if (kind === 'fathers') {
      h += '<blockquote class="fqq">«' + refsHTML(t.quote || '') + '»</blockquote>';
      var who = [t.father, t.work, t.range].filter(Boolean).join(' · ');
      if (who) h += '<p class="cap aqwho">' + aqBidi(who) + '</p>';
      if (t.src) h += '<p class="cap"><a href="' + esc(t.src) + '" target="_blank" rel="noopener">' + aqBidi(t.srcName || 'المصدر المنشور') + '</a></p>';
      if (t.orig) h += '<details class="aqorig"><summary>النص الإنجليزي المنشور</summary><p class="aqo" dir="ltr">' + esc(t.orig) + '</p></details>';
    } else {
      h += aqParas(t.body);
    }
    return h + '</section>';
  }

  function aqSectionCard(s, i) {
    var n = (s.tiles || []).length;
    var tone = ['t-teal', 't-gold', 't-indigo', 't-teal', 't-grey'][i % 5];
    return '<section class="cd ' + tone + ' open" data-i="' + i + '">' +
      '<button class="cd-h" type="button"><span class="cd-t">' + esc(s.title) + '</span>' +
      (n ? '<span class="aqcount">' + esc(String(n)) + '</span>' : '') +
      '<span class="cd-x" aria-hidden="true">▾</span></button>' +
      '<div class="cd-b">' + (s.tiles || []).map(function (t) { return aqTile(t, s.id); }).join('') + '</div></section>';
  }

  /* ---------- صفحة الفهرس ---------- */
  function aqCard(id, title, desc, meta, tone) {
    return '<a class="aqcard ' + (tone || '') + '" href="#/aq/' + esc(id) + '" data-s="' + esc([title, desc, meta].join(' ')) + '">' +
      '<span class="aqn">' + aqT(title) + '</span>' +
      (desc ? '<span class="aqd">' + aqT(desc) + '</span>' : '') +
      (meta ? '<span class="aqm">' + aqT(meta) + '</span>' : '') + '</a>';
  }

  function aqPaintHome(idx) {
    var host = document.getElementById('aqhome');
    if (!host) return;
    var items = (idx.items || []).slice();
    var topics = (idx.topics || []).filter(function (t) { return t.branch === 'aqida'; }).sort(function (a, z) { return (a.order || 0) - (z.order || 0); });
    var byTopic = {};
    items.forEach(function (it) { if (it.topic) byTopic[it.topic] = it; });
    var h = '';
    h += '<div class="box aqintro"><p>القسم ده مبني على نفس مادة تطبيق <b>«بدع وهرطقات»</b>: كل باب بخمسة أقسام — التعريف، والرد على من أنكره، وآيات فان دايك، وشواهد الآباء بمصادرها، والمجامع — وبعده تأمل وهدف وعظة.</p>' +
      '<p class="cap">المادة محفوظة مع التطبيق وتشتغل أوفلاين، وأي إضافة في «بدع وهرطقات» بتوصل هنا لوحدها.</p></div>';
    h += '<input class="find" id="aqq" type="search" placeholder="ابحث في أبواب العقيدة والبدع" aria-label="بحث في العقيدة والبدع">';
    h += '<h3 class="aph">أبواب العقيدة <span class="aqhn">' + esc(String(topics.length)) + ' أبواب</span></h3><div class="aqgrid aqgrid4">';
    topics.forEach(function (t) {
      var it = byTopic[t.id];
      if (!it) return;
      h += aqCard(it.id, t.title, t.desc || '', 'الباب كامل · ' + (it.era || ''), 't-teal');
    });
    h += '</div>';
    /* كل بنود العقيدة بابًا بابًا — مفيش بند مخفي (١٨ ديسمبر ٢٠٢٦) */
    var aqAll = items.filter(function (x) { return x.branch === 'aqida'; });
    var seenAq = {};
    topics.forEach(function (t) {
      var mine = aqAll.filter(function (x) { return x.topic === t.id; }).sort(function (a, z) { return (a.order || 0) - (z.order || 0); });
      if (!mine.length) return;
      mine.forEach(function (x) { seenAq[x.id] = 1; });
      h += '<h3 class="aph">' + esc(t.title) + ' <span class="aqhn">' + esc(String(mine.length)) + '</span></h3><div class="aqgrid">';
      mine.forEach(function (it) { h += aqCard(it.id, it.title, it.short || '', it.era || '', 't-teal'); });
      h += '</div>';
    });
    var aqOrphan = aqAll.filter(function (x) { return !seenAq[x.id]; }).sort(function (a, z) { return (a.order || 0) - (z.order || 0); });
    if (aqOrphan.length) {
      h += '<h3 class="aph">بنود عقيدة أخرى <span class="aqhn">' + esc(String(aqOrphan.length)) + '</span></h3><div class="aqgrid">';
      aqOrphan.forEach(function (it) { h += aqCard(it.id, it.title, it.short || '', it.era || '', 't-teal'); });
      h += '</div>';
    }
    var bida3 = items.filter(function (x) { return x.branch === 'bida3'; }).sort(function (a, z) { return (a.order || 0) - (z.order || 0); });
    var har = items.filter(function (x) { return x.branch === 'haraqat'; }).sort(function (a, z) { return (a.order || 0) - (z.order || 0); });
    if (bida3.length) {
      h += '<h3 class="aph">البدع <span class="aqhn">' + esc(String(bida3.length)) + '</span></h3><div class="aqgrid">';
      bida3.forEach(function (it) { h += aqCard(it.id, it.title, it.short || '', it.era || '', 't-gold'); });
      h += '</div>';
    }
    if (har.length) {
      h += '<h3 class="aph">الهرطقات <span class="aqhn">' + esc(String(har.length)) + '</span></h3><div class="aqgrid">';
      har.forEach(function (it) { h += aqCard(it.id, it.title, it.short || '', it.era || '', 't-indigo'); });
      h += '</div>';
    }
    var tw = items.filter(function (x) { return x.branch === 'tawaif'; }).sort(function (a, z) { return (a.order || 0) - (z.order || 0); });
    if (tw.length) {
      h += '<h3 class="aph">اختلافات وطائف <span class="aqhn">' + esc(String(tw.length)) + '</span></h3><div class="aqgrid">';
      tw.forEach(function (it) { h += aqCard(it.id, it.title, it.short || '', it.era || '', 't-gold'); });
      h += '</div>';
    }
    h += '<p class="cap" id="aqsync">المادة محدّثة حتى بيلد ' + esc(idx.build || '—') + '.</p>';
    h += '<div class="actions"><button class="btn" id="aqchk" type="button">افحص التحديث</button></div>';
    host.innerHTML = h;

    var q = document.getElementById('aqq');
    if (q) q.oninput = function () {
      var k = norm(q.value.trim());
      host.querySelectorAll('.aqcard').forEach(function (c) {
        var s = norm(c.getAttribute('data-s') || '');
        c.style.display = (!k || s.indexOf(k) >= 0) ? '' : 'none';
      });
    };
    var ck = document.getElementById('aqchk');
    if (ck) ck.onclick = function () {
      ck.disabled = true; ck.textContent = 'جارٍ الفحص…';
      aqSync(true).then(function () {
        ck.disabled = false; ck.textContent = 'افحص التحديث';
        aqPaintHome(IDX);
        var s = document.getElementById('aqsync');
        if (s) s.textContent = 'المادة محدّثة حتى بيلد ' + (IDX.build || '—') + '.';
      });
    };
  }

  function aqIndexView() {
    topSub = '';
    shell('العقيدة والبدع', '<div id="aqhome"><p class="cap">جارٍ تحميل مادة العقيدة…</p></div>', '#/');
    aqIndex().then(function (idx) { aqPaintHome(idx); aqRefs(); });
  }

  /* ---------- صفحة البند ---------- */
  function aqLiveHref(it) {
    var vs = aqItemRefs(it.id);
    var q = ['from=chapter', 'app=chapter'];
    if (vs.length) { q.push('b=' + vs[0].b); q.push('c=' + vs[0].c); q.push('v=' + vs[0].v1); }
    return LIVE + '?' + q.join('&') + '#/aq/h/' + encodeURIComponent(it.id);
  }

  function aqPaintItem(it) {
    var host = document.getElementById('aqitem');
    if (!host) return;
    var idx = IDX || { items: [] };
    var branch = it.branch === 'aqida' ? 'العقيدة' : (it.branch === 'bida3' ? 'البدع' : 'الهرطقات');
    var h = '';
    h += '<p class="aqcrumbs"><a href="#/aq">العقيدة والبدع</a> · <span>' + esc(branch) + '</span></p>';

    var boxes = (it.head && it.head.boxes) || [];
    if (boxes.length) {
      h += '<div class="aqboxes">' + boxes.map(function (b) {
        return '<span class="aqbox"><b>' + aqT(b.k) + '</b><span>' + aqT(b.v) + '</span></span>';
      }).join('') + '</div>';
    }
    if (it.head && it.head.summary) h += '<p class="cap aqsum">' + aqT(it.head.summary) + '</p>';
    var tags = (it.head && it.head.tags) || [];
    if (tags.length) h += '<div class="aqtags">' + tags.map(function (t) { return '<span class="aptag">' + aqT(t) + '</span>'; }).join('') + '</div>';
    if (it.lead) h += '<div class="box aqlead"><p>' + refsHTML(it.lead) + '</p></div>';
    h += '<div class="secs">' + (it.sections || []).map(function (s, i) { return aqSectionCard(s, i); }).join('') + '</div>';

    if ((it.med || []).length) {
      h += '<h3 class="aph">تأمل</h3><div class="secs">' + it.med.map(function (m, i) {
        return cardSection(i, esc(m.h || 'تأمل'), (m.p || []).map(function (p) { return '<p>' + refsHTML(p) + '</p>'; }).join(''), i === 0, '');
      }).join('') + '</div>';
    }
    if (it.goal && it.goal.text) {
      h += '<h3 class="aph">الهدف العملي</h3><div class="box app"><span class="app-lbl">هدف الباب</span>' +
        '<p class="app-txt">' + refsHTML(it.goal.text) + '</p>' +
        (it.goal.direction ? '<p class="cap">' + refsHTML(it.goal.direction) + '</p>' : '') + '</div>';
    }
    if (it.sermon && (it.sermon.items || it.sermon.title)) {
      h += '<h3 class="aph">عظة</h3>';
      if (it.sermon.title) h += '<p class="aqsermon-t">' + aqT(it.sermon.title) + '</p>';
      if (it.sermon.m) h += '<blockquote class="fqq">«' + refsHTML(it.sermon.m) + '»</blockquote>';
      if ((it.sermon.items || []).length) {
        h += '<div class="secs">' + it.sermon.items.map(function (x, i) {
          return cardSection(i, esc(x.h || ''), (x.p || []).map(function (p) { return '<p>' + refsHTML(p) + '</p>'; }).join(''), i === 0, '');
        }).join('') + '</div>';
      }
    }
    if (it.sourceNote) h += '<p class="cap aqsrc">' + aqBidi(it.sourceNote) + '</p>';

    var vs = aqItemRefs(it.id);
    if (vs.length) {
      var seen = {};
      var chips = vs.filter(function (v) {
        var k = v.b + '.' + v.c + '.' + v.v1;
        if (seen[k]) return false; seen[k] = 1; return true;
      }).map(function (v) {
        return '<button class="btn aqchip" type="button" data-b="' + esc(v.b) + '" data-c="' + esc(String(v.c)) + '" data-v="' + esc(String(v.v1)) + '">' +
          esc(aqBookName(v.b) + ' ' + v.c) + '</button>';
      }).join('');
      h += '<h3 class="aph">الشواهد في إصحاح X دقيقة</h3><p class="cap">دوس على الإصحاح يفتح الآية في نصها وتفسيرها.</p><div class="aqchips">' + chips + '</div>';
    }

    /* الانتقال للباب كامل في «بدع وهرطقات» */
    h += '<div class="actions"><a class="btn on aqopen" id="aqopen" href="' + esc(aqLiveHref(it)) + '" target="_blank" rel="noopener">افتح الباب كامل في «بدع وهرطقات»</a></div>';

    /* السابق والتالي جوّه نفس الفرع */
    var sib = (idx.items || []).filter(function (x) { return x.branch === it.branch; }).sort(function (a, z) { return (a.order || 0) - (z.order || 0); });
    var pos = -1; sib.forEach(function (x, i) { if (x.id === it.id) pos = i; });
    var prev = pos > 0 ? sib[pos - 1] : null, next = pos >= 0 && pos < sib.length - 1 ? sib[pos + 1] : null;
    h += '<div class="aqpn">' +
      (prev ? '<a class="btn" href="#/aq/' + esc(prev.id) + '"><small>السابق</small>' + esc(prev.short || prev.title) + '</a>' : '<span class="btn dis"><small>السابق</small>—</span>') +
      (next ? '<a class="btn" href="#/aq/' + esc(next.id) + '"><small>التالي</small>' + esc(next.short || next.title) + '</a>' : '<span class="btn dis"><small>التالي</small>—</span>') +
      '</div>';
    h += '<div class="actions"><a class="btn ghost" href="#/aq">كل الأبواب</a></div>';

    host.innerHTML = h;
    host.querySelectorAll('[data-b]').forEach(function (b) {
      b.onclick = function () { aqGoChapter(b.dataset.b, +b.dataset.c, +b.dataset.v); };
    });
  }

  function aqSetTitle(t) {
    var h1 = document.querySelector('header.top h1');
    if (h1 && t) h1.textContent = t;
  }

  function aqItemView(id) {
    var meta = (IDX && IDX.items || []).filter(function (x) { return x.id === id; })[0];
    topSub = 'العقيدة والبدع';
    shell(meta ? esc(meta.title) : 'الباب', '<div id="aqitem"><p class="cap">جارٍ تحميل الباب…</p></div>', '#/aq');
    Promise.all([aqIndex(), aqRefs()]).then(function (r) {
      var idx = r[0];
      var m2 = (idx.items || []).filter(function (x) { return x.id === id; })[0];
      if (m2) aqSetTitle(m2.title);
      return aqItem(id);
    }).then(function (it) {
      if (!it) {
        /* ١٨ ديسمبر ٢٠٢٦: أول زيارة بتكون بطيئة (العامل بيثبّت)، والطلب كان بياخد أكتر من ٦ ثواني.
           محاولة تانية واحدة قبل رسالة الخطأ، بدل ما البند يبان مكسور. */
        return aqItem(id).then(function (again) {
          if (again) { aqSetTitle(again.title); aqPaintItem(again); return; }
          var host = document.getElementById('aqitem');
          if (host) host.innerHTML = '<div class="box">تعذّر تحميل هذا الباب. جرّب تفتحه تاني، أو افتحه من تطبيق «بدع وهرطقات».</div>';
        });
      }
      aqSetTitle(it.title);
      aqPaintItem(it);
    });
  }

  /* ---------- تاب «عقيدة» جوّه الإصحاح ---------- */
  /* ٢٠ ديسمبر ٢٠٢٦: التاب بيعرض بس بنود الإصحاح المفتوح، من فهرس الربط
     data/aq-chapter-map.json (سفر → إصحاح → IDs)، المبني من مراجع الآيات
     في بنود «بدع وهرطقات»: ٥٨٥ بند · ١٢٢٤ علاقة · ٢٩٤ إصحاح. */
  var AQMAP = null;
  function aqChapterMap() {
    if (AQMAP) return Promise.resolve(AQMAP);
    return fetch('data/aq-chapter-map.json').then(function (r) {
      if (!r.ok) throw new Error('aqmap ' + r.status);
      return r.json();
    }).then(function (d) { AQMAP = d; return d; });
  }

  function aqTabShell(b, n) {
    return '<div id="aqtab" data-bid="' + esc(b.id) + '" data-cn="' + esc(String(n)) + '"><p class="cap">جارٍ تحميل بنود العقيدة…</p></div>';
  }

  function aqPaintTab(b, n, mp) {
    var host = document.getElementById('aqtab');
    if (!host) return;
    var ids = (((mp && mp.map) || {})[b.id] || {})[String(n)] || [];
    var meta = (mp && mp.items) || {};
    /* «عقائد من تفسير الإصحاح» بتتعرض الأول (٢٠ ديسمبر ٢٠٢٦). رسالة «مفيش بنود»
       والزرار بيظهروا بس لو القسمين فاضيين — مش وإحنا بنعرض عقائد تحته. */
    var apwEl = document.querySelector('main .apw');
    var apwHas = !!(apwEl && apwEl.textContent.replace(/\s+/g, '').length);
    if (!ids.length && apwHas) { host.innerHTML = ''; return; }
    /* عدد صفر = مفيش عنوان، الرسالة والزرار بس (٢٠ ديسمبر ٢٠٢٦) */
    var h = ids.length ? '<h3 class="aph">بنود عقيدة في هذا الإصحاح <span class="aqhn">' + esc(String(ids.length)) + '</span></h3>' : '';
    if (ids.length) {
      var cards = ids.map(function (id) {
        var it = meta[id];
        if (!it) return '';
        return '<a class="aqcard t-gold" href="../bida3/#/aq/i/' + esc(String(it.b)) + '/' + esc(id) + '">' +
          '<span class="aqn">' + aqT(it.t) + '</span></a>';
      }).join('');
      h += '<div class="aqgrid">' + cards + '</div>';
      h += '<p class="cap">البند بيفتح في تطبيق «عقيدتنا الأرثوذكسية».</p>';
    } else {
      h += '<div class="box" style="text-align:center">' +
        '<p>لا توجد بنود عقيدة مرتبطة بهذا الإصحاح</p>' +
        '<div class="actions"><a class="btn" href="../bida3/#/aq">عقيدتنا الأرثوذكسية</a></div></div>';
    }
    host.innerHTML = h;
  }

  function aqMountTab(b, n) {
    var host = document.getElementById('aqtab');
    if (!host) {
      /* مفيش سايب مكان للتاب؟ نعمله بنفسنا جوه main — عشان قسم العقيدة يظهر في كل إصحاح */
      var mainEl = document.querySelector('main') || document.body;
      if (!mainEl) return;
      host = document.createElement('div');
      host.id = 'aqtab';
      /* مكانه فوق «عقائد من تفسير الإصحاح» مباشرةً، مش آخر الصفحة (٢٠ ديسمبر ٢٠٢٦) */
      var apw0 = document.querySelector('main .apw');
      if (apw0 && apw0.parentNode) apw0.parentNode.insertBefore(host, apw0.nextSibling);
      else mainEl.appendChild(host);
    }
    try { host.setAttribute('data-bid', b.id); host.setAttribute('data-cn', String(n)); } catch (e) { }
    if (!host.innerHTML || host.innerHTML.indexOf('جارٍ تحميل') < 0) host.innerHTML = '<p class="cap">جارٍ تحميل بنود العقيدة…</p>';
    aqChapterMap().then(function (mp) { aqPaintTab(b, n, mp); }).catch(function () {
      var h2 = document.getElementById('aqtab');
      if (h2) h2.innerHTML = '<div class="box">تعذّر تحميل بنود العقيدة. افتح التطبيق مرة بالنت.</div>';
    });
  }

  /* ---------- التوجيه ---------- */
  function aqRoute(h) {
    if (h[1]) return aqItemView(decodeURIComponent(h[1]));
    return aqIndexView();
  }

  window.aqRefs = aqRefs;
  window.aqRoute = aqRoute;
  window.aqTabShell = aqTabShell;
  window.aqMountTab = aqMountTab;

  /* لو الصفحة اتفتحت على #/aq قبل ما الملف ده يتنفّذ (سباق تحميل)،
     بنرسمها أول ما فهرس الكتاب يجهز — بدل ما تقع على الصفحة الأولى. */
  (function aqBoot() {
    if (location.hash.indexOf('#/aq') !== 0) return;
    var n = 0;
    var iv = setInterval(function () {
      n++;
      var ready = (typeof BOOKS !== 'undefined') && BOOKS.length > 0;
      if (ready) {
        clearInterval(iv);
        if (!document.querySelector('#aqhome,#aqitem')) { try { route(); } catch (e) { } }
      } else if (n > 60) { clearInterval(iv); }
    }, 100);
  })();
})();
