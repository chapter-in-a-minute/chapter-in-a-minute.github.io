/* shared/ui/shell.js — بيت أبويا · v2 shell behaviours
   القشرة المشتركة: إعلان الحالة للقارئ الصوتي، حالة الانتظار، دورة حياة النافذة/الشيت
   (فوكس، حبس التاب، inert، Escape، رجوع الفوكس)، ومنع الضغط المزدوج.
   بيشتغل على أي جذر فيه data-ui="v2" — والأب اللي مالوش data-ui="v2" بيتساب زي ما هو.

   طريقة التبنّي (اختيار واحد من الاتنين):
     1) <script src="/shared/ui/shell.js" defer></script> وبعدها BAUI.shell.mount(document.querySelector('[data-ui="v2"]'))
     2) أي عنصر عليه data-ui-dialog-open="dialogId" / data-ui-dialog-close بيتظبّط لوحده من mount.

   كل شيء هنا كائن واحد: BAUI.shell — يُستدعى مرة واحدة لكل شاشة، وdispose() بتفصل المستمعين. */
(function () {
  'use strict';

  var W = window;
  if (W.BAUI && W.BAUI.shell) return;
  var BAUI = W.BAUI = W.BAUI || {};

  var LIVE_ID = 'ba-live-polite';
  var ASSERTIVE_ID = 'ba-live-assertive';
  var TOAST_MS = 3000;      /* الملاحظات غير الحرجة: ٣ ثوانٍ (البريف) */
  var SLOW_MS = 300;        /* قبل ٣٠٠ مللي: مفيش أي هيكل تحميل */
  var DELAY_MS = 8000;      /* بعد ٨ ثوانٍ: اعترف بالبطء وقدّم إعادة المحاولة أو الرجوع */

  var mounted = null;
  var listeners = [];
  var live = { polite: null, assertive: null };
  var toastTimer = 0;

  function on(target, type, fn, opts) {
    target.addEventListener(type, fn, opts);
    listeners.push([target, type, fn, opts]);
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- ١) الإعلان للقارئ الصوتي ---------- */
  function region(politeness) {
    var key = politeness === 'assertive' ? 'assertive' : 'polite';
    if (live[key] && live[key].isConnected) return live[key];
    var id = key === 'assertive' ? ASSERTIVE_ID : LIVE_ID;
    var node = document.getElementById(id);
    if (!node) {
      node = el('div', { id: id, class: 'ui-sr-only', role: 'status', 'aria-live': key, 'aria-atomic': 'true' });
      document.body.appendChild(node);
    }
    live[key] = node;
    return node;
  }

  /* النص بيتكتب في نفس العنصر عشان بعض القوارئ ما بتعلنش التغيير لو العنصر اتغيّر.
     بنفرّغه الأول وبنكتب بعد فريم لو النص متكرر (مثال: «تم الحفظ» مرتين ورا بعض). */
  function announce(text, opts) {
    opts = opts || {};
    var node = region(opts.priority);
    var msg = String(text == null ? '' : text);
    if (!msg) return;
    if (node.textContent === msg) {
      node.textContent = '';
      setTimeout(function () { node.textContent = msg; }, 40);
    } else {
      node.textContent = msg;
    }
    if (opts.toast !== false) showToast(msg, opts);
  }

  /* الملاحظة المرئية: شريط صغير فوق منطقة آمنة، مش بيغطّي تذييل القارئ (البريف). */
  function showToast(text, opts) {
    if (document.body.querySelector('[data-ba-toast]')) clearToast();
    var wrap = el('div', { class: 'ui-live', 'data-ba-toast': '', 'aria-hidden': 'true' });
    var box = el('div', { class: 'ui-toast' }, text);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(clearToast, opts && opts.ms ? opts.ms : TOAST_MS);
  }

  function clearToast() {
    var n = document.body.querySelector('[data-ba-toast]');
    if (n && n.parentNode) n.parentNode.removeChild(n);
  }

  /* ---------- ٢) الانتظار والخطأ ---------- */
  /* busy: الزر بيفضل بنصه، بيتعلن مشغول، ومحدش يقدر يبعته مرتين. */
  function busy(node, on_) {
    if (!node) return;
    if (on_) {
      node.setAttribute('aria-busy', 'true');
      if ('disabled' in node) {
        if (!node.hasAttribute('data-ba-was-disabled')) node.setAttribute('data-ba-was-disabled', node.disabled ? '1' : '0');
        node.disabled = true;
      }
    } else {
      node.removeAttribute('aria-busy');
      if ('disabled' in node && node.hasAttribute('data-ba-was-disabled')) {
        node.disabled = node.getAttribute('data-ba-was-disabled') === '1';
        node.removeAttribute('data-ba-was-disabled');
      }
    }
  }

  /* loading: هندسة ثابتة، مفيش وميض تحت ٣٠٠ مللي، وبعد ٨ ثوانٍ اعتراف + إعادة محاولة.
     بيرجّع كنترولر: {done(), fail(msg, {retry}), dispose()}. */
  function loading(host, opts) {
    opts = opts || {};
    var holder = el('div', { class: 'ui-skel', role: 'status', 'aria-busy': 'true', 'data-ba-loading': '' });
    var head = el('p', { class: 'ui-row-title' }, opts.label || 'جارٍ التحميل…');
    holder.appendChild(head);
    for (var i = 0; i < 3; i++) holder.appendChild(el('div', { class: 'ui-skel-line' }));
    holder.hidden = true;
    host.appendChild(holder);

    var slow = setTimeout(function () { holder.hidden = false; }, opts.delay == null ? SLOW_MS : opts.delay);
    var slowNote = setTimeout(function () {
      if (!holder.isConnected) return;
      var note = el('div', { class: 'ui-note' });
      note.appendChild(el('span', null, opts.slowText || 'التحميل بياخد وقت أطول من المعتاد.'));
      if (opts.onRetry) {
        var b = el('button', { class: 'ui-btn ui-btn--text', type: 'button' }, opts.retryLabel || 'حاول تاني');
        b.addEventListener('click', function () { clear(); opts.onRetry(); });
        note.appendChild(b);
      }
      if (opts.onReturn) {
        var r = el('button', { class: 'ui-btn ui-btn--text', type: 'button' }, opts.returnLabel || 'رجوع');
        r.addEventListener('click', function () { clear(); opts.onReturn(); });
        note.appendChild(r);
      }
      holder.appendChild(note);
      announce(opts.slowText || 'التحميل بياخد وقت أطول من المعتاد.', { toast: false });
    }, opts.timeout == null ? DELAY_MS : opts.timeout);

    function clear() {
      clearTimeout(slow); clearTimeout(slowNote);
      if (holder.parentNode) holder.parentNode.removeChild(holder);
    }
    return {
      node: holder,
      done: clear,
      fail: function (message, cfg) {
        clear();
        var box = el('div', { class: 'ui-note ui-note--error', role: 'alert' });
        box.appendChild(el('span', { class: 'ui-note-title' }, 'ماحصلش'));
        box.appendChild(el('span', null, String(message || 'تعذّر إكمال الطلب.')));
        if (cfg && cfg.retry) {
          var b = el('button', { class: 'ui-btn ui-btn--outline', type: 'button' }, (cfg && cfg.retryLabel) || 'حاول تاني');
          b.addEventListener('click', function () { if (box.parentNode) box.parentNode.removeChild(box); cfg.retry(); });
          box.appendChild(b);
        }
        host.appendChild(box);
        announce(String(message || 'تعذّر إكمال الطلب.'), { priority: 'assertive', toast: false });
        return box;
      },
      dispose: clear
    };
  }

  /* ---------- ٣) النافذة/الشيت ---------- */
  /* عقد البريف: إغلاق مرئي، فواصل آمنة، جسم بيتزحلق، عنوان ثابت، تسمية،
     الفوكس على الإغلاق عند الفتح، التاب جوّه، الخلفية inert، Escape، ورجوع الفوكس للمشغّل. */
  function dialog(dlg, cfg) {
    if (!dlg) return null;
    cfg = cfg || {};
    var opener = null;
    var lastFocus = null;

    function focusables() {
      return [].slice.call(dlg.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
        .filter(function (n) { return n.offsetWidth > 1 || n.offsetHeight > 1; });
    }

    function inertBackground(on_) {
      var kids = [].slice.call(document.body.children);
      kids.forEach(function (n) {
        if (n === dlg || n.contains(dlg)) return;
        if (n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
        if (on_) {
          if (!n.hasAttribute('data-ba-inert')) {
            n.setAttribute('data-ba-inert', n.hasAttribute('inert') ? '1' : '0');
            n.setAttribute('inert', '');
            n.setAttribute('aria-hidden', 'true');
          }
        } else if (n.hasAttribute('data-ba-inert')) {
          if (n.getAttribute('data-ba-inert') !== '1') n.removeAttribute('inert');
          n.removeAttribute('aria-hidden');
          n.removeAttribute('data-ba-inert');
        }
      });
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    function open(trigger) {
      if (dlg.open || dlg.getAttribute('data-ba-open') === '1') return;
      opener = trigger || document.activeElement;
      lastFocus = opener;
      dlg.setAttribute('data-ba-open', '1');
      if (typeof dlg.showModal === 'function' && dlg.tagName === 'DIALOG') { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
      else dlg.setAttribute('open', '');
      inertBackground(true);
      on(document, 'keydown', onKey, true);
      var closeBtn = dlg.querySelector('[data-ui-dialog-close], .ui-sheet-close') || focusables()[0];
      if (closeBtn) setTimeout(function () { try { closeBtn.focus(); } catch (e) { } }, 0);
      announce(dlg.getAttribute('aria-label') || (dlg.querySelector('.ui-sheet-title') || {}).textContent || '', { toast: false });
      if (cfg.onOpen) cfg.onOpen(dlg);
    }

    function close() {
      if (dlg.getAttribute('data-ba-open') !== '1') return;
      dlg.setAttribute('data-ba-open', '0');
      dlg.setAttribute('data-closing', 'true');
      var done = function () {
        dlg.removeAttribute('data-closing');
        if (typeof dlg.close === 'function' && dlg.tagName === 'DIALOG') { try { dlg.close(); } catch (e) { } }
        dlg.removeAttribute('open');
        inertBackground(false);
        detachKeys();
        if (lastFocus && lastFocus.isConnected && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { } }
        try { dlg.dispatchEvent(new CustomEvent('ba:closed', { bubbles: true })); } catch (e) { }
        if (cfg.onClose) cfg.onClose(dlg);
      };
      var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) done(); else setTimeout(done, 160); /* --t-sheet-out */
    }

    function detachKeys() {
      document.removeEventListener('keydown', onKey, true);
      for (var i = listeners.length - 1; i >= 0; i--) {
        if (listeners[i][0] === document && listeners[i][1] === 'keydown') listeners.splice(i, 1);
      }
    }

    return { open: open, close: close, isOpen: function () { return dlg.getAttribute('data-ba-open') === '1'; } };
  }

  /* ---------- ٤) التركيب على الجذر ---------- */
  function mount(root) {
    root = root || document.querySelector('[data-ui="v2"]') || document.documentElement;
    if (mounted && mounted.root === root) return mounted.api;
    if (mounted) dispose();

    var dialogs = {};

    /* أي زر عليه data-ui-dialog-open="id" بيفتح، وأي عنصر عليه data-ui-dialog-close بيفلّق. */
    function wireDialogs() {
      [].slice.call(root.querySelectorAll('[data-ui-dialog-open]')).forEach(function (btn) {
        if (btn.getAttribute('data-ba-wired') === '1') return;
        btn.setAttribute('data-ba-wired', '1');
        var id = btn.getAttribute('data-ui-dialog-open');
        var dlg = document.getElementById(id);
        if (!dlg) return;
        if (!dialogs[id]) dialogs[id] = dialog(dlg, {});
        btn.setAttribute('aria-haspopup', 'dialog');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-controls', id);
        var api = dialogs[id];
        on(btn, 'click', function () { api.open(btn); btn.setAttribute('aria-expanded', 'true'); });
        on(dlg, 'ba:closed', function () { btn.setAttribute('aria-expanded', 'false'); });
      });
      [].slice.call(root.querySelectorAll('[data-ui-dialog-close]')).forEach(function (btn) {
        if (btn.getAttribute('data-ba-wired') === '1') return;
        btn.setAttribute('data-ba-wired', '1');
        var dlg = btn.closest('dialog, .ui-dialog');
        if (!dlg || !dlg.id || !dialogs[dlg.id]) return;
        on(btn, 'click', function () { dialogs[dlg.id].close(); });
      });
    }

    /* «الصفحة الحالية» في التنقل: aria-current على الرابط المطابق للمسار الحالي. */
    function markCurrent() {
      var path = location.pathname.replace(/\/index\.html$/, '/');
      [].slice.call(root.querySelectorAll('a[href]')).forEach(function (a) {
        var href = a.getAttribute('href');
        if (!href || href.charAt(0) === '#' || a.hasAttribute('aria-current')) return;
        var u;
        try { u = new URL(href, location.origin); } catch (e) { return; }
        if (u.origin !== location.origin) return;
        if (u.pathname.replace(/\/index\.html$/, '/') === path) a.setAttribute('aria-current', 'page');
      });
    }

    /* التنقل: بنلغي أي عمل قديم لسه شغال لما المسار يتغيّر. */
    var navListeners = [];
    function onNavigate(fn) {
      var run = function () { fn(); };
      on(W, 'hashchange', run); on(W, 'popstate', run);
      navListeners.push(fn);
      return function () { W.removeEventListener('hashchange', run); W.removeEventListener('popstate', run); };
    }

    wireDialogs();
    markCurrent();

    var api = {
      root: root,
      announce: announce,
      busy: busy,
      loading: loading,
      dialog: function (sel) {
        var dlg = typeof sel === 'string' ? document.querySelector(sel) : sel;
        if (!dlg) return null;
        var id = dlg.id || (dlg.id = 'ba-dlg-' + Math.random().toString(36).slice(2, 8));
        if (!dialogs[id]) dialogs[id] = dialog(dlg, {});
        return dialogs[id];
      },
      onNavigate: onNavigate,
      refresh: function () { wireDialogs(); markCurrent(); },
      dispose: dispose
    };

    mounted = { root: root, api: api };
    return api;
  }

  function dispose() {
    listeners.forEach(function (l) { try { l[0].removeEventListener(l[1], l[2], l[3]); } catch (e) { } });
    listeners = [];
    [].slice.call(document.querySelectorAll('[data-ba-wired]')).forEach(function (n) { n.removeAttribute('data-ba-wired'); });
    clearToast();
    mounted = null;
  }

  BAUI.shell = {
    mount: mount,
    dispose: dispose,
    announce: announce,
    busy: busy,
    loading: loading,
    dialog: dialog
  };
})();
