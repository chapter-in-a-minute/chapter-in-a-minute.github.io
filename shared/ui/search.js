/* shared/ui/search.js — بيت أبويا · v2 search field
   حقل البحث المشترك: تسمية مستقلة عن الـplaceholder، رمز بحث في الأول، زر واحد
   «مسح البحث»، إخفاء زر المتصفح المكرر لما المسح المخصص شغّال، ورجوع الفوكس بعد المسح.

   التطبيع للبحث فقط — النص المعروض ما بيتغيّرش.
   الترقيم: نتيجة قديمة ما بتكتبش فوق نتيجة أحدث (طلب واحد سارٍ في المرة).

   التبنّي:
     var ctl = BAUI.search({
       input: '#q',                       // أو عنصر
       clear: '[data-ui-search-clear]',   // اختياري — بيتولّد لو مش موجود
       status: '[data-ui-search-status]', // اختياري — بيتولّد لو مش موجود
       label: 'ابحث باسم السفر أو الإصحاح',
       minChars: 2,
       search: function (q, signal) { return fetch('/search-index.json', {signal: signal}).then(...); },
       render: function (results, q, host) { ... }   // بيرسم النتائج بنفسه
     });
     ctl.setQuery('يوحنا'); ctl.clear(); ctl.destroy(); */
(function () {
  'use strict';

  var W = window;
  if (W.BAUI && W.BAUI.search) return;
  var BAUI = W.BAUI = W.BAUI || {};

  /* ---------- التطبيع (نفس قواعد refsearch.js، مستقلة هنا) ---------- */
  function normalize(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0640]/g, '')                                  /* تطويل */
      .replace(/[\u064B-\u0652\u0670]/g, '')                      /* تشكيل */
      .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673]/g, '\u0627')
      .replace(/[\u0649\u06CC]/g, '\u064A')
      .replace(/[\u0629]/g, '\u0647')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/[\u200e\u200f\u061c]/g, '')
      .replace(/[\u060C\u061B]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }

  function pick(sel, root) {
    if (!sel) return null;
    if (typeof sel !== 'string') return sel;
    return (root || document).querySelector(sel);
  }

  function search(cfg) {
    cfg = cfg || {};
    var root = cfg.root || document;
    var input = pick(cfg.input, root);
    if (!input) throw new Error('BAUI.search: input is required');

    var box = input.closest('.ui-search') || input.parentElement;
    var clearBtn = pick(cfg.clear, root);
    var statusEl = pick(cfg.status, root);

    /* تسمية مستقلة عن الـplaceholder: لو مفيش aria-label ولا <label> بنكتب واحدة. */
    var hasLabel = input.getAttribute('aria-label') ||
      input.getAttribute('aria-labelledby') ||
      (input.labels && input.labels.length);
    if (!hasLabel) input.setAttribute('aria-label', cfg.label || 'بحث');

    if (box) {
      box.classList.add('ui-search');
      /* رمز البحث في الأول: لو مش موجود بيتولّد، ومخفي عن قارئ الشاشة. */
      if (!box.querySelector('.ui-search-icon')) {
        var icon = document.createElement('span');
        icon.className = 'ui-search-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.innerHTML = '<svg class="ui-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg>';
        box.insertBefore(icon, input);
      }
    }

    /* زر مسح واحد فقط: بنخفي زر المتصفح من الـCSS وبنستخدم زرنا. */
    if (!clearBtn) {
      clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'ui-search-clear';
      clearBtn.setAttribute('data-ui-search-clear', '');
      clearBtn.textContent = 'مسح البحث';
      clearBtn.hidden = true;
      (box || input.parentElement).appendChild(clearBtn);
    }
    clearBtn.setAttribute('aria-label', 'مسح البحث');

    if (!statusEl) {
      statusEl = document.createElement('p');
      statusEl.className = 'ui-meta';
      statusEl.setAttribute('data-ui-search-status', '');
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');
      (box && box.parentElement ? box.parentElement : root).appendChild(statusEl);
    }

    var seq = 0;
    var aborter = null;
    var timer = 0;
    var minChars = cfg.minChars == null ? 2 : cfg.minChars;
    var debounce = cfg.debounce == null ? 180 : cfg.debounce;
    var host = pick(cfg.host, root) || statusEl.parentElement;

    function setStatus(text) {
      if (statusEl.textContent !== text) statusEl.textContent = text;
    }

    function showClear(on_) { clearBtn.hidden = !on_; }

    function cancel() {
      seq += 1;
      if (aborter) { try { aborter.abort(); } catch (e) { } aborter = null; }
    }

    function run(q) {
      var my = ++seq;
      if (aborter) { try { aborter.abort(); } catch (e) { } }
      aborter = (typeof AbortController === 'function') ? new AbortController() : null;
      var signal = aborter ? aborter.signal : undefined;

      if (typeof cfg.search !== 'function') { setStatus(''); return; }

      setStatus(cfg.searchingText || 'جارٍ البحث…');
      var out;
      try { out = cfg.search(q, signal); } catch (e) { out = Promise.reject(e); }
      Promise.resolve(out).then(function (results) {
        if (my !== seq) return;                    /* نتيجة قديمة: تتلغى بصمت */
        var n = results && results.length || 0;
        if (n === 0) setStatus(cfg.emptyText || 'مفيش نتائج بالكلمة دي.');
        else if (n === 1) setStatus(cfg.oneText || 'نتيجة واحدة');
        else setStatus(ar(n) + ' نتائج');
        if (cfg.render) cfg.render(results || [], q, host);
      }).catch(function (err) {
        if (my !== seq) return;
        if (err && err.name === 'AbortError') return;
        setStatus(cfg.errorText || 'تعذّر البحث. حاول تاني.');
        if (cfg.onError) cfg.onError(err);
      });
    }

    function query() {
      var raw = input.value || '';
      var q = normalize(raw);
      showClear(raw.length > 0);
      clearTimeout(timer);
      if (!q || q.length < minChars) {
        cancel();
        setStatus('');
        if (cfg.render) cfg.render([], '', host);
        return;
      }
      timer = setTimeout(function () { run(q); }, debounce);
    }

    function clear(focus) {
      input.value = '';
      showClear(false);
      cancel();
      setStatus('');
      if (cfg.render) cfg.render([], '', host);
      if (focus !== false) input.focus();           /* رجوع الفوكس بعد المسح */
    }

    function onInput() { query(); }
    function onKey(e) {
      if (e.key === 'Escape' && input.value) { e.preventDefault(); clear(true); }
    }
    function onClearClick(e) { e.preventDefault(); clear(true); }

    input.addEventListener('input', onInput);
    input.addEventListener('keydown', onKey);
    clearBtn.addEventListener('click', onClearClick);
    /* رمز البحث في الأول قبل الحقل في RTL — الـCSS بيتعامل مع الاتجاه، هنا التسمية فقط. */
    if (input.type === 'search') input.setAttribute('autocomplete', 'off');

    showClear((input.value || '').length > 0);

    return {
      input: input,
      clear: clear,
      setQuery: function (v) { input.value = v; query(); },
      refresh: query,
      destroy: function () {
        cancel();
        clearTimeout(timer);
        input.removeEventListener('input', onInput);
        input.removeEventListener('keydown', onKey);
        clearBtn.removeEventListener('click', onClearClick);
      }
    };
  }

  BAUI.search = search;
  BAUI.normalizeArabic = normalize;
})();
