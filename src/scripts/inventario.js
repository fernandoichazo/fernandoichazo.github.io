// Inventario de "Acerca de mí": pestañas de categoría, lista de ítems y detalle.
// Sin JS se ven todas las categorías, sus listas y todos los detalles uno debajo del otro.
// Con JS (data-inv-ready) cada categoría es una pestaña, su lista es a su vez un tablist
// vertical y solo se muestra el detalle del ítem elegido. La lista nunca es más alta que
// la imagen del detalle: si no entra, se desplaza y se difumina abajo (y arriba al bajar).
// Las pestañas de página ([data-inv-page], p. ej. "Yo") no tienen lista: son una sola columna.
(function () {
  function beep(f, d) { if (window.__ficBeep) window.__ficBeep(f, d); }
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  // Enciende elementos en cascada (como las pestañas del expediente de proyectos).
  function boot(els, step, from) {
    if (reduced) return [];
    return els.filter(function (el) { return el && el.animate; }).map(function (el, n) {
      return el.animate([
        from || { opacity: 0, transform: 'translateY(12px)', filter: 'brightness(1.9) blur(3px)' },
        { opacity: 1, transform: 'none', filter: 'none' }
      ], { duration: 420, delay: Math.min(n, 8) * step, easing: EASE, fill: 'backwards' });
    });
  }

  document.querySelectorAll('[data-inv]').forEach(function (inv) {
    var tabs = Array.prototype.slice.call(inv.querySelectorAll('[data-inv-tab]'));
    var cats = Array.prototype.slice.call(inv.querySelectorAll('[data-inv-cat]'));
    if (!tabs.length || tabs.length !== cats.length) return;

    var groups = cats.map(function (cat, i) {
      cat.setAttribute('role', 'tabpanel');
      cat.setAttribute('aria-labelledby', tabs[i].id);
      if (cat.hasAttribute('data-inv-page')) return { page: cat.querySelector('.yo') || cat, items: [], chosen: 0 };
      var list = cat.querySelector('[data-inv-list]');
      var items = Array.prototype.slice.call(cat.querySelectorAll('[data-inv-item]'));
      list.setAttribute('role', 'tablist');
      list.setAttribute('aria-orientation', 'vertical');
      list.setAttribute('aria-label', tabs[i].textContent.trim());
      items.forEach(function (btn) {
        btn.setAttribute('role', 'tab');
        var det = document.getElementById(btn.getAttribute('aria-controls'));
        if (det) { det.setAttribute('role', 'tabpanel'); det.setAttribute('aria-labelledby', btn.id); }
      });
      list.addEventListener('scroll', function () { fade(list); }, { passive: true });
      return { list: list, items: items, body: cat.querySelector('.inv__body'), chosen: 0 };
    });

    inv.querySelector('[data-inv-tabs]').hidden = false;
    inv.querySelector('[data-inv-hint]').hidden = false;
    inv.setAttribute('data-inv-ready', '');
    var current = 0, catAnims = [], itemAnims = [];
    function stop(list) { list.forEach(function (an) { an.cancel(); }); return []; }
    groups.forEach(function (g, i) { selectItem(i, 0, false); });
    selectCat(0, false);
    // Transiciones solo tras el primer cuadro, para que activar la vista al cargar no parpadee.
    requestAnimationFrame(function () { requestAnimationFrame(function () { inv.setAttribute('data-inv-live', ''); }); });

    function fade(list) {
      var max = list.scrollHeight - list.clientHeight;
      list.classList.toggle('is-more-down', list.scrollTop < max - 2);
      list.classList.toggle('is-more-up', list.scrollTop > 2);
    }

    // Iguala la altura de la lista a la de la imagen cuando están lado a lado.
    function fit(i) {
      var g = groups[i];
      if (g.page) return;
      var det = document.getElementById(g.items[g.chosen].getAttribute('aria-controls'));
      var art = det && det.querySelector('.inv__art');
      var side = art && getComputedStyle(g.body).gridTemplateColumns.split(' ').length > 1;
      var h = side ? art.offsetHeight + 'px' : '';
      if (g.list.style.maxHeight !== h) g.list.style.maxHeight = h;
      fade(g.list);
    }

    function reveal(g, btn) {
      var list = g.list, h = btn.offsetHeight, top = btn.offsetTop, bottom = top + h;
      if (top < list.scrollTop + h * 0.5) list.scrollTop = Math.max(0, top - h * 0.5);
      else if (bottom > list.scrollTop + list.clientHeight - h) list.scrollTop = bottom - list.clientHeight + h;
    }

    function selectCat(i, focusTab, animate) {
      current = i;
      tabs.forEach(function (tab, j) {
        var on = j === i;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
        cats[j].hidden = !on;
      });
      if (focusTab) tabs[i].focus();
      var bar = tabs[i].parentNode, tab = tabs[i];
      if (bar.scrollWidth > bar.clientWidth) {
        bar.scrollLeft = Math.max(0, tab.offsetLeft - bar.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2);
      }
      fit(i);
      catAnims = stop(catAnims);
      if (animate && groups[i].page) {
        catAnims = boot(Array.prototype.slice.call(groups[i].page.children), 70);
      } else if (animate) {
        var cat = cats[i];
        catAnims = boot([cat.querySelector('.inv__intro')], 0)
          .concat(boot(groups[i].items, 40, { opacity: 0, transform: 'translateX(-10px)', filter: 'brightness(1.9)' }))
          .concat(boot([cat.querySelector('.inv__sum')], 0));
      }
    }

    function selectItem(i, k, animate) {
      var g = groups[i], btn = g.items[k];
      if (!btn) return;
      g.chosen = k;
      g.items.forEach(function (b, j) {
        var on = j === k;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
        var det = document.getElementById(b.getAttribute('aria-controls'));
        if (!det) return;
        det.hidden = !on;
        if (on && animate) {
          det.classList.remove('is-tracing');
          void det.offsetWidth;
          det.classList.add('is-tracing');
          itemAnims = stop(itemAnims);
          var info = det.querySelector('.inv__info');
          itemAnims = boot([det.querySelector('.inv__art')], 0, { opacity: 0, filter: 'brightness(2.2) blur(2px)' })
            .concat(boot(info ? Array.prototype.slice.call(info.children) : [], 60));
        }
      });
      if (!cats[i].hidden) { fit(i); reveal(g, btn); fade(g.list); }
    }

    if (window.ResizeObserver) new ResizeObserver(function () { fit(current); }).observe(inv);

    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        if (i === current) return;
        selectCat(i, false, true);
        selectItem(i, groups[i].chosen, true);
        beep(990);
      });
      tab.addEventListener('keydown', function (ev) {
        var n = tabs.length, next = null;
        if (ev.key === 'ArrowRight') next = (i + 1) % n;
        else if (ev.key === 'ArrowLeft') next = (i - 1 + n) % n;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = n - 1;
        else if (ev.key === 'ArrowDown') { if (groups[i].page) return; ev.preventDefault(); groups[i].items[groups[i].chosen].focus(); return; }
        if (next === null) return;
        ev.preventDefault();
        selectCat(next, true, true);
        selectItem(next, groups[next].chosen, true);
        beep(990);
      });
    });

    groups.forEach(function (g, i) {
      g.items.forEach(function (btn, k) {
        btn.addEventListener('click', function () {
          if (g.chosen === k) return;
          selectItem(i, k, true);
          beep();
        });
        btn.addEventListener('keydown', function (ev) {
          var n = g.items.length, next = null;
          if (ev.key === 'ArrowDown') next = Math.min(k + 1, n - 1);
          else if (ev.key === 'ArrowUp') {
            if (k === 0) { ev.preventDefault(); tabs[i].focus(); return; }
            next = k - 1;
          }
          else if (ev.key === 'Home') next = 0;
          else if (ev.key === 'End') next = n - 1;
          else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
            ev.preventDefault();
            var c = (i + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            selectCat(c, false, true);
            selectItem(c, groups[c].chosen, true);
            if (groups[c].page) tabs[c].focus(); else groups[c].items[groups[c].chosen].focus();
            beep(990);
            return;
          }
          if (next === null) return;
          ev.preventDefault();
          if (next === k) return;
          selectItem(i, next, true);
          g.items[next].focus();
          beep();
        });
      });
    });
  });
})();
