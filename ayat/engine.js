/* آيات — محرك التكوين
   يبني تصميمًا جديدًا في كل مرة من مكوّنات: خلفية + نظام خطي + زخرفة + توزيع + بالِت مشتق من الصورة.
   كل شيء يعمل أوفلاين: الخلفيات والخطوط ملفات محلية. */
(function (global) {
    'use strict';

  // ---------- عشوائية ثابتة ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function pick(rnd, arr) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }
  function between(rnd, a, b) { return a + (b - a) * rnd(); }
  function px(family, size) { return (Math.round(size * 100) / 100) + 'px ' + family; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var FF = {
    amiri700: "'Amiri700', serif",
    amiri400: "'Amiri400', serif",
    aref: "'ArefRuqaa', serif",
    cairo700: "'Cairo700', sans-serif",
    cairo900: "'Cairo900', sans-serif",
    cairo400: "'Cairo400', sans-serif",
    kufi: "'ReemKufi', sans-serif",
    messiri: "'Messiri', sans-serif"
  };

  var TYPE = [
    { id: 'tajawal', title: "'Tajawal700', sans-serif", body: FF.cairo400, lh: 1.50, track: 0, refScale: 0.36 },
    { id: 'almarai', title: "'Almarai700', sans-serif", body: FF.cairo400, lh: 1.50, track: 0, refScale: 0.36 },
    { id: 'plex',    title: "'Plex600', sans-serif",    body: FF.cairo400, lh: 1.52, track: 0, refScale: 0.36 },
    { id: 'naskh',   title: "'NotoNaskh700', serif",    body: FF.cairo400, lh: 1.62, track: 0, refScale: 0.38 },
    { id: 'katibeh', title: "'Katibeh', serif",         body: FF.cairo400, lh: 1.55, track: 0, refScale: 0.40 },
    { id: 'ruqaa',   title: FF.aref,                    body: FF.cairo400, lh: 1.72, track: 0, refScale: 0.34 },
  ];

  var ACCENT_WORDS = ['نور', 'قوة', 'سلام', 'حياة', 'راعي', 'رَاعِيَّ', 'خلاص', 'فرح', 'رجاء', 'محبة',
    'إيمان', 'ضعفي', 'المسيح', 'أنا', 'قلبي', 'نفسي', 'تعبت', 'أقوى', 'معي', 'يخافون'];
  // جذور للمطابقة بعد إزالة التشكيل، حتى تُلتقط الكلمة مهما كان ضميرها
  var ACCENT_STEMS = ['نور', 'قو', 'سلام', 'حيا', 'راع', 'خلاص', 'فرح', 'رجا', 'محب', 'ايمان',
    'ضعف', 'مسيح', 'قلب', 'نفس', 'تعبت', 'اقوي', 'معي', 'خاف', 'عزه', 'رحم', 'حنان', 'امين',
    'مجد', 'حق', 'طريق', 'ابن', 'صليب', 'قيام', 'نعم', 'برك', 'شفا', 'غفران', 'صوت', 'وجه',
    'يمين', 'ذراع', 'عين', 'ستر', 'عون', 'قريب', 'راعي'];
  function stripD(x) {
    return String(x).replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  }
  var ACCENT_NORM = ACCENT_STEMS.map(stripD);

  // ---------- أدوات ----------
  function drawCover(ctx, img, W, H, fx, fy) {
    var ir = img.width / img.height, cr = W / H, sw, sh, sx, sy;
    if (ir > cr) { sh = img.height; sw = sh * cr; sy = 0; sx = (img.width - sw) * (fx == null ? 0.5 : fx); }
    else { sw = img.width; sh = sw / cr; sx = 0; sy = (img.height - sh) * (fy == null ? 0.5 : fy); }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  }
  // صورة ثانية ممزوجة مع الأولى بحافة ناعمة (مزج) أو حدّ شبه مستقيم (نصفين)
  function twoLayer(ctx, img, W, H, fx, fy, mode, seed) {
    var tr = mulberry32((seed ^ 0x5bf03635) >>> 0);
    var T = document.createElement('canvas'); T.width = W; T.height = H;
    var t = T.getContext('2d');
    drawCover(t, img, W, H, fx, fy);
    t.globalCompositeOperation = 'destination-in';
    var g;
    if (mode === 'split') {
      var vert = tr() < 0.5;
      g = vert ? t.createLinearGradient(0, 0, 0, H) : t.createLinearGradient(0, 0, W, 0);
      var at = 0.42 + tr() * 0.16;
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(Math.max(0, at - 0.03), 'rgba(0,0,0,0)');
      g.addColorStop(Math.min(1, at + 0.03), 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
    } else {
      var diag = tr();
      g = diag < 0.5 ? t.createLinearGradient(0, 0, 0, H) : t.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.40, 'rgba(0,0,0,0.10)');
      g.addColorStop(0.70, 'rgba(0,0,0,0.82)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
    }
    t.fillStyle = g; t.fillRect(0, 0, W, H);
    ctx.drawImage(T, 0, 0);
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function lum(c) { return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; }

  function derivePalette(ctx, zone, W, H) {
    var x = clamp(Math.floor(zone[0] * W), 0, W - 8), y = clamp(Math.floor(zone[1] * H), 0, H - 8);
    var w = clamp(Math.floor((zone[2] - zone[0]) * W), 8, W - x), h = clamp(Math.floor((zone[3] - zone[1]) * H), 8, H - y);
    var d = ctx.getImageData(x, y, w, h).data;
    var r = 0, g = 0, b = 0, n = 0, best = null, bestScore = -1;
    for (var i = 0; i < d.length; i += 28) {
      r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
      var mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
      var sat = (mx - mn) / 255, L = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
      var score = sat * (0.3 + L * 0.7);
      if (score > bestScore) { bestScore = score; best = [d[i], d[i + 1], d[i + 2]]; }
    }
    r = r / n | 0; g = g / n | 0; b = b / n | 0;
    var L2 = lum([r, g, b]);
    var dark = L2 < 0.46;
    var acc = best || [226, 190, 128];
    function setLum(c, target) {
      var cur = lum(c) || 0.01, k = target / cur;
      return [clamp(c[0] * k, 0, 255) | 0, clamp(c[1] * k, 0, 255) | 0, clamp(c[2] * k, 0, 255) | 0];
    }
    if (dark) {
      if (lum(acc) < 0.62) acc = setLum(acc, 0.70);
      acc = [Math.min(255, acc[0] * 0.35 + 214 * 0.65) | 0, Math.min(255, acc[1] * 0.35 + 188 * 0.65) | 0, Math.min(255, acc[2] * 0.35 + 146 * 0.65) | 0];
    } else {
      acc = setLum(acc, 0.38);
      acc = [acc[0] * 0.40 + 138 * 0.60 | 0, acc[1] * 0.40 + 96 * 0.60 | 0, acc[2] * 0.40 + 62 * 0.60 | 0];
    }
    return {
      dark: dark, L: L2,
      text: dark ? '#F8F2E7' : '#3C2A22',
      sub: dark ? 'rgba(248,242,231,.90)' : 'rgba(60,42,34,.88)',
      accent: 'rgb(' + acc[0] + ',' + acc[1] + ',' + acc[2] + ')',
      frame: dark ? 'rgba(238,220,186,.32)' : 'rgba(96,72,58,.26)',
      scrim: dark ? [10, 7, 5] : [255, 249, 238]
    };
  }

  function scrim(ctx, zone, W, H, pal, strength) {
    var x0 = zone[0] * W, y0 = zone[1] * H, x1 = zone[2] * W, y1 = zone[3] * H;
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    var rx = Math.max(x1 - x0, W * 0.4) * 0.92, ry = Math.max(y1 - y0, H * 0.3) * 1.0;
    var g = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.1, cx, cy, Math.max(rx, ry));
    var c = pal.scrim;
    g.addColorStop(0, rgba(c, strength));
    g.addColorStop(0.55, rgba(c, strength * 0.8));
    g.addColorStop(1, rgba(c, 0));
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  function vignette(ctx, W, H, amount) {
    var g = ctx.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.34, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,' + amount + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  var GRAIN = null;
  function grainTile() {
    if (GRAIN) return GRAIN;
    var c = document.createElement('canvas'); c.width = c.height = 160;
    var g = c.getContext('2d'), id = g.createImageData(160, 160);
    for (var i = 0; i < id.data.length; i += 4) {
      var v = 128 + (Math.random() - 0.5) * 70;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
    }
    g.putImageData(id, 0, 0); GRAIN = c; return c;
  }
  function grain(ctx, W, H, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  // ---------- لمسة الفرشاة (غسلة كريمية ناعمة) ----------
  function brushWash(ctx, cx, cy, w, h, rnd) {
    var pad = h * 0.5;
    var oc = document.createElement('canvas');
    oc.width = Math.max(16, Math.round(w + pad * 2));
    oc.height = Math.max(16, Math.round(h + pad * 2));
    var o = oc.getContext('2d');
    o.translate(oc.width / 2, oc.height / 2);
    o.fillStyle = '#FFF7E8';
    var n = 16;
    for (var i = 0; i <= n; i++) {
      var t = i / n, ex = (-w / 2) + t * w;
      var taper = Math.sin(Math.PI * clamp(t * 0.92 + 0.04, 0, 1));
      var eh = h * (0.35 + 0.65 * taper) * (0.9 + 0.2 * rnd());
      o.globalAlpha = 0.09 + 0.11 * taper;
      o.beginPath();
      o.ellipse(ex, (rnd() - 0.5) * h * 0.12, (w / n) * 2.1, eh / 2, 0, 0, 6.2832);
      o.fill();
    }
    for (var k = 0; k < 16; k++) {
      o.globalAlpha = 0.04 + rnd() * 0.06;
      o.strokeStyle = '#FFF7E8';
      o.lineWidth = 1 + rnd() * 3;
      var yy = (rnd() - 0.5) * h * 0.85;
      o.beginPath();
      o.moveTo(-w / 2 + (rnd() - 0.5) * w * 0.06, yy);
      o.bezierCurveTo(-w / 6, yy + (rnd() - 0.5) * h * 0.22, w / 6, yy + (rnd() - 0.5) * h * 0.22,
        w / 2 - (rnd() - 0.5) * w * 0.06, yy + (rnd() - 0.5) * h * 0.14);
      o.stroke();
    }
    // إزالة حواف عشوائية لتبدو جافة
    o.globalCompositeOperation = 'destination-out';
    for (var e = 0; e < 90; e++) {
      var side = rnd();
      var exx = (rnd() - 0.5) * w * 1.05, eyy = (rnd() - 0.5) * h * 0.95;
      var edge = Math.abs(eyy) / (h * 0.5);
      if (rnd() > edge * 0.9) continue;
      o.globalAlpha = 0.10 + rnd() * 0.35;
      o.beginPath(); o.arc(exx, eyy, h * (0.03 + rnd() * 0.07), 0, 6.2832); o.fill();
    }
    o.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalAlpha = 0.86;
    if ('filter' in ctx) ctx.filter = 'blur(' + Math.max(1.5, h * 0.045) + 'px)';
    ctx.drawImage(oc, cx - oc.width / 2, cy - oc.height / 2);
    ctx.restore();
  }

  function smallCross(ctx, cx, cy, R, color) {
    var arm = R * 0.62, w = R * 0.24, br = R * 0.075;
    ctx.save(); ctx.fillStyle = color;
    ctx.fillRect(cx - w / 2, cy - arm - w / 2, w, 2 * arm + w);
    ctx.fillRect(cx - arm - w / 2, cy - w / 2, 2 * arm + w, w);
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) {
      var ex = cx + d[0] * (arm + w * 0.5), ey = cy + d[1] * (arm + w * 0.5);
      ctx.beginPath(); ctx.arc(ex, ey, br * 1.3, 0, 6.2832); ctx.fill();
    });
    ctx.restore();
  }

  // ---------- تقسيم متوازن للسطور ----------
  function splitBalanced(ctx, verse, family, linesCount, refSize, famAt) {
    var ws = verse.trim().split(/\s+/).filter(Boolean);
    var n = ws.length;
    if (n === 0) return [[]];
    var L = clamp(linesCount, 1, n);
    ctx.font = px(family, refSize);
    var wds = ws.map(function (w, wi) { ctx.font = px((famAt && famAt(wi)) || family, refSize); var m = ctx.measureText(w).width / refSize; ctx.font = px(family, refSize); return m; }); // بوحدات حجم الخط
    var space = 0.2;
    // DP: أقل أقصى عرض
    var INF = 1e9;
    var cost = [], cut = [];
    for (var i = 0; i <= n; i++) { cost.push(new Array(L + 1).fill(INF)); cut.push(new Array(L + 1).fill(0)); }
    cost[0][0] = 0;
    for (var l = 1; l <= L; l++) {
      for (var e = 1; e <= n; e++) {
        var width = 0;
        for (var s = e; s >= 1; s--) {
          width += wds[s - 1] + (s === e ? 0 : space);
          if (l - 1 === 0 && s !== 1) continue;
          var prev = cost[s - 1][l - 1];
          if (prev >= INF) continue;
          var c = Math.max(prev, width);
          if (c < cost[e][l]) { cost[e][l] = c; cut[e][l] = s - 1; }
        }
      }
    }
    var out = [], idx = n;
    for (var l2 = L; l2 >= 1; l2--) {
      var s2 = cut[idx][l2];
      out.unshift(ws.slice(s2, idx));
      idx = s2;
    }
    return out.filter(function (x) { return x.length; });
  }

  // ---------- رسم سطر ----------
  function normAcc(a) {
    if (a == null) return [];
    if (typeof a === 'number') return a >= 0 ? [a] : [];
    return a;
  }
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function lineWidth(ctx, line, family, size, track, accList, accentScale, fams) {
    var acc = normAcc(accList);
    var t = 0;
    for (var i = 0; i < line.length; i++) {
      var sz = (acc.indexOf(i) >= 0) ? size * accentScale : size;
      ctx.font = px((fams && fams[i]) || family, sz);
      t += ctx.measureText(line[i]).width + (track || 0) * line[i].length;
    }
    return t + size * 0.2 * (line.length - 1);
  }

  // ترسم سطرًا كاملًا بمحاذاة يمين أو وسط، وتعيد عرضه
  function drawLine(ctx, line, family, size, track, colors, accList, accentScale, geom, baseline, accStyle, fams, cols, rects, startIdx) {
    var acc = normAcc(accList);
    var sp = size * 0.2, items = [];
    for (var i = 0; i < line.length; i++) {
      var isA = acc.indexOf(i) >= 0;
      var sz = isA ? size * accentScale : size;
      var famW = (fams && fams[i]) || family;
      ctx.font = px(famW, sz);
      var w = ctx.measureText(line[i]).width + (track || 0) * line[i].length;
      items.push({ t: line[i], w: w, sz: sz, a: isA, f: famW, c: (cols && cols[i]) || null });
    }
    var total = lineWidth(ctx, line, family, size, track, acc, accentScale, fams);
    var x = geom.alignRight ? geom.right : geom.center + total / 2;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.direction = 'rtl';
    for (var j = 0; j < items.length; j++) {
      var wx = x - items[j].w;
      ctx.font = px(items[j].f || family, items[j].sz);
      if (rects) rects.push({ i: (startIdx || 0) + j, t: items[j].t, x: wx, y: baseline - items[j].sz * 0.80, w: items[j].w, h: items[j].sz * 0.98 });
      if (items[j].a && accStyle === 'box') {
        var pad = items[j].sz * 0.13;
        ctx.save();
        ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = colors.accent;
        rrect(ctx, wx - pad, baseline - items[j].sz * 0.74, items[j].w + pad * 2, items[j].sz * 0.92, items[j].sz * 0.16);
        ctx.fill();
        ctx.globalAlpha = 0.40;
        ctx.lineWidth = Math.max(1, items[j].sz * 0.014);
        ctx.strokeStyle = colors.accent;
        ctx.stroke();
        ctx.restore();
        ctx.font = px(family, items[j].sz);
      }
      // الكلمة المميزة جوه الصندوق الفاتح: بدون ظل غامق، لأن الظل بيتقرا كنسخة تانية من الكلمة
      if (items[j].a && accStyle === 'box') { ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; }
      ctx.fillStyle = items[j].c || (items[j].a ? colors.accent : colors.text);
      if (items[j].a && accStyle === 'glow') {
        ctx.save();
        ctx.shadowColor = colors.accent;
        ctx.shadowBlur = items[j].sz * 0.40;
        ctx.fillText(items[j].t, wx + (track || 0) * items[j].t.length, baseline);
        ctx.restore();
        ctx.font = px(items[j].f || family, items[j].sz);
        ctx.fillStyle = items[j].c || colors.accent;
      }
      ctx.fillText(items[j].t, wx + (track || 0) * items[j].t.length, baseline);
      x = wx - sp;
    }
    ctx.restore();
    return total;
  }


  // ---------- اختيار منطقة النص تلقائيًا: أقل تفاصيل (سماء/ماء/فراغ) ----------
  // قراءة واحدة صغيرة للكانفس تخدم autoZone و horizonY مع بعض (كانوا قراءتين منفصلتين = ~١٦٠ مللي)
  var SNAP = { cv: null, w: 0, h: 0, d: null };
  function snapReset() { SNAP.d = null; }
  function snapGray(ctx, W, H) {
    var sw = 96, sh = Math.round(sw * H / W);
    if (SNAP.cv === ctx.canvas && SNAP.w === W && SNAP.h === H && SNAP.d) return { d: SNAP.d, sw: sw, sh: sh };
    var c = document.createElement('canvas'); c.width = sw; c.height = sh;
    var g = c.getContext('2d'); g.drawImage(ctx.canvas, 0, 0, sw, sh);
    var d = g.getImageData(0, 0, sw, sh).data;
    SNAP = { cv: ctx.canvas, w: W, h: H, d: d };
    return { d: d, sw: sw, sh: sh };
  }
  function autoZone(ctx, W, H) {
    var sp = snapGray(ctx, W, H), sw = sp.sw, sh = sp.sh, d = sp.d;
    var n = sw * sh, lum = new Float32Array(n), i;
    for (i = 0; i < n; i++) lum[i] = (0.2126*d[i*4] + 0.7152*d[i*4+1] + 0.0722*d[i*4+2]) / 255;
    var ed = new Float32Array(n);
    for (var y = 1; y < sh - 1; y++) for (var x = 1; x < sw - 1; x++) {
      var k = y * sw + x;
      ed[k] = Math.abs(lum[k+1] - lum[k-1]) + Math.abs(lum[k+sw] - lum[k-sw]);
    }
    // أربع زوايا: نقيس هدوء كل ربع وتباينه
    var cands = [
      { r: [0.03, 0.05, 0.72, 0.44] },  // أعلى اليسار
      { r: [0.28, 0.05, 0.97, 0.44] },  // أعلى اليمين
      { r: [0.03, 0.54, 0.72, 0.94] },  // أسفل اليسار
      { r: [0.28, 0.54, 0.97, 0.94] }   // أسفل اليمين
    ];
    var best = null, bestScore = 1e9;
    for (var ci = 0; ci < cands.length; ci++) {
      var r = cands[ci].r;
      var x0 = Math.round(r[0]*sw), y0 = Math.round(r[1]*sh), x1 = Math.round(r[2]*sw), y1 = Math.round(r[3]*sh);
      var bw = x1-x0, bh = y1-y0, cnt = 0, se = 0, sl = 0, sl2 = 0;
      for (var yy = y0; yy < y1; yy += 1) for (var xx = x0; xx < x1; xx += 1) {
        var kk = yy*sw+xx; se += ed[kk]; sl += lum[kk]; sl2 += lum[kk]*lum[kk]; cnt++;
      }
      var mE = se/cnt, mL = sl/cnt, sd = Math.sqrt(Math.max(0, sl2/cnt - mL*mL));
      var contrast = Math.abs(mL - 0.5);
      var score = mE*1.0 + sd*1.6 - contrast*0.10;
      if (score < bestScore) { bestScore = score; best = r; }
    }
    var j = 0.012;
    return best || [0.28, 0.05, 0.97, 0.44];
  }

  // ---------- ربط معنى الآية بموضوع المنظر ----------
  var THEMES = [
    { id: 'water',    kw: ['مياه','المياه','انهار','أنهار','نهر','النهر','يردني','ماء','الماء','ينبوع','بحيرة','سيول','جداول','ساقية','مجرى'] },
    { id: 'sea',      kw: ['بحر','البحر','امواج','أمواج','سفينة','لجج','عمق','غرق','اللجج','موج'] },
    { id: 'mountain', kw: ['جبال','الجبال','جبل','صهيون','تل','التلال','مرتفعات','جبلية','الصخر','صخرة'] },
    { id: 'desert',   kw: ['برية','البرية','صحراء','قفر','رمال','الرمال','براري','يبوسة'] },
    { id: 'field',    kw: ['حقل','الحقل','حقول','زرع','سنابل','حصاد','كرم','ثمر','بيدر','قمح','شجر','أثمر'] },
    { id: 'garden',    kw: ['زهر','الزهر','زهور','سوسن','السوسن','زنبق','حديقة','جنة','ورد','الورد','أزهار','ازهار','عطر','نضارة','اخضر','يزهر','تزهر'] },
    { id: 'craft',     kw: ['حكمة','الحكمة','معرفة','علم','فهم','عقل','فكر','كتاب','الكتب','مخطوط','ناموس','شريعة','وصية','مكتوب','يكتب','تعليم','معلم','أقوال','اقوال','سفر','كلمة','الكلمة','حكمة','الحكمة','جسد','أفضل','افضل'] },
    { id: 'ornament',  kw: ['بهاء','جمال','زخرفة','أيقونة','ايقونة','كرامة','تسبيح','حمد','سبحوا','لمعان','سراج','منارة'] },
    { id: 'forest',   kw: ['غابة','الغابة','اشجار','أشجار','ارز','أرز','سرو','اوراق','ظل','الظل'] },
    { id: 'space',    kw: ['سماء','السماء','السماوات','سماوات','نجوم','نجم','كواكب','فلك','مجد','سحاب','نور','النور','شمس','قمر','فجر','صباح'] },
    { id: 'architecture', kw: ['بيت','البيت','هيكل','الهيكل','مساكن','مدينة','المدينة','اورشليم','أورشليم','ابني','أبني','برج','سور','ابواب','أبواب','خيمة','مسكن','قصر','هياكل','باب','الباب','أبواب','ابواب','أقرع','اقرع','أقف','اقف','عتبة','درج'] },
    { id: 'pasture',  kw: ['راع','الراعي','راعي','مرعى','مراع','خروف','خراف','غنم','رعية','يرعاني','راعيا','راعيي','العشب','عشب','خضر','الراحة'] }
  ];
  function stripT(s) { return (s || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, ''); }
  function pickTheme(verse, rnd) {
    var v = stripT(verse);
    var scores = [];
    for (var i = 0; i < THEMES.length; i++) {
      var sc = 0;
      for (var j = 0; j < THEMES[i].kw.length; j++) if (v.indexOf(THEMES[i].kw[j]) >= 0) sc += 1;
      if (sc) scores.push({ id: THEMES[i].id, sc: sc });
    }
    if (!scores.length) return null;
    scores.sort(function (a, b) { return b.sc - a.sc; });
    var top = scores.filter(function (s) { return s.sc === scores[0].sc; });
    return top[Math.floor(rnd() * top.length) % top.length].id;
  }


  function horizonY(ctx, W, H) {
    var sp = snapGray(ctx, W, H), sw = sp.sw, sh = sp.sh, d = sp.d;
    var L = new Float32Array(sw * sh);
    for (var i = 0; i < sw * sh; i++) L[i] = (0.2126*d[i*4] + 0.7152*d[i*4+1] + 0.0722*d[i*4+2]) / 255;
    var bestRow = -1, best = -1;
    for (var y = 2; y < sh - 2; y++) {
      var ssum = 0;
      for (var x = 0; x < sw; x++) ssum += Math.abs(L[(y+2)*sw+x] - L[(y-2)*sw+x]);
      ssum /= sw;
      if (ssum > best) { best = ssum; bestRow = y; }
    }
    return bestRow < 0 ? 0.55 : (bestRow + 0.5) / sh;
  }

  // لمسة سينمائية: توهّج + تدرّج لوني موحّد
  function bloom(ctx, W, H, amt) {
    // بلور التوهّج بالتصغير والتكبير بدل canvas filter (البلور على ١٠٨٠×١٣٥٠ بيكلّف ثانية كاملة على الموبايل)
    var q = 6, c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(W / q)); c.height = Math.max(2, Math.round(H / q));
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(ctx.canvas, 0, 0, c.width, c.height);
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = amt;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(c, 0, 0, W, H); ctx.restore();
  }

  function grade(ctx, W, H, warm) {
    var g = ctx.createLinearGradient(0, 0, W * 0.35, H);
    if (warm) { g.addColorStop(0, 'rgba(255,196,138,.10)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(28,40,62,.14)'); }
    else { g.addColorStop(0, 'rgba(150,180,225,.09)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(240,180,130,.09)'); }
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }


  // خلفية إجرائية هادئة لمن لا يريد صورة
  function proceduralBg(ctx, W, H, rnd) {
    var base = pick(rnd, [[247,242,232],[240,236,226],[234,238,240],[246,238,228]]);
    var g = ctx.createLinearGradient(0, 0, W * 0.45, H);
    g.addColorStop(0, 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')');
    g.addColorStop(0.55, 'rgb(' + (base[0]-6) + ',' + (base[1]-8) + ',' + (base[2]-10) + ')');
    g.addColorStop(1, 'rgb(' + (base[0]-18) + ',' + (base[1]-20) + ',' + (base[2]-22) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < 3; i++) {
      var cx = between(rnd, 0.1, 0.9) * W, cy = between(rnd, 0.05, 0.6) * H;
      var r = between(rnd, 0.35, 0.7) * W;
      var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      var warm = rnd() < 0.6;
      rg.addColorStop(0, warm ? 'rgba(255,236,204,.55)' : 'rgba(214,228,238,.45)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
  }

  function composeCore(canvas, opt) {
    var W = opt.W, H = opt.H;
    var rnd = mulberry32(opt.seed >>> 0);
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    var meta = opt.meta || {};
    if (opt.bg) drawCover(ctx, opt.bg, W, H, meta.fx, meta.fy);
    else proceduralBg(ctx, W, H, rnd);
    if (opt.bg2 && opt.two) twoLayer(ctx, opt.bg2, W, H, meta.fx2, meta.fy2, opt.two, opt.seed);
    snapReset();

    var zones = meta.zones || null;
    var zone = zones && zones.length ? pick(rnd, zones) : autoZone(ctx, W, H);
    if (opt.zoneOverride) zone = opt.zoneOverride;
    // تحريك النص يدويًا: بنزح منطقة الكتابة نفسها، فالغسلة ولوحة الألوان يتحركوا مع النص
    var manualText = !!(opt.dx || opt.dy);
    if (manualText) {
      var zdx = clamp(opt.dx || 0, -0.12 - zone[0], 1.12 - zone[2]);
      var zdy = clamp(opt.dy || 0, -0.12 - zone[1], 1.12 - zone[3]);
      zone = [zone[0] + zdx, zone[1] + zdy, zone[2] + zdx, zone[3] + zdy];
    }
    var hz = horizonY(ctx, W, H);
    var pal = derivePalette(ctx, zone, W, H);
    pal.bgDark = pal.dark;
    var mismatch = false, customCol = null;
    if (opt.textColor && /^#[0-9a-fA-F]{6}$/.test(opt.textColor)) {
      customCol = [parseInt(opt.textColor.substr(1, 2), 16), parseInt(opt.textColor.substr(3, 2), 16), parseInt(opt.textColor.substr(5, 2), 16)];
      var cl = (0.2126 * customCol[0] + 0.7152 * customCol[1] + 0.0722 * customCol[2]) / 255;
      var tl = cl > 0.5;
      mismatch = (tl !== pal.dark);
      pal.dark = tl;
      pal.scrim = tl ? [10, 7, 5] : [255, 249, 238];
      pal.text = opt.textColor;
      pal.sub = 'rgba(' + customCol.join(',') + ',.96)';
      var gm = tl ? 0.18 : 0.30;
      pal.accent = 'rgb(' + [0, 1, 2].map(function (k) { return Math.round(customCol[k] * (1 - gm) + [214, 160, 60][k] * gm); }).join(',') + ')';
    }
    var midTone = pal.L > 0.38 && pal.L < 0.56;
    var strength = pal.dark ? between(rnd, 0.16, 0.26) : between(rnd, 0.14, 0.24);
    if (midTone) strength = Math.min(0.46, strength + 0.10);
    if (!pal.dark && pal.L > 0.58) strength = Math.min(0.46, strength + 0.07);
    if (mismatch) strength = Math.max(strength, 0.46);
    scrim(ctx, zone, W, H, pal, strength);
    if (opt.preText) opt.preText(ctx, W, H, pal, zone);

    var ts = pick(rnd, TYPE.filter(function(t){ return !window.AYAT_READY || window.AYAT_READY[t.id] !== false; }));
    if (opt.fontId) { var fo = TYPE.concat([{ id: 'cairo', title: FF.cairo400, body: FF.cairo400, lh: 1.55, track: 0, refScale: 0.36 }, { id: 'amiri', title: FF.amiri700, body: FF.cairo400, lh: 1.64, track: 0, refScale: 0.38 }]).filter(function (t) { return t.id === opt.fontId; })[0]; if (fo) ts = fo; }
    var latinOk = !opt.fontId || ['tajawal', 'almarai', 'plex', 'cairo'].indexOf(opt.fontId) >= 0;
    var bodyFam = opt.fontId ? ts.title : ts.body;
    var zx0 = zone[0] * W, zy0 = zone[1] * H, zx1 = zone[2] * W, zy1 = zone[3] * H;
    var zw = zx1 - zx0, zh = zy1 - zy0;
    var marginX = W * 0.055;
    var maxW = Math.min(zw - W * 0.02, W - marginX * 2);

    // عدد السطور
    var wordsCount = opt.verse.trim().split(/\s+/).length;
    var linesCount = wordsCount <= 2 ? 1 : wordsCount <= 4 ? (rnd() < 0.5 ? 1 : 2) : wordsCount <= 6 ? 2 : wordsCount <= 9 ? (rnd() < 0.5 ? 2 : 3) : wordsCount <= 13 ? 3 : 4;
    // تنسيق الكلمة الواحدة: خط ولون مستقلين — المفتاح رقم الكلمة + الكلمة نفسها
    var WS = opt.wordStyles || [];
    var FAMID = {};
    for (var ft = 0; ft < TYPE.length; ft++) FAMID[TYPE[ft].id] = TYPE[ft].title;
    FAMID.cairo = FF.cairo400; FAMID.amiri = FF.amiri700;
    var allWords = opt.verse.trim().split(/\s+/).filter(Boolean);
    function styleFor(gi, w) {
      var best = null, bd = 99;
      for (var k = 0; k < WS.length; k++) {
        var e = WS[k]; if (!e || e.w !== w) continue;
        if (e.i === gi) return e;
        var d = Math.abs((e.i | 0) - gi);
        if (d <= 5 && d < bd) { bd = d; best = e; }
      }
      return best;
    }
    function famAt(gi) { var st = styleFor(gi, allWords[gi]); return (st && st.f && FAMID[st.f]) || null; }
    var lines = splitBalanced(ctx, opt.verse, ts.title, linesCount, 100, famAt);

    // خرائط الخط واللون لكل كلمة في كل سطر (بالترتيب العام في الآية)
    var lineFam = [], lineCol = [], _g0 = 0;
    for (var _l0 = 0; _l0 < lines.length; _l0++) {
      var _f0 = [], _c0 = [];
      for (var _k0 = 0; _k0 < lines[_l0].length; _k0++) {
        var _st0 = styleFor(_g0, lines[_l0][_k0]);
        _f0.push((_st0 && _st0.f && FAMID[_st0.f]) || null);
        _c0.push((_st0 && _st0.c) || null);
        _g0++;
      }
      lineFam.push(_f0); lineCol.push(_c0);
    }

    // الكلمات المميزة: من كلمة إلى ٣ كلمات بلون وشكل مختلف
    var wantN = opt.accentN ? Math.max(1, Math.min(3, opt.accentN)) : 1;
    var cand = [];
    for (var ci = 0; ci < lines.length; ci++) {
      for (var cj = 0; cj < lines[ci].length; cj++) {
        var clean = lines[ci][cj].replace(/[.,،؛:!؟"«»()]/g, '');
        var hit = ACCENT_WORDS.indexOf(clean) >= 0;
        if (!hit) {
          var cnorm = stripD(clean);
          for (var q = 0; q < ACCENT_NORM.length; q++) {
            var st = ACCENT_NORM[q];
            if (st.length >= 3 && cnorm.indexOf(st) >= 0) { hit = true; break; }
          }
        }
        if (hit) cand.push({ l: ci, i: cj });
      }
    }
    if (!cand.length) {
      var lastL = lines.length - 1;
      if (lines[lastL] && lines[lastL].length) cand.push({ l: lastL, i: Math.min(1, lines[lastL].length - 1) });
    }
    // لو المستخدم اختار «كلمة/كلمتان/٣ كلمات» ومفيش كلمات مميزة كفاية في الآية،
    // نكمّل من كلمات الآية نفسها عشان الاختيار يبان دايمًا
    if (opt.accentN && cand.length < wantN) {
      var haveK = {};
      for (var hk = 0; hk < cand.length; hk++) haveK[cand[hk].l + ':' + cand[hk].i] = 1;
      for (var l2 = 0; l2 < lines.length && cand.length < wantN; l2++) {
        for (var i2 = 0; i2 < lines[l2].length && cand.length < wantN; i2++) {
          if (haveK[l2 + ':' + i2]) continue;
          var w2 = lines[l2][i2].replace(/[^\u0621-\u064A]/g, '');
          if (w2.length < 3) continue;
          cand.push({ l: l2, i: i2 });
        }
      }
    }
    var accSel = cand.slice(0, Math.min(wantN, cand.length));
    var autoAcc = opt.accentN == null;
    var useAccent = accSel.length > 0 && (autoAcc ? rnd() < 0.85 : true);
    var accentScale = useAccent ? between(rnd, 1.06, 1.14) : 1;
    var accStyle = opt.accentStyle || pick(rnd, ['glow', 'box', 'big', 'under']);
    if (accStyle === 'big') accentScale = between(rnd, 1.16, 1.30);
    var accMap = {};
    if (useAccent) for (var ak = 0; ak < accSel.length; ak++) {
      var am = accSel[ak].l;
      (accMap[am] = accMap[am] || []).push(accSel[ak].i);
    }
    var accentLine = useAccent ? accSel[0].l : -1, accentIdx = useAccent ? accSel[0].i : -1;
    if (opt.split && lines[0] && lines[0].length) {
      accentLine = 0; accentIdx = 0; useAccent = true; accentScale = 1.55; accStyle = opt.accentStyle || 'under';
      accSel = [{ l: 0, i: 0 }]; accMap = { 0: [0] };
    }

    // حجم العنوان: أكبر حجم يدخل في العرض والارتفاع
    function widest(size) {
      var m = 0;
      for (var li = 0; li < lines.length; li++) {
        var t = lineWidth(ctx, lines[li], ts.title, size, ts.track,
          accMap[li] || [], accentScale, lineFam[li]);
        if (t > m) m = t;
      }
      return m;
    }
    var refSizeBase = W * 0.021;
    var hasSig0 = !!(opt.sig && opt.sig.trim());
    // قياس الحبر الحقيقي: التشكيل يمتد فوق الحروف، فنحسب امتداده الفعلي لكل خط
    function inkOf(size) {
      var a = 0, d = 0;
      for (var li = 0; li < lines.length; li++) {
        var sc = (useAccent && li === accentLine) ? accentScale : 1;
        ctx.font = px(ts.title, size * sc);
        var mm = ctx.measureText(lines[li].join(" "));
        var aa = mm.actualBoundingBoxAscent, dd = mm.actualBoundingBoxDescent;
        if (!(aa > 0)) aa = size * 0.85;
        if (!(dd > 0)) dd = size * 0.35;
        if (aa > a) a = aa;
        if (dd > d) d = dd;
      }
      return { a: a, d: d };
    }
    function lineHFor(size) {
      var ink = inkOf(size);
      return Math.max(size * ts.lh, (ink.a + ink.d) * 1.05);
    }
    function refFor(size) { return Math.max(refSizeBase, size * ts.refScale); }
    var availH = Math.min(zh * 1.85, H * 0.55) - refSizeBase * 2.6;
    function fits(size) {
      if (widest(size) > maxW) return false;
      var rf = refFor(size), sg = hasSig0 ? rf * 0.85 : 0;
      return lines.length * lineHFor(size) + rf * 2.55 + sg * 1.9 <= availH;
    }
    var lo = W * 0.03, hi = Math.min(H * 0.15, zw / 2.2);
    var titleSize = lo;
    for (var it = 0; it < 24; it++) {
      var mid = (lo + hi) / 2;
      if (fits(mid)) { titleSize = mid; lo = mid; }
      else hi = mid;
    }
    if (titleSize < W * 0.045) titleSize = Math.max(titleSize, W * 0.03);
    if (opt.sizeScale && opt.sizeScale !== 1) {
      titleSize *= opt.sizeScale;
      var capW = W - marginX * 1.8, g = 0;
      while (widest(titleSize) > capW && g++ < 60) titleSize *= 0.97;
      titleSize = Math.max(titleSize, W * 0.03);
    }

    var inkT = inkOf(titleSize);
    var lineH = Math.max(lineHFor(titleSize) * (opt.lineScale || 1), (inkT.a + inkT.d) * 1.0);
    var refSize = Math.max(refSizeBase, titleSize * ts.refScale);
    var sigSize = refSize * 0.85;
    var hasSig = hasSig0;

    var blockW = widest(titleSize);
    var blockH = lines.length * lineH + refSize * 2.55 + (hasSig ? sigSize * 1.9 : 0);

    var alignRight = rnd() < 0.42;
    if (opt.forceCenter) alignRight = false;
    var rightEdge = clamp(zx1, marginX + blockW, W - marginX);
    var blockRight = Math.min(rightEdge, W - marginX);
    var blockLeft = blockRight - blockW;
    if (blockLeft < marginX) { blockLeft = marginX; blockRight = marginX + blockW; }
    var geom = { alignRight: alignRight, right: blockRight, center: blockLeft + blockW / 2 };

    var vAnchor = between(rnd, 0.08, 0.92);
    var top = zy0 + (zh - blockH) * vAnchor;
    top = clamp(top, H * 0.062, H - blockH - H * 0.062);
    // النص يبقى فوق خط الأفق أو تحته بفاصل ثابت، فيبدو داخل المشهد لا فوقه
    var hzPx = opt.forceCenter ? -1e6 : hz * H;
    if (!manualText) {
      if (top + blockH < hzPx + H * 0.02) {
        top = Math.min(top, hzPx - blockH - H * 0.035);
      } else if (top > hzPx - H * 0.02) {
        top = Math.max(top, hzPx + H * 0.035);
      }
      top = clamp(top, H * 0.062, H - blockH - H * 0.062);
    } else {
      top = clamp(top, H * 0.02, H - blockH - H * 0.02);
    }
    if (opt.onLayout) opt.onLayout({ left: blockLeft, top: top, width: blockW, height: blockH, W: W, H: H, manual: manualText });

    // غسلة الفرشاة خلف العنوان
    var useBrush = rnd() < 0.55 && lines.length === 1 && !pal.dark && !mismatch;
    if (useBrush) {
      var firstW = lineWidth(ctx, lines[0], ts.title, titleSize, ts.track,
        accMap[0] || [], accentScale, lineFam[0]);
      var bx = alignRight ? blockRight - firstW / 2 : geom.center;
      brushWash(ctx, bx, top + lineH * 0.58, firstW * 1.08, titleSize * 1.06, rnd);
      if (!customCol) { pal.text = '#3C2A22'; pal.sub = 'rgba(59,16,14,.92)'; pal.accent = '#8A6A48'; }
    }

    // العنوان
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.direction = 'rtl';
    if (!useBrush) {
      ctx.shadowColor = pal.dark ? 'rgba(0,0,0,.34)' : 'rgba(255,255,255,.45)';
      ctx.shadowBlur = W * 0.030;
      ctx.shadowOffsetY = W * 0.002;
    }
    var _rects = opt.onWords ? [] : null, _gidx = 0;
    for (var li = 0; li < lines.length; li++) {
      var baseline = top + lineH * (li + 0.76);
      drawLine(ctx, lines[li], ts.title, titleSize, ts.track, pal,
        accMap[li] || [], accentScale, geom, baseline, accStyle,
        lineFam[li], lineCol[li], _rects, _gidx);
      _gidx += lines[li].length;
    }
    if (opt.onWords) opt.onWords(_rects);
    ctx.restore();
    // خط تحت الكلمات المميزة
    if (useAccent && accStyle === 'under') {
      for (var ui = 0; ui < accSel.length; ui++) {
        var aL = accSel[ui].l, aI = accSel[ui].i;
        if (!lines[aL] || !lines[aL][aI]) continue;
        ctx.font = px(ts.title, titleSize * accentScale);
        var wAcc = ctx.measureText(lines[aL][aI]).width;
        var yb = top + lineH * (aL + 0.76) + titleSize * 0.14;
        var xRight = (function () {
          var lw = lineWidth(ctx, lines[aL], ts.title, titleSize, ts.track, [aI], accentScale, lineFam[aL]);
          var right = alignRight ? blockRight : geom.center + lw / 2;
          var acc = 0;
          for (var k = 0; k < aI; k++) {
            ctx.font = px(ts.title, titleSize);
            acc += ctx.measureText(lines[aL][k]).width + titleSize * 0.2;
          }
          return right - acc;
        })();
        ctx.save();
        ctx.strokeStyle = pal.accent; ctx.lineWidth = Math.max(1.5, W * 0.0026);
        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.moveTo(xRight, yb);
        ctx.quadraticCurveTo(xRight - wAcc * 0.5, yb + titleSize * 0.10, xRight - wAcc * 1.03, yb - titleSize * 0.015);
        ctx.stroke();
        ctx.restore();
      }
    }

    // فاصل + مرجع + توقيع
    var afterVerse = top + lines.length * lineH + titleSize * 0.06;
    var orn = pick(rnd, ['cross', 'cross', 'rules', 'none']);
    var centerX = geom.center;
    var dividerY = afterVerse + refSize * 0.95;
    if (orn === 'cross') {
      ctx.save();
      ctx.strokeStyle = pal.accent; ctx.globalAlpha = 0.7; ctx.lineWidth = Math.max(1, W * 0.0015);
      var span = Math.min(blockW * 0.46, W * 0.24);
      ctx.beginPath(); ctx.moveTo(centerX - span, dividerY); ctx.lineTo(centerX - refSize * 0.9, dividerY); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(centerX + refSize * 0.9, dividerY); ctx.lineTo(centerX + span, dividerY); ctx.stroke();
      ctx.globalAlpha = 0.95;
      smallCross(ctx, centerX, dividerY, refSize * 0.6, pal.accent);
      ctx.restore();
    } else if (orn === 'rules') {
      ctx.save();
      ctx.strokeStyle = pal.accent; ctx.globalAlpha = 0.55; ctx.lineWidth = Math.max(1, W * 0.0013);
      var sp2 = Math.min(blockW * 0.55, W * 0.3);
      ctx.beginPath(); ctx.moveTo(centerX - sp2, dividerY); ctx.lineTo(centerX + sp2, dividerY); ctx.stroke();
      ctx.restore();
    }

    var refY = afterVerse + refSize * (orn === 'none' ? 1.55 : 2.3);
    var refFam = (opt.refFont && FAMID[opt.refFont]) || bodyFam;
    var refTxt = '(' + opt.ref + ')';
    ctx.save();
    ctx.direction = 'rtl'; ctx.textAlign = 'center';
    ctx.font = px(refFam, refSize);
    ctx.shadowColor = pal.dark ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.65)';
    ctx.shadowBlur = W * 0.014;
    ctx.fillStyle = opt.refColor || pal.sub; ctx.globalAlpha = 0.96;
    ctx.fillText(refTxt, centerX, refY);
    var _refW = ctx.measureText(refTxt).width;
    ctx.restore();

    var _sigW = 0;
    if (hasSig) {
      var sigFam = (opt.sigFont && FAMID[opt.sigFont]) || (latinOk ? bodyFam : FF.cairo400);
      var sigTxt = opt.sig.trim();
      ctx.save();
      ctx.direction = 'ltr'; ctx.textAlign = 'center';
      ctx.font = px(sigFam, sigSize);
      try { ctx.letterSpacing = (sigSize * 0.1).toFixed(2) + 'px'; } catch (e) {}
      ctx.shadowColor = pal.dark ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.7)';
      ctx.shadowBlur = W * 0.014;
      ctx.fillStyle = opt.sigColor || pal.sub; ctx.globalAlpha = 0.9;
      ctx.fillText(sigTxt, centerX, refY + sigSize * 1.85);
      _sigW = ctx.measureText(sigTxt).width;
      ctx.restore();
    }
    // مستطيلات الشاهد والتوقيع: يتلمسوا ويتلوّنوا زي أي كلمة
    if (opt.onWords) {
      if (opt.ref) _rects.push({ i: 'ref', kind: 'ref', t: opt.ref, x: centerX - _refW / 2, y: refY - refSize * 0.95, w: _refW, h: refSize * 1.3 });
      if (hasSig) _rects.push({ i: 'sig', kind: 'sig', t: opt.sig.trim(), x: centerX - _sigW / 2, y: refY + sigSize * 1.85 - sigSize * 0.95, w: _sigW, h: sigSize * 1.3 });
      opt.onWords(_rects);
    }

    if (rnd() < 0.3 && !opt.noFrame) {
      ctx.save();
      ctx.strokeStyle = pal.frame; ctx.lineWidth = Math.max(1, W * 0.0014);
      var ins = W * between(rnd, 0.035, 0.05);
      ctx.strokeRect(ins, ins, W - ins * 2, H - ins * 2);
      ctx.restore();
    }

    grade(ctx, W, H, pal.dark ? false : true);
    if (!opt.noFx) {
      bloom(ctx, W, H, between(rnd, 0.05, 0.10));
      vignette(ctx, W, H, between(rnd, 0.10, 0.18));
      grain(ctx, W, H, 0.03);
    }

    return {
      type: ts.id, zone: zone, dark: pal.dark, align: alignRight ? 'right' : 'center',
      brush: useBrush, ornament: orn, accent: (useAccent ? accSel.length : 0), accStyle: accStyle, dark2: pal.bgDark, size: Math.round(titleSize), lines: lines.length, maxW: Math.round(maxW), blockW: Math.round(blockW), zw: Math.round(zw), mh: Math.round(availH)
    };
  }


  // ---------- طبقات الجو ----------
  // طبقة مساعدة: بنرسم على كانفس صغيرة وبعدين نكبّرها — نفس نعومة البلور بدون filter blur الغالي
  function fxLayer(ctx, W, H, q, mode, fn) {
    var c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(W / q)); c.height = Math.max(2, Math.round(H / q));
    var g = c.getContext('2d');
    g.scale(c.width / W, c.height / H);
    fn(g, q);
    ctx.save(); ctx.globalCompositeOperation = mode;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(c, 0, 0, W, H); ctx.restore();
  }
  function layerRays(ctx, W, H, fr, dark) {
    var ox = between(fr, 0.1, 0.9) * W, oy = -0.06 * H, n = 4 + Math.floor(fr() * 3);
    var base = between(fr, -0.35, 0.35), rays = [];
    for (var i = 0; i < n; i++) {
      var a = base + (i - n / 2) * between(fr, 0.10, 0.17), wd = between(fr, 0.03, 0.08), L = H * 1.25;
      rays.push([ox + Math.sin(a - wd) * L, oy + Math.cos(a - wd) * L, ox + Math.sin(a + wd) * L, oy + Math.cos(a + wd) * L]);
    }
    fxLayer(ctx, W, H, 4, 'screen', function (g) {
      g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < rays.length; i++) {
        var r = rays[i];
        var gr = g.createLinearGradient(ox, oy, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2);
        gr.addColorStop(0, 'rgba(255,240,208,' + (dark ? 0.16 : 0.20) + ')');
        gr.addColorStop(1, 'rgba(255,240,208,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(ox, oy); g.lineTo(r[0], r[1]); g.lineTo(r[2], r[3]); g.closePath(); g.fill();
      }
    });
  }
  function layerDust(ctx, W, H, fr) {
    var s2 = W / 1080, pts = [];
    for (var i = 0; i < 70; i++) pts.push([between(fr, 1, 4.2) * s2, between(fr, 0.15, 0.5), fr() * W, fr() * H]);
    fxLayer(ctx, W, H, 3, 'screen', function (g, q) {
      for (var i = 0; i < pts.length; i++) {
        var r = pts[i][0], a = pts[i][1];
        g.shadowColor = 'rgba(255,244,222,' + a + ')'; g.shadowBlur = r * 4 / q;
        g.fillStyle = 'rgba(255,246,228,' + a + ')';
        g.beginPath(); g.arc(pts[i][2], pts[i][3], r, 0, 6.2832); g.fill();
      }
    });
  }
  function layerMist(ctx, W, H, fr, dark) {
    var c = dark ? '206,214,228' : '244,240,232';
    var g = ctx.createLinearGradient(0, H * 0.66, 0, H);
    g.addColorStop(0, 'rgba(' + c + ',0)'); g.addColorStop(1, 'rgba(' + c + ',' + (dark ? 0.30 : 0.42) + ')');
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
    var els = [];
    for (var i = 0; i < 4; i++) els.push([fr() * W, H * between(fr, 0.72, 0.95), W * between(fr, 0.25, 0.5), H * 0.035, between(fr, 0.08, 0.16)]);
    fxLayer(ctx, W, H, 6, 'source-over', function (gg) {
      for (var i = 0; i < els.length; i++) {
        gg.fillStyle = 'rgba(' + c + ',' + els[i][4] + ')';
        gg.beginPath(); gg.ellipse(els[i][0], els[i][1], els[i][2], els[i][3], 0, 0, 6.2832); gg.fill();
      }
    });
  }
  function layerGlow(ctx, W, H, zone) {
    var cx = (zone[0] + zone[2]) / 2 * W, cy = (zone[1] + zone[3]) / 2 * H;
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.5);
    g.addColorStop(0, 'rgba(255,246,226,.20)'); g.addColorStop(1, 'rgba(255,246,226,0)');
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  // ---------- أطر وزوايا ----------
  function frameCoptic(ctx, W, H, gold) {
    var m = Math.min(W, H), s = m / 1080, i1 = m * 0.03, i2 = m * 0.043;
    ctx.save(); ctx.strokeStyle = gold; ctx.lineCap = 'round';
    ctx.globalAlpha = 0.75; ctx.lineWidth = 1.6 * s; ctx.strokeRect(i1, i1, W - 2 * i1, H - 2 * i1);
    ctx.globalAlpha = 0.6; ctx.lineWidth = 2.4 * s; ctx.setLineDash([0.1, 9 * s]);
    ctx.strokeRect(i2, i2, W - 2 * i2, H - 2 * i2); ctx.setLineDash([]);
    ctx.globalAlpha = 0.95;
    var R = 9 * s;
    [[i1, i1], [W - i1, i1], [i1, H - i1], [W - i1, H - i1], [W / 2, i1], [W / 2, H - i1], [i1, H / 2], [W - i1, H / 2]].forEach(function (p) {
      ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.clearRect && 0; ctx.restore();
      smallCross(ctx, p[0], p[1], R, gold);
    });
    ctx.restore();
  }
  function frameCorners(ctx, W, H, gold) {
    var m = Math.min(W, H), s = m / 1080, inset = m * 0.04, L = m * 0.12;
    ctx.save(); ctx.strokeStyle = gold; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(function (c) {
      ctx.save(); ctx.translate(c[0] + c[2] * inset, c[1] + c[3] * inset); ctx.scale(c[2], c[3]);
      ctx.globalAlpha = 0.85; ctx.lineWidth = 2.6 * s;
      ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(0, 0); ctx.lineTo(0, L); ctx.stroke();
      ctx.globalAlpha = 0.6; ctx.lineWidth = 1.3 * s;
      ctx.beginPath(); ctx.moveTo(L * 0.62, 9 * s); ctx.lineTo(9 * s, 9 * s); ctx.lineTo(9 * s, L * 0.62); ctx.stroke();
      ctx.beginPath(); ctx.arc(22 * s, 22 * s, 7 * s, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 0.95; smallCross(ctx, L + 12 * s, 0, 7 * s, gold); smallCross(ctx, 0, L + 12 * s, 7 * s, gold);
      ctx.restore();
    });
    ctx.restore();
  }
  function framePaper(ctx, W, H, fr) {
    var m = Math.min(W, H), s = m / 1080, b = m * 0.034;
    ctx.save();
    ctx.fillStyle = 'rgba(245,236,216,0.97)';
    ctx.fillRect(0, 0, W, b); ctx.fillRect(0, H - b, W, b); ctx.fillRect(0, 0, b, H); ctx.fillRect(W - b, 0, b, H);
    for (var i = 0; i < 500; i++) {
      var side = Math.floor(fr() * 4), t = fr(), d = fr() * b, x, y;
      if (side === 0) { x = t * W; y = d; } else if (side === 1) { x = t * W; y = H - d; } else if (side === 2) { x = d; y = t * H; } else { x = W - d; y = t * H; }
      ctx.fillStyle = 'rgba(120,88,56,' + between(fr, 0.03, 0.10) + ')';
      ctx.beginPath(); ctx.arc(x, y, between(fr, 0.6, 2.2) * s, 0, 6.2832); ctx.fill();
    }
    ctx.shadowColor = 'rgba(40,24,10,.35)'; ctx.shadowBlur = 8 * s;
    ctx.strokeStyle = 'rgba(112,82,52,.65)'; ctx.lineWidth = 1.5 * s; ctx.strokeRect(b, b, W - 2 * b, H - 2 * b);
    ctx.restore();
  }

  // ---------- الواجهة العامة: أنماط التكوين + الطبقات + الأطر ----------
  function compose(canvas, opt) {
    var W = opt.W, H = opt.H, seed = opt.seed >>> 0;
    var r = mulberry32((seed * 2654435761 + 0x9e3779b9) >>> 0);
    var meta = opt.meta || {};
    var p45 = Math.abs(W / H - 0.8) < 0.03;
    var m2 = p45 ? meta : { fx: meta.fx, fy: meta.fy };
    var rc = r();
    // «رأسي» لا يُختار تلقائيًا: كان يدير المرجع والتوقيع مع النص فيبدوان مائلين على ٤:٥
    var comp = opt.comp || (rc < 0.45 ? 'auto' : rc < 0.72 ? 'center' : 'split');
    if (comp === 'vertical' && !opt.comp) comp = 'split';
    if (comp === 'vertical' && W / H > 1.3) comp = 'split';
    var rf = r();
    var frame = opt.frame || (rf < 0.28 ? 'none' : rf < 0.50 ? 'coptic' : rf < 0.72 ? 'corners' : rf < 0.88 ? 'paper' : 'thin');
    var useRays = r() < 0.45, useDust = r() < 0.55, useMist = r() < 0.5;
    var noFx = opt.noFx === true;
    if (opt.layers === false || noFx) { useRays = useDust = useMist = false; }
    var fr = mulberry32(seed + 99);
    function pre(ctx, w, h, pal, zone) {
      if (comp === 'center' && !noFx) layerGlow(ctx, w, h, zone);
      var bd = pal.bgDark !== undefined ? pal.bgDark : pal.dark;
      if (useMist) layerMist(ctx, w, h, fr, bd);
      if (useRays) layerRays(ctx, w, h, fr, bd);
      if (useDust) layerDust(ctx, w, h, fr);
    }
    var info;
    if (comp === 'vertical') {
      canvas.width = W; canvas.height = H;
      var T = document.createElement('canvas'); T.width = W; T.height = H;
      var tctx = T.getContext('2d');
      if (opt.bg) drawCover(tctx, opt.bg, W, H, m2.fx, m2.fy);
      if (opt.bg2 && opt.two) twoLayer(tctx, opt.bg2, H, W, m2.fx, m2.fy, opt.two, seed);
      var Lc = document.createElement('canvas'); Lc.width = H; Lc.height = W;
      var lctx = Lc.getContext('2d');
      if (opt.bg) { lctx.translate(H, 0); lctx.rotate(Math.PI / 2); lctx.drawImage(T, 0, 0); }
      var C2 = document.createElement('canvas');
      info = composeCore(C2, { W: H, H: W, bg: opt.bg ? Lc : null, meta: {}, seed: seed, verse: opt.verse, ref: opt.ref, sig: opt.sig, noFrame: true, preText: pre, textColor: opt.textColor, fontId: opt.fontId, sizeScale: opt.sizeScale, lineScale: opt.lineScale, accentN: opt.accentN, accentStyle: opt.accentStyle, bg2: null, two: null, dx: opt.dx, dy: opt.dy, wordStyles: opt.wordStyles, onWords: opt.onWords, refFont: opt.refFont, refColor: opt.refColor, sigFont: opt.sigFont, sigColor: opt.sigColor, noFx: noFx });
      var ctxo = canvas.getContext('2d');
      ctxo.save(); ctxo.translate(0, H); ctxo.rotate(-Math.PI / 2); ctxo.drawImage(C2, 0, 0); ctxo.restore();
    } else {
      var o2 = { W: W, H: H, bg: opt.bg, meta: m2, seed: seed, verse: opt.verse, ref: opt.ref, sig: opt.sig,
        noFrame: frame !== 'thin', preText: pre, textColor: opt.textColor, fontId: opt.fontId, sizeScale: opt.sizeScale, lineScale: opt.lineScale, accentN: opt.accentN, accentStyle: opt.accentStyle, bg2: opt.bg2, two: opt.two,
        dx: opt.dx, dy: opt.dy, onLayout: opt.onLayout, wordStyles: opt.wordStyles, onWords: opt.onWords,
        refFont: opt.refFont, refColor: opt.refColor, sigFont: opt.sigFont, sigColor: opt.sigColor, noFx: noFx };
      if (comp === 'center') {
        o2.forceCenter = true;
        // مشاهد فيها ناس: النص الوسط ما يغطّيش الوشوش — بنستخدم منطقة الكتابة الآمنة بتاعة المشهد
        var mz = (meta && meta.zones && meta.zones.length) ? meta.zones[Math.floor(r() * meta.zones.length)] : null;
        var peopleScene = meta && meta.people === true && mz;
        o2.zoneOverride = (meta && meta.theme === 'ornament') ? [0.08, 0.05, 0.92, 0.33] : (peopleScene ? mz : [0.08, 0.30, 0.92, 0.64]);
      }
      if (comp === 'split') o2.split = true;
      info = composeCore(canvas, o2);
    }
    var ctx2 = canvas.getContext('2d');
    var gold = info.dark2 ? 'rgb(226,200,152)' : 'rgb(150,110,60)';
    if (frame === 'coptic') frameCoptic(ctx2, W, H, gold);
    else if (frame === 'corners') frameCorners(ctx2, W, H, gold);
    else if (frame === 'paper') framePaper(ctx2, W, H, fr);
    info.comp = comp; info.frame = frame;
    return info;
  }

  global.AYAT = { compose: compose, mulberry32: mulberry32, pickTheme: pickTheme, stripT: stripT };
})(window);
