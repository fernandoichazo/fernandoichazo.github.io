// Proyectos: listado y detalle en la misma pantalla (calco del script de la vista proyectos.html).
// La dirección decide qué se ve: /es/proyectos (listado) o /es/proyectos/<id> (detalle); en inglés,
// /en/projects. Abrir una ficha cambia la dirección sin recargar; cada dirección también es una
// página estática que abre directo en ese proyecto (data-project en <html>).
(function () {
  var root = document.documentElement;
  var CFG = JSON.parse(document.getElementById('fic-config').textContent);
  var IDS = CFG.proyectosIds;
  var BASE = CFG.proyectos;
  var TITLE = CFG.proyectosTitulo;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scroller = document.getElementById('pantalla');
  var listScroll = 0, lastOpened = null;

  function lang() { return root.dataset.lang === 'en' ? 'en' : 'es'; }
  function page() { return document.querySelector('.page[data-l="' + lang() + '"]'); }
  function beep(f, d) { if (window.__ficBeep) window.__ficBeep(f, d); }
  function current() { return root.dataset.project ? page().querySelector('.pd[data-project="' + root.dataset.project + '"]') : null; }

  // Texto de la barra: el apartado y, en el detalle, el proyecto abierto.
  window.__ficHere = function () {
    var sec = current();
    var name = sec ? sec.querySelector('.pd-title').textContent.trim() : '';
    return TITLE[lang()] + (name ? ' › ' + name : '');
  };

  function parse() {
    var path = location.pathname.replace(/\/+$/, '');
    for (var l in BASE) {
      if (path === BASE[l]) return { lang: l, id: null };
      if (path.indexOf(BASE[l] + '/') === 0) {
        var id = path.slice(BASE[l].length + 1);
        return { lang: l, id: IDS.indexOf(id) >= 0 ? id : null };
      }
    }
    return { lang: null, id: null };
  }

  function openTube() {
    if (reduced || !scroller.animate) return;
    scroller.animate([
      { transform: 'scale(1, 0.01)', filter: 'brightness(3)', opacity: 0.6 },
      { transform: 'scale(1, 1)', filter: 'brightness(1)', opacity: 1 }
    ], { duration: 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }

  function route() {
    var r = parse();
    var before = root.dataset.project || null;
    if (r.lang && r.lang !== lang()) { root.dataset.lang = r.lang; root.lang = r.lang; }
    if (r.id === before) { if (window.__ficApplyLang) window.__ficApplyLang(); return; }
    if (!before) listScroll = scroller.scrollTop;
    if (r.id) { root.dataset.project = r.id; lastOpened = r.id; } else delete root.dataset.project;
    if (window.__ficApplyLang) window.__ficApplyLang();

    var sec = current();
    if (sec) {
      scroller.scrollTop = 0;
      var h2 = sec.querySelector('h2'); h2.setAttribute('tabindex', '-1'); h2.focus({ preventScroll: true });
      beep(1180, 0.05);
    } else {
      // De vuelta al listado: donde se estaba, con el foco en el proyecto que se abrió.
      scroller.scrollTop = listScroll;
      var link = lastOpened && page().querySelector('.plist [data-open="' + lastOpened + '"]');
      if (link) link.focus({ preventScroll: true });
      beep(1480, 0.05);
    }
    openTube();
    scroller.dispatchEvent(new Event('scroll'));
  }
  function navigate(url) {
    history.pushState(null, '', url);
    route();
  }
  window.addEventListener('popstate', route);
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-open], [data-list]');
    if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault();
    navigate(a.getAttribute('href'));
  });
  // [Esc] en el detalle vuelve al listado (ShellScript).
  window.__ficToList = function () { navigate(BASE[lang()]); };

  // ---------- Filtros del archivo (mejora progresiva: sin JS se ven todos) ----------
  document.querySelectorAll('[data-filter-list]').forEach(function (list) {
    var bar = list.querySelector('[data-filters]');
    var items = list.querySelectorAll('[data-cat]');
    var count = list.querySelector('[data-count]');
    function show(n) { count.textContent = count.dataset.template.replace('{a}', n).replace('{b}', items.length); }
    show(items.length);
    if (!bar) return;
    bar.hidden = false;
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-filter]');
      if (!b) return;
      var f = b.dataset.filter, n = 0;
      bar.querySelectorAll('[data-filter]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      items.forEach(function (it) { var v = f === '*' || it.dataset.cat === f; it.hidden = !v; if (v) n++; });
      show(n); beep();
    });
  });

  // ---------- Diagramas: pestañas con flechas del teclado ----------
  document.querySelectorAll('[data-diagrams]').forEach(function (box) {
    var bar = box.querySelector('[data-dtabs]');
    if (!bar) return;
    var tabs = Array.prototype.slice.call(bar.querySelectorAll('[role="tab"]'));
    var panels = box.querySelectorAll('[data-dpanel]');
    bar.hidden = false;
    function select(i, focus) {
      tabs.forEach(function (t, n) {
        t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1;
        panels[n].hidden = n !== i;
      });
      if (focus) tabs[i].focus();
      if (!reduced) panels[i].animate([{ opacity: 0, filter: 'brightness(2.2) blur(2px)' }, { opacity: 1, filter: 'none' }], { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    }
    tabs.forEach(function (t, n) {
      t.addEventListener('click', function () { if (t.getAttribute('aria-selected') !== 'true') { select(n); beep(); } });
      t.addEventListener('keydown', function (ev) {
        var k = ev.key, i = n;
        if (k === 'ArrowRight') i = (n + 1) % tabs.length; else if (k === 'ArrowLeft') i = (n - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') i = 0; else if (k === 'End') i = tabs.length - 1; else return;
        ev.preventDefault(); select(i, true); beep();
      });
    });
    tabs.forEach(function (t, n) { panels[n].hidden = n !== 0; });
  });
})();
