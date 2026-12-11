// Pestañas de sección (perfil y detalle de proyecto): llevan a cada sección y marcan la que se está leyendo.
(function () {
  // ---------- Pestañas del perfil: llevan a cada sección y marcan la que se está leyendo ----------
  var scroller = document.getElementById('pantalla');
  if (!scroller) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-ptab]');
    if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault(); // sin cambiar la dirección: #perfil sigue siendo la pantalla
    var target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    mark(a);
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
      if (!nav.offsetParent) return; // pestañas de otro idioma o de otra pantalla
      var links = nav.querySelectorAll('[data-ptab]'), line = nav.getBoundingClientRect().bottom + 24, cur = links[0];
      links.forEach(function (l) {
        var sec = document.getElementById(l.getAttribute('href').slice(1));
        if (sec && sec.getBoundingClientRect().top <= line) cur = l;
      });
      // Al final del recorrido, la última sección queda marcada aunque no llegue arriba.
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4) cur = links[links.length - 1];
      mark(cur);
    });
  }
  scroller.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
  new MutationObserver(function () { requestAnimationFrame(sync); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-view', 'data-lang'] });
})();
