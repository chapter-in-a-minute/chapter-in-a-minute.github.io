/* ===== الجزء الرابع — v8: شرائح التنقّل تفتح الأقسام تحتها في نفس الصفحة ===== */
(function () {
  'use strict';
  var PANEL = 'p4x';

  function closeAll(scope) {
    var root = scope || document;
    var open = root.querySelectorAll('.' + PANEL);
    for (var i = 0; i < open.length; i++) { open[i].parentNode.removeChild(open[i]); }
    var on = root.querySelectorAll('.pcard.on,[aria-expanded="true"]');
    for (var j = 0; j < on.length; j++) { on[j].classList.remove('on'); on[j].removeAttribute('aria-expanded'); }
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function partOf(id) {
    var B = window.BOOK;
    if (!B || !B.parts) return null;
    for (var i = 0; i < B.parts.length; i++) { if (B.parts[i].id === id) return B.parts[i]; }
    return null;
  }

  function build(part) {
    var box = document.createElement('div');
    box.className = PANEL;
    box.setAttribute('role', 'region');
    var h = document.createElement('span');
    h.className = 'p4x-h';
    h.textContent = 'أقسام «' + part.title + '» · ' + part.sections.length;
    box.appendChild(h);
    part.sections.forEach(function (s, i) {
      var a = document.createElement('a');
      a.href = '#/p/' + part.id + '/s/' + s.id;
      a.innerHTML = '<span class="p4x-n">' + (i + 1) + '</span><span>' + esc(s.title) + '</span>';
      box.appendChild(a);
    });
    return box;
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var card = t.closest('.pcard');
    if (!card) return;
    var list = card.closest('.plist');
    if (!list) return;
    var m = /#\/p\/([^\/?#]+)/.exec(card.getAttribute('href') || ''); if (!m) return;
    var part = partOf(m[1]); if (!part || !part.sections || !part.sections.length) return;

    e.preventDefault();
    e.stopPropagation();

    var wasOpen = card.getAttribute('aria-expanded') === 'true';
    closeAll(document);
    if (wasOpen) return;

    card.classList.add('on');
    card.setAttribute('aria-expanded', 'true');
    var box = build(part);
    if (list.parentNode) list.parentNode.insertBefore(box, list.nextSibling);
    try {
      var top = box.getBoundingClientRect().top + window.pageYOffset - 70;
      window.scrollTo({ top: top, behavior: 'smooth' });
    } catch (err) { }
  }, true);

  window.addEventListener('hashchange', function () { closeAll(document); });
})();
