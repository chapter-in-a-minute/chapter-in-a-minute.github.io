/* polish pass: reading progress + table-of-contents highlight. Reads the DOM only. */
(function () {
  var bar = document.createElement('div');
  bar.id = 'px-prog';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var links = [];
  function spy() {
    var toc = document.querySelector('.toc');
    links = toc ? [].slice.call(toc.querySelectorAll('a')) : [];
  }
  function tick() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ')';
    if (!links.length) spy();
    if (!links.length) return;
    var cur = null;
    for (var i = 0; i < links.length; i++) {
      var id = (links[i].getAttribute('href') || '').replace('#', '');
      var el = id && document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= 120) cur = links[i];
    }
    for (var j = 0; j < links.length; j++) links[j].classList.toggle('cur', links[j] === cur);
  }
  var q = false;
  addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(function () { q = false; tick(); }); } }, { passive: true });
  addEventListener('resize', tick, { passive: true });
  setInterval(tick, 1200);
  tick();
})();
