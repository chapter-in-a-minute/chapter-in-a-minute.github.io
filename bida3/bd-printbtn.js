/* ═══ ٢٩ ديسمبر ٢٠٢٦ — زر «طباعة» وشرائح المقاس في شاشة الموضوع ═══
   نفس زر «عظات المناسبات» و«عظات يومية»: حبّة ذهبية ٢px، نصف قطر ٩٩٩px،
   أيقونة طابعة + كلمة «طباعة»، وشرائح A6 · A5 · A4 · Letter تحته.
   مفيش أي تغيير في المحتوى: الزر بيتحط جانب العنوان (.bd-title) اللي موجود أصلًا. */
(function () {
  'use strict';
  var KEY = 'bida3-print-paper', OK = ['A6', 'A5', 'A4', 'Letter'];
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 9V3.8h11V9"/><path d="M6.5 17.5H4.2A1.7 1.7 0 0 1 2.5 15.8v-4.6A1.7 1.7 0 0 1 4.2 9.5h15.6a1.7 1.7 0 0 1 1.7 1.7v4.6a1.7 1.7 0 0 1-1.7 1.7h-2.3"/><path d="M6.5 14h11v6.2h-11z"/></svg>';

  function paper() {
    var v = '';
    try { v = localStorage.getItem(KEY) || ''; } catch (e) { }
    return OK.indexOf(v) >= 0 ? v : 'A4';
  }
  function itemId() {
    var bd = document.getElementById('bd');
    if (bd && bd.dataset && bd.dataset.id) return bd.dataset.id;
    var m = String(location.hash || '').match(/#\/h\/([^\/?]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }
  function href(id, p) {
    return 'print.html?id=' + encodeURIComponent(id) + '&p=' + encodeURIComponent(p);
  }

  function build() {
    var view = document.getElementById('view');
    if (!view) return;
    var title = view.querySelector('.bd-title');
    if (!title || title.closest('.bd-shead')) return;
    var id = itemId();
    if (!id) return;

    var row = document.createElement('div');
    row.className = 'bd-shead';
    title.parentNode.insertBefore(row, title);
    row.appendChild(title);

    var a = document.createElement('a');
    a.className = 'bd-prbtn';
    a.setAttribute('aria-label', 'طباعة الموضوع');
    a.target = '_blank';
    a.rel = 'noopener';
    a.href = href(id, paper());
    a.innerHTML = ICON + '<span>طباعة</span>';
    row.appendChild(a);

    var chips = document.createElement('div');
    chips.className = 'bd-print';
    chips.setAttribute('role', 'group');
    chips.setAttribute('aria-label', 'مقاس الورق');
    OK.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'psz' + (p === paper() ? ' on' : '');
      b.setAttribute('data-psz', p);
      b.setAttribute('aria-pressed', p === paper() ? 'true' : 'false');
      b.textContent = p;
      b.addEventListener('click', function () {
        try { localStorage.setItem(KEY, p); } catch (e) { }
        a.href = href(itemId(), p);
        [].forEach.call(chips.querySelectorAll('.psz'), function (x) {
          var on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
      chips.appendChild(b);
    });
    row.parentNode.insertBefore(chips, row.nextSibling);
  }

  function tick() { try { build(); } catch (e) { } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  else tick();
  try { new MutationObserver(tick).observe(document.body, { childList: true, subtree: true }); } catch (e) { }
  window.addEventListener('hashchange', function () { setTimeout(tick, 30); });
})();
