/* shared/ui/preferences.js — بيت أبويا · v2 preferences
   تفضيلات العرض المشتركة: الوضع (نهاري/ليلي)، حجم النص، تباعد السطور، وضع القراءة.
   القواعد:
     • كل قيمة بتتحقق قبل ما تتكتب: أي قيمة مش في القائمة بترجع للافتراضي، مش بتتكسر.
     • بنقرا المفاتيح القديمة (لكل تطبيق مفتاحه) مرة واحدة، وبنسجّل الهجرة.
     • اختيار المستخدم المحفوظ ما بيتغلبش أبدًا — لا بالافتراضي ولا بإعداد النظام.
     • النظام (prefers-color-scheme) بيسري على «auto» بس.

   التبنّي:
     var prefs = BAUI.prefs({ app: 'chapter', onChange: function (s, why) { ... } });
     prefs.get()            // { theme:'auto', font:100, spacing:1.9, reading:false }
     prefs.set('theme','dark')
     prefs.reset() */
(function () {
  'use strict';

  var W = window;
  if (W.BAUI && W.BAUI.prefs) return;
  var BAUI = W.BAUI = W.BAUI || {};

  /* القيم المسموحة = نفس خطوات الـCSS (tokens.css وreader.js) */
  var SCHEMA = {
    theme: ['auto', 'light', 'dark'],
    font: [100, 115, 130, 150, 200],
    spacing: [1.9, 2.15],
    reading: [true, false]
  };

  /* المفاتيح القديمة اللي التطبيقات بقت بتحفظ بيها قبل v2 */
  var LEGACY = {
    theme: [
      { key: 'ekhah-theme.v1', parse: function (v) { return v; } },                 /* نص عادي */
      { key: 'ba-theme', parse: function (v) { return v; } },
      { key: 'dfa.settings', parse: function (v) { return v && v.night ? 'dark' : null; } }
    ],
    font: [
      { key: 'dfa.settings', parse: function (v) { return v && typeof v.fs === 'number' ? v.fs : null; } }
    ]
  };

  function readJSON(key) {
    try {
      var raw = localStorage.getItem(key);
      if (raw == null) return null;
      try { return JSON.parse(raw); } catch (e) { return raw; }
    } catch (e) { return null; }
  }

  function nearest(list, v) {
    var best = null, d = Infinity;
    list.forEach(function (x) {
      var n = Math.abs(Number(x) - Number(v));
      if (n < d) { d = n; best = x; }
    });
    return best;
  }

  function valid(key, v) {
    var list = SCHEMA[key];
    if (!list) return undefined;
    if (key === 'font' && typeof v === 'number') return list.indexOf(v) >= 0 ? v : nearest(list, v);
    if (key === 'spacing' && typeof v === 'number') return list.indexOf(v) >= 0 ? v : nearest(list, v);
    if (key === 'reading') return typeof v === 'boolean' ? v : list[0];
    if (key === 'theme') return list.indexOf(v) >= 0 ? v : 'auto';
    return undefined;
  }

  function prefs(cfg) {
    cfg = cfg || {};
    var app = cfg.app || 'ba';
    var KEY = app + '.prefs.v1';
    var MIG = app + '.prefs.migrated';
    var defaults = { theme: 'auto', font: 100, spacing: 1.9, reading: false };
    var listeners = [];

    function stored() {
      var v = readJSON(KEY);
      return (v && typeof v === 'object') ? v : {};
    }

    /* هجرة مرة واحدة: بنقرا المفاتيح القديمة، بنحوّل، وبنكتب النتيجة.
       بعد كده المفتاح القديم ما بيتقراش تاني عشان تعديل المستخدم ما يتلغيش. */
    function migrate() {
      var s = stored();
      var changed = false;
      if (!localStorage.getItem(MIG)) {
        Object.keys(LEGACY).forEach(function (k) {
          if (s[k] != null) return;                 /* المستخدم كتب القيمة الجديدة: تسيبه */
          for (var i = 0; i < LEGACY[k].length; i++) {
            var src = LEGACY[k][i];
            var raw = readJSON(src.key);
            var got = src.parse(raw);
            var val = valid(k, got);
            if (val != null && !(k === 'theme' && val === 'auto' && got == null)) { s[k] = val; changed = true; break; }
          }
        });
        try { localStorage.setItem(MIG, '1'); } catch (e) { }
      }
      if (changed) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
      return s;
    }

    function get() {
      var s = migrate();
      var out = {};
      Object.keys(defaults).forEach(function (k) {
        var v = valid(k, s[k]);
        out[k] = v == null ? defaults[k] : v;
      });
      return out;
    }

    function prefersDark() {
      try { return !!(W.matchMedia && W.matchMedia('(prefers-color-scheme:dark)').matches); } catch (e) { return false; }
    }

    /* تطبيق الوضع على المستند: data-theme + data-pref + meta theme-color */
    function applyTheme(state) {
      var root = document.documentElement;
      var dark = state.theme === 'dark' || (state.theme === 'auto' && prefersDark());
      root.setAttribute('data-theme', dark ? 'dark' : 'light');
      root.setAttribute('data-pref', state.theme);
      root.style.colorScheme = dark ? 'dark' : 'light';
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        var canvas = getComputedStyle(root).getPropertyValue('--c-canvas').trim();
        if (canvas) meta.setAttribute('content', canvas);
      }
      /* التطبيقات اللي بتقرا "day"/"night" (الدفاعيات) — بنسيبها تقرا من نفس المصدر */
      root.setAttribute('data-ba-night', dark ? '1' : '0');
    }

    function apply(state, why) {
      applyTheme(state);
      listeners.forEach(function (fn) { try { fn(state, why || 'apply'); } catch (e) { } });
      try {
        W.dispatchEvent(new CustomEvent('ba:prefs', { detail: { app: app, state: state, why: why || 'apply' } }));
      } catch (e) { }
      if (cfg.onChange) { try { cfg.onChange(state, why || 'apply'); } catch (e) { } }
    }

    function set(key, value, why) {
      var v = valid(key, value);
      if (v == null) return get();                 /* قيمة مرفوضة: ما بنكتبش حاجة */
      var s = stored();
      s[key] = v;
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { }
      var state = get();
      apply(state, why || key);
      return state;
    }

    function reset() {
      try { localStorage.removeItem(KEY); localStorage.removeItem(MIG); } catch (e) { }
      var state = get();
      apply(state, 'reset');
      return state;
    }

    /* متابعة النظام: بتغيّر الوضع بس لما الاختيار «auto» */
    var mq = null;
    function onSystem() {
      var s = get();
      if (s.theme === 'auto') apply(s, 'system');
    }
    try {
      mq = W.matchMedia && W.matchMedia('(prefers-color-scheme:dark)');
      if (mq && mq.addEventListener) mq.addEventListener('change', onSystem);
      else if (mq && mq.addListener) mq.addListener(onSystem);
    } catch (e) { }

    var state = get();
    if (cfg.applyOnInit !== false) applyTheme(state);

    return {
      get: get,
      set: set,
      reset: reset,
      apply: function () { apply(get(), 'manual'); },
      subscribe: function (fn) {
        listeners.push(fn);
        return function () { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
      },
      destroy: function () {
        try {
          if (mq && mq.removeEventListener) mq.removeEventListener('change', onSystem);
          else if (mq && mq.removeListener) mq.removeListener(onSystem);
        } catch (e) { }
        listeners = [];
      }
    };
  }

  prefs.SCHEMA = SCHEMA;
  prefs.valid = valid;
  BAUI.prefs = prefs;
})();
