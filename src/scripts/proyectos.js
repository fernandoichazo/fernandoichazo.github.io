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
      pdSelect(sec, 0);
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

  // ---------- Pestañas y filtros del listado (mejora progresiva: sin JS se ven todos) ----------
  // La pestaña (todos, destacados, archivados, en curso) y la categoría se combinan.
  var TABS = {
    '*': function () { return true; },
    destacados: function (it) { return it.dataset.destacado === 'true'; },
    archivados: function (it) { return it.dataset.estado === 'archivado'; },
    'en-curso': function (it) { return it.dataset.estado === 'desarrollo'; }
  };
  document.querySelectorAll('[data-filter-list]').forEach(function (list) {
    var tabs = list.querySelector('[data-tabs]'), bar = list.querySelector('[data-filters]');
    var items = list.querySelectorAll('[data-cat]'), count = list.querySelector('[data-count]'), empty = list.querySelector('[data-empty]');
    var tab = '*', cat = '*';
    function apply() {
      var n = 0, test = TABS[tab] || TABS['*'];
      items.forEach(function (it) { var v = test(it) && (cat === '*' || it.dataset.cat === cat); it.hidden = !v; if (v) n++; });
      count.textContent = count.dataset.template.replace('{a}', n).replace('{b}', items.length);
      if (empty) empty.hidden = n > 0;
    }
    function press(group, b) { group.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }
    apply();
    if (tabs) {
      tabs.hidden = false;
      tabs.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-tab]');
        if (!b || b.getAttribute('aria-pressed') === 'true') return;
        press(tabs, b); tab = b.dataset.tab; apply(); beep();
      });
    }
    if (bar) {
      bar.hidden = false;
      bar.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-filter]');
        if (!b) return;
        press(bar, b); cat = b.dataset.filter; apply(); beep();
      });
    }
  });

  // ---------- Detalle: pestañas de sección (problema, decisiones, arquitectura, imágenes) ----------
  // Cada panel termina con un acceso a la siguiente pestaña: se puede saltar a una en concreto o
  // seguir la secuencia. Sin JS las pestañas no aparecen y las secciones se leen seguidas.
  function pdParts(sec) {
    return { bar: sec.querySelector('[data-pdtabs]'), tabs: sec.querySelectorAll('[data-pdtabs] [role="tab"]'), panels: sec.querySelectorAll('[data-pdpanel]') };
  }
  // Solo con «siguiente sección»: si ya se bajó más allá de las pestañas, se vuelve a ellas para leer
  // el panel nuevo desde arriba. Las pestañas, en cambio, dejan la vista donde estaba.
  function pdTop(sec) {
    var head = sec.querySelector('.pd-head'), bar = parseFloat(getComputedStyle(root).fontSize) * 3.5;
    var target = head.getBoundingClientRect().bottom - scroller.getBoundingClientRect().top + scroller.scrollTop - bar;
    if (scroller.scrollTop > target) scroller.scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' });
  }
  // Mantener la vista: si el panel nuevo es más corto y el navegador tendría que subir la página, se le
  // da la altura justa para no moverla; ese hueco se suelta en cuanto se sube y ya no hace falta.
  function holdScroll(sec, panel, top) {
    if (scroller.scrollTop >= top) return;
    var extra = top - scroller.scrollTop;
    panel.style.boxSizing = 'border-box';
    panel.style.minHeight = panel.offsetHeight + extra + 'px';
    scroller.scrollTo({ top: top, behavior: 'instant' });
    sec._pdHold = { panel: panel, extra: extra, top: top };
  }
  scroller.addEventListener('scroll', function () {
    var sec = current(), h = sec && sec._pdHold;
    if (!h || !h.panel.style.minHeight) return;
    var y = scroller.scrollTop;
    if (y < h.top && y <= scroller.scrollHeight - h.extra - scroller.clientHeight) { h.panel.style.minHeight = ''; sec._pdHold = null; }
  }, { passive: true });
  // Cambio de panel animado: el actual se apaga rápido y el nuevo entra por partes (título, bloques,
  // botón), con un destello de fósforo que se asienta. Sin animación si se pide menos movimiento.
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  function pdSelect(sec, i, opts) {
    var d = pdParts(sec);
    if (!d.tabs.length || d.bar.hidden) return;
    opts = opts || {};
    var prev = Array.prototype.find.call(d.panels, function (panel) { return !panel.hidden; });
    var next = d.panels[i];
    (sec._pdAnims || []).forEach(function (an) { an.cancel(); });
    sec._pdAnims = [];
    d.tabs.forEach(function (t, n) {
      var on = n === i;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    });
    if (opts.focus === 'tab') d.tabs[i].focus({ preventScroll: true });
    if (opts.top) pdTop(sec);
    var animate = opts.animate && !reduced && prev && prev !== next && next.animate;
    var keep = opts.animate && !opts.top ? scroller.scrollTop : null;
    function swap() {
      d.panels.forEach(function (panel, n) { panel.hidden = n !== i; panel.style.minHeight = ''; });
      if (keep !== null) holdScroll(sec, next, keep);
      if (opts.focus === 'panel') { var h = next.querySelector('h3'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      if (!animate) return;
      Array.prototype.forEach.call(next.children, function (el, n) {
        sec._pdAnims.push(el.animate([
          { opacity: 0, transform: 'translateY(14px)', filter: 'brightness(1.9) blur(3px)' },
          { opacity: 1, transform: 'none', filter: 'none' }
        ], { duration: 460, delay: Math.min(n, 4) * 70, easing: EASE, fill: 'backwards' }));
      });
    }
    if (!animate) { swap(); return; }
    var out = prev.animate([
      { opacity: 1, transform: 'none', filter: 'none' },
      { opacity: 0, transform: 'translateY(-8px)', filter: 'blur(2px)' }
    ], { duration: 160, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
    sec._pdAnims.push(out);
    out.onfinish = function () { out.cancel(); swap(); };
  }
  document.querySelectorAll('.pd').forEach(function (sec) {
    var d = pdParts(sec);
    if (!d.bar) return;
    var tabs = Array.prototype.slice.call(d.tabs), panels = Array.prototype.slice.call(d.panels);
    d.bar.hidden = false;
    panels.forEach(function (panel) { panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', panel.id + '-tab'); });
    pdSelect(sec, 0);
    tabs.forEach(function (t, n) {
      t.addEventListener('click', function () {
        if (t.getAttribute('aria-selected') === 'true') return;
        pdSelect(sec, n, { animate: true }); beep();
      });
      t.addEventListener('keydown', function (ev) {
        var k = ev.key, i = n;
        if (k === 'ArrowRight') i = (n + 1) % tabs.length; else if (k === 'ArrowLeft') i = (n - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') i = 0; else if (k === 'End') i = tabs.length - 1; else return;
        ev.preventDefault(); pdSelect(sec, i, { focus: 'tab', animate: true }); beep();
      });
    });
    sec.addEventListener('click', function (ev) {
      var a = ev.target.closest('[data-pdnext]');
      if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
      ev.preventDefault();
      var i = panels.findIndex(function (panel) { return panel.id === a.getAttribute('href').slice(1); });
      if (i >= 0) { pdSelect(sec, i, { animate: true, top: true, focus: 'panel' }); beep(1180, 0.05); }
    });
  });

  // ---------- Diagramas: pestañas con flechas del teclado ----------
  document.querySelectorAll('[data-diagrams]').forEach(function (box) {
    var bar = box.querySelector('[data-dtabs]');
    if (!bar) return;
    var tabs = Array.prototype.slice.call(bar.querySelectorAll('[role="tab"]'));
    var panels = box.querySelectorAll('[data-dpanel]');
    bar.hidden = false;
    // Los diagramas tienen distinto alto: al cambiar, la vista se queda donde estaba (holdScroll).
    var sec = box.closest('.pd'), host = box.closest('[data-pdpanel]');
    function select(i, focus) {
      var keep = scroller.scrollTop;
      if (host) host.style.minHeight = '';
      tabs.forEach(function (t, n) {
        t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1;
        panels[n].hidden = n !== i;
      });
      if (sec && host) holdScroll(sec, host, keep);
      if (focus) tabs[i].focus({ preventScroll: true });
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
