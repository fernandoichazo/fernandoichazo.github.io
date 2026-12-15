(function () {
  var scroller = document.getElementById('pantalla');
  if (!scroller) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Tras un clic, la pestaña elegida queda fija mientras dura el desplazamiento suave:
  // las últimas secciones no alcanzan la línea superior (o el fondo marca la última),
  // así que recalcular durante ese scroll devolvía la selección a otra pestaña.
  var lock = null, lockTimer = 0;
  function hold() {
    clearTimeout(lockTimer);
    lockTimer = setTimeout(function () { lock = null; }, 180);
  }
  function release() { lock = null; clearTimeout(lockTimer); }
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (type) {
    scroller.addEventListener(type, function (ev) { if (!ev.target.closest || !ev.target.closest('[data-ptab]')) release(); }, { passive: true });
  });
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-ptab]');
    if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault();
    var target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    mark(a);
    lock = a; hold();
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    var h = target.querySelector('h3') || target;
    h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
  });
  function mark(link) {
    link.closest('.ptabs').querySelectorAll('[data-ptab]').forEach(function (l) {
      if (l === link) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
  }
  var raf = 0;
  function sync() {
    raf = 0;
    document.querySelectorAll('.ptabs').forEach(function (nav) {
      if (!nav.offsetParent) return;
      var links = nav.querySelectorAll('[data-ptab]'), line = nav.getBoundingClientRect().bottom + 24, cur = links[0];
      links.forEach(function (l) {
        var sec = document.getElementById(l.getAttribute('href').slice(1));
        if (sec && sec.getBoundingClientRect().top <= line) cur = l;
      });
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) cur = links[links.length - 1];
      mark(cur);
    });
  }
  scroller.addEventListener('scroll', function () {
    if (lock) { hold(); return; }
    if (!raf) raf = requestAnimationFrame(sync);
  }, { passive: true });
  new MutationObserver(function () { release(); requestAnimationFrame(sync); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-view', 'data-lang'] });
})();
